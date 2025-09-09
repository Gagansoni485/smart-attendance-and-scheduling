import express from 'express';
import Attendance from '../models/Attendance.js';
import Schedule from '../models/Schedule.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Get attendance for logged-in student
router.get('/student', auth, requireRole(['student']), async (req, res) => {
  const list = await Attendance.find({ studentId: req.user._id })
    .populate({ path: 'scheduleId', populate: { path: 'subjectId', select: 'name code' } });
  res.json(list);
});

// Get attendance for a specific schedule (teacher)
router.get('/schedule/:id', auth, requireRole(['teacher','admin']), async (req, res) => {
  const { id } = req.params;
  const list = await Attendance.find({ scheduleId: id }).populate('studentId', 'name rollNo');
  res.json(list);
});

// Export attendance CSV for schedule
router.get('/export/:scheduleId', auth, requireRole(['teacher','admin']), async (req, res) => {
  const { scheduleId } = req.params;
  const records = await Attendance.find({ scheduleId })
    .populate('studentId', 'name rollNo')
    .populate({ path: 'scheduleId', populate: { path: 'subjectId', select: 'name' } });
  const header = ['RollNo,Name,Status,EntryTime,ExitTime'];
  const rows = records.map(r => {
    const roll = r.studentId?.rollNo || '';
    const name = r.studentId?.name || '';
    const status = r.status;
    const entry = r.entryScan?.scanAt ? new Date(r.entryScan.scanAt).toISOString() : '';
    const exit = r.exitScan?.scanAt ? new Date(r.exitScan.scanAt).toISOString() : '';
    return `${roll},${name},${status},${entry},${exit}`;
  });
  const csv = [header, ...rows].join('\n');
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=attendance-${scheduleId}.csv`);
  res.send(csv);
});

export default router;
