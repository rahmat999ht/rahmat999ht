// Server login kecil (Cloudflare Worker) untuk papan catur.
// Tugasnya hanya satu: menukar "code" login GitHub menjadi token pemain.
// Client secret hanya ada di sini (disimpan sebagai secret Cloudflare), tidak pernah dikirim ke browser.
const json = (body, status, headers) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'Content-Type': 'application/json' } });

export default {
  async fetch(req, env) {
    const cors = {
      'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN,
      'Access-Control-Allow-Methods': 'POST',
      'Access-Control-Allow-Headers': 'Content-Type',
      Vary: 'Origin',
    };
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST' || req.headers.get('Origin') !== env.ALLOWED_ORIGIN) return json({ error: 'forbidden' }, 403, cors);

    const { code } = await req.json().catch(() => ({}));
    if (typeof code !== 'string' || !/^[\w-]{1,100}$/.test(code)) return json({ error: 'bad_code' }, 400, cors);

    const r = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'chess-auth-worker' },
      body: JSON.stringify({ client_id: env.CLIENT_ID, client_secret: env.CLIENT_SECRET, code }),
    });
    const data = await r.json().catch(() => ({}));
    if (!data.access_token) return json({ error: data.error || 'exchange_failed' }, 400, cors);
    return json({ access_token: data.access_token, expires_in: data.expires_in ?? null }, 200, cors);
  },
};
