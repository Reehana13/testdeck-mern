import { describe, expect, it } from 'vitest';
import { api, createProject, registerUser, validTestCase } from './helpers.js';

async function setup() {
  const user = await registerUser();
  const project = await createProject(user.auth);
  return { ...user, project, base: `/api/projects/${project._id}/test-cases` };
}

describe('Test cases API', () => {
  it('issues sequential per-project codes', async () => {
    const { auth, base } = await setup();
    const codes = [];
    for (let i = 0; i < 3; i += 1) {
      const res = await api().post(base).set(auth).send(validTestCase({ title: `Case ${i}` })).expect(201);
      codes.push(res.body.testCase.code);
    }
    expect(codes).toEqual(['TC-001', 'TC-002', 'TC-003']);
    expect((await api().post(base).set(auth).send(validTestCase())).body.testCase.status).toBe('Not Run');
  });

  it('never issues duplicate codes under concurrent creation', async () => {
    const { auth, base } = await setup();
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, i) => api().post(base).set(auth).send(validTestCase({ title: `C${i}` }))),
    );
    const codes = results.map((r) => r.body.testCase.code);
    expect(new Set(codes).size).toBe(10);
  });

  it('requires title, area, steps and expected result', async () => {
    const { auth, base } = await setup();
    const res = await api().post(base).set(auth).send({ title: '   ', priority: 'Urgent' }).expect(400);
    expect(res.body.error.details.map((d) => d.field).sort()).toEqual(['area', 'expectedResult', 'priority', 'steps', 'title']);
  });

  it('filters by status and area, searches, and paginates', async () => {
    const { auth, base } = await setup();
    const a = await api().post(base).set(auth).send(validTestCase({ title: 'Graph renders', area: 'Graph' }));
    await api().post(base).set(auth).send(validTestCase({ title: 'Chat answers', area: 'Chat' }));
    await api().post(base).set(auth).send(validTestCase({ title: 'Chat follow-up', area: 'Chat' }));
    await api().post(`${base}/${a.body.testCase._id}/runs`).set(auth).send({ status: 'Pass' }).expect(201);

    const pass = await api().get(`${base}?status=Pass`).set(auth).expect(200);
    expect(pass.body.items.map((t) => t.title)).toEqual(['Graph renders']);
    const chat = await api().get(`${base}?area=Chat`).set(auth).expect(200);
    expect(chat.body.total).toBe(2);
    const search = await api().get(`${base}?q=follow`).set(auth).expect(200);
    expect(search.body.items).toHaveLength(1);
    const regexSafe = await api().get(`${base}?q=${encodeURIComponent('(.*')}`).set(auth).expect(200);
    expect(regexSafe.body.total).toBe(0);
    const paged = await api().get(`${base}?limit=2&page=2`).set(auth).expect(200);
    expect(paged.body).toMatchObject({ total: 3, page: 2, pages: 2 });
    expect(paged.body.items).toHaveLength(1);
    expect(pass.body.areas).toEqual(['Chat', 'Graph']);
    await api().get(`${base}?status=Bogus`).set(auth).expect(400);
  });

  it('records runs with history and requires an actual result for failures', async () => {
    const { auth, base } = await setup();
    const tc = (await api().post(base).set(auth).send(validTestCase())).body.testCase;
    const bad = await api().post(`${base}/${tc._id}/runs`).set(auth).send({ status: 'Fail' }).expect(400);
    expect(bad.body.error.details[0].field).toBe('actualResult');
    await api().post(`${base}/${tc._id}/runs`).set(auth).send({ status: 'Fail', actualResult: 'Only 17 symbols' }).expect(201);
    const retest = await api().post(`${base}/${tc._id}/runs`).set(auth).send({ status: 'Pass' }).expect(201);
    expect(retest.body.testCase.status).toBe('Pass');
    expect(retest.body.testCase.runs.map((r) => r.status)).toEqual(['Fail', 'Pass']);
    const detail = await api().get(`${base}/${tc._id}`).set(auth).expect(200);
    expect(detail.body.testCase.runs[0].executedBy.name).toBe('QA Tester');
    await api().post(`${base}/${tc._id}/runs`).set(auth).send({ status: 'Not Run' }).expect(400);
  });

  it('updates and deletes, unlinking the test case from bugs', async () => {
    const { auth, base, project } = await setup();
    const tc = (await api().post(base).set(auth).send(validTestCase())).body.testCase;
    const upd = await api().patch(`${base}/${tc._id}`).set(auth).send({ priority: 'Critical' }).expect(200);
    expect(upd.body.testCase.priority).toBe('Critical');
    const bugBase = `/api/projects/${project._id}/bugs`;
    const bug = (await api().post(bugBase).set(auth).send({ title: 'B', linkedTestCases: [tc._id] }).expect(201)).body.bug;
    const linked = await api().get(`${base}/${tc._id}`).set(auth).expect(200);
    expect(linked.body.linkedBugs.map((b) => b.code)).toEqual(['BUG-001']);
    await api().delete(`${base}/${tc._id}`).set(auth).expect(204);
    await api().get(`${base}/${tc._id}`).set(auth).expect(404);
    const after = await api().get(`${bugBase}/${bug._id}`).set(auth).expect(200);
    expect(after.body.bug.linkedTestCases).toEqual([]);
  });

  it('returns 404 for unknown or malformed test case ids', async () => {
    const { auth, base } = await setup();
    await api().get(`${base}/507f1f77bcf86cd799439011`).set(auth).expect(404);
    await api().get(`${base}/xyz`).set(auth).expect(404);
    await api().patch(`${base}/xyz`).set(auth).send({ title: 'x' }).expect(404);
  });
});

describe('Validation messages', () => {
  it('uses the same readable message for missing and blank required fields', async () => {
    const { auth, base } = await setup();
    const res = await api().post(base).set(auth).send({ title: '' }).expect(400);
    const byField = Object.fromEntries(res.body.error.details.map((d) => [d.field, d.message]));
    expect(byField).toEqual({
      title: 'Title is required',
      area: 'Functional area is required',
      steps: 'Test steps is required',
      expectedResult: 'Expected result is required',
    });
  });
});
