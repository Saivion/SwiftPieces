// A stand-in Pro site for Screenshot Studio end-to-end tests: node mock-pro.cjs [port]
// Serves /embed/session (the token page), /api/session, /api/saved, /api/saved/images. The plan is
// switched with GET /__mode?m=signedout|free|addon|pro; GET /__state dumps what was saved.
const http = require('http'), crypto = require('crypto');
const port = +(process.argv[2] || 3200);
let mode = 'pro';
const images = new Map(), items = new Map(), log = [];
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = () => `${b64({ alg: 'HS256' })}.${b64({ sub: 'user_test', exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'GET, POST, DELETE' };
const json = (res, code, body) => { res.writeHead(code, { ...cors, 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
const body = (req) => new Promise((r) => { const c = []; req.on('data', (d) => c.push(d)); req.on('end', () => r(Buffer.concat(c))); });
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'); const p = u.pathname;
  log.push(`${req.method} ${p}`);
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (p === '/__mode') { mode = u.searchParams.get('m') || mode; return json(res, 200, { mode }); }
  if (p === '/__state') return json(res, 200, { mode, items: [...items.values()].map((i) => ({ ...i, data: undefined, dataShots: i.data?.shots?.length })), images: [...images.keys()], log: log.slice(-200) });
  if (p === '/__reset') { items.clear(); images.clear(); log.length = 0; return json(res, 200, {}); }
  if (p === '/embed/session') {
    res.writeHead(200, { 'content-type': 'text/html' });
    return res.end(`<!doctype html><script>
      const signedIn = ${JSON.stringify(mode !== 'signedout')};
      addEventListener('message', (e) => { if (e.data && e.data.type === 'sp:token-request') parent.postMessage({ type: 'sp:token', id: e.data.id, token: signedIn ? ${JSON.stringify(token())} : null }, e.origin); });
      parent.postMessage({ type: 'sp:ready' }, '*');
    </script>`);
  }
  const authed = /^Bearer /.test(req.headers.authorization || '');
  if (p.startsWith('/api/') && (!authed || mode === 'signedout')) return json(res, 401, { error: 'sign_in_required' });
  if (p === '/api/session') return json(res, 200, { signedIn: true, pro: mode === 'pro', games: false, tools: { studio: mode === 'pro' || mode === 'addon', playground: mode === 'pro', suite: mode === 'pro' } });
  if (p === '/api/saved/images' && req.method === 'POST') {
    const buf = await body(req); const hash = crypto.createHash('sha256').update(buf).digest('hex');
    images.set(hash, { buf, type: req.headers['content-type'] }); return json(res, 200, { hash });
  }
  let m;
  if ((m = /^\/api\/saved\/images\/([0-9a-f]{64})$/.exec(p))) {
    const i = images.get(m[1]); if (!i) return json(res, 404, { error: 'not_found' });
    res.writeHead(200, { ...cors, 'content-type': i.type }); return res.end(i.buf);
  }
  if (p === '/api/saved' && req.method === 'POST') {
    const b = JSON.parse((await body(req)).toString());
    const cap = mode === 'free' ? 5 : 100;
    if (!b.id && [...items.values()].length >= cap) return json(res, 409, { error: `You've saved ${cap} sets. Delete one to save another.` });
    const id = b.id && items.has(b.id) ? b.id : 'sv_' + crypto.randomBytes(6).toString('hex');
    for (const h of [...Object.values(b.assets || {}), ...(b.thumbs || [])]) if (!images.has(h)) return json(res, 400, { error: 'An image is missing. Save again.' });
    items.set(id, { id, kind: b.kind, name: b.name, data: b.data, assets: b.assets, thumbs: b.thumbs, meta: b.meta, at: Date.now() });
    return json(res, 200, { id });
  }
  if ((m = /^\/api\/saved\/(sv_[a-z0-9]+)$/.exec(p))) { const i = items.get(m[1]); return i ? json(res, 200, i) : json(res, 404, { error: 'not_found' }); }
  json(res, 404, { error: 'not_found' });
}).listen(port, () => console.log('mock pro on', port));
