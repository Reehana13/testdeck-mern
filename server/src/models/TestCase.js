import mongoose from 'mongoose';
import { PRIORITIES, RUN_STATUSES, TEST_STATUSES } from '../utils/constants.js';

const runSchema = new mongoose.Schema(
  {
    status: { type: String, enum: RUN_STATUSES, required: true },
    actualResult: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, default: '' },
    executedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    executedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const testCaseSchema = new mongoose.Schema(
  {
    project: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    code: { type: String, required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    area: { type: String, required: true, trim: true, maxlength: 80 },
    priority: { type: String, enum: PRIORITIES, default: 'Medium' },
    preconditions: { type: String, trim: true, default: '' },
    steps: { type: String, required: true, trim: true },
    expectedResult: { type: String, required: true, trim: true },
    actualResult: { type: String, trim: true, default: '' },
    status: { type: String, enum: TEST_STATUSES, default: 'Not Run', index: true },
    evidence: { type: String, trim: true, default: '' },
    runs: { type: [runSchema], default: [] },
    lastRunAt: { type: Date },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

testCaseSchema.index({ project: 1, code: 1 }, { unique: true });
testCaseSchema.index({ title: 'text', area: 'text', steps: 'text' });

testCaseSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

export const TestCase = mongoose.model('TestCase', testCaseSchema);
