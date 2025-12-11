import express from 'express';
import { auth, requireRole } from '../middleware/auth.js';
import qrController from '../controllers/qrController.js';

const router = express.Router();

// Use controller-based implementation
router.post('/generate', auth, requireRole(['teacher']), qrController.generateQR);
router.post('/scan', auth, requireRole(['student']), qrController.scanQR);

// Additional QR endpoints that need controller implementation
import QRCodeModel from '../models/QRCode.js';
import { getIO } from '../utils/socket.js';

// Get active QR codes for a schedule (for students to see)
router.get('/active/:scheduleId', auth, requireRole(['student']), async (req, res) => {
  try {
    const { scheduleId } = req.params;
    
    const activeQR = await QRCodeModel.findOne({
      scheduleId,
      isActive: true,
      expiresAt: { $gt: new Date() }
    }).populate('scheduleId').populate('subjectId', 'name');
    
    if (!activeQR) {
      return res.json({ message: 'No active QR code found' });
    }
    
    res.json({
      qrId: activeQR._id,
      shortCode: activeQR.shortCode,
      dataUrl: activeQR.qrImageUrl,
      type: activeQR.type,
      expiresAt: activeQR.expiresAt,
      subjectName: activeQR.subjectId?.name,
      scanCount: activeQR.scanCount
    });
  } catch (error) {
    console.error('Error fetching active QR:', error);
    res.status(500).json({ message: 'Failed to fetch QR code' });
  }
});

// Deactivate QR code (for teachers)
router.post('/deactivate/:qrId', auth, requireRole(['teacher']), async (req, res) => {
  try {
    const { qrId } = req.params;
    
    const qrDoc = await QRCodeModel.findByIdAndUpdate(
      qrId,
      { isActive: false },
      { new: true }
    );
    
    if (!qrDoc) {
      return res.status(404).json({ message: 'QR code not found' });
    }
    
    // Notify students that QR is deactivated
    const io = getIO();
    if (io) {
      io.emit('qr_deactivated', { qrId, scheduleId: qrDoc.scheduleId });
    }
    
    res.json({ message: 'QR code deactivated successfully' });
  } catch (error) {
    console.error('Error deactivating QR:', error);
    res.status(500).json({ message: 'Failed to deactivate QR code' });
  }
});

export default router;
