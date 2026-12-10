import { describe, expect, it } from 'vitest';
import { Bug } from '../src/models/Bug.js';
import { TestCase } from '../src/models/TestCase.js';
import { api, createProject, registerUser, validTestCase } from './helpers.js';

describe('Projects API', () => {
  it('requires authentication', async () => {
    await api().get('/api/projects').expect(401);
  });

  it('creates, lists, updates and deletes a project', async () => {
    const { auth } = await registerUser();
    const project = await createProject(auth, { key: 'cz', repoUrl: 'https://github.com/bradtraversy/proshop-v2' });
    expect(project.key).toBe('CZ');
    expect(project.testCaseSeq).toBeUndefined();

    const list = await api().get('/api/projects').set(auth).expect(200);
    expect(list.body.projects).toHaveLength(1);
    expect(list.body.projects[0]).toMatchObject({ testCaseCount: 0, openBugCount: 0 });

    const upd = await api().patch(`/api/projects/${project._id}`).set(auth).send({ description: 'Updated' }).expect(200);
    expect(upd.body.project.description).toBe('Updated');

    await api().post(`/api/projects/${project._id}/test-cases`).set(auth).send(validTestCase()).expect(201);
    await api().delete(`/api/projects/${project._id}`).set(auth).expect(204);
    await api().get(`/api/projects/${project._id}`).set(auth).expect(404);
    expect(await TestCase.countDocuments()).toBe(0);
  });

  it('validates the project key and repository URL', async () => {
    const { auth } = await registerUser();
    const res = await api().post('/api/projects').set(auth).send({ name: 'X', key: '1', repoUrl: 'not a url' }).expect(400);
    expect(res.body.error.details.map((d) => d.field).sort()).toEqual(['key', 'repoUrl']);
  });

  it('rejects a duplicate key for the same owner but allows it for another user', async () => {
    const a = await registerUser();
    const b = await registerUser();
    await createProject(a.auth, { key: 'DUP' });
    const res = await api().post('/api/projects').set(a.auth).send({ name: 'Again', key: 'DUP' }).expect(409);
    expect(res.body.error.message).toMatch(/key already exists/);
    await createProject(b.auth, { key: 'DUP' });
  });

  it("hides other users' projects behind 404 and handles malformed ids", async () => {
    const owner = await registerUser();
    const intruder = await registerUser();
    const project = await createProject(owner.auth);
    await api().get(`/api/projects/${project._id}`).set(intruder.auth).expect(404);
    await api().get(`/api/projects/${project._id}/test-cases`).set(intruder.auth).expect(404);
    await api().delete(`/api/projects/${project._id}`).set(intruder.auth).expect(404);
    await api().get('/api/projects/not-an-id').set(owner.auth).expect(404);
  });

  it('builds a dashboard summary with a coverage matrix', async () => {
    const { auth } = await registerUser();
    const p = await createProject(auth);
    const base = `/api/projects/${p._id}`;
    const ids = [];
    for (const area of ['Indexing', 'Indexing', 'Chat']) {
      const res = await api().post(`${base}/test-cases`).set(auth).send(validTestCase({ area })).expect(201);
      ids.push(res.body.testCase._id);
    }
    await api().post(`${base}/test-cases/${ids[0]}/runs`).set(auth).send({ status: 'Pass' }).expect(201);
    await api().post(`${base}/test-cases/${ids[1]}/runs`).set(auth).send({ status: 'Fail', actualResult: 'Missing symbols' }).expect(201);
    await api().post(`${base}/bugs`).set(auth).send({ title: 'Arrow functions not indexed', severity: 'High' }).expect(201);
    await api().post(`${base}/bugs`).set(auth).send({ title: 'Rename command', type: 'Usability', status: 'Closed' }).expect(201);

    const { body } = await api().get(`${base}/summary`).set(auth).expect(200);
    expect(body.summary.tests).toMatchObject({ total: 3, executed: 2, passRate: 50, executionProgress: 66.7 });
    expect(body.summary.coverage).toEqual([
      { area: 'Chat', total: 1, 'Not Run': 1, Pass: 0, Fail: 0, Blocked: 0 },
      { area: 'Indexing', total: 2, 'Not Run': 0, Pass: 1, Fail: 1, Blocked: 0 },
    ]);
    expect(body.summary.bugs).toMatchObject({ total: 2, open: 1, byType: { Defect: 1, Usability: 1 } });
    expect(body.summary.bugs.bySeverity.High).toBe(1);
    expect(await Bug.countDocuments()).toBe(2);
  });
});
