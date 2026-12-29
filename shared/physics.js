// Real formulas at every scale, in SI units unless a name says otherwise.
// Each one is an accepted approximation; its source or limit is noted beside it.
export const C = { G: 6.6743e-11, c: 2.99792458e8, me: 5.972e24, re: 6.371e6, ms: 1.989e30, au: 1.496e11, yr: 3.156e7, kpc: 3.0857e19 };

export const ELEMENTS = ('H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr ' +
  'Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg ' +
  'Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og').split(' ');

// ---------- Atomic ----------
// Semi-empirical (liquid drop) mass formula, in MeV. Good to about 1% for A > 20, rough for the lightest nuclei.
export function binding(Z, A) {
  if (A <= 1) return 0;
  const N = A - Z;
  const pair = A % 2 ? 0 : (Z % 2 ? -1 : 1) * 12 / Math.sqrt(A);
  return 15.75 * A - 17.8 * A ** (2 / 3) - 0.711 * Z * (Z - 1) / Math.cbrt(A) - 23.7 * (N - Z) ** 2 / A + pair;
}
// Measured binding energies replace the formula where it fails.
const LIGHT = { '1,2': 2.22, '1,3': 8.48, '2,3': 7.72, '2,4': 28.3, '3,6': 31.99, '3,7': 39.24, '4,9': 58.16, '5,10': 64.75, '5,11': 76.2, '6,12': 92.16, '6,13': 97.11, '7,14': 104.66, '7,15': 115.49, '8,16': 127.62, '8,17': 131.76, '8,18': 139.81 };
export const nuclearBinding = (Z, A) => LIGHT[`${Z},${A}`] ?? binding(Z, A);

// Mass numbers of every stable isotope, by proton count.
const STABLE = Object.fromEntries(('1:1,2;2:3,4;3:6,7;4:9;5:10,11;6:12,13;7:14,15;8:16-18;9:19;10:20-22;11:23;12:24-26;13:27;14:28-30;15:31;16:32-34,36;' +
  '17:35,37;18:36,38,40;19:39,41;20:40,42-44,46,48;21:45;22:46-50;23:51;24:50,52-54;25:55;26:54,56-58;27:59;28:58,60-62,64;29:63,65;30:64,66-68,70;' +
  '31:69,71;32:70,72-74;33:75;34:74,76-78,80;35:79,81;36:80,82-84,86;37:85;38:84,86-88;39:89;40:90-92,94;41:93;42:92,94-98;44:96,98-102,104;45:103;' +
  '46:102,104-106,108,110;47:107,109;48:106,108,110-112,114;49:113;50:112,114-120,122,124;51:121,123;52:120,122-126;53:127;54:124,126,128-132,134;' +
  '55:133;56:132,134-138;57:139;58:136,138,140,142;59:141;60:142,143,145,146,148;62:144,149,150,152,154;63:153;64:154-158,160;65:159;66:156,158,160-164;' +
  '67:165;68:162,164,166-168,170;69:169;70:168,170-174,176;71:175;72:176-180;73:181;74:182-184,186;75:185;76:184,187-190,192;77:191,193;' +
  '78:192,194-196,198;79:197;80:196,198-202,204;81:203,205;82:204,206-208').split(';').map(r => {
  const [z, list] = r.split(':');
  return [z, list.split(',').flatMap(x => { const [a, b = a] = x.split('-').map(Number); return Array.from({ length: b - a + 1 }, (_, i) => a + i); })];
}));
const LONG_LIVED = { 83: [209], 90: [232], 92: [235, 238] };   // half-lives from 700 million years up
export const isotopes = Z => STABLE[Z] || LONG_LIVED[Z] || [];

export function electronShells(Z) {
  const order = [];
  for (let s = 1; s <= 8; s++) for (let l = Math.min(3, s - 1); l >= 0; l--) if (s - l > l) order.push([s - l, l]);
  const shells = [], text = []; let left = Z;
  for (const [n, l] of order) {   // Madelung filling order; a few real elements deviate by one electron
    if (!left) break;
    const k = Math.min(left, 2 * (2 * l + 1));
    left -= k; shells[n - 1] = (shells[n - 1] || 0) + k; text.push(`${n}${'spdf'[l]}${k}`);
  }
  return { shells, text: text.join(' ') };
}

export function atom(Z, N) {
  const A = Z + N, B = nuclearBinding(Z, A), list = isotopes(Z);
  const stable = list.includes(A);   // "stable" here includes the few that outlive planets
  let verdict = Z in LONG_LIVED ? 'Radioactive, but lasts longer than most planets' : 'Stable';
  if (!stable) verdict = B <= 0 && A > 1 ? 'Flies apart at once' : Z > 82 ? 'Radioactive: too heavy, sheds alpha particles'
    : list.length && A > Math.max(...list) ? 'Radioactive: too many neutrons'
    : list.length && A < Math.min(...list) ? 'Radioactive: too few neutrons' : 'Radioactive';
  return { Z, N, A, symbol: ELEMENTS[Z - 1], binding: B, perNucleon: B / A, stable, verdict,
    radiusFm: 1.2 * Math.cbrt(A), ...electronShells(Z) };
}

// ---------- Planets ----------
// Which forged elements each planet material needs before anyone can use it.
export const MATERIALS = { iron: ['Fe'], rock: ['O', 'Mg', 'Si'], ice: ['H', 'O'], gas: ['H', 'He'] };

// mass in Earths; mix = mass fractions of iron, rock, ice, gas (any positive numbers).
export function planet({ mass, mix, a = 1 }, star) {
  const t = Object.values(mix).reduce((x, y) => x + y, 0) || 1;
  const f = Object.fromEntries(Object.keys(MATERIALS).map(k => [k, (mix[k] || 0) / t]));
  const core = f.iron + f.rock ? f.iron / (f.iron + f.rock) : 0;
  // Rocky mass-radius relation from Zeng et al. 2016, plus an ice term; gas envelopes are fitted to Saturn and Neptune.
  const rs = (1.07 - 0.21 * core + 0.36 * f.ice) * mass ** (1 / 3.7);
  const rg = 11.2 * Math.min(1, mass / 318) ** 0.14;
  const w = f.gas ** 0.4, radius = rs ** (1 - w) * rg ** w;
  const M = mass * C.me, R = radius * C.re;
  const s = star ? starOf(star.mass) : null;
  const temp = s ? 278.5 * s.lum ** 0.25 / Math.sqrt(a) * 0.7 ** 0.25 : null;   // albedo 0.3, no greenhouse
  return { mass, radius, mix: f, gravity: C.G * M / R ** 2, escape: Math.sqrt(2 * C.G * M / R) / 1000,
    density: M / (4 / 3 * Math.PI * R ** 3), temp,
    habitable: s ? a >= s.hz[0] && a <= s.hz[1] && f.gas < 0.1 : false,
    year: s ? Math.sqrt(a ** 3 / star.mass) : null,
    hill: star ? a * Math.cbrt(mass * C.me / (3 * star.mass * C.ms)) : null };
}

// ---------- Stars ----------
export function starOf(m) {   // main-sequence scaling laws, 0.1 to 60 solar masses
  const lum = m < 0.43 ? 0.23 * m ** 2.3 : m < 2 ? m ** 4 : m < 55 ? 1.4 * m ** 3.5 : 32000 * m;
  const radius = m < 1 ? m ** 0.8 : m ** 0.57;
  const temp = 5772 * (lum / radius ** 2) ** 0.25;
  const cls = 'OBAFGKM'[[30000, 10000, 7500, 6000, 5200, 3700, 0].findIndex(t => temp >= t)];
  return { lum, radius, temp, cls, lifeGyr: 10 * m / lum, hz: [Math.sqrt(lum / 1.1), Math.sqrt(lum / 0.53)],
    fate: m < 8 ? 'white dwarf' : m < 20 ? 'supernova, then neutron star' : 'supernova, then black hole',
    color: temp > 10000 ? '#a9c4ff' : temp > 7500 ? '#dfe8ff' : temp > 6000 ? '#fff7e8' : temp > 5200 ? '#ffe9a8' : temp > 3700 ? '#ffb866' : '#ff7a4d' };
}

// ---------- Orbits: AU, years, solar masses, so G = 4π² ----------
const G4 = 4 * Math.PI ** 2;
export function makeSystem(star, planets) {
  const bodies = [{ m: star.mass, x: 0, y: 0, vx: 0, vy: 0 }];
  planets.forEach((p, i) => {
    const e = p.e || 0, m = p.mass * C.me / C.ms, ang = i * 2.4, r = p.a * (1 - e);
    const v = Math.sqrt(G4 * (star.mass + m) * (1 + e) / (p.a * (1 - e)));
    bodies.push({ m, x: r * Math.cos(ang), y: r * Math.sin(ang), vx: -v * Math.sin(ang), vy: v * Math.cos(ang) });
  });
  let px = 0, py = 0; for (const b of bodies) { px += b.m * b.vx; py += b.m * b.vy; }
  bodies[0].vx -= px / bodies[0].m; bodies[0].vy -= py / bodies[0].m;   // no net drift
  accel(bodies);
  return bodies;
}
function accel(bs) {
  for (const b of bs) b.ax = b.ay = 0;
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i], b = bs[j], dx = b.x - a.x, dy = b.y - a.y, k = G4 / Math.max(1e-9, dx * dx + dy * dy) ** 1.5;
    a.ax += k * b.m * dx; a.ay += k * b.m * dy; b.ax -= k * a.m * dx; b.ay -= k * a.m * dy;
  }
}
export function stepSystem(bs, dt) {   // velocity Verlet: every body pulls on every other
  for (const b of bs) { b.vx += b.ax * dt / 2; b.vy += b.ay * dt / 2; b.x += b.vx * dt; b.y += b.vy * dt; }
  accel(bs);
  for (const b of bs) { b.vx += b.ax * dt / 2; b.vy += b.ay * dt / 2; }
}
export function energy(bs) {
  let e = 0;
  bs.forEach((a, i) => { e += a.m * (a.vx ** 2 + a.vy ** 2) / 2; for (let j = i + 1; j < bs.length; j++) e -= G4 * a.m * bs[j].m / Math.hypot(a.x - bs[j].x, a.y - bs[j].y); });
  return e;
}
// Neighbours closer than 2√3 mutual Hill radii are not guaranteed stable (Gladman 1993).
export function crowded(star, planets) {
  const s = [...planets].sort((x, y) => x.a - y.a), out = [];
  for (let i = 1; i < s.length; i++) {
    const p = s[i - 1], q = s[i];
    const rh = Math.cbrt((p.mass + q.mass) * C.me / (3 * star.mass * C.ms)) * (p.a + q.a) / 2;
    if (q.a * (1 - (q.e || 0)) - p.a * (1 + (p.e || 0)) < 2 * Math.sqrt(3) * rh) out.push([p.name, q.name]);
  }
  return out;
}

// ---------- Galaxies and beyond ----------
// stars in billions of solar masses, radius in kpc, dark = dark-to-visible mass ratio, hole in millions of solar masses.
export function galaxy({ stars, radius, dark, hole }) {
  const M = stars * 1e9 * C.ms, R = radius * C.kpc, rd = R / 4;
  const speed = kpc => {   // exponential disc (enclosed-mass approximation) inside a halo whose mass grows with radius
    const r = Math.max(0.05, kpc) * C.kpc, y = r / rd;
    const disc = M * (1 - Math.exp(-y) * (1 + y)), halo = M * dark * r / R;
    return Math.sqrt(C.G * (disc + halo + hole * 1e6 * C.ms) / r) / 1000;
  };
  const edge = speed(radius);
  return { speed, edge, lapMyr: 2 * Math.PI * R / (edge * 1000) / C.yr / 1e6,
    holeKm: 2 * C.G * hole * 1e6 * C.ms / C.c ** 2 / 1000, totalMass: stars * (1 + dark) };
}
export const hubble = mpc => 70 * mpc;   // recession speed in km/s, H0 = 70 km/s/Mpc, fair for nearby galaxies
