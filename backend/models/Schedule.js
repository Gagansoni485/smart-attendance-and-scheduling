import mongoose from 'mongoose';

const ScheduleSchema = new mongoose.Schema(
  {
    subjectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    startTime: { type: String, required: true }, // HH:mm
    endTime: { type: String, required: true },   // HH:mm
    location: {
      building: { type: String },
      room: { type: String },
      lat: { type: Number },
      lng: { type: Number },
    },
    status: { 
      type: String, 
      enum: ['scheduled', 'live', 'over', 'cancelled'], 
      default: 'scheduled' 
    },
    qrGenerated: { type: Boolean, default: false },
    cancelledAt: { type: Date },
    cancelReason: { type: String }
  },
  { timestamps: true }
);

ScheduleSchema.index({ teacherId: 1, date: 1 });
ScheduleSchema.index({ subjectId: 1, date: 1 });

export default mongoose.model('Schedule', ScheduleSchema);
