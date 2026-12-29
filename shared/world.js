// The land: a smooth density field, not blocks. The server and every client run this same code,
// so one short brush message shapes the ground identically everywhere.
// w.d holds signed distance to the surface in millimetres (positive = inside the ground); w.m holds the material.
export const W = 128, H = 64, D = 128, CHUNK = 16, FLOOR = 16, SEA_MAX = 40;
const FAR = 4000;

export const LANDS = [
  { name: 'Keep as it is' },
  { name: 'Bare clay', color: 0x9a96a8, raw: 'clay' },
  { name: 'Grass', color: 0x6f8f4a, raw: 'fibre', steep: 4 },
  { name: 'Meadow', color: 0x9aa653, raw: 'fibre', steep: 3 },
  { name: 'Rock', color: 0x83817f, raw: 'stone' },
  { name: 'Soil', color: 0x7a5236, raw: 'soil' },
  { name: 'Sand', color: 0xe2c78d, raw: 'sand' },
  { name: 'Snow', color: 0xeff4fa, raw: 'water', steep: 4 },
  { name: 'Red earth', color: 0xb8633c, raw: 'clay' },
  { name: 'Basalt', color: 0x3a3742, raw: 'stone' },
  { name: 'Moss', color: 0x4b6e4c, raw: 'fibre', steep: 4 },
  { name: 'Crystal', color: 0xa877e6, raw: 'crystal', glow: 0.5 },
  { name: 'Lava', color: 0xff5a1c, raw: 'ember', glow: 1.6 },
  { name: 'Gold ore', color: 0xd9a43a, raw: 'gold' },
  { name: 'Bone dust', color: 0xe6dcc5, raw: 'bone' },
  { name: 'Spirit moss', color: 0x74e8bd, raw: 'ectoplasm', glow: 0.6 },
  { name: 'Machine plate', color: 0x35998c, raw: 'circuit', glow: 0.25 },
];
export const RAWS = ['stone', 'soil', 'fibre', 'sand', 'water', 'wood', 'clay', 'metal', 'crystal', 'ember', 'circuit', 'bone', 'ectoplasm', 'gold'];
export const BRUSHES = {
  raise: 'Raise', lower: 'Lower', mountain: 'Mountain', smooth: 'Smooth', flatten: 'Flatten', blob: 'Add mass', tunnel: 'Tunnel', paint: 'Paint',
};
export const OPPOSITE = { raise: 'lower', lower: 'raise', mountain: 'lower', blob: 'tunnel', tunnel: 'blob', smooth: 'smooth', flatten: 'flatten', paint: 'paint' };

export const index = (x, y, z) => x + W * (z + D * y);
const clamp = v => (v > FAR ? FAR : v < -FAR ? -FAR : Math.round(v));

// Players start from a bare, flat plain. Everything else is theirs to make.
export function emptyWorld() {
  const w = { d: new Int16Array(W * H * D), m: new Uint8Array(W * H * D).fill(1) };
  for (let y = 0; y < H; y++) w.d.fill(clamp((FLOOR - y) * 1000), y * W * D, (y + 1) * W * D);
  return w;
}
export const at = (w, x, y, z) => (x < 0 || z < 0 || y < 0 || x >= W || z >= D || y >= H ? -1000 : w.d[x + W * (z + D * y)]);
export function density(w, x, y, z) {   // smooth in-between value at any point
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = x - a, v = y - b, t = z - c;
  const row = (j, k) => at(w, a, j, k) * (1 - u) + at(w, a + 1, j, k) * u;
  return (row(b, c) * (1 - t) + row(b, c + 1) * t) * (1 - v) + (row(b + 1, c) * (1 - t) + row(b + 1, c + 1) * t) * v;
}
// Height of the ground at or below fromY + 0.8 (or the way out, if that point is inside the ground).
export function groundAt(w, x, z, fromY = H - 2) {
  let y = Math.min(H - 1, fromY + 0.8), d = density(w, x, y, z);
  if (d > 0) { while (y < H - 1) { const n = density(w, x, y + 1, z); if (n <= 0) return y + d / (d - n); y++; d = n; } return H - 1; }
  while (y > 0) { const n = density(w, x, Math.max(0, y - 1), z); if (n > 0) return Math.max(0, y - 1) + n / (n - d) * Math.min(1, y); y--; d = n; }
  return 0;
}
export function landAt(w, x, y, z) {   // material nearest a point on the surface
  const a = Math.round(x), c = Math.round(z);
  for (const b of [Math.floor(y), Math.round(y), Math.floor(y) - 1]) if (at(w, a, b, c) > -1000 && b >= 0 && b < H && a >= 0 && a < W && c >= 0 && c < D) return w.m[index(a, b, c)];
  return 0;
}
function columnTop(w, x, z, fromY) {
  let y = Math.min(H - 2, Math.max(1, Math.round(fromY)));
  if (at(w, x, y, z) > 0) { while (y < H - 2 && at(w, x, y + 1, z) > 0) y++; } else { while (y > 0 && at(w, x, y, z) <= 0) y--; }
  const a = at(w, x, y, z), b = at(w, x, y + 1, z);
  return a > 0 ? y + a / (a - b) : 0;
}

const hash = (x, z) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, z) {
  const a = Math.floor(x), c = Math.floor(z); let u = x - a, v = z - c; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return (hash(a, c) * (1 - u) + hash(a + 1, c) * u) * (1 - v) + (hash(a, c + 1) * (1 - u) + hash(a + 1, c + 1) * u) * v;
}
const ridge = (x, z) => { let s = 0, k = 0.6, f = 0.11; for (let i = 0; i < 3; i++) { const n = 1 - Math.abs(2 * noise(x * f + i * 17, z * f) - 1); s += k * n * n; k *= 0.5; f *= 2.1; } return s; };

/** Applies one brush dab. Returns the changed cells so a stroke can be undone. */
export function sculpt(w, { mode, x, y, z, r, s, mat, h }) {
  const undo = { i: [], d: [], m: [] };
  const set = (i, d, m) => { if (w.d[i] === d && w.m[i] === m) return; undo.i.push(i); undo.d.push(w.d[i]); undo.m.push(w.m[i]); w.d[i] = d; w.m[i] = m; };
  const x0 = Math.max(0, Math.floor(x - r) - 4), x1 = Math.min(W - 1, Math.ceil(x + r) + 4), z0 = Math.max(0, Math.floor(z - r) - 4), z1 = Math.min(D - 1, Math.ceil(z + r) + 4);

  if (mode === 'blob' || mode === 'tunnel' || mode === 'paint') {
    const own = mat || landAt(w, x, y, z) || 1;
    for (let b = Math.max(1, Math.floor(y - r) - 4); b <= Math.min(H - 2, Math.ceil(y + r) + 4); b++) for (let c = z0; c <= z1; c++) for (let a = x0; a <= x1; a++) {
      const q = Math.sqrt((a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2), i = index(a, b, c);
      if (mode === 'paint') { if (q <= r && mat) set(i, w.d[i], mat); }
      else if (mode === 'blob') set(i, Math.max(w.d[i], clamp((r - q) * 1000)), q <= r + 1 && w.d[i] <= 0 ? own : w.m[i]);
      else set(i, Math.min(w.d[i], clamp((q - r) * 1000)), mat && q <= r + 1.5 ? mat : w.m[i]);
    }
    return undo;
  }
  // The other brushes move the surface up or down, column by column, and leave caves below alone.
  const n = x1 - x0 + 1, top = new Float64Array(n * (z1 - z0 + 1)), T = (a, c) => top[Math.min(x1, Math.max(x0, a)) - x0 + n * (Math.min(z1, Math.max(z0, c)) - z0)];
  for (let c = z0; c <= z1; c++) for (let a = x0; a <= x1; a++) top[a - x0 + n * (c - z0)] = columnTop(w, a, c, y + 2);
  for (let c = z0; c <= z1; c++) for (let a = x0; a <= x1; a++) {
    const q = Math.sqrt((a - x) ** 2 + (c - z) ** 2); if (q >= r) continue;
    let k = 1 - q / r; k = k * k * (3 - 2 * k);
    const was = T(a, c); let now = was;
    if (mode === 'raise') now += k * s * 1.3; else if (mode === 'lower') now -= k * s * 1.3;
    else if (mode === 'mountain') now += k * s * (0.3 + 2.2 * ridge(a, c));
    else if (mode === 'flatten') now += (h - was) * Math.min(1, k * (0.25 + s));
    else if (mode === 'smooth') { let sum = 0; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) sum += T(a + i, c + j); now += (sum / 25 - was) * k * (0.2 + 0.8 * s); }
    now = Math.min(H - 5, Math.max(1.5, now));
    const m = mat || w.m[index(a, Math.max(0, Math.floor(was)), c)] || 1, up = now > was;
    for (let b = Math.max(1, Math.floor(Math.min(was, now)) - 4); b <= Math.min(H - 2, Math.ceil(Math.max(was, now)) + 4); b++) {
      const i = index(a, b, c), v = clamp((now - b) * 1000);
      set(i, up ? Math.max(w.d[i], v) : Math.min(w.d[i], v), b >= Math.min(was, now) - 2 && (up || mat) ? m : w.m[i]);
    }
  }
  return undo;
}
export function patch(w, u) { for (let k = 0; k < u.i.length; k++) { w.d[u.i[k]] = u.d[k]; w.m[u.i[k]] = u.m[k]; } }
