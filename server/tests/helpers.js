import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();
export const api = () => request(app);

let n = 0;
export async function registerUser(overrides = {}) {
  n += 1;
  const body = { name: 'QA Tester', email: `tester${n}@example.com`, password: 'Password123!', ...overrides };
  const res = await api().post('/api/auth/register').send(body).expect(201);
  return { token: res.body.token, user: res.body.user, auth: { Authorization: `Bearer ${res.body.token}` } };
}

export async function createProject(auth, overrides = {}) {
  const res = await api()
    .post('/api/projects')
    .set(auth)
    .send({ name: 'Code0 QA', key: 'CZ', ...overrides })
    .expect(201);
  return res.body.project;
}

export const validTestCase = (overrides = {}) => ({
  title: 'Index a public repository',
  area: 'Repository Indexing',
  steps: '1. Open repo\n2. Run indexer',
  expectedResult: 'Index completes',
  ...overrides,
});
