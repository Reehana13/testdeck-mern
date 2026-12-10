import { Bug } from '../models/Bug.js';
import { TestCase } from '../models/TestCase.js';
import { AppError } from '../utils/AppError.js';
import { toCsv } from '../utils/csv.js';

const exporters = {
  'test-cases': async (projectId) => ({
    columns: [
      { label: 'Test Case ID', value: (r) => r.code },
      { label: 'Functional Area', value: (r) => r.area },
      { label: 'Test Scenario', value: (r) => r.title },
      { label: 'Priority', value: (r) => r.priority },
      { label: 'Preconditions', value: (r) => r.preconditions },
      { label: 'Test Steps', value: (r) => r.steps },
      { label: 'Expected Result', value: (r) => r.expectedResult },
      { label: 'Actual Result', value: (r) => r.actualResult },
      { label: 'Status', value: (r) => r.status },
      { label: 'Evidence', value: (r) => r.evidence },
      { label: 'Last Run', value: (r) => r.lastRunAt?.toISOString() },
    ],
    rows: await TestCase.find({ project: projectId }).sort({ code: 1 }).lean(),
  }),
  bugs: async (projectId) => ({
    columns: [
      { label: 'Bug ID', value: (r) => r.code },
      { label: 'Title', value: (r) => r.title },
      { label: 'Type', value: (r) => r.type },
      { label: 'Severity', value: (r) => r.severity },
      { label: 'Priority', value: (r) => r.priority },
      { label: 'Status', value: (r) => r.status },
      { label: 'Description', value: (r) => r.description },
      { label: 'Environment', value: (r) => r.environment },
      { label: 'Steps to Reproduce', value: (r) => r.stepsToReproduce },
      { label: 'Expected Result', value: (r) => r.expectedResult },
      { label: 'Actual Result', value: (r) => r.actualResult },
      { label: 'Evidence', value: (r) => r.evidence },
      { label: 'Retest Notes', value: (r) => r.retestNotes },
      { label: 'Linked Test Cases', value: (r) => r.linkedTestCases.map((t) => t.code) },
    ],
    rows: await Bug.find({ project: projectId }).sort({ code: 1 }).populate('linkedTestCases', 'code').lean(),
  }),
};

export async function exportCsv(req, res) {
  const exporter = exporters[req.params.type];
  if (!exporter) throw AppError.notFound('Export type');
  const { columns, rows } = await exporter(req.project._id);
  const filename = `${req.project.key.toLowerCase()}-${req.params.type}.csv`;
  res.set('Content-Type', 'text/csv; charset=utf-8');
  res.set('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(toCsv(columns, rows));
}
