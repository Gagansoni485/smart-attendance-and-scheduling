import express from 'express';
import QRCode from 'qrcode';
import { randomUUID } from 'crypto';
import { getDistance } from 'geolib';
import Attendance from '../models/Attendance.js';
import Activity from '../models/Activity.js';
import QRCodeModel from '../models/QRCode.js';
import Schedule from '../models/Schedule.js';
import Subject from '../models/Subject.js';
import User from '../models/User.js';
import { getIO } from '../utils/socket.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Generate QR code for a schedule and type (entry/exit)
router.post('/generate', auth, requireRole(['teacher']), async (req, res) => {
  try {
    const { scheduleId, type = 'entry' } = req.body;

    // Create a QR token and persist
    const schedule = await Schedule.findById(scheduleId).populate('subjectId', 'name department year');
    if (!schedule) return res.status(404).json({ message: 'Schedule not found' });

    const token = randomUUID();
    const validity = parseInt(process.env.QR_VALIDITY_SECONDS || '600', 10); // 10 minutes
    const expiresAt = new Date(Date.now() + validity * 1000);

    // Generate unique 5-digit short code
    let shortCode;
    do {
      shortCode = String(Math.floor(10000 + Math.random() * 90000));
    } while (await QRCodeModel.exists({ shortCode, expiresAt: { $gt: new Date() } }));

    const payload = { qrToken: token, shortCode };
    const text = JSON.stringify(payload);
    const dataUrl = await QRCode.toDataURL(text, { width: 300 });

    await QRCodeModel.create({
      scheduleId: schedule._id,
      subjectId: schedule.subjectId?._id || null,
      teacherId: req.user._id,
      type,
      token,
      shortCode,
      issuedAt: new Date(),
      expiresAt,
      qrImageUrl: dataUrl,
    });

    // Find schedule + subject to determine department/year broadcast
    const subjectName = schedule?.subjectId?.name;
    const dept = schedule?.subjectId?.department;
    const year = schedule?.subjectId?.year;

    try { await Activity.create({ action: 'qr_generate', role: 'teacher', actorId: req.user._id, details: { scheduleId, type } }); } catch {}

    const io = getIO();
    if (io) {
      const msg = { scheduleId, type, dataUrl, subjectName, shortCode };
      if (dept && year) io.to(`dept:${dept}:year:${year}`).emit('qr_generated', msg);
      if (dept) io.to(`dept:${dept}`).emit('qr_generated', msg);
      io.to(`role:student`).emit('qr_generated_all', msg); // fallback/debug
    }

    res.json({ dataUrl, subjectName, token, shortCode });
  } catch (e) {
    console.error('QR generate error:', e);
    res.status(500).json({ message: 'Failed to generate QR code' });
  }
});

// Scan QR to mark attendance
router.post('/scan', auth, requireRole(['student']), async (req, res) => {
  const { scheduleId, type, rollNo, qrToken, shortCode, deviceId, coordinates, geoLocation } = req.body;

  const nowIso = new Date().toISOString();

  // Resolve student by roll no if provided
  let studentId = req.user._id;
  if (rollNo) {
    const user = await User.findOne({ rollNo });
    if (!user) return res.status(400).json({ message: 'Invalid roll number' });
    studentId = user._id;
  }

  // Device validation
  const student = await User.findById(studentId);
  if (student?.deviceId && deviceId && student.deviceId !== deviceId) {
    return res.status(403).json({ message: 'Device mismatch. Attendance rejected.' });
  }

  // Token/shortCode validation
  let qrDoc = null;
  if (shortCode) {
    qrDoc = await QRCodeModel.findOne({ shortCode });
  } else if (qrToken) {
    qrDoc = await QRCodeModel.findOne({ token: qrToken });
  }
  if (qrDoc) {
    if (qrDoc.expiresAt && qrDoc.expiresAt < new Date()) return res.status(400).json({ message: 'QR expired' });
  }

  const finalScheduleId = scheduleId || qrDoc?.scheduleId;
  if (!finalScheduleId) return res.status(400).json({ message: 'scheduleId missing' });

  // Enrollment check by department/year
  const schedule = await Schedule.findById(finalScheduleId).populate('subjectId', 'department year');
  const subj = schedule?.subjectId;
  if (subj?.department && student?.department && subj.department !== student.department) {
    return res.status(403).json({ message: 'Not enrolled in this department subject' });
  }
  if (subj?.year && student?.year && subj.year !== student.year) {
    return res.status(403).json({ message: 'Not enrolled in this year' });
  }

  // Geofence check if lat/lng set
  const loc = schedule?.location;
  const scanLoc = coordinates || geoLocation;
  if (loc?.lat && loc?.lng && scanLoc?.lat && scanLoc?.lng) {
    const distance = getDistance({ latitude: loc.lat, longitude: loc.lng }, { latitude: scanLoc.lat, longitude: scanLoc.lng });
    const max = parseInt(process.env.GEOFENCE_RADIUS_M || '50', 10);
    if (distance > max) return res.status(400).json({ message: 'Outside geo-fence, attendance rejected' });
  }

  let record = await Attendance.findOne({ scheduleId: finalScheduleId, studentId });
  if (!record) {
    record = new Attendance({ scheduleId: finalScheduleId, studentId, status: 'partial' });
  }

  const finalType = type || qrDoc?.type || 'entry';

  if (finalType === 'entry') {
    record.entryScan = { 
      scanAt: nowIso,
      deviceId: deviceId || undefined,
      lat: scanLoc?.lat,
      lng: scanLoc?.lng,
    };
    if (!record.status || record.status === 'absent') record.status = 'partial';
  } else {
    record.exitScan = { 
      scanAt: nowIso,
      deviceId: deviceId || undefined,
      lat: scanLoc?.lat,
      lng: scanLoc?.lng,
    };
    record.status = 'present';
  }

  await record.save();

  const io = getIO();
  if (io) {
    io.emit('qr_scanned', { scheduleId: finalScheduleId, type: finalType, studentId });
    io.emit('attendance_updated', { scheduleId: finalScheduleId, studentId });
  }

  res.json({ 
    message: `Attendance marked successfully for ${finalType}`,
    data: { 
      attendance: {
        status: record.status,
        type: finalType,
        scanTime: nowIso
      },
      record 
    }
  });
});

export default router;
