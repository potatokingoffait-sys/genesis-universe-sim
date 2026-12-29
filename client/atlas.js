// The map, the places on it, and the story of the world: ours up to the awakening, its own after that.
import { S, act, h, live, pressed, can, who, field, input, form } from './ui.js';
import { W, D, LANDS, groundAt, index } from '/shared/world.js';
import { drift } from '/shared/life.js';
import { PAST, DAWN } from '/shared/history.js';

let picture = null;
function draw(world, sea) {
  const c = picture || (picture = document.createElement('canvas')); c.width = W; c.height = D; const g = c.getContext('2d'), im = g.createImageData(W, D);
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
    const y = groundAt(world, x, z), e = x > 0 ? y - groundAt(world, x - 1, Math.max(0, z - 1)) : 0; let r, v, b;
    if (y < sea) { const d = Math.min(1, (sea - y) / 9); r = 70 - 48 * d; v = 150 - 82 * d; b = 178 - 66 * d; } else { const k = LANDS[world.m[index(x, Math.max(0, Math.min(55, Math.floor(y))), z)]].color ?? 0, l = Math.max(.6, Math.min(1.35, 1 + e * .16)); r = (k >> 16) * l; v = (k >> 8 & 255) * l; b = (k & 255) * l; }
    const i = (x + W * z) * 4; im.data[i] = r; im.data[i + 1] = v; im.data[i + 2] = b; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return c;
}
export function atlasPanel(tools) {
  const tabs = { map: 'Map', time: 'Timeline', tree: 'Evolution' }, body = h('div'), nav = h('div.seg');
  const go = k => { nav.replaceChildren(...Object.entries(tabs).map(([id, t]) => h('button', { type: 'button', ...pressed(id === k), onclick: () => go(id) }, t))); body.replaceChildren(...(k === 'map' ? map() : k === 'tree' ? tree() : timeline()).filter(Boolean)); };
  function map() {
    const c = h('canvas.fig', { width: W * 2, height: D * 2, style: `aspect-ratio:${W}/${D};cursor:pointer`, role: 'img', ariaLabel: 'Map of the world. Click to travel.' }), pic = draw(tools.world(), S.world.sea), g = c.getContext('2d'); let seen = false;
    const loop = () => { if (c.isConnected) seen = true; else if (seen) return; g.imageSmoothingEnabled = false; g.drawImage(pic, 0, 0, W * 2, D * 2); for (const p of S.places) { g.fillStyle = '#1f1838'; g.fillRect(p.x * 2 - 5, p.z * 2 - 5, 10, 10); g.fillStyle = p.by === 'past' ? '#ffb52e' : '#6fe0b4'; g.fillRect(p.x * 2 - 3, p.z * 2 - 3, 6, 6); } for (const [x, z, mine] of tools.people()) { g.fillStyle = '#1f1838'; g.beginPath(); g.arc(x * 2, z * 2, mine ? 10 : 7, 0, 7); g.fill(); g.fillStyle = mine ? '#ff5a4d' : '#fff'; g.beginPath(); g.arc(x * 2, z * 2, mine ? 7 : 4, 0, 7); g.fill(); } setTimeout(loop, 250); }; loop();
    c.addEventListener('click', e => { const b = c.getBoundingClientRect(); tools.go((e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * D); });
    const find = h('input', { type: 'search', placeholder: 'Find a place', ariaLabel: 'Find a place' }), list = live(['places', 'players'], () => S.places.filter(p => p.name.toLowerCase().includes(find.value.trim().toLowerCase())).map(p => h('div.item', {}, h('div.row', {}, h('b', {}, p.name), h('span', {}, h('button.small', { type: 'button', onclick: () => tools.go(p.x, p.z) }, 'Travel'), ' ', p.by !== 'past' && (p.by === S.me.id || can('moderate')) && h('button.small', { type: 'button', onclick: () => act('unsign', { id: p.id }) }, 'Remove'))), h('small.soft', {}, `${p.when}${p.by === 'past' ? '' : `, named by ${who(p.by)}`}`), p.text && h('div', {}, p.text))));
    list.className = 'list'; find.addEventListener('input', () => list.redraw());
    return [h('p.soft', {}, 'Click anywhere to travel there. You are the red dot.'), c, h('h3', {}, 'Name this place'), h('p.soft', {}, 'Puts a sign where you are, on everyone’s map.'), form([field('Name', input('name', { maxLength: 28 }), true), field('What happened here?', h('input', { name: 'text', maxLength: 160 }), true)], (d, f) => { act('sign', { ...d, ...tools.here() }); f.reset(); }, 'Put up a sign'), h('h3', {}, 'Places'), find, list];
  }
  function timeline() {
    return [h('h3', {}, 'The past we share'), h('div.list', {}, PAST.map(([when, name, text]) => h('div.item', {}, h('small.soft', {}, when), h('div', {}, h('b', {}, name)), text))),
      live(['world', 'chronicle'], () => [h('h3', {}, DAWN), h('p.soft', {}, S.world.phase === 'creation' && !S.world.years ? 'Not begun. When God awakens the world, history stops following ours, and what happens is written here.' : 'From here the world writes its own history. Each day is one year.'), h('div.list', {}, S.chronicle.filter(e => e.y).slice(-80).reverse().map(e => h('div.item', {}, h('small.soft', {}, `Year ${e.y}`), h('div', {}, e.m))))])];
  }
  function tree() {
    return [h('p.soft', {}, 'Animals pass their genes to their young with small changes. Fast, large or sharp-sensed bodies need more food, and colours that match the ground are harder to spot. What survives is what you see here. It runs far faster than in nature.'),
      live(['lineage', 'species'], () => { const l = [...S.lineage].reverse(), moved = S.species.filter(s => s.evolves && s.first && drift(s.genes, s.first).length).sort((a, b) => parseInt(drift(b.genes, b.first)[0]) - parseInt(drift(a.genes, a.first)[0])).slice(0, 12); return [h('h3', {}, `New species: ${l.length}`), h('div.list', {}, l.length ? l.map(e => h('div.item', {}, h('b', {}, e.name), h('div', {}, `From the ${e.from}, year ${e.born}${e.where ? `, near ${e.where}` : ''}.`), h('small.soft', {}, e.died ? `Extinct in year ${e.died}` : 'Living'))) : h('p.soft', {}, 'None yet. A species splits when two groups stop meeting and grow apart.')), h('h3', {}, 'Changing the most'), h('div.list', {}, moved.length ? moved.map(s => h('div.item', {}, h('b', {}, s.name), h('div', {}, `${drift(s.genes, s.first).join(', ')} than its ancestors.`), h('small.soft', {}, `Generation ${s.gen || 0}`))) : h('p.soft', {}, 'Nothing has changed enough to notice yet.'))]; })];
  }
  go('map'); return [h('h2', {}, 'Atlas'), nav, body];
}
