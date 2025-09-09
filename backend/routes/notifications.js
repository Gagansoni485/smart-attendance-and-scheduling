import express from 'express';
import Notification from '../models/Notification.js';
import { getIO } from '../utils/socket.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Get current user's notifications
router.get('/me', auth, async (req, res) => {
  const list = await Notification.find({ userId: req.user._id }).sort({ sentAt: -1 });
  res.json(list);
});

// Mark as read
router.patch('/:id/read', auth, async (req, res) => {
  const { id } = req.params;
  const notif = await Notification.findOneAndUpdate({ _id: id, userId: req.user._id }, { isRead: true }, { new: true });
  res.json(notif);
});

// Broadcast a notification (admin/teacher)
router.post('/broadcast', auth, requireRole(['admin','teacher']), async (req, res) => {
  const { title, body, type = 'system', userId } = req.body;
  const target = await Notification.create({ title, body, type, userId, sentAt: new Date(), isRead: false });
  getIO()?.emit('notification', target);
  res.status(201).json(target);
});

export default router;
