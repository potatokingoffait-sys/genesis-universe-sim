// The ten public stat categories, how they level, and the "what should I grow?" guide.
export const STATS = {
  strength:   { name: 'Strength',   blurb: 'Harvest yield and striking power.',        train: 'harvest and use strike abilities' },
  speed:      { name: 'Speed',      blurb: 'Dashes and movement abilities.',           train: 'travel on foot and use dash abilities' },
  endurance:  { name: 'Endurance',  blurb: 'Long journeys and gathering abilities.',   train: 'travel on foot and harvest' },
  magic:      { name: 'Magic',      blurb: 'Arcane and elemental abilities.',          train: 'use magic abilities and craft with magic disciplines' },
  intellect:  { name: 'Intellect',  blurb: 'Forging elements and analytic abilities.', train: 'forge new elements and build planets' },
  spirit:     { name: 'Spirit',     blurb: 'Communing with beings and calming them.',  train: 'commune with beings' },
  tech:       { name: 'Tech',       blurb: 'Machines, circuits and devices.',          train: 'use tech abilities and craft with tech disciplines' },
  craft:      { name: 'Craft',      blurb: 'Making items; higher recipes need it.',    train: 'craft items' },
  charisma:   { name: 'Charisma',   blurb: 'Trade, leadership and shared goals.',      train: 'complete trades and give to community events' },
  perception: { name: 'Perception', blurb: 'Seeing what is hidden.',                   train: 'use sight abilities and commune with beings' },
};
export const STAT_IDS = Object.keys(STATS);

// Every level costs a little more than the last: level n needs 10·n² XP in total.
export const gained = xp => Math.floor(Math.sqrt((xp || 0) / 10));
export const statValue = (p, s) => (p.base[s] || 0) + gained(p.xp[s]);
export const xpToNext = (p, s) => { const g = gained(p.xp[s]) + 1; return Math.ceil(10 * g * g - (p.xp[s] || 0)); };
// An ability has five power tiers, read off its governing stat.
export const tierOf = v => Math.max(1, Math.min(5, 1 + Math.floor(v / 8)));
export const nextTierAt = v => (tierOf(v) >= 5 ? null : tierOf(v) * 8);

export const ROLES = {
  Builder:    ['craft', 'endurance'],
  Explorer:   ['speed', 'perception'],
  Warden:     ['strength', 'spirit'],
  Mystic:     ['magic', 'spirit'],
  Engineer:   ['tech', 'intellect'],
  Trader:     ['charisma', 'craft'],
  Scholar:    ['intellect', 'perception'],
  Champion:   ['strength', 'speed'],
};

// Ranks which stat to grow next. `abilities` are resolved catalog entries.
export function guide(p, abilities, designs = []) {
  const focus = ROLES[p.role] || [];
  return STAT_IDS.map(s => {
    const v = statValue(p, s), need = xpToNext(p, s), next = nextTierAt(v);
    const mine = abilities.filter(a => a.stat === s);
    const blocked = designs.filter(d => d.stat === s && d.min > v && abilities.some(a => a.discipline === d.discipline));
    let score = 0; const why = [];
    if (mine.length && next) {
      score += mine.length * 30 + Math.max(0, 16 - 2 * (next - v));
      why.push(`${mine.map(a => a.name).join(' and ')} ${mine.length > 1 ? 'run' : 'runs'} on it and ${mine.length > 1 ? 'reach' : 'reaches'} tier ${tierOf(v) + 1} at ${next}`);
    }
    if (focus.includes(s)) { score += 18; why.push(`it is a core stat for a ${p.role}`); }
    if (blocked.length) {
      const b = blocked.sort((a, z) => a.min - z.min)[0];
      score += 20; why.push(`crafting ${b.name} needs ${b.min}`);
    }
    score += Math.max(0, 8 - need / 20);
    return { stat: s, value: v, need, score, why, train: STATS[s].train };
  }).sort((a, b) => b.score - a.score);
}
