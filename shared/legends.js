// How strong is everyone, on one scale that holds for myth, books, history and nature alike?
//
// The scale is logarithmic: ten points more means roughly twice as much. 10 is an ordinary adult.
//   Speed is measured where it can be:  10 + 10.5 × log2(top speed in km/h ÷ 12).  Usain Bolt 30, cheetah about 41, falcon's dive 63.
//   Strength follows the same rule from what a body can lift or hold (50 kg = 10).
//   Mind, spirit, craft and charm cannot be measured, so they are judged against others of the same kind.
// Every entry has a kind, and each kind has ceilings nobody of that kind may pass (see LIMITS). test/legends.test.js
// also checks a list of comparisons the stories themselves settle, such as Zeus over Heracles.
// The numbers are our reading of the sources, for a game. They are not a judgement of any faith, people or person,
// and figures of living religions are described by their gifts, never ranked against each other by worth.
const S = ['strength', 'speed', 'endurance', 'magic', 'intellect', 'spirit', 'tech', 'craft', 'charisma', 'perception'];
//           str spd end mag int spi tec cra cha per
export const LIMITS = {
  person:  [[34, 30, 40, 0, 50, 50, 50, 50, 50, 45], 'A real human being'],
  animal:  [[68, 64, 60, 0, 24, 24, 4, 26, 30, 60], 'A real animal'],
  plant:   [[60, 1, 75, 0, 6, 45, 0, 20, 30, 20], 'A real plant or fungus'],
  figure:  [[44, 36, 48, 55, 56, 55, 50, 52, 54, 56], 'A person of story'],
  hero:    [[89, 72, 86, 62, 62, 70, 40, 60, 72, 72], 'A hero or demigod'],
  spirit:  [[78, 76, 82, 74, 62, 82, 40, 60, 72, 76], 'A spirit or legendary creature'],
  machine: [[80, 70, 86, 20, 86, 40, 90, 72, 50, 82], 'A machine or made being'],
  god:     [[94, 94, 95, 95, 94, 95, 60, 95, 95, 94], 'A god or titan of myth'],
  cosmic:  [[100, 100, 100, 100, 100, 100, 100, 100, 100, 100], 'A power of the universe itself'],
};
const DATA = `
Arjuna|hero|52 40 58 50 44 56 24 34 56 72|Never missed: he hit a turning fish's eye by its reflection, and won celestial weapons by penance.
Karna|hero|54 40 62 48 40 58 22 30 58 70|Arjuna's equal with the bow, born in golden armour that he gave away when asked.
Ekalavya|hero|34 32 52 12 38 62 12 34 34 70|Taught himself archery before a clay teacher and rivalled the princes.
Bhima|hero|82 48 76 24 30 44 14 34 46 38|The strongest Pandava: killed Bakasura, Jarasandha and Kichaka with bare hands.
Duryodhana|hero|72 42 70 16 38 28 14 22 56 36|Bhima's match in the mace duel, the more skilled of the two, though not the stronger.
Ghatotkacha|hero|78 56 66 60 30 38 10 18 38 46|Could fly, grow and conjure illusions at night; it took Indra's spear to stop him.
Apsara|spirit|18 48 44 58 40 56 8 40 72 46|Celestial dancers whose grace broke the penance of sages.
Gandharva|spirit|34 54 44 56 42 52 10 52 64 48|Heavenly musicians, who also fought and held Duryodhana captive.
Yaksha|spirit|58 38 60 60 54 58 14 42 40 52|Keepers of buried treasure; one tested the Pandavas with riddles at a lake.
Naga|spirit|60 40 64 60 40 52 8 24 44 50|Serpent people of the waters, with venom that could kill kings.
Garuda-kin|spirit|76 74 70 50 36 58 6 14 48 68|Descended from the great eagle, natural foes of serpents.
Jatayu|hero|58 62 56 22 34 70 4 10 48 66|An old vulture king who fought Ravana alone to defend Sita.
Heracles|hero|88 46 85 26 32 50 14 26 54 40|Twelve labours, and he held up the sky for Atlas. Mortal-born, he fought gods but never matched Zeus.
Perseus|hero|44 58 48 40 40 44 16 24 50 48|Killed Medusa with borrowed gifts: winged sandals, a mirror shield and a cap of hiding.
Atalanta|hero|42 62 58 10 34 38 10 22 46 62|Outran every suitor and drew first blood from the Calydonian boar.
Zeus|god|92 78 90 93 74 70 14 34 86 76|King of the gods. In the Iliad he says he could haul up all the others on one golden chain.
Poseidon|god|87 72 88 86 58 66 12 40 66 62|Shakes the earth and rules the sea; second only to his brother in force.
Hades|god|80 54 90 84 68 84 16 34 58 72|Rules the dead, owns the helm of invisibility, and almost nobody leaves his realm.
Athena|god|72 64 80 76 90 74 34 90 76 84|Goddess of wisdom, war craft and weaving, who bested Ares by skill.
Hermes|god|52 92 74 76 78 62 28 66 82 82|Messenger of the gods, who stole Apollo's cattle on the day he was born.
Apollo|god|66 74 78 84 78 80 14 80 86 92|Archer, healer, musician and voice of the oracle at Delphi.
Odysseus|hero|38 28 62 10 58 48 26 40 62 56|Bent the bow no suitor could string, but won his war and his way home by wit.
Jason|hero|40 32 52 10 32 36 14 16 58 36|Led the Argonauts; Medea's magic did the hardest part.
Aeneas|hero|50 34 66 16 34 62 12 20 56 38|Carried his father out of burning Troy and held his own until Achilles.
Centaur|spirit|60 50 60 12 34 34 8 24 34 46|Half horse, so as fast as one; Chiron was the wise exception.
Minotaur|spirit|72 36 62 6 12 14 2 4 14 44|Bull's strength in a maze nobody escaped, yet Theseus beat him.
Sphinx|spirit|62 48 60 52 62 50 6 14 40 62|Killed all who failed her riddle, until Oedipus.
Pegasus|spirit|56 70 64 40 26 50 2 4 56 52|The winged horse who carried Zeus's thunderbolts.
Harpy|spirit|34 68 48 24 16 20 2 6 10 60|Storm winds with claws, quick enough to snatch food from a table.
Griffin|spirit|70 64 64 22 24 34 2 12 42 66|Lion and eagle in one, guardian of gold.
Odin|god|72 60 84 92 92 86 14 48 80 90|Gave an eye for wisdom and hung nine nights on the tree to win the runes.
Thor|god|91 66 88 70 40 58 10 22 66 48|Lifted the Midgard serpent, disguised as a cat, partly off the floor. Stronger than Odin, far less wise.
Tyr|god|78 58 80 40 58 76 8 20 66 56|Put his hand in the wolf's mouth, knowing that he would lose it.
Freyja|god|58 74 72 86 66 78 8 42 90 72|Taught the gods seidr magic and takes half of those slain in battle.
Njord|god|56 60 76 72 60 64 20 50 66 62|Calms sea, wind and fire for sailors.
Freyr|god|74 60 74 74 54 70 8 40 78 54|Bringer of harvest; killed the giant Beli with only an antler.
Brokkr|spirit|50 16 66 56 44 34 40 60 22 40|Pumped the bellows without a pause while a fly bit him, and so Thor's hammer was made.
Sindri|spirit|46 16 58 62 52 36 40 60 20 46|Forged Thor's hammer, Odin's ring and the golden boar.
Dvalin|spirit|42 18 56 66 54 44 34 60 24 44|Brought the runes to the dwarves.
Frost Jotunn|spirit|78 40 80 54 30 30 6 20 18 34|Giants of ice, old rivals of the gods; Thor held them back.
Fire Jotunn|spirit|78 44 78 66 28 30 8 24 24 34|Kin of Surt, whose flame ends the world at Ragnarok.
Skadi|god|64 70 78 48 52 60 8 34 56 80|Hunts the mountains on skis, and came armed to Asgard to avenge her father.
Ra|god|80 72 86 92 80 88 6 50 86 80|Crosses the sky each day and the underworld each night, fighting the serpent Apep.
Anubis|god|62 64 78 80 68 88 8 60 48 86|Weighs each heart against a feather and guards the dead.
Sekhmet|god|88 70 82 82 44 60 4 14 54 66|The lioness whose rage nearly ended humankind; also a healer.
Thoth|god|46 58 76 90 94 80 26 76 66 86|Inventor of writing and keeper of the moon's count.
Isis|god|50 60 78 94 84 86 12 58 84 76|Learned Ra's secret name and brought Osiris back.
Horus|god|78 82 78 78 60 72 8 24 74 90|The falcon who won Egypt back from Set.
Gilgamesh|hero|80 44 82 20 44 42 20 46 66 42|Two parts god, one part man. Killed Humbaba and crossed the waters of death.
Enkidu|hero|78 50 78 12 28 56 4 12 44 58|Made as Gilgamesh's equal, but their wrestling match went to the king.
Humbaba|spirit|78 34 78 68 24 40 2 6 10 58|Guardian of the cedar forest, whose voice was the flood.
Tiamat|cosmic|97 60 96 95 58 78 2 60 48 60|The salt sea before the world. Marduk made heaven and earth from her body.
Marduk|god|93 80 90 94 78 74 18 76 84 78|Given the power of all the gods so that he could defeat Tiamat.
Ishtar|god|70 74 78 86 60 72 6 20 92 62|Goddess of love and war, who went down to the underworld and came back.
Shango|god|82 66 80 84 52 72 10 34 84 56|Orisha of thunder, remembered as a king of Oyo.
Oya|god|72 82 78 84 58 84 8 26 74 70|Orisha of storms and of change, who guards the gates of the dead.
Ogun|god|82 62 86 62 58 70 44 90 60 62|Orisha of iron, who cut the first path with his blade.
Yemoja|god|66 58 88 82 66 90 6 46 84 64|Orisha of the waters and mother of many.
Oshun|god|52 64 74 86 72 86 8 60 92 72|Orisha of sweet water, without whom the others' work failed.
Asase Yaa|god|82 30 94 78 64 90 4 54 70 58|Akan mother of the earth, who rests on Thursdays.
Anansi|spirit|18 54 48 50 62 40 22 60 70 68|Won all the world's stories by out-thinking a python, a leopard and hornets.
Weaver Child|spirit|12 34 36 46 48 48 20 60 44 52|Our own story: a child of Anansi's line who weaves what others forget.
Web Judge|spirit|24 28 52 44 60 58 10 48 52 66|Our own story: feels every lie as a pull on the thread.
Kalulu|spirit|10 58 46 30 58 26 12 34 58 62|The hare who beats lions by wit.
Zomo|spirit|10 60 44 32 58 24 12 32 60 60|The Hausa hare, clever, fast and rarely careful.
Sungura|spirit|10 58 46 26 56 26 12 34 60 60|The Swahili hare, small and never short of a plan.
Kitsune|spirit|20 56 58 72 54 58 6 28 70 66|Fox spirits that gain tails and wisdom over a thousand years.
Huli Jing|spirit|22 56 58 72 54 48 6 26 72 64|Fox spirits who can bring a dynasty down.
Gumiho|spirit|34 58 56 66 46 40 4 16 68 64|The nine-tailed fox who longs to be human.
Tanuki|spirit|28 34 50 60 38 40 8 34 60 46|Jolly shape-changer who pays with leaves that look like money.
Zashiki-warashi|spirit|6 30 40 48 26 60 2 10 50 52|A child spirit whose stay makes a house lucky.
Dokkaebi|spirit|56 42 56 62 34 42 10 34 44 44|Goblins born from old tools, who love wrestling and carry a wishing club.
Sun Wukong|hero|86 72 86 62 48 60 12 26 62 72|Swings a staff of about eight tonnes and somersaults across the world, yet the Buddha's palm held him.
Nezha|hero|70 70 70 60 40 54 18 20 56 58|Reborn from lotus, he rides wheels of fire and wind.
Zhu Bajie|hero|70 40 72 50 22 24 10 22 40 34|Once a marshal of heaven; strong, hungry and always behind Wukong.
Azure Dragon|god|82 80 86 82 58 78 2 10 66 74|Guardian of the east and of spring.
River Dragon|spirit|74 68 78 72 48 62 4 14 50 58|Ruler of one river, who brings rain or withholds it.
Cloud Dragon|spirit|68 76 74 74 48 66 2 12 54 66|Rises on the storm and is rarely seen whole.
Quetzalcoatl|god|72 78 80 88 84 84 16 78 82 78|The feathered serpent who brought maize and gathered the bones of humankind.
Thunderbird|god|84 86 82 76 48 74 2 6 56 82|Told of by many Native peoples: wings make thunder, eyes flash lightning.
Inti|god|72 70 84 88 66 84 6 40 84 70|Sun of the Inca and forefather of their rulers.
Maui|hero|84 62 74 60 60 46 26 54 68 54|Fished up islands and lassoed the sun to slow it down.
Pele|god|78 60 84 90 46 72 4 58 74 56|She of the volcano, who still builds Hawaii.
Tangaroa|god|82 70 88 84 62 78 8 56 66 66|God of the ocean and all that swims.
House Ghost|spirit|10 26 70 34 24 52 4 10 16 50|Rattles doors and knows every stair.
Bridge Ghost|spirit|12 28 70 32 22 52 6 14 20 48|Waits for someone who never crossed.
Battlefield Shade|spirit|32 30 72 30 26 46 8 12 24 46|Still holding the line.
Mirror Ghost|spirit|6 32 66 46 34 48 2 12 34 62|Sees everything that faces it.
Clock Ghost|spirit|8 30 74 40 40 48 28 34 18 52|Late by one second since the day it died.
Lantern Ghost|spirit|6 28 62 38 26 60 4 14 34 50|A light that leads, not always home.
Poltergeist|spirit|44 48 58 40 16 30 4 6 10 34|Known only by what it throws.
Banshee|spirit|12 44 60 48 26 66 0 4 30 66|Her cry tells a family that a death is near.
Wailing Rider|spirit|34 60 64 40 24 40 2 6 24 48|Hoofbeats on an empty road.
Grey Lady|spirit|6 24 68 34 34 60 2 16 36 56|Walks one corridor in many old houses.
Pale Child|spirit|4 34 58 36 20 56 0 4 40 54|Only wants someone to play with.
Fog Walker|spirit|14 36 66 42 26 50 2 6 14 58|You see the shape, never the feet.
Dryad|spirit|22 32 66 52 36 66 0 26 54 52|Lives and dies with one tree.
Leshy|spirit|56 38 72 62 34 58 2 20 26 64|Lord of the forest, tall as the trees or short as the grass.
Moss Elder|spirit|40 8 80 48 48 74 0 22 34 48|Has not moved since the ice left.
Mountain Heart|spirit|76 4 82 56 38 76 0 18 34 40|A slow beat under the rock.
Cave Listener|spirit|30 20 72 40 46 60 2 14 16 74|Blind, and hears a moth land.
Dust Djinn|spirit|50 68 62 70 42 46 4 16 38 52|Of smokeless fire, travelling in the whirlwind.
Naiad|spirit|18 44 60 54 34 62 0 18 60 50|The life of one spring.
Selkie|spirit|22 46 58 44 34 54 2 22 62 52|Seal in the water, human on the shore, as long as she keeps her skin.
Tide Caller|spirit|50 46 70 68 40 60 4 14 40 52|Asks the moon, and the sea answers.
Sylph|spirit|8 72 50 56 40 52 2 12 52 60|A spirit of air imagined by Paracelsus.
Storm Wisp|spirit|24 74 40 60 14 34 4 2 16 44|A spark that got loose.
Ember Wisp|spirit|10 60 40 54 14 40 2 6 28 40|What the fire was thinking.
Ashoka|person|18 13 28 0 43 48 16 26 49 34|Ruled most of India, then gave up conquest after Kalinga and carved why.
Cyrus|person|22 18 32 0 42 32 16 18 48 32|Founded the Persian Empire and was praised even by those he conquered.
Cleopatra|person|10 11 20 0 45 24 16 14 49 36|Spoke many languages and kept Egypt free between Caesar and Rome.
Hammurabi|person|14 11 24 0 42 28 20 20 42 32|Set up one of the oldest law codes that we can still read.
Solon|person|14 12 24 0 45 32 12 18 42 32|Cancelled debts and reformed Athens, then left so that he could not be asked to change it.
Hatshepsut|person|12 11 22 0 43 32 24 28 47 32|Ruled as pharaoh through some twenty peaceful years of building and trade.
Aryabhata|person|9 9 18 0 49 30 26 16 24 42|At 23 he wrote that the Earth spins and gave pi as 3.1416.
Hypatia|person|9 10 18 0 46 32 28 20 42 34|Led the school of Alexandria in mathematics and astronomy.
Archimedes|person|10 9 18 0 50 22 46 44 22 40|Law of the lever, buoyancy, and machines that held off Rome.
Chanakya|person|11 10 26 0 48 30 18 14 40 43|Credited with the plan that raised the Maurya Empire.
Sun Tzu|person|15 12 24 0 47 28 16 12 38 42|His book on winning without fighting is still studied.
Aristotle|person|10 10 18 0 49 26 18 18 38 42|Began the study of logic and of living things.
Leonardo da Vinci|person|18 13 22 0 49 26 44 50 38 45|Painter, anatomist and inventor who drew what he saw better than anyone.
Al-Jazari|person|11 9 20 0 44 22 48 49 20 34|Built programmable automata and water clocks, and wrote down how.
Brunelleschi|person|12 10 24 0 45 18 44 49 22 38|Raised the dome of Florence without a full frame to hold it.
Ibn Battuta|person|15 14 39 0 40 34 12 14 42 42|Travelled some 117,000 km in the 1300s.
Zheng He|person|24 14 37 0 42 30 32 20 46 36|Led seven great voyages from China to East Africa.
Marco Polo|person|15 14 37 0 39 24 14 18 42 42|Spent 24 years away and told Europe about it.
Joan of Arc|person|17 15 33 0 32 48 12 10 48 32|At 17 she lifted the siege of Orleans.
Saladin|person|22 18 32 0 41 42 16 14 48 34|Took back Jerusalem and was respected by his enemies for mercy.
Tomoe Gozen|person|31 22 34 0 32 28 12 16 38 40|A warrior said to be worth a thousand, equally ready on horse or foot.
Shivaji|person|22 20 36 0 45 36 24 22 48 42|Built a kingdom from hill forts with small, fast forces.
Yi Sun-sin|person|18 13 35 0 46 44 40 32 46 42|Won with 13 ships against more than 130.
Genghis Khan|person|25 20 40 0 44 26 20 14 48 38|Rose from an outcast boy to unite the steppe.
Marie Curie|person|9 9 38 0 49 28 44 40 26 43|Two Nobel Prizes in two sciences, after stirring tonnes of ore by hand.
C. V. Raman|person|10 9 24 0 47 26 42 38 34 44|Saw why light changes colour when it scatters, with simple instruments.
Albert Einstein|person|11 9 20 0 50 30 24 16 40 36|Remade space, time and gravity, mostly with thought.
Nikola Tesla|person|11 10 32 0 47 22 50 45 30 38|Alternating current motors and hundreds of patents.
Ada Lovelace|person|7 8 16 0 46 24 46 18 34 34|Published the first program for a computer that had not been built.
J. C. Bose|person|10 9 26 0 47 32 47 44 28 45|Pioneer of millimetre waves, who also showed how plants respond.
Rani Lakshmibai|person|24 22 36 0 36 38 16 14 49 36|Led her troops from horseback in 1858.
Harriet Tubman|person|24 18 40 0 38 48 12 18 44 43|Went back about 13 times, freed about 70 people and never lost one.
Toussaint Louverture|person|21 20 36 0 44 34 18 16 48 38|Led the only slave revolt that founded a nation.
Savitribai Phule|person|11 10 34 0 41 46 14 24 45 32|Opened a school for girls while people threw stones and mud at her.
Frederick Douglass|person|28 15 35 0 45 42 14 20 50 36|Escaped slavery and became the greatest speaker of his age.
Sojourner Truth|person|27 13 38 0 36 48 8 18 47 34|Walked free, won her son back in court and moved crowds.
Sherlock Holmes|figure|28 18 28 0 54 14 34 30 32 56|Reads a life from a hat. Doyle also has him straighten a bent poker by hand.
C. Auguste Dupin|figure|13 11 16 0 53 20 20 16 26 53|The first great detective of fiction, and Holmes's model.
Father Brown|figure|10 9 20 0 48 52 12 14 40 52|Solves crimes by understanding how a sinner feels.
Van Helsing|figure|18 12 32 18 50 48 34 24 40 44|Doctor, professor and the one who knows what Dracula is.
Dr Jekyll|figure|32 24 26 14 48 12 46 34 32 28|A chemist who let the worst of himself out.
Time Traveller|figure|18 15 34 0 52 24 50 48 28 38|Built the machine and went to the end of the Earth.
Frankenstein's Creature|figure|44 36 48 4 40 38 10 18 8 40|Stronger, faster and hardier than any man, and taught himself to read.
Pinocchio|figure|10 20 40 34 14 36 0 8 38 16|Wood that wanted to be a boy.
The Invisible Man|figure|18 16 26 0 48 4 48 30 6 32|A brilliant chemist who could not undo it.
Dracula|spirit|62 64 78 66 52 26 6 12 58 62|Strength of twenty men by Stoker's own count, but bound by sunlight, garlic and thresholds.
Carmilla|spirit|42 54 70 58 42 26 2 12 66 54|Older than Dracula in print, and far more charming.
The Wolf of the Steppe|figure|18 14 26 10 46 34 8 20 18 42|Half man, half wolf, and mostly in his own head.
Robin Hood|figure|26 24 34 0 36 38 14 24 52 54|Split an arrow with an arrow and robbed only the rich.
Zorro-style Masked Rider|figure|27 26 34 0 38 34 14 18 48 44|A blade, a mask and a very fast horse.
The Scarlet Pimpernel|figure|24 18 32 0 48 34 16 18 50 46|Hid the cleverest man in Europe behind a fool.
Captain Nemo|figure|22 14 36 0 53 24 50 48 38 38|Built and commanded the Nautilus, decades before submarines like it.
Sinbad|figure|22 18 42 4 38 30 14 18 44 40|Seven voyages, seven shipwrecks, seven fortunes.
Phileas Fogg|figure|15 13 36 0 42 26 14 10 30 34|Round the world in eighty days, without raising his voice.
King Arthur|figure|32 20 36 14 38 46 12 14 54 32|Drew the sword from the stone, but his worth was in who followed him.
Lancelot|figure|42 26 44 8 32 30 10 14 48 42|The best knight in the world, stronger in arms than his king.
Guinevere|figure|9 11 18 6 38 34 8 24 51 38|Queen of Camelot, whose choices moved kingdoms.
Merlin|figure|18 16 44 55 56 50 22 34 42 56|Prophet and enchanter; undone only by his own pupil.
Morgan le Fay|figure|16 18 42 54 51 38 12 38 48 48|Healer and enchantress, taught by Merlin and never quite his match.
The Green Knight|figure|44 24 48 52 40 46 4 14 42 40|Picked up his own head and rode away.
Rune Archivist|figure|9 9 26 50 52 36 14 44 18 44|Reads what other mages only copy.
Star Mage|figure|10 14 26 54 50 44 16 18 30 50|Borrows light that left before anyone was born.
Hedge Wizard|figure|14 13 34 38 38 42 14 40 36 40|Small magic, honestly done.
Bone Witch|figure|14 14 40 52 42 44 4 40 16 46|Asks the dead politely.
Orchard Witch|figure|16 13 38 46 38 52 6 46 44 38|Her curses are only bad apples.
Salt Witch|figure|18 14 44 50 40 42 6 38 20 46|Dries up storms and secrets.
Thorn Knight|figure|42 22 48 30 26 38 10 20 26 34|Armour that grew.
Glass Paladin|figure|34 24 30 42 32 54 10 18 46 38|Breaks last.
Oathless Knight|figure|43 26 46 8 32 10 12 18 22 42|Owes nobody anything.
Wyvern Rider|figure|32 36 38 22 30 32 12 18 36 50|Fast because the wyvern is.
Moose Rider|figure|38 28 46 10 24 40 8 24 40 38|Nobody laughs twice.
Mantis Rider|figure|30 35 34 18 30 28 12 18 20 54|Waits, then does not.
Gravity Runner|hero|44 72 56 30 40 26 26 12 32 50|Falls in any direction.
Shockwave|hero|76 48 62 28 26 26 22 12 34 34|One step, many windows.
Impact Monk|hero|72 50 74 34 36 66 8 18 36 52|Hits once a year.
Memory Diver|hero|20 24 40 50 58 48 20 14 44 66|Comes back with other people's birthdays.
Dream Architect|hero|14 20 42 60 60 58 24 58 52 50|You have been to her buildings.
Echo Mind|hero|14 26 36 54 58 50 18 14 48 68|Hears the thought just before yours.
Night Tinkerer|figure|28 24 36 0 50 24 50 50 22 44|Everything on the belt was scrap last week.
Magnet Baron|hero|62 34 48 32 50 16 40 44 52 38|Holds bridges up, or does not.
Clockwork Vigilante|figure|34 28 44 0 46 26 50 48 20 42|Has to be wound at dawn.
Roofline|figure|28 34 40 0 34 26 26 20 26 52|Knows the city from above.
Silent Verdict|figure|32 30 42 4 44 20 28 18 14 54|Never announced.
Smoke Double|figure|24 33 34 28 40 24 32 26 34 46|You hit the other one.
Surgeon|person|14 11 30 0 40 26 38 47 28 43|Steady hands, for hours at a time.
Midwife|person|18 11 35 0 34 44 20 36 44 40|One of the oldest professions, first to welcome everybody.
Field Medic|person|24 19 38 0 34 40 28 34 36 38|Runs toward it.
Teacher|person|11 10 28 0 38 38 20 24 45 34|Turns up in everybody's origin story.
Archaeologist|person|17 12 34 0 42 26 26 34 26 44|Reads a city from a broken pot.
Astronomer|person|10 9 24 0 45 32 40 22 24 44|Looks at the past for a living.
Mason|person|30 11 38 0 24 26 20 46 20 34|Leaves things that last a thousand years.
Carpenter|person|26 12 34 0 26 26 24 47 24 36|Measures twice.
Welder|person|26 11 34 0 26 20 38 45 20 38|Joins what should not come apart.
Farmer|person|27 12 40 0 28 36 26 34 24 36|Fed every civilisation on this list.
Beekeeper|person|17 11 30 0 30 42 14 36 26 42|Works beside fifty thousand stings, gently.
Fisher|person|25 12 39 0 24 34 18 34 22 40|Reads water.
Firefighter|person|30 19 39 0 26 38 28 24 36 34|Carries people out in thirty kilos of gear.
Mountain Rescuer|person|28 18 40 0 30 40 26 28 32 40|Goes up when everybody else comes down.
Lifeguard|person|26 19 36 0 22 34 14 14 34 42|Watching is the hard part.
Astronaut|person|20 14 37 0 42 32 46 32 36 36|Trained for years to stay calm in a vacuum.
Deep Diver|person|21 15 39 0 28 38 26 20 20 34|The deepest free divers hold a breath for minutes, past 100 metres.
Test Pilot|person|20 16 34 0 36 24 44 20 32 44|Finds out what the wings do.
Tiger|animal|52 34 34 0 14 16 0 2 20 52|Up to 56 km/h in a sprint, and can drag prey heavier than itself.
Orca|animal|62 34 50 0 22 20 0 4 26 56|About 56 km/h in water; families hunt with taught, planned methods.
Peregrine Falcon|animal|10 63 34 0 9 12 0 6 14 60|The fastest animal: dives have been timed near 390 km/h.
Elephant|animal|64 27 54 0 22 24 2 12 28 48|The largest land animal; uses tools, remembers, and mourns.
Wildebeest|animal|38 40 52 0 6 10 0 0 8 36|About 80 km/h, and up to 3,000 km of migration a year.
Bison|animal|54 34 48 0 6 14 0 0 14 30|Nearly a tonne, at up to 55 km/h.
Lion|animal|50 41 30 0 14 16 0 0 28 50|About 80 km/h in short bursts; hunts best in company.
Polar Bear|animal|56 28 54 0 15 16 0 4 14 60|Smells a seal through a metre of snow and swims for days.
White Rhinoceros|animal|62 32 42 0 6 12 0 0 12 30|Two tonnes at 50 km/h, with poor eyesight.
Blue Whale|animal|68 27 60 0 14 22 0 0 24 40|The largest animal known ever to have lived, with a voice that crosses oceans.
Giraffe|animal|48 35 40 0 7 12 0 0 20 50|One kick can kill a lion.
Saltwater Crocodile|animal|60 17 52 0 9 12 0 2 6 46|The strongest bite measured in a living animal.
Cheetah|animal|32 42 18 0 10 12 0 0 20 52|Around 100 km/h, for less than a minute.
Horse|animal|46 38 50 0 10 18 0 0 26 40|About 70 km/h, and it changed human history.
Red Kangaroo|animal|40 38 48 0 6 10 0 0 16 36|Hopping gets cheaper the faster it goes.
Chimpanzee|animal|38 27 32 0 24 18 4 14 24 42|Makes tools and politics; about half again as strong as a person of its size.
Octopus|animal|14 18 14 0 23 10 2 16 12 50|Opens jars, uses shells as armour and changes colour in a blink.
Raven|animal|3 30 32 0 23 14 2 10 18 50|Plans ahead and remembers who cheated it.
Honeybee|animal|1 21 34 0 8 14 0 26 22 44|Dances the way to flowers, and builds perfect wax hexagons.
Monarch Butterfly|animal|0 21 54 0 2 14 0 0 24 40|Some fly 4,000 km to a forest they have never seen.
Poison Dart Frog|animal|0 6 16 0 3 8 0 0 22 28|One golden frog carries enough poison to kill several adults.
Giant Tortoise|animal|28 1 60 0 5 20 0 0 18 20|Slow enough to live well past a hundred years.
Great White Shark|animal|56 33 48 0 9 8 0 0 10 58|Feels the faint electric field of a heartbeat.
King Cobra|animal|12 15 26 0 9 14 0 8 16 44|The longest venomous snake, and one of the few that builds a nest.
Banyan|plant|56 0 72 0 3 44 0 14 28 10|One tree can cover more than a hectare and shelter a whole market.
Redwood|plant|60 0 74 0 3 40 0 8 28 10|The tallest living things, some over 2,000 years old.
Baobab|plant|52 0 75 0 3 40 0 8 28 10|Stores thousands of litres of water through the drought.
Mycelium|plant|10 0 70 0 6 38 0 20 4 20|Threads that join the roots of a forest.
Mangrove|plant|46 0 66 0 2 34 0 18 16 10|Stands in salt water and breaks storm waves.
Kelp Forest|plant|20 0 48 0 2 32 0 12 20 10|Can grow half a metre in a day.
Tabla Player|person|18 14 32 0 32 38 12 45 40 42|Ten fingers, more than a dozen named strokes.
Violinist|person|12 12 32 0 32 36 12 46 40 44|Ten thousand hours to make it sound easy.
Drummer|person|24 18 37 0 26 32 14 40 40 38|Burns like an athlete.
Griot|person|11 10 28 0 42 44 8 34 49 38|Holds centuries of a people's history by heart.
Puppeteer|person|14 12 28 0 32 34 22 46 42 40|Gives away a voice.
Kathakali Dancer|person|22 17 38 0 30 44 8 42 45 40|Years of training for the eyes alone.
Sprinter|person|27 30 20 0 18 22 10 10 32 30|44.7 km/h at best: the fastest measured human.
Marathoner|person|15 21 40 0 20 36 10 10 28 28|Two hours at 21 km/h.
High Jumper|person|24 24 24 0 20 26 10 18 28 34|The record is 2.45 metres.
Wrestler|person|34 19 35 0 22 28 8 18 30 32|As strong as people get.
Fencer|person|20 22 28 0 28 26 12 24 28 45|The touch lands before most people see it.
Kalaripayattu Master|person|28 22 36 0 28 44 8 30 34 42|One of the oldest martial arts, and it teaches healing too.
Crane Walker|machine|80 22 78 0 26 4 58 60 6 40|Lifts what a hundred people cannot.
Brick Printer|machine|44 14 74 0 28 4 62 68 6 34|A wall by lunch.
Weld Spider|machine|36 40 66 0 28 4 64 70 2 52|Eight legs, eight torches.
Garden Drone|machine|10 46 50 0 26 16 54 48 26 58|Knows each plant by name.
Nurse Unit|machine|40 24 74 0 50 30 62 52 46 64|Never tired at four in the morning.
Archive Keeper|machine|20 12 86 0 72 26 66 34 24 54|Forgets nothing, which is hard.
Gate Golem|machine|78 14 86 20 18 24 20 10 10 40|Clay with one instruction.
Patrol Walker|machine|58 36 76 0 34 4 62 14 12 66|Same route, a million times.
Shield Pylon|machine|66 0 86 10 24 8 70 10 4 50|Stands there, usefully.
Tracker Drone|machine|8 66 44 0 34 2 64 8 2 80|Follows a car across a country.
Net Caster|machine|40 42 58 0 32 2 60 34 4 64|Takes them alive.
Rail Hound|machine|58 70 60 0 34 6 64 8 14 72|Faster than anything on legs.
Nanite Cloud|machine|34 48 70 8 58 4 86 72 4 72|A trillion hands.
Drone Hive|machine|46 60 66 0 60 8 80 44 6 78|One mind, many wings.
Packet Ghost|machine|2 70 60 10 66 24 86 24 26 74|Lives between two servers.
Ship Mind|machine|70 60 84 4 80 28 88 50 44 78|Two hundred years without sleep.
City Mind|machine|60 10 86 4 82 30 88 60 44 82|Turns the lights green for ambulances.
Oracle Core|machine|10 0 82 20 86 36 90 20 40 82|Always answers. Rarely what you asked.
Chrome Diver|machine|56 46 78 0 38 22 66 30 30 60|Lungs replaced by choice.
Neural Pilot|machine|22 56 46 6 60 30 78 24 34 74|Feels the wings.
Rebuilt Soldier|machine|66 48 78 0 34 26 60 20 28 58|More warranty than man.
Vat Beast|machine|74 44 74 6 14 14 30 6 4 54|Grown for one thing, wants another.
Coral Computer|machine|24 0 86 12 70 36 70 50 16 50|Thinks in seasons.
Spore Engine|machine|40 24 80 14 34 30 60 56 2 44|Runs on rain.
Hive Envoy|spirit|30 34 56 28 54 44 38 34 60 62|Speaks for forty billion.
Choir Mammal|spirit|34 32 56 34 48 64 14 28 66 68|Its language has harmony where ours has grammar.
Spore Trader|spirit|24 22 66 26 56 40 34 48 56 54|Sells what grows on it.
Ice Burrower|spirit|66 28 80 6 20 30 4 22 8 60|From a sea under a frozen moon.
Cloud Grazer|spirit|54 48 78 16 18 50 0 4 28 50|Never lands, because there is no ground.
Vacuum Hunter|spirit|64 70 82 16 32 20 6 4 4 74|Holds its breath for a century.
Silicon Monk|spirit|62 6 82 46 58 76 26 50 34 48|One thought a year, and it is worth the wait.
Quartz Singer|spirit|46 14 80 56 44 62 20 44 60 60|Rings when it is happy.
Prism Hatchling|spirit|16 34 50 52 22 44 6 12 54 58|Everything it looks at turns to rainbows.
Corona Dancer|spirit|56 76 70 72 32 46 4 14 60 50|Lives a million degrees from comfort.
Flare Seed|spirit|60 74 48 70 12 32 2 4 26 32|Waiting for one big moment.
Magnetar Child|spirit|78 60 80 74 26 28 14 6 20 52|Pulls your keys from the next town.
Planet Mind|cosmic|95 40 97 78 88 92 8 70 40 88|Thinks with its weather.
Star Eater|cosmic|97 88 96 82 40 30 0 4 10 74|One is enough.
Nebula Shepherd|cosmic|90 70 97 90 76 94 6 88 66 84|Tends the places where stars are born.
Gravity Itself|cosmic|99 97 100 80 30 60 0 90 50 70|The weakest force, and the one that wins.
Last Photon|cosmic|2 100 100 60 40 88 0 0 60 78|Still going, at the speed of light, when all else has stopped.
Keeper of Entropy|cosmic|90 60 100 92 90 86 10 20 30 92|Knows how everything ends, and is kind about it.
Comet Nomad|spirit|40 76 82 34 46 58 18 26 40 62|Home every seventy-six years.
Solar Sailor|figure|20 34 46 4 46 40 50 40 38 46|Rides sunlight, slowly at first.
Generation Captain|figure|18 13 44 0 50 46 48 26 54 38|Will not see the end of the journey, and leads it anyway.
Rift Walker|spirit|30 74 58 70 52 44 14 14 30 68|Takes the short way.
Timeline Clerk|spirit|10 40 74 62 62 40 30 36 22 74|Files Tuesdays.
Mirror Twin|spirit|30 40 54 56 48 40 14 24 44 60|You, if you had turned left.
Salamander|spirit|28 34 72 64 18 40 0 4 28 36|The spirit of fire that old writers said lives in the flame.
Ash Prince|spirit|48 44 66 70 44 42 4 16 56 44|Rules what is left.
Forge Flame|spirit|56 30 72 66 34 52 26 60 40 38|Asks what you want to be.
Zephyr|spirit|20 74 60 56 32 56 0 6 62 48|The gentle west wind of the Greeks.
Cyclone|spirit|78 76 58 70 8 26 0 0 14 24|Has an eye but does not look.
Thin Air|spirit|2 60 74 50 40 50 0 2 10 62|Where things vanish to.
Clay Golem|machine|76 18 86 18 12 26 4 14 12 26|Of Prague, by legend. Obeys exactly what it is told.
Basalt Titan|spirit|78 12 82 48 18 44 0 14 20 26|Cooled, but still angry.
Root King|spirit|70 6 82 60 44 78 0 28 46 50|Every tree owes him a season.
Undine|spirit|22 48 60 62 38 56 0 16 66 50|The water spirit of Paracelsus, who may gain a soul by love.
Glacier|spirit|78 1 82 40 20 62 0 60 28 14|Carves valleys and is in no hurry.
Deep Current|spirit|74 26 82 46 28 58 0 10 16 44|A thousand years to go once round the ocean.
Strong Force|cosmic|100 90 98 70 30 50 0 86 10 20|The strongest force there is, over the shortest distance.
Gluon Smith|cosmic|94 97 94 74 60 50 40 97 24 60|Glues quarks and never lets one out alone.
Nucleus Warden|cosmic|93 40 97 66 58 62 20 60 26 72|Decides what is stable.
Photon Herald|cosmic|4 100 98 74 56 80 20 10 84 88|Brings every message you have ever seen.
Gravity Weaver|cosmic|92 96 97 88 78 74 10 90 52 82|Bends the cloth that orbits follow.
Neutrino Drifter|cosmic|1 99 98 52 44 66 0 0 6 72|Passed through you while you read this.
First Light|cosmic|70 100 96 95 60 98 0 70 94 80|When the universe turned clear, about 380,000 years after the start.
First Atom|cosmic|60 60 100 82 40 90 0 92 60 40|Hydrogen, and still the most common of all.
First Cell|cosmic|2 6 100 70 14 97 0 94 50 30|Everything alive is its grandchild.
Void Mother|cosmic|92 80 100 98 80 94 0 90 60 84|What there was before there was a where.
Entropy Child|cosmic|80 86 98 88 34 40 0 2 36 60|Only plays the game one way.
Quantum Foam|cosmic|50 99 97 92 50 60 0 74 16 50|Too small to be still.
`;
export const LEGENDS = new Map(DATA.trim().split('\n').map(l => { const [name, kind, nums, why] = l.split('|'); return [name, { kind, stats: Object.fromEntries(nums.split(' ').map((n, i) => [S[i], Number(n)])), why }]; }));
const topOf = stats => Object.entries(stats).sort((a, b) => b[1] - a[1]).slice(0, 2).map(e => e[0]);
/** Legend for a catalog name. Player proposals without a rating get a modest one shaped by the two stats chosen. */
export function legendOf(name, favours = []) {
  const l = LEGENDS.get(name); if (l) return { ...l, top: topOf(l.stats) };
  const stats = Object.fromEntries(S.map((s, i) => [s, favours.includes(s) ? Math.min(44, LIMITS.figure[0][i]) : 22])); return { kind: 'figure', stats, why: 'Proposed by a player and not yet compared with the others.', top: topOf(stats) };
}
/** One number for overall might: the average of a being's five best stats, so narrow masters are not buried. */
export const might = l => Math.round(Object.values(l.stats).sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0) / 5);
export const RANKS = [[92, 'Cosmic'], [76, 'Divine'], [62, 'Mythic'], [52, 'Legendary'], [42, 'Extraordinary'], [0, 'Remarkable']];
export const rankOf = l => RANKS.find(([n]) => might(l) >= n)[1];
export const legendStats = S;
