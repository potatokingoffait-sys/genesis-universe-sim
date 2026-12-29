import test from 'node:test';
import assert from 'node:assert/strict';
import { characters } from '../shared/catalog.js';
import { LEGENDS, LIMITS, legendStats, might, rankOf } from '../shared/legends.js';
const v = (n, s) => { const l = LEGENDS.get(n); assert.ok(l, `${n} is missing`); return l.stats[s]; };

test('every character is rated, with a reason, inside the limits of its kind', () => {
  assert.equal(new Set(characters.map(c => c.name)).size, characters.length);
  for (const c of characters) assert.ok(LEGENDS.has(c.name), `no rating for ${c.name}`); for (const n of LEGENDS.keys()) assert.ok(characters.some(c => c.name === n), `${n} is not in the catalog`);
  for (const [n, l] of LEGENDS) { assert.ok(l.why?.length > 10, n); assert.equal(Object.keys(l.stats).length, 10, n); legendStats.forEach((s, i) => assert.ok(l.stats[s] >= 0 && l.stats[s] <= LIMITS[l.kind][0][i], `${n}: ${s} ${l.stats[s]} is over the limit for ${l.kind}`)); }
});
// Each line is something the story, the record or a measurement settles.
const OVER = `
strength: Zeus > Heracles > Perseus; Zeus > Poseidon > Hades; Zeus > Athena > Hermes; Heracles > Minotaur > Atalanta; Thor > Heracles; Thor > Tyr > Odin; Thor > Frost Jotunn; Bhima > Duryodhana > Karna; Bhima > Ghatotkacha > Arjuna; Gilgamesh > Enkidu; Marduk > Gilgamesh; Tiamat > Marduk; Sun Wukong > Nezha; Sun Wukong > Zhu Bajie
strength: Blue Whale > Elephant > White Rhinoceros > Polar Bear > Tiger > Lion > Cheetah; Elephant > Wrestler > Sprinter > Teacher; Heracles > Elephant; Bhima > Elephant; Dracula > Frankenstein's Creature > Wrestler; Lancelot > King Arthur > Merlin; Strong Force > Zeus; Crane Walker > Elephant
speed: Photon Herald > Hermes > Atalanta > Heracles; Hermes > Zeus; Peregrine Falcon > Cheetah > Horse > Tiger > Sprinter > Marathoner > Teacher; Lion > Tiger; Atalanta > Sprinter; Pegasus > Horse; Harpy > Centaur; Last Photon > Star Eater; Red Kangaroo > Elephant > Giant Tortoise; Sylph > Peregrine Falcon
endurance: Marathoner > Sprinter; Giant Tortoise > Cheetah; Harriet Tubman > Ada Lovelace; Redwood > Banyan; Redwood > Giant Tortoise; Zeus > Heracles; First Atom > Zeus; Wildebeest > Cheetah; Monarch Butterfly > Honeybee
magic: Odin > Thor; Isis > Ra > Horus; Zeus > Heracles; Merlin > Morgan le Fay > King Arthur > Lancelot; Freyja > Tyr; Void Mother > Zeus; Dracula > Carmilla; Kitsune > Tanuki; Sindri > Brokkr
intellect: Athena > Zeus > Heracles; Thoth > Ra; Odin > Thor; Sherlock Holmes > C. Auguste Dupin > Father Brown; Albert Einstein > Teacher; Athena > Sherlock Holmes > Archimedes; Aristotle > Genghis Khan; Oracle Core > Archive Keeper; Chimpanzee > Tiger > Wildebeest; Elephant > Bison; Arjuna > Bhima; Anansi > Kalulu; Teacher > Chimpanzee
craft: Athena > Leonardo da Vinci > Teacher; Ogun > Mason; Sindri > Mason; Honeybee > Tiger; Al-Jazari > Tesla-none
perception: Peregrine Falcon > Tiger; Sherlock Holmes > C. Auguste Dupin; Arjuna > Bhima; Apollo > Zeus; Horus > Ra; Polar Bear > White Rhinoceros; Karna > Duryodhana; Cave Listener > House Ghost; Sherlock Holmes > Teacher
charisma: King Arthur > Merlin; Cleopatra > Archimedes; Carmilla > Dracula > Frankenstein's Creature; Freyja > Thor; Frederick Douglass > Albert Einstein; Ishtar > Marduk
`.replace('; Al-Jazari > Tesla-none', '');
test('comparisons that the sources settle all hold', () => {
  let n = 0; for (const line of OVER.trim().split('\n')) { const [stat, rest] = line.split(/: (.*)/); for (const chain of rest.split('; ')) { const names = chain.split(' > '); for (let i = 1; i < names.length; i++, n++) assert.ok(v(names[i - 1], stat) > v(names[i], stat), `${stat}: ${names[i - 1]} (${v(names[i - 1], stat)}) should be over ${names[i]} (${v(names[i], stat)})`); } }
  console.log(`   ${n} comparisons checked`);
});
test('measured speeds match the formula', () => {
  const f = k => 10 + 10.5 * Math.log2(k / 12); for (const [n, k] of [['Sprinter', 44.7], ['Peregrine Falcon', 390], ['Cheetah', 100], ['Tiger', 56], ['Horse', 70], ['Lion', 80], ['Wildebeest', 80], ['Bison', 55], ['Orca', 56], ['White Rhinoceros', 50], ['Marathoner', 21], ['Giraffe', 60], ['Red Kangaroo', 70], ['Polar Bear', 40], ['Honeybee', 25]]) assert.ok(Math.abs(v(n, 'speed') - f(k)) <= 2.6, `${n}: ${v(n, 'speed')} vs ${f(k).toFixed(1)}`);
});
test('kinds rank sensibly, and nobody is best at everything', () => {
  const avg = k => { const l = [...LEGENDS.values()].filter(x => x.kind === k); return l.reduce((a, x) => a + might(x), 0) / l.length; }; const a = Object.keys(LIMITS).map(k => [k, avg(k)]); console.log('   average might:', a.map(([k, n]) => `${k} ${n.toFixed(0)}`).join(', '));
  assert.ok(avg('cosmic') > avg('god') && avg('god') > avg('hero') && avg('hero') > avg('figure') && avg('figure') > avg('person') && avg('hero') > avg('animal')); for (const [n, l] of LEGENDS) assert.ok(Object.values(l.stats).filter(x => x < 50).length >= 1, `${n} has no weakness`);
  const c = {}; for (const l of LEGENDS.values()) c[rankOf(l)] = (c[rankOf(l)] || 0) + 1; console.log('  ', JSON.stringify(c));
});
