import mongoose from 'mongoose';

const qrCodeSchema = new mongoose.Schema({
  scheduleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Schedule',
    required: true
  },
  subjectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Subject',
    required: true
  },
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['entry', 'exit'],
    required: true
  },
  token: {
    type: String,
    required: true
  },
  shortCode: {
    type: String,
    required: true
  },
  issuedAt: {
    type: Date,
    default: Date.now
  },
  expiresAt: {
    type: Date,
    required: true
  },
  qrImageUrl: {
    type: String,
    required: true
  },
  scanCount: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  },
  scannedBy: [{
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rollNo: String,
    scannedAt: {
      type: Date,
      default: Date.now
    }
  }]
});

// Index for faster querying
qrCodeSchema.index({ token: 1 }, { unique: true });
qrCodeSchema.index({ shortCode: 1 }, { unique: true });
qrCodeSchema.index({ scheduleId: 1, type: 1 });
qrCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('QRCode', qrCodeSchema);