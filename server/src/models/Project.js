import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    key: { type: String, required: true, uppercase: true, trim: true },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    repoUrl: { type: String, trim: true, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Per-project counters used to issue human-readable codes (TC-001, BUG-001).
    testCaseSeq: { type: Number, default: 0, select: false },
    bugSeq: { type: Number, default: 0, select: false },
  },
  { timestamps: true },
);

projectSchema.index({ owner: 1, key: 1 }, { unique: true });

projectSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    delete ret.testCaseSeq;
    delete ret.bugSeq;
    return ret;
  },
});

/** Atomically reserves the next sequence number for a counter field. */
projectSchema.statics.nextSequence = async function nextSequence(projectId, field) {
  const updated = await this.findByIdAndUpdate(
    projectId,
    { $inc: { [field]: 1 } },
    { returnDocument: 'after', projection: { [field]: 1 } },
  );
  return updated[field];
};

export const Project = mongoose.model('Project', projectSchema);
