// When the catalog runs low, the world dreams up new beings. Each has an origin, a rating on the same scale as
// everyone else, and a name nobody has had. The rating is held inside the limits of its kind.
import { makeEntry, characters } from '../shared/catalog.js';
import { LIMITS, LEGENDS, legendStats as S, might } from '../shared/legends.js';

const REALMS = {
  'Storm-born': ['spirit', ['speed', 'magic'], ['lightning struck the same tree nine times', 'two storms met over an empty sea']], 'Stone-born': ['spirit', ['strength', 'endurance'], ['a mountain finished a thought', 'a quarry was left open to the moon']],
  'Tide-born': ['spirit', ['spirit', 'endurance'], ['the tide forgot to go out', 'a drowned bell rang by itself']], 'Dream-born': ['hero', ['magic', 'charisma'], ['a hundred sleepers shared one dream', 'someone woke up and the dream did not end']],
  'Star-born': ['hero', ['intellect', 'magic'], ['a meteor cooled in the shape of a hand', 'a star was named after nobody']], 'Machine-born': ['machine', ['tech', 'perception'], ['a broken clock was mended with the wrong parts', 'a signal answered itself']],
  'Song-born': ['hero', ['charisma', 'spirit'], ['a lullaby was sung with no child in the room', 'the last speaker of a language sang it once more']], 'Ash-born': ['hero', ['endurance', 'strength'], ['a library burned and one page refused', 'a forge was lit from a funeral']],
  'Root-born': ['spirit', ['craft', 'perception'], ['a seed grew in a footprint', 'a forest closed over a road']], 'Shadow-born': ['hero', ['perception', 'speed'], ['an eclipse lasted a moment too long', 'a lantern went out and its shadow stayed']],
};
const CALLINGS = { Wardens: 'endurance', Wanderers: 'speed', Makers: 'craft', Tricksters: 'intellect', Healers: 'spirit', Hunters: 'perception', Champions: 'strength', Voices: 'charisma' };
const MOODS = ['Gentle', 'Fierce', 'Strange', 'Patient', 'Proud'], A = ['Va', 'Oru', 'Ny', 'Kes', 'Tal', 'Ishi', 'Mor', 'Ela', 'Zu', 'Bre', 'Ano', 'Sai', 'Thu', 'Ri', 'Hal', 'Ume', 'Dor', 'Ily', 'Qua', 'Pel'], B = ['ra', 'min', 'do', 'vael', 'sh', 'ri', 'lok', 'na', 'thu', 'mei', 'zan', 'ora', 'ki', 'lu', 'ben', 'ga'], C = ['th', 'a', 'on', 'is', 'el', 'u', 'ar', 'en', 'i', 'os', 'yn', 'eth'];

export function makeBeing(r, taken, year = 0) {
  const pick = l => l[Math.floor(r() * l.length)], realm = pick(Object.keys(REALMS)), [kind, gifts, births] = REALMS[realm], calling = pick(Object.keys(CALLINGS)), mood = pick(MOODS), cap = LIMITS[kind][0];
  let name; do name = pick(A) + (r() < 0.6 ? pick(B) : '') + pick(B) + pick(C); while (taken.has(name.toLowerCase())); taken.add(name.toLowerCase());
  const stats = Object.fromEntries(S.map((s, i) => [s, Math.round(cap[i] * (0.3 + r() * 0.3))])); for (const s of [...gifts, CALLINGS[calling]]) { const i = S.indexOf(s); stats[s] = Math.min(cap[i] - 2, Math.round(stats[s] + cap[i] * (0.22 + r() * 0.16))); }
  const weak = pick(S.filter(s => !gifts.includes(s) && s !== CALLINGS[calling])); stats[weak] = Math.round(stats[weak] * 0.45);
  while (might({ stats }) > 62) for (const s of S) stats[s] = Math.floor(stats[s] * 0.96);   // new legends start below the old ones
  const top = Object.entries(stats).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]), peer = [...LEGENDS].filter(([, l]) => l.kind === kind).sort((a, b) => Math.abs(a[1].stats[top[0]] - stats[top[0]]) - Math.abs(b[1].stats[top[0]] - stats[top[0]]))[0][0];
  const entry = makeEntry('character', ['Newborn', realm, calling, mood, name], `${top[0]},${top[1]}`);
  entry.legend = { kind, stats, top, why: `Born ${year ? `in year ${year} of the dream` : 'before the dawn'}, when ${pick(births)}. Gifted in ${top.join(' and ')}, close to ${peer} there, and weak in ${weak}.` }; entry.favours = top; entry.newborn = true;
  return entry;
}
export const allNames = custom => new Set([...characters, ...custom].map(c => c.name.toLowerCase()));
