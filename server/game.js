// All rules live here. The server owns the truth; clients only send requests.
import crypto from 'node:crypto';
import * as cat from '../shared/catalog.js';
import { STATS, STAT_IDS, ROLES, statValue, tierOf } from '../shared/stats.js';
import * as world from '../shared/world.js';
import { modelBox, PIECES, FINISHES, MAX_OBJECTS, MAX_PARTS, rawOf } from '../shared/pieces.js';
import * as phys from '../shared/physics.js';
import { rng } from './auth.js';
import { drawSoul, dealAbilities, harmony, hourOf } from '../shared/soul.js';
import { homeOf } from './earth.js';
import { evolveYear } from './evolve.js';
import { makeBeing, allNames } from './newborn.js';
import { Sim, DIETS, MOTIONS, TEMPERS, SHAPES, nearest } from './sim.js';

// Powers God can hand out. Nothing outside this list can be granted, and only God can grant.
export const GRANTS = {
  build: 'Build after the lock, and edit what others built', beings: 'Add, seed and remove beings', laws: 'Change world laws',
  catalog: 'Approve new catalog entries and uploaded models', cosmos: 'Change stars and planets after the lock', moderate: 'Mute players and close listings',
};
const HARVEST_WAIT = 45e3, REACH = 9;

export class UserError extends Error {}
const no = m => { throw new UserError(m); };
const need = (ok, m) => ok || no(m);
const text = (v, max, what, min = 1) => {
  const s = typeof v === 'string' ? v.replace(/[\p{C}]/gu, '').replace(/\s+/g, ' ').trim() : '';
  need(s.length >= min, `${what} is missing.`); need(s.length <= max, `${what} can be at most ${max} characters.`);
  return s;
};
const num = (v, lo, hi, what) => { need(typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi, `${what} must be between ${lo} and ${hi}.`); return v; };
const int = (v, lo, hi, what) => { num(v, lo, hi, what); need(Number.isInteger(v), `${what} must be a whole number.`); return v; };
const one = (v, table, what) => { need(typeof v === 'string' && Object.hasOwn(table, v), `Choose a valid ${what}.`); return v; };

export const freshState = () => ({
  version: 5, lineage: [], sea: 0, earth: false, places: [], years: 0, now: null, objects: [], models: [], name: 'Unnamed World', phase: 'creation', god: null, godFrozen: false, time: 0.12,
  accounts: {}, confirms: [], builders: {}, species: [], beings: [], custom: { character: [], ability: [] }, proposals: [],
  laws: { gravity: 1, day: 600, birth: 1, cap: 200, fate: true, frozen: false },
  designs: [], offers: [], quests: [], events: [],
  cosmos: { elements: {}, star: null, planets: [], home: null, galaxy: null },
  chronicle: [], audit: [], next: 1,
});

export class Game {
  /** send(accountId | null, message): null means everyone. */
  constructor(state, blocks, godKey, send = () => {}) {
    this.s = state; this.w = blocks; this.godKey = godKey; this.send = send;
    this.live = new Map();        // accountId -> { x, y, z, yaw, buffs, cool, ... } for connected players
    this.harvested = new Map();
    this.sim = new Sim(state, blocks, m => this.log(m));
    this.dirtyWorld = false; this.strokes = new Map();
    this.sim.solids.solidOf = o => PIECES[o.k]?.solid || modelBox(this.s.models.find(m => m.id === o.k));
    for (const a of Object.values(state.accounts)) if (a.name && !a.soul) a.soul = drawSoul(rng(a.seed + ':soul'), a.id, Object.values(state.accounts).filter(o => o.name && o !== a), a.abilities);   // players from before souls existed
    this.keepBeingsComing();
    this.byId = new Map(state.objects.map(o => [o.id, o])); for (const o of state.objects) this.sim.solids.add(o);
  }
  // Every character belongs to one player, so the world makes new ones before the list can run out.
  keepBeingsComing() {
    const taken = new Set(Object.values(this.s.accounts).filter(a => a.name).map(a => a.character)), all = [...cat.characters, ...this.s.custom.character]; if (all.filter(c => !taken.has(c.id)).length >= 12) return;
    const names = allNames(this.s.custom.character); for (let i = 0; i < 24; i++) this.s.custom.character.push(makeBeing(() => crypto.randomInt(2 ** 32) / 2 ** 32, names, this.s.phase === 'living' ? this.s.years + 1 : 0));
    if (this.live.size) { this.push('custom'); this.log('New beings, never told of in any story, have entered the Codex.'); }
  }
  // Any change during creation clears the confirmations, because they cover only what was there.
  changedWorld(a) {
    if (this.s.phase !== 'creation') return;
    const first = !this.s.builders[a.id]; this.s.builders[a.id] = (this.s.builders[a.id] || 0) + 1;
    if (this.s.confirms.length || first) { this.s.confirms = []; this.push('world'); }
  }
  piece(v) {
    need(v && typeof v === 'object', 'Choose a piece.');
    const k = typeof v.k === 'string' && (Object.hasOwn(PIECES, v.k) || this.s.models.some(m => m.file && m.ok && m.id === v.k)) ? v.k : no('That model is not available.');
    const list = (l, n, what) => { need(Array.isArray(l) && l.length === n && l.every(Number.isFinite), `${what} is not valid.`); return l.map(x => Math.round(x * 1e4) / 1e4); };
    const p = list(v.p, 3, 'Position'), s = list(v.s, 3, 'Size'), q = list(v.q, 4, 'Rotation'), n = Math.hypot(...q); need(n > 0.01, 'Rotation is not valid.');
    need(s.every(x => x >= 0.1 && x <= 12), 'Size must be between 0.1 and 12.');
    return { k, p, s, q: q.map(x => x / n), c: /^#[0-9a-f]{6}$/i.test(v.c) ? v.c : '#ffffff', f: typeof v.f === 'string' && Object.hasOwn(FINISHES, v.f) ? v.f : 'matte' };
  }
  inWorld(o) { need(o.p[0] >= 0 && o.p[0] <= world.W && o.p[2] >= 0 && o.p[2] <= world.D && o.p[1] >= -5 && o.p[1] <= world.H + 20, 'That is outside the world.'); return o; }
  mine(a, id) { const o = this.byId.get(id); need(o, 'That piece is gone.'); need(o.by === a.id || this.can(a, 'build'), `${this.s.accounts[o.by]?.name || 'Someone else'} made that. Only they, God or a helper can change it.`); return o; }
  id(prefix) { return prefix + this.s.next++; }
  isGod(a) { return this.s.god === a.id; }
  can(a, grant) { return this.isGod(a) || Boolean(a.grants?.includes(grant)); }
  must(a, grant) { need(this.can(a, grant), `Only God, or someone God has given "${GRANTS[grant]}", can do that.`); }
  mustGod(a) { need(this.isGod(a), 'Only God can do that.'); }
  creating(a, grant) { need(this.s.phase === 'creation' || this.can(a, grant), 'The world is locked.'); }
  living() { need(this.s.phase === 'living', 'This opens once the world is locked.'); }

  log(m) { const e = { at: Date.now(), m, ...(this.s.phase === 'living' ? { y: this.s.years + 1 } : {}) }; this.s.chronicle.push(e); this.s.chronicle.splice(0, this.s.chronicle.length - 200); this.send(null, { t: 'log', e }); }
  audit(a, m) { this.s.audit.push({ at: Date.now(), who: a.name, m }); this.s.audit.splice(0, this.s.audit.length - 500); if (this.s.god) this.push('audit', this.s.god); }

  ability(id) { if (typeof id === 'string' && id.startsWith('sig:')) return this.s.accounts[id.slice(4)]?.soul?.signature; return cat.abilityById.get(id) || this.s.custom.ability.find(a => a.id === id); }
  character(id) { return cat.characterById.get(id) || this.s.custom.character.find(a => a.id === id); }
  abilitiesOf(a) { return [...a.abilities.map(i => this.ability(i)), a.soul?.signature].filter(Boolean); }

  // ---------- State sent to clients ----------
  slice(k) {
    const s = this.s;
    if (k === 'players') return Object.values(s.accounts).filter(a => a.name).map(a => ({
      id: a.id, name: a.name, gender: a.gender, role: a.role, character: a.character, look: a.look, abilities: a.abilities, soul: a.soul,
      base: a.base, xp: a.xp, badges: a.badges, grants: a.grants, muted: a.muted, banned: a.banned, god: s.god === a.id, online: this.live.has(a.id) }));
    if (k === 'world') {
      const builders = Object.keys(s.builders);
      return { name: s.name, phase: s.phase, sea: s.sea, laws: s.laws, time: s.time, confirms: s.confirms, needed: builders.length ? Math.floor(builders.length / 2) + 1 : 0, earth: s.earth, years: s.years, now: s.now, builders: builders.length, hasGod: Boolean(s.god) };
    }
    if (k === 'market') return { designs: s.designs, offers: s.offers, quests: s.quests, events: s.events };
    if (k === 'audit') return s.audit.slice(-80);
    return s[k] || [];   // species, cosmos, custom, proposals, chronicle, lineage
  }
  push(k, to = null) { this.send(to, { t: 'slice', k, v: this.slice(k) }); }
  me(a) { this.send(a.id, { t: 'me', v: { id: a.id, bag: a.bag || {}, made: a.made || {}, named: Boolean(a.name), at: this.wakeAt(a) } }); }

  wakeAt(a) { if (a.last) return a.last; if (!this.s.earth) return [world.W / 2, world.D / 2]; return homeOf(this.w, this.character(a.character)?.path[1]) || [world.W / 2, world.D / 2]; }
  join(a) {
    const [sx, sz] = this.wakeAt(a); this.live.set(a.id, { x: sx, y: world.groundAt(this.w, sx, sz), z: sz, yaw: 0, pitch: 0, buffs: {}, cool: {}, walked: 0, communed: {} });
    this.me(a);
    for (const k of ['world', 'species', 'cosmos', 'custom', 'market', 'proposals', 'chronicle', 'objects', 'models', 'places', 'lineage']) this.push(k, a.id);
    if (this.isGod(a)) this.push('audit', a.id);
    this.push('players');
  }
  leave(a) { const p = this.live.get(a.id); if (p && a.name) a.last = [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10]; this.live.delete(a.id); this.push('players'); }

  give(a, item, n) { a.bag[item] = (a.bag[item] || 0) + n; if (a.bag[item] <= 0) delete a.bag[item]; }
  take(a, item, n) { need(Object.hasOwn(a.bag, item) && a.bag[item] >= n, `You need ${n} ${this.itemName(item)}.`); this.give(a, item, -n); }
  itemName(i) { return i.startsWith('it') ? this.s.designs.find(d => d.id === i)?.name || 'item' : i; }
  item(v) { need(typeof v === 'string' && (world.RAWS.includes(v) || this.s.designs.some(d => d.id === v)), 'Choose a valid item.'); return v; }
  train(a, stat, xp) {
    const t = a.soul?.talent; if (t) xp = Math.round(xp * (1 + (t.fast === stat ? t.by : t.second === stat ? t.also : 0) / 100) * 10) / 10;
    const was = statValue(a, stat); a.xp[stat] = (a.xp[stat] || 0) + xp;
    const now = statValue(a, stat);
    if (now > was) { this.send(a.id, { t: 'toast', m: `${STATS[stat].name} is now ${now}.` }); if (tierOf(now) > tierOf(was)) this.log(`${a.name} reached tier ${tierOf(now)} ${STATS[stat].name}.`); }
    this.playersDirty = true;
  }

  handle(a, m) {
    need(m && typeof m === 'object' && typeof m.t === 'string' && Object.hasOwn(ACTIONS, m.t), 'Unknown action.');
    need(!a.banned, 'God has removed you from this world.');
    need(a.name || m.t === 'born', 'Create your character first.');
    return ACTIONS[m.t].call(this, a, m, this.live.get(a.id));
  }

  tick(dt) {   // called five times a second
    const s = this.s;
    // Time stands still at mid-morning while the world is being made, so builders can see.
    if (!s.laws.frozen && s.phase === 'living') { const was = s.time; s.time = (s.time + dt / s.laws.day) % 1; if (s.time < was) this.newYear(); }
    if (s.phase === 'living' && !s.laws.frozen) this.sim.step(dt, [...this.live.values()], s.time);
    const now = Date.now();
    for (const e of s.events.filter(e => e.open && e.ends < now)) this.closeEvent(e, false);
    if (this.playersDirty) { this.playersDirty = false; this.push('players'); }
  }
  // Each day in the world is one of its years. Most years, something happens that never happened to us.
  newYear() {
    const s = this.s; s.years++;
    if (s.now) { if (s.now.sea) s.sea -= s.now.sea; s.now = null; }
    if (evolveYear(s, { log: m => this.log(m), id: p => this.id(p), place: (x, z) => { const n = this.nearPlace(x, z); return n.startsWith('near ') ? n.slice(5) : ''; } })) { this.push('species'); this.push('lineage'); }
    if (s.laws.fate && this.sim.rand() < 0.75) FATES[Math.floor(this.sim.rand() * FATES.length)].call(this, s);
    this.push('world');
  }
  dryLand() { for (let i = 0; i < 60; i++) { const x = 8 + this.sim.rand() * (world.W - 16), z = 8 + this.sim.rand() * (world.D - 16), y = world.groundAt(this.w, x, z); if (y > this.s.sea + 0.7 && y < 30 && !this.s.objects.some(o => Math.hypot(o.p[0] - x, o.p[2] - z) < 7 && !(PIECES[o.k]?.cat === 'nature')) && ![...this.live.values()].some(p => Math.hypot(p.x - x, p.z - z) < 14)) return [x, y, z]; } return null; }
  nearPlace(x, z) { let best = null, d = 1e9; for (const p of this.s.places) { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; best = p; } } return best && d < 60 ? `near ${best.name}` : 'far from anywhere'; }
  closeEvent(e, done) {
    e.open = false;
    for (const [id, n] of Object.entries(e.given)) {
      const p = this.s.accounts[id];
      if (done) { this.train(p, e.stat, 40); p.badges.push({ title: e.title, by: e.by, kind: 'event' }); } else this.give(p, e.item, n);
      if (done && e.prize) this.give(p, e.prize.item, e.prize.qty);
      this.me(p);
    }
    if (e.prize) {   // unused prizes go back to the host
      const used = done ? Object.keys(e.given).length : 0;
      if (e.prize.slots > used) this.give(this.s.accounts[e.host], e.prize.item, (e.prize.slots - used) * e.prize.qty);
      this.me(this.s.accounts[e.host]);
    }
    this.log(done ? `The event "${e.title}" is complete.` : `"${e.title}" ran out of time. Gifts were returned.`);
    this.push('market');
  }
}

// Draws a new player's powers. The result is kept for good under their identity, so signing up again changes nothing.
export function roll(seed, favours, others = [], legend = null, pool = cat.abilities) {
  const r = rng(seed), base = Object.fromEntries(STAT_IDS.map(s => [s, 3]));
  // Everyone starts with the same total, so a teacher and a god are fair to play. The legend decides the shape: where the points tend to fall.
  const w = STAT_IDS.map(s => (legend ? 0.35 + legend.stats[s] / (Object.values(legend.stats).reduce((a, b) => a + b, 0) / 10) : 1)), sum = w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 50; i++) { let k = r() * sum, j = 0; while (j < 9 && (k -= w[j]) > 0) j++; base[STAT_IDS[j]]++; }
  const abilities = dealAbilities(r, pool, others);
  for (const f of favours) base[f] += 3;
  return { base, abilities };
}

// What can happen in a year of the new history.
const FATES = [
  function bounty(s) { s.now = { k: 'bounty', name: 'Year of Plenty', text: 'Every harvest is doubled.' }; this.log('A Year of Plenty begins. Every harvest is doubled.'); },
  function aurora(s) { s.now = { k: 'aurora', name: 'The Long Aurora', text: 'Communing teaches three times as much.' }; this.log('The Long Aurora covers the whole sky. Beings are easier to understand.'); },
  function peace(s) { for (const b of s.beings) b.calm = s.laws.day * 0.8; s.now = { k: 'peace', name: 'The Great Truce', text: 'Hunters and prey rest side by side.' }; this.log('The Great Truce: hunters and prey rest side by side this year.'); },
  function tide(s) { if (!s.sea) return; s.sea += 0.6; s.now = { k: 'tide', name: 'The High Sea', text: 'The sea has risen over the lowest shores.', sea: 0.6 }; this.log('The High Sea: water rises over the lowest shores for a year.'); },
  function comet(s) {
    const at = this.dryLand(); if (!at || s.objects.length >= MAX_OBJECTS) return; const [x, y, z] = at;
    for (const op of [{ mode: 'lower', x, y, z, r: 5, s: 1, mat: 9, h: 0 }, { mode: 'lower', x, y, z, r: 3, s: 0.6, mat: 11, h: 0 }]) { world.sculpt(this.w, op); this.send(null, { t: 'sculpt', op }); }
    this.dirtyWorld = true; const o = { ...this.piece({ k: 'crystals', p: [x, world.groundAt(this.w, x, z) - 0.05, z], q: [0, 0, 0, 1], s: [1.2, 1.2, 1.2], c: '#8fd8ff', f: 'matte' }), id: this.id('b'), by: 'fate' };
    s.objects.push(o); this.byId.set(o.id, o); this.sim.solids.add(o); this.send(null, { t: 'obj', add: [o], by: 'fate' }); this.log(`A comet has fallen ${this.nearPlace(x, z)} and left a field of star crystal.`);
  },
  function rebirth(s) {
    const few = s.species.map(sp => [sp, this.sim.count(sp.id)]).filter(([, n]) => n < 4).sort((a, b) => a[1] - b[1])[0]; if (!few) return;
    this.sim.seed(few[0], 4); this.log(few[1] ? `The ${few[0].name} are born in great number this year.` : `The ${few[0].name}, thought to be gone for ever, have returned.`);
  },
];

const ACTIONS = {
  // ---------- Identity ----------
  born(a, m) {
    need(!a.name, 'You already have a character.');
    const name = text(m.name, 20, 'Name', 2);
    need(!Object.values(this.s.accounts).some(o => o.name?.toLowerCase() === name.toLowerCase()), 'That name is taken.');
    const c = this.character(m.character); need(c, 'Choose a character from the catalog.');
    const others = Object.values(this.s.accounts).filter(o => o.name), rival = others.find(o => o.character === c.id);
    need(!rival, `${c.name} is already ${rival?.name}. Every character belongs to one player, so choose another.`);
    const gender = text(m.gender, 24, 'Gender'), role = one(m.role, ROLES, 'role');
    const look = /^#[0-9a-f]{6}$/i.test(m.look) ? m.look : '#ffb52e';
    Object.assign(a, { name, gender, role, character: c.id, look, ...roll(a.seed, c.favours, others, c.legend), xp: {}, bag: {}, made: {}, badges: [], grants: [], muted: false });
    a.soul = drawSoul(rng(a.seed + ':soul'), a.id, others, a.abilities); const live = this.live.get(a.id), [hx, hz] = this.wakeAt(a); if (live) Object.assign(live, { x: hx, z: hz, y: world.groundAt(this.w, hx, hz) });
    this.log(`${name}, ${c.name}, has arrived.`);
    this.send(a.id, { t: 'rolled' });   // sent first, so the client shows the reveal before entering
    this.me(a); this.push('players'); this.keepBeingsComing();
  },
  pos(a, m, p) {
    if (!['x', 'y', 'z', 'yaw'].every(k => Number.isFinite(m[k]))) return;
    const x = Math.min(world.W, Math.max(0, m.x)), z = Math.min(world.D, Math.max(0, m.z)), y = Math.min(200, Math.max(-5, m.y));
    const d = Math.min(3, Math.hypot(x - p.x, z - p.z));
    Object.assign(p, { x, y, z, yaw: m.yaw, look: Array.isArray(m.look) && m.look.length === 2 && m.look.every(Number.isFinite) ? m.look : null });
    if (!m.fly) p.walked += d;
    if (p.walked > 120) { p.walked = 0; this.train(a, 'speed', 4); this.train(a, 'endurance', 4); }
  },
  chat(a, m, p) {
    need(!a.muted, 'You are muted.');
    const now = Date.now(); p.says = (p.says || []).filter(t => now - t < 10e3); need(p.says.length < 5, 'Slow down a little.'); p.says.push(now);
    this.send(null, { t: 'chat', from: a.name, god: this.isGod(a), m: text(m.m, 200, 'Message') });
  },

  // ---------- Creation and the lock ----------
  sculpt(a, m) {
    this.creating(a, 'build');
    const op = { mode: one(m.mode, world.BRUSHES, 'brush'), x: num(m.x, -2, world.W + 2, 'x'), y: num(m.y, 0, world.H, 'y'), z: num(m.z, -2, world.D + 2, 'z'),
      r: num(m.r, 1, 16, 'Brush size'), s: num(m.s, 0.05, 1, 'Strength'), mat: int(m.mat, 0, world.LANDS.length - 1, 'Material'), h: num(m.h ?? 0, 0, world.H, 'Height') };
    const u = world.sculpt(this.w, op); if (!u.i.length) return;
    this.dirtyWorld = true; this.send(null, { t: 'sculpt', op });
    // remember recent strokes so each player can undo their own
    const l = this.strokes.get(a.id) || []; this.strokes.set(a.id, l); const id = int(m.stroke ?? 0, 0, 1e9, 'Stroke');
    let st = l.at(-1); if (!st || st.id !== id) { st = { id, dabs: [], n: 0 }; l.push(st); if (l.length > 20) l.shift(); }
    st.dabs.push(u); st.n += u.i.length; if (st.n > 4e5) { st.n -= st.dabs[0].i.length; st.dabs.shift(); }
    this.changedWorld(a);
  },
  sea(a, m) { this.creating(a, 'build'); this.s.sea = num(m.v, 0, world.SEA_MAX, 'Water level'); this.changedWorld(a); this.push('world'); },
  unsculpt(a) {
    this.creating(a, 'build'); const l = this.strokes.get(a.id), st = l?.pop(); need(st, 'Nothing to undo.');
    for (const u of st.dabs.reverse()) world.patch(this.w, u);
    const seen = new Set(st.dabs.flatMap(u => u.i)), i = [...seen];
    this.dirtyWorld = true; this.changedWorld(a); this.send(null, { t: 'patch', i, d: i.map(k => this.w.d[k]), m: i.map(k => this.w.m[k]) });
  },

  // ---------- Modelled pieces ----------
  put(a, m) {
    this.creating(a, 'build'); need(Array.isArray(m.list) && m.list.length >= 1 && m.list.length <= MAX_PARTS, `Place 1 to ${MAX_PARTS} pieces at a time.`);
    need(this.s.objects.length + m.list.length <= MAX_OBJECTS, `This world is full at ${MAX_OBJECTS} pieces.`);
    const made = m.list.map(v => this.inWorld(this.piece(v))), g = m.list.length > 1 ? this.id('g') : undefined;
    for (const o of made) { o.id = this.id('b'); o.by = a.id; if (g) o.g = g; this.s.objects.push(o); this.byId.set(o.id, o); this.sim.solids.add(o); }
    this.changedWorld(a); this.send(null, { t: 'obj', add: made, by: a.id });
  },
  shift(a, m) {
    this.creating(a, 'build'); need(Array.isArray(m.list) && m.list.length <= MAX_PARTS, 'Too many pieces at once.');
    const next = m.list.map(v => { const o = this.mine(a, v?.id); return [o, this.inWorld(this.piece({ ...v, k: o.k }))]; });   // check all before changing any
    for (const [o, v] of next) { Object.assign(o, v); this.sim.solids.add(o); }
    this.changedWorld(a); this.send(null, { t: 'obj', set: next.map(([o]) => o), by: a.id });
  },
  drop(a, m) {
    this.creating(a, 'build'); need(Array.isArray(m.ids) && m.ids.length <= MAX_PARTS, 'Too many pieces at once.');
    const gone = new Set(m.ids.map(i => this.mine(a, i).id));
    for (const i of gone) { this.byId.delete(i); this.sim.solids.remove(i); } this.s.objects = this.s.objects.filter(o => !gone.has(o.id));
    this.changedWorld(a); this.send(null, { t: 'obj', del: [...gone], by: a.id });
  },
  model(a, m) {   // save a group of pieces for everyone to stamp
    need(this.s.models.length < 150, 'The model library is full.'); need(this.s.models.filter(o => o.by === a.id).length < 20 || this.isGod(a), 'You can save 20 models.');
    need(Array.isArray(m.parts) && m.parts.length >= 1 && m.parts.length <= MAX_PARTS, `A model can have up to ${MAX_PARTS} pieces.`);
    const parts = m.parts.map(v => this.piece(v)); need(parts.every(o => o.p.every(x => Math.abs(x) <= 60)), 'Those pieces are too far apart.');
    const it = { id: this.id('m'), by: a.id, name: text(m.name, 28, 'Name', 2), parts, ok: true }; this.s.models.push(it); this.log(`${a.name} modelled ${it.name}.`); this.push('models');
  },
  allow(a, m) {
    this.must(a, 'catalog'); const it = this.s.models.find(o => o.id === m.id); need(it, 'That model is gone.');
    it.ok = true; this.audit(a, `Approved the model ${it.name}`); this.log(`${it.name} is ready to place.`); this.push('models');
  },
  unmodel(a, m) {
    const it = this.s.models.find(o => o.id === m.id); need(it, 'That model is gone.'); if (it.by !== a.id) { this.must(a, 'catalog'); this.audit(a, `Removed the model ${it.name}`); }
    need(!it.file || !this.s.objects.some(o => o.k === it.id), 'It is still placed in the world. Remove those copies first.');
    this.s.models = this.s.models.filter(o => o !== it); this.push('models');
  },
  confirm(a) {
    need(this.s.phase === 'creation', 'The world is already locked.');
    need(this.s.builders[a.id], 'Build something first. The people who made the world confirm it.');
    const c = this.s.confirms, i = c.indexOf(a.id);
    if (i < 0) c.push(a.id); else c.splice(i, 1);
    this.push('world');
  },
  lock(a, m) {
    this.mustGod(a); need(this.s.phase === 'creation', 'The world is already locked.');
    const w = this.slice('world');
    need(this.s.confirms.length >= w.needed || m.force === true, `${w.needed} of ${w.builders} builders must confirm first, or God can force the lock.`);
    this.s.phase = 'living';
    if (!this.s.beings.length) for (const sp of this.s.species) this.sim.seed(sp);
    this.audit(a, m.force ? 'Forced the world lock' : 'Locked the world');
    this.log(this.s.earth && !this.s.years ? `${this.s.name} has awakened. History as we knew it ends here, and the dream begins.` : `${this.s.name} is awake. It lives on its own now.`);
    this.push('world');
  },
  unlock(a) {
    this.mustGod(a); need(this.s.phase === 'living', 'The world is not locked.');
    this.s.phase = 'creation'; this.s.confirms = []; this.audit(a, 'Unlocked the world'); this.log('God has reopened creation.'); this.push('world');
  },
  species(a, m) {
    this.creating(a, 'beings');
    need(this.s.species.length < 60, 'This world already has 60 species.');
    need(this.can(a, 'beings') || this.s.species.filter(s => s.by === a.id).length < 4, 'You can create four species.');
    const c = this.character(m.character); need(c, 'Choose what it is from the catalog.');
    const p = this.live.get(a.id);
    const sp = { id: this.id('s'), by: a.id, size: m.size === undefined ? 1 : num(m.size, 0.4, 3, 'Size'), name: text(m.name, 28, 'Name', 2), character: c.id, shape: one(m.shape, SHAPES, 'body'), diet: one(m.diet, DIETS, 'food'),
      motion: one(m.motion, MOTIONS, 'movement'), temper: one(m.temper, TEMPERS, 'temperament'), color: /^#[0-9a-f]{6}$/i.test(m.color) ? m.color : '#ffffff',
      speed: int(m.speed, 1, 5, 'Speed'), life: int(m.life, 2, 120, 'Lifespan'), count: int(m.count, 1, 12, 'Starting number'), home: [p.x, p.y, p.z], evolves: c.legend?.kind === 'animal' };
    this.s.species.push(sp);
    if (this.s.phase === 'living') this.sim.seed(sp);
    this.log(`${a.name} imagined the ${sp.name}.`); this.push('species');
  },
  unspecies(a, m) {
    const sp = this.s.species.find(s => s.id === m.id); need(sp, 'That species does not exist.');
    if (!(this.s.phase === 'creation' && sp.by === a.id)) this.must(a, 'beings');
    this.s.species = this.s.species.filter(s => s !== sp); this.s.beings = this.s.beings.filter(b => b.s !== sp.id);
    if (sp.by !== a.id) this.audit(a, `Removed the species ${sp.name}`);
    this.push('species');
  },
  reseed(a, m) {
    this.must(a, 'beings'); this.living();
    const sp = this.s.species.find(s => s.id === m.id); need(sp, 'That species does not exist.');
    need(this.s.beings.length + sp.count <= this.s.laws.cap, 'The world is full.');
    this.sim.seed(sp); this.audit(a, `Seeded ${sp.count} ${sp.name}`); this.log(`New ${sp.name} have appeared.`);
  },

  sign(a, m, p) {   // name a place, for everyone's map
    need(!a.muted, 'You are muted.'); need(this.can(a, 'moderate') || this.s.places.filter(o => o.by === a.id).length < 5, 'You can name five places.'); need(this.s.places.length < 400, 'The map is full.');
    const x = num(m.x ?? p.x, 0, world.W, 'x'), z = num(m.z ?? p.z, 0, world.D, 'z'), name = text(m.name, 28, 'Name', 2); need(!this.s.places.some(o => o.name.toLowerCase() === name.toLowerCase()), 'That name is on the map already.');
    this.s.places.push({ id: this.id('n'), by: a.id, name, text: typeof m.text === 'string' && m.text.trim() ? text(m.text, 160, 'Description') : '', when: this.s.phase === 'living' ? `Year ${this.s.years + 1}` : 'Before the dawn', x, y: Math.max(this.s.sea, world.groundAt(this.w, x, z)), z }); this.log(`${a.name} named ${name}.`); this.push('places');
  },
  unsign(a, m) { const o = this.s.places.find(q => q.id === m.id); need(o, 'That place is gone.'); if (o.by !== a.id) { this.must(a, 'moderate'); this.audit(a, `Removed the name ${o.name}`); } this.s.places = this.s.places.filter(q => q !== o); this.push('places'); },

  // ---------- Living in the world ----------
  harvest(a, m, p) {
    this.living(); let raw, k, x, y, z;
    if (m.id !== undefined) { const o = this.byId.get(m.id); need(o, 'That piece is gone.'); [x, y, z] = o.p; raw = rawOf(o); k = o.id; need(Math.hypot(x - p.x, z - p.z) < REACH + Math.max(...o.s) * 3, 'Too far away.'); }
    else {
      x = num(m.x, 0, world.W, 'x'); y = num(m.y, 0, world.H, 'y'); z = num(m.z, 0, world.D, 'z'); need(Math.hypot(x - p.x, y - p.y, z - p.z) < REACH, 'Too far away.');
      need(Math.abs(world.density(this.w, x, y, z)) < 1500, 'Nothing to harvest there.'); raw = world.LANDS[world.landAt(this.w, x, y, z)].raw; need(raw, 'Nothing to harvest there.'); k = `${Math.floor(x / 1.5)},${Math.floor(y / 1.5)},${Math.floor(z / 1.5)}`;
    }
    const now = Date.now();
    need((p.nextHarvest || 0) <= now, 'Catch your breath.'); need((this.harvested.get(k) || 0) <= now, 'That spot is still recovering.');
    p.nextHarvest = now + 350;
    if (this.harvested.size > 20000) for (const [i, t] of this.harvested) if (t <= now) this.harvested.delete(i);
    this.harvested.set(k, now + HARVEST_WAIT);
    let n = 1 + Math.floor(statValue(a, 'strength') / 10);
    if (p.buffs.gather > now) n *= 2; if (this.s.now?.k === 'bounty') n *= 2;
    this.give(a, raw, n); this.train(a, 'strength', 2); this.train(a, 'endurance', 1); this.me(a);
    this.send(a.id, { t: 'got', item: raw, n, x, y, z });
  },
  use(a, m, p) {
    const ab = this.abilitiesOf(a).find(o => o.id === m.ability); need(ab, 'You do not have that ability.');
    const now = Date.now(), s = a.soul, tune = s.tune[ab.id] || { reach: 100, lasts: 100, rest: 100 }; need((p.cool[ab.id] || 0) <= now, `${ab.name} is recharging.`);
    // a player's own hour, and another player whose frequency harmonises with theirs, each lift the power by one tier
    let tier = tierOf(statValue(a, ab.stat)), chord = null; if (this.s.phase === 'living' && hourOf(this.s.time) === s.hour) tier++;
    for (const [id, o] of this.live) { const other = this.s.accounts[id]; if (id === a.id || !other?.soul || Math.hypot(o.x - p.x, o.z - p.z) > 14) continue; const h = harmony(s.hz, other.soul.hz); if (h) { chord = `${other.name} (${h})`; tier++; break; } }
    const wait = Math.round((26e3 - tier * 2e3) * tune.rest / 100), lasts = Math.round((6e3 + tier * 3e3) * tune.lasts / 100), reach = (6 + tier * 3) * tune.reach / 100;
    p.cool[ab.id] = now + wait; let hit = 0; const effects = [ab.effect, ab.effect2].filter(Boolean);
    for (const e of effects) {
      p.buffs[e] = now + lasts; if (this.s.phase !== 'living') continue; const near = this.s.beings.filter(b => Math.hypot(b.x - p.x, b.z - p.z) < reach);
      if (e === 'calm') for (const b of near) { b.calm = Math.max(b.calm, lasts / 1000 * 2); hit++; }
      if (e === 'vigor') for (const b of near) { b.e = Math.min(100, b.e + 8 * tier); hit++; }
      if (e === 'strike') { const b = nearest(near, p, 40); if (b) { b.e -= 10 * tier; b.dir = Math.atan2(b.z - p.z, b.x - p.x); hit++; } }
    }
    this.train(a, ab.stat, 6);
    this.send(null, { t: 'used', by: a.id, ability: ab.id, effects, tier: Math.min(7, tier), lasts, wait, hit, chord });
  },
  commune(a, m, p) {
    this.living();
    const b = this.s.beings.find(o => o.id === m.id); need(b && Math.hypot(b.x - p.x, b.z - p.z) < 10, 'It is too far away.');
    const now = Date.now(); need((p.communed[b.s] || 0) <= now, 'Its kind has nothing more to say just yet.');
    p.communed[b.s] = now + 30e3; b.calm = 6;
    const glow = this.s.now?.k === 'aurora' ? 3 : 1; this.train(a, 'spirit', 6 * glow); this.train(a, 'perception', 4 * glow);
    const sp = this.s.species.find(s => s.id === b.s);
    const mood = b.e < 25 ? 'is starving' : b.e > 85 ? 'is thriving' : b.age > sp.life * 45 ? 'is old and calm' : 'watches you closely';
    this.send(a.id, { t: 'toast', m: `The ${sp.name} ${mood}. Energy ${Math.round(b.e)}, ${this.sim.count(b.s)} alive.` });
  },

  // ---------- Player-run economy ----------
  design(a, m) {
    need(this.s.designs.filter(d => d.by === a.id).length < 12, 'You can design 12 items.');
    const mine = this.abilitiesOf(a).find(b => b.discipline === m.discipline); need(mine, 'You can only design items for a discipline you have an ability in.');
    need(Array.isArray(m.parts) && m.parts.length >= 1 && m.parts.length <= 4, 'Use one to four ingredients.');
    const parts = m.parts.map(q => ({ item: this.item(q?.item), qty: int(q.qty, 1, 50, 'Quantity') }));
    need(new Set(parts.map(q => q.item)).size === parts.length, 'List each ingredient once.');
    need(parts.reduce((n, q) => n + q.qty, 0) >= 2, 'A recipe needs at least two units of material.');
    const name = text(m.name, 28, 'Name', 2);
    need(!world.RAWS.includes(name.toLowerCase()) && !this.s.designs.some(d => d.name.toLowerCase() === name.toLowerCase()), 'That item name is taken.');
    const d = { id: this.id('it'), by: a.id, name, discipline: mine.discipline, stat: mine.stat, min: int(m.min, 0, 60, 'Minimum stat'), parts };
    this.s.designs.push(d); this.log(`${a.name} designed ${d.name}.`); this.push('market');
  },
  craft(a, m, p) {
    this.living();
    const d = this.s.designs.find(o => o.id === m.id); need(d, 'That design does not exist.');
    need(this.abilitiesOf(a).some(b => b.discipline === d.discipline), `Only someone with a ${d.discipline} ability can craft this. Trade for it instead.`);
    need(statValue(a, d.stat) >= d.min, `You need ${STATS[d.stat].name} ${d.min}.`);
    for (const q of d.parts) need((a.bag[q.item] || 0) >= q.qty, `You need ${q.qty} ${this.itemName(q.item)}.`);
    for (const q of d.parts) this.take(a, q.item, q.qty);
    const n = p.buffs.insight > Date.now() ? 2 : 1; if (n === 2) p.buffs.insight = 0;
    this.give(a, d.id, n); a.made[d.id] = (a.made[d.id] || 0) + n;
    this.train(a, 'craft', 6); this.train(a, d.stat, 6); this.me(a);
    this.send(a.id, { t: 'toast', m: `Crafted ${n} ${d.name}.` });
  },
  offer(a, m) {
    this.living(); need(this.s.offers.filter(o => o.by === a.id).length < 10, 'You can have ten open trades.');
    const o = { id: this.id('o'), by: a.id, give: { item: this.item(m.give?.item), qty: int(m.give.qty, 1, 999, 'Quantity') }, want: { item: this.item(m.want?.item), qty: int(m.want.qty, 1, 999, 'Quantity') } };
    need(o.give.item !== o.want.item, 'Trade one item for a different one.');
    this.take(a, o.give.item, o.give.qty);   // held until the trade completes or is cancelled
    this.s.offers.push(o); this.me(a); this.push('market');
  },
  accept(a, m) {
    this.living();
    const o = this.s.offers.find(q => q.id === m.id); need(o, 'That trade is gone.'); need(o.by !== a.id, 'That is your own trade.');
    const seller = this.s.accounts[o.by];
    this.take(a, o.want.item, o.want.qty); this.give(a, o.give.item, o.give.qty); this.give(seller, o.want.item, o.want.qty);
    this.s.offers = this.s.offers.filter(q => q !== o);
    this.train(a, 'charisma', 6); this.train(seller, 'charisma', 6); this.me(a); this.me(seller); this.push('market');
    this.send(seller.id, { t: 'toast', m: `${a.name} took your trade: ${o.want.qty} ${this.itemName(o.want.item)} received.` });
  },
  cancel(a, m) {
    const o = this.s.offers.find(q => q.id === m.id); need(o, 'That trade is gone.');
    if (o.by !== a.id) { this.must(a, 'moderate'); this.audit(a, 'Closed a trade'); }
    const owner = this.s.accounts[o.by]; this.give(owner, o.give.item, o.give.qty); this.s.offers = this.s.offers.filter(q => q !== o); this.me(owner); this.push('market');
  },
  quest(a, m) {
    need(this.s.quests.filter(q => q.by === a.id).length < 10, 'You can set ten achievements.');
    const kind = one(m.kind, { craft: 1, own: 1, stat: 1 }, 'goal');
    const q = { id: this.id('q'), by: a.id, title: text(m.title, 40, 'Title', 2), kind, key: kind === 'stat' ? one(m.key, STATS, 'stat') : this.item(m.key), n: int(m.n, 1, 999, 'Amount'), prize: null, won: [] };
    if (m.prize?.item) { const pr = { item: this.item(m.prize.item), qty: int(m.prize.qty, 1, 99, 'Prize'), slots: int(m.prize.slots, 1, 50, 'Winners') }; this.take(a, pr.item, pr.qty * pr.slots); q.prize = pr; this.me(a); }
    this.s.quests.push(q); this.log(`${a.name} set the achievement "${q.title}".`); this.push('market');
  },
  claim(a, m) {
    const q = this.s.quests.find(o => o.id === m.id); need(q, 'That achievement is gone.'); need(!q.won.includes(a.id), 'You already have this one.');
    need(q.by !== a.id, 'You cannot claim your own achievement.');
    const have = q.kind === 'stat' ? statValue(a, q.key) : q.kind === 'craft' ? a.made[q.key] || 0 : a.bag[q.key] || 0;
    need(have >= q.n, `You have ${have} of ${q.n}.`);
    q.won.push(a.id); a.badges.push({ title: q.title, by: this.s.accounts[q.by].name, kind: 'achievement' });
    if (q.prize && q.prize.slots > 0) { q.prize.slots--; this.give(a, q.prize.item, q.prize.qty); }
    this.log(`${a.name} earned "${q.title}".`); this.me(a); this.push('market'); this.playersDirty = true;
  },
  event(a, m) {
    need(this.s.events.filter(e => e.open && e.host === a.id).length < 3, 'You can host three events at once.');
    const item = this.item(m.item), d = this.s.designs.find(o => o.id === item); need(d, 'Events collect crafted items, so choose one.');
    const e = { id: this.id('e'), host: a.id, by: a.name, title: text(m.title, 40, 'Title', 2), item, stat: d.stat, goal: int(m.goal, 1, 9999, 'Goal'), ends: Date.now() + int(m.hours, 1, 336, 'Hours') * 3600e3, given: {}, open: true, prize: null };
    if (m.prize?.item) { const pr = { item: this.item(m.prize.item), qty: int(m.prize.qty, 1, 99, 'Prize'), slots: int(m.prize.slots, 1, 50, 'Winners') }; this.take(a, pr.item, pr.qty * pr.slots); e.prize = pr; this.me(a); }
    this.s.events.push(e); this.s.events = this.s.events.filter(o => o.open).concat(this.s.events.filter(o => !o.open).slice(-10));
    this.log(`${a.name} opened the event "${e.title}".`); this.push('market');
  },
  contribute(a, m) {
    const e = this.s.events.find(o => o.id === m.id && o.open); need(e, 'That event has ended.');
    const got = Object.values(e.given).reduce((x, y) => x + y, 0), n = Math.min(int(m.n, 1, 999, 'Amount'), e.goal - got);
    need(!e.prize || e.given[a.id] || Object.keys(e.given).length < e.prize.slots, 'This event has all the contributors it has prizes for.');
    this.take(a, e.item, n); e.given[a.id] = (e.given[a.id] || 0) + n; this.train(a, 'charisma', 3); this.me(a);
    if (got + n >= e.goal) this.closeEvent(e, true); else this.push('market');
  },

  // ---------- Atoms to galaxies ----------
  forge(a, m) {   // stays open after the lock: the stars stop at iron, so the heavier elements are left to the players
    const Z = int(m.Z, 1, 118, 'Protons'), at = phys.atom(Z, int(m.N, 0, 200, 'Neutrons'));
    need(at.stable, `${at.symbol}-${at.A} will not last. ${at.verdict}.`);
    need(!this.s.cosmos.elements[at.symbol], `${at.symbol} is already forged.`);
    this.s.cosmos.elements[at.symbol] = { A: at.A, by: a.name }; this.train(a, 'intellect', 10);
    this.log(`${a.name} forged ${at.symbol}-${at.A}.`); this.push('cosmos');
  },
  star(a, m) {
    this.creating(a, 'cosmos'); const el = this.s.cosmos.elements;
    need(el.H && el.He, 'A star needs hydrogen and helium. Forge both first.');
    this.s.cosmos.star = { name: text(m.name, 24, 'Name'), mass: num(m.mass, 0.1, 60, 'Mass') }; this.train(a, 'intellect', 5); this.push('cosmos');
  },
  planet(a, m) {
    this.creating(a, 'cosmos'); const c = this.s.cosmos;
    need(c.star, 'Light a star first.'); need(c.planets.length < 12, 'Twelve planets is the limit.');
    const mix = {};
    for (const [k, els] of Object.entries(phys.MATERIALS)) {
      mix[k] = num(m.mix?.[k] ?? 0, 0, 100, k);
      if (mix[k]) for (const e of els) need(c.elements[e], `Using ${k} needs ${els.join(', ')}. ${e} has not been forged yet.`);
    }
    need(Object.values(mix).some(Boolean), 'Choose what the planet is made of.');
    c.planets.push({ id: this.id('w'), by: a.id, name: text(m.name, 24, 'Name'), mass: num(m.mass, 0.01, 4000, 'Mass'), a: num(m.a, 0.05, 60, 'Distance'), e: num(m.e ?? 0, 0, 0.8, 'Eccentricity'), mix });
    this.train(a, 'intellect', 8); this.log(`${a.name} formed the planet ${c.planets.at(-1).name}.`); this.push('cosmos');
  },
  unplanet(a, m) {
    const c = this.s.cosmos, p = c.planets.find(q => q.id === m.id); need(p, 'That planet is gone.');
    this.creating(a, 'cosmos'); need(p.by === a.id || this.can(a, 'cosmos'), 'Only its maker or God can remove it.');
    c.planets = c.planets.filter(q => q !== p); if (c.home === p.id) { c.home = null; this.s.laws.gravity = 1; this.push('world'); } this.push('cosmos');
  },
  home(a, m) {
    this.creating(a, 'cosmos'); const c = this.s.cosmos, p = c.planets.find(q => q.id === m.id); need(p, 'That planet is gone.');
    const g = phys.planet(p, c.star).gravity / 9.80665;
    c.home = p.id; this.s.laws.gravity = Math.min(3, Math.max(0.1, g));
    this.log(`This world now sits on ${p.name}, at ${g.toFixed(2)} g.`); this.push('cosmos'); this.push('world');
  },
  galaxy(a, m) {
    this.creating(a, 'cosmos'); need(this.s.cosmos.star, 'Light a star first.');
    this.s.cosmos.galaxy = { name: text(m.name, 24, 'Name'), stars: num(m.stars, 0.1, 2000, 'Star mass'), radius: num(m.radius, 1, 100, 'Radius'), dark: num(m.dark, 0, 50, 'Dark matter'), hole: num(m.hole, 0, 50000, 'Black hole') }; this.push('cosmos');
  },

  // ---------- Growing the catalog ----------
  propose(a, m) {
    need(this.s.proposals.filter(p => p.by === a.id).length < 5, 'You have five proposals waiting already.');
    const kind = one(m.kind, cat.LEVEL_NAMES, 'kind');
    need(Array.isArray(m.path) && m.path.length === 5, 'Fill in all five levels.');
    const path = m.path.map((p, i) => { const s = text(p, 32, cat.LEVEL_NAMES[kind][i]); need(!s.includes('/'), 'Names cannot contain "/".'); return s; });
    const id = cat.pathId(path); need(!(kind === 'ability' ? this.ability(id) : this.character(id)), 'That entry already exists.');
    const tag = kind === 'ability' ? `${one(m.stat, STATS, 'stat')}/${one(m.effect, cat.EFFECTS, 'effect')}` : `${one(m.stat, STATS, 'stat')},${one(m.stat2, STATS, 'second stat')}`;
    this.s.proposals.push({ id: this.id('r'), by: a.id, who: a.name, entry: cat.makeEntry(kind, path, tag) }); this.push('proposals');
  },
  judge(a, m) {
    this.must(a, 'catalog'); const r = this.s.proposals.find(p => p.id === m.id); need(r, 'That proposal is gone.');
    this.s.proposals = this.s.proposals.filter(p => p !== r);
    if (m.yes === true && !(r.entry.kind === 'ability' ? this.ability(r.entry.id) : this.character(r.entry.id))) { this.s.custom[r.entry.kind].push(r.entry); this.log(`${r.entry.name} has entered the catalog.`); this.push('custom'); }
    this.audit(a, `${m.yes === true ? 'Approved' : 'Declined'} ${r.entry.name}`); this.push('proposals');
  },

  // ---------- God ----------
  ascend(a, m, p) {
    need(!this.s.god, 'This world already has a God.');
    const now = Date.now(); need((p.tried || 0) < now - 3000, 'Wait a moment and try again.'); p.tried = now;
    const h = v => crypto.createHash('sha256').update(String(v)).digest();
    need(crypto.timingSafeEqual(h(m.key), h(this.godKey)), 'That is not the key.');
    this.s.god = a.id; this.audit(a, 'Became God'); this.log(`${a.name} is God.`); this.push('players'); this.push('world');
  },
  grant(a, m) {
    this.mustGod(a); const o = this.s.accounts[m.id]; need(o?.name, 'No such player.'); const g = one(m.grant, GRANTS, 'permission');
    o.grants = o.grants.filter(x => x !== g); if (m.on === true) o.grants.push(g);
    this.audit(a, `${m.on === true ? 'Gave' : 'Took'} "${GRANTS[g]}" ${m.on === true ? 'to' : 'from'} ${o.name}`); this.push('players');
  },
  law(a, m) {
    this.must(a, 'laws'); const l = this.s.laws;
    const v = { gravity: () => num(m.v, 0.1, 3, 'Gravity'), day: () => int(m.v, 60, 86400, 'Day length'), birth: () => num(m.v, 0, 5, 'Birth rate'), cap: () => int(m.v, 0, 400, 'Being limit'), fate: () => m.v === true, frozen: () => m.v === true };
    one(m.k, v, 'law'); l[m.k] = v[m.k](); this.audit(a, `Set ${m.k} to ${l[m.k]}`); this.push('world');
  },
  time(a, m) { this.must(a, 'laws'); this.s.time = num(m.v, 0, 0.999, 'Time'); this.push('world'); },
  rename(a, m) { this.mustGod(a); this.s.name = text(m.name, 32, 'Name', 2); this.audit(a, `Named the world ${this.s.name}`); this.push('world'); },
  mute(a, m) {
    this.must(a, 'moderate'); const o = this.s.accounts[m.id]; need(o?.name && !this.isGod(o), 'You cannot do that to them.');
    o.muted = m.on === true; this.audit(a, `${o.muted ? 'Muted' : 'Unmuted'} ${o.name}`); this.push('players');
  },
  ban(a, m) {
    this.mustGod(a); const o = this.s.accounts[m.id]; need(o?.name && !this.isGod(o), 'You cannot do that to them.');
    o.banned = m.on === true; this.audit(a, `${o.banned ? 'Removed' : 'Restored'} ${o.name}`); if (o.banned) this.send(o.id, { t: 'kick' }); this.push('players');
  },
  release(a, m) {   // lets a shared or replaced device be used by someone else; the player keeps their Google link
    this.mustGod(a); const o = this.s.accounts[m.id]; need(o?.name, 'No such player.');
    need(o.google, `${o.name} plays as a guest, so releasing the device would lock them out. They need to link Google first.`);
    o.devices = []; this.audit(a, `Released ${o.name}'s devices`); this.send(a.id, { t: 'toast', m: `${o.name}'s devices are free. They sign back in with Google.` });
  },
};
