/* eslint-disable @typescript-eslint/no-explicit-any -- loosely typed fixtures and JSON bodies */
import test from 'node:test';
import assert from 'node:assert/strict';

const input = { name: 'Ana', email: 'ana@example.com', message: 'Hello there' };

async function load(env: Record<string, string | undefined>, tag: string) {
  const saved = { RESEND_API_KEY: process.env.RESEND_API_KEY, CONTACT_EMAIL: process.env.CONTACT_EMAIL };
  for (const [k, v] of Object.entries(env)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    // A unique query string gives a fresh module instance, so module-level env reads re-run.
    return await import(`../src/services/email-service.js?${tag}`);
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

function silence(t: import('node:test').TestContext, method: 'warn' | 'error') {
  const original = console[method];
  const calls: unknown[][] = [];
  console[method] = (...args: unknown[]) => void calls.push(args);
  t.after(() => {
    console[method] = original;
  });
  return calls;
}

test('without RESEND_API_KEY the email is skipped and reports fallback', async (t) => {
  const warnings = silence(t, 'warn');
  const realFetch = globalThis.fetch;
  let fetched = false;
  globalThis.fetch = (async () => {
    fetched = true;
    return new Response('{}');
  }) as typeof fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });

  const { sendContactEmail } = await load({ RESEND_API_KEY: undefined }, 'nokey');
  assert.equal(await sendContactEmail(input), 'fallback');
  assert.equal(fetched, false);
  assert.equal(warnings.length, 1);
});

test('with a key the email is sent through Resend', async (t) => {
  const realFetch = globalThis.fetch;
  const seen: { url: string; body: any }[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    seen.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    return new Response(JSON.stringify({ id: 'email-1' }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }) as typeof fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });

  const { sendContactEmail } = await load({ RESEND_API_KEY: 're_test', CONTACT_EMAIL: 'me@example.com' }, 'key');
  assert.equal(await sendContactEmail(input), 'sent');
  assert.equal(seen.length, 1);
  assert.match(seen[0]!.url, /api\.resend\.com\/emails/);
  assert.equal(seen[0]!.body.subject, 'New message from Ana');
  assert.deepEqual(seen[0]!.body.to, 'me@example.com');
  assert.equal(seen[0]!.body.reply_to, 'ana@example.com');
  assert.match(seen[0]!.body.html, /Hello there/);
});

test('a Resend failure is logged and reported as fallback', async (t) => {
  const errors = silence(t, 'error');
  // The Resend SDK reports HTTP failures as a result object, so force the SDK call itself to throw.
  const { Resend } = await import('resend');
  const proto = Object.getPrototypeOf(new Resend('re_probe').emails) as { send: unknown };
  const originalSend = proto.send;
  proto.send = async () => {
    throw new Error('network down');
  };
  t.after(() => {
    proto.send = originalSend;
  });

  const { sendContactEmail } = await load({ RESEND_API_KEY: 're_test' }, 'fail');
  assert.equal(await sendContactEmail(input), 'fallback');
  assert.equal(errors.length, 1);
});

test('a rejected send (Resend answers with an error) reports fallback, not sent', async (t) => {
  const errors = silence(t, 'error');
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ name: 'validation_error', message: 'API key is invalid', statusCode: 401 }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    })) as typeof fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });

  const { sendContactEmail } = await load({ RESEND_API_KEY: 're_bad' }, 'rejected');
  assert.equal(await sendContactEmail(input), 'fallback');
  assert.equal(errors.length, 1);
});
