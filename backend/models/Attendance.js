import mongoose from 'mongoose';

const AttendanceSchema = new mongoose.Schema(
  {
    scheduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule', required: true },
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: { type: String, enum: ['present', 'partial', 'absent'], default: 'absent' },
    entryScan: {
      scanAt: { type: Date },
      deviceId: { type: String },
      lat: { type: Number },
      lng: { type: Number },
    },
    exitScan: {
      scanAt: { type: Date },
      deviceId: { type: String },
      lat: { type: Number },
      lng: { type: Number },
    },
  },
  { timestamps: true }
);

AttendanceSchema.index({ scheduleId: 1, studentId: 1 }, { unique: false });

export default mongoose.model('Attendance', AttendanceSchema);
