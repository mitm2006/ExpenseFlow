import request from 'supertest';
import app from '../src/app.js';

export async function registerAndGetAgent(overrides = {}) {
  const agent = request.agent(app);
  const payload = {
    name: overrides.name || 'Alex Sharma',
    email: overrides.email || `alex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`,
    password: overrides.password || 'StrongPass123!',
    confirmPassword: overrides.confirmPassword || overrides.password || 'StrongPass123!',
  };

  const res = await agent.post('/api/auth/register').send(payload);
  return { agent, res, user: res.body?.data?.user, payload };
}
