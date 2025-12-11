import QRCode from '../models/QRCode.js';
import Schedule from '../models/Schedule.js';
import Attendance from '../models/Attendance.js';
import {  generateQRImage, generateShortCode  } from '../utils/generateQR.js';
// import {  validateGeofence  } from '../utils/geolocation.js'; // Removed - no geolocation needed
import {  logAudit  } from '../utils/auditLogger.js';
import {  AppError  } from '../middleware/errorHandler.js';
import { updateScheduleStatus } from '../utils/classStatus.js';
import { qrSocketHandlers } from '../socketHandlers/qrHandler.js';
import { attendanceSocketHandlers } from '../socketHandlers/attendanceHandler.js';

// Generate QR code for a class session
const generateQR = async (req, res, next) => {
  try {
    const { scheduleId, type } = req.body;
    const teacherId = req.user._id;

    // Validate schedule exists and belongs to teacher
    const schedule = await Schedule.findById(scheduleId)
      .populate('subjectId', 'name code');
    
    if (!schedule) {
      return next(new AppError('Schedule not found', 404));
    }
    
    if (schedule.teacherId.toString() !== teacherId.toString()) {
      return next(new AppError('Not authorized to generate QR for this schedule', 403));
    }

    // Check if schedule is active
    const now = new Date();
    const scheduleDate = new Date(schedule.date);
    const startTime = new Date(`${schedule.date}T${schedule.startTime}`);
    const endTime = new Date(`${schedule.date}T${schedule.endTime}`);
    
    if (now < startTime || now > endTime) {
      return next(new AppError('QR can only be generated during class time', 400));
    }

    // Generate 5-digit short code (no complex token needed)
    const shortCode = generateShortCode();
    const issuedAt = new Date();
    const expiresAt = new Date(issuedAt.getTime() + (process.env.QR_VALIDITY_SECONDS || 600) * 1000); // 10 minutes

    console.log('📝 QR Generation Details:', {
      scheduleId,
      shortCode,
      type,
      teacherId,
      validitySeconds: process.env.QR_VALIDITY_SECONDS || 600
    });

    // Generate QR image with 5-digit code (no Cloudinary)
    const qrImageData = await generateQRImage(shortCode);

    // Create QR code record (using shortCode as token)
    const qrCode = new QRCode({
      scheduleId,
      subjectId: schedule.subjectId,
      teacherId,
      type,
      token: shortCode, // Use shortCode as token for simplicity
      shortCode,
      issuedAt,
      expiresAt,
      qrImageUrl: qrImageData.dataUrl // Always use dataUrl
    });

    await qrCode.save();
    
    // Update schedule status to 'live' when QR is generated
    await updateScheduleStatus(scheduleId, 'live');
    
    // Emit socket events for real-time updates using socket handlers
    // Emit class status change
    qrSocketHandlers.emitClassStatusChange({
      scheduleId,
      status: 'live',
      timestamp: new Date().toISOString(),
      subject: schedule.subjectId,
      department: schedule.subjectId?.department,
      year: schedule.subjectId?.year
    });

    // Emit QR generated events with full data
    const qrData = {
      qrId: qrCode._id,
      scheduleId,
      teacherId,
      subject: schedule.subjectId,
      schedule: {
        date: schedule.date,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
        location: schedule.location
      },
      qrCode: {
        _id: qrCode._id,
        type: qrCode.type,
        shortCode: qrCode.shortCode,
        issuedAt: qrCode.issuedAt,
        expiresAt: qrCode.expiresAt,
        qrImageUrl: qrCode.qrImageUrl,
        dataUrl: qrImageData.dataUrl
      },
      deviceId: req.user.deviceId
    };

    qrSocketHandlers.emitQRGenerated(qrData);

    // Set up auto-expiry using socket handler
    const expiryTimeMs = (process.env.QR_VALIDITY_SECONDS || 600) * 1000;
    qrSocketHandlers.setupQRExpiry(qrCode._id, scheduleId, expiryTimeMs);
    
    // Log audit
    await logAudit(req.user._id, req.user.role, 'qr_generate', {
      ip: req.ip,
      deviceId: req.user.deviceId,
      scheduleId
    });

    res.status(201).json({
      success: true,
      data: {
        qrCode: {
          _id: qrCode._id,
          type: qrCode.type,
          shortCode: qrCode.shortCode,
          issuedAt: qrCode.issuedAt,
          expiresAt: qrCode.expiresAt,
          qrImageUrl: qrImageData.dataUrl,
          dataUrl: qrImageData.dataUrl
        },
        subject: schedule.subjectId,
        schedule: {
          date: schedule.date,
          startTime: schedule.startTime,
          endTime: schedule.endTime,
          location: schedule.location
        }
      }
    });
  } catch (error) {
    console.error('❌ QR Generation Controller Error:', {
      error: error.message,
      stack: error.stack,
      scheduleId: req.body?.scheduleId,
      type: req.body?.type
    });
    next(error);
  }
};

// Scan QR code for attendance
const scanQR = async (req, res, next) => {
  const session = await QRCode.startSession();
  session.startTransaction();
  
  try {
    const { token, shortCode } = req.body; // Removed coordinates requirement
    const studentId = req.user._id;
    const codeToSearch = shortCode || token;
    
    console.log('🎯 QR Scan attempt:', {
      studentId,
      codeToSearch,
      studentName: req.user.name
    });

    // Find valid QR code by token or shortCode
    const qrCode = await QRCode.findOne({ 
      $or: [
        { token: codeToSearch, expiresAt: { $gt: new Date() } },
        { shortCode: codeToSearch, expiresAt: { $gt: new Date() } }
      ]
    }).populate('scheduleId').session(session);

    if (!qrCode) {
      await session.abortTransaction();
      session.endSession();
      return next(new AppError('Invalid or expired QR code', 400));
    }

    // Geolocation validation removed - students can enter code manually
    console.log('🌍 Geolocation validation skipped - manual code entry allowed');

    // Find or create attendance record
    let attendance = await Attendance.findOne({
      scheduleId: qrCode.scheduleId._id,
      studentId
    }).session(session);

    if (!attendance) {
      attendance = new Attendance({
        scheduleId: qrCode.scheduleId._id,
        subjectId: qrCode.subjectId,
        teacherId: qrCode.teacherId,
        studentId
      });
    }

    // Update entry or exit scan
    if (qrCode.type === 'entry') {
      if (attendance.entryScan) {
        await session.abortTransaction();
        session.endSession();
        return next(new AppError('Entry already recorded', 400));
      }
      
      attendance.entryScan = {
        qrId: qrCode._id,
        scanAt: new Date(),
        coordinates: null, // No geolocation required
        deviceId: req.user.deviceId
      };
    } else {
      if (attendance.exitScan) {
        await session.abortTransaction();
        session.endSession();
        return next(new AppError('Exit already recorded', 400));
      }
      
      if (!attendance.entryScan) {
        await session.abortTransaction();
        session.endSession();
        return next(new AppError('Entry must be recorded before exit', 400));
      }
      
      attendance.exitScan = {
        qrId: qrCode._id,
        scanAt: new Date(),
        coordinates: null, // No geolocation required
        deviceId: req.user.deviceId
      };
    }

    // Update attendance status
    if (attendance.entryScan && attendance.exitScan) {
      attendance.status = 'present';
    } else if (attendance.entryScan || attendance.exitScan) {
      attendance.status = 'partial';
    } else {
      attendance.status = 'absent';
    }

    // Update QR code scan count
    qrCode.scanCount += 1;
    
    await Promise.all([
      attendance.save({ session }),
      qrCode.save({ session })
    ]);

    await session.commitTransaction();
    session.endSession();

    // Emit attendance marked event using socket handler
    attendanceSocketHandlers.emitAttendanceMarked({
      studentId: req.user._id,
      studentName: req.user.name,
      scheduleId: qrCode.scheduleId._id,
      teacherId: qrCode.teacherId,
      status: attendance.status,
      type: qrCode.type,
      timestamp: new Date().toISOString(),
      location: null // No geolocation tracking
    });

    // Emit QR scanned event using socket handler
    qrSocketHandlers.emitQRScanned({
      studentId: req.user._id,
      studentName: req.user.name,
      scheduleId: qrCode.scheduleId._id,
      teacherId: qrCode.teacherId,
      timestamp: new Date().toISOString(),
      status: attendance.status
    });

    // Log audit
    await logAudit(req.user._id, req.user.role, 'qr_scan', {
      ip: req.ip,
      deviceId: req.user.deviceId,
      scheduleId: qrCode.scheduleId._id,
      qrCodeId: qrCode._id
    });

    res.json({
      success: true,
      data: {
        attendance,
        type: qrCode.type,
        message: `${qrCode.type === 'entry' ? 'Entry' : 'Exit'} recorded successfully`
      }
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(error);
  }
};

export default {
  generateQR,
  scanQR
};