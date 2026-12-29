import { S, act, h, live, pressed, myself, isGod, can, who, findAbility, findCharacter, entries, itemName, lot, field, input, number, select, pairs, form, items, drill, statBars } from './ui.js';
import * as cat from '/shared/catalog.js';
import { STATS, STAT_IDS, ROLES, guide, statValue, xpToNext, tierOf, nextTierAt } from '/shared/stats.js';
import { FLOOR, SEA_MAX } from '/shared/world.js';
import { cosmosPanel } from './cosmos.js';
import { atlasPanel } from './atlas.js';
import { DIETS, MOTIONS, TEMPERS, SHAPES, drift } from '/shared/life.js';
import { LIMITS, legendStats, might, rankOf } from '/shared/legends.js';
import { soulText } from '/shared/soul.js';

const GRANTS = { build: 'Build after lock', beings: 'Manage beings', laws: 'World laws', catalog: 'Approve catalog', cosmos: 'Cosmos after lock', moderate: 'Moderate' };
const btn = (t, onclick, cls = 'button.small', o = {}) => h(cls, { type: 'button', onclick, ...o }, t);
const item = (...k) => h('div.item', {}, k), row = (...k) => h('div.row', {}, k), soft = t => h('p.soft', {}, t);
const seg = (tabs, draw) => { const body = h('div'), nav = h('div.seg'); const go = k => { nav.replaceChildren(...Object.entries(tabs).map(([id, t]) => h('button', { type: 'button', ...pressed(id === k), onclick: () => go(id) }, t))); body.replaceChildren(...[draw(k)].flat(9).filter(Boolean)); }; go(Object.keys(tabs)[0]); return h('div', {}, nav, body); };

export function abilityCard(a, p) {
  const v = p && statValue(p, a.stat), next = p && nextTierAt(v);
  return item(h('b', {}, a.name), h('div.soft', {}, a.path.slice(0, 4).join(' > ')), h('div', {}, `${[a.effect, a.effect2].filter(Boolean).map(e => cat.EFFECTS[e].text).join(' ')} Runs on ${STATS[a.stat].name}.`), p?.soul?.tune[a.id] && h('div.soft', {}, `Tuned to you: reach ${p.soul.tune[a.id].reach}%, length ${p.soul.tune[a.id].lasts}%, recharge ${p.soul.tune[a.id].rest}%`), p && h('div.soft', {}, `Tier ${tierOf(v)} of 5${next ? `, next at ${STATS[a.stat].name} ${next}` : ''}`));
}
export function advice(p, n = 3) {
  return guide(p, [...p.abilities, 'sig:' + p.id].map(findAbility).filter(Boolean), S.market.designs).slice(0, n).map((g, i) => item(h('b', {}, `${i + 1}. ${STATS[g.stat].name} ${g.value}`), h('div', {}, g.why.length ? `Because ${g.why.join(', and ')}.` : 'It is cheap to raise right now.'), h('div.soft', {}, `${g.need} XP to the next level. To train it, ${g.train}.`)));
}

export const PANELS = {
  Atlas: tools => atlasPanel(tools),

  World: tools => [
    live(['world', 'players'], () => {
      const w = S.world, mine = w.confirms.includes(S.me.id);
      if (w.phase === 'living') return [h('h2', {}, 'The world is locked'), soft(can('build') ? 'You have permission to change it.' : 'Its shape is final. You can harvest land and pieces for materials, and they recover after a while.')];
      return [h('h2', {}, 'Make the world'), soft(w.earth ? 'It starts as a small copy of our own Earth. Players add whatever they dream of. When it feels ready, confirm it.' : 'It starts as a bare plain. Everything else comes from the players. When it feels finished, confirm it.'),
        w.needed > 0 && item(row(h('span', {}, `${w.confirms.length} of ${w.needed} needed confirmations`), btn(mine ? 'Take back' : 'Confirm world', () => act('confirm'), mine ? 'button.small' : 'button.main')), h('small.soft', {}, 'Any new edit clears the confirmations. God turns the lock.'))];
    }),
    live(['players', 'world'], () => S.world.phase === 'creation' || can('build') ? [h('h3', {}, 'Water level'), soft(`${S.world.earth ? 'Sea level on this Earth is 14 metres.' : `The plain sits at ${FLOOR} metres.`} Dig below the water and it fills.`), h('input', { type: 'range', min: 0, max: SEA_MAX, step: .5, value: S.world.sea, ariaLabel: 'Water level', onchange: e => act('sea', { v: +e.target.value }) }), h('p', {}, S.world.sea ? `${S.world.sea} metres` : 'No water')] : null),
    tools.blenderBox(),
    h('h3', {}, 'Picture quality'), h('label.tick', {}, h('input', { type: 'checkbox', checked: tools.fine(), onchange: e => tools.setFine(e.target.checked) }), 'Shadows, grass and sharp edges. Turn off if the game feels slow.'),
  ],

  Beings: () => {
    let picked = null; const label = h('p', {}, 'Nothing chosen yet.');
    return [h('h2', {}, 'Beings'), soft('Imagine what lives here. After the lock they feed, breed, hunt and die by themselves.'),
      live(['species', 'world', 'players'], () => h('div.list', {}, S.species.length ? S.species.map(s => item(row(h('span', {}, h('b', { style: `color:${s.color}` }, s.name), ` by ${s.by === 'past' ? 'our Earth' : s.by === 'evolution' ? `evolution, year ${s.born}` : who(s.by)}`), h('span', {}, S.world.phase === 'living' && can('beings') && btn('Seed more', () => act('reseed', { id: s.id })), ' ', ((S.world.phase === 'creation' && s.by === S.me.id) || can('beings')) && btn('Remove', () => act('unspecies', { id: s.id })))), h('small.soft', {}, `${findCharacter(s.character)?.path.slice(0, 3).join(' > ') || ''}. ${MOTIONS[s.motion]}, ${TEMPERS[s.temper].toLowerCase()}, lives on ${DIETS[s.diet].toLowerCase()}.${s.evolves && s.genes && s.first ? ` Generation ${s.gen || 0}. ${drift(s.genes, s.first).length ? `Since the start: ${drift(s.genes, s.first).join(', ')}.` : 'Not much changed yet.'}` : ''}`))) : soft('No beings yet. Add the first below.'))),
      live(['world', 'players'], () => S.world.phase === 'living' && !can('beings') ? soft('The world is locked, so only God or a permitted helper can add beings.') : null),
      h('h3', {}, 'What is it?'), drill('character', e => { picked = e; label.textContent = `${e.name}: ${e.path.slice(0, 4).join(' > ')}`; }), label,
      form([field('Name of your species', input('name', { maxLength: 28 }), true), field('Body', select('shape', pairs(SHAPES))), field('Lives on', select('diet', pairs(DIETS))), field('Movement', select('motion', pairs(MOTIONS))), field('Temperament', select('temper', pairs(TEMPERS))), field('Color', h('input', { name: 'color', type: 'color', value: '#8ff0c8' })), field('Speed, 1 to 5', number('speed', 3, 1, 5)), field('Lifespan in minutes', number('life', 20, 2, 120)), field('How many at first', number('count', 6, 1, 12)), field('Size, 1 is normal', number('size', 1, .4, 3, .1))],
        d => act('species', { ...d, character: picked?.id }), 'Create species')];
  },

  Cosmos: () => cosmosPanel(),

  You: () => live(['players', 'market', 'me', 'custom'], () => {
    const p = myself(); if (!p) return null; const c = findCharacter(p.character), bag = Object.entries(S.me.bag);
    return [h('h2', {}, p.name), soft(`${c?.name}, ${p.role}, ${p.gender}`), h('small.soft', {}, c?.path.slice(0, 4).join(' > ')),
      h('h3', {}, 'What to grow next'), h('div.list', {}, advice(p)),
      soulCard(p), h('h3', {}, 'Your abilities'), soft('Nobody else has this set. It is tied to your account and never changes.'), h('div.list', {}, [...p.abilities, 'sig:' + p.id].map(findAbility).filter(Boolean).map(a => abilityCard(a, p))),
      h('h3', {}, 'Your stats'), statBars(p, ROLES[p.role]),
      h('h3', {}, 'Bag'), bag.length ? h('div.els', {}, bag.map(([i, n]) => h('span', {}, `${itemName(i)} ${n}`))) : soft('Empty. Harvest land and pieces once the world is locked.'),
      p.badges.length > 0 && [h('h3', {}, 'Badges'), h('div.list', {}, p.badges.map(b => item(h('b', {}, b.title), ` set by ${b.by}`)))]];
  }),

  Economy: () => [h('h2', {}, 'Economy'), live(['world'], () => S.world.phase === 'creation' ? soft('Crafting and trading open when the world is locked. You can design items now.') : null), seg({ craft: 'Craft', trade: 'Trade', goals: 'Achievements', events: 'Events' }, k => ({
    craft: () => {
      const parts = h('div.grid'), add = () => parts.childElementCount < 8 && parts.append(field('Ingredient', items('i')), field('How many', number('q', 2, 1, 50))); add();
      return [live(['market', 'players', 'me'], () => h('div.list', {}, S.market.designs.length ? S.market.designs.map(d => { const p = myself(), skill = [...p.abilities, 'sig:' + p.id].some(a => findAbility(a)?.discipline === d.discipline), ok = skill && statValue(p, d.stat) >= d.min; return item(row(h('b', {}, d.name), btn('Craft', () => act('craft', { id: d.id }), 'button.small', { disabled: !ok || S.world.phase !== 'living' })), h('div', {}, d.parts.map(q => `${q.qty} ${itemName(q.item)} (you have ${S.me.bag[q.item] || 0})`).join(', ')), h('small.soft', {}, `Needs ${d.discipline} and ${STATS[d.stat].name} ${d.min}. Designed by ${who(d.by)}.${skill ? '' : ' You lack the skill, so trade for it.'}`)); }) : soft('No items designed yet.'))),
        h('h3', {}, 'Design an item'), soft('An item belongs to one of your disciplines. Only players with that discipline can craft it.'),
        form([field('Name', input('name', { maxLength: 28 }), true), field('Discipline', select('discipline', [...new Map([...myself().abilities, 'sig:' + myself().id].map(findAbility).filter(Boolean).map(a => [a.discipline, `${a.discipline} (${STATS[a.stat].name})`]))])), field('Minimum stat', number('min', 5, 0, 60)), h('div.wide', {}, parts, h('div', { style: 'margin-top:8px' }, btn('Add ingredient', add)))],
          (d, f) => { const q = [...f.querySelectorAll('[name=q]')].map(e => e.valueAsNumber); act('design', { ...d, parts: [...f.querySelectorAll('[name=i]')].map((e, n) => ({ item: e.value, qty: q[n] })) }); }, 'Save design')];
    },
    trade: () => [live(['market', 'players', 'me'], () => h('div.list', {}, S.market.offers.length ? S.market.offers.map(o => item(row(h('span', {}, h('b', {}, lot(o.give)), ' for ', h('b', {}, lot(o.want))), o.by === S.me.id ? btn('Cancel', () => act('cancel', { id: o.id })) : h('span', {}, btn('Trade', () => act('accept', { id: o.id }), 'button.small', { disabled: (S.me.bag[o.want.item] || 0) < o.want.qty }), can('moderate') && btn('Close', () => act('cancel', { id: o.id })))), h('small.soft', {}, `From ${who(o.by)}`))) : soft('No open trades.'))),
      h('h3', {}, 'Offer a trade'), soft('What you give is held until someone accepts or you cancel.'), form([field('You give', items('gi')), field('How many', number('gq', 1, 1, 999)), field('You want', items('wi')), field('How many', number('wq', 1, 1, 999))], d => act('offer', { give: { item: d.gi, qty: d.gq }, want: { item: d.wi, qty: d.wq } }), 'Post trade')],
    goals: () => {
      const key = h('div'), kind = select('kind', [['craft', 'Craft an item'], ['own', 'Hold an item'], ['stat', 'Reach a stat']], { onchange: () => set() });
      const set = () => key.replaceChildren(field(kind.value === 'stat' ? 'Which stat' : 'Which item', kind.value === 'stat' ? select('key', pairs(STATS)) : items('key'))); set();
      return [live(['market', 'players', 'me'], () => h('div.list', {}, S.market.quests.length ? S.market.quests.map(q => item(row(h('b', {}, q.title), q.won.includes(S.me.id) ? h('span', {}, 'Earned') : q.by !== S.me.id && btn('Claim', () => act('claim', { id: q.id }))), h('div', {}, q.kind === 'stat' ? `Reach ${STATS[q.key].name} ${q.n}` : `${q.kind === 'craft' ? 'Craft' : 'Hold'} ${q.n} ${itemName(q.key)}`, q.prize && q.prize.slots > 0 && `. Prize: ${lot(q.prize)}, ${q.prize.slots} left`), h('small.soft', {}, `Set by ${who(q.by)}. Earned by ${q.won.length}.`))) : soft('No achievements yet.'))),
        h('h3', {}, 'Set an achievement'), form([field('Title', input('title', { maxLength: 40 }), true), field('Goal', kind), key, field('Amount', number('n', 5, 1, 999)), ...prize()], d => act('quest', { ...d, prize: d.pi ? { item: d.pi, qty: d.pq, slots: d.ps } : null }), 'Publish achievement')];
    },
    events: () => [live(['market', 'players', 'me'], () => h('div.list', {}, S.market.events.length ? S.market.events.map(e => { const got = Object.values(e.given).reduce((a, b) => a + b, 0); const n = h('input', { type: 'number', min: 1, value: 1, style: 'width:70px', ariaLabel: 'Amount to give' }); return item(row(h('b', {}, e.title), h('span', {}, `${got} of ${e.goal}`)), h('div.stat', { style: 'grid-template-columns:1fr;margin:6px 0' }, h('div.track', {}, h('div.fill', { style: `width:${got / e.goal * 100}%` }))), h('small.soft', {}, e.open ? `${itemName(e.item)} for ${e.by}. ${Math.max(0, Math.ceil((e.ends - Date.now()) / 3600e3))} hours left.${e.prize ? ` Each giver gets ${lot(e.prize)}.` : ''}` : got >= e.goal ? 'Complete' : 'Ran out of time'), e.open && h('div', { style: 'display:flex;gap:6px;margin-top:6px' }, n, btn('Give', () => act('contribute', { id: e.id, n: n.valueAsNumber })))); }) : soft('No events yet.'))),
      h('h3', {}, 'Host an event'), soft('Everyone works toward one goal with a crafted item. If time runs out, gifts are returned.'), form([field('Title', input('title', { maxLength: 40 }), true), field('Crafted item', items('item', { only: 'made' })), field('Goal', number('goal', 20, 1, 9999)), field('Hours to run', number('hours', 24, 1, 336)), ...prize()], d => act('event', { ...d, prize: d.pi ? { item: d.pi, qty: d.pq, slots: d.ps } : null }), 'Start event')],
  })[k]())],

  Codex: () => [h('h2', {}, 'Codex'), soft('Every character and ability, sorted through five levels.'), seg({ character: 'Characters', ability: 'Abilities', add: 'Propose new' }, k => {
    if (k === 'add') {
      const kind = select('kind', [['character', 'Character'], ['ability', 'Ability']], { onchange: () => draw() }), rest = h('div.grid.wide');
      const draw = () => rest.replaceChildren(...cat.LEVEL_NAMES[kind.value].map((n, i) => field(`${i + 1}. ${n}`, input('p' + i, { maxLength: 32, list: i === 0 ? 'domains' : undefined }))), h('datalist', { id: 'domains' }, [...new Set(entries(kind.value).map(e => e.path[0]))].map(d => h('option', { value: d }))), field(kind.value === 'ability' ? 'Runs on' : 'Favours', select('stat', pairs(STATS))), kind.value === 'ability' ? field('Effect', select('effect', pairs(cat.EFFECTS))) : field('And', select('stat2', pairs(STATS)))); draw();
      return [soft('Any domain is allowed, including brand new ones. God or a catalog helper approves entries.'), form([field('Kind', kind, true), rest], d => act('propose', { ...d, path: [0, 1, 2, 3, 4].map(i => d['p' + i]) }), 'Send for approval'),
        live(['proposals', 'players'], () => h('div.list', {}, S.proposals.map(r => item(row(h('b', {}, r.entry.name), can('catalog') ? h('span', {}, btn('Approve', () => act('judge', { id: r.id, yes: true })), ' ', btn('Decline', () => act('judge', { id: r.id, yes: false }))) : h('small', {}, 'Waiting')), h('small.soft', {}, `${r.entry.path.slice(0, 4).join(' > ')}, from ${r.who}`)))))];
    }
    const out = h('div.list'); let last = null;
    return [drill(k, e => { const has = S.players.filter(p => k === 'ability' ? p.abilities.includes(e.id) : p.character === e.id).map(p => p.name); out.replaceChildren(k === 'ability' ? abilityCard(e) : h('div', {}, legendCard(e, last && last.id !== e.id ? last : null), soft(last && last.id !== e.id ? `Compared with ${last.name}. Pick another to compare again.` : 'Pick a second character to compare them.'), soft('One scale for everyone: ten points more is about twice as much, and an ordinary adult is 10.')), (k === 'character' && (last = e), null), soft(has.length ? `Held by ${has.join(', ')}.` : 'Nobody has this yet.')); }), out];
  })],

  Ranks: () => { let stat = 'strength', open = null; const el = h('div'); const draw = () => el.replaceChildren(h('div.seg', {}, STAT_IDS.map(s => h('button.small', { type: 'button', ...pressed(s === stat), onclick() { stat = s; draw(); } }, STATS[s].name))), soft(`${STATS[stat].blurb} To train it, ${STATS[stat].train}.`),
    live(['players'], () => { const l = [...S.players].sort((a, b) => statValue(b, stat) - statValue(a, stat)), top = Math.max(1, statValue(l[0], stat)); return h('div.list', {}, l.map((p, i) => item(h('div.stat', { style: 'grid-template-columns:130px 1fr 30px' }, h('span', {}, `${i + 1}. ${p.name}`), h('div.track', {}, h('div.fill', { style: `width:${statValue(p, stat) / top * 100}%` })), h('span', {}, statValue(p, stat))), row(h('small.soft', {}, `${findCharacter(p.character)?.name}, ${p.role}${p.god ? ', God' : ''}${p.online ? '' : ', away'}`), btn(open === p.id ? 'Hide' : 'All stats', () => { open = open === p.id ? null : p.id; draw(); })), open === p.id && [statBars(p, [stat]), h('p.soft', {}, `${p.soul?.talent.name}, ${p.soul?.tone} ${p.soul?.hz.toFixed(1)} Hz. Abilities: ${[...p.abilities, 'sig:' + p.id].map(a => findAbility(a)?.name).join(', ')}`)]))); })); draw(); return [h('h2', {}, 'Ranks'), soft("Everyone's stats are public."), el]; },

  God: () => {
    const g = h('div'), key = live(['world', 'players'], () => isGod() ? null : S.world.hasGod ? [h('h2', {}, 'God'), soft(`${S.players.find(p => p.god)?.name} is God of this world. Only God can grant powers.`), soft(`Your permissions: ${myself().grants.map(x => GRANTS[x]).join(', ') || 'none'}.`)] : [h('h2', {}, 'God'), soft('This world has no God yet. The key was printed where the server was started, and is in data/god.key.')]);
    const claim = form([field('God key', input('key', { type: 'text' }), true)], d => act('ascend', d), 'Become God');
    const law = (k, t, min, max, step, val) => field(t, h('input', { type: 'number', min, max, step, value: val(), onchange(e) { act('law', { k, v: e.target.valueAsNumber }); } }));
    const laws = () => [h('h3', {}, 'Laws of the world'), h('div.grid', { style: 'margin-top:8px' }, law('gravity', 'Gravity, in g', .1, 3, .01, () => +S.world.laws.gravity.toFixed(2)), law('day', 'Day length, seconds', 60, 86400, 1, () => S.world.laws.day), law('birth', 'Birth rate', 0, 5, .1, () => S.world.laws.birth), law('cap', 'Most beings at once', 0, 400, 1, () => S.world.laws.cap)),
      h('div.seg', {}, btn(S.world.laws.fate ? 'Stop yearly events' : 'Allow yearly events', () => act('law', { k: 'fate', v: !S.world.laws.fate })), btn('Freeze or resume time', () => act('law', { k: 'frozen', v: !S.world.laws.frozen })), btn('Dawn', () => act('time', { v: .02 })), btn('Noon', () => act('time', { v: .25 })), btn('Dusk', () => act('time', { v: .49 })), btn('Midnight', () => act('time', { v: .75 })))];
    const show = () => g.replaceChildren(...[isGod() ? [h('h2', {}, 'You are God'), form([field('World name', input('name', { maxLength: 32, value: S.world.name }), true)], d => act('rename', d), 'Rename'),
      live(['world'], () => { const w = S.world, ready = w.confirms.length >= w.needed; return item(h('b', {}, w.phase === 'creation' ? 'The world is waiting' : 'The world is awake'), h('div.soft', {}, w.phase === 'creation' ? `${w.earth && !w.years ? 'Everything here is our own world and our own past. When you awaken it, history leaves our path: the beings come alive, and each day becomes a year of the dream. ' : ''}${w.needed ? `${w.confirms.length} of ${w.needed} builders have confirmed.` : ''}` : 'Beings are living on their own.'), h('div.seg', {}, w.phase === 'creation' ? [h('button.main', { type: 'button', disabled: !ready, onclick: () => act('lock') }, 'Awaken the world'), !ready && btn('Awaken without waiting', () => confirm('Awaken the world before the builders have confirmed it?') && act('lock', { force: true }))] : btn('Reopen creation', () => confirm('Let everyone edit the world again?') && act('unlock')))); }), laws(),
      h('h3', {}, 'Players and permissions'), live(['players'], () => h('div.list', {}, S.players.filter(p => !p.god).length ? S.players.filter(p => !p.god).map(p => item(h('b', {}, p.name), h('div.seg', {}, Object.entries(GRANTS).map(([k, t]) => h('button.small', { type: 'button', ...pressed(p.grants.includes(k)), onclick: () => act('grant', { id: p.id, grant: k, on: !p.grants.includes(k) }) }, t))), row(btn(p.muted ? 'Unmute' : 'Mute', () => act('mute', { id: p.id, on: !p.muted })), btn('Release devices', () => act('release', { id: p.id })), btn(p.banned ? 'Let back in' : 'Remove', () => (p.banned || confirm(`Remove ${p.name} from this world?`)) && act('ban', { id: p.id, on: !p.banned }), p.banned ? 'button.small' : 'button.small.bad')))) : soft('Nobody else has joined yet.'))),
      h('h3', {}, 'Record of powers used'), live(['audit'], () => h('div.list', {}, [...S.audit].reverse().slice(0, 30).map(a => item(h('small', {}, `${new Date(a.at).toLocaleString()}: ${a.who}. ${a.m}.`)))))]
      : [!S.world.hasGod && claim, can('laws') && laws()]].flat(9).filter(Boolean));
    show(); let was = `${isGod()}${S.world.hasGod}${can('laws')}`; return [key, g, live(['players', 'world'], () => { const n = `${isGod()}${S.world.hasGod}${can('laws')}`; if (n !== was) { was = n; queueMicrotask(show); } return null; })];
  },
};
export const soulCard = p => { const t = soulText(p.soul); return item(h('div', {}, h('b', {}, 'Resonance: '), t.resonance), h('div', {}, h('b', {}, `Talent, ${p.soul.talent.name}: `), t.talent), h('small.soft', {}, 'When a player whose frequency harmonises with yours stands near, your abilities rise a tier.')); };
// A character's standing on the shared scale, with an optional second one beside it.
export function legendCard(c, other) {
  const l = c.legend; if (!l) return null; const o = other?.legend;
  return item(h('b', {}, c.name), h('div.soft', {}, `${rankOf(l)}, might ${might(l)}. ${LIMITS[l.kind][1]}.`), h('div', {}, l.why), h('div.stack', { style: 'gap:4px;margin-top:8px' }, legendStats.map(s => h('div.stat', { title: STATS[s].blurb, style: o ? 'grid-template-columns:92px 1fr 62px' : '' }, h('span', {}, STATS[s].name), h('div', {}, h('div.track', { style: 'height:8px' }, h('div.fill', { style: `width:${l.stats[s]}%;background:var(--sun)` })), o && h('div.track', { style: 'height:8px;margin-top:2px' }, h('div.fill', { style: `width:${o.stats[s]}%` }))), h('span', {}, o ? `${l.stats[s]} | ${o.stats[s]}` : l.stats[s])))), o && h('div', { style: 'margin-top:8px' }, h('b', { style: 'color:var(--mint)' }, other.name), h('div.soft', {}, `${rankOf(o)}, might ${might(o)}.`), o.why));
}
const prize = () => [field('Prize from your bag', items('pi', { none: 'No prize' }), true), field('Each winner gets', number('pq', 1, 1, 99)), field('Number of winners', number('ps', 1, 1, 50))];
