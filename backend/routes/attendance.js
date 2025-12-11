import express from 'express';
import Attendance from '../models/Attendance.js';
import Schedule from '../models/Schedule.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Get attendance for logged-in student
router.get('/student', auth, requireRole(['student']), async (req, res) => {
  try {
    const list = await Attendance.find({ studentId: req.user._id })
      .populate({ 
        path: 'scheduleId', 
        populate: { path: 'subjectId', select: 'name code' },
        select: 'date startTime endTime subject subjectId'
      })
      .sort({ createdAt: -1 });
    
    // Add schedule status (ongoing/over)
    const now = new Date();
    const enrichedList = list.map(record => {
      const schedule = record.scheduleId;
      let scheduleStatus = 'over';
      
      if (schedule && schedule.date && schedule.endTime) {
        const scheduleEndTime = new Date(`${schedule.date}T${schedule.endTime}`);
        if (now < scheduleEndTime) {
          scheduleStatus = 'ongoing';
        }
      }
      
      return {
        ...record.toObject(),
        scheduleStatus
      };
    });
    
    res.json(enrichedList);
  } catch (error) {
    console.error('Error fetching student attendance:', error);
    res.status(500).json({ message: 'Failed to fetch attendance' });
  }
});

// Get attendance for a specific schedule (teacher) - only show completed records
router.get('/schedule/:id', auth, requireRole(['teacher','admin']), async (req, res) => {
  try {
    const { id } = req.params;
    // Only show records where both entry and exit are completed (status = 'present')
    const list = await Attendance.find({ 
      scheduleId: id,
      status: 'present',
      entryScan: { $exists: true },
      exitScan: { $exists: true }
    })
    .populate('studentId', 'name rollNo')
    .populate({
      path: 'scheduleId',
      select: 'subject date startTime endTime'
    })
    .sort({ createdAt: -1 });
    
    res.json(list);
  } catch (error) {
    console.error('Error fetching schedule attendance:', error);
    res.status(500).json({ message: 'Failed to fetch attendance' });
  }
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
