import { Bug } from '../models/Bug.js';
import { TestCase } from '../models/TestCase.js';
import { SEVERITIES, TEST_STATUSES } from '../utils/constants.js';

const zeroCounts = (keys) => Object.fromEntries(keys.map((k) => [k, 0]));

/** Builds dashboard metrics and a coverage matrix (area × status) for a project. */
export async function buildProjectSummary(projectId) {
  const [byAreaStatus, bugAgg] = await Promise.all([
    TestCase.aggregate([
      { $match: { project: projectId } },
      { $group: { _id: { area: '$area', status: '$status' }, count: { $sum: 1 } } },
    ]),
    Bug.aggregate([
      { $match: { project: projectId } },
      {
        $facet: {
          byType: [{ $group: { _id: '$type', count: { $sum: 1 } } }],
          bySeverity: [{ $match: { type: 'Defect' } }, { $group: { _id: '$severity', count: { $sum: 1 } } }],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
        },
      },
    ]),
  ]);

  const testsByStatus = zeroCounts(TEST_STATUSES);
  const areas = new Map();
  for (const { _id, count } of byAreaStatus) {
    testsByStatus[_id.status] += count;
    if (!areas.has(_id.area)) areas.set(_id.area, { area: _id.area, total: 0, ...zeroCounts(TEST_STATUSES) });
    const row = areas.get(_id.area);
    row[_id.status] += count;
    row.total += count;
  }

  const totalTests = Object.values(testsByStatus).reduce((a, b) => a + b, 0);
  const executed = totalTests - testsByStatus['Not Run'];
  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]));
  const facets = bugAgg[0] || { byType: [], bySeverity: [], byStatus: [] };
  const bugsBySeverity = { ...zeroCounts(SEVERITIES), ...toMap(facets.bySeverity) };
  const bugsByStatus = toMap(facets.byStatus);
  const openStatuses = ['Open', 'In Progress', 'Fixed'];

  return {
    tests: {
      total: totalTests,
      executed,
      byStatus: testsByStatus,
      passRate: executed ? Math.round((testsByStatus.Pass / executed) * 1000) / 10 : 0,
      executionProgress: totalTests ? Math.round((executed / totalTests) * 1000) / 10 : 0,
    },
    coverage: [...areas.values()].sort((a, b) => a.area.localeCompare(b.area)),
    bugs: {
      total: facets.byType.reduce((a, r) => a + r.count, 0),
      open: openStatuses.reduce((a, s) => a + (bugsByStatus[s] || 0), 0),
      byType: toMap(facets.byType),
      bySeverity: bugsBySeverity,
      byStatus: bugsByStatus,
    },
  };
}
