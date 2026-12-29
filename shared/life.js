// Words shared by the living world and the panels that describe it.
export const DIETS = { light: 'Plants and sunlight', dark: 'The night', mineral: 'Glowing things', hunt: 'Other beings', awe: 'Players nearby' };
export const MOTIONS = { walk: 'Walks', float: 'Floats', fly: 'Flies', swim: 'Swims', phase: 'Passes through walls' };
export const TEMPERS = { wander: 'Wanders', herd: 'Keeps with its kind', haunt: 'Stays in one place', guard: 'Guards its home' };
export const SHAPES = {
  humanoid: 'Humanoid', beast: 'Horned beast', wisp: 'Wisp', machine: 'Machine', orb: 'Orb', serpent: 'Snake', dragon: 'Dragon', cat: 'Tiger or big cat', lion: 'Lion', cheetah: 'Spotted cat', wolf: 'Wolf or fox', bear: 'Bear', panda: 'Panda',
  tusker: 'Elephant', horse: 'Horse', deer: 'Deer', giraffe: 'Giraffe', rhino: 'Rhinoceros', camel: 'Camel', ape: 'Ape', kangaroo: 'Kangaroo', rabbit: 'Rabbit', croc: 'Crocodile', tortoise: 'Tortoise or turtle', frog: 'Frog',
  bird: 'Bird', eagle: 'Eagle', penguin: 'Penguin', peacock: 'Peacock', fish: 'Whale or dolphin', shark: 'Shark', octopus: 'Octopus', bee: 'Bee', butterfly: 'Butterfly',
};
export const GENES = ['speed', 'size', 'senses', 'thrift', 'paleness'];
const MORE = [['faster', 'slower'], ['larger', 'smaller'], ['sharper-sensed', 'duller-sensed'], ['hardier', 'hungrier'], ['paler', 'darker']];
/** Plain words for how far a kind has drifted from its ancestors. */
export const drift = (now, first) => now.map((v, i) => { const d = i === 4 ? v - first[i] : v / first[i] - 1; return [Math.abs(d), `${Math.round(Math.abs(d) * 100)}% ${MORE[i][d > 0 ? 0 : 1]}`]; }).filter(([d]) => d >= 0.05).sort((a, b) => b[0] - a[0]).map(e => e[1]);
export const lightness = hex => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) / 255; };
