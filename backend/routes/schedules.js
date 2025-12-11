import express from 'express';
import Schedule from '../models/Schedule.js';
import Subject from '../models/Subject.js';
import Activity from '../models/Activity.js';
import { getIO } from '../utils/socket.js';
import { auth, requireRole } from '../middleware/auth.js';
import { bulkUpdateScheduleStatuses } from '../utils/classStatus.js';

const router = express.Router();

// All student schedules (basic filtering could be added by department/year)
router.get('/student', auth, requireRole(['student']), async (req, res) => {
  const list = await Schedule.find({})
    .populate('subjectId', 'name code')
    .populate('teacherId', 'name');
  
  // Update statuses for all schedules
  const schedulesWithStatus = await bulkUpdateScheduleStatuses(list);
  res.json(schedulesWithStatus);
});

// Teacher schedules
router.get('/teacher', auth, requireRole(['teacher']), async (req, res) => {
  const list = await Schedule.find({ teacherId: req.user._id })
    .populate('subjectId', 'name code')
    .populate('teacherId', 'name');
  
  // Update statuses for all schedules
  const schedulesWithStatus = await bulkUpdateScheduleStatuses(list);
  res.json(schedulesWithStatus);
});

// Create schedule (teacher)
router.post('/', auth, requireRole(['teacher']), async (req, res) => {
  try {
    const { subjectId, subjectCode, date, startTime, endTime, location, description } = req.body;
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

    // Create notification for students if description provided
    if (description && description.trim()) {
      try {
        const axios = require('axios');
        await axios.post(`${process.env.API_URL || 'http://localhost:6006'}/api/notifications/schedule`, {
          scheduleId: schedule._id,
          title: `New Class: ${subject.name}`,
          description: description.trim(),
          targetDepartment: subject.department,
          targetYear: subject.year
        }, {
          headers: {
            'Authorization': req.headers.authorization
          }
        });
      } catch (notifError) {
        console.error('Failed to create schedule notification:', notifError);
      }
    }

    const populated = await Schedule.findById(schedule._id)
      .populate('subjectId', 'name code')
      .populate('teacherId', 'name');

    res.status(201).json(populated);
  } catch (e) {
    console.error('Create schedule error', e);
    res.status(400).json({ message: 'Failed to create schedule' });
  }
});

// Cancel schedule (teacher)
router.patch('/:id/cancel', auth, requireRole(['teacher']), async (req, res) => {
  try {
    const { reason } = req.body;
    const schedule = await Schedule.findById(req.params.id);
    
    if (!schedule) {
      return res.status(404).json({ message: 'Schedule not found' });
    }
    
    if (schedule.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to cancel this schedule' });
    }
    
    schedule.status = 'cancelled';
    schedule.cancelledAt = new Date();
    if (reason) schedule.cancelReason = reason;
    
    await schedule.save();
    
    // Emit socket event for real-time updates
    getIO()?.emit('class_status_changed', {
      scheduleId: schedule._id,
      status: 'cancelled',
      reason: reason || 'Cancelled by teacher'
    });
    
    res.json({ message: 'Schedule cancelled successfully', schedule });
  } catch (error) {
    console.error('Cancel schedule error:', error);
    res.status(500).json({ message: 'Failed to cancel schedule' });
  }
});

export default router;
