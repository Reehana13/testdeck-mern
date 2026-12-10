import { Bug } from '../models/Bug.js';
import { Project } from '../models/Project.js';
import { TestCase } from '../models/TestCase.js';
import { buildProjectSummary } from '../services/summary.js';

export async function listProjects(req, res) {
  const projects = await Project.find({ owner: req.user._id }).sort({ updatedAt: -1 }).lean();
  const ids = projects.map((p) => p._id);
  const [testCounts, bugCounts] = await Promise.all([
    TestCase.aggregate([{ $match: { project: { $in: ids } } }, { $group: { _id: '$project', count: { $sum: 1 } } }]),
    Bug.aggregate([
      { $match: { project: { $in: ids }, status: { $in: ['Open', 'In Progress', 'Fixed'] } } },
      { $group: { _id: '$project', count: { $sum: 1 } } },
    ]),
  ]);
  const tests = new Map(testCounts.map((r) => [String(r._id), r.count]));
  const bugs = new Map(bugCounts.map((r) => [String(r._id), r.count]));
  res.json({
    projects: projects.map(({ __v, ...p }) => ({
      ...p,
      testCaseCount: tests.get(String(p._id)) || 0,
      openBugCount: bugs.get(String(p._id)) || 0,
    })),
  });
}

export async function createProject(req, res) {
  const project = await Project.create({ ...req.body, owner: req.user._id });
  res.status(201).json({ project });
}

export function getProject(req, res) {
  res.json({ project: req.project });
}

export async function updateProject(req, res) {
  req.project.set(req.body);
  await req.project.save();
  res.json({ project: req.project });
}

export async function deleteProject(req, res) {
  const projectId = req.project._id;
  await Promise.all([TestCase.deleteMany({ project: projectId }), Bug.deleteMany({ project: projectId })]);
  await req.project.deleteOne();
  res.status(204).end();
}

export async function getSummary(req, res) {
  res.json({ summary: await buildProjectSummary(req.project._id) });
}
