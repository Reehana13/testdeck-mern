// Seeds a demo account and a project. Usage: npm run seed  (uses MONGO_URI)
import fs from 'node:fs/promises';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Bug } from '../models/Bug.js';
import { Project } from '../models/Project.js';
import { TestCase } from '../models/TestCase.js';
import { User } from '../models/User.js';

export const DEMO_USER = { name: 'Demo Tester', email: 'demo@testdeck.dev' };

export async function seed({ reset = false } = {}) {
  if (!env.demoUserPassword) {
    throw new Error('DEMO_USER_PASSWORD must be set to seed demo data.');
  }
  const demoUser = { ...DEMO_USER, password: env.demoUserPassword };
  const data = JSON.parse(await fs.readFile(new URL('./data.json', import.meta.url), 'utf8'));
  if (reset) await User.deleteOne({ email: DEMO_USER.email });

  let user = await User.findOne({ email: DEMO_USER.email });
  if (user) {
    console.log('Demo data already present — skipping (run with --reset to recreate).');
    return user;
  }
  user = await User.create(demoUser);

  const project = await Project.create({ ...data.project, owner: user._id });
  const codeToId = new Map();
  for (const [i, tc] of data.testCases.entries()) {
    const code = `TC-${String(i + 1).padStart(3, '0')}`;
    const runs = tc.status && tc.status !== 'Not Run'
      ? [{ status: tc.status, actualResult: tc.actualResult || '', executedBy: user._id }]
      : [];
    const doc = await TestCase.create({
      ...tc, code, project: project._id, createdBy: user._id, runs, lastRunAt: runs.length ? new Date() : undefined,
    });
    codeToId.set(tc.ref || code, doc._id);
  }
  for (const [i, bug] of data.bugs.entries()) {
    await Bug.create({
      ...bug,
      code: `BUG-${String(i + 1).padStart(3, '0')}`,
      project: project._id,
      reportedBy: user._id,
      linkedTestCases: (bug.linkedTestCases || []).map((ref) => codeToId.get(ref)).filter(Boolean),
    });
  }
  await Project.updateOne(
    { _id: project._id },
    { testCaseSeq: data.testCases.length, bugSeq: data.bugs.length },
  );
  console.log(`Seeded ${data.testCases.length} test cases and ${data.bugs.length} bugs.`);
  console.log(`Sign in with ${DEMO_USER.email} and the password configured in DEMO_USER_PASSWORD.`);
  return user;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await connectDB(env.mongoUri);
  try {
    await seed({ reset: process.argv.includes('--reset') });
  } finally {
    await disconnectDB();
  }
  if (mongoose.connection.readyState !== 0) process.exit(0);
}
