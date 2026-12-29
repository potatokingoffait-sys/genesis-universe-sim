// Builds the starting world: a walkable miniature Earth with real coastlines and a real solar system.
// Heights and climates are simplified by hand. No countries or borders are drawn.
import { W, H, D, index, groundAt } from '../shared/world.js';
import { PIECES } from '../shared/pieces.js';
import { characters } from '../shared/catalog.js';
import { COAST } from './coast.js';
import { rng } from './auth.js';

export const SEA = 14;
const R = W / (2 * Math.PI), TOP = Math.log(Math.tan(Math.PI / 4 + 78.5 * Math.PI / 360));
export const spot = (lon, lat) => [((lon + 530) % 360) / 360 * W, (TOP - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360))) * R];
const latOf = z => (2 * Math.atan(Math.exp(TOP - z / R)) - Math.PI / 2) * 180 / Math.PI, lonOf = x => { const l = x / W * 360 - 170; return l > 180 ? l - 360 : l; };

// [height in metres, half width, lon, lat, lon, lat, ...]
const RANGES = [
  [27, 4, 72, 36.5, 77, 33, 82, 30, 87, 28, 93, 28, 97, 28.5], [10, 9, 80, 33, 88, 33, 97, 33], [15, 4, 68, 38, 75, 42, 86, 43], [12, 4, 60, 33, 68, 35], [11, 4, 44, 38, 50, 32, 56, 28],
  [13, 3, 41, 43, 48, 41], [11, 2, 6.5, 45.2, 9, 46.5, 14, 47], [8, 3, -1, 43, 2, 42.5], [9, 3, 7, 60, 13, 65, 18, 69], [7, 3, 59, 52, 59, 60, 64, 67], [10, 3, -7, 32, 0, 34, 7, 35.5],
  [12, 5, 38, 13, 39, 8], [15, 2.5, 37, -3, 37, 0], [8, 3, 28, -30, 30, -26], [15, 3.6, -128, 54, -118, 50, -112, 44, -106, 39, -105, 33], [16, 3, -150, 63, -140, 60], [9, 3, -122, 47, -119, 37], [6, 3, -84, 35, -78, 40, -72, 44], [9, 4, -105, 25, -99, 19],
  [21, 4, -74, 6, -78, 0, -77, -8, -71, -15, -68, -20, -70, -30, -71, -40, -73, -50], [6, 4, -46, -21, -42, -18], [7, 3, 149, -36, 151, -29, 146, -19], [11, 3, 138, 36, 141, 40], [12, 2, 169, -44, 173, -41], [11, 3, 137, -4, 146, -7],
  [9, 5, 105, 25, 102, 30], [8, 5, 115, 56, 130, 60, 142, 65], [8, 3, 73.5, 18, 76, 11], [9, 3, 23, 41, 21, 40], [9, 3, 100, 2, 103, -4], [9, 4, 46, -19, 47, -16], [9, 4, 90, 50, 100, 51], [16, 10, -45, 70, -40, 75], [10, 9, -60, -70, 60, -68, 120, -68],
];
const RIVERS = [
  [31, 31, 31, 27, 33, 24, 31, 19, 33, 15, 32, 5], [-50, 0, -55, -2, -62, -3.5, -70, -4], [78, 30, 82, 26, 88, 24.5, 90, 22.5], [67.5, 24, 69, 28, 73, 32], [122, 31.5, 116, 30, 110, 30.5, 104, 29], [119, 37.5, 111, 35, 108, 39, 104, 36],
  [-89.5, 29, -91, 34, -90, 39, -94, 46], [29, 45, 21, 45, 19, 48, 11, 48.5], [12.5, -6, 17, -2, 22, 1.5, 25, -4], [48, 46, 45, 49, 49, 54, 38, 57], [6, 4.5, 6, 9, 0, 16, -5, 14], [48, 30, 45, 33, 40, 36], [106, 10, 105, 15, 102, 20], [-58, -34, -59, -28, -56, -20], [82, 71, 84, 63, 90, 55], [126, 72, 125, 65, 115, 56],
];
// ellipses: lon, lat, half width, half height, in degrees
const DRY = [[2, 23, 19, 7], [23, 24, 13, 7], [47, 22, 9, 8], [57, 33, 5, 4], [72, 27, 3.5, 3], [84, 39, 8, 3], [104, 42, 9, 3], [17, -24, 5, 6], [-70, -24, 2.5, 7], [-112, 32, 6, 5], [60, 42, 7, 4], [-68, -45, 3, 5]];
const RED = [[132, -25, 15, 7]], WETWOOD = [[-62, -5, 13, 9], [21, 0, 10, 5], [110, 1, 9, 5], [102, 15, 6, 6], [140, -5, 8, 3], [-86, 14, 6, 4], [92, 25, 4, 3], [75, 12, 2.5, 5]];
const within = (list, lon, lat) => list.some(([a, b, c, d]) => ((lon - a) / c) ** 2 + ((lat - b) / d) ** 2 < 1);

const hash = (x, z) => { let h = Math.imul(x, 374761393) + Math.imul(z, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, z) => { const a = Math.floor(x), c = Math.floor(z); let u = x - a, v = z - c; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(a, c) * (1 - u) + hash(a + 1, c) * u) * (1 - v) + (hash(a, c + 1) * (1 - u) + hash(a + 1, c + 1) * u) * v; };
const ridge = (x, z) => { let s = 0, k = .55, f = .13; for (let i = 0; i < 3; i++) { const n = 1 - Math.abs(2 * noise(x * f + i * 19, z * f + 5) - 1); s += k * n * n; k *= .52; f *= 2.05; } return s; };
const segDist = (x, z, l) => { let best = 1e9; for (let i = 0; i + 1 < l.length; i++) { const [a, b] = l[i], [c, d] = l[i + 1], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); best = Math.min(best, Math.hypot(x - a - u * t, z - b - v * t)); } return best; };
const line = l => Array.from({ length: l.length / 2 }, (_, i) => spot(l[i * 2], l[i * 2 + 1]));

export function shapeEarth(w) {
  const N = W * D, bits = Buffer.from(COAST, 'base64'), wet = i => !(bits[i >> 3] >> (i & 7) & 1), dist = new Float32Array(N), h = new Float32Array(N);
  const isles = [[-157, 20.5, 2.2], [-109.3, -27, 2.6], [-90.5, -.5, 2], [57.5, -20.3, 1.6], [73.5, 4, 1], [-149.5, -17.6, 1.6], [178, -18, 1.8], [-32, 33, 6.5]].map(([a, b, r]) => [...spot(a, b), r]);
  const land = new Uint8Array(N); for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) land[x + W * z] = !wet(x + W * z) || isles.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) ? 1 : 0;
  // distance to the coast: positive on land, negative at sea
  const far = side => { const q = new Float32Array(N).fill(1e6); for (let i = 0; i < N; i++) if (land[i] !== side) q[i] = 0; const go = (i, x, z, list) => { for (const [a, b, c] of list) if (x + a >= 0 && x + a < W && z + b >= 0 && z + b < D) q[i] = Math.min(q[i], q[i + a + W * b] + c); }; for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) go(x + W * z, x, z, [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.41], [1, -1, 1.41]]); for (let z = D - 1; z >= 0; z--) for (let x = W - 1; x >= 0; x--) go(x + W * z, x, z, [[1, 0, 1], [0, 1, 1], [1, 1, 1.41], [-1, 1, 1.41]]); return q; };
  const inl = far(1), off = far(0); for (let i = 0; i < N; i++) dist[i] = land[i] ? inl[i] - .5 : .5 - off[i];
  const ranges = RANGES.map(([a, b, ...l]) => [a, b, line(l)]), rivers = RIVERS.map(line);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const d = dist[x + W * z]; let y;
    if (d > 0) { y = SEA + .35 + 1.9 * (1 - Math.exp(-d / 5)) + noise(x * .12, z * .12) * 1.1 * Math.min(1, d / 4); const near = Math.min(1, d / 2.5); let m = 0; for (const [a, b, l] of ranges) { const q = segDist(x, z, l); if (q < b * 3) m = Math.max(m, a * Math.exp(-((q / b) ** 2)) * (.42 + .85 * ridge(x, z))); } y += m * near; }
    else y = SEA - .5 - 8.5 * (1 - Math.exp(d / 8)) - noise(x * .1, z * .1) * 1.2;
    h[x + W * z] = y;
  }
  for (let pass = 0; pass < 2; pass++) { const c = h.slice(); for (let z = 1; z < D - 1; z++) for (let x = 1; x < W - 1; x++) { const i = x + W * z; if (c[i] > SEA + 5) continue; h[i] = c[i] * .4 + (c[i - 1] + c[i + 1] + c[i - W] + c[i + W]) * .15; } }
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { const i = x + W * z; if (h[i] < SEA) continue; let q = 9; for (const l of rivers) q = Math.min(q, segDist(x, z, l)); if (q < 3.2) h[i] = Math.min(h[i], SEA - 1.1 + (q / 1.35) ** 2 * 1.1); }

  const mat = new Uint8Array(N);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const i = x + W * z, y = h[i], n = (noise(x * .2 + 40, z * .2) - .5), lat = latOf(z) + n * 7, lon = lonOf(x), a = Math.abs(lat), green = lon > -57 && lon < -20 && lat > 61 && !(lon > -26 && lat < 67); let m;
    if (y < SEA - .1) m = a > 66 ? 4 : 6;
    else if (lat > 71 || lat < -57 || green) m = 7;
    else if (y > 31 + n * 8 - Math.max(0, a - 30) * .28) m = 7; else if (y > 21.5 + n * 5) m = 4;
    else if (within(RED, lon + n * 5, lat)) m = 8; else if (within(DRY, lon + n * 4, lat)) m = 6;
    else if (y < SEA + .75 && a < 56) m = 6;
    else if (lat > 63) m = n > .12 ? 7 : 10; else if (lat > 53) m = 10; else if (within(WETWOOD, lon, lat)) m = 2; else if (a < 20) m = 3; else if (a < 37 && n > .05) m = 3; else m = 2;
    mat[i] = m;
  }
  for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { const k = index(x, y, z), v = Math.round((h[x + W * z] - y) * 1000); w.d[k] = v > 4000 ? 4000 : v < -4000 ? -4000 : v; w.m[k] = mat[x + W * z]; }
  for (let i = 0; i < N; i++) w.d[i] = Math.max(1000, w.d[i]);
  return mat;
}

// ---------- Places ----------
// name, lon, lat, period, what happened there, builder
const q = a => [0, Math.sin(a / 2), 0, Math.cos(a / 2)], part = (k, x, y, z, s = 1, c, f, yaw = 0) => ({ k, p: [x, y, z], q: q(yaw), s: Array.isArray(s) ? s : [s, s, s], c: c || PIECES[k].color || '#d9c7a8', f: f || PIECES[k].finish || 'matte' });
const circle = (n, r, f) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return f(Math.cos(a) * r, Math.sin(a) * r, -a, i); }).flat();
const pyramid = (x, z, s) => part('pyramid', x, -.1, z, s, '#d9b878', 'brick'), hut = (x, z, yaw = 0, c = '#c99a63', s = .5) => part('cottage', x, 0, z, s, c, 'matte', yaw);
const PLACES = [
  ['Giza', 30.5, 29, 'About 2560 BCE', 'The Great Pyramid was the tallest building on Earth for more than 3,800 years.', () => [pyramid(0, 0, 2.2), pyramid(-4.2, 2.6, 1.9), pyramid(-7, 5, 1.1), part('beam', 3.6, 0, 2.6, [.55, 1.6, 1.6], '#d9b878', 'stone'), part('palm', 5, 0, -2, .5), part('palm', 5.6, 0, -1, .6)]],
  ['Taj Mahal', 78, 27.2, '1632 to 1653', 'Shah Jahan built this tomb for Mumtaz Mahal. It changes colour with the light.', () => [part('floor', 0, 0, 0, [2, 2, 2], '#f7f3ea', 'stone'), part('cube', 0, .5, 0, [1.4, 1.1, 1.4], '#fffaf0', 'matte'), part('dome', 0, 2.7, 0, [.62, 1.05, .62], '#fffaf0', 'matte'), part('arch', 0, .5, 1.45, [.5, .55, .5], '#ffffff', 'matte'), ...[-1, 1].flatMap(a => [-1, 1].flatMap(b => [part('pillar', a * 3.4, .5, b * 3.4, [.7, 1, .7], '#fffaf0', 'matte'), part('dome', a * 3.4, 4.4, b * 3.4, .22, '#fffaf0', 'matte'), part('dome', a * 1, 2.7, b * 1, .24, '#fffaf0', 'matte')])), part('pool', 0, 0, 6, [.35, 1, .9])]],
  ['Harappa', 72.9, 30.6, 'About 2600 BCE', 'Indus cities had straight streets, standard bricks and covered drains.', () => [-1, 0, 1].flatMap(a => [-1, 1].map(b => part('cube', a * 2, 0, b * 1.4, [.7, .5, .5], '#b5714a', 'brick'))).concat(part('well', 0, 0, 0, .5), part('low', 0, 0, 3, [1.6, .7, 1], '#b5714a', 'brick'))],
  ['Nalanda', 85.4, 25, '5th to 12th century', 'One of the first residential universities, with scholars from across Asia.', () => [part('stairs', 0, 0, 1.4, .8, '#a8603f', 'brick'), part('cube', 0, 0, -.8, [1.2, 1, 1], '#a8603f', 'brick'), part('cube', 0, 2, -.8, [.7, .5, .6], '#a8603f', 'brick'), ...[-3, 3].map(x => part('low', x, 0, 0, [.8, 1, 1], '#a8603f', 'brick', 1.57))]],
  ['Everest', 86.9, 28, '1953', 'Tenzing Norgay and Edmund Hillary were the first known to reach the top, 8,849 metres above the sea.', () => [part('tent', 1.6, 0, 1, .5), part('obelisk', 0, 0, 0, .25, '#ffffff', 'stone')]],
  ['Great Wall', 116, 40.6, 'From the 7th century BCE', 'Many walls built over two thousand years, mostly the ones the Ming dynasty rebuilt.', () => [-3, -2, -1, 0, 1, 2, 3].flatMap(i => { const x = i * 3.1, z = Math.sin(i * .9) * 1.6; return [part('low', x, 0, z, [.82, 1.5, 1.6], '#a39a86', 'stone', -Math.cos(i * .9) * .42), ...(i % 2 ? [] : [part('tower', x, 0, z, [.34, .34, .34], '#a39a86', 'stone')])]; })],
  ['Kyoto', 135.7, 35, '794', 'Capital of Japan for more than a thousand years, known for its temples and blossom.', () => [0, 1, 2, 3].flatMap(i => [part('cube', 0, i * 1.1, 0, [.62 - i * .09, .4, .62 - i * .09], '#8c3b2e', 'wood'), part('roof', 0, i * 1.1 + .7, 0, [.62 - i * .08, .3, .62 - i * .08], '#3a3f4a', 'tile')]).concat(part('blossom', 2.2, 0, 1, .6), part('blossom', -2, 0, 1.4, .55))],
  ['Angkor', 103.9, 13.4, '12th century', 'The largest religious monument in the world, heart of the Khmer empire.', () => [part('floor', 0, 0, 0, [1.7, 2, 1.7], '#9a917f', 'stone'), ...[[0, 0, .8], [1.8, 1.8, .5], [-1.8, 1.8, .5], [1.8, -1.8, .5], [-1.8, -1.8, .5]].map(([x, z, s]) => part('spire', x, .5, z, [s * .6, s * 1.1, s * .6], '#8b8371', 'stone')), part('palm', 4, 0, 2, .6)]],
  ['Uluru', 131, -25.3, '550 million years in the making', 'A sandstone giant, sacred to the Anangu people for tens of thousands of years.', () => [part('cliff', 0, -1.2, 0, [1.6, .9, 1.4], '#b8552f')]],
  ['Sydney', 149.5, -33.2, '1973', 'The Opera House opened with a roof cut from pieces of one imaginary sphere.', () => [part('floor', 0, 0, 0, [1.4, 1, .9], '#c9b79f', 'stone'), ...[0, 1, 2].map(i => part('dome', -1.4 + i * 1.3, .2, 0, [.35, .95 - i * .15, .55], '#fbfaf5', 'tile'))]],
  ['Rapa Nui', -109.3, -27, '1250 to 1500', 'Islanders carved nearly a thousand moai and moved them across the island.', () => [-1.2, 0, 1.2].map(x => part('capsule', x, -.2, 0, [.42, .75, .4], '#6f6a62', 'stone')).concat([-1.2, 0, 1.2].map(x => part('cylinder', x, 1.7, 0, [.26, .14, .26], '#8c4a3a', 'stone')))],
  ['Machu Picchu', -72.5, -13.2, 'About 1450', 'An Inca estate high in the Andes, built from stones that fit without mortar.', () => [part('stairs', 0, 0, 1.6, .8, '#b0aa9c', 'stone'), part('cube', -1.6, 0, 0, [.5, .5, .6], '#b0aa9c', 'stone'), part('cube', 1.5, 0, -.4, [.6, .4, .5], '#b0aa9c', 'stone'), part('low', 0, 0, -1.4, [.9, 1, 1], '#b0aa9c', 'stone')]],
  ['Chichen Itza', -88.6, 20.3, 'About 900', 'At the equinox, sunlight draws a snake down the steps of this Maya pyramid.', () => [0, 1, 2, 3].map(i => part('cube', 0, i * .7, 0, [1.7 - i * .38, .35, 1.7 - i * .38], '#cfc4a8', 'stone')).concat(part('cube', 0, 2.8, 0, [.35, .35, .35], '#cfc4a8', 'stone'))],
  ['Cahokia', -90, 38.6, 'About 1050', 'A city of earth mounds that rivalled London in size at its height.', () => [part('dome', 0, -.2, 0, [1.4, .9, 1], '#7d8f4a'), part('tent', 2.8, 0, 1, .6), part('tent', -2.8, 0, 1.4, .6), hut(0, 3.2)]],
  ['New York', -75, 41.3, '1624', 'Lenape land, then a Dutch port, then a city of eight million people from everywhere.', () => [[0, 0, 3.6], [1.2, .6, 2.6], [-1.2, .5, 2.9], [.6, -1.2, 2.1], [-.8, -1.1, 4.4], [1.7, -.9, 1.7]].map(([x, z, h], i) => part('cube', x, 0, z, [.42, h, .42], ['#7fa8c4', '#c4b7a4', '#8fb6c9', '#a88d74', '#6f93ad', '#b9c6cc'][i], i % 3 === 1 ? 'brick' : 'metal'))],
  ['Cape Canaveral', -81.2, 28.8, '1969', 'Apollo 11 left from here and carried the first people to the Moon.', () => [part('cylinder', 0, .4, 0, [.38, 2.2, .38], '#f6f6f2', 'metal'), part('cone', 0, 4.8, 0, [.38, .7, .38], '#d94b3a', 'metal'), part('beam', 1, 0, 0, [.12, 11, .9], '#c0563f', 'metal'), part('floor', 0, 0, 0, [.8, 1, .8], '#8b8b8f', 'stone')]],
  ['Stonehenge', -1.8, 51.8, 'About 2500 BCE', 'The great stones line up with sunrise at midsummer.', () => circle(9, 2.3, (x, z, a) => [part('cube', x, -.1, z, [.22, .8, .16], '#8f8f8a', 'stone', a + 1.57), part('beam', x * .985, 1.5, z * .985, [.4, .5, .7], '#8f8f8a', 'stone', a + 1.57)])],
  ['Paris', 2.4, 48.3, '1889', 'The Eiffel Tower was meant to stand for twenty years. Radio saved it.', () => [part('arch', 0, 0, 0, [.75, .6, 1.4], '#7a5c43', 'metal'), part('arch', 0, 0, 0, [.75, .6, 1.4], '#7a5c43', 'metal', 1.57), part('spire', 0, 2.4, 0, [.45, 1.25, .45], '#7a5c43', 'metal')]],
  ['Rome', 12.4, 42.1, '80', 'The Colosseum held around 50,000 people.', () => circle(12, 2.6, (x, z, a) => [part('arch', x, 0, z, [.33, .42, .5], '#d3bd97', 'stone', a + 1.57), part('arch', x, 1.75, z, [.33, .36, .5], '#d3bd97', 'stone', a + 1.57)])],
  ['Athens', 22.5, 39, '432 BCE', 'The Parthenon, finished while Athens was arguing its way into democracy.', () => [part('floor', 0, 0, 0, [1.3, 1.4, .9], '#ece4d2', 'stone'), ...[-2.1, -1.05, 0, 1.05, 2.1].flatMap(x => [-1.3, 1.3].map(z => part('pillar', x, .35, z, [.55, .5, .55], '#ece4d2', 'matte'))), part('roof', 0, 2.4, 0, [1.15, .5, .72], '#ddd2ba', 'stone')]],
  ['Göbekli Tepe', 38.9, 37.4, 'About 9500 BCE', 'Carved pillars raised by hunter-gatherers, 6,000 years before Stonehenge.', () => circle(7, 1.8, (x, z, a) => [part('cube', x, -.1, z, [.12, .6, .32], '#c8b48c', 'stone', a)]).concat(part('cube', .4, 0, 0, [.12, .85, .4], '#c8b48c', 'stone'), part('cube', -.4, 0, 0, [.12, .85, .4], '#c8b48c', 'stone'))],
  ['Baghdad', 43.5, 34, 'About 820', 'Scholars gathered here from many lands. Algebra got its name from a book written here.', () => [part('tower', 0, 0, 0, [.4, .55, .4], '#d2a868', 'brick'), part('dome', 0, 4.1, 0, .4, '#2f8f9c', 'tile'), part('cube', 2, 0, 0, [.7, .6, .7], '#d2a868', 'brick'), part('dome', 2, 1.2, 0, .38, '#2f8f9c', 'tile')]],
  ['Samarkand', 66.9, 39.6, '1420', 'A Silk Road city where Ulugh Beg measured the stars.', () => [part('arch', 0, 0, 0, [.8, .8, 1], '#3b8fae', 'tile'), part('pillar', -2.2, 0, 0, [.7, .95, .7], '#3b8fae', 'tile'), part('pillar', 2.2, 0, 0, [.7, .95, .7], '#3b8fae', 'tile'), part('dome', 0, 2, -2, [.6, .8, .6], '#2fa3b8', 'tile')]],
  ['Olduvai', 35.3, -3.6, 'About 2 million years ago', 'Some of the oldest stone tools and early human remains were found here.', () => [part('fire', 0, 0, 0, .8), part('rock', 1.2, 0, .6, .6), part('rock', -1.1, 0, .8, .5)]],
  ['Timbuktu', -3, 17, '14th century', 'A city of books and learning, rich from salt and gold.', () => [part('pyramid', 0, 0, 0, [.8, 1.7, .8], '#c79a62', 'matte'), part('cube', 1.9, 0, 0, [.7, .45, .6], '#c79a62'), part('cube', -1.8, 0, .5, [.6, .4, .5], '#c79a62')]],
  ['Great Zimbabwe', 30.9, -20.2, '11th to 15th century', 'Its walls were built without mortar by the ancestors of the Shona.', () => circle(9, 2.2, (x, z, a, i) => i === 0 ? [] : [part('low', x, 0, z, [.44, 1.3, 1.6], '#8d8a80', 'stone', a + 1.57)]).concat(part('cone', .5, 0, -.4, [.6, 1.3, .6], '#8d8a80', 'stone'))],
  ['Uppsala', 16.5, 59.8, 'About 900', 'Norse sailors from these shores reached Constantinople and North America.', () => [part('cottage', 0, 0, 0, [.5, .45, .9], '#8a6846', 'wood'), part('boat', 2.8, 0, 1, .8), part('fire', 1.8, 0, -1.4, .6)]],
  ['Moscow', 37.6, 55.6, '1561', "Saint Basil's Cathedral, with a different pattern on every dome.", () => [[0, 0, 1, '#c8452f'], [1.2, .6, .7, '#2f7f5c'], [-1.2, .6, .7, '#e0a83a'], [.7, -1.1, .65, '#3f63b8'], [-.7, -1.1, .65, '#b84f8f']].flatMap(([x, z, s, c]) => [part('cylinder', x, 0, z, [.42 * s, 1.2 * s, .42 * s], '#b8553f', 'brick'), part('ball', x, 2.2 * s, z, .55 * s, c, 'tile'), part('cone', x, 3 * s, z, [.16 * s, .45 * s, .16 * s], '#e8bc55', 'metal')])],
  ['Baikonur', 63.3, 46.5, '1961', 'Yuri Gagarin left Earth from here and came back 108 minutes later.', () => [part('cylinder', 0, .3, 0, [.3, 1.7, .3], '#d8dcd4', 'metal'), part('cone', 0, 3.7, 0, [.3, .8, .3], '#6f8f6a', 'metal'), ...circle(4, .45, (x, z) => [part('cone', x, .2, z, [.2, 1, .2], '#8a9f86', 'metal')])]],
  ['CERN', 6.2, 46.9, '2012', 'A 27 kilometre ring under the ground, where the Higgs boson was found.', () => [part('ring', 0, -1.4, 0, 1.3, '#4f8fc4', 'metal')]],
  ['Sriharikota', 80, 14, '2023', 'Chandrayaan-3 set out from here for the Moon’s south polar region.', () => [part('cylinder', 0, .3, 0, [.3, 1.8, .3], '#f4f2ea', 'metal'), part('cone', 0, 3.9, 0, [.3, .7, .3], '#f08a3c', 'metal'), ...[-.5, .5].map(x => part('capsule', x, .2, 0, [.22, .9, .22], '#f4f2ea', 'metal')), part('floor', 0, 0, 0, [.6, 1, .6], '#8b8b8f', 'stone')]],
  ['Amazonia', -61, -4.6, 'Thousands of years', 'People shaped this forest with rich dark soils long before outsiders arrived.', () => [hut(0, 0, .4, '#a9824e', .45), hut(2.6, .8, 2, '#a9824e', .4), part('boat', 0, 0, 3, .6)]],
  ['Antarctica', -61, -64.4, '1820', 'First seen by people in 1820. No one owns it, and it is kept for science.', () => [part('dome', 0, 0, 0, .8, '#d9523f', 'metal'), part('lantern', 2, 0, 0, .8)]],
  ['Manomaya', -32, 33, 'Outside time', 'An island on no map, made of mind. The old legends enter the world through this gate.', () => [part('portal', 0, 0, 0, 1.2, '#8fe0ff'), ...circle(7, 3.4, (x, z, a, i) => [part(i % 2 ? 'crystals' : 'lantern', x, 0, z, i % 2 ? .9 : .8, ['#b07bf0', '#ffcf7a', '#6fd0f0'][i % 3])]), part('blossom', -2.4, 0, -4, .8), part('mushroom', 2.6, 0, -4, .7)]],
];
const FLAG = { Manomaya: 1 };

// ---------- Living things ----------
// name, character name in the catalog, body, food, movement, temper, colour, speed, life in minutes, number, size, lon, lat
const LIFE = [
  ['Bengal Tiger', 'Tiger', 'cat', 'hunt', 'walk', 'wander', '#e08a35', 3, 40, 3, 1, 80, 23], ['Asian Elephant', 'Elephant', 'tusker', 'light', 'walk', 'herd', '#8f8a86', 2, 60, 5, 1.1, 77, 14], ['African Elephant', 'Elephant', 'tusker', 'light', 'walk', 'herd', '#9c8f7f', 2, 60, 6, 1.3, 34, -8],
  ['Lion', 'Lion', 'lion', 'hunt', 'walk', 'herd', '#d9a955', 3, 40, 3, 1, 30, -12], ['Wildebeest', 'Wildebeest', 'beast', 'light', 'walk', 'herd', '#6f6258', 3, 35, 8, .8, 36, -6], ['Bison', 'Bison', 'beast', 'light', 'walk', 'herd', '#6b4a33', 2, 45, 7, 1.1, -100, 43], ['Grey Wolf', 'Tiger', 'wolf', 'hunt', 'walk', 'herd', '#8b8f96', 4, 35, 3, .8, -108, 55],
  ['Polar Bear', 'Polar Bear', 'bear', 'hunt', 'walk', 'wander', '#f4f1e6', 2, 45, 2, 1.2, -95, 68], ['Reindeer', 'Wildebeest', 'deer', 'light', 'walk', 'herd', '#a08a72', 3, 35, 6, .8, 95, 66], ['Kangaroo', 'Red Kangaroo', 'kangaroo', 'light', 'walk', 'herd', '#b5794a', 4, 30, 6, .7, 142, -29], ['Emperor Penguin', 'Raven', 'penguin', 'light', 'walk', 'herd', '#3a4150', 1, 35, 6, .7, -62, -64.2],
  ['Andean Condor', 'Peregrine Falcon', 'eagle', 'light', 'fly', 'wander', '#3f3a3a', 4, 45, 3, 1.1, -71, -20], ['Falcon', 'Peregrine Falcon', 'bird', 'light', 'fly', 'wander', '#7a6a58', 5, 30, 4, .7, 40, 30], ['Humpback Whale', 'Orca', 'fish', 'light', 'swim', 'wander', '#3f5266', 2, 80, 4, 2.4, -140, 10], ['Orca', 'Orca', 'fish', 'hunt', 'swim', 'herd', '#23262e', 4, 50, 3, 1.4, -30, 50], ['Dolphin', 'Orca', 'fish', 'light', 'swim', 'herd', '#7d93a8', 5, 35, 6, .8, 68, -5],
  ['Cheetah', 'Cheetah', 'cheetah', 'hunt', 'walk', 'wander', '#e2b566', 5, 30, 3, .85, 21, -21], ['Giraffe', 'Giraffe', 'giraffe', 'light', 'walk', 'herd', '#dba652', 2, 50, 5, 1.2, 38, 1], ['White Rhinoceros', 'White Rhinoceros', 'rhino', 'light', 'walk', 'herd', '#9a948c', 2, 60, 4, 1.1, 27, -25], ['Western Gorilla', 'Chimpanzee', 'ape', 'light', 'walk', 'herd', '#33303a', 2, 55, 5, 1.1, 15, 1],
  ['Chimpanzee', 'Chimpanzee', 'ape', 'light', 'walk', 'herd', '#4a3a33', 3, 50, 5, .7, 26, 2], ['Bornean Orangutan', 'Chimpanzee', 'ape', 'light', 'walk', 'wander', '#b8562a', 1, 60, 4, .9, 114, .5], ['Giant Panda', 'Polar Bear', 'panda', 'light', 'walk', 'wander', '#f4f1ea', 1, 45, 4, .85, 104, 31], ['Brown Bear', 'Polar Bear', 'bear', 'hunt', 'walk', 'wander', '#7a5236', 2, 45, 3, 1.1, -135, 60],
  ['Red Fox', 'Tiger', 'wolf', 'hunt', 'walk', 'wander', '#d9652b', 4, 25, 4, .5, 10, 52], ['European Rabbit', 'Wildebeest', 'rabbit', 'light', 'walk', 'herd', '#a58a6d', 4, 20, 9, .45, 4, 47.6], ['Wild Horse', 'Horse', 'horse', 'light', 'walk', 'herd', '#9c6a40', 5, 45, 7, 1, 103, 47], ['Dromedary Camel', 'Horse', 'camel', 'light', 'walk', 'herd', '#c99a5e', 2, 50, 5, 1.05, 10, 26],
  ['Saltwater Crocodile', 'Saltwater Crocodile', 'croc', 'hunt', 'walk', 'haunt', '#5f6b45', 2, 70, 3, 1, 134, -14], ['Giant Tortoise', 'Giant Tortoise', 'tortoise', 'light', 'walk', 'haunt', '#6b6a4a', 1, 120, 5, .8, -90.5, -.5], ['King Cobra', 'King Cobra', 'serpent', 'hunt', 'walk', 'wander', '#6f5f33', 2, 30, 3, .7, 101, 17], ['Poison Dart Frog', 'Poison Dart Frog', 'frog', 'light', 'walk', 'herd', '#f0b51e', 2, 15, 7, .32, -75, 4],
  ['Blue Whale', 'Blue Whale', 'fish', 'light', 'swim', 'wander', '#55708c', 2, 90, 3, 3.6, -125, -32], ['Great White Shark', 'Great White Shark', 'shark', 'hunt', 'swim', 'wander', '#7c8790', 4, 60, 3, 1.4, 22, -40], ['Common Octopus', 'Octopus', 'octopus', 'light', 'swim', 'haunt', '#c2543f', 2, 20, 5, .6, 138, 24], ['Green Sea Turtle', 'Giant Tortoise', 'tortoise', 'light', 'swim', 'wander', '#5d7a4c', 2, 90, 5, .8, -58, 18],
  ['Bald Eagle', 'Peregrine Falcon', 'eagle', 'hunt', 'fly', 'wander', '#5a4030', 5, 40, 3, .8, -123, 53], ['Indian Peafowl', 'Raven', 'peacock', 'light', 'walk', 'herd', '#1f6fb5', 2, 25, 5, .7, 75.5, 24], ['Raven', 'Raven', 'bird', 'light', 'fly', 'herd', '#22222c', 4, 30, 5, .6, 24, 52], ['Honeybee', 'Honeybee', 'bee', 'light', 'fly', 'haunt', '#eeb02c', 4, 12, 10, .3, 14, 49.5], ['Monarch Butterfly', 'Monarch Butterfly', 'butterfly', 'light', 'fly', 'wander', '#f08020', 3, 12, 10, .4, -100, 23],
  ['Nile Farmers', 'Farmer', 'humanoid', 'light', 'walk', 'haunt', '#d9b26a', 2, 40, 4, 1, 32.5, 26], ['Ganga Farmers', 'Farmer', 'humanoid', 'light', 'walk', 'haunt', '#e07a3f', 2, 40, 5, 1, 82, 25.2], ['Silk Road Traders', 'Marco Polo', 'humanoid', 'light', 'walk', 'wander', '#4f8f9c', 3, 40, 4, 1, 68, 40.5], ['Norse Sailors', 'Fisher', 'humanoid', 'light', 'walk', 'haunt', '#6f86a8', 2, 40, 4, 1, 15, 59], ['Mali Scholars', 'Teacher', 'humanoid', 'light', 'walk', 'haunt', '#7f5fb0', 2, 40, 4, 1, -4, 14.5], ['Andean Weavers', 'Carpenter', 'humanoid', 'light', 'walk', 'haunt', '#c8456a', 2, 40, 4, 1, -66, -17], ['Plains Riders', 'Farmer', 'humanoid', 'light', 'walk', 'wander', '#b5653f', 3, 40, 4, 1, -98, 46], ['Edo Artisans', 'Carpenter', 'humanoid', 'light', 'walk', 'haunt', '#4a5fa8', 2, 40, 4, 1, 137.5, 36.4],
  ['Azure Dragon', 'Azure Dragon', 'dragon', 'dark', 'fly', 'wander', '#3f9fd0', 4, 120, 2, 1.5, 110, 33], ['Yeti', 'Frost Jotunn', 'humanoid', 'dark', 'walk', 'haunt', '#e6edf5', 2, 90, 2, 1.5, 84, 30.5], ['Kitsune', 'Kitsune', 'wolf', 'awe', 'walk', 'haunt', '#ff9a4d', 4, 90, 3, .7, 134.5, 34.6], ['Desert Djinn', 'Dust Djinn', 'wisp', 'dark', 'float', 'wander', '#ffb45c', 3, 90, 3, 1.1, 48, 22], ['Highland Ghost', 'Grey Lady', 'wisp', 'dark', 'phase', 'haunt', '#b8d8f0', 2, 120, 3, 1, -3, 56.5],
  ['Anansi’s Children', 'Anansi', 'machine', 'awe', 'walk', 'wander', '#7a4f2f', 3, 60, 3, .6, -1, 8], ['Star Visitors', 'Hive Envoy', 'orb', 'mineral', 'float', 'wander', '#a98bff', 3, 90, 3, 1, -32, 33], ['Roswell Drones', 'Tracker Drone', 'machine', 'light', 'float', 'guard', '#9fb0b8', 3, 60, 3, .8, -104, 34],
];
export const MOST_COMMON = [1, 4, 7, 9, 11, 12, 14, 16, 19, 20, 23, 24, 27, 28, 31, 32, 35, 40, 39, 40, 45, 48, 51, 52, 55, 56];   // hydrogen to iron, what ordinary stars can make
const SYMBOLS = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe'.split(' ');
const PLANETS = [['Mercury', .055, .387, .206, 70, 30, 0, 0], ['Venus', .815, .723, .007, 31, 69, 0, 0], ['Earth', 1, 1, .0167, 32.5, 67.5, 0, 0], ['Mars', .107, 1.524, .093, 25, 75, 0, 0], ['Jupiter', 317.8, 5.203, .049, 2, 3, 5, 90], ['Saturn', 95.2, 9.54, .054, 3, 5, 10, 82], ['Uranus', 14.5, 19.2, .047, 5, 20, 65, 10], ['Neptune', 17.1, 30.07, .009, 5, 20, 65, 10]];

// Where a new player wakes, by what they are.
const HOMES = { 'South Asian': [79, 24], 'Greek and Roman': [21.6, 39.8], Norse: [14, 61], African: [2, 9], 'East Asian': [112, 32], 'Americas and Oceania': [-99, 21], Ancient: [44, 32], 'Medieval and Renaissance': [11, 44.6], Modern: [4, 50], 'Classic Literature': [-1.5, 53], Professions: [-83, 40], 'Living Things': [36, -1], 'Arts and Sport': [76, 20], Robots: [138.4, 37.4], Minds: [-119, 40], Lifeforms: [-114, 37], Travellers: [60, 47] };
export function homeOf(w, realm) { const [x, z] = HOMES[realm] ? dry(w, ...spot(...HOMES[realm])) : dry(w, ...spot(-32, 31.2)); return [x, z]; }
function dry(w, x, z) { for (let r = 0; r < 14; r++) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, X = Math.min(W - 5, Math.max(5, x + Math.cos(a) * r)), Z = Math.min(D - 5, Math.max(5, z + Math.sin(a) * r)), y = groundAt(w, X, Z); if (y > SEA + .5 && y < 21) return [X, Z]; } return [x, z]; }

export function createEarth(state, w) {
  const mat = shapeEarth(w), rand = rng('earth'), next = p => p + state.next++, taken = [];
  state.earth = true; state.sea = SEA; state.time = .17; if (state.name === 'Unnamed World') state.name = 'Everdawn';
  const put = (o, g) => { const id = next('b'); state.objects.push({ ...o, p: o.p.map(v => Math.round(v * 100) / 100), s: o.s.map(v => Math.round(v * 1000) / 1000), id, by: 'past', ...(g ? { g } : {}) }); };
  for (const [name, lon, lat, when, text, make] of PLACES) {
    const parts = make(), reach = Math.max(...parts.map(o => Math.hypot(o.p[0], o.p[2]))) + 1.5; let [x, z] = FLAG[name] || name === 'Everest' ? spot(lon, lat) : dry(w, ...spot(lon, lat));
    if (name === 'Everest') { let best = 0; const [a, b] = [x, z]; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const y = groundAt(w, a + i, b + j); if (y > best) { best = y; x = a + i; z = b + j; } } }
    x = Math.min(W - 7, Math.max(7, x)); z = Math.min(D - 7, Math.max(7, z));
    // level the ground a little so buildings stand on it
    const y = Math.max(SEA + .5, name === 'Everest' ? groundAt(w, x, z) : groundAt(w, x, z));
    if (name !== 'Great Wall' && name !== 'Everest' && name !== 'Olduvai') for (let b = Math.floor(z - reach - 3); b <= z + reach + 3; b++) for (let a = Math.floor(x - reach - 3); a <= x + reach + 3; a++) { if (a < 0 || b < 0 || a >= W || b >= D) continue; const k = 1 - Math.min(1, Math.max(0, (Math.hypot(a - x, b - z) - reach) / 3)), h = groundAt(w, a, b), n = h + (y - h) * k; if (k > 0) for (let c = 1; c < H; c++) w.d[index(a, c, b)] = Math.max(-4000, Math.min(4000, Math.round((n - c) * 1000))); }
    const g = next('g'); for (const o of parts) { const X = x + o.p[0], Z = z + o.p[2], base = name === 'Great Wall' || name === 'Everest' || name === 'Olduvai' ? groundAt(w, X, Z) - (name === 'Great Wall' ? .3 : 0) : y; put({ ...o, p: [X, base + o.p[1], Z] }, g); }
    state.places.push({ id: next('n'), name, when, text, x, y, z, by: 'past' }); taken.push([x, z, reach + 1]);
  }
  // forests by climate
  const grow = (k, x, z, s) => { const y = groundAt(w, x, z); put({ k, p: [x, y - .06, z], q: q(rand() * 6.28), s: [s, s, s], c: PIECES[k].color, f: 'matte' }); };
  for (let z = 2.5; z < D - 2; z += 2.5) for (let x = 2.5; x < W - 2; x += 2.5) {
    const X = x + (rand() - .5) * 2, Z = z + (rand() - .5) * 2, y = groundAt(w, X, Z), m = mat[Math.round(X) + W * Math.round(Z)], r = rand(); if (y < SEA + .6 || taken.some(([a, b, c]) => Math.hypot(X - a, Z - b) < c)) continue;
    const lat = latOf(Z), lon = lonOf(X), wood = within(WETWOOD, lon, lat), size = .5 + rand() * .35; let k = null;
    if (m === 7) { if (r < .012) k = 'rock'; } else if (m === 4) { if (r < .05) k = 'rock'; else if (r < .09 && lat > 25) k = 'pine'; } else if (m === 6 || m === 8) { if (y < SEA + 1.1 && Math.abs(lat) < 28 && r < .16) k = 'palm'; else if (r < .025) k = lon < -30 ? 'cactus' : 'rock'; }
    else if (m === 10) { if (r < .34) k = 'pine'; else if (r < .4) k = 'birch'; } else if (wood) { if (r < .62) k = r < .3 ? 'oak' : r < .42 ? 'palm' : r < .54 ? 'fern' : 'bush'; }
    else if (m === 3) { if (r < .05) k = 'oak'; else if (r < .1) k = 'bush'; } else if (r < .24) k = lat > 45 && r < .08 ? 'pine' : lon > 125 && r < .12 ? 'blossom' : r < .19 ? 'oak' : 'flowers';
    if (k) grow(k, X, Z, size);
  }
  addLife(state, w);
  const c = state.cosmos;
  MOST_COMMON.forEach((A, i) => { c.elements[SYMBOLS[i]] ||= { A, by: 'the stars' }; });
  c.star = { name: 'Sun', mass: 1 }; c.planets = PLANETS.map(([name, mass, a, e, iron, rock, ice, gas]) => ({ id: next('w'), by: 'past', name, mass, a, e, mix: { iron, rock, ice, gas } })); c.home = c.planets[2].id; c.galaxy = { name: 'Milky Way', stars: 60, radius: 15, dark: 3, hole: 4.3 };
  state.laws.gravity = 1; state.laws.cap = 380;
}

/** Puts the Earth's living things in place. Safe to run again: it only adds what is missing and refreshes what each looks like. */
export function addLife(state, w) {
  const added = [];
  for (const [name, ch, shape, diet, motion, temper, color, speed, life, count, size, lon, lat] of LIFE) {
    const c = characters.find(c => c.name === ch); if (!c) throw new Error(`No character ${ch}`); const evolves = c.legend.kind === 'animal', old = state.species.find(s => s.name === name && s.by === 'past');
    if (old) { Object.assign(old, { character: c.id, shape, evolves }); continue; }
    const [x, z] = motion === 'walk' && name !== 'Yeti' ? dry(w, ...spot(lon, lat)) : spot(lon, lat); const sp = { id: 's' + state.next++, by: 'past', name, character: c.id, shape, diet, motion, temper, color, speed, life, count, size, evolves, home: [x, groundAt(w, x, z), z] }; state.species.push(sp); added.push(sp);
  }
  return added;
}
