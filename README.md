# Genesis Universe

A walkable miniature Earth, with real coastlines, landmarks, animals and our own past. Players add whatever they dream of. Then God awakens the world, and from that moment its history is no longer ours: beings live, breed and die on their own, and every day is a year in which something new can happen.

## Run it

You need [Node.js 22 or newer](https://nodejs.org).

```
npm install
npm start
```

Open http://localhost:3000. The first start prints a **God key**, also saved in `data/god.key`. Join, open the **God** panel, and enter it. The first account to do so is God for good, and the key stops working.

## Update from an older version

1. Stop the game with Ctrl+C.
2. Unzip the new version into its own folder.
3. Copy the `data` folder from the old folder into the new one. It holds your players, your God and your key.
4. In the new folder run `npm install`, then `npm start`, and refresh the browser.

A world from before version 4 is set aside in `data` as `before-earth-` files, and the Earth takes its place. Players keep their characters, abilities, stats and items. A version 4 world stays as it is and gains the new animals.

## Put it on GitHub

**In the browser**

1. Unzip the download.
2. On github.com, press **+**, then **New repository**. Name it `genesis-universe`, leave "Add a README" off, and create it.
3. Press **uploading an existing file**.
4. Open the unzipped folder, select everything inside it, and drag it in. If you have run the game, leave out `node_modules`, `data` and `.env`. The `data` folder holds your God key.
5. Press **Commit changes**.

Files whose names start with a dot may be hidden on your computer. The game runs without them, but `.gitignore` is what keeps your God key out of later uploads, so show hidden files and include it (macOS: Cmd+Shift+Period; Windows: View, Show, Hidden items).

**With git**

```
cd genesis-universe
git init
git add .
git commit -m "Genesis Universe"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/genesis-universe.git
git push -u origin main
```

## Let other people play

GitHub stores the code but cannot run it, and GitHub Pages cannot either, because the game needs a live server. Use any host that runs Node or the included `Dockerfile`, supports WebSockets, and gives you a **permanent disk**. Point `DATA_DIR` at that disk. Without one, the world is erased on each restart. Set `TRUST_PROXY=true` if the host provides HTTPS for you. Run one copy of the server per world.

## Turn on Google sign-in

Do this before inviting the public. Until then players are guests, known only by their device.

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create an **OAuth client ID** of type **Web application**.
2. Under **Authorized JavaScript origins**, add your address, such as `https://yourgame.example`. For local testing add both `http://localhost` and `http://localhost:3000`.
3. Copy `.env.example` to `.env`, paste the client ID after `GOOGLE_CLIENT_ID=`, and restart.

Guests who then sign in with Google on the same device keep their character.

## How rerolling is prevented

Abilities are dealt once and kept under the player's identity, so signing up again with the same Google account returns the same character. A device that holds one character refuses a second account, and each network can create three new guests a day. Only scrambled (HMAC) versions of Google and device IDs are saved, never the email.

**The limit:** a website cannot read a hardware ID. Someone with a second Google account *and* a second browser or device can still make a second character. Guest mode is weaker, since a private window looks like a new device. No web game can fully close this without phone or ID checks.

## The starting Earth

34 real places, 57 kinds of living and legendary beings, the Sun and eight planets, and a timeline from the Big Bang to today. It is a simplified miniature: coastlines are real (Natural Earth, public domain), while mountains, rivers, climates and buildings are placed by hand, and no countries or borders are drawn. Until God presses **Awaken the world**, time stands still at mid-morning. After that each day (10 minutes unless God changes it) is one year, and most years bring an event: a comet, a high sea, a truce, a year of plenty. God can switch these off.

The **Atlas** shows the map, takes you anywhere on it, holds the timeline, and lets each player name five places. To start from a bare plain, set `WORLD=blank` before the first start.

## Evolution

Animals pass on five genes to their young, with small random changes: speed, size, senses, thrift and paleness. Fast, large and sharp-sensed bodies need more food, thrifty ones breed more slowly, and animals whose colour matches the ground are spotted from less far away. Nothing in the code chooses a direction. When two groups stop meeting and grow apart, they become separate species with their own names, and species can die out. The Atlas shows the changes and every new species. It runs far faster than nature: a day is a year, and most animals live for two or three.

## Fair ratings

Every character is rated on one scale in `shared/legends.js`, with the reason beside it. An ordinary adult is 10, and ten points more is about twice as much. Animal and sprinter speeds come from measured top speeds. Each kind has ceilings: a real person cannot pass 34 in strength, a hero cannot match the strongest gods. `test/legends.test.js` checks 115 comparisons that the stories, the record or measurements settle. Mind, spirit and charm are judgements, made for a game. The Codex shows any two characters side by side.

A rating does not make a player stronger. Everyone starts with the same number of points; the legend decides where they tend to fall.

Living people and characters under copyright are left out, and so are most chief deities of living religions; the figures who do appear are described by their gifts. When fewer than 12 characters are free, the world creates 24 new beings with an origin, a rating held inside the same limits, and a name nobody has had.

## No two players are the same

Each character in the catalog belongs to one player. Each player also has a resonance (a frequency nobody else has), a talent that speeds up two stats, a signature ability of their own, and their own reach, length and recharge for every ability. Abilities are dealt from those nobody holds yet; as the world fills, two players share at most one of the four for as long as the catalog allows it. When two players whose frequencies form a musical interval stand together, their abilities rise a tier.

## Build

Before the awakening you start in the **studio**, looking at it from above with four tools:

| Tool | What it does |
|---|---|
| Select | Click a piece, then move, turn or resize it with the arrows. Recolour it, change its finish, duplicate it, or save a group as your own model |
| Place | Pick from 52 pieces and click the world. Hold and drag to scatter trees and plants |
| Sculpt | Hold to raise, lower, smooth, flatten, grow mountains, add mass or dig tunnels |
| Paint | Turn land into grass, rock, sand, snow, lava, crystal and more |

Set the **water level** in the World panel and anything dug below it fills.

| Studio | Walking | Action |
|---|---|---|
| Left click | Right click | Use the tool |
| Ctrl + left click | Left click | The opposite: remove, or lower |
| Right drag, middle drag, wheel | Mouse | Look around, pan, zoom |
| W A S D | W A S D, Space, Shift | Move, jump, run |
| Tab | Tab | Switch between studio and walking |
| 1 to 4 | 1 to 4 | Choose a tool |
| R, and [ ] | R, and [ ] | Turn the piece, change its size or the brush |
| G, R, S, X | | With a piece selected: move, turn, resize, delete |
| Ctrl+Z, Shift+D | Ctrl+Z | Undo your own change, duplicate |
| | F | Fly while building (Space up, Q down) |
| | Z X C V B, E | Use abilities (B is your signature), commune with a being |
| Enter, Esc | Enter, Esc | Chat, close or free the mouse |

After the lock, left click harvests. The game is made for a computer with a mouse; there are no touch controls yet. If it feels slow, turn off shadows and grass in the World panel.

Players can change or remove only their own pieces, not the landmarks. God, and anyone given "Build after lock", can change everyone's. The land is shared, so undoing a stroke also resets anything done on that same spot since.

## Use it with Blender

**Bring a model in:** in Blender choose File, Export, glTF 2.0, set the format to **glTF Binary (.glb)**, and add the file in the World panel. The limits are 4 MB and 80,000 triangles. God or a catalog helper approves uploads before anyone can place them. Animations are ignored, and Draco compression is not supported.

**Take the world out:** press **Download this world** in the World panel, then in Blender choose File, Import, glTF 2.0. The land, the water and every piece arrive as separate, named objects. Brick, wood and stone patterns are drawn by the game, so in Blender those surfaces show their colour only.

## What God can do

Only God can lock and unlock the world, name it, remove players, and grant or take back permissions. Six can be granted: build after the lock, manage beings, world laws, approve catalog entries and models, cosmos after the lock, and moderate. Nobody with a permission can pass it on. Every use of power is recorded. The server checks all of this, so changing the page in a browser gains nothing.

Whoever controls the server's files has power over God too. To choose a new God, stop the server, set `"god": null` in `data/state.json`, and start it again.

## Physics

| Scale | Model | Limits |
|---|---|---|
| Atoms | Measured list of stable isotopes, semi-empirical mass formula, shell filling order | Heavy-atom energies within about 1.5%. A few real elements shift one electron |
| Planets | Published mass-radius relation for rock and iron, fitted ice and gas terms | Temperature ignores greenhouse warming |
| Systems | Every body attracts every other, energy-conserving integrator | Flat orbits |
| Stars | Main-sequence scaling laws, 0.1 to 60 Suns | Averages, not stellar evolution |
| Galaxies | Disc, dark halo and black hole rotation curve | Simplified disc |

The scales connect: forged atoms unlock planet materials, and the planet chosen as home sets the gravity you walk in, kept between 0.1 and 3 g. The land itself is a game, not a particle simulation.

## Add characters and abilities

Players can propose entries in the Codex for God to approve. To add many at once, edit the two lists in `shared/catalog.js`; indentation gives the five levels. New models go in `shared/pieces.js` and `client/models.js`. If you publish the game, keep to characters you have the right to use. The built-in lists use mythology, history, public-domain books and original types.

## Code

```
server/   index.js (web and sockets), game.js (all rules), sim.js (living world), earth.js (the starting Earth), evolve.js, newborn.js, auth.js (identity), upload.js (model checks)
shared/   catalog.js, stats.js, physics.js, world.js (land), pieces.js (model list), soul.js, history.js, legends.js, life.js, used by both sides
client/   main.js (controls), studio.js (building), scene.js (3D), models.js (built-in models),
          skin.js (materials), panels.js, atlas.js, cosmos.js, ui.js
test/     npm test
```

Saves are written every 20 seconds and when the server stops. To back up a world, copy the `data` folder. 
