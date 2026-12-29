import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { Game, freshState, roll, GRANTS } from '../server/game.js';
import { resolveAccount, verifyGoogle, sign, unsign, rng } from '../server/auth.js';
import { emptyWorld, sculpt, density, groundAt, W, H, D, FLOOR } from '../shared/world.js';
import { Solids, PIECES } from '../shared/pieces.js';
import { inspectModel } from '../server/upload.js';
import { createEarth, SEA, MOST_COMMON } from '../server/earth.js';
import { harmony, hourOf } from '../shared/soul.js';
import { PAST } from '../shared/history.js';
import { characters, abilities, EFFECTS } from '../shared/catalog.js';
import { STATS, guide, statValue } from '../shared/stats.js';
import * as P from '../shared/physics.js';

const SECRET = 'test-secret';
function setup(n = 2) {
  const out = [], g = new Game(freshState(), emptyWorld(), 'KEY', (to, m) => out.push([to, m]));
  const ps = Array.from({ length: n }, (_, i) => {
    const a = resolveAccount(g.s, SECRET, { device: 'dev' + i, ipKey: 'ip' + i, guestAllowed: true });
    g.join(a); g.handle(a, { t: 'born', name: 'Player' + i, gender: 'Any', role: 'Builder', character: characters[i].id }); return a;
  });
  return { g, ps, out };
}
const god = (g, a) => g.handle(a, { t: 'ascend', key: 'KEY' });
const build = (g, a, x = 60) => g.handle(a, { t: 'sculpt', mode: 'raise', x, y: FLOOR, z: 60, r: 4, s: 1, mat: 11 });
const piece = (k, p, o = {}) => ({ k, p, q: [0, 0, 0, 1], s: [1, 1, 1], c: '#ffffff', f: 'matte', ...o });

test('catalog: five levels, unique ids, valid tags', () => {
  for (const list of [characters, abilities]) { assert.equal(new Set(list.map(e => e.id)).size, list.length); for (const e of list) assert.ok(e.path.length === 5 && e.path.every(Boolean)); }
  assert.ok(characters.every(c => c.favours.every(s => STATS[s]))); assert.ok(abilities.every(a => STATS[a.stat] && EFFECTS[a.effect]));
});

test('one identity can never reroll', () => {
  const s = freshState(), base = { ipKey: 'x', guestAllowed: true };
  const a = resolveAccount(s, SECRET, { ...base, sub: 'g1', device: 'd1' });
  assert.equal(resolveAccount(s, SECRET, { ...base, sub: 'g1', device: 'd2' }), a, 'same Google account on a new device');
  assert.throws(() => resolveAccount(s, SECRET, { ...base, sub: 'g2', device: 'd1' }), /already belongs/, 'second Google account on a used device');
  assert.equal(resolveAccount(s, SECRET, { ...base, device: 'd1' }), a, 'guest on a used device');
  const fresh = resolveAccount(freshState(), SECRET, { ...base, sub: 'g1', device: 'd9' });
  assert.deepEqual(roll(fresh.seed, ['magic', 'spirit']), roll(a.seed, ['magic', 'spirit']), 'even a wiped record gives the same roll');
  assert.ok(!JSON.stringify(s).includes('g1'), 'raw Google id is not stored');
});
test('guest upgrades keep their character; new guests per network are limited', () => {
  const s = freshState(), o = { ipKey: 'x', guestAllowed: true };
  const a = resolveAccount(s, SECRET, { ...o, device: 'd1' });
  assert.equal(resolveAccount(s, SECRET, { ...o, device: 'd1', sub: 'g' }), a);
  resolveAccount(s, SECRET, { ...o, device: 'd2' }); resolveAccount(s, SECRET, { ...o, device: 'd3' });
  assert.throws(() => resolveAccount(s, SECRET, { ...o, device: 'd4' }), /Too many/);
});
test('rolls are fair: equal totals, four domains', () => {
  for (let i = 0; i < 200; i++) { const r = roll('s' + i, []); assert.equal(Object.values(r.base).reduce((a, b) => a + b), 80); assert.equal(new Set(r.abilities.map(x => x.split('/')[0])).size, 4); }
});
test('google tokens: good one passes, tampered ones fail', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const keys = async () => [{ ...publicKey.export({ format: 'jwk' }), kid: 'k' }];
  const make = c => { const e = o => Buffer.from(JSON.stringify(o)).toString('base64url'); const b = e({ alg: 'RS256', kid: 'k' }) + '.' + e({ aud: 'app', iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 60, email_verified: true, sub: '7', ...c }); return b + '.' + crypto.sign('RSA-SHA256', Buffer.from(b), privateKey).toString('base64url'); };
  assert.equal((await verifyGoogle(make({}), 'app', keys)).sub, '7');
  for (const bad of [{ aud: 'other' }, { iss: 'evil' }, { exp: 1 }, { email_verified: false }]) await assert.rejects(verifyGoogle(make(bad), 'app', keys));
  const t = make({}).split('.'); t[1] = Buffer.from(JSON.stringify({ sub: '8', aud: 'app' })).toString('base64url'); await assert.rejects(verifyGoogle(t.join('.'), 'app', keys));
  assert.equal(unsign(SECRET, sign('other', { id: 1 })), null);
});

test('god control is exclusive', () => {
  const { g, ps: [a, b] } = setup();
  assert.throws(() => g.handle(b, { t: 'ascend', key: 'nope' }), /not the key/);
  god(g, a); g.live.get(b.id).tried = 0;
  assert.throws(() => g.handle(b, { t: 'ascend', key: 'KEY' }), /already has a God/);
  for (const m of [{ t: 'lock' }, { t: 'grant', id: b.id, grant: 'laws', on: true }, { t: 'law', k: 'gravity', v: 2 }, { t: 'rename', name: 'Mine' }, { t: 'ban', id: a.id, on: true }, { t: 'judge', id: 'x' }, { t: 'time', v: 0.5 }, { t: 'release', id: a.id }, { t: 'mute', id: a.id, on: true }])
    assert.throws(() => g.handle(b, m), /Only God/, m.t);
  g.handle(a, { t: 'grant', id: b.id, grant: 'laws', on: true }); g.handle(b, { t: 'law', k: 'gravity', v: 2 }); assert.equal(g.s.laws.gravity, 2);
  assert.throws(() => g.handle(b, { t: 'grant', id: b.id, grant: 'build', on: true }), /Only God/, 'a helper cannot promote anyone');
  g.handle(a, { t: 'grant', id: b.id, grant: 'laws', on: false }); assert.throws(() => g.handle(b, { t: 'law', k: 'gravity', v: 1 }), /Only God/);
  assert.throws(() => g.handle(a, { t: 'grant', id: b.id, grant: 'constructor', on: true }), /valid/);
});

test('players confirm, God locks, then nobody edits without permission', () => {
  const { g, ps: [a, b, c] } = setup(3); god(g, a);
  assert.throws(() => g.handle(c, { t: 'confirm' }), /Build something/);
  build(g, a); build(g, b, 70); g.handle(a, { t: 'confirm' });
  assert.throws(() => g.handle(a, { t: 'lock' }), /must confirm/);
  g.handle(b, { t: 'confirm' }); build(g, c, 80); assert.equal(g.s.confirms.length, 0, 'new edits clear confirmations');
  g.handle(a, { t: 'confirm' }); g.handle(b, { t: 'confirm' }); g.handle(a, { t: 'lock' });
  assert.throws(() => build(g, b), /locked/); build(g, a);
  g.handle(a, { t: 'grant', id: b.id, grant: 'build', on: true }); build(g, b);
});

test('economy: gather, design, craft, trade, achieve, event; no items created or lost', () => {
  const { g, ps: [a, b] } = setup(); god(g, a); build(g, a); g.handle(a, { t: 'lock', force: true });
  const top = groundAt(g.w, 60, 60); Object.assign(g.live.get(a.id), { x: 60, y: top, z: 60 });
  g.handle(a, { t: 'harvest', x: 60, y: top, z: 60 }); assert.ok(a.bag.crystal > 0);
  g.live.get(a.id).nextHarvest = 0; assert.throws(() => g.handle(a, { t: 'harvest', x: 60, y: top, z: 60 }), /recovering/);
  a.bag = { crystal: 40 }; b.bag = { stone: 10 };
  const disc = g.abilitiesOf(a)[0].discipline;
  assert.throws(() => g.handle(a, { t: 'design', name: 'X1', discipline: 'Nope', min: 0, parts: [{ item: 'crystal', qty: 2 }] }), /discipline/);
  g.handle(a, { t: 'design', name: 'Prism', discipline: disc, min: 0, parts: [{ item: 'crystal', qty: 2 }] });
  const it = g.s.designs[0].id;
  if (!g.abilitiesOf(b).some(x => x.discipline === disc)) assert.throws(() => g.handle(b, { t: 'craft', id: it }), /Only someone/);
  for (let i = 0; i < 6; i++) g.handle(a, { t: 'craft', id: it });
  assert.deepEqual(a.bag, { crystal: 28, [it]: 6 });
  g.handle(a, { t: 'offer', give: { item: it, qty: 2 }, want: { item: 'stone', qty: 5 } }); assert.equal(a.bag[it], 4);
  g.handle(b, { t: 'accept', id: g.s.offers[0].id }); assert.equal(b.bag[it], 2); assert.equal(a.bag.stone, 5); assert.equal(g.s.offers.length, 0);
  for (const bad of [-1, 1.5, NaN, '5', 1e9]) assert.throws(() => g.handle(a, { t: 'offer', give: { item: it, qty: bad }, want: { item: 'stone', qty: 1 } }));
  assert.throws(() => g.handle(a, { t: 'offer', give: { item: '__proto__', qty: 1 }, want: { item: 'stone', qty: 1 } }));
  g.handle(a, { t: 'quest', title: 'Collector', kind: 'own', key: it, n: 2, prize: { item: 'crystal', qty: 3, slots: 1 } });
  g.handle(b, { t: 'claim', id: g.s.quests[0].id }); assert.equal(b.bag.crystal, 3); assert.equal(b.badges.length, 1);
  assert.throws(() => g.handle(b, { t: 'claim', id: g.s.quests[0].id }), /already/);
  g.handle(a, { t: 'event', title: 'Light the Tower', item: it, goal: 3, hours: 1, prize: { item: 'crystal', qty: 5, slots: 2 } }); assert.equal(a.bag.crystal, 15);
  g.handle(b, { t: 'contribute', id: g.s.events[0].id, n: 2 }); g.handle(a, { t: 'contribute', id: g.s.events[0].id, n: 50 });
  assert.equal(g.s.events[0].open, false); assert.equal(a.bag[it], 3); assert.equal(a.bag.crystal, 20); assert.equal(b.bag.crystal, 8);
  g.handle(a, { t: 'event', title: 'Too Slow', item: it, goal: 99, hours: 1 }); g.handle(a, { t: 'contribute', id: g.s.events.find(e => e.open).id, n: 3 }); g.s.events.find(e => e.open).ends = 0; g.tick(0.2); assert.equal(a.bag[it], 3, 'failed events refund');
});

test('the locked world runs itself and stays within its limits', () => {
  const { g, ps: [a] } = setup(1); god(g, a); build(g, a); g.sim.rand = rng('steady');
  const base = { t: 'species', character: characters[5].id, shape: 'wisp', color: '#ffffff', speed: 3, life: 20 };
  g.handle(a, { ...base, name: 'Grazer', diet: 'light', motion: 'walk', temper: 'herd', count: 10 });
  g.handle(a, { ...base, name: 'Night Ghost', diet: 'dark', motion: 'phase', temper: 'haunt', count: 6 });
  g.handle(a, { ...base, name: 'Stalker', diet: 'hunt', motion: 'float', temper: 'wander', count: 3 });
  g.handle(a, { ...base, name: 'Drone', diet: 'mineral', motion: 'fly', temper: 'guard', count: 4 });
  g.handle(a, { t: 'lock', force: true }); assert.equal(g.s.beings.length, 23);
  const pops = [];
  for (let i = 0; i < 5 * 60 * 180; i++) { g.tick(0.2); if (i % 4500 === 0) pops.push(g.s.species.map(s => g.sim.count(s.id)).join('/')); }
  console.log('   population over 3 hours:', pops.join('  '));
  assert.ok(new Set(g.s.beings.map(b => b.s)).size >= 3, 'most species survive three hours');
  assert.ok( g.s.beings.length <= 200);
  for (const b of g.s.beings) assert.ok([b.x, b.y, b.z, b.e].every(Number.isFinite) && b.x >= 0 && b.x <= W && b.z >= 0 && b.z <= D);
});

test('physics matches measured values', () => {
  const near = (v, want, pct, what) => assert.ok(Math.abs(v - want) / want < pct / 100, `${what}: ${v} vs ${want}`);
  near(P.atom(26, 30).perNucleon, 8.79, 1, 'iron-56'); near(P.atom(92, 146).perNucleon, 7.57, 1.5, 'uranium-238');
  for (const [z, n, ok] of [[1, 0, 1], [2, 2, 1], [27, 33, 0], [38, 52, 0], [43, 55, 0], [6, 8, 0], [82, 126, 1], [94, 145, 0]]) assert.equal(P.atom(z, n).stable, Boolean(ok), `${z},${n}`);
  assert.equal(P.atom(26, 30).text, '1s2 2s2 2p6 3s2 3p6 4s2 3d6');
  const sun = { mass: 1 }, earth = P.planet({ mass: 1, mix: { iron: 32.5, rock: 67.5 }, a: 1 }, sun);
  near(earth.gravity, 9.81, 2, 'g'); near(earth.escape, 11.19, 2, 'escape'); near(earth.temp, 255, 1, 'temperature'); assert.ok(earth.habitable);
  near(P.planet({ mass: 318, mix: { gas: 90, ice: 5, rock: 5 }, a: 5.2 }, sun).radius, 11, 5, 'Jupiter'); near(P.starOf(1).temp, 5772, 1, 'Sun');
  const bs = P.makeSystem(sun, [{ mass: 1, a: 1, e: 0.0167 }, { mass: 318, a: 5.2, e: 0.049 }]), e0 = P.energy(bs);
  let last = Math.atan2(bs[1].y, bs[1].x), turn = 0, t = 0;
  while (turn < 20 * Math.PI) { P.stepSystem(bs, 0.002); t += 0.002; const h = Math.atan2(bs[1].y - bs[0].y, bs[1].x - bs[0].x); let d = h - last; if (d < -3) d += 2 * Math.PI; if (d > 3) d -= 2 * Math.PI; turn += d; last = h; }
  near(t, 10, 0.5, 'ten Earth years'); near(P.energy(bs), e0, 0.001, 'energy') ;
  near(P.galaxy({ stars: 60, radius: 15, dark: 3, hole: 4.3 }).edge, 230, 15, 'Milky Way rotation'); near(P.galaxy({ stars: 60, radius: 15, dark: 3, hole: 4.3 }).holeKm, 1.27e7, 1, 'Sgr A*');
});

test('atoms gate planets, and the home planet sets gravity', () => {
  const { g, ps: [a] } = setup(1), P1 = { t: 'planet', name: 'Tiny', mass: 0.107, a: 1.52, mix: { iron: 25, rock: 75 } };
  assert.throws(() => g.handle(a, { t: 'star', name: 'Sol', mass: 1 }), /hydrogen/); assert.throws(() => g.handle(a, { t: 'forge', Z: 6, N: 8 }), /will not last/);
  for (const [Z, N] of [[1, 0], [2, 2], [8, 8], [12, 12], [14, 14]]) g.handle(a, { t: 'forge', Z, N });
  g.handle(a, { t: 'star', name: 'Sol', mass: 1 }); assert.throws(() => g.handle(a, P1), /Fe has not/);
  g.handle(a, { t: 'forge', Z: 26, N: 30 }); g.handle(a, P1); g.handle(a, { t: 'home', id: g.s.cosmos.planets[0].id });
  assert.ok(Math.abs(g.s.laws.gravity - 0.35) < 0.04, 'Mars-like gravity is about 0.38 g');
});

test('guide ranks a useful stat first; bad input never crashes the rules', () => {
  const { g, ps: [a] } = setup(1), r = guide(a, g.abilitiesOf(a)); assert.ok(r[0].why.length); assert.equal(r[0].value, statValue(a, r[0].stat));
  for (const t of ['sculpt', 'sea', 'put', 'shift', 'drop', 'model', 'allow', 'unmodel', 'unsculpt', 'species', 'harvest', 'use', 'commune', 'design', 'craft', 'offer', 'accept', 'cancel', 'quest', 'claim', 'event', 'contribute', 'forge', 'star', 'planet', 'home', 'galaxy', 'propose', 'judge', 'grant', 'law', 'chat', 'toString', '__proto__'])
    for (const x of [{}, { id: null, x: 'a', mix: 5, parts: [null], give: 3, path: [1, 2, 3, 4, 5], name: {}, k: 'constructor' }]) assert.throws(() => g.handle(a, { t, ...x }), e => e.constructor.name === 'UserError' || (console.log(t, e), false));
  assert.ok(Object.keys(GRANTS).length === 6);
});
test('sculpting is exact, stays in the world, and can be undone', () => {
  const { g, ps: [a, b] } = setup(), c = emptyWorld(), start = Buffer.from(g.w.d.slice().buffer); let n = 0;
  for (const mode of ['raise', 'mountain', 'lower', 'smooth', 'flatten', 'blob', 'tunnel', 'paint']) for (const x of [0, 40, 271]) g.handle(a, { t: 'sculpt', mode, x, y: FLOOR, z: x, r: 8, s: 1, mat: 2, h: 20, stroke: 1 });
  assert.ok(g.w.d.every(v => v >= -4000 && v <= 4000)); for (let x = 0; x < W; x += 9) for (let z = 0; z < D; z += 9) { const y = groundAt(g.w, x, z); assert.ok(y >= 0.5 && y < H, `ground at ${x},${z} is ${y}`); assert.ok(Math.abs(density(g.w, x, y, z)) < 60); }
  assert.throws(() => g.handle(b, { t: 'unsculpt' }), /Nothing/); g.handle(a, { t: 'unsculpt' }); assert.ok(start.equals(Buffer.from(g.w.d.buffer)), 'undo restores the land exactly');
  const op = { mode: 'mountain', x: 30.123, y: 16, z: 33.9, r: 9, s: .7, mat: 4, h: 0 }, w1 = emptyWorld(); for (let i = 0; i < 20; i++) { sculpt(w1, op); sculpt(c, op); } assert.deepEqual(w1.d, c.d); assert.ok(groundAt(c, 30, 34) > 25, 'mountains grow'); void n;
});
test('pieces: owners, helpers, limits, models', () => {
  const { g, ps: [a, b, c] } = setup(3); god(g, a);
  g.handle(b, { t: 'put', list: [piece('wall', [50, 16, 50]), piece('oak', [54, 16, 50])] }); const [w, o] = g.s.objects; assert.equal(w.g, o.g);
  assert.throws(() => g.handle(c, { t: 'drop', ids: [w.id] }), /made that/); assert.throws(() => g.handle(c, { t: 'shift', list: [{ ...w, p: [1, 1, 1] }] }), /made that/); g.handle(b, { t: 'shift', list: [{ ...w, p: [51, 16, 50], s: [2, 1, 1] }] }); assert.equal(w.p[0], 51); assert.ok(g.sim.solids.hit(54.5, 17, 50)); assert.ok(!g.sim.solids.hit(55.5, 17, 50));
  for (const bad of [piece('nope', [1, 1, 1]), piece('__proto__', [1, 1, 1]), piece('wall', [-9, 1, 1]), piece('wall', [NaN, 1, 1]), piece('wall', [1, 1, 1], { s: [99, 1, 1] }), piece('wall', [1, 1, 1], { q: [0, 0, 0, 0] })]) assert.throws(() => g.handle(b, { t: 'put', list: [bad] }));
  g.handle(b, { t: 'model', name: 'Tree wall', parts: [piece('wall', [0, 0, 0]), piece('oak', [3, 0, 0])] }); assert.equal(g.s.models.length, 1);
  build(g, b); g.handle(a, { t: 'lock', force: true }); assert.throws(() => g.handle(b, { t: 'put', list: [piece('wall', [50, 16, 50])] }), /locked/); g.handle(a, { t: 'drop', ids: [w.id] }); assert.equal(g.s.objects.length, 1);
  Object.assign(g.live.get(c.id), { x: 54, y: 16, z: 51 }); g.handle(c, { t: 'harvest', id: o.id }); assert.ok(c.bag.wood);
});
test('collision boxes follow turn and size', () => {
  const s = new Solids(), r = Math.SQRT1_2; s.add({ id: 1, k: 'wall', p: [20, 10, 20], q: [0, r, 0, r], s: [1, 2, 1] }); assert.ok(s.hit(20, 15, 21.8)); assert.ok(!s.hit(21.8, 15, 20)); assert.ok(Math.abs(s.top(20, 21, 30) - 16) < 1e-9); s.remove(1); assert.ok(!s.hit(20, 15, 21.8)); assert.ok(Object.keys(PIECES).length > 45);
});
test('uploads: only safe, self-contained models', () => {
  const glb = j => { let t = JSON.stringify(j); while (t.length % 4) t += ' '; const b = Buffer.alloc(20 + t.length); b.writeUInt32LE(0x46546c67, 0); b.writeUInt32LE(2, 4); b.writeUInt32LE(b.length, 8); b.writeUInt32LE(t.length, 12); b.writeUInt32LE(0x4e4f534a, 16); b.write(t, 20); return b; };
  const ok = { asset: { version: '2.0' }, nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }], accessors: [{ count: 300 }] }; assert.equal(inspectModel(glb(ok)), 100);
  for (const bad of [Buffer.from('hello'), glb({ ...ok, images: [{ uri: 'https://spy.example/x.png' }] }), glb({ ...ok, extensionsRequired: ['KHR_draco_mesh_compression'] }), glb({ ...ok, accessors: [{ count: 9e6 }] }), glb({})]) assert.throws(() => inspectModel(bad));
});

test('no two players are alike', () => {
  const { g, ps } = setup(1), all = [ps[0]];
  assert.throws(() => { const a = resolveAccount(g.s, SECRET, { device: 'zz', ipKey: 'zz', guestAllowed: true }); g.join(a); g.handle(a, { t: 'born', name: 'Copy', gender: 'x', role: 'Builder', character: characters[0].id }); }, /belongs to one player/);
  for (let i = 1; i < 120; i++) { const a = resolveAccount(g.s, SECRET, { device: 'u' + i, ipKey: 'u' + i, guestAllowed: true }); g.join(a); g.handle(a, { t: 'born', name: 'Soul' + i, gender: 'x', role: 'Mystic', character: characters[i].id }); all.push(a); }
  const uniq = f => assert.equal(new Set(all.map(f)).size, all.length); uniq(a => a.character); uniq(a => a.soul.hz); uniq(a => a.soul.talent.name); uniq(a => a.soul.signature.name); uniq(a => [...a.abilities].sort().join()); uniq(a => JSON.stringify(a.soul.tune));
  let most = 0, none = 0; for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) { const n = all[i].abilities.filter(x => all[j].abilities.includes(x)).length; most = Math.max(most, n); none += n === 0; } console.log(`   120 players: at most ${most} shared abilities between any two; ${Math.round(none / 71.4)}% of pairs share none`); assert.ok(most <= 1);
  const first = all.slice(0, 25).flatMap(a => a.abilities); assert.equal(new Set(first).size, first.length, 'the first 25 players share nothing');
  assert.equal(harmony(200, 400), 'octave'); assert.equal(harmony(200, 300), 'fifth'); assert.equal(harmony(200, 290), null); assert.equal(hourOf(0), 'dawn'); assert.equal(hourOf(.25), 'midday'); assert.equal(hourOf(.76), 'midnight');
  const a = all[1]; g.handle(a, { t: 'use', ability: a.soul.signature.id }); assert.throws(() => g.handle(all[2], { t: 'use', ability: a.soul.signature.id }), /do not have/);
});
test('the starting Earth is whole, and its history changes after the awakening', () => {
  const state = freshState(), land = emptyWorld(); createEarth(state, land); const out = [], g = new Game(state, land, 'KEY', (t, m) => out.push(m)); g.sim.rand = rng('years');
  assert.ok(state.objects.length > 900 && state.places.length > 30 && state.species.length > 30); for (const p of state.places) { const y = groundAt(land, p.x, p.z); assert.ok(y > SEA - .2, `${p.name} is under water at ${y}`); }
  assert.ok(state.objects.every(o => PIECES[o.k] && o.p.every(Number.isFinite) && o.p[0] > 0 && o.p[0] < W && o.p[2] > 0 && o.p[2] < D && o.s.every(v => v >= .05 && v <= 12))); MOST_COMMON.forEach((A, i) => assert.ok(P.atom(i + 1, A - i - 1).stable, `Z ${i + 1}`)); assert.deepEqual(P.crowded(state.cosmos.star, state.cosmos.planets), []);
  assert.ok(state.cosmos.planets.length === 8 && Math.abs(P.planet(state.cosmos.planets[2], state.cosmos.star).gravity - 9.8) < .2); assert.ok(PAST.every(e => e.length === 3 && e.every(Boolean)));
  const a = resolveAccount(state, SECRET, { device: 'g', ipKey: 'g', guestAllowed: true }); g.join(a); g.handle(a, { t: 'born', name: 'Zeno', gender: 'God', role: 'Mystic', character: characters.find(c => c.name === 'Odin').id }); g.handle(a, { t: 'ascend', key: 'KEY' });
  const t0 = state.time; g.tick(.2); assert.equal(state.time, t0, 'time waits'); assert.equal(state.beings.length, 0); g.handle(a, { t: 'lock' }); const born = state.beings.length; assert.ok(born > 100); state.laws.day = 60; const sea = state.sea;
  for (let i = 0; i < 5 * 60 * 14; i++) g.tick(.2); console.log(`   14 years: ${born} beings became ${state.beings.length}, ${new Set(state.beings.map(b => b.s)).size} of ${state.species.length} species alive;`, state.chronicle.filter(e => e.y > 1).slice(-4).map(e => `Year ${e.y}: ${e.m}`).join(' '));
  assert.ok(state.years >= 13 && state.chronicle.some(e => e.y > 1)); assert.ok(state.sea - sea < 1); assert.ok(new Set(state.beings.map(b => b.s)).size > 24); g.handle(a, { t: 'forge', Z: 79, N: 118 }); assert.ok(state.cosmos.elements.Au);
  g.handle(a, { t: 'sign', name: 'Home', x: 50, z: 50 }); assert.throws(() => g.handle(a, { t: 'sign', name: 'home', x: 5, z: 5 }), /already/);
});

test('no code is lost behind a comment', async () => {
  const fs = await import('node:fs'), root = new URL('..', import.meta.url);
  for (const dir of ['client', 'server', 'shared']) for (const f of fs.readdirSync(new URL(dir + '/', root)).filter(f => f.endsWith('.js'))) fs.readFileSync(new URL(`${dir}/${f}`, root), 'utf8').split('\n').forEach((l, i) => { const m = l.match(/\s\/\/ (.*)$/); if (m && /;\s*$|\)\s*\{|=>/.test(m[1])) assert.fail(`${dir}/${f}:${i + 1} ${m[1].slice(0, 80)}`); });
});
