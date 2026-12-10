import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installWindow, mockFetch } from './helpers/stubs';

installWindow();
const http = mockFetch();
const api = await import('../src/lib/api');
const { useAuthStore } = await import('../src/lib/auth-store');

beforeEach(() => {
  http.calls.length = 0;
  useAuthStore.getState().logout();
});

// With no VITE_API_URL the client talks to `${origin}/api`; the /api prefix must survive.
const ORIGIN = 'https://site.test';
const BASE = `${ORIGIN}/api`;
const DEFAULT_BASE = `${ORIGIN}/api`;
const last = () => http.calls.at(-1)!;
const headers = () => last().init.headers as Record<string, string>;

test('normalizeApiUrl falls back to the page origin, then to localhost without a window', () => {
  assert.equal(api.normalizeApiUrl(undefined), DEFAULT_BASE);
  assert.equal(api.normalizeApiUrl('   '), DEFAULT_BASE);
});

test('normalizeApiUrl keeps absolute and root-relative URLs, trimming trailing slashes', () => {
  assert.equal(api.normalizeApiUrl('https://api.example.com///'), 'https://api.example.com');
  assert.equal(api.normalizeApiUrl('/api/'), '/api');
});

test('normalizeApiUrl adds the page protocol to a bare host', () => {
  assert.equal(api.normalizeApiUrl('api.example.com:4000/'), 'https://api.example.com:4000');
});

test('normalizeApiUrl uses localhost when there is no window', () => {
  const g = globalThis as Record<string, unknown>;
  const saved = g.window;
  delete g.window;
  try {
    assert.equal(api.normalizeApiUrl(''), 'http://localhost:4000');
    assert.equal(api.normalizeApiUrl('host.test'), 'http://host.test');
  } finally {
    g.window = saved;
  }
});

test('buildApiUrl joins absolute bases with and without a leading slash', () => {
  assert.equal(api.buildApiUrl('https://a.test/api', '/projects'), 'https://a.test/api/projects');
  assert.equal(api.buildApiUrl('https://a.test', 'projects'), 'https://a.test/projects');
  assert.equal(api.buildApiUrl('/api', 'projects'), '/api/projects');
  assert.equal(api.buildApiUrl('/api', '/projects'), '/api/projects');
});

test('read endpoints unwrap { data } and hit the right URL', async () => {
  const cases: Array<[() => Promise<unknown>, string]> = [
    [api.getProjects, '/projects'],
    [api.getSkills, '/skills'],
    [api.getExperiences, '/experiences'],
    [api.getAnalyticsSummary, '/analytics/summary'],
    [api.getGoals, '/goals'],
    [api.getTrophies, '/trophies'],
    [api.getPosts, '/posts'],
    [api.getUsers, '/admin/users'],
  ];
  for (const [fn, path] of cases) {
    http.reply({ data: [path] });
    assert.deepEqual(await fn(), [path]);
    assert.equal(last().url, `${BASE}${path}`);
    assert.equal(last().init.method, undefined);
  }
});

test('query-string endpoints use their defaults and overrides', async () => {
  http.reply({ data: [] });
  await api.getAnalyticsTimeseries();
  assert.equal(last().url, `${BASE}/analytics/timeseries?days=30`);
  http.reply({ data: [] });
  await api.getAnalyticsTimeseries(7);
  assert.equal(last().url, `${BASE}/analytics/timeseries?days=7`);
  http.reply({ data: [] });
  await api.getDevlog();
  assert.equal(last().url, `${BASE}/devlog?limit=20`);
  http.reply({ data: [] });
  await api.getDevlog(3);
  assert.equal(last().url, `${BASE}/devlog?limit=3`);
});

test('requests send JSON content type and no Authorization when logged out', async () => {
  http.reply({ data: [] });
  await api.getProjects();
  assert.equal(headers()['Content-Type'], 'application/json');
  assert.equal('Authorization' in headers(), false);
});

test('requests carry the bearer token once logged in', async () => {
  useAuthStore.getState().setAuth('secret', { id: '1', email: 'e', name: null });
  http.reply({ data: [] });
  await api.getProjects();
  assert.equal(headers().Authorization, 'Bearer secret');
});

test('sendMessage POSTs the contact payload and returns data', async () => {
  const input = { name: 'A', email: 'a@b.c', message: 'hello there' } as never;
  http.reply({ data: { id: 'm1', emailDelivery: 'sent' } });
  const result = await api.sendMessage(input);
  assert.equal(last().url, `${BASE}/messages`);
  assert.equal(last().init.method, 'POST');
  assert.deepEqual(JSON.parse(last().init.body as string), input);
  assert.equal(result.id, 'm1');
});

test('trackVisit sends session, mode and a truncated device string', async () => {
  http.reply({ data: { id: 'v', sessionId: 's' } });
  await api.trackVisit('s', true);
  assert.equal(last().url, `${BASE}/visits`);
  assert.equal(last().init.method, 'POST');
  const body = JSON.parse(last().init.body as string);
  assert.equal(body.sessionId, 's');
  assert.equal(body.recruiterMode, true);
  assert.ok(typeof body.device === 'string' && body.device.length <= 80);
});

test('trackVisit reports "server" when there is no navigator', async () => {
  const g = globalThis as Record<string, unknown>;
  const desc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: undefined, configurable: true });
  try {
    http.reply({ data: {} });
    await api.trackVisit('s', false);
    assert.equal(JSON.parse(last().init.body as string).device, 'server');
  } finally {
    if (desc) Object.defineProperty(globalThis, 'navigator', desc);
    else delete g.navigator;
  }
});

test('logDialogue and endVisit hit their endpoints', async () => {
  http.reply({ data: {} });
  await api.logDialogue('s', 'intro.hello');
  assert.equal(last().url, `${BASE}/dialogue-logs`);
  assert.deepEqual(JSON.parse(last().init.body as string), { sessionId: 's', dialogueKey: 'intro.hello' });

  http.reply({ data: {} });
  await api.endVisit('s', 42, true);
  assert.equal(last().url, `${BASE}/visits/s`);
  assert.equal(last().init.method, 'PATCH');
  assert.deepEqual(JSON.parse(last().init.body as string), { duration: 42, recruiterMode: true });
});

test('login POSTs credentials and returns the token and user', async () => {
  http.reply({ data: { token: 't', user: { id: '1', email: 'e', name: null } } });
  const result = await api.login({ email: 'e', password: 'pw' } as never);
  assert.equal(last().url, `${BASE}/auth/login`);
  assert.equal(last().init.method, 'POST');
  assert.equal(result.token, 't');
});

test('admin create/update/delete wrappers use the right verb and path', async () => {
  const resources: Array<[string, (d: never) => Promise<unknown>, (id: string, d: never) => Promise<unknown>, (id: string) => Promise<unknown>]> = [
    ['projects', api.createProject as never, api.updateProject as never, api.deleteProject],
    ['skills', api.createSkill as never, api.updateSkill as never, api.deleteSkill],
    ['experiences', api.createExperience as never, api.updateExperience as never, api.deleteExperience],
    ['goals', api.createGoal as never, api.updateGoal as never, api.deleteGoal],
    ['trophies', api.createTrophy as never, api.updateTrophy as never, api.deleteTrophy],
    ['posts', api.createPost as never, api.updatePost as never, api.deletePost],
  ];
  for (const [name, create, update, remove] of resources) {
    http.reply({ data: { id: 'new' } });
    assert.deepEqual(await create({ title: 'x' } as never), { id: 'new' });
    assert.equal(last().url, `${BASE}/admin/${name}`);
    assert.equal(last().init.method, 'POST');
    assert.deepEqual(JSON.parse(last().init.body as string), { title: 'x' });

    http.reply({ data: { id: 'abc' } });
    await update('abc', { title: 'y' } as never);
    assert.equal(last().url, `${BASE}/admin/${name}/abc`);
    assert.equal(last().init.method, 'PATCH');

    http.reply(null, 200);
    await remove('abc');
    assert.equal(last().url, `${BASE}/admin/${name}/abc`);
    assert.equal(last().init.method, 'DELETE');
    assert.equal(last().init.body, undefined);
  }
});

test('user admin wrappers', async () => {
  http.reply({ data: { id: 'u', email: 'e' } });
  const created = await api.createUser({ email: 'e', password: 'p' });
  assert.equal(created.id, 'u');
  assert.equal(last().url, `${BASE}/admin/users`);
  assert.equal(last().init.method, 'POST');
  http.reply(null);
  await api.deleteUser('u');
  assert.equal(last().url, `${BASE}/admin/users/u`);
  assert.equal(last().init.method, 'DELETE');
});

test('an error response throws the server message', async () => {
  http.reply({ error: 'Invalid credentials' }, 401);
  await assert.rejects(api.getProjects(), { message: 'Invalid credentials' });
});

test('a 401 from an admin write clears the rejected session', async () => {
  useAuthStore.getState().setAuth('expired', { id: '1', email: 'e', name: null });
  http.reply({ error: 'Invalid or expired token' }, 401);
  await assert.rejects(api.updateExperience('experience-1', { role: 'Engineer' }));
  assert.equal(useAuthStore.getState().token, null);
  assert.equal(useAuthStore.getState().sessionExpired, true);
});

test('a delayed 401 does not clear a newer session', async () => {
  const user = { id: '1', email: 'e', name: null };
  useAuthStore.getState().setAuth('old', user);
  http.reply({ error: 'Invalid or expired token' }, 401);
  const load = api.getAdminSession();
  useAuthStore.getState().setAuth('new', user);
  await assert.rejects(load);
  assert.equal(useAuthStore.getState().token, 'new');
});

test('an error response without a message throws a generic one', async () => {
  http.reply({}, 500);
  await assert.rejects(api.getProjects(), { message: 'Request failed' });
  http.reply(undefined, 502); // body that is not JSON
  await assert.rejects(api.getProjects(), { message: 'Request failed' });
});

test('a non-JSON success body resolves to null payload handling', async () => {
  http.reply(undefined, 200);
  await assert.rejects(api.getProjects(), TypeError); // null.data
});
