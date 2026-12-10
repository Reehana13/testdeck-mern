import { describe, expect, it } from 'vitest';
import { toCsv } from '../src/utils/csv.js';
import { api, createProject, registerUser, validTestCase } from './helpers.js';

describe('Export, health and error handling', () => {
  it('exports test cases and bugs as CSV', async () => {
    const { auth } = await registerUser();
    const p = await createProject(auth, { key: 'EXP' });
    const base = `/api/projects/${p._id}`;
    const tc = (await api().post(`${base}/test-cases`).set(auth).send(validTestCase({ title: 'Has, comma "quote"' }))).body.testCase;
    await api().post(`${base}/bugs`).set(auth).send({ title: '=HYPERLINK("x")', linkedTestCases: [tc._id] });

    const tcs = await api().get(`${base}/export/test-cases`).set(auth).expect(200);
    expect(tcs.headers['content-type']).toMatch(/text\/csv/);
    expect(tcs.headers['content-disposition']).toContain('exp-test-cases.csv');
    expect(tcs.text).toContain('"Has, comma ""quote"""');

    const bugs = await api().get(`${base}/export/bugs`).set(auth).expect(200);
    expect(bugs.text).toContain(`"'=HYPERLINK(""x"")"`);
    expect(bugs.text).toContain('TC-001');
    await api().get(`${base}/export/nope`).set(auth).expect(404);
  });

  it('csv helper joins arrays and leaves plain values untouched', () => {
    const csv = toCsv([{ label: 'A', value: (r) => r.a }, { label: 'B', value: (r) => r.b }], [{ a: ['x', 'y'], b: null }]);
    expect(csv).toBe('A,B\r\nx; y,\r\n');
  });

  it('reports health and returns JSON 404 for unknown routes', async () => {
    const health = await api().get('/api/health').expect(200);
    expect(health.body).toEqual({ status: 'ok', db: 'connected' });
    const res = await api().get('/api/unknown').expect(404);
    expect(res.body.error.message).toMatch(/Route not found/);
  });

  it('sets security headers and hides x-powered-by', async () => {
    const res = await api().get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });
});
