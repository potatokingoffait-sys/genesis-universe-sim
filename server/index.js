import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { Game, UserError, freshState } from './game.js';
import { sign, unsign, verifyGoogle, resolveAccount } from './auth.js';
import { inspectModel } from './upload.js';
import { createEarth, addLife } from './earth.js';
import { emptyWorld } from '../shared/world.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const env = process.env;
const PORT = Number(env.PORT || 3000), DATA = path.resolve(env.DATA_DIR || path.join(root, 'data'));
const CLIENT_ID = env.GOOGLE_CLIENT_ID || '';
const GUESTS = env.ALLOW_GUESTS ? env.ALLOW_GUESTS === 'true' : !CLIENT_ID;   // guests are on only until Google is set up
const PROXY = env.TRUST_PROXY === 'true';

// ---------- Saved data ----------
fs.mkdirSync(DATA, { recursive: true });
const file = n => path.join(DATA, n);
const secretFile = (name, given) => {
  if (given) return given;
  if (!fs.existsSync(file(name))) fs.writeFileSync(file(name), crypto.randomBytes(18).toString('base64url'), { mode: 0o600 });
  return fs.readFileSync(file(name), 'utf8').trim();
};
const SECRET = secretFile('server.secret', env.SERVER_SECRET), GOD_KEY = secretFile('god.key', env.GOD_KEY);
const state = fs.existsSync(file('state.json')) ? JSON.parse(fs.readFileSync(file('state.json'))) : freshState();
const land = emptyWorld();
const landBytes = () => Buffer.concat([Buffer.from(land.d.buffer), Buffer.from(land.m.buffer)]);
const fresh = !fs.existsSync(file('state.json'));
if (state.version < 4) {   // worlds from before the Earth are set aside whole; players, powers, designs and God carry over
  for (const f of ['state.json', 'world.bin']) if (fs.existsSync(file(f))) fs.renameSync(file(f), file(`before-earth-${f}`));
  Object.assign(state, { ...freshState(), version: 5, accounts: state.accounts, god: state.god, name: state.name, nextAccount: state.nextAccount, custom: state.custom, designs: state.designs, models: (state.models || []).filter(m => m.file || m.parts), audit: state.audit, chronicle: state.chronicle, next: state.next });
  if (env.WORLD !== 'blank') createEarth(state, land);
} else if (fresh) { if (env.WORLD !== 'blank') createEarth(state, land); }
else if (fs.existsSync(file('world.bin'))) {
  const b = zlib.inflateSync(fs.readFileSync(file('world.bin'))), n = land.d.byteLength;
  land.d.set(new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + n))); land.m.set(b.subarray(n));
}
let newcomers = [];
if (state.version === 4) {   // the same Earth, with more animals, and with species that can evolve
  state.version = 5; state.lineage = []; if (state.earth) { newcomers = addLife(state, land); state.laws.cap = Math.max(state.laws.cap, 380); }
}
fs.mkdirSync(file('models'), { recursive: true });
const put = (n, d) => { fs.writeFileSync(file(n + '.tmp'), d); fs.renameSync(file(n + '.tmp'), file(n)); };   // never leaves a half-written save
function save() {
  if (game.dirtyWorld || !fs.existsSync(file('world.bin'))) { game.dirtyWorld = false; put('world.bin', zlib.deflateSync(landBytes(), { level: 3 })); }
  put('state.json', JSON.stringify(state));
}

// ---------- Web server ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const MOUNTS = { '/shared/': 'shared', '/vendor/three/': 'node_modules/three/build', '/vendor/three/addons/': 'node_modules/three/examples/jsm', '/fonts/jersey/': 'node_modules/@fontsource/jersey-20/files', '/fonts/atkinson/': 'node_modules/@fontsource/atkinson-hyperlegible/files', '/': 'client' };
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(/; */).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
const sameSite = req => { try { return new URL(req.headers.origin).host === req.headers.host; } catch { return false; } };
const ipOf = req => (PROXY && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
const json = (res, code, body, headers = {}) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers }); res.end(JSON.stringify(body)); };

const server = http.createServer(async (req, res) => {
  res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('x-frame-options', 'DENY');
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/api/config') return json(res, 200, { googleClientId: CLIENT_ID || null, guests: GUESTS, signedIn: Boolean(accountOf(req)) });
    if (url.pathname === '/api/login' && req.method === 'POST') return await login(req, res);
    if (url.pathname === '/api/model' && req.method === 'POST') return await upload(req, res);
    if (url.pathname.startsWith('/models/')) return serveModel(req, res, url.pathname.slice(8));
    if (req.method !== 'GET' && req.method !== 'HEAD') return json(res, 405, { error: 'Not allowed' });
    const mount = Object.keys(MOUNTS).filter(m => url.pathname.startsWith(m)).sort((x, y) => y.length - x.length)[0];
    const base = path.join(root, MOUNTS[mount]), rel = decodeURIComponent(url.pathname.slice(mount.length)) || 'index.html';
    const f = path.resolve(base, rel);
    if (!f.startsWith(base + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return json(res, 404, { error: 'Not found' });
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': mount === '/' || mount === '/shared/' ? 'no-cache' : 'max-age=86400' });
    fs.createReadStream(f).pipe(res);
  } catch (e) { json(res, e.user ? 403 : 400, { error: e.user ? e.message : 'Bad request' }); if (!e.user) console.error(e.message); }
});

const accountOf = req => { const s = unsign(SECRET, cookies(req).gu_session); const a = s && state.accounts[s.id]; return a && !a.banned ? a : null; };

async function login(req, res) {
  if (!sameSite(req) || !req.headers['content-type']?.startsWith('application/json')) return json(res, 403, { error: 'Bad origin' });
  let raw = ''; for await (const c of req) { raw += c; if (raw.length > 8000) return json(res, 413, { error: 'Too large' }); }
  const body = JSON.parse(raw || '{}');
  // The device ID is a signed random token kept both in a cookie and in the browser's storage, so clearing one is not enough.
  const known = unsign(SECRET, cookies(req).gu_device) || unsign(SECRET, body.device);
  const device = known?.d || crypto.randomBytes(16).toString('hex');
  let sub = null;
  if (body.credential) {
    if (!CLIENT_ID) return json(res, 400, { error: 'Google sign-in is not set up on this server.' });
    try { sub = (await verifyGoogle(body.credential, CLIENT_ID)).sub; } catch (e) { return json(res, 401, { error: e.message }); }
  }
  const acc = resolveAccount(state, SECRET, { sub, device, ipKey: ipOf(req), guestAllowed: GUESTS });
  if (acc.banned) return json(res, 403, { error: 'God has removed you from this world.' });
  save();
  const token = sign(SECRET, { d: device }), session = sign(SECRET, { id: acc.id, exp: Date.now() + 30 * 864e5 });
  const flags = `Path=/; HttpOnly; SameSite=Lax${PROXY && req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''}`;
  json(res, 200, { ok: true, device: token }, { 'set-cookie': [`gu_device=${token}; Max-Age=34560000; ${flags}`, `gu_session=${session}; Max-Age=2592000; ${flags}`] });
}

// ---------- Models made in Blender or another 3D program ----------
async function upload(req, res) {
  const a = sameSite(req) && accountOf(req); if (!a?.name) return json(res, 403, { error: 'Join the world first.' });
  if (state.phase !== 'creation' && !game.can(a, 'build')) return json(res, 403, { error: 'The world is locked.' });
  if (state.models.filter(m => m.file && m.by === a.id).length >= 10 && !game.isGod(a)) return json(res, 403, { error: 'You can upload ten models.' });
  if (state.models.length >= 150) return json(res, 403, { error: 'The model library is full.' });
  const parts = []; let n = 0; for await (const c of req) { n += c.length; if (n > 4e6) return json(res, 413, { error: 'Keep model files under 4 MB.' }); parts.push(c); }
  const buf = Buffer.concat(parts), info = JSON.parse(decodeURIComponent(req.headers['x-model'] || '%7B%7D'));
  let tris; try { tris = inspectModel(buf); } catch (e) { return json(res, 400, { error: e.message }); }
  const name = String(info.name || '').replace(/[\p{C}]/gu, '').trim().slice(0, 28) || 'Model';
  const box = Array.isArray(info.box) && info.box.length === 3 && info.box.every(v => Number.isFinite(v) && v > 0) ? info.box.map(v => Math.min(24, Math.max(.05, v))) : [1, 1, 1];
  const hash = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 24); fs.writeFileSync(path.join(DATA, 'models', hash + '.glb'), buf);
  const ok = game.can(a, 'catalog'); state.models.push({ id: 'g' + state.next++, by: a.id, name, file: hash, box, solid: info.solid !== false, tris, ok });
  game.push('models'); json(res, 200, { ok });
}
function serveModel(req, res, name) {
  const a = accountOf(req), m = /^[0-9a-f]{24}$/.test(name) && state.models.find(o => o.file === name);
  if (!a || !m || !(m.ok || m.by === a.id || game.can(a, 'catalog'))) return json(res, 404, { error: 'Not found' });
  res.writeHead(200, { 'content-type': 'model/gltf-binary', 'cache-control': 'private, max-age=86400' }); fs.createReadStream(path.join(DATA, 'models', name + '.glb')).pipe(res);
}

// ---------- Live connections ----------
const socks = new Map();   // accountId -> socket
const game = new Game(state, land, GOD_KEY, (to, m) => {
  const d = JSON.stringify(m);
  if (to) { const s = socks.get(to); if (s?.readyState === 1) s.send(d); if (m.t === 'kick') s?.close(4003, 'removed'); }
  else for (const s of socks.values()) if (s.readyState === 1) s.send(d);
});
if (state.phase === 'living') for (const sp of newcomers) game.sim.seed(sp);
const wss = new WebSocketServer({ noServer: true, maxPayload: 65536 });
server.on('upgrade', (req, sock, head) => {
  const a = sameSite(req) && accountOf(req);
  if (!a) return sock.end('HTTP/1.1 401 Unauthorized\r\n\r\n');
  wss.handleUpgrade(req, sock, head, ws => {
    socks.get(a.id)?.close(4001, 'opened elsewhere');
    socks.set(a.id, ws);
    ws.send(zlib.deflateSync(landBytes(), { level: 3 })); game.join(a);
    let budget = 80, at = Date.now();
    ws.on('message', d => {
      const now = Date.now(); budget = Math.min(80, budget + (now - at) * 0.04); at = now;   // 40 messages a second, with short bursts
      if (--budget < 0) return;
      try { if (socks.get(a.id) === ws) game.handle(a, JSON.parse(d)); }
      catch (e) {
        if (e instanceof UserError) { let q; try { q = JSON.parse(d); } catch { /* not json */ } ws.send(JSON.stringify({ t: 'no', m: e.message, back: q?.t === 'shift' && Array.isArray(q.list) ? q.list.map(o => game.byId.get(o?.id)).filter(Boolean) : undefined })); }
        else if (!(e instanceof SyntaxError)) { console.error(e); ws.send(JSON.stringify({ t: 'no', m: 'That did not work.' })); }
      }
    });
    ws.on('error', () => {});
    ws.on('close', () => { if (socks.get(a.id) === ws) { socks.delete(a.id); game.leave(a); } });
  });
});

const r2 = v => Math.round(v * 100) / 100;
let last = Date.now();
setInterval(() => {
  const now = Date.now(), dt = Math.min(0.5, (now - last) / 1000); last = now;
  game.tick(dt);
  // Each player is told only about the beings around them.
  const rows = socks.size ? state.beings.map(b => [b.id, b.s, r2(b.x), r2(b.y), r2(b.z), r2(b.dir), Math.round(b.e), b.st, b.g ? r2(b.g[1]) : 1, b.g ? r2(b.g[4]) : -1]) : [];
  for (const id of socks.keys()) { const p = game.live.get(id); if (!p) continue; const [x, z] = p.look || [p.x, p.z]; game.send(id, { t: 'live', time: state.time, b: rows.filter(r => (r[2] - x) ** 2 + (r[4] - z) ** 2 < 28900) }); }
}, 200);
setInterval(() => { if (game.live.size > 1) game.send(null, { t: 'ps', p: [...game.live].map(([id, p]) => [id, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw)]) }); }, 100);
setInterval(save, 20e3);
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { save(); process.exit(0); });

server.listen(PORT, () => {
  console.log(`Genesis Universe is running at http://localhost:${PORT}`);
  if (!CLIENT_ID) console.log('Google sign-in is off, so players join as guests tied to their device. See README to turn it on.');
  if (!state.god) console.log(`\n  No God yet. Join the game, open the God panel and enter this key:\n  ${GOD_KEY}\n`);
});
