import mongoose from 'mongoose';
import { BUG_PRIORITIES, BUG_STATUSES, BUG_TYPES, SEVERITIES } from '../utils/constants.js';

const bugSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    code: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    type: { type: String, enum: BUG_TYPES, default: 'Defect' },
    severity: { type: String, enum: SEVERITIES, default: 'Medium' },
    priority: { type: String, enum: BUG_PRIORITIES, default: 'P3' },
    status: { type: String, enum: BUG_STATUSES, default: 'Open', index: true },
    description: { type: String, trim: true, default: '' },
    environment: { type: String, trim: true, default: '' },
    stepsToReproduce: { type: String, trim: true, default: '' },
    expectedResult: { type: String, trim: true, default: '' },
    actualResult: { type: String, trim: true, default: '' },
    evidence: { type: String, trim: true, default: '' },
    retestNotes: { type: String, trim: true, default: '' },
    linkedTestCases: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TestCase' }],
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

bugSchema.index({ project: 1, code: 1 }, { unique: true });

bugSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const Bug = mongoose.model('Bug', bugSchema);
