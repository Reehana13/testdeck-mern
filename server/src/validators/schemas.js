import mongoose from 'mongoose';
import { z } from 'zod';
import {
  BUG_PRIORITIES, BUG_STATUSES, BUG_TYPES, PRIORITIES, RUN_STATUSES, SEVERITIES, TEST_STATUSES,
} from '../utils/constants.js';

const text = (max = 5000) => z.string().trim().max(max, `Must be at most ${max} characters`);
// A missing field and an empty one get the same human-readable message.
const requiredText = (label, max = 5000) =>
  z
    .string({ error: (issue) => (issue.input === undefined ? `${label} is required` : `${label} must be text`) })
    .trim()
    .max(max, `${label} must be at most ${max} characters`)
    .min(1, `${label} is required`);
// Normalise before validating so pasted emails with whitespace/case still pass.
const email = z.string().trim().toLowerCase().pipe(z.email('A valid email is required'));
const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'Invalid id');

export const registerSchema = z.object({
  name: requiredText('Name', 60).min(2, 'Name must be at least 2 characters'),
  email,
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

export const projectSchema = z.object({
  name: requiredText('Project name', 80),
  key: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z][A-Z0-9]{1,5}$/, 'Key must be 2–6 letters/digits and start with a letter'),
  description: text(1000).optional(),
  repoUrl: z.union([z.literal(''), z.url('Repository URL must be a valid URL')]).optional(),
});
export const projectUpdateSchema = projectSchema.partial();

const testCaseBase = {
  title: requiredText('Title', 200),
  area: requiredText('Functional area', 80),
  priority: z.enum(PRIORITIES).optional(),
  preconditions: text().optional(),
  steps: requiredText('Test steps'),
  expectedResult: requiredText('Expected result'),
  actualResult: text().optional(),
  status: z.enum(TEST_STATUSES).optional(),
  evidence: text(2000).optional(),
};
export const testCaseSchema = z.object(testCaseBase);
export const testCaseUpdateSchema = z.object(testCaseBase).partial();

export const runSchema = z
  .object({
    status: z.enum(RUN_STATUSES),
    actualResult: text().optional(),
    notes: text(2000).optional(),
  })
  .refine((r) => r.status === 'Pass' || (r.actualResult && r.actualResult.length > 0), {
    message: 'Actual result is required when a run fails or is blocked',
    path: ['actualResult'],
  });

const bugBase = {
  title: requiredText('Title', 200),
  type: z.enum(BUG_TYPES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  priority: z.enum(BUG_PRIORITIES).optional(),
  status: z.enum(BUG_STATUSES).optional(),
  description: text().optional(),
  environment: text(2000).optional(),
  stepsToReproduce: text().optional(),
  expectedResult: text().optional(),
  actualResult: text().optional(),
  evidence: text(2000).optional(),
  retestNotes: text().optional(),
  linkedTestCases: z.array(objectId).max(50).optional(),
};
export const bugSchema = z.object(bugBase);
export const bugUpdateSchema = z.object(bugBase).partial();

const pageNumber = (fallback, max) => z.coerce.number().int().min(1).max(max).catch(fallback);

export const testCaseQuerySchema = z.object({
  status: z.enum(TEST_STATUSES).optional(),
  area: text(80).optional(),
  priority: z.enum(PRIORITIES).optional(),
  q: text(100).optional(),
  page: pageNumber(1, 10000),
  limit: pageNumber(50, 200),
});

export const bugQuerySchema = z.object({
  status: z.enum(BUG_STATUSES).optional(),
  type: z.enum(BUG_TYPES).optional(),
  severity: z.enum(SEVERITIES).optional(),
  q: text(100).optional(),
  page: pageNumber(1, 10000),
  limit: pageNumber(50, 200),
});
