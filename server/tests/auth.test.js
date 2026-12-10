import { describe, expect, it } from 'vitest';
import { User } from '../src/models/User.js';
import { api, registerUser } from './helpers.js';

describe('Auth API', () => {
  it('registers a user, hashes the password and never returns it', async () => {
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Ada', email: 'ADA@Example.com ', password: 'Password123!' })
      .expect(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user).toMatchObject({ name: 'Ada', email: 'ada@example.com' });
    expect(res.body.user.password).toBeUndefined();
    const stored = await User.findOne({ email: 'ada@example.com' }).select('+password');
    expect(stored.password).not.toBe('Password123!');
    expect(stored.password).toMatch(/^\$2[aby]\$/);
  });

  it('rejects invalid registration payloads with field-level details', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'A', email: 'nope', password: 'short' }).expect(400);
    const fields = res.body.error.details.map((d) => d.field).sort();
    expect(fields).toEqual(['email', 'name', 'password']);
  });

  it('rejects a duplicate email with 409', async () => {
    await registerUser({ email: 'dup@example.com' });
    const res = await api()
      .post('/api/auth/register')
      .send({ name: 'Dup', email: 'dup@example.com', password: 'Password123!' })
      .expect(409);
    expect(res.body.error.message).toMatch(/already exists/);
  });

  it('logs in with valid credentials and rejects wrong ones with a generic message', async () => {
    await registerUser({ email: 'login@example.com' });
    const ok = await api().post('/api/auth/login').send({ email: 'login@example.com', password: 'Password123!' }).expect(200);
    expect(ok.body.token).toBeTruthy();
    const wrongPw = await api().post('/api/auth/login').send({ email: 'login@example.com', password: 'nope' }).expect(401);
    const noUser = await api().post('/api/auth/login').send({ email: 'ghost@example.com', password: 'nope' }).expect(401);
    expect(wrongPw.body.error.message).toBe(noUser.body.error.message);
  });

  it('returns the current user for a valid token and 401 otherwise', async () => {
    const { auth, user } = await registerUser();
    const res = await api().get('/api/auth/me').set(auth).expect(200);
    expect(res.body.user._id).toBe(user._id);
    await api().get('/api/auth/me').expect(401);
    await api().get('/api/auth/me').set('Authorization', 'Bearer not-a-jwt').expect(401);
    await api().get('/api/auth/me').set('Authorization', 'Basic abc').expect(401);
  });

  it('returns 400 for malformed JSON', async () => {
    const res = await api().post('/api/auth/login').set('Content-Type', 'application/json').send('{"email":').expect(400);
    expect(res.body.error.message).toBe('Malformed JSON body');
  });
});
