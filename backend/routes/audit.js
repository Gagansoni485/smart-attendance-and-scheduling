import express from 'express';
import Activity from '../models/Activity.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', auth, requireRole(['admin']), async (req, res) => {
  const list = await Activity.find({}).sort({ createdAt: -1 }).limit(200).populate('actorId','name role');
  res.json(list);
});

export default router;
