import mongoose from 'mongoose';

const SubjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, trim: true },
    department: { type: String },
    year: { type: String },
  },
  { timestamps: true }
);

SubjectSchema.index({ code: 1 }, { unique: true });

export default mongoose.model('Subject', SubjectSchema);
