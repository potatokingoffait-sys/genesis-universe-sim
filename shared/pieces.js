// The model library. Sizes are in metres; a piece stands on its origin. `solid` lists its collision boxes as
// [centre x, y, z, half width, half height, half depth]. The matching 3D models are drawn in client/models.js.
const p = (name, cat, solid, o = {}) => ({ name, cat, solid, ...o });
const box = (w, h, d, y = 0) => [[0, y + h / 2, 0, w / 2, h / 2, d / 2]];
export const CATS = { build: 'Building', nature: 'Nature', life: 'Objects', shape: 'Shapes' };
export const PIECES = {
  wall: p('Wall', 'build', box(4, 3, .3)), window: p('Window wall', 'build', box(4, 3, .3)),
  door: p('Doorway', 'build', [[-1.35, 1.5, 0, .65, 1.5, .15], [1.35, 1.5, 0, .65, 1.5, .15], [0, 2.7, 0, .7, .3, .15]]),
  low: p('Low wall', 'build', box(4, 1, .3)), floor: p('Floor', 'build', box(4, .25, 4), { finish: 'wood', color: '#b98a5a' }),
  roof: p('Roof', 'build', [[0, .5, 0, 2.2, .5, 2.2], [0, 1.3, 0, 2.2, .3, 1.1]], { finish: 'tile', color: '#a8492f' }),
  spire: p('Spire', 'build', [[0, .8, 0, 1.5, .8, 1.5], [0, 2.6, 0, .7, 1, .7]], { finish: 'tile', color: '#3f5f8c' }),
  tower: p('Tower', 'build', box(4, 7.4, 4), { finish: 'stone', color: '#a9a49a' }), pillar: p('Column', 'build', box(.9, 4, .9), { finish: 'stone', color: '#d9d2c3' }),
  arch: p('Arch', 'build', [[-1.7, 1.6, 0, .4, 1.6, .4], [1.7, 1.6, 0, .4, 1.6, .4], [0, 3.7, 0, 1.6, .3, .4]], { finish: 'stone', color: '#c9bfae' }),
  stairs: p('Stairs', 'build', [0, 1, 2, 3, 4, 5].map(i => [0, .25 * (i + 1), 1.25 - i * .5, 1, .25 * (i + 1), .25]), { finish: 'stone', color: '#b3ada2' }),
  fence: p('Fence', 'build', box(4, 1.1, .2), { finish: 'wood', color: '#9b7046' }), bridge: p('Bridge', 'build', [[0, .5, 0, 4, .15, 1.2], [0, 1.1, 1.15, 4, .5, .06], [0, 1.1, -1.15, 4, .5, .06]], { finish: 'wood', color: '#94683f' }),
  cottage: p('Cottage', 'build', [[-2.85, 1.5, 0, .15, 1.5, 2.5], [2.85, 1.5, 0, .15, 1.5, 2.5], [0, 1.5, -2.35, 3, 1.5, .15], [-1.9, 1.5, 2.35, 1.1, 1.5, .15], [1.9, 1.5, 2.35, 1.1, 1.5, .15], [0, 2.7, 2.35, .9, .3, .15], [0, 3.5, 0, 3.4, .5, 2], [0, 4.4, 0, 3.4, .4, .9]], { color: '#efe3cd' }),

  oak: p('Oak', 'nature', box(.7, 3, .7), { raw: 'wood', color: '#5d9440' }), pine: p('Pine', 'nature', box(.5, 5, .5), { raw: 'wood', color: '#2f6b4a' }),
  birch: p('Birch', 'nature', box(.4, 4, .4), { raw: 'wood', color: '#a3b84a' }), palm: p('Palm', 'nature', box(.5, 5, .5), { raw: 'wood', color: '#5a9c45' }),
  blossom: p('Blossom tree', 'nature', box(.6, 2.6, .6), { raw: 'wood', color: '#f0a3bd' }), snag: p('Bare tree', 'nature', box(.5, 4, .5), { raw: 'wood', color: '#6d5a4c' }),
  bush: p('Bush', 'nature', [], { raw: 'fibre', color: '#55883d' }), fern: p('Fern', 'nature', [], { raw: 'fibre', color: '#4c8a3f' }),
  flowers: p('Flowers', 'nature', [], { raw: 'fibre', color: '#ff8a5c' }), reeds: p('Reeds', 'nature', [], { raw: 'fibre', color: '#8fa354' }),
  mushroom: p('Giant mushroom', 'nature', box(.6, 2, .6), { raw: 'fibre', color: '#cf4a3a' }), cactus: p('Cactus', 'nature', box(.7, 2.8, .7), { raw: 'fibre', color: '#4f8a5a' }),
  rock: p('Rock', 'nature', [[0, .5, 0, .8, .5, .65]], { raw: 'stone', color: '#8f8c89' }), cliff: p('Cliff', 'nature', [[0, 2.2, 0, 2.3, 2.4, 1.6]], { raw: 'stone', color: '#7f7b78' }),
  crystals: p('Crystals', 'nature', box(1.2, 1.8, 1.2), { raw: 'crystal', color: '#b07bf0', glow: true }),

  lantern: p('Lantern', 'life', box(.3, 2.6, .3), { raw: 'ember', color: '#ffcf7a', glow: true }), fire: p('Campfire', 'life', box(.9, .3, .9), { raw: 'ember', color: '#ff8a2b', glow: true }),
  bench: p('Bench', 'life', box(1.8, .5, .5), { finish: 'wood', color: '#a5713f' }), crate: p('Crate', 'life', box(1, 1, 1), { finish: 'wood', color: '#b88a55' }),
  barrel: p('Barrel', 'life', box(.8, 1.1, .8), { finish: 'wood', color: '#8d5f3a' }), well: p('Well', 'life', box(1.9, 1, 1.9), { finish: 'stone', color: '#a39e95' }),
  tent: p('Tent', 'life', [[0, .5, -.9, 1.1, .5, .3]], { color: '#e0b04c' }), boat: p('Boat', 'life', box(1.3, .6, 3.6), { finish: 'wood', color: '#9a5f38' }),
  portal: p('Portal', 'life', [[-1.7, 2, 0, .4, 2, .4], [1.7, 2, 0, .4, 2, .4]], { raw: 'ectoplasm', color: '#6fe0b4', glow: true }),
  obelisk: p('Obelisk', 'life', box(1.4, 6, 1.4), { finish: 'stone', color: '#4a4458' }), engine: p('Old machine', 'life', box(2, 2, 1.6), { raw: 'circuit', finish: 'metal', color: '#c08a4a', glow: true }),
  pool: p('Pool', 'life', [], { raw: 'water', color: '#3f9ec2' }),

  cube: p('Cube', 'shape', box(2, 2, 2)), ball: p('Sphere', 'shape', [[0, 1, 0, .72, 1, .72]]), cylinder: p('Cylinder', 'shape', box(1.7, 2, 1.7)), cone: p('Cone', 'shape', [[0, .5, 0, .7, .5, .7], [0, 1.4, 0, .3, .4, .3]]),
  pyramid: p('Pyramid', 'shape', [[0, .4, 0, .9, .4, .9], [0, 1.2, 0, .45, .4, .45]]), wedge: p('Wedge', 'shape', [0, 1, 2, 3, 4, 5, 6, 7].map(i => [0, .125 * (i + 1), .875 - i * .25, 1, .125 * (i + 1), .125])),
  capsule: p('Capsule', 'shape', box(1.1, 2.6, 1.1)), ring: p('Ring', 'shape', []), dome: p('Dome', 'shape', [[0, .6, 0, 1.4, .6, 1.4]]), beam: p('Beam', 'shape', box(4, .4, .4)), hex: p('Hexagon', 'shape', box(1.8, 1, 1.8)),
};
export const FINISHES = { matte: 'Plaster', stone: 'Stone', brick: 'Brick', wood: 'Wood', tile: 'Tiles', metal: 'Metal', glass: 'Glass', glow: 'Glow' };
const FINISH_RAW = { matte: 'clay', stone: 'stone', brick: 'clay', wood: 'wood', tile: 'clay', metal: 'metal', glass: 'sand', glow: 'ember' };
export const MAX_OBJECTS = 6000, MAX_PARTS = 60;
export const rawOf = o => PIECES[o.k]?.raw || FINISH_RAW[o.f] || 'stone';
export const glows = o => Boolean(PIECES[o.k]?.glow || o.f === 'glow');

// An uploaded .glb is centred on its base and scaled by `fit`; it collides as one box unless marked walk-through.
export const modelBox = m => (m?.box && m.solid ? [[0, m.box[1] / 2, 0, m.box[0] / 2, m.box[1] / 2, m.box[2] / 2]] : []);

// ---------- Collision against tilted, scaled boxes ----------
const turn = (q, v, inv) => {   // rotate v by quaternion q, or by its inverse
  const x = inv ? -q[0] : q[0], y = inv ? -q[1] : q[1], z = inv ? -q[2] : q[2], w = q[3];
  const a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]);
  return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a];
};
/** Fast lookup of the solid boxes near a point. solidOf(object) returns its boxes. */
export class Solids {
  constructor(solidOf = o => PIECES[o.k]?.solid || []) { this.solidOf = solidOf; this.cells = new Map(); this.where = new Map(); }
  add(o) {
    this.remove(o.id); const boxes = this.solidOf(o); if (!boxes.length) return;
    let r = 0; for (const b of boxes) r = Math.max(r, Math.hypot((Math.abs(b[0]) + b[3]) * o.s[0], (Math.abs(b[1]) + b[4]) * o.s[1], (Math.abs(b[2]) + b[5]) * o.s[2]));
    const keys = [], it = { o, boxes };
    for (let a = Math.floor((o.p[0] - r) / 8); a <= Math.floor((o.p[0] + r) / 8); a++) for (let c = Math.floor((o.p[2] - r) / 8); c <= Math.floor((o.p[2] + r) / 8); c++) { const k = a * 1000 + c; keys.push(k); if (!this.cells.has(k)) this.cells.set(k, new Set()); this.cells.get(k).add(it); }
    this.where.set(o.id, { keys, it });
  }
  remove(id) { const w = this.where.get(id); if (!w) return; for (const k of w.keys) this.cells.get(k).delete(w.it); this.where.delete(id); }
  near(x, z) { return this.cells.get(Math.floor(x / 8) * 1000 + Math.floor(z / 8)) || []; }
  hit(x, y, z) {
    for (const { o, boxes } of this.near(x, z)) { const v = turn(o.q, [x - o.p[0], y - o.p[1], z - o.p[2]], true); for (const b of boxes) if (Math.abs(v[0] / o.s[0] - b[0]) < b[3] && Math.abs(v[1] / o.s[1] - b[1]) < b[4] && Math.abs(v[2] / o.s[2] - b[2]) < b[5]) return true; }
    return false;
  }
  top(x, z, fromY) {   // highest solid surface below fromY, straight down
    let best = -Infinity;
    for (const { o, boxes } of this.near(x, z)) {
      const a = turn(o.q, [x - o.p[0], fromY - o.p[1], z - o.p[2]], true), d = turn(o.q, [0, -1, 0], true);
      for (const b of boxes) { let t0 = 0, t1 = 200; for (let i = 0; i < 3 && t0 <= t1; i++) { const p = a[i] / o.s[i] - b[i], v = d[i] / o.s[i]; if (Math.abs(v) < 1e-9) { if (Math.abs(p) > b[i + 3]) t0 = 999; } else { const m = (-b[i + 3] - p) / v, n = (b[i + 3] - p) / v; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); } } if (t0 <= t1 && t0 > 0) best = Math.max(best, fromY - t0); }
    }
    return best;
  }
}
