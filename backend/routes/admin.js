import express from 'express';
import User from '../models/User.js';
import Activity from '../models/Activity.js';
import Schedule from '../models/Schedule.js';
import Attendance from '../models/Attendance.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// System stats
router.get('/stats', auth, requireRole(['admin']), async (req, res) => {
  const [totalUsers, totalStudents, totalTeachers, totalClasses, totalAttendance] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'teacher' }),
    Schedule.countDocuments({}),
    Attendance.countDocuments({})
  ]);
  res.json({ totalUsers, totalStudents, totalTeachers, totalClasses, totalAttendance });
});

// Recent activities
router.get('/activities', auth, requireRole(['admin']), async (req, res) => {
  const list = await Activity.find({}).sort({ createdAt: -1 }).limit(200).populate('actorId','name role');
  res.json(list);
});

// Users listing
router.get('/users', auth, requireRole(['admin']), async (req, res) => {
  const list = await User.find({}, { passwordHash: 0 }).sort({ createdAt: -1 });
  res.json(list);
});

// Simple export placeholder (returns CSV text)
router.get('/export/:type', auth, requireRole(['admin']), (req, res) => {
  const { type } = req.params;
  const csv = `type,name\nexample,export`;
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename=${type}.csv`);
  res.send(csv);
});

export default router;

