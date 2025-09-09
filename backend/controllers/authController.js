import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Activity from '../models/Activity.js';

const signToken = (user) =>
  jwt.sign(
    { userId: user._id.toString(), email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '7d' }
  );

export const register = async (req, res) => {
  try {
    const { name, email, phone, password, role, department, year, rollNo, employeeId, deviceId } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ status: 'fail', message: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    if (!deviceId) {
      return res.status(400).json({ status: 'fail', message: 'deviceId required' });
    }
    const user = await User.create({ name, email, phone, role, department, year, rollNo, employeeId, deviceId, passwordHash });

    const token = signToken(user);

    res.json({
      status: 'success',
      data: {
        token,
        user: user.toSafeObject ? user.toSafeObject() : user.toObject({ versionKey: false, transform: (_, ret) => { delete ret.passwordHash; } })
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    if (error?.code === 11000) {
      return res.status(400).json({ status: 'fail', message: 'Email already registered' });
    }
    if (error?.name === 'ValidationError') {
      return res.status(400).json({ status: 'fail', message: error.message });
    }
    return res.status(500).json({ status: 'error', message: 'Registration failed' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password, role, deviceId } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ status: 'fail', message: 'Invalid email or password' });
    }

    if (role && user.role !== role) {
      return res.status(403).json({ status: 'fail', message: `Account is not ${role}` });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ status: 'fail', message: 'Invalid email or password' });
    }

    if (!deviceId || user.deviceId !== deviceId) {
      return res.status(403).json({ status: 'fail', message: 'Device mismatch. Contact admin to update device.' });
    }

    const token = signToken(user);

    // Log activity (best-effort)
    try { await Activity.create({ action: 'login', role: user.role, actorId: user._id, details: {} }); } catch {}

    res.json({
      status: 'success',
      data: {
        token,
        user: user.toSafeObject ? user.toSafeObject() : user.toObject({ versionKey: false, transform: (_, ret) => { delete ret.passwordHash; } })
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ status: 'error', message: 'Login failed' });
  }
};

export const logout = async (req, res) => {
  res.json({ status: 'success', message: 'Logged out successfully' });
};

export const getProfile = async (req, res) => {
  const user = await User.findById(req.user._id).select('-passwordHash');
  res.json({ status: 'success', data: { user } });
};
