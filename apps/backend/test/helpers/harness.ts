/* eslint-disable @typescript-eslint/no-explicit-any -- loosely typed fixtures and JSON bodies */
import type { TestContext } from 'node:test';
import type { AddressInfo } from 'node:net';

export const WEBHOOK_SECRET = 'webhook-test-secret';

process.env.JWT_SECRET ??= 'test-secret';
process.env.GITHUB_WEBHOOK_SECRET = WEBHOOK_SECRET;
process.env.CORS_ORIGIN = 'http://allowed.test, https://other.test/';
delete process.env.RESEND_API_KEY;

const { app } = await import('../../src/app.js');
const { prisma } = await import('../../src/lib/prisma.js');
const { signToken } = await import('../../src/lib/auth.js');

type Handlers = Record<string, Record<string, unknown>>;

/** Replaces whole prisma model delegates (or $transaction etc.) and restores them afterwards. */
export function mockPrisma(t: TestContext, mocks: Handlers) {
  const target = prisma as unknown as Record<string, unknown>;
  const originals = Object.keys(mocks).map((key) => [key, target[key]] as const);

  for (const [key, value] of Object.entries(mocks)) {
    target[key] = value;
  }

  t.after(() => {
    for (const [key, value] of originals) {
      target[key] = value;
    }
  });
}

export function adminToken(userId = 'admin-1', email = 'admin@example.com') {
  return signToken({ userId, email });
}

export async function startServer(t: TestContext) {
  const server = app.listen(0);
  await new Promise<void>((resolve) => server.once('listening', resolve));
  t.after(() => {
    server.closeAllConnections();
    return new Promise<void>((resolve) => server.close(() => resolve()));
  });
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;

  async function request(
    method: string,
    path: string,
    opts: { body?: unknown; token?: string; headers?: Record<string, string>; raw?: string } = {},
  ) {
    const headers: Record<string, string> = { ...opts.headers };
    if (opts.token) headers.authorization = `Bearer ${opts.token}`;
    let body: string | undefined = opts.raw;
    if (opts.body !== undefined) {
      headers['content-type'] = 'application/json';
      body = JSON.stringify(opts.body);
    }
    const res = await fetch(base + path, { method, headers, body });
    const text = await res.text();
    let json: any;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { status: res.status, headers: res.headers, json, text };
  }

  return { base, request };
}
