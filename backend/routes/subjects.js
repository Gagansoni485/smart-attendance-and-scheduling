import express from 'express';
import Subject from '../models/Subject.js';
import { auth, requireRole } from '../middleware/auth.js';

const router = express.Router();

// Public list (or protect if needed)
router.get('/', async (req, res) => {
  const list = await Subject.find({}).sort({ name: 1 });
  res.json(list);
});

// Create subject (teacher or admin)
router.post('/', auth, requireRole(['teacher','admin']), async (req, res) => {
  try {
    const { name, code, department, year } = req.body;
    const subject = await Subject.create({ name, code, department, year });
    res.status(201).json(subject);
  } catch (e) {
    res.status(400).json({ message: 'Failed to create subject' });
  }
});

export default router;
