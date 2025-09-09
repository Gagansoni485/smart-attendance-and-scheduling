import express from 'express';
import Schedule from '../models/Schedule.js';
import Subject from '../models/Subject.js';
import Activity from '../models/Activity.js';
import { getIO } from '../utils/socket.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// All student schedules (basic filtering could be added by department/year)
router.get('/student', auth, requireRole(['student']), async (req, res) => {
  const list = await Schedule.find({})
    .populate('subjectId', 'name code')
    .populate('teacherId', 'name');
  res.json(list);
});

// Teacher schedules
router.get('/teacher', auth, requireRole(['teacher']), async (req, res) => {
  const list = await Schedule.find({ teacherId: req.user._id })
    .populate('subjectId', 'name code')
    .populate('teacherId', 'name');
  res.json(list);
});

// Create schedule (teacher)
router.post('/', auth, requireRole(['teacher']), async (req, res) => {
  try {
    const { subjectId, subjectCode, date, startTime, endTime, location } = req.body;
    let subject = null;
    if (subjectId) subject = await Subject.findById(subjectId);
    else if (subjectCode) subject = await Subject.findOne({ code: subjectCode });
    if (!subject) return res.status(400).json({ message: 'Subject not found' });

    const schedule = await Schedule.create({
      subjectId: subject._id,
      date,
      startTime,
      endTime,
      location: location || { building: 'Main', room: '101' },
      teacherId: req.user._id,
    });

    try { await Activity.create({ action: 'schedule_create', role: 'teacher', actorId: req.user._id, details: { scheduleId: schedule._id } }); } catch {}
    getIO()?.emit('activity', { action: 'schedule_create', actor: req.user.name, scheduleId: schedule._id });

    const populated = await Schedule.findById(schedule._id)
      .populate('subjectId', 'name code')
      .populate('teacherId', 'name');

    res.status(201).json(populated);
  } catch (e) {
    console.error('Create schedule error', e);
    res.status(400).json({ message: 'Failed to create schedule' });
  }
});

export default router;
