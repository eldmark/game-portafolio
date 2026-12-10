/* eslint-disable @typescript-eslint/no-explicit-any -- loosely typed fixtures and JSON bodies */
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { WEBHOOK_SECRET, mockPrisma, startServer } from './helpers/harness.js';

const sign = (raw: string, secret = WEBHOOK_SECRET) =>
  'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex');

const commit = (id: string) => ({ id, message: 'm', url: `https://github.com/a/b/commit/${id}` });

async function setup(t: Parameters<typeof mockPrisma>[0]) {
  const created: any[] = [];
  mockPrisma(t, {
    devlogEntry: {
      create: async ({ data }: any) => {
        created.push(data);
        return { id: 'dev1' };
      },
    },
  });
  const { request } = await startServer(t);

  const post = (payload: unknown, opts: { event?: string; signature?: string | null } = {}) => {
    const raw = JSON.stringify(payload);
    const headers: Record<string, string> = { 'content-type': 'application/json', 'x-github-event': opts.event ?? 'push' };
    if (opts.signature !== null) headers['x-hub-signature-256'] = opts.signature ?? sign(raw);
    return request('POST', '/webhooks/github', { raw, headers });
  };
  return { created, post };
}

test('webhook rejects missing and invalid signatures', async (t) => {
  const { created, post } = await setup(t);
  const payload = { ref: 'refs/heads/main', repository: { full_name: 'a/b' }, commits: [commit('1')] };

  const missing = await post(payload, { signature: null });
  assert.equal(missing.status, 401);
  assert.equal(missing.json.error, 'Missing signature');

  const invalid = await post(payload, { signature: sign(JSON.stringify(payload), 'other-secret') });
  assert.equal(invalid.status, 401);
  assert.equal(invalid.json.error, 'Invalid signature');
  assert.equal(created.length, 0);
});

test('webhook skips non-push events, empty pushes and untracked branches', async (t) => {
  const { created, post } = await setup(t);
  const base = { ref: 'refs/heads/main', repository: { full_name: 'a/b' }, commits: [commit('1')] };

  const ping = await post({ zen: 'hi' }, { event: 'ping' });
  assert.deepEqual(ping.json.data, { skipped: true, reason: 'not a push event' });

  const empty = await post({ ...base, commits: [] });
  assert.deepEqual(empty.json.data, { skipped: true, reason: 'no commits' });

  const other = await post({ ...base, ref: 'refs/heads/feature/x' });
  assert.deepEqual(other.json.data, { skipped: true, reason: 'branch not tracked' });
  assert.equal(created.length, 0);

  const malformed = await post({ ref: 1 });
  assert.equal(malformed.status, 422);
});

test('webhook stores a devlog entry for a push to main', async (t) => {
  const { created, post } = await setup(t);
  const res = await post({
    ref: 'refs/heads/master',
    repository: { full_name: 'eldmark/portfolio' },
    commits: [commit('aaa'), commit('bbb')],
  });
  assert.equal(res.status, 201);
  assert.deepEqual(res.json.data, { id: 'dev1' });
  assert.equal(created[0].repo, 'eldmark/portfolio');
  assert.equal(created[0].branch, 'master');
  assert.equal(created[0].commitSha, 'bbb');
  assert.equal(created[0].commitUrl, 'https://github.com/a/b/commit/bbb');
  assert.equal(created[0].commitCount, 2);
  assert.equal(typeof created[0].message, 'string');
  assert.ok(created[0].message.length > 0);
});
