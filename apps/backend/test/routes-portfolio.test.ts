/* eslint-disable @typescript-eslint/no-explicit-any -- loosely typed fixtures and JSON bodies */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mockPrisma, startServer } from './helpers/harness.js';

const date = new Date('2026-01-02T03:04:05.000Z');

const projectRecord = {
  id: 'p1',
  title: 'Alpha',
  slug: 'alpha',
  description: 'desc',
  architecture: 'arch',
  challenges: ['c1', 5],
  stack: ['ts'],
  stackReasoning: 'because',
  githubUrl: null,
  liveUrl: null,
  thumbnail: null,
  gifDemo: null,
  featured: true,
  media: [
    { id: 'm1', type: 'video', url: 'https://x.test/v', alt: 'v', orderIndex: 0 },
    { id: 'm2', type: 'weird', url: 'https://x.test/i', alt: 'i', orderIndex: 1 },
  ],
};

test('GET /health and unknown routes', async (t) => {
  const { request } = await startServer(t);
  const health = await request('GET', '/health');
  assert.equal(health.status, 200);
  assert.deepEqual(health.json, { status: 'ok', service: 'interactive-portfolio-api' });

  const missing = await request('GET', '/nope');
  assert.equal(missing.status, 404);
  assert.equal(missing.json.error, 'Route not found');
});

test('CORS allows configured origins and rejects others', async (t) => {
  const logged = console.error;
  console.error = () => {};
  t.after(() => {
    console.error = logged;
  });
  const { request } = await startServer(t);
  const ok = await request('GET', '/health', { headers: { origin: 'http://allowed.test' } });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://allowed.test');

  const trailing = await request('GET', '/health', { headers: { origin: 'https://other.test' } });
  assert.equal(trailing.headers.get('access-control-allow-origin'), 'https://other.test');

  const bad = await request('GET', '/health', { headers: { origin: 'http://evil.test' } });
  assert.equal(bad.status, 500);
  assert.equal(bad.json.error, 'Unexpected server error');
});

test('projects: list, detail and 404', async (t) => {
  const calls: unknown[] = [];
  mockPrisma(t, {
    project: {
      findMany: async (args: unknown) => {
        calls.push(args);
        return [projectRecord];
      },
      findUnique: async ({ where }: { where: { slug: string } }) =>
        where.slug === 'alpha' ? projectRecord : null,
    },
  });
  const { request } = await startServer(t);

  const list = await request('GET', '/projects');
  assert.equal(list.status, 200);
  assert.deepEqual(list.json.data[0].challenges, ['c1']);
  assert.deepEqual(
    list.json.data[0].media.map((m: { type: string }) => m.type),
    ['video', 'image'],
  );
  assert.deepEqual((calls[0] as { orderBy: unknown }).orderBy, [
    { featured: 'desc' },
    { createdAt: 'desc' },
  ]);

  const one = await request('GET', '/projects/alpha');
  assert.equal(one.status, 200);
  assert.equal(one.json.data.slug, 'alpha');

  const none = await request('GET', '/projects/ghost');
  assert.equal(none.status, 404);
  assert.equal(none.json.error, 'Project not found');
});

test('skills, experiences, goals and trophies are mapped', async (t) => {
  mockPrisma(t, {
    skill: {
      findMany: async () => [
        { id: 's1', name: 'TS', category: 'lang', icon: null, level: 80, reasoning: 'r', appliedIn: ['a', 1] },
        { id: 's2', name: 'Go', category: 'lang', icon: 'go', level: 0, reasoning: 'r', appliedIn: 'x' },
      ],
    },
    experience: {
      findMany: async () => [
        { id: 'e1', company: 'C', role: 'R', description: 'd', startDate: date, endDate: null, technologies: ['x'] },
        { id: 'e2', company: 'C', role: 'R', description: 'd', startDate: date, endDate: date, technologies: null },
      ],
    },
    goal: {
      findMany: async () => [
        { id: 'g1', title: 'G', description: 'd', category: 'c', status: 'done', targetDate: date, orderIndex: 1, trophyId: null },
        { id: 'g2', title: 'G', description: 'd', category: 'c', status: 'bogus', targetDate: null, orderIndex: 2, trophyId: 't' },
      ],
    },
    trophy: {
      findMany: async () => [
        { id: 't1', title: 'T', description: 'd', icon: null, category: 'c', dateEarned: date, proofUrl: null },
      ],
    },
  });
  const { request } = await startServer(t);

  const skills = (await request('GET', '/skills')).json.data;
  assert.equal(skills[0].level, 4);
  assert.equal(skills[1].level, 1);
  assert.deepEqual(skills[0].appliedIn, ['a']);
  assert.deepEqual(skills[1].appliedIn, []);

  const exps = (await request('GET', '/experiences')).json.data;
  assert.equal(exps[0].endDate, null);
  assert.equal(exps[1].endDate, date.toISOString());
  assert.deepEqual(exps[1].technologies, []);

  const goals = (await request('GET', '/goals')).json.data;
  assert.equal(goals[0].status, 'done');
  assert.equal(goals[0].targetDate, date.toISOString());
  assert.equal(goals[1].status, 'planned');

  const trophies = (await request('GET', '/trophies')).json.data;
  assert.equal(trophies[0].dateEarned, date.toISOString());
});

test('posts: list, detail and 404', async (t) => {
  const post = { id: 'po1', title: 'T', slug: 'hello', body: 'b', projectId: null, publishedAt: date };
  mockPrisma(t, {
    post: {
      findMany: async () => [post],
      findUnique: async ({ where }: { where: { slug: string } }) => (where.slug === 'hello' ? post : null),
    },
  });
  const { request } = await startServer(t);

  const list = await request('GET', '/posts');
  assert.equal(list.json.data[0].publishedAt, date.toISOString());
  assert.equal((await request('GET', '/posts/hello')).json.data.slug, 'hello');
  const missing = await request('GET', '/posts/ghost');
  assert.equal(missing.status, 404);
  assert.equal(missing.json.error, 'Post not found');
});

test('devlog clamps the limit', async (t) => {
  const takes: number[] = [];
  mockPrisma(t, {
    devlogEntry: {
      findMany: async ({ take }: { take: number }) => {
        takes.push(take);
        return [
          { id: 'd1', repo: 'a/b', branch: 'main', commitSha: 's', commitUrl: 'https://x.test', message: 'm', commitCount: 2, createdAt: date },
        ];
      },
    },
  });
  const { request } = await startServer(t);

  const res = await request('GET', '/devlog');
  assert.equal(res.json.data[0].createdAt, date.toISOString());
  await request('GET', '/devlog?limit=999');
  await request('GET', '/devlog?limit=-4');
  await request('GET', '/devlog?limit=7');
  assert.deepEqual(takes, [20, 50, 1, 7]);
});

test('analytics summary and timeseries', async (t) => {
  mockPrisma(t, {
    $transaction: async () => [3, 1, { _avg: { duration: null } }, 2, [{ dialogueKey: 'k', _count: { dialogueKey: 2 } }]],
    $queryRaw: async () => [{ day: new Date('2026-03-04T00:00:00Z'), total: 5n, recruiter: 2n }],
    dialogueLog: { count: async () => 0, groupBy: async () => [] },
    userVisit: {
      count: async () => 0,
      aggregate: async () => ({}),
      groupBy: async ({ by }: { by: string[] }) =>
        by[0] === 'device'
          ? [
              { device: 'Mozilla iPhone Mobile', _count: { device: 2 } },
              { device: 'Mozilla iPad', _count: { device: 1 } },
              { device: 'X11 Linux', _count: { device: 4 } },
              { device: '', _count: { device: 1 } },
            ]
          : [
              { country: 'MX', _count: { country: 3 } },
              { country: null, _count: { country: 1 } },
            ],
    },
  });
  const { request } = await startServer(t);

  const summary = await request('GET', '/analytics/summary');
  assert.deepEqual(summary.json.data, {
    totalVisits: 3,
    recruiterVisits: 1,
    averageDuration: null,
    totalDialogueLogs: 2,
    popularDialogues: [{ dialogueKey: 'k', count: 2 }],
  });

  const series = await request('GET', '/analytics/timeseries?days=500');
  assert.deepEqual(series.json.data.visitsOverTime, [{ date: '2026-03-04', total: 5, recruiter: 2 }]);
  assert.deepEqual(series.json.data.deviceBreakdown, [
    { device: 'Desktop', count: 4 },
    { device: 'Mobile', count: 2 },
    { device: 'Tablet', count: 1 },
    { device: 'Unknown', count: 1 },
  ]);
  assert.deepEqual(series.json.data.countryBreakdown, [
    { country: 'MX', count: 3 },
    { country: 'Unknown', count: 1 },
  ]);
});

test('visits: create, patch, validation', async (t) => {
  const upserts: any[] = [];
  mockPrisma(t, {
    userVisit: {
      upsert: async (args: any) => {
        upserts.push(args);
        return { id: 'v1', sessionId: args.where.sessionId, duration: 42 };
      },
    },
  });
  const { request } = await startServer(t);

  const created = await request('POST', '/visits', { body: { sessionId: 'session-123', device: 'UA' } });
  assert.equal(created.status, 201);
  assert.deepEqual(created.json.data, { id: 'v1', sessionId: 'session-123' });
  assert.equal(upserts[0].create.recruiterMode, false);

  const bad = await request('POST', '/visits', { body: { sessionId: 'x' } });
  assert.equal(bad.status, 422);
  assert.equal(bad.json.error, 'Validation failed');

  const patched = await request('PATCH', '/visits/session-123', { body: { duration: 42 } });
  assert.equal(patched.status, 200);
  assert.equal(patched.json.data.duration, 42);
  assert.deepEqual(upserts[1].create, { sessionId: 'session-123', recruiterMode: false, duration: 42 });

  assert.equal((await request('PATCH', '/visits/session-123', { body: { duration: -1 } })).status, 422);
  assert.equal((await request('PATCH', '/visits/short', { body: { duration: 1 } })).status, 422);
});

test('dialogue-logs ensure the visit then create the log', async (t) => {
  const order: string[] = [];
  mockPrisma(t, {
    userVisit: {
      upsert: async () => {
        order.push('visit');
        return { id: 'v' };
      },
    },
    dialogueLog: {
      create: async ({ data }: any) => {
        order.push('log');
        assert.deepEqual(data, { sessionId: 'session-123', dialogueKey: 'intro' });
        return { id: 'l1', createdAt: date };
      },
    },
  });
  const { request } = await startServer(t);

  const ok = await request('POST', '/dialogue-logs', { body: { sessionId: 'session-123', dialogueKey: 'intro' } });
  assert.equal(ok.status, 201);
  assert.deepEqual(ok.json.data, { id: 'l1', createdAt: date.toISOString() });
  assert.deepEqual(order, ['visit', 'log']);
  assert.equal((await request('POST', '/dialogue-logs', { body: {} })).status, 422);
});

test('messages: stored, email falls back without Resend, then rate limited', async (t) => {
  const created: unknown[] = [];
  mockPrisma(t, {
    message: {
      create: async ({ data }: any) => {
        created.push(data);
        return { id: 'msg1', createdAt: date };
      },
    },
  });
  const warn = console.warn;
  console.warn = () => {};
  t.after(() => {
    console.warn = warn;
  });
  const { request } = await startServer(t);
  const body = { name: 'Ana', email: 'ana@example.com', message: 'Hello there, nice site' };

  const ok = await request('POST', '/messages', { body });
  assert.equal(ok.status, 201);
  assert.equal(ok.json.data.id, 'msg1');
  assert.equal(ok.json.data.emailDelivery, 'fallback');
  assert.equal(ok.json.data.contactEmail, 'delivered@resend.dev');
  assert.deepEqual(created[0], body);

  const invalid = await request('POST', '/messages', { body: { ...body, email: 'nope' } });
  assert.equal(invalid.status, 422);
  assert.equal(created.length, 1);

  // 2 requests used so far; the limit is 5 per window, so the 6th is rejected.
  for (let i = 0; i < 3; i++) assert.equal((await request('POST', '/messages', { body })).status, 201);
  const limited = await request('POST', '/messages', { body });
  assert.equal(limited.status, 429);
  assert.equal(limited.json.error, 'Too many messages sent, try again later');
});
