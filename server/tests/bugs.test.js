import { describe, expect, it } from 'vitest';
import { api, createProject, registerUser, validTestCase } from './helpers.js';

async function setup() {
  const user = await registerUser();
  const project = await createProject(user.auth);
  const base = `/api/projects/${project._id}`;
  const tc = (await api().post(`${base}/test-cases`).set(user.auth).send(validTestCase()).expect(201)).body.testCase;
  return { ...user, project, base, tc };
}

describe('Bugs API', () => {
  it('creates a bug with defaults and linked test cases', async () => {
    const { auth, base, tc } = await setup();
    const res = await api()
      .post(`${base}/bugs`)
      .set(auth)
      .send({ title: 'Arrow functions missing from index', linkedTestCases: [tc._id, tc._id] })
      .expect(201);
    expect(res.body.bug).toMatchObject({ code: 'BUG-001', type: 'Defect', severity: 'Medium', priority: 'P3', status: 'Open' });
    expect(res.body.bug.linkedTestCases).toHaveLength(1);
    const list = await api().get(`${base}/bugs`).set(auth).expect(200);
    expect(list.body.items[0].linkedTestCases[0].code).toBe('TC-001');
  });

  it("rejects links to another project's test cases", async () => {
    const { auth, tc } = await setup();
    const other = await createProject(auth, { key: 'OTH' });
    const res = await api()
      .post(`/api/projects/${other._id}/bugs`)
      .set(auth)
      .send({ title: 'Cross link', linkedTestCases: [tc._id] })
      .expect(400);
    expect(res.body.error.details[0].field).toBe('linkedTestCases');
    await api().post(`/api/projects/${other._id}/bugs`).set(auth).send({ title: 'x', linkedTestCases: ['bad'] }).expect(400);
  });

  it('requires retest notes before a bug can be Verified', async () => {
    const { auth, base } = await setup();
    const bug = (await api().post(`${base}/bugs`).set(auth).send({ title: 'B' })).body.bug;
    await api().patch(`${base}/bugs/${bug._id}`).set(auth).send({ status: 'Fixed' }).expect(200);
    const res = await api().patch(`${base}/bugs/${bug._id}`).set(auth).send({ status: 'Verified' }).expect(400);
    expect(res.body.error.details[0].field).toBe('retestNotes');
    const ok = await api()
      .patch(`${base}/bugs/${bug._id}`)
      .set(auth)
      .send({ status: 'Verified', retestNotes: 'Re-ran steps on v2.3.1 — fixed' })
      .expect(200);
    expect(ok.body.bug.status).toBe('Verified');
    await api().post(`${base}/bugs`).set(auth).send({ title: 'C', status: 'Verified' }).expect(400);
  });

  it('validates enums and filters by type, severity and status', async () => {
    const { auth, base } = await setup();
    await api().post(`${base}/bugs`).set(auth).send({ title: 'x', severity: 'Huge' }).expect(400);
    await api().post(`${base}/bugs`).set(auth).send({ title: 'High defect', severity: 'High' }).expect(201);
    await api().post(`${base}/bugs`).set(auth).send({ title: 'Idea', type: 'Feature Request', severity: 'Low' }).expect(201);
    expect((await api().get(`${base}/bugs?severity=High`).set(auth)).body.total).toBe(1);
    expect((await api().get(`${base}/bugs?type=Feature%20Request`).set(auth)).body.items[0].title).toBe('Idea');
    expect((await api().get(`${base}/bugs?status=Open&q=defect`).set(auth)).body.total).toBe(1);
  });

  it('deletes a bug and 404s afterwards', async () => {
    const { auth, base } = await setup();
    const bug = (await api().post(`${base}/bugs`).set(auth).send({ title: 'B' })).body.bug;
    await api().delete(`${base}/bugs/${bug._id}`).set(auth).expect(204);
    await api().get(`${base}/bugs/${bug._id}`).set(auth).expect(404);
  });
});
