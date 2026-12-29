// What makes each player one of a kind: resonance, talent, signature ability, and a personal tuning of every ability.
import { STATS, STAT_IDS } from './stats.js';
import { EFFECTS } from './catalog.js';

export const TONES = ['Ember', 'Tide', 'Thunder', 'Moss', 'Glass', 'Iron', 'Saffron', 'Indigo', 'Marrow', 'Amber', 'Frost', 'Monsoon', 'Quartz', 'Cedar', 'Eclipse', 'Copper', 'Lotus', 'Obsidian', 'Aurora', 'Salt', 'Jade', 'Comet', 'Velvet', 'Dune'];
const MANNER = ['Patient', 'Restless', 'Hidden', 'Laughing', 'Unbroken', 'Wandering', 'Silver', 'Hungry', 'Quiet', 'Burning', 'Gentle', 'Crooked', 'Radiant', 'Stubborn', 'Dreaming', 'Sudden', 'Ancient', 'Borrowed', 'Fearless', 'Tidal', 'Hollow', 'Golden', 'Listening', 'Thirteenth'];
const CALLING = ['Hand', 'Eye', 'Tongue', 'Step', 'Heart', 'Shadow', 'Breath', 'Memory', 'Compass', 'Loom', 'Anvil', 'Lantern', 'Root', 'Mirror', 'Drum', 'Feather', 'Key', 'Storm', 'Seed', 'Star'];
const DEED = ['Awakening', 'Requiem', 'Descent', 'Bloom', 'Verdict', 'Covenant', 'Mirage', 'Ascent', 'Echo', 'Tempest', 'Vigil', 'Paradox', 'Harvest', 'Genesis', 'Lullaby', 'Fracture', 'Procession', 'Horizon', 'Hymn', 'Gambit'];
const HOURS = ['dawn', 'midday', 'dusk', 'midnight'];
export const hourOf = t => HOURS[Math.floor(((t + 0.125) % 1) * 4)];

// Two players resonate when their frequencies form a simple musical ratio.
const RATIOS = [[2, 1, 'octave'], [3, 2, 'fifth'], [4, 3, 'fourth'], [5, 4, 'third']];
export function harmony(a, b) {
  const hi = Math.max(a, b), lo = Math.min(a, b);
  for (const [p, q, name] of RATIOS) if (Math.abs(hi / lo / (p / q) - 1) < 0.015) return name;
  return null;
}

/** Draws everything for a new player. `others` are the players who already exist; nothing drawn here repeats theirs. */
export function drawSoul(r, id, others, abilityIds) {
  const pick = l => l[Math.floor(r() * l.length)], used = f => new Set(others.map(f)), unique = (make, taken) => { let v; do v = make(); while (taken.has(v)); return v; };
  const tone = pick(TONES), hz = unique(() => Math.round((100 + r() * 899.9) * 10) / 10, used(o => o.soul?.hz));
  const talent = unique(() => `${pick(MANNER)} ${pick(CALLING)}`, used(o => o.soul?.talent.name)), fast = pick(STAT_IDS), second = pick(STAT_IDS.filter(s => s !== fast));
  const effects = Object.keys(EFFECTS), e1 = pick(effects), e2 = pick(effects.filter(e => e !== e1)), sig = unique(() => `${pick(MANNER)} ${pick(TONES)} ${pick(DEED)}`, used(o => o.soul?.signature.name));
  const tune = {}; for (const a of [...abilityIds, 'sig:' + id]) tune[a] = { reach: Math.round(80 + r() * 45), lasts: Math.round(80 + r() * 45), rest: Math.round(80 + r() * 35) };
  return { tone, hz, hour: pick(HOURS), talent: { name: talent, fast, by: Math.round(20 + r() * 30), second, also: Math.round(8 + r() * 12) },
    signature: { id: 'sig:' + id, kind: 'ability', name: sig, path: ['Singular', `${tone} Resonance`, EFFECTS[e1].name, EFFECTS[e2].name, sig], stat: pick(STAT_IDS), effect: e1, effect2: e2, discipline: sig }, tune };
}
export const soulText = s => ({ resonance: `${s.tone}, ${s.hz.toFixed(1)} Hz. Strongest at ${s.hour}.`, talent: `Learns ${STATS[s.talent.fast].name} ${s.talent.by}% faster and ${STATS[s.talent.second].name} ${s.talent.also}% faster.` });

/** Four abilities from four domains. Prefers ones nobody holds, and never shares more than one with any other player while that is possible. */
export function dealAbilities(r, pool, others) {
  const held = new Map(); for (const o of others) for (const a of o.abilities) held.set(a, (held.get(a) || 0) + 1);
  let best = null;
  for (let t = 0; t < 400; t++) {
    const domains = [...new Set(pool.map(a => a.path[0]))], got = [];
    while (got.length < 4 && domains.length) {
      const d = domains.splice(Math.floor(r() * domains.length), 1)[0], inD = pool.filter(a => a.path[0] === d), low = Math.min(...inD.map(a => held.get(a.id) || 0)), rare = t < 40 ? inD.filter(a => (held.get(a.id) || 0) === low) : inD;
      got.push(rare[Math.floor(r() * rare.length)].id);
    }
    const shared = Math.max(0, ...others.map(o => o.abilities.filter(a => got.includes(a)).length)), total = got.reduce((n, a) => n + (held.get(a) || 0), 0);
    if (shared < 4 && (!best || shared < best.shared || (shared === best.shared && total < best.total))) best = { got, shared, total };
    if (best && best.shared === 0) break; if (best && t > 60 && best.shared <= 1) break;
  }
  return best.got;
}
