// Evolution by natural selection. Nothing here decides which way a species goes: children differ a little from
// their parents, and the world decides who lives long enough to have children.
import { lightness, drift } from '../shared/life.js';
import { LANDS, landAt } from '../shared/world.js';

const LIGHT = LANDS.map(l => (l.color === undefined ? 0.5 : lightness('#' + l.color.toString(16).padStart(6, '0'))));
const LOW = [0.45, 0.45, 0.4, 0.6, 0.03], HIGH = [2, 2.2, 2.5, 1.6, 0.97], STEP = [0.07, 0.07, 0.09, 0.05, 0.07];
const bell = r => (r() + r() + r() - 1.5) * 1.15;   // close to a normal curve
const hold = (v, i) => Math.round(Math.min(HIGH[i], Math.max(LOW[i], v)) * 1000) / 1000;

export const founder = (sp, r) => (sp.genes || [1, 1, 1, 1, lightness(sp.color)]).map((v, i) => hold(v + bell(r) * STEP[i], i));
/** A child takes each gene from one parent or the other, with a small copying error. */
export const child = (a, b, r) => a.map((v, i) => hold((b && r() < 0.5 ? b[i] : v) + bell(r) * STEP[i], i));

// What a body costs to run: speed, bulk and sharp senses all have to be paid for in food.
export const upkeep = g => (0.4 + 0.25 * g[1] ** 1.5 + 0.22 * g[0] ** 2 + 0.13 * g[2]) / g[3];
// Thrifty bodies need less food but breed more slowly.
export const fertility = g => 1 / g[3] ** 2.2 / Math.sqrt(g[1]);
/** How far off a hunter can pick this animal out: matching the ground hides it, as with the peppered moth. */
export function showing(world, b) { if (b.lit === undefined || Math.random() < 0.04) b.lit = LIGHT[landAt(world, b.x, b.y, b.z)] ?? 0.5; return Math.min(1.3, 0.2 + 2.4 * Math.abs(b.g[4] - b.lit)); }

const mean = l => l[0].g.map((_, i) => Math.round(l.reduce((s, b) => s + b.g[i], 0) / l.length * 1000) / 1000);
const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const NAMES = [['Swift', 'Slow'], ['Giant', 'Dwarf'], ['Keen', 'Quiet'], ['Hardy', 'Restless'], ['Pale', 'Dark']];

/** Once a year: note what has changed, and split a species whose separated halves have grown different. */
export function evolveYear(state, { log, id, place }) {
  let changed = false, told = 0; state.lineage ||= [];
  for (const sp of [...state.species]) {
    if (!sp.evolves) continue; const all = state.beings.filter(b => b.s === sp.id && b.g);
    if (!all.length) { if (sp.by === 'evolution') { state.species = state.species.filter(s => s !== sp); const l = state.lineage.find(e => e.id === sp.id); if (l) l.died = state.years + 1; changed = true; } continue; }
    sp.first ||= sp.genes || [1, 1, 1, 1, Math.round(lightness(sp.color) * 1000) / 1000]; sp.told ||= sp.first; const now = mean(all); sp.genes = now; sp.gen = Math.max(...all.map(b => b.n || 0)); changed = true;
    const news = drift(now, sp.told), big = news.filter(t => parseInt(t) >= 12); if (big.length && told < 2) { told++; log(`Evolution: the ${sp.name} is now ${big.slice(0, 2).join(' and ')} than it was.`); sp.told = now; }
    if (all.length < 7 || state.species.length >= 120) continue;
    // two groups that no longer meet
    let a = all[0], b = all.reduce((m, o) => (Math.hypot(o.x - a.x, o.z - a.z) > Math.hypot(m.x - a.x, m.z - a.z) ? o : m), a); a = all.reduce((m, o) => (Math.hypot(o.x - b.x, o.z - b.z) > Math.hypot(m.x - b.x, m.z - b.z) ? o : m), b);
    const A = [], B = []; for (const o of all) (Math.hypot(o.x - a.x, o.z - a.z) < Math.hypot(o.x - b.x, o.z - b.z) ? A : B).push(o); if (A.length < 3 || B.length < 3) continue;
    const gap = Math.min(...A.map(o => Math.min(...B.map(q => Math.hypot(o.x - q.x, o.z - q.z))))), gA = mean(A), gB = mean(B); if (gap < 20 || apart(gA, gB) < 0.12) continue;
    const far = apart(gA, sp.first) > apart(gB, sp.first) ? A : B, g = far === A ? gA : gB, other = far === A ? gB : gA, diff = g.map((v, i) => v - other[i]), i = diff.reduce((m, v, k) => (Math.abs(v) > Math.abs(diff[m]) ? k : m), 0), root = sp.root || sp.name, where = place(far[0].x, far[0].z);
    const taken = n => state.species.some(s => s.name === n) || state.lineage.some(l => l.name === n); let name = `${NAMES[i][diff[i] > 0 ? 0 : 1]} ${root}`; if (taken(name)) name = `${where || 'Far'} ${root}`; for (let k = 2; taken(name); k++) name = `${where || 'Far'} ${root} ${k}`;
    const kid = { ...sp, id: id('s'), by: 'evolution', from: sp.id, root, name, genes: g, first: g, told: g, born: state.years + 1, home: [far[0].x, far[0].y, far[0].z] }; for (const o of far) o.s = kid.id; state.species.push(kid);
    state.lineage.push({ id: kid.id, name, from: sp.name, born: kid.born, where }); state.lineage.splice(0, state.lineage.length - 300); log(`Evolution: cut off${where ? ` near ${where}` : ''}, a group of ${sp.name} has become a new species, the ${name}.`);
  }
  return changed;
}
