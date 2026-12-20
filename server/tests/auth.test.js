import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { registerAndGetAgent } from './helpers.js';

describe('Authentication & User API', () => {
  it('registers a new user, sets HTTP-only cookie, and omits passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Priya Verma',
      email: 'Priya@Example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe('priya@example.com');
    expect(res.body.data.user.currency).toBe('INR');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const cookies = res.headers['set-cookie'];
    expect(cookies).toBeDefined();
    expect(cookies[0]).toContain('token=');
    expect(cookies[0]).toContain('HttpOnly');
  });

  it('rejects duplicate email registration with 409', async () => {
    await registerAndGetAgent({ email: 'dup@example.com' });

    const res = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUP@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('EMAIL_EXISTS');
  });

  it('rejects invalid email and weak password with 400', async () => {
    const badEmailRes = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'not-an-email',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(badEmailRes.status).toBe(400);

    const weakPassRes = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'valid@example.com',
      password: 'short',
      confirmPassword: 'short',
    });
    expect(weakPassRes.status).toBe(400);

    const mismatchRes = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email: 'valid@example.com',
      password: 'Password123',
      confirmPassword: 'DifferentPassword',
    });
    expect(mismatchRes.status).toBe(400);
  });

  it('logs in with valid credentials and rejects incorrect password with 401', async () => {
    await registerAndGetAgent({
      email: 'login@example.com',
      password: 'MySecretPassword',
    });

    const okRes = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'MySecretPassword',
    });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.user.email).toBe('login@example.com');
    expect(okRes.body.data.user.passwordHash).toBeUndefined();
    expect(okRes.headers['set-cookie']).toBeDefined();

    const badRes = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password: 'WrongPassword',
    });
    expect(badRes.status).toBe(401);
    expect(badRes.body.success).toBe(false);
  });

  it('rejects protected endpoints without token or with invalid token', async () => {
    const noTokenRes = await request(app).get('/api/auth/me');
    expect(noTokenRes.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', ['token=invalid.jwt.token']);
    expect(badTokenRes.status).toBe(401);
  });

  it('clears authentication cookie on logout and updates profile name', async () => {
    const { agent } = await registerAndGetAgent({ name: 'Old Name' });

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.name).toBe('Old Name');

    const updateRes = await agent.patch('/api/users/me').send({ name: 'Updated Name' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.user.name).toBe('Updated Name');

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);

    const afterLogoutRes = await agent.get('/api/auth/me');
    expect(afterLogoutRes.status).toBe(401);
  });
});
