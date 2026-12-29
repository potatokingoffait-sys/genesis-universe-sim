// Tiny DOM helpers. All text goes in as text nodes, so player-written names can never run as code.
import * as cat from '/shared/catalog.js';
import { STATS, STAT_IDS, statValue } from '/shared/stats.js';
import { RAWS } from '/shared/world.js';

export const S = { me: null, players: [], world: null, species: [], cosmos: null, custom: { character: [], ability: [] }, objects: [], models: [], places: [], lineage: [], market: { designs: [], offers: [], quests: [], events: [] }, proposals: [], chronicle: [], audit: [] };
export const net = { send() {} };
export const act = (t, o = {}) => net.send({ t, ...o });

export function h(tag, props = {}, ...kids) {
  const [name, ...cls] = tag.split('.'), e = document.createElement(name); if (cls.length) e.className = cls.join(' ');
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'style') e.style.cssText = v; else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat(9).filter(x => x !== null && x !== undefined && x !== false)); return e;
}
export const pressed = v => ({ ariaPressed: String(Boolean(v)) });

// A region that redraws itself whenever one of its slices changes. Forms live outside these, so typing is never lost.
const lives = new Set();
export function live(keys, draw, tag = 'div') {
  const el = h(tag), run = () => { const a = document.activeElement, i = el.contains(a) ? [...el.querySelectorAll('button')].indexOf(a) : -1; el.replaceChildren(...[draw()].flat(9).filter(Boolean)); if (i >= 0) el.querySelectorAll('button')[i]?.focus(); };
  run(); el.redraw = run; lives.add({ el, keys, run, born: true }); return el;
}
export function changed(key) { for (const l of lives) { if (l.el.isConnected) { l.born = false; if (l.keys.includes(key)) l.run(); } else if (!l.born) lives.delete(l); } }

export const myself = () => S.players.find(p => p.id === S.me?.id);
export const isGod = () => Boolean(myself()?.god);
export const can = g => isGod() || Boolean(myself()?.grants.includes(g));
export const who = id => S.players.find(p => p.id === id)?.name || 'someone';
export const findAbility = id => (id.startsWith('sig:') ? S.players.find(p => p.id === id.slice(4))?.soul?.signature : null) || cat.abilityById.get(id) || S.custom.ability.find(a => a.id === id);
export const findCharacter = id => cat.characterById.get(id) || S.custom.character.find(a => a.id === id);
export const entries = kind => [...(kind === 'ability' ? cat.abilities : cat.characters), ...S.custom[kind]];
export const itemName = i => i.startsWith('it') ? S.market.designs.find(d => d.id === i)?.name || 'Lost item' : i[0].toUpperCase() + i.slice(1);
export const lot = q => `${q.qty} ${itemName(q.item)}`;

export function toast(m, bad) { const t = h(bad ? 'div.no' : 'div', {}, m), box = document.getElementById('toasts'); box.append(t); while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => t.remove(), 4500); }

export const field = (label, el, wide) => h(wide ? 'label.wide' : 'label', {}, label, el);
export const input = (name, o = {}) => h('input', { name, required: true, autocomplete: 'off', ...o });
export const number = (name, value, min, max, step = 1) => h('input', { name, type: 'number', value, min, max, step, required: true });
export const select = (name, options, o = {}) => h('select', { name, ...o }, options.map(([v, t]) => h('option', { value: v }, t)));
export const pairs = t => Object.entries(t).map(([k, v]) => [k, v.name || v]);
export function form(fields, submit, button, cls = 'grid') {
  return h('form.stack', { onsubmit(e) { e.preventDefault(); const f = e.target, d = Object.fromEntries(new FormData(f)); for (const i of f.querySelectorAll('input[type=number],input[type=range]')) d[i.name] = i.valueAsNumber; submit(d, f); } }, h('div.' + cls, {}, fields), button && h('button.main', { type: 'submit' }, button));
}
// Item list that keeps its choice while the market changes underneath it.
export function items(name, { only, none } = {}) {
  const el = h('select', { name, required: !none });
  const fill = () => { const v = el.value; el.replaceChildren(...[none && ['', none], ...(only === 'made' ? [] : RAWS.map(r => [r, itemName(r)])), ...S.market.designs.map(d => [d.id, d.name])].filter(Boolean).map(([a, b]) => h('option', { value: a }, b))); if (v) el.value = v; };
  fill(); el.addEventListener('focus', fill); el.addEventListener('pointerdown', fill); return el;
}

// Five-level drilldown, used for picking a character and for browsing the codex.
export function drill(kind, onPick, { claim } = {}) {   // claim: characters that belong to another player cannot be picked
  const owner = e => claim && S.players.find(p => p.character === e.id)?.name;
  const path = [], names = cat.LEVEL_NAMES[kind], box = h('div'); let chosen = null, find = '';
  const search = h('input', { type: 'search', placeholder: `Search ${entries(kind).length} ${kind === 'ability' ? 'abilities' : 'characters'}`, ariaLabel: 'Search the catalog', oninput() { find = search.value.trim().toLowerCase(); draw(); } });
  const choose = e => { chosen = e.id; path.splice(0, 9, ...e.path.slice(0, 4)); onPick(e); draw(); };
  function draw() {
    const all = entries(kind);
    if (find) {
      const hits = all.filter(e => e.path.some(p => p.toLowerCase().includes(find))).slice(0, 60);
      box.replaceChildren(h('div.drill', {}, hits.length ? hits.map(e => h('button', { type: 'button', ...pressed(chosen === e.id), disabled: Boolean(owner(e)), onclick: () => choose(e) }, e.name, h('small', {}, owner(e) ? `taken by ${owner(e)}` : e.path.slice(0, 2).join(', ')))) : h('p.soft', {}, 'Nothing matches. You can propose it in the Codex.'))); return;
    }
    const at = all.filter(e => path.every((p, i) => e.path[i] === p)), d = path.length;
    const opts = [...new Set(at.map(e => e.path[d]))];
    box.replaceChildren(
      h('div.crumbs', {}, h('button', { type: 'button', onclick() { path.length = 0; draw(); } }, 'All'), path.map((p, i) => h('button', { type: 'button', onclick() { path.length = i + 1; draw(); } }, p))),
      h('p.soft', {}, `Level ${d + 1} of 5: ${names[d]}`),
      h('div.drill', {}, opts.map(o => { const sub = at.filter(e => e.path[d] === o), mine = d === 4 && owner(sub[0]); return h('button', { type: 'button', disabled: Boolean(mine), ...pressed(d === 4 && chosen === sub[0].id), onclick() { if (d === 4) choose(sub[0]); else { path.push(o); draw(); } } }, o, d < 4 ? h('small', {}, sub.length) : mine && h('small', {}, `taken by ${mine}`)); })));
  }
  draw(); return h('div', {}, search, box);
}

export function statBars(p, hot = []) {
  const top = Math.max(20, ...STAT_IDS.map(s => statValue(p, s)));
  return h('div.stack', { style: 'gap:5px' }, STAT_IDS.map(s => h(hot.includes(s) ? 'div.stat.hot' : 'div.stat', { title: STATS[s].blurb }, h('span', {}, STATS[s].name), h('div.track', {}, h('div.fill', { style: `width:${statValue(p, s) / top * 100}%` })), h('span', {}, statValue(p, s)))));
}
