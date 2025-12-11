import express from 'express';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { getIO } from '../utils/socket.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Get current user's notifications with responses
router.get('/me', auth, async (req, res) => {
  try {
    const notifications = await Notification.find({ userId: req.user._id })
      .populate('teacherId', 'name')
      .populate('scheduleId', 'subject date startTime endTime')
      .populate('responses.userId', 'name rollNo')
      .populate('respondedBy', 'name rollNo')
      .sort({ sentAt: -1 });
    
    res.json(notifications);
  } catch (error) {
    console.error('Error fetching notifications:', error);
    res.status(500).json({ message: 'Failed to fetch notifications' });
  }
});

// Get teacher notifications (including student responses)
router.get('/teacher', auth, requireRole(['teacher']), async (req, res) => {
  try {
    // Get notifications sent by this teacher and responses to them
    const teacherNotifications = await Notification.find({
      $or: [
        { teacherId: req.user._id }, // Notifications sent by teacher
        { 
          type: 'response',
          parentNotificationId: { $in: await Notification.find({ teacherId: req.user._id }).select('_id') }
        }
      ]
    })
    .populate('userId', 'name rollNo department year')
    .populate('respondedBy', 'name rollNo department year')
    .populate('scheduleId', 'subject date startTime endTime')
    .populate('parentNotificationId')
    .sort({ sentAt: -1 });
    
    res.json(teacherNotifications);
  } catch (error) {
    console.error('Error fetching teacher notifications:', error);
    res.status(500).json({ message: 'Failed to fetch notifications' });
  }
});

// Mark as read
router.patch('/:id/read', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const notif = await Notification.findOneAndUpdate(
      { _id: id, userId: req.user._id }, 
      { isRead: true }, 
      { new: true }
    );
    res.json(notif);
  } catch (error) {
    res.status(500).json({ message: 'Failed to mark as read' });
  }
});

// Respond to a notification (students)
router.post('/:id/respond', auth, requireRole(['student']), async (req, res) => {
  try {
    const { id } = req.params;
    const { responseText } = req.body;
    
    if (!responseText || !responseText.trim()) {
      return res.status(400).json({ message: 'Response text is required' });
    }
    
    const originalNotification = await Notification.findById(id)
      .populate('teacherId', 'name');
    
    if (!originalNotification) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    
    if (!originalNotification.allowResponses) {
      return res.status(400).json({ message: 'Responses not allowed for this notification' });
    }
    
    // Create response notification for teacher
    const responseNotification = await Notification.create({
      userId: originalNotification.teacherId,
      title: `Response from ${req.user.name}`,
      body: responseText,
      type: 'response',
      parentNotificationId: id,
      respondedBy: req.user._id,
      allowResponses: false
    });
    
    // Add response to original notification
    originalNotification.responses.push({
      userId: req.user._id,
      text: responseText,
      createdAt: new Date()
    });
    
    await originalNotification.save();
    
    // Emit to teacher
    const io = getIO();
    if (io) {
      io.to(`user:${originalNotification.teacherId}`).emit('notification', {
        ...responseNotification.toObject(),
        studentName: req.user.name,
        studentRollNo: req.user.rollNo
      });
    }
    
    res.json({ message: 'Response sent successfully', response: responseNotification });
  } catch (error) {
    console.error('Error sending response:', error);
    res.status(500).json({ message: 'Failed to send response' });
  }
});

// Create schedule notification (called when teacher creates schedule)
router.post('/schedule', auth, requireRole(['teacher']), async (req, res) => {
  try {
    const { scheduleId, title, description, targetDepartment, targetYear } = req.body;
    
    // Find target students
    const students = await User.find({
      role: 'student',
      department: targetDepartment,
      year: targetYear
    });
    
    // Create notifications for all students
    const notifications = await Promise.all(
      students.map(student => 
        Notification.create({
          userId: student._id,
          title: title || 'New Class Scheduled',
          body: description || 'A new class has been scheduled. Check your schedule for details.',
          type: 'schedule',
          scheduleId,
          teacherId: req.user._id,
          targetRole: 'student',
          targetDepartment,
          targetYear,
          allowResponses: true
        })
      )
    );
    
    // Emit to students
    const io = getIO();
    if (io) {
      notifications.forEach(notification => {
        io.to(`user:${notification.userId}`).emit('notification', {
          ...notification.toObject(),
          teacherName: req.user.name
        });
      });
    }
    
    res.json({ message: 'Schedule notifications sent', count: notifications.length });
  } catch (error) {
    console.error('Error creating schedule notification:', error);
    res.status(500).json({ message: 'Failed to create notifications' });
  }
});

export default router;
