// The scale ladder: atoms, then planets built from those atoms, then their system, then the galaxy.
import { S, act, h, live, pressed, can, who, field, input, number, form, myself } from './ui.js';
import * as P from '/shared/physics.js';

const f = (v, d = 2) => v === null ? '-' : Math.abs(v) >= 1e6 ? v.toExponential(2) : v.toLocaleString('en', { maximumFractionDigits: d });
const facts = o => h('dl', {}, Object.entries(o).map(([k, v]) => [h('dt', {}, k), h('dd', {}, v)]));
const fig = (hgt, draw) => { const c = h('canvas.fig', { width: 840, height: hgt * 2, style: `aspect-ratio:420/${hgt}` }), g = c.getContext('2d'); let t0 = performance.now(), seen = false; const loop = now => { if (c.isConnected) seen = true; else if (seen) return; const dt = Math.min(.05, (now - t0) / 1000); t0 = now; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 420, hgt); draw(g, dt, now / 1000); requestAnimationFrame(loop); }; requestAnimationFrame(loop); return c; };
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
const ring = (g, x, y, r) => { g.strokeStyle = '#54478a'; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
const locked = () => S.world.phase === 'living' && !can('cosmos');
const lockNote = () => live(['world', 'players'], () => locked() ? h('p.soft', {}, 'The world is locked, so the cosmos is too. You can still explore the numbers.') : null);
const slider = (name, label, min, max, step, value, on) => { const out = h('b', {}, value); return h('label', {}, label + ' ', out, h('input', { name, type: 'range', min, max, step, value, oninput(e) { out.textContent = e.target.value; on(+e.target.value); } })); };
const COLORS = { iron: '#c98a5b', rock: '#a58b75', ice: '#9fd8ec', gas: '#e9c58f' };
const tint = mix => { const t = Object.entries(P.planet({ mass: 1, mix }).mix); let r = 0, g = 0, b = 0; for (const [k, w] of t) { const c = parseInt(COLORS[k].slice(1), 16); r += (c >> 16) * w; g += (c >> 8 & 255) * w; b += (c & 255) * w; } return `rgb(${r | 0},${g | 0},${b | 0})`; };

const TABS = {
  Atoms() {
    let Z = 1, N = 0; const info = h('div'), show = () => { const a = P.atom(Z, N); info.replaceChildren(h('h3', {}, `${a.symbol}-${a.A}`), h('p', {}, a.verdict), facts({ 'Nuclear binding energy': `${f(a.binding, 1)} MeV`, 'Per nucleon': `${f(a.perNucleon)} MeV`, 'Nucleus radius': `${f(a.radiusFm, 1)} femtometres`, 'Electron shells': a.shells.join(', '), 'Stable forms': P.isotopes(Z).map(A => `${a.symbol}-${A}`).join(', ') || 'none' }), h('small.soft', {}, a.text)); };
    const nuc = Array.from({ length: 318 }, (_, i) => { const y = 1 - 2 * ((i * .618) % 1), r = Math.sqrt(1 - y * y), k = i * 2.4; return [Math.cos(k) * r, y, Math.sin(k) * r]; });
    show();
    return [h('p.soft', {}, 'Combine protons and neutrons. Stable atoms can be forged. Ordinary stars stop at iron, so everything heavier is left for you.'),
      fig(210, (g, dt, t) => { const s = P.electronShells(Z).shells, A = Z + N; s.forEach((n, i) => { const r = 34 + (i + 1) * 68 / Math.max(3, s.length); ring(g, 210, 105, r); for (let e = 0; e < n; e++) dot(g, 210 + Math.cos(e / n * 6.283 + t * (1.4 / (i + 1))) * r, 105 + Math.sin(e / n * 6.283 + t * (1.4 / (i + 1))) * r, 2.6, '#6fe0b4'); });
        const R = A === 1 ? 0 : 4.4 * Math.cbrt(A), size = A > 60 ? 3.6 : 5; nuc.slice(0, A).map((p, i) => ({ p, up: Math.floor((i + 1) * Z / A) > Math.floor(i * Z / A), k: Math.cbrt((i + .5) / A) })).sort((a, b) => a.p[2] * a.k - b.p[2] * b.k).forEach(({ p, up, k }) => dot(g, 210 + p[0] * R * k, 105 + p[1] * R * k, size, up ? '#ff7a59' : '#8d80c2')); }),
      h('small.soft', {}, 'Orange protons, violet neutrons, green electrons. Not to scale.'),
      h('div.grid', { style: 'margin-top:8px' }, slider('Z', 'Protons', 1, 118, 1, 1, v => { Z = v; show(); }), slider('N', 'Neutrons', 0, 180, 1, 0, v => { N = v; show(); })), info,
      h('button.main', { type: 'button', onclick: () => act('forge', { Z, N }) }, 'Forge this atom'),
      live(['cosmos'], () => { const e = Object.entries(S.cosmos.elements); return [h('h3', {}, `Forged elements: ${e.length}`), h('div.els', {}, e.map(([s, v]) => h('span', { title: `Forged by ${v.by}` }, s))), h('p.soft', {}, 'Iron needs Fe. Rock needs O, Mg, Si. Ice needs H, O. Gas and stars need H, He.')]; })];
  },
  Planets() {
    const v = { name: '', mass: 1, a: 1, e: 0.02, mix: { iron: 32, rock: 68, ice: 0, gas: 0 } }, info = h('div');
    const show = () => { const p = P.planet(v, S.cosmos.star), g = p.gravity / 9.80665; info.replaceChildren(facts({ Radius: `${f(p.radius)} × Earth`, 'Surface gravity': `${f(g)} g (${f(p.gravity)} m/s²)`, 'Escape speed': `${f(p.escape, 1)} km/s`, Density: `${f(p.density, 0)} kg/m³`, 'Average temperature': p.temp === null ? 'needs a star' : `${f(p.temp, 0)} K (${f(p.temp - 273.15, 0)} °C) before any greenhouse`, Year: p.year === null ? 'needs a star' : `${f(p.year * 365.25, 0)} Earth days`, 'Can hold liquid water': p.habitable ? 'Yes, in the habitable zone' : 'Unlikely', 'Pull extends to': p.hill === null ? '-' : `${f(p.hill, 4)} AU` })); };
    show(); const mass = number('mass', 1, .01, 4000, 'any'), dist = number('a', 1, .05, 60, 'any'), ecc = number('e', .02, 0, .8, .01);
    for (const [el, k] of [[mass, 'mass'], [dist, 'a'], [ecc, 'e']]) el.addEventListener('input', () => { if (el.valueAsNumber > 0 || k === 'e') { v[k] = el.valueAsNumber || 0; show(); } });
    return [live(['cosmos'], () => S.cosmos.star ? null : h('p.soft', {}, 'There is no star yet. Light one under System first.')),
      fig(150, (g, dt, t) => { const p = P.planet(v), r = Math.min(66, 16 * p.radius ** .55), c = tint(v.mix); dot(g, 140, 75, r, c); g.save(); g.beginPath(); g.arc(140, 75, r, 0, 7); g.clip(); g.fillStyle = '#110c2488'; g.beginPath(); g.arc(140 + r * .5, 75 + r * .3, r * 1.15, 0, 7); g.rect(300, 0, -300, 150); g.fill(); g.restore(); dot(g, 320, 75, 16, '#5b9bd5'); g.fillStyle = '#bdb2dd'; g.font = '13px Atkinson'; g.textAlign = 'center'; g.fillText('Earth', 320, 112); }),
      form([field('Planet name', input('name', { maxLength: 24 }), true), field('Mass, in Earths', mass), field('Distance from star, in AU', dist), field('Orbit stretch, 0 is a circle', ecc), h('span'), ...Object.keys(P.MATERIALS).map(k => slider('m-' + k, k[0].toUpperCase() + k.slice(1), 0, 100, 1, v.mix[k], x => { v.mix[k] = x; show(); })), h('div.wide', {}, info)], d => act('planet', { name: d.name, mass: v.mass, a: v.a, e: v.e, mix: { ...v.mix } }), 'Form this planet'),
      live(['cosmos', 'world'], () => h('div.list', {}, S.cosmos.planets.map(p => { const q = P.planet(p, S.cosmos.star), home = S.cosmos.home === p.id; return h('div.item', {}, h('div.row', {}, h('b', {}, p.name), h('span', {}, home ? 'This world is here' : !locked() && h('button.small', { type: 'button', onclick: () => act('home', { id: p.id }) }, 'Set as home'), ' ', !locked() && (p.by === S.me.id || can('cosmos')) && h('button.small', { type: 'button', onclick: () => act('unplanet', { id: p.id }) }, 'Remove'))), h('small.soft', {}, `${f(q.gravity / 9.80665)} g, ${f(q.temp, 0)} K, ${f(q.year)} year orbit, ${p.by === 'past' ? 'as in our own sky' : `by ${who(p.by)}`}`)); })))];
  },
  System() {
    let bodies = null, key = '', speed = 1; const info = live(['cosmos'], () => { const s = S.cosmos.star; if (!s) return h('p.soft', {}, 'No star yet.'); const q = P.starOf(s.mass), bad = P.crowded(s, S.cosmos.planets); return [h('h3', {}, s.name), facts({ Class: q.cls, Surface: `${f(q.temp, 0)} K`, Brightness: `${f(q.lum)} × Sun`, Radius: `${f(q.radius)} × Sun`, 'Burns for': `${f(q.lifeGyr)} billion years`, 'Ends as': q.fate, 'Habitable zone': `${f(q.hz[0])} to ${f(q.hz[1])} AU` }), bad.map(([a, b]) => h('p', { style: 'color:var(--coral)' }, `${a} and ${b} orbit too close together. They may throw each other out.`))]; });
    return [h('p.soft', {}, 'Every body pulls on every other, so crowded orbits really do fall apart.'),
      fig(300, (g, dt) => { const c = S.cosmos, k = JSON.stringify([c.star, c.planets]); if (!c.star) return; if (k !== key) { key = k; bodies = P.makeSystem(c.star, c.planets); }
        const far = Math.max(1.6, ...c.planets.map(p => p.a * (1 + p.e))), near = Math.min(1, ...c.planets.map(p => p.a * (1 - p.e))), T = Math.sqrt(near ** 3 / c.star.mass), n = 24, step = Math.min(T / 220, dt * speed * T * .25 / 6); for (let i = 0; i < n && i * step < dt * speed * T * .25; i++) P.stepSystem(bodies, step);
        const sc = d => 142 * Math.sqrt(Math.min(1.4, d / far)), q = P.starOf(c.star.mass), at = b => { const x = b.x - bodies[0].x, y = b.y - bodies[0].y, d = Math.hypot(x, y) || 1e-9; return [210 + x / d * sc(d), 150 + y / d * sc(d), d]; };
        g.strokeStyle = '#6fe0b433'; const [i0, i1] = q.hz.map(sc); if (q.hz[0] < far * 1.4) { g.lineWidth = Math.max(1, i1 - i0); g.beginPath(); g.arc(210, 150, (i0 + i1) / 2, 0, 7); g.stroke(); g.lineWidth = 1; }
        c.planets.forEach(p => ring(g, 210, 150, sc(p.a))); dot(g, 210, 150, 9, q.color); g.font = '13px Atkinson'; g.textAlign = 'center';
        c.planets.forEach((p, i) => { const [x, y] = at(bodies[i + 1]); dot(g, x, y, Math.min(9, 2.5 + P.planet(p).radius ** .6 * 1.6), tint(p.mix)); g.fillStyle = '#f3effc'; g.fillText(p.name, x, y - 12); }); }),
      h('small.soft', {}, 'Distances use a square-root scale. The green band is the habitable zone.'), slider('speed', 'Time speed', 0, 6, .5, 1, v => { speed = v; }), info,
      h('h3', {}, 'Light a star'), form([field('Star name', input('name', { maxLength: 24 })), field('Mass, in Suns', number('mass', 1, .1, 60, 'any'))], d => act('star', d), 'Light star')];
  },
  Galaxy() {
    const v = { stars: 60, radius: 15, dark: 3, hole: 4.3 }, info = h('div'), show = () => { const q = P.galaxy(v); info.replaceChildren(facts({ 'Speed at the edge': `${f(q.edge, 0)} km/s`, 'One lap at the edge': `${f(q.lapMyr, 0)} million years`, 'Total mass': `${f(q.totalMass, 0)} billion Suns`, 'Black hole horizon': `${f(q.holeKm / 1.496e8, 3)} AU across its radius`, 'At 100 megaparsecs, recedes at': `${f(P.hubble(100), 0)} km/s` })); }; show();
    if (S.cosmos.galaxy) Object.assign(v, S.cosmos.galaxy); show();
    const stars = Array.from({ length: 1500 }, (_, i) => { const r = Math.min(1, -Math.log(1 - ((i * .618) % 1) * .98) / 4), arm = i % 2 * Math.PI, j = Math.sin(i * 12.99) * 43758.5; return { r: r + .01, a: arm + Math.log(r + .05) * 2.6 + ((j - Math.floor(j)) - .5) * 1.1 }; });
    return [h('p.soft', {}, 'Set dark matter to zero and watch the outer stars slow down. That gap is how it was found.'),
      fig(240, (g, dt) => { const q = P.galaxy(v); stars.forEach((s, i) => { s.a += q.speed(s.r * v.radius) / (s.r * v.radius) * dt * .012; g.fillStyle = i % 5 ? '#d9d0f5' : i % 3 ? '#ffb52e' : '#8fc7ff'; g.fillRect(210 + Math.cos(s.a) * s.r * 190, 120 + Math.sin(s.a) * s.r * 100, 1.5, 1.5); }); dot(g, 210, 120, 4, '#fff2cc'); }),
      fig(110, g => { const q = P.galaxy(v), n = P.galaxy({ ...v, dark: 0 }), pts = Array.from({ length: 60 }, (_, i) => (i + 1.5) / 60), top = Math.max(...pts.map(p => q.speed(p * v.radius))) * 1.15; for (const [m, c, t] of [[n, '#ff7a59', 'stars only'], [q, '#6fe0b4', 'with dark matter']]) { g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](40 + p * 250, 90 - m.speed(p * v.radius) / top * 76)); g.stroke(); g.fillStyle = c; g.font = '13px Atkinson'; g.textAlign = 'left'; g.fillText(t, 296, 94 - m.speed(v.radius) / top * 76 + (m === n && v.dark < .6 ? 14 : 0)); } g.fillStyle = '#bdb2dd'; g.fillText('Rotation speed, centre to edge', 40, 106); g.fillText(`${f(top, 0)}`, 6, 18); }),
      form([field('Galaxy name', input('name', { maxLength: 24, value: S.cosmos.galaxy?.name || '' }), true), ...[['stars', 'Stars, billions of Suns', .1, 500, .1], ['radius', 'Radius, kiloparsecs', 1, 60, 1], ['dark', 'Dark matter, times visible', 0, 20, .5], ['hole', 'Black hole, millions of Suns', 0, 1000, .1]].map(([k, t, a, b, s]) => slider(k, t, a, b, s, v[k], x => { v[k] = x; show(); })), h('div.wide', {}, info)], d => act('galaxy', { name: d.name, stars: v.stars, radius: v.radius, dark: v.dark, hole: v.hole }), 'Shape this galaxy')];
  },
};

export function cosmosPanel() {
  const nav = h('div.seg'), body = h('div'); const go = k => { nav.replaceChildren(...Object.keys(TABS).map(t => h('button', { type: 'button', ...pressed(t === k), onclick: () => go(t) }, t))); body.replaceChildren(...TABS[k]().flat(9).filter(Boolean)); }; go('Atoms');
  return [h('h2', {}, 'Cosmos'), lockNote(), nav, body];
}
