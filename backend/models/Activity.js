import mongoose from 'mongoose';

const ActivitySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    role: { type: String },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    details: { type: Object, default: {} },
  },
  { timestamps: true }
);

export default mongoose.model('Activity', ActivitySchema);

