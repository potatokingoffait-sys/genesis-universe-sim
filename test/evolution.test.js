import test from 'node:test';
import assert from 'node:assert/strict';
import { Sim } from '../server/sim.js';
import { evolveYear, upkeep, child } from '../server/evolve.js';
import { makeBeing, allNames } from '../server/newborn.js';
import { createEarth } from '../server/earth.js';
import { Game, freshState } from '../server/game.js';
import { resolveAccount, rng } from '../server/auth.js';
import { emptyWorld, W, D, FLOOR } from '../shared/world.js';
import { characters } from '../shared/catalog.js';
import { LIMITS, legendStats, might } from '../shared/legends.js';

// The peppered moth, in small: the same animal, the same hunters, two different grounds.
function moths(ground, seed) {
  const w = emptyWorld(); w.m.fill(ground); const base = { by: 'past', life: 12, speed: 3, home: [W / 2, FLOOR, D / 2], motion: 'walk', temper: 'wander' };
  const st = { species: [{ ...base, id: 'moth', name: 'Moth', diet: 'light', color: '#808080', evolves: true, count: 24 }, { ...base, id: 'bird', name: 'Bird', diet: 'hunt', color: '#555555', count: 7, speed: 4 }], beings: [], laws: { day: 600, birth: 1.5, cap: 200 }, years: 0 };
  const r = rng(seed), s = new Sim(st, w, () => {}, r); st.species.forEach(x => s.seed(x)); let sum = 0, n = 0;
  for (let i = 0; i < 5 * 60 * 150; i++) { s.step(.2, [], (i * .2 / 600) % 1); if (i > 5 * 60 * 100 && i % 600 === 0) for (const b of st.beings) if (b.g) { sum += b.g[4]; n++; } }
  return sum / n;
}
test('natural selection: pale animals win on snow, dark ones on basalt', () => {
  const snow = [], rock = []; for (const k of ['a', 'b', 'c', 'd', 'e', 'f']) { snow.push(moths(7, k)); rock.push(moths(9, k)); } const m = l => l.reduce((a, b) => a + b) / l.length;
  console.log(`   paleness after 150 minutes, from 0.50: snow ${m(snow).toFixed(2)}, basalt ${m(rock).toFixed(2)}`); assert.ok(m(snow) - m(rock) > 0.12);
});
test('bodies have to be paid for, and children resemble their parents', () => {
  assert.ok(upkeep([1.5, 1, 1, 1, .5]) > upkeep([1, 1, 1, 1, .5]) && upkeep([1, 1.5, 1, 1, .5]) > upkeep([1, 1, 1, 1, .5]) && upkeep([1, 1, 1, 1.3, .5]) < 1); assert.ok(Math.abs(upkeep([1, 1, 1, 1, .5]) - 1) < 1e-9);
  const r = rng('kin'); for (let i = 0; i < 500; i++) child([1, 1, 1, 1, .5], [1.2, 1.2, 1.2, 1.2, .7], r).forEach((v, k) => assert.ok(v > (k === 4 ? .37 : .84) && v < (k === 4 ? .84 : 1.4)));
});
test('separated groups that grow apart become two species; close ones do not', () => {
  const sp = { id: 's1', by: 'past', name: 'Red Fox', evolves: true, color: '#d9652b', home: [0, 0, 0] }, mk = (x, v) => Array.from({ length: 6 }, (_, i) => ({ s: 's1', x: x + i, y: 16, z: 50, g: [v, 1, 1, 1, .4] })), logs = [];
  const far = { species: [{ ...sp }], beings: [...mk(20, 1), ...mk(200, 1.3)], years: 4, next: 9 }, near = { species: [{ ...sp }], beings: [...mk(20, 1), ...mk(30, 1.3)], years: 4 }, h = { log: m => logs.push(m), id: p => p + far.next++, place: () => 'Paris' };
  evolveYear(far, h); evolveYear(near, h); assert.equal(far.species.length, 2); assert.equal(near.species.length, 1); assert.equal(far.species[1].name, 'Swift Red Fox'); assert.equal(far.beings.filter(b => b.s === far.species[1].id).length, 6); assert.equal(far.lineage[0].from, 'Red Fox');
  far.beings = far.beings.filter(b => b.s === 's1'); evolveYear(far, h); assert.equal(far.species.length, 1); assert.equal(far.lineage[0].died, 5);
});
test('thirty years on Earth', () => {
  const state = freshState(), land = emptyWorld(); createEarth(state, land); const g = new Game(state, land, 'K'); g.sim.rand = rng('eons'); state.phase = 'living'; state.laws.day = 120; for (const sp of state.species) g.sim.seed(sp); const start = state.species.length, t0 = Date.now();
  let steps = 0; while (state.years < 30) { g.tick(.2); steps++; } const alive = new Set(state.beings.map(b => b.s)).size;
  console.log(`   ${start} species at the start, ${alive} alive, ${state.lineage.length} new species arose (${state.lineage.slice(0, 5).map(l => l.name).join(', ')}); ${state.beings.length} beings; ${((Date.now() - t0) / steps).toFixed(1)} ms a step`);
  console.log('  ', state.chronicle.filter(e => e.m.startsWith('Evolution')).slice(0, 4).map(e => `Year ${e.y}: ${e.m}`).join('\n   ')); assert.ok(alive > start * .7); assert.ok(state.lineage.length > 0); assert.ok(state.species.length <= 121);
  for (const b of state.beings) if (b.g) assert.ok(b.g.every(Number.isFinite));
});
test('new beings never run out, never repeat, and are never unreasonable', () => {
  const names = allNames([]), r = rng('new'), made = Array.from({ length: 3000 }, () => makeBeing(r, names, 3)); assert.equal(new Set(made.map(c => c.id)).size, 3000);
  for (const c of made) { legendStats.forEach((s, i) => assert.ok(c.legend.stats[s] >= 0 && c.legend.stats[s] <= LIMITS[c.legend.kind][0][i])); assert.ok(might(c.legend) <= 62 && might(c.legend) >= 25); assert.equal(c.path.length, 5); }
  console.log('  ', made[0].path.join(' > '), '|', made[0].legend.why);
  const g = new Game(freshState(), emptyWorld(), 'K'); for (let i = 0; i < 400; i++) { const a = resolveAccount(g.s, 'x', { device: 'd' + i, ipKey: 'i' + i, guestAllowed: true }), used = new Set(Object.values(g.s.accounts).map(o => o.character)), c = [...characters, ...g.s.custom.character].find(c => !used.has(c.id)); assert.ok(c, `a character is free for player ${i}`); g.join(a); g.handle(a, { t: 'born', name: 'N' + i, gender: 'x', role: 'Builder', character: c.id }); }
  assert.ok(g.s.custom.character.length >= 24);
});
