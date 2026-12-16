import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';

const env = { ALLOWED_ORIGIN: 'https://user.github.io', CLIENT_ID: 'cid', CLIENT_SECRET: 'rahasia' };
const req = (body, origin = env.ALLOWED_ORIGIN, method = 'POST') =>
  new Request('https://w.dev/', { method, headers: { Origin: origin, 'Content-Type': 'application/json' }, body: method === 'POST' ? JSON.stringify(body) : undefined });

test('menukar code jadi token tanpa membocorkan secret', async (t) => {
  let sent;
  t.mock.method(globalThis, 'fetch', async (url, opts) => { sent = { url, body: JSON.parse(opts.body) }; return Response.json({ access_token: 'ghu_x', expires_in: 28800 }); });
  const r = await worker.fetch(req({ code: 'abc123' }), env);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), env.ALLOWED_ORIGIN);
  const body = await r.text();
  assert.deepEqual(JSON.parse(body), { access_token: 'ghu_x', expires_in: 28800 });
  assert.ok(!body.includes('rahasia'));
  assert.equal(sent.url, 'https://github.com/login/oauth/access_token');
  assert.deepEqual(sent.body, { client_id: 'cid', client_secret: 'rahasia', code: 'abc123' });
});

test('menolak origin lain, method lain, dan code aneh', async (t) => {
  const f = t.mock.method(globalThis, 'fetch', async () => Response.json({}));
  assert.equal((await worker.fetch(req({ code: 'a' }, 'https://jahat.example'), env)).status, 403);
  assert.equal((await worker.fetch(req(null, env.ALLOWED_ORIGIN, 'GET'), env)).status, 403);
  assert.equal((await worker.fetch(req({ code: 'a b"' }), env)).status, 400);
  assert.equal((await worker.fetch(req({}), env)).status, 400);
  assert.equal(f.mock.callCount(), 0);
  assert.equal((await worker.fetch(req(null, env.ALLOWED_ORIGIN, 'OPTIONS'), env)).status, 204);
});

test('code kedaluwarsa diteruskan sebagai error', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'bad_verification_code' }));
  const r = await worker.fetch(req({ code: 'lama' }), env);
  assert.equal(r.status, 400);
  assert.deepEqual(await r.json(), { error: 'bad_verification_code' });
});
