// Five-level catalog. Every character and ability lives at Domain > Realm > Class > Archetype > Form.
// Line format: indentation gives the level; the last level is a comma list after a colon.
// "@a,b" on a class sets its favoured stats; "@stat/effect" on an ability discipline sets how it plays.
// Real people here are historical. Fiction uses public-domain works and original archetypes.
// To add more, add lines, or propose entries in the game and let God approve them.

const CHARACTERS = `
Sacred & Mythic
 South Asian
  Epic Heroes @strength,charisma
   Archers: Arjuna, Karna, Ekalavya
   Mace Bearers: Bhima, Duryodhana, Ghatotkacha
  Wondrous Beings @spirit,magic
   Celestial Folk: Apsara, Gandharva, Yaksha
   Serpents and Birds: Naga, Garuda-kin, Jatayu
 Greek and Roman
  Heroes @strength,endurance
   Monster Slayers: Heracles, Perseus, Atalanta
   Voyagers: Odysseus, Jason, Aeneas
  Olympians @magic,charisma
   Rulers: Zeus, Poseidon, Hades
   Wits and Messengers: Athena, Hermes, Apollo
  Creatures @strength,perception
   Hybrids: Centaur, Minotaur, Sphinx
   Winged: Pegasus, Harpy, Griffin
 Norse
  Gods @strength,magic
   Aesir: Odin, Thor, Tyr
   Vanir: Freyja, Njord, Freyr
  Otherfolk @craft,endurance
   Makers: Brokkr, Sindri, Dvalin
   Giants: Frost Jotunn, Fire Jotunn, Skadi
 Egyptian
  Gods @magic,spirit
   Sun and Dead: Ra, Anubis, Sekhmet
   Mind and Magic: Thoth, Isis, Horus
 Mesopotamian
  Epic of Uruk @strength,endurance
   Friends and Foes: Gilgamesh, Enkidu, Humbaba
   Great Powers: Tiamat, Marduk, Ishtar
 African
  Orisha and Ancestors @spirit,charisma
   Storm and Iron: Shango, Oya, Ogun
   Water and Earth: Yemoja, Oshun, Asase Yaa
  Tricksters @intellect,charisma
   Spider Kin: Anansi, Weaver Child, Web Judge
   Hare Kin: Kalulu, Zomo, Sungura
 East Asian
  Shape-Changers @magic,perception
   Fox Kin: Kitsune, Huli Jing, Gumiho
   Household Spirits: Tanuki, Zashiki-warashi, Dokkaebi
  Immortals @spirit,endurance
   Pilgrims: Sun Wukong, Nezha, Zhu Bajie
   Dragons: Azure Dragon, River Dragon, Cloud Dragon
 Americas and Oceania
  World Shapers @magic,craft
   Sky Beings: Quetzalcoatl, Thunderbird, Inti
   Island Heroes: Maui, Pele, Tangaroa
Spirits & Afterlife
 Ghosts
  Bound @spirit,perception
   To a Place: House Ghost, Bridge Ghost, Battlefield Shade
   To a Thing: Mirror Ghost, Clock Ghost, Lantern Ghost
  Restless @speed,spirit
   Loud: Poltergeist, Banshee, Wailing Rider
   Silent: Grey Lady, Pale Child, Fog Walker
 Nature Spirits
  Land @endurance,spirit
   Forest: Dryad, Leshy, Moss Elder
   Stone: Mountain Heart, Cave Listener, Dust Djinn
  Water and Sky @magic,speed
   Water: Naiad, Selkie, Tide Caller
   Air: Sylph, Storm Wisp, Ember Wisp
Historical
 Ancient
  Rulers @charisma,intellect
   Empire Builders: Ashoka, Cyrus, Cleopatra
   Lawgivers: Hammurabi, Solon, Hatshepsut
  Thinkers @intellect,perception
   Natural Philosophers: Aryabhata, Hypatia, Archimedes
   Teachers of Statecraft: Chanakya, Sun Tzu, Aristotle
 Medieval and Renaissance
  Makers @craft,intellect
   Artist Engineers: Leonardo da Vinci, Al-Jazari, Brunelleschi
   Explorers: Ibn Battuta, Zheng He, Marco Polo
  Commanders @strength,charisma
   Defenders: Joan of Arc, Saladin, Tomoe Gozen
   Strategists: Shivaji, Yi Sun-sin, Genghis Khan
 Modern
  Scientists @intellect,tech
   Physicists: Marie Curie, C. V. Raman, Albert Einstein
   Inventors: Nikola Tesla, Ada Lovelace, J. C. Bose
  Freedom Fighters @charisma,endurance
   Uprising: Rani Lakshmibai, Harriet Tubman, Toussaint Louverture
   Reform: Savitribai Phule, Frederick Douglass, Sojourner Truth
Fictional
 Classic Literature
  Investigators @perception,intellect
   Detectives: Sherlock Holmes, C. Auguste Dupin, Father Brown
   Scholars of the Strange: Van Helsing, Dr Jekyll, Time Traveller
  Outsiders @strength,spirit
   Created Beings: Frankenstein's Creature, Pinocchio, The Invisible Man
   Night Kin: Dracula, Carmilla, The Wolf of the Steppe
  Adventurers @speed,charisma
   Outlaws: Robin Hood, Zorro-style Masked Rider, The Scarlet Pimpernel
   Voyagers: Captain Nemo, Sinbad, Phileas Fogg
  Arthurian @charisma,magic
   Court: King Arthur, Lancelot, Guinevere
   Enchanted: Merlin, Morgan le Fay, The Green Knight
 Original Fantasy
  Magic Users @magic,intellect
   Wizards: Rune Archivist, Star Mage, Hedge Wizard
   Witches: Bone Witch, Orchard Witch, Salt Witch
  Warriors @strength,endurance
   Knights: Thorn Knight, Glass Paladin, Oathless Knight
   Beast Riders: Wyvern Rider, Moose Rider, Mantis Rider
 Original Superhuman
  Powered @strength,speed
   Kinetic: Gravity Runner, Shockwave, Impact Monk
   Mental: Memory Diver, Dream Architect, Echo Mind
  Masked @tech,perception
   Gadgeteers: Night Tinkerer, Magnet Baron, Clockwork Vigilante
   Shadows: Roofline, Silent Verdict, Smoke Double
Real World
 Professions
  Care and Knowledge @intellect,charisma
   Health: Surgeon, Midwife, Field Medic
   Learning: Teacher, Archaeologist, Astronomer
  Hands and Tools @craft,endurance
   Builders: Mason, Carpenter, Welder
   Growers: Farmer, Beekeeper, Fisher
  Courage @endurance,speed
   Rescue: Firefighter, Mountain Rescuer, Lifeguard
   Extremes: Astronaut, Deep Diver, Test Pilot
 Living Things
  Animals @speed,perception
   Hunters: Tiger, Orca, Peregrine Falcon
   Herds: Elephant, Wildebeest, Bison
   Great Beasts: Lion, Polar Bear, White Rhinoceros
   Giants: Blue Whale, Giraffe, Saltwater Crocodile
   Quick Ones: Cheetah, Horse, Red Kangaroo
   Clever Ones: Chimpanzee, Octopus, Raven
   Small Wonders: Honeybee, Monarch Butterfly, Poison Dart Frog
   Old Ones: Giant Tortoise, Great White Shark, King Cobra
  Plants and Fungi @endurance,spirit
   Trees: Banyan, Redwood, Baobab
   Networks: Mycelium, Mangrove, Kelp Forest
 Arts and Sport
  Performers @charisma,craft
   Musicians: Tabla Player, Violinist, Drummer
   Storytellers: Griot, Puppeteer, Kathakali Dancer
  Athletes @speed,strength
   Track: Sprinter, Marathoner, High Jumper
   Combat: Wrestler, Fencer, Kalaripayattu Master
Machines & Synthetic
 Robots
  Workers @tech,craft
   Constructors: Crane Walker, Brick Printer, Weld Spider
   Caretakers: Garden Drone, Nurse Unit, Archive Keeper
  Guardians @tech,strength
   Sentinels: Gate Golem, Patrol Walker, Shield Pylon
   Hunters: Tracker Drone, Net Caster, Rail Hound
 Minds
  Networked @intellect,tech
   Swarm: Nanite Cloud, Drone Hive, Packet Ghost
   Singular: Ship Mind, City Mind, Oracle Core
  Hybrid @tech,endurance
   Cyborgs: Chrome Diver, Neural Pilot, Rebuilt Soldier
   Bio-machines: Vat Beast, Coral Computer, Spore Engine
Cosmic & Alien
 Lifeforms
  Carbon @perception,endurance
   Social: Hive Envoy, Choir Mammal, Spore Trader
   Solitary: Ice Burrower, Cloud Grazer, Vacuum Hunter
  Other Chemistry @magic,tech
   Crystal: Silicon Monk, Quartz Singer, Prism Hatchling
   Plasma: Corona Dancer, Flare Seed, Magnetar Child
 Entities
  Vast @magic,spirit
   Living Bodies: Planet Mind, Star Eater, Nebula Shepherd
   Concepts: Gravity Itself, Last Photon, Keeper of Entropy
  Travellers @speed,intellect
   Between Stars: Comet Nomad, Solar Sailor, Generation Captain
   Between Worlds: Rift Walker, Timeline Clerk, Mirror Twin
Elemental & Primordial
 Classical
  Fire and Air @magic,speed
   Fire: Salamander, Ash Prince, Forge Flame
   Air: Zephyr, Cyclone, Thin Air
  Earth and Water @endurance,strength
   Earth: Clay Golem, Basalt Titan, Root King
   Water: Undine, Glacier, Deep Current
 Fundamental
  Forces @intellect,magic
   Binding: Strong Force, Gluon Smith, Nucleus Warden
   Reaching: Photon Herald, Gravity Weaver, Neutrino Drifter
  Beginnings @spirit,magic
   Order: First Light, First Atom, First Cell
   Chaos: Void Mother, Entropy Child, Quantum Foam
`;

const ABILITIES = `
Body
 Might @strength/strike
  Impact
   Fists: Mountain Punch, Rolling Thunder Fist
   Ground: Quake Stomp, Faultline Kick
  Hold
   Grapple: Titan Grip, Python Lock
   Lift: Boulder Heave, Atlas Stance
 Swiftness @speed/dash
  Burst
   Ground: Falcon Sprint, Blink Step
   Air: Air Skate, Slipstream
  Flow
   Dodge: Water Weave, After-Image
   Chain: Wall Run, Relay Rhythm
 Stamina @endurance/gather
  Labour
   Earth: Tireless Pick, Deep Quarry
   Harvest: Double Sheaf, Long Season
  Survival
   Heat and Cold: Desert Lungs, Glacier Blood
   Hunger: Camel Reserve, Slow Heart
 Acrobatics @speed/leap
  Height
   Spring: Moon Leap, Grasshopper Legs
   Vault: Pole Star Vault, Rooftop Kick
  Balance
   Perch: Crane Balance, Knife-Edge Walk
   Fall: Cat Landing, Feather Roll
Arcane
 Pyromancy @magic/strike
  Flame
   Thrown: Fireball, Comet Ember
   Held: Burning Blade, Candle Whip
  Heat
   Melt: Glass Breath, Lava Palm
   Glow: Kiln Aura, Sunspot
 Aeromancy @magic/glide
  Wind
   Carry: Kite Body, Updraft
   Push: Gale Palm, Storm Door
  Weather
   Cloud: Cloud Step, Fog Cloak
   Lightning: Static Wings, Arc Ride
 Illusion @perception/light
  Radiance
   Lamp: Will-o-Lamp, Star in Hand
   Colour: Aurora Veil, Prism Trick
  Deceit @perception/calm
   Double: Mirror Self, False Footsteps
   Vanish: Blind Spot, Paper Shadow
 Enchantment @craft/insight
  Runes
   Carved: Rune of Doubling, Oath Mark
   Woven: Thread Charm, Moon Stitch
  Alchemy
   Brew: Second Batch, Philosopher's Pinch
   Transmute: Lead Memory, Golden Error
Spirit World
 Communion @spirit/calm
  Voice
   Song: Lullaby for Ghosts, River Hymn
   Prayer: Quiet Bell, Incense Path
  Bond
   Pact: Wolf Promise, Machine Handshake
   Ancestors: Grandmother's Name, Council of Nine
 Vitality @spirit/vigor
  Healing
   Touch: Warm Hands, Mending Light
   Herbal: Neem Breath, Tulsi Circle
  Growth
   Plant: Spring Pulse, Root Gift
   Beast: Pack Heart, Second Wind
 Seership @perception/sight
  Far Sight
   Eyes: Eagle Eye, Third Eye
   Dreams: Dream Map, Tomorrow's Echo
  Hidden Things
   Ghosts: Veil Glance, Bone Whisper
   Living: Heartbeat Sense, Scent Trail
Science & Machine
 Robotics @tech/gather
  Drones
   Mining: Ore Drone, Rock Hopper
   Hauling: Pack Mule Bot, Sky Crane
  Exosuits
   Frame: Load Frame, Hydraulic Arms
   Armour: Reactor Plate, Ceramic Shell
 Energy Systems @tech/strike
  Charge
   Coil: Tesla Arc, Rail Burst
   Beam: Focus Laser, Plasma Lance
  Field
   Magnetic: Magnet Slam, Ferro Spike
   Sonic: Bass Cannon, Resonance Crack
 Sensors @tech/sight
  Optical
   Spectrum: Infrared View, X-Ray Lens
   Orbit: Satellite Eye, Star Tracker
  Signal
   Radio: Echo Ping, Packet Sniff
   Motion: Lidar Sweep, Tremor Net
 Analysis @intellect/insight
  Mathematics
   Patterns: Prime Sense, Fractal Eye
   Optimise: Shortest Path, Zero Waste
  Laboratory
   Chemistry: Catalyst, Perfect Titration
   Physics: Unit Check, Thought Experiment
Cosmic
 Gravitics @intellect/leap
  Lighten
   Self: Low-G Jump, Orbit Hop
   Field: Gravity Well Flip, Lagrange Rest
  Bend
   Space: Fold Step, Geodesic Slide
   Mass: Neutron Heel, Tidal Pull
 Stellar @magic/light
  Shine
   Star: Pocket Sun, Pulsar Beat
   Moon: Moon Lantern, Tide Glow
  Ancient Light
   Relic: Cosmic Background, Redshift Candle
   Burst: Nova Wink, Corona Crown
 Void @speed/glide
  Drift
   Sail: Solar Sail, Vacuum Float
   Fall: Slow Orbit, Terminal Calm
  Rift
   Door: Thin Place, Side Step
   Thread: Silk Between Stars, Wormhole Hem
People
 Leadership @charisma/calm
  Speech
   Rally: Campfire Speech, Banner Call
   Diplomacy: Truce Word, Open Hand
  Presence
   Command: Steady Gaze, General's Silence
   Kindness: Shared Bread, Gentle Joke
 Commerce @charisma/insight
  Bargain
   Market: Fair Price, Two for One
   Contract: Fine Print, Handshake Deal
  Network
   Guild: Guild Favour, Old Friend
   Caravan: Silk Road Sense, Monsoon Timing
 Artisanry @craft/insight
  Hard Materials
   Metal: Folded Steel, Temper Song
   Stone: Keystone Eye, Chisel Dance
  Soft Materials
   Cloth: Handloom Rhythm, Indigo Hand
   Wood: Joiner's Trick, Grain Reader
 Medicine @intellect/vigor
  Practice
   Triage: Golden Hour, Calm Hands
   Surgery: Fine Suture, Clean Cut
  Prevention
   Hygiene: Boiled Water, Clear Drain
   Nutrition: Balanced Plate, Iron Pot
`;

export const EFFECTS = {
  leap:    { name: 'Leap',    text: 'Your jumps go higher for a while.' },
  dash:    { name: 'Dash',    text: 'You move much faster for a while.' },
  glide:   { name: 'Glide',   text: 'You fall slowly and can steer in the air.' },
  sight:   { name: 'Sight',   text: 'You see every being through walls.' },
  light:   { name: 'Light',   text: 'You carry a bright light.' },
  calm:    { name: 'Calm',    text: 'Nearby beings stop hunting and gather round.' },
  vigor:   { name: 'Vigor',   text: 'Nearby beings gain energy.' },
  strike:  { name: 'Strike',  text: 'The nearest being loses energy.' },
  gather:  { name: 'Gather',  text: 'Your harvests are doubled for a while.' },
  insight: { name: 'Insight', text: 'Your next craft makes two.' },
};
export const LEVEL_NAMES = {
  character: ['Domain', 'Realm', 'Class', 'Archetype', 'Form'],
  ability: ['Domain', 'Discipline', 'School', 'Technique', 'Ability'],
};

export const pathId = path => path.join('/').toLowerCase().replace(/[^\p{L}\p{N}/]+/gu, '-');

function parse(text, kind) {
  const out = [], path = [], tag = [];
  for (const raw of text.split('\n')) {
    if (!raw.trim()) continue;
    const d = raw.match(/^ */)[0].length;
    let [body, leaves] = raw.trim().split(/: (.*)/);
    let meta = null;
    if (body.includes(' @')) [body, meta] = body.split(' @');
    path.length = d; tag.length = d; path[d] = body; tag[d] = meta;
    if (!leaves) continue;
    const t = tag.findLast(Boolean);
    for (const leaf of leaves.split(', ')) out.push(makeEntry(kind, [...path, leaf], t));
  }
  return out;
}

import { legendOf } from './legends.js';
export function makeEntry(kind, path, tag) {
  const e = { id: pathId(path), kind, name: path[4], path };
  if (kind === 'ability') { [e.stat, e.effect] = tag.split('/'); e.discipline = path[1]; }
  else { e.legend = legendOf(e.name, tag.split(',')); e.favours = e.legend.top; }   // what a character is best at follows from its story
  return e;
}

export const characters = parse(CHARACTERS, 'character');
export const abilities = parse(ABILITIES, 'ability');
export const abilityById = new Map(abilities.map(a => [a.id, a]));
export const characterById = new Map(characters.map(c => [c.id, c]));
