import mongoose from 'mongoose';
import { Bug } from '../models/Bug.js';
import { Project } from '../models/Project.js';
import { TestCase } from '../models/TestCase.js';
import { AppError } from '../utils/AppError.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const formatCode = (prefix, n) => `${prefix}-${String(n).padStart(3, '0')}`;

async function findOwnedTestCase(req) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw AppError.notFound('Test case');
  const testCase = await TestCase.findOne({ _id: id, project: req.project._id });
  if (!testCase) throw AppError.notFound('Test case');
  return testCase;
}

export async function listTestCases(req, res) {
  const { status, area, priority, q, page, limit } = req.validatedQuery;
  const filter = { project: req.project._id };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (area) filter.area = area;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { code: rx }, { area: rx }];
  }
  const [items, total, areas] = await Promise.all([
    TestCase.find(filter).select('-runs').sort({ code: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    TestCase.countDocuments(filter),
    TestCase.distinct('area', { project: req.project._id }),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)), areas: areas.sort() });
}

export async function createTestCase(req, res) {
  const seq = await Project.nextSequence(req.project._id, 'testCaseSeq');
  const testCase = await TestCase.create({
    ...req.body,
    project: req.project._id,
    code: formatCode('TC', seq),
    createdBy: req.user._id,
  });
  res.status(201).json({ testCase });
}

export async function getTestCase(req, res) {
  const testCase = await findOwnedTestCase(req);
  await testCase.populate('runs.executedBy', 'name');
  const linkedBugs = await Bug.find({ linkedTestCases: testCase._id })
    .select('code title status severity type')
    .lean();
  res.json({ testCase, linkedBugs });
}

export async function updateTestCase(req, res) {
  const testCase = await findOwnedTestCase(req);
  testCase.set(req.body);
  await testCase.save();
  res.json({ testCase });
}

/** Records an execution: appends to run history and updates the current status. */
export async function recordRun(req, res) {
  const testCase = await findOwnedTestCase(req);
  const { status, actualResult = '', notes = '' } = req.body;
  const executedAt = new Date();
  testCase.runs.push({ status, actualResult, notes, executedBy: req.user._id, executedAt });
  testCase.status = status;
  testCase.actualResult = actualResult || (status === 'Pass' ? testCase.expectedResult : '');
  testCase.lastRunAt = executedAt;
  await testCase.save();
  res.status(201).json({ testCase });
}

export async function deleteTestCase(req, res) {
  const testCase = await findOwnedTestCase(req);
  await Bug.updateMany({ project: req.project._id }, { $pull: { linkedTestCases: testCase._id } });
  await testCase.deleteOne();
  res.status(204).end();
}
