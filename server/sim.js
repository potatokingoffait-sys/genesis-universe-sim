// The living world. Beings eat, hunt, haunt, breed, age and die on their own once the world is locked.
import { W, D, H, LANDS, landAt, groundAt } from '../shared/world.js';
import { Solids, glows } from '../shared/pieces.js';

import { founder, child, upkeep, fertility, showing } from './evolve.js';
export { DIETS, MOTIONS, TEMPERS, SHAPES } from '../shared/life.js';
const PER_SPECIES = 24;

export class Sim {
  constructor(state, world, log, rand = Math.random) { Object.assign(this, { state, world, log, rand }); this.solids = new Solids(); }
  get list() { return this.state.beings; }

  seed(sp, n = sp.count) {
    for (let i = 0; i < n; i++) {
      const x = sp.home ? sp.home[0] + (this.rand() - 0.5) * 12 : this.rand() * W;
      const z = sp.home ? sp.home[2] + (this.rand() - 0.5) * 12 : this.rand() * D;
      this.spawn(sp, x, z).age = this.rand() * sp.life * 30;   // mixed ages, so a generation does not die at once
    }
  }
  spawn(sp, x, z, e = 60, g, n = 0) {
    x = Math.min(W - 1, Math.max(1, x)); z = Math.min(D - 1, Math.max(1, z));
    const b = { id: (this.state.nextBeing = (this.state.nextBeing || 0) + 1), s: sp.id, x, y: groundAt(this.world, x, z), z, hx: x, hz: z, dir: this.rand() * 6.28, e, age: 0, st: 0, calm: 0 }; if (sp.evolves) { b.g = g || founder(sp, this.rand); b.n = n; }
    this.list.push(b);
    return b;
  }
  count(id) { return this.list.reduce((n, b) => n + (b.s === id), 0); }

  // A species down to its last four members hides, eats less, breeds sooner and outlives its years,
  // so extinction is possible but rare.
  // day runs 0..1; the sun is up in the first half
  step(dt, players, day) {
    const { list, world, rand } = this, laws = this.state.laws;
    const sun = Math.max(0, Math.sin(day * Math.PI * 2));
    const kinds = new Map(this.state.species.map(s => [s.id, s]));
    const pop = {}; for (const b of list) pop[b.s] = (pop[b.s] || 0) + 1;
    const lights = (this.state.objects || []).filter(glows).map(o => ({ x: o.p[0], z: o.p[2] }));
    const share = laws.cap / Math.max(1, this.state.species.length);   // when the world is full, kinds below their fair share may still breed
    const born = [], life = dt * 600 / laws.day;   // hunger follows the length of the day, so nights are always survivable
    for (const b of list) {
      const sp = kinds.get(b.s);
      if (!sp) { b.e = 0; continue; }
      b.age += dt; b.calm = Math.max(0, b.calm - dt);
      const g = b.g, cost = g ? upkeep(g) : 1;
      b.e -= life * (pop[b.s] <= 4 ? 0.04 : 0.12) * cost; b.st = 0;
      let turn = (rand() - 0.5) * 1.6 * dt * 5, pace = sp.speed * (g ? g[0] : 1);

      if (sp.diet === 'light') b.e += life * 0.8 * sun;
      else if (sp.diet === 'dark') b.e += life * (sun === 0 ? 0.5 : 0);
      else if (sp.diet === 'mineral') {
        const lamp = nearest(lights, b, 14);   // lanterns, crystals, portals, or glowing ground
        const x = b.x + (rand() - 0.5) * 14, z = b.z + (rand() - 0.5) * 14, vein = !lamp && LANDS[landAt(world, x, groundAt(world, x, z), z)].glow;
        if (lamp) { b.e += life * 0.5; b.st = 3; if (Math.hypot(lamp.x - b.x, lamp.z - b.z) > 3) b.dir = Math.atan2(lamp.z - b.z, lamp.x - b.x); }
        else if (vein) { b.e += life * 4; b.st = 3; b.dir = Math.atan2(z - b.z, x - b.x); }
      } else if (sp.diet === 'awe') {
        const p = nearest(players, b, 14);
        if (p) { b.e += life * 0.6; b.dir = Math.atan2(p.z - b.z, p.x - b.x); turn = 0; b.st = 3; if (Math.hypot(p.x - b.x, p.z - b.z) < 4) pace = 0; }
        else b.e += life * 0.12;
      } else if (sp.diet === 'hunt' && !b.calm && b.e < 92) {
        b.e += life * 0.09;   // scavenging keeps a hunter going between meals
        const reach = 18 * (g ? g[2] : 1), prey = nearest(list, b, reach, o => { const k = kinds.get(o.s); if (o.s === b.s || o.e <= 0 || pop[o.s] <= 4 || !k || k.diet === 'hunt' || (k.motion === 'swim') !== (sp.motion === 'swim')) return false; return !o.g || Math.hypot(o.x - b.x, o.z - b.z) < reach * showing(world, o); });
        if (prey) {
          b.dir = Math.atan2(prey.z - b.z, prey.x - b.x); turn = 0; pace *= 1.25; b.st = 1; prey.st = 2;
          if (Math.hypot(prey.x - b.x, prey.z - b.z) < 1.4) { const bite = Math.min(prey.e, 14 * (g ? g[1] : 1) / (prey.g ? prey.g[1] : 1)); prey.e -= bite * dt * 5; b.e += bite * dt * 3.5; }
        }
      }
      if (sp.diet !== 'hunt' && !b.calm) {
        const foe = nearest(list, b, 8 * (g ? g[2] : 1), o => (kinds.get(o.s)?.motion === 'swim') === (sp.motion === 'swim') && kinds.get(o.s)?.diet === 'hunt' && o.s !== b.s);
        if (foe) {
          if (sp.temper === 'guard') { b.dir = Math.atan2(foe.z - b.z, foe.x - b.x); if (Math.hypot(foe.x - b.x, foe.z - b.z) < 1.4) foe.e -= dt * 6; b.st = 1; }
          else { b.dir = Math.atan2(b.z - foe.z, b.x - foe.x); pace *= 1.2; b.st = 2; }
          turn = 0;
        }
      }
      if (b.st === 0) {
        const away = Math.hypot(b.x - b.hx, b.z - b.hz);
        if ((sp.temper === 'haunt' && away > 7) || (sp.temper === 'guard' && away > 12)) b.dir = Math.atan2(b.hz - b.z, b.hx - b.x);
        else if (sp.temper === 'herd') { const f = nearest(list, b, 24, o => o.s === b.s && o !== b); if (f && Math.hypot(f.x - b.x, f.z - b.z) > 4) b.dir = Math.atan2(f.z - b.z, f.x - b.x) + (rand() - 0.5); }
      }
      if (b.calm) pace *= 0.4;
      this.move(b, sp, turn, pace * 0.8, dt);

      if (b.e > (pop[b.s] <= 4 ? 62 : 88) && b.age > 30 && (pop[b.s] || 0) < PER_SPECIES && list.length + born.length < laws.cap * ((pop[b.s] || 0) < share ? 1.12 : 1) && rand() < dt * 0.08 * laws.birth * (g ? fertility(g) : 1)) {
        b.e -= 40; pop[b.s]++; const mate = g && nearest(list, b, 24, o => o !== b && o.s === b.s && o.g); born.push([sp, b.x, b.z, g && child(g, mate?.g, rand), (b.n || 0) + 1]);
      }
      b.e = Math.min(100, b.e);
      if (b.age > sp.life * (g ? 30 : 60) && pop[b.s] > 2) { b.e = 0; pop[b.s]--; }   // the last pair hangs on until it has young
    }
    for (const [sp, x, z, g, n] of born) this.spawn(sp, x, z, 45, g, n);
    const before = new Set(list.map(b => b.s));
    this.state.beings = list.filter(b => b.e > 0);
    const after = new Set(this.state.beings.map(b => b.s));
    for (const id of before) if (!after.has(id)) this.log(`The last ${kinds.get(id)?.name || 'unknown being'} is gone.`);
  }

  move(b, sp, turn, pace, dt) {
    b.dir += turn;
    let nx = b.x + Math.cos(b.dir) * pace * dt, nz = b.z + Math.sin(b.dir) * pace * dt;
    if (nx < 1 || nz < 1 || nx > W - 1 || nz > D - 1) { b.dir = Math.atan2(D / 2 - b.z, W / 2 - b.x) + (this.rand() - 0.5); return; }
    if (sp.motion === 'phase') { b.x = nx; b.z = nz; b.y += (groundAt(this.world, b.hx, b.hz) + 0.4 - b.y) * dt; return; }
    const sea = this.state.sea || 0, lift = sp.motion === 'fly' ? 7 : sp.motion === 'float' ? 1.2 : 0;
    if (sp.motion === 'swim') { const bed = groundAt(this.world, nx, nz, H - 2); if (bed > sea - 1.4) { b.dir += 1.2 + this.rand() * 1.5; return; } b.x = nx; b.z = nz; b.y += (sea - 0.75 * (sp.size || 1) - b.y) * Math.min(1, dt * 3); return; }
    let g = groundAt(this.world, nx, nz, sp.motion === 'fly' ? H - 2 : b.y - lift + 1);
    const near = groundAt(this.world, b.x, b.z, sp.motion === 'fly' ? H - 2 : b.y - lift + 1), run = Math.hypot(nx - b.x, nz - b.z) || 1;
    // walkers turn back from cliffs and deep water; nothing but ghosts walks through walls
    if (sp.motion === 'walk' && ((g - near) / run > 1.8 || (g < sea - 0.9 && g < near))) { b.dir += 1.5 + this.rand(); return; }
    if (sp.motion !== 'fly' && this.solids.hit(nx, g + lift + 0.6, nz) && !this.solids.hit(b.x, b.y + 0.6, b.z)) { b.dir += 1.2 + this.rand() * 1.5; return; }
    if (lift) g = Math.max(g, sea);
    b.x = nx; b.z = nz; b.y += (Math.min(H + 6, g + lift) - b.y) * Math.min(1, dt * 6);
  }
}

export function nearest(list, b, range, ok = () => true) {
  let best = null, d = range * range;
  for (const o of list) {
    const q = (o.x - b.x) ** 2 + (o.z - b.z) ** 2;
    if (q < d && ok(o)) { d = q; best = o; }
  }
  return best;
}
