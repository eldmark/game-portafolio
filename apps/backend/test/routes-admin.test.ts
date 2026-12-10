/* eslint-disable @typescript-eslint/no-explicit-any -- loosely typed fixtures and JSON bodies */
import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { adminToken, mockPrisma, startServer } from './helpers/harness.js';

type Call = { op: string; args: any };

/** A model delegate that records every call and returns a canned value per operation. */
function model(calls: Call[], name: string, results: Record<string, unknown> = {}) {
  return new Proxy(
    {},
    {
      get: (_t, op: string) => async (args: unknown) => {
        if (name === 'user' && op === 'findUnique' && (args as any)?.select?.name) {
          return (args as any).where.id === 'admin-1'
            ? { id: 'admin-1', email: 'admin@example.com', name: 'Admin' }
            : null;
        }
        calls.push({ op: `${name}.${op}`, args });
        const r = results[op];
        return typeof r === 'function' ? (r as (a: unknown) => unknown)(args) : (r ?? { id: 'new-id', ...(args as any)?.data });
      },
    },
  );
}

async function setup(t: Parameters<typeof mockPrisma>[0], results: Record<string, Record<string, unknown>> = {}) {
  const calls: Call[] = [];
  const names = ['project', 'skill', 'experience', 'goal', 'trophy', 'post', 'devlogEntry', 'user'];
  mockPrisma(t, Object.fromEntries(names.map((n) => [n, model(calls, n, results[n])])) as never);
  const { request } = await startServer(t);
  const token = adminToken('admin-1');
  return { calls, request, token };
}

const project = {
  title: 'Proj',
  slug: 'proj',
  description: 'A long enough description',
  architecture: 'a',
  challenges: ['x'],
  stack: ['ts'],
  stackReasoning: 'r',
  featured: false,
  media: [{ type: 'image', url: 'https://x.test/a.png', alt: 'a' }],
};

test('admin session is validated and a deleted account cannot write', async (t) => {
  const { request, token, calls } = await setup(t);
  const session = await request('GET', '/admin/session', { token });
  assert.equal(session.status, 200);
  assert.equal(session.headers.get('cache-control'), 'no-store');
  assert.deepEqual(session.json.data, { id: 'admin-1', email: 'admin@example.com', name: 'Admin' });

  const update = await request('PATCH', '/admin/experiences/experience-1', {
    token: adminToken('deleted-admin'),
    body: { role: 'Engineer' },
  });
  assert.equal(update.status, 401);
  assert.equal(calls.length, 0);
});

test('content import validates all entries and imports without duplicating existing rows', async (t) => {
  const { request, token } = await setup(t);
  const calls: Call[] = [];
  const trophy = { title: 'Milestone', description: 'Shipped a new feature', category: 'Technical', dateEarned: '2026-12-01' };
  const tx = {
    project: model(calls, 'project', { findMany: [{ slug: 'existing' }] }),
    trophy: model(calls, 'trophy', { findMany: [{ title: 'Earlier milestone', dateEarned: new Date(trophy.dateEarned) }] }),
  };
  mockPrisma(t, {
    $transaction: (callback: (db: typeof tx) => unknown, options: unknown) => {
      assert.deepEqual(options, { isolationLevel: 'Serializable' });
      return callback(tx);
    },
  } as never);
  const invalid = await request('POST', '/admin/import', {
    token,
    body: { projects: [project], trophies: [{ ...trophy, dateEarned: '2026-02-30' }] },
  });
  assert.equal(invalid.status, 400);
  assert.match(invalid.json.error, /trophies\.0\.dateEarned/);
  assert.equal(calls.length, 0);
  assert.equal((await request('POST', '/admin/import', { body: { projects: [project] } })).status, 401);

  const imported = await request('POST', '/admin/import', {
    token,
    body: {
      projects: [project, { ...project, slug: 'existing' }, project],
      trophies: [trophy, { ...trophy, title: 'Earlier milestone' }, trophy],
    },
  });
  assert.equal(imported.status, 200);
  assert.deepEqual(imported.json.data, { projects: { added: 1, skipped: 2 }, trophies: { added: 1, skipped: 2 } });
  assert.equal(calls.filter((call) => call.op === 'project.create').length, 1);
  assert.equal(calls.filter((call) => call.op === 'trophy.create').length, 1);
});

test('users: list, create with hashed password, duplicate, validation', async (t) => {
  const { calls, request, token } = await setup(t, {
    user: {
      findMany: [{ id: 'u1', email: 'a@b.co' }],
      findUnique: (a: any) => (a.where.email === 'dup@example.com' ? { id: 'dup' } : null),
      create: (a: any) => ({ id: 'u2', email: a.data.email, name: a.data.name }),
    },
  });

  const list = await request('GET', '/admin/users', { token });
  assert.deepEqual(list.json.data, [{ id: 'u1', email: 'a@b.co' }]);

  const created = await request('POST', '/admin/users', {
    token,
    body: { email: 'new@example.com', password: 'a-long-password', name: '  Neo ' },
  });
  assert.equal(created.status, 201);
  const data = calls.find((c) => c.op === 'user.create')!.args.data;
  assert.notEqual(data.password, 'a-long-password');
  assert.ok(await bcrypt.compare('a-long-password', data.password));
  assert.equal(data.name, 'Neo');

  const noName = await request('POST', '/admin/users', { token, body: { email: 'x@example.com', password: 'a-long-password', name: null } });
  assert.equal(noName.status, 201);
  assert.equal(calls.filter((c) => c.op === 'user.create')[1]!.args.data.name, null);

  const dup = await request('POST', '/admin/users', { token, body: { email: 'dup@example.com', password: 'a-long-password' } });
  assert.equal(dup.status, 400);
  assert.equal(dup.json.error, 'A user with that email already exists');

  const short = await request('POST', '/admin/users', { token, body: { email: 'n@example.com', password: 'short' } });
  assert.equal(short.status, 422);
});

test('users: delete guards self, missing and success', async (t) => {
  const { calls, request, token } = await setup(t, {
    user: { findUnique: (a: any) => (a.where.id === 'u9' ? { id: 'u9' } : null) },
  });

  const self = await request('DELETE', '/admin/users/admin-1', { token });
  assert.equal(self.status, 403);
  assert.equal(self.json.error, 'You cannot delete the account you are currently using');

  const missing = await request('DELETE', '/admin/users/ghost', { token });
  assert.equal(missing.status, 404);
  assert.equal(calls.some((c) => c.op === 'user.delete'), false);

  const ok = await request('DELETE', '/admin/users/u9', { token });
  assert.equal(ok.status, 204);
  assert.deepEqual(calls.find((c) => c.op === 'user.delete')!.args, { where: { id: 'u9' } });
});

test('projects: create, patch (with and without media), 404, delete, validation', async (t) => {
  const { calls, request, token } = await setup(t, {
    project: { findUnique: (a: any) => (a.where.id === 'p1' ? { id: 'p1' } : null) },
  });

  const created = await request('POST', '/admin/projects', { token, body: project });
  assert.equal(created.status, 201);
  const createArgs = calls.find((c) => c.op === 'project.create')!.args;
  assert.deepEqual(createArgs.data.media.create, [{ type: 'image', url: 'https://x.test/a.png', alt: 'a', orderIndex: 0 }]);
  assert.equal(createArgs.data.slug, 'proj');
  assert.deepEqual(createArgs.include, { media: true });

  const withMedia = await request('PATCH', '/admin/projects/p1', { token, body: { title: 'New', media: project.media } });
  assert.equal(withMedia.status, 200);
  const updates = calls.filter((c) => c.op === 'project.update');
  assert.deepEqual(updates[0]!.args.data.media.deleteMany, {});
  assert.equal(updates[0]!.args.data.title, 'New');

  await request('PATCH', '/admin/projects/p1', { token, body: { title: 'Only' } });
  const titleOnly = calls.filter((c) => c.op === 'project.update')[1]!.args.data;
  assert.equal(titleOnly.title, 'Only');
  // a patch that leaves fields out must not reset them to their defaults
  assert.equal(titleOnly.media, undefined);
  assert.equal('featured' in titleOnly, false);

  const missing = await request('PATCH', '/admin/projects/ghost', { token, body: { title: 'x2' } });
  assert.equal(missing.status, 404);
  assert.equal(missing.json.error, 'Project not found');

  assert.equal((await request('POST', '/admin/projects', { token, body: { title: 'x' } })).status, 422);

  assert.equal((await request('DELETE', '/admin/projects/p1', { token })).status, 204);
  assert.deepEqual(calls.find((c) => c.op === 'project.delete')!.args, { where: { id: 'p1' } });
});

test('skills: create, patch, delete, validation', async (t) => {
  const { calls, request, token } = await setup(t);
  const skill = { name: 'TS', category: 'lang', level: 4, reasoning: 'r', appliedIn: ['a'] };

  const created = await request('POST', '/admin/skills', { token, body: skill });
  assert.equal(created.status, 201);
  assert.deepEqual(calls[0]!.args, { data: skill });

  const patched = await request('PATCH', '/admin/skills/s1', { token, body: { level: 2 } });
  assert.equal(patched.status, 200);
  assert.deepEqual(calls[1]!.args, { where: { id: 's1' }, data: { level: 2 } });

  assert.equal((await request('PATCH', '/admin/skills/s1', { token, body: { level: 9 } })).status, 422);
  assert.equal((await request('POST', '/admin/skills', { token, body: {} })).status, 422);
  assert.equal((await request('DELETE', '/admin/skills/s1', { token })).status, 204);
  assert.equal(calls[2]!.op, 'skill.delete');
});

test('experiences: dates are converted on create and patch', async (t) => {
  const { calls, request, token } = await setup(t);
  const exp = { company: 'C', role: 'R', description: 'long enough text', startDate: '2024-01-01', endDate: null, technologies: ['x'] };

  assert.equal((await request('POST', '/admin/experiences', { token, body: exp })).status, 201);
  assert.ok(calls[0]!.args.data.startDate instanceof Date);
  assert.equal(calls[0]!.args.data.endDate, null);

  await request('POST', '/admin/experiences', { token, body: { ...exp, endDate: '2025-01-01' } });
  assert.ok(calls[1]!.args.data.endDate instanceof Date);

  await request('PATCH', '/admin/experiences/e1', { token, body: { startDate: '2024-06-01', endDate: '2025-06-01' } });
  assert.ok(calls[2]!.args.data.startDate instanceof Date && calls[2]!.args.data.endDate instanceof Date);
  await request('PATCH', '/admin/experiences/e1', { token, body: { endDate: null } });
  assert.equal(calls[3]!.args.data.endDate, null);
  assert.equal(calls[3]!.args.data.startDate, undefined);
  await request('PATCH', '/admin/experiences/e1', { token, body: { role: 'Z' } });
  assert.equal(calls[4]!.args.data.endDate, undefined);

  assert.equal((await request('POST', '/admin/experiences', { token, body: { ...exp, startDate: 'not a date' } })).status, 422);
  assert.equal((await request('DELETE', '/admin/experiences/e1', { token })).status, 204);
});

test('goals: target date handling, delete', async (t) => {
  const { calls, request, token } = await setup(t);
  const goal = { title: 'Goal', description: 'long enough', category: 'c', status: 'planned', orderIndex: 0 };

  assert.equal((await request('POST', '/admin/goals', { token, body: goal })).status, 201);
  assert.equal(calls[0]!.args.data.targetDate, null);
  await request('POST', '/admin/goals', { token, body: { ...goal, targetDate: '2027-01-01' } });
  assert.ok(calls[1]!.args.data.targetDate instanceof Date);

  await request('PATCH', '/admin/goals/g1', { token, body: { targetDate: '2027-02-01' } });
  assert.ok(calls[2]!.args.data.targetDate instanceof Date);
  await request('PATCH', '/admin/goals/g1', { token, body: { targetDate: null } });
  assert.equal(calls[3]!.args.data.targetDate, null);
  await request('PATCH', '/admin/goals/g1', { token, body: { status: 'done' } });
  assert.equal(calls[4]!.args.data.targetDate, undefined);
  assert.equal(calls[4]!.args.data.status, 'done');

  assert.equal((await request('PATCH', '/admin/goals/g1', { token, body: { status: 'nope' } })).status, 422);
  assert.equal((await request('DELETE', '/admin/goals/g1', { token })).status, 204);
});

test('trophies: dateEarned conversion, delete', async (t) => {
  const { calls, request, token } = await setup(t);
  const trophy = { title: 'Trophy', description: 'long enough', category: 'c', dateEarned: '2026-01-01' };

  assert.equal((await request('POST', '/admin/trophies', { token, body: trophy })).status, 201);
  assert.ok(calls[0]!.args.data.dateEarned instanceof Date);
  await request('PATCH', '/admin/trophies/t1', { token, body: { dateEarned: '2026-02-01' } });
  assert.ok(calls[1]!.args.data.dateEarned instanceof Date);
  await request('PATCH', '/admin/trophies/t1', { token, body: { title: 'Renamed' } });
  assert.equal(calls[2]!.args.data.dateEarned, undefined);
  assert.equal((await request('POST', '/admin/trophies', { token, body: { title: 'x' } })).status, 422);
  assert.equal((await request('DELETE', '/admin/trophies/t1', { token })).status, 204);
});

test('posts: publishedAt conversion, delete; devlog delete', async (t) => {
  const { calls, request, token } = await setup(t);
  const post = { title: 'Post', slug: 'post', body: 'long enough body' };

  assert.equal((await request('POST', '/admin/posts', { token, body: post })).status, 201);
  assert.equal(calls[0]!.args.data.publishedAt, undefined);
  await request('POST', '/admin/posts', { token, body: { ...post, publishedAt: '2026-01-01' } });
  assert.ok(calls[1]!.args.data.publishedAt instanceof Date);
  await request('PATCH', '/admin/posts/p1', { token, body: { publishedAt: '2026-03-01' } });
  assert.ok(calls[2]!.args.data.publishedAt instanceof Date);
  await request('PATCH', '/admin/posts/p1', { token, body: { title: 'T2' } });
  assert.equal(calls[3]!.args.data.publishedAt, undefined);
  assert.equal((await request('POST', '/admin/posts', { token, body: {} })).status, 422);
  assert.equal((await request('DELETE', '/admin/posts/p1', { token })).status, 204);

  assert.equal((await request('DELETE', '/admin/devlog/d1', { token })).status, 204);
  assert.deepEqual(calls.at(-1), { op: 'devlogEntry.delete', args: { where: { id: 'd1' } } });
});

test('unexpected database errors surface as 500 without leaking details', async (t) => {
  const logged = console.error;
  console.error = () => {};
  t.after(() => {
    console.error = logged;
  });
  const { request, token } = await setup(t, {
    skill: {
      delete: () => {
        throw new Error('secret db detail');
      },
    },
  });
  const res = await request('DELETE', '/admin/skills/s1', { token });
  assert.equal(res.status, 500);
  assert.equal(res.json.error, 'Unexpected server error');
  assert.equal(res.text.includes('secret'), false);
});
