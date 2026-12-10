import mongoose from 'mongoose';
import { Bug } from '../models/Bug.js';
import { Project } from '../models/Project.js';
import { TestCase } from '../models/TestCase.js';
import { AppError } from '../utils/AppError.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function findOwnedBug(req) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw AppError.notFound('Bug');
  const bug = await Bug.findOne({ _id: id, project: req.project._id });
  if (!bug) throw AppError.notFound('Bug');
  return bug;
}

/** Linked test cases must exist and belong to the same project. */
async function assertLinksInProject(projectId, ids = []) {
  const unique = [...new Set(ids)];
  if (!unique.length) return unique;
  const found = await TestCase.countDocuments({ _id: { $in: unique }, project: projectId });
  if (found !== unique.length) {
    throw AppError.badRequest('Validation failed', [
      { field: 'linkedTestCases', message: 'Linked test cases must belong to this project' },
    ]);
  }
  return unique;
}

/** A bug can only be marked Verified once retest evidence is recorded. */
function assertRetestNotes(status, retestNotes) {
  if (status === 'Verified' && !retestNotes) {
    throw AppError.badRequest('Validation failed', [
      { field: 'retestNotes', message: 'Retest notes are required to mark a bug as Verified' },
    ]);
  }
}

export async function listBugs(req, res) {
  const { status, type, severity, q, page, limit } = req.validatedQuery;
  const filter = { project: req.project._id };
  if (status) filter.status = status;
  if (type) filter.type = type;
  if (severity) filter.severity = severity;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ title: rx }, { code: rx }];
  }
  const [items, total] = await Promise.all([
    Bug.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('linkedTestCases', 'code title status')
      .lean(),
    Bug.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}

export async function createBug(req, res) {
  const linkedTestCases = await assertLinksInProject(req.project._id, req.body.linkedTestCases);
  assertRetestNotes(req.body.status, req.body.retestNotes);
  const seq = await Project.nextSequence(req.project._id, 'bugSeq');
  const bug = await Bug.create({
    ...req.body,
    linkedTestCases,
    project: req.project._id,
    code: `BUG-${String(seq).padStart(3, '0')}`,
    reportedBy: req.user._id,
  });
  res.status(201).json({ bug });
}

export async function getBug(req, res) {
  const bug = await findOwnedBug(req);
  await bug.populate([
    { path: 'linkedTestCases', select: 'code title status' },
    { path: 'reportedBy', select: 'name' },
  ]);
  res.json({ bug });
}

export async function updateBug(req, res) {
  const bug = await findOwnedBug(req);
  const update = { ...req.body };
  if (update.linkedTestCases) {
    update.linkedTestCases = await assertLinksInProject(req.project._id, update.linkedTestCases);
  }
  assertRetestNotes(update.status ?? bug.status, update.retestNotes ?? bug.retestNotes);
  bug.set(update);
  await bug.save();
  await bug.populate('linkedTestCases', 'code title status');
  res.json({ bug });
}

export async function deleteBug(req, res) {
  const bug = await findOwnedBug(req);
  await bug.deleteOne();
  res.status(204).end();
}
