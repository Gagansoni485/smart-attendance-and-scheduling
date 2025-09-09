import QRCode from '../models/QRCode.js';
import Schedule from '../models/Schedule.js';
import Attendance from '../models/Attendance.js';
import {  generateQRImage  } from '../utils/generateQR.js';
import {  validateGeofence  } from '../utils/geolocation.js';
import {  logAudit  } from '../utils/auditLogger.js';
import {  AppError  } from '../middleware/errorHandler.js';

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

    // Generate unique token
    import crypto from 'crypto';
    const token = crypto.randomBytes(32).toString('hex');
    const issuedAt = new Date();
    const expiresAt = new Date(issuedAt.getTime() + (process.env.QR_VALIDITY_SECONDS || 30) * 1000);

    // Generate QR image
    const qrImageUrl = await generateQRImage(token);

    // Create QR code record
    const qrCode = new QRCode({
      scheduleId,
      subjectId: schedule.subjectId,
      teacherId,
      type,
      token,
      issuedAt,
      expiresAt,
      qrImageUrl
    });

    await qrCode.save();
    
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
          issuedAt: qrCode.issuedAt,
          expiresAt: qrCode.expiresAt,
          qrImageUrl: qrCode.qrImageUrl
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
    next(error);
  }
};

// Scan QR code for attendance
const scanQR = async (req, res, next) => {
  const session = await QRCode.startSession();
  session.startTransaction();
  
  try {
    const { token, coordinates } = req.body;
    const studentId = req.user._id;

    // Find valid QR code
    const qrCode = await QRCode.findOne({ 
      token, 
      expiresAt: { $gt: new Date() } 
    }).populate('scheduleId').session(session);

    if (!qrCode) {
      await session.abortTransaction();
      session.endSession();
      return next(new AppError('Invalid or expired QR code', 400));
    }

    // Validate geofence
    const distance = validateGeofence(
      coordinates,
      qrCode.scheduleId.location.coordinates
    );

    if (distance > (process.env.GEOFENCE_RADIUS_M || 50)) {
      await session.abortTransaction();
      session.endSession();
      return next(new AppError('You are not in the classroom area', 400));
    }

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
        coordinates,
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
        coordinates,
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