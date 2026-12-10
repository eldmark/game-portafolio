import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { adminToken, mockPrisma, startServer } from './helpers/harness.js';

const { verifyToken } = await import('../src/lib/auth.js');

test('login: success, bad password, unknown user, validation, then 429', async (t) => {
  const hash = await bcrypt.hash('correct-horse', 4);
  mockPrisma(t, {
    user: {
      findUnique: async ({ where }: { where: { email: string } }) =>
        where.email === 'admin@example.com'
          ? { id: 'u1', email: 'admin@example.com', name: 'Admin', password: hash }
          : null,
    },
  });
  const { request } = await startServer(t);

  const ok = await request('POST', '/auth/login', { body: { email: 'admin@example.com', password: 'correct-horse' } });
  assert.equal(ok.status, 200);
  assert.deepEqual(ok.json.data.user, { id: 'u1', email: 'admin@example.com', name: 'Admin' });
  assert.equal(JSON.stringify(ok.json).includes(hash), false);
  assert.deepEqual(
    { userId: verifyToken(ok.json.data.token).userId, email: verifyToken(ok.json.data.token).email },
    { userId: 'u1', email: 'admin@example.com' },
  );

  // Successful logins are not counted by the limiter; the next 5 failures are.
  const wrong = await request('POST', '/auth/login', { body: { email: 'admin@example.com', password: 'wrong-pass' } });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.json.error, 'Invalid credentials');

  const unknown = await request('POST', '/auth/login', { body: { email: 'who@example.com', password: 'whatever1' } });
  assert.equal(unknown.status, 401);
  assert.equal(unknown.json.error, 'Invalid credentials');

  const invalid = await request('POST', '/auth/login', { body: { email: 'nope', password: 'x' } });
  assert.equal(invalid.status, 422);
  assert.equal(invalid.json.error, 'Validation failed');

  // That is 3 counted failures (wrong, unknown, invalid); two more reach the limit.
  await request('POST', '/auth/login', { body: { email: 'who@example.com', password: 'whatever1' } });
  await request('POST', '/auth/login', { body: { email: 'who@example.com', password: 'whatever1' } });
  const limited = await request('POST', '/auth/login', { body: { email: 'who@example.com', password: 'whatever1' } });
  assert.equal(limited.status, 429);
  assert.equal(limited.json.error, 'Too many login attempts, try again later');
});

test('admin routes reject missing, malformed and invalid tokens', async (t) => {
  const { request } = await startServer(t);
  const missing = await request('GET', '/admin/users');
  assert.equal(missing.status, 401);
  assert.equal(missing.json.error, 'Missing or invalid authorization header');

  const noToken = await request('GET', '/admin/users', { headers: { authorization: 'Bearer  x' } });
  assert.equal(noToken.status, 401);
  assert.equal(noToken.json.error, 'Invalid token format');

  const bad = await request('GET', '/admin/users', { token: 'garbage' });
  assert.equal(bad.status, 401);
  assert.equal(bad.json.error, 'Invalid or expired token');

  mockPrisma(t, {
    user: {
      findUnique: async () => ({ id: 'admin-1', email: 'admin@example.com', name: null }),
      findMany: async () => [],
    },
  });
  const ok = await request('GET', '/admin/users', { token: adminToken() });
  assert.equal(ok.status, 200);
});
