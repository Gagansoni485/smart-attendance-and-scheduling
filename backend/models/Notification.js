import mongoose from 'mongoose';

const NotificationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    type: { type: String, enum: ['reminder', 'alert', 'system', 'schedule', 'response'], default: 'system' },
    sentAt: { type: Date, default: Date.now },
    isRead: { type: Boolean, default: false },
    
    // For schedule notifications
    scheduleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Schedule' },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    
    // For responses
    parentNotificationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Notification' },
    responseText: { type: String },
    respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    
    // For targeting
    targetRole: { type: String, enum: ['student', 'teacher', 'admin'] },
    targetDepartment: { type: String },
    targetYear: { type: String },
    
    // Response tracking
    allowResponses: { type: Boolean, default: false },
    responses: [{
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      text: { type: String },
      createdAt: { type: Date, default: Date.now }
    }]
  },
  { timestamps: true }
);

NotificationSchema.index({ userId: 1, sentAt: -1 });
NotificationSchema.index({ scheduleId: 1 });
NotificationSchema.index({ parentNotificationId: 1 });

export default mongoose.model('Notification', NotificationSchema);
