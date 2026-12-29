import * as THREE from 'three';
import { View } from './scene.js';
import * as studio from './studio.js';
import { S, net, act, h, toast, changed, pressed, myself, can, findAbility, findCharacter, drill, field, input, select, form, statBars, itemName } from './ui.js';
import { PANELS, abilityCard, advice, soulCard, legendCard } from './panels.js';
import { W, H, D, LANDS, FLOOR, sculpt, patch, density, groundAt, landAt } from '/shared/world.js';
import { PIECES } from '/shared/pieces.js';
import { GRID } from './skin.js';
import { EFFECTS } from '/shared/catalog.js';
import { STATS, ROLES } from '/shared/stats.js';
import { starOf } from '/shared/physics.js';

const $ = id => document.getElementById(id), gate = $('gate');
const remember = { get() { try { return localStorage.getItem('gu_device'); } catch { return null; } }, set(v) { try { localStorage.setItem('gu_device', v); } catch { /* storage is off; the cookie still works */ } } };
const card = (...k) => gate.replaceChildren(h('div.card', {}, k));
const title = () => h('h1', {}, 'Genesis ', h('span', {}, 'Universe'));

// ---------- Getting in ----------
async function start() {
  const cfg = await (await fetch('/api/config')).json();
  if (cfg.signedIn) return connect();
  const err = h('p', { role: 'alert', style: 'color:var(--coral)' }), g = h('div', { style: 'margin:16px 0' });
  const login = async body => {
    const r = await fetch('/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...body, device: remember.get() }) }), j = await r.json();
    if (!r.ok) { err.textContent = j.error; return; } remember.set(j.device); connect();
  };
  card(title(), h('p', { style: 'font-size:18px' }, 'A small copy of our own Earth, with our own past. Wake it up, and history becomes yours to dream.'), g,
    cfg.guests && h('button.main', { type: 'button', onclick: () => login({}) }, 'Play on this device'), err,
    h('p.soft', {}, `One person, one character. Your ${cfg.googleClientId ? 'Google account and device decide' : 'device decides'} your abilities, so signing up again changes nothing. No two players are ever the same. We store only scrambled versions of those IDs.`));
  if (cfg.googleClientId) document.head.append(h('script', { src: 'https://accounts.google.com/gsi/client', async: true, onload() { google.accounts.id.initialize({ client_id: cfg.googleClientId, callback: r => login({ credential: r.credential }) }); google.accounts.id.renderButton(g, { theme: 'filled_blue', size: 'large' }); }, onerror() { err.textContent = 'Google sign-in could not load. Check your connection.'; } }));
}
function creator() {
  let pick = null; const chosen = h('div', {}, 'Choose a character to continue.');
  const role = select('role', Object.entries(ROLES).map(([r, s]) => [r, `${r} (${s.map(x => STATS[x].name).join(', ')})`]));
  card(h('h2', {}, 'Who are you?'),
    h('div.stack', {}, drill('character', e => { pick = e; chosen.replaceChildren(legendCard(e), h('small.soft', {}, 'This is the legend. You start small, like everyone, with your points leaning the same way. It will be yours alone.')); }, { claim: true }), chosen),
    form([field('Name', input('name', { minLength: 2, maxLength: 20 })), field('Gender', input('gender', { maxLength: 24, placeholder: 'Any words you like', list: 'genders' })), h('datalist', { id: 'genders' }, ['Woman', 'Man', 'Non-binary', 'Genderless', 'Shapeshifter'].map(v => h('option', { value: v }))), field('Role', role), field('Color', h('input', { name: 'look', type: 'color', value: '#ff7a59' }))],
      d => pick ? act('born', { ...d, character: pick.id }) : toast('Choose a character first.', true), 'Reveal my abilities'),
    h('p.soft', {}, 'Abilities and starting stats are dealt at random, once.'));
}
function reveal() {
  const p = myself(); if (!p) return;
  card(h('h2', {}, `${p.name}, this is what you carry`), h('div.grid', { style: 'margin:16px 0' }, [...p.abilities, 'sig:' + p.id].map(a => abilityCard(findAbility(a), p))), soulCard(p), h('p'), statBars(p, ROLES[p.role]), h('h3', {}, 'Grow this first'), h('div.list', {}, advice(p, 1)), h('button.main', { type: 'button', style: 'margin-top:18px', onclick: enter }, 'Enter the world'));
}

// ---------- Connection ----------
let fine = (() => { try { return localStorage.getItem('gu_fine') !== 'no'; } catch { return true; } })();
let ws, view, world, playing = false, wantReveal = false, tries = 0, gone = false;
net.send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); else if (m.t !== 'pos') toast('Not connected.', true); };
function connect() {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`); ws.binaryType = 'arraybuffer';
  inbox.length = 0; ws.onmessage = ({ data }) => { inbox.push(data); pump(); };
  ws.onclose = e => {
    if (e.code === 4001) { gone = true; return toast('Your character was opened in another window.', true); } if (e.code === 4003) { gone = true; return toast('God has removed you from this world.', true); }
    if (gone) return; if (tries++ > 6) return toast('The server is not answering. Reload to try again.', true); toast('Connection lost. Trying again.', true); setTimeout(connect, 800 * tries);
  };
}
// Messages are handled strictly in order, even while the land is still unpacking.
const inbox = []; let pumping = false;
async function pump() {
  if (pumping) return; pumping = true;
  while (inbox.length) {
    const data = inbox.shift();
    try {
      if (typeof data === 'string') take(JSON.parse(data));
      else { const b = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(), n = W * H * D; world = { d: new Int16Array(b, 0, n), m: new Uint8Array(b, n * 2) }; view ||= new View($('view'), fine); view.load(world); tries = 0; }
    } catch (e) { console.error(e); }
  }
  pumping = false;
}
const effects = {};   // effect -> time it ends
const cool = {};
function take(m) {
  if (m.t === 'slice') {
    S[m.k] = m.v;
    if (m.k === 'species') view.setSpecies(m.v); if (m.k === 'objects') view.setObjects(m.v); if (m.k === 'places') view.setPlaces(m.v); if (m.k === 'models') { view.setModels(m.v); studio.draw(); }
    if (m.k === 'chronicle') { $('lines').replaceChildren(); m.v.slice(-6).forEach(e => line(e.m, 'world')); }
    if (m.k === 'players') { view.setPeople(m.v, S.me?.id); if (!playing) { if (!S.me.named && !gate.dataset.at) { gate.dataset.at = 'create'; creator(); } else if (wantReveal) { wantReveal = false; reveal(); } else if (S.me?.named && gate.dataset.at !== 'reveal') enter(); } drawPowers(); const b = playing && studio.allowed(); if (playing && b !== could) { could = b; studio.modeChanged(); } }
    if (m.k === 'world') { time = m.v.time; view.setSea(m.v.sea); GRID.value = m.v.phase === 'creation' ? 1 : 0; if (playing) { status(); if (was !== m.v.phase) { was = m.v.phase; if (!studio.allowed() && mode === 'studio') setMode('walk'); studio.modeChanged(); } } }
    if (m.k === 'cosmos' && S.world) sky();
    changed(m.k);
  } else if (m.t === 'me') { S.me = m.v; changed('me'); }
  else if (m.t === 'rolled') { gate.dataset.at = 'reveal'; if (myself()) reveal(); else wantReveal = true; }
  else if (m.t === 'sculpt') { sculpt(world, m.op); view.touch(m.op.x, m.op.z, m.op.r); }
  else if (m.t === 'patch') { patch(world, m); for (const i of m.i) { const q = i % (W * D); view.touch(q % W, Math.floor(q / W), 0); } }
  else if (m.t === 'obj') studio.objChanged(m);
  else if (m.t === 'live') { time = m.time; view.live(m.b); }
  else if (m.t === 'ps') view.movePeople(m.p);
  else if (m.t === 'log') { S.chronicle.push(m.e); line(m.e.m, 'world'); }
  else if (m.t === 'chat') line(m.m, m.god ? 'god' : '', m.from);
  else if (m.t === 'toast') toast(m.m); else if (m.t === 'no') { toast(m.m, true); if (m.back) for (const o of m.back) view.add(o); }
  else if (m.t === 'got') { toast(`+${m.n} ${itemName(m.item)}`); }
  else if (m.t === 'used') {
    if (m.by !== S.me.id) return; const a = findAbility(m.ability); for (const e of m.effects) effects[e] = performance.now() + m.lasts; if (m.effects.includes('dash')) effects.dashTier = m.tier; if (m.effects.includes('leap')) effects.leapTier = m.tier;
    cool[m.ability] = [performance.now(), m.wait]; toast(`${a.name}. ${m.effects.every(e => ['calm', 'vigor', 'strike'].includes(e)) ? (m.hit ? `It reached ${m.hit} being${m.hit > 1 ? 's' : ''}.` : 'No beings were near.') : m.effects.map(e => EFFECTS[e].text).join(' ')}${m.chord ? ` In harmony with ${m.chord}.` : ''}`);
  }
}
function line(t, cls, from) { const l = $('lines'); l.append(h(cls ? 'div.' + cls : 'div', {}, from && h('b', {}, from + ': '), t)); while (l.children.length > 7) l.firstChild.remove(); }

// ---------- Heads-up display ----------
let open = null;
const tools = { world: () => world, here: () => { const q = mode === 'studio' ? orbit.to : me; return { x: Math.min(W, Math.max(0, q.x)), z: Math.min(D, Math.max(0, q.z)) }; }, people: () => { const l = [...view.people.values()].filter(g => g.t).map(g => [g.t[0], g.t[2]]), q = tools.here(); return [...l, [q.x, q.z, true]]; }, go(x, z) { me.x = Math.min(W - 2, Math.max(2, x)); me.z = Math.min(D - 2, Math.max(2, z)); me.y = Math.max(groundAt(world, me.x, me.z), view.solids.top(me.x, me.z, H + 20)); me.vy = 0; orbit.to.set(me.x, Math.max(me.y, S.world.sea), me.z); if (orbit.dist > 60) orbit.dist = 34; }, blenderBox: studio.blenderBox, fine: () => fine, setFine(v) { fine = v; try { localStorage.setItem('gu_fine', v ? 'yes' : 'no'); } catch { /* not remembered */ } view.setQuality(v); } };
let was = null, could = null;
function status() { const w = S.world; $('status').replaceChildren(h('b', {}, w.name), h('div.soft', {}, w.phase === 'creation' ? w.needed ? `Waiting to awaken. ${w.confirms.length} of ${w.needed} confirmed` : 'Waiting to awaken' : w.laws.frozen ? 'Awake, time is frozen' : `Year ${w.years + 1} of the dream`), h('small.soft', {}, w.now ? `${w.now.name}. ${w.now.text}` : `Gravity ${w.laws.gravity.toFixed(2)} g`)); }
const KEYS = ['Z', 'X', 'C', 'V', 'B'], kit = p => [...p.abilities, 'sig:' + p.id];
function drawPowers() { const p = myself(); if (!p) return; $('powers').replaceChildren(...kit(p).map((id, i) => { const a = findAbility(id); return a && h('button', { type: 'button', title: EFFECTS[a.effect].text, onclick: () => act('use', { ability: id }) }, h('kbd', {}, KEYS[i]), a.name, h('i', { 'data-id': id })); }).filter(Boolean)); }
function show(tab) {
  open = open === tab ? null : tab; const p = $('panel'); p.hidden = !open; document.body.classList.toggle('open', Boolean(open)); $('powers').hidden = Boolean(open) || mode === 'studio';
  if (open) { document.exitPointerLock?.(); p.replaceChildren(...[h('button.small.x', { type: 'button', onclick: () => show(open) }, 'Close'), PANELS[open](tools)].flat(9).filter(Boolean)); p.scrollTop = 0; }
  $('tabs').replaceChildren(...Object.keys(PANELS).map(t => h('button', { type: 'button', ...pressed(t === open), onclick: () => show(t) }, t)));
}
function sky() { view.starColor = S.cosmos.star ? starOf(S.cosmos.star.mass).color : '#fff2cc'; }

// ---------- Moving and acting ----------
const me = { x: W / 2, y: FLOOR, z: D / 2, vx: 0, vy: 0, vz: 0, yaw: .6, pitch: -.08, fly: false, ground: false }, keys = new Set(), mouse = new THREE.Vector2(0, 0), CENTER = new THREE.Vector2(0, 0);
let time = .12, mode = 'walk', drag = null, noLock = false, target = null, being = null, over = true;
const orbit = studio.orbit;
const typing = () => { const a = document.activeElement; return a && (a.tagName === 'SELECT' || a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['range', 'checkbox', 'color', 'button'].includes(a.type))); };
function setMode(m) {
  if (m === 'studio') { document.exitPointerLock?.(); orbit.to.set(me.x, me.y, me.z); orbit.yaw = me.yaw; } else if (mode === 'studio') { me.x = Math.min(W - 1, Math.max(1, orbit.to.x)); me.z = Math.min(D - 1, Math.max(1, orbit.to.z)); me.y = Math.max(groundAt(world, me.x, me.z), view.solids.top(me.x, me.z, H + 20)); me.vy = 0; me.yaw = orbit.yaw; me.pitch = -.08; me.fly = false; }
  if (m === 'walk' && studio.T.tool === 'select') studio.setTool('place');
  mode = m; keys.clear(); $('cross').hidden = m === 'studio'; $('powers').hidden = m === 'studio' || Boolean(open); studio.modeChanged();
}
function enter() {
  if (playing) return; playing = true; gate.remove(); $('hud').hidden = false; status(); drawPowers(); show(null); open = null; sky(); was = S.world.phase; could = studio.allowed();
  const n = Number(S.me.id.slice(1)); [me.x, me.z] = S.me.at; me.x = Math.min(W - 2, Math.max(2, me.x + Math.cos(n * 2.4) * 2)); me.z = Math.min(D - 2, Math.max(2, me.z + Math.sin(n * 2.4) * 2)); me.y = groundAt(world, me.x, me.z);   // spread arrivals out
  studio.startStudio(view, () => mode); bind(); setMode(S.world.phase === 'creation' ? 'studio' : 'walk'); if (S.world.phase === 'creation' && myself().god) toast('The world is ready. Open God and press Awaken when you want history to begin.'); let last = performance.now(), sent = 0;
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (mode === 'walk') { step(dt); view.cam.position.set(me.x, me.y + 1.62, me.z); view.cam.rotation.set(me.pitch, me.yaw, 0); } else glide(dt);
    view.cam.updateMatrixWorld(); aim(); studio.tick(now); view.setTime(time, view.starColor); view.scene.fog.near = 70 + orbit.dist * (mode === 'studio' ? 1.5 : 0); view.scene.fog.far = 230 + orbit.dist * (mode === 'studio' ? 5 : 0);
    view.frame(dt, effects.sight > now, effects.light > now, mode === 'walk' ? view.cam.position : orbit.to, mode === 'walk' ? 38 : Math.min(95, Math.max(24, Math.ceil(orbit.dist / 12) * 12)));
    if (now - sent > 100) { sent = now; act('pos', { x: me.x, y: me.y, z: me.z, yaw: me.yaw, look: mode === 'studio' ? [orbit.to.x, orbit.to.z] : undefined, fly: me.fly || mode === 'studio' }); for (const i of $('powers').querySelectorAll('i')) { const c = cool[i.dataset.id]; i.style.width = c ? `${Math.min(100, (now - c[0]) / c[1] * 100)}%` : '100%'; } }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
const key = c => (keys.has(c) ? 1 : 0);
function glide(dt) {   // the studio camera circles a point on the land
  const f = key('KeyW') + key('ArrowUp') - key('KeyS') - key('ArrowDown'), s = key('KeyD') + key('ArrowRight') - key('KeyA') - key('ArrowLeft'), v = Math.max(8, orbit.dist) * dt * .9;
  orbit.to.x += (-Math.sin(orbit.yaw) * f + Math.cos(orbit.yaw) * s) * v; orbit.to.z += (-Math.cos(orbit.yaw) * f - Math.sin(orbit.yaw) * s) * v; orbit.to.y += (key('KeyE') - key('KeyQ')) * v;
  orbit.to.x = Math.min(W + 20, Math.max(-20, orbit.to.x)); orbit.to.z = Math.min(D + 20, Math.max(-20, orbit.to.z)); orbit.to.y = Math.min(70, Math.max(0, orbit.to.y));
  const c = view.cam, q = Math.cos(orbit.pitch); c.position.set(orbit.to.x + Math.sin(orbit.yaw) * q * orbit.dist, orbit.to.y + Math.sin(orbit.pitch) * orbit.dist, orbit.to.z + Math.cos(orbit.yaw) * q * orbit.dist);
  c.position.y = Math.max(c.position.y, groundAt(world, c.position.x, c.position.z) + .6); c.lookAt(orbit.to);
}
const SIDES = [[.3, 0], [-.3, 0], [0, .3], [0, -.3], [.21, .21], [-.21, .21], [.21, -.21], [-.21, -.21]];
const wall = (x, y, z) => { for (const [a, c] of SIDES) for (const b of [.62, 1.05, 1.45, 1.78]) if (view.solids.hit(x + a, y + b, z + c)) return true; return density(world, x, y + 1.7, z) > 0 || density(world, x, y + 1.1, z) > 0; };
const floorAt = (x, y, z) => { let g = groundAt(world, x, z, y); for (const [a, c] of [[0, 0], ...SIDES.slice(0, 4)]) g = Math.max(g, view.solids.top(x + a * .8, z + c * .8, y + .61)); return g; };
function step(dt) {
  const now = performance.now(), f = key('KeyW') - key('KeyS'), s = key('KeyD') - key('KeyA'), n = Math.hypot(f, s) || 1, space = key('Space'), law = S.world.laws.gravity, wet = me.y + 1 < S.world.sea;
  if (me.fly && !studio.allowed()) me.fly = false;
  let v = me.fly ? 16 : wet ? 3.4 : 5; if (key('ShiftLeft')) v *= 1.6; if (effects.dash > now) v *= 1.4 + effects.dashTier * .2;
  me.vx = (-Math.sin(me.yaw) * f + Math.cos(me.yaw) * s) / n * v; me.vz = (-Math.cos(me.yaw) * f - Math.sin(me.yaw) * s) / n * v;
  if (me.fly) me.vy = (space - key('KeyQ')) * 12;
  else { me.vy -= 20 * law * dt; if (effects.glide > now) me.vy = Math.max(me.vy, -2); if (wet) me.vy = space ? 3 : Math.max(me.vy, -1.2); if (space && me.ground) { me.vy = 7.2 * (effects.leap > now ? 1.3 + effects.leapTier * .15 : 1); me.ground = false; } }
  const parts = Math.ceil(Math.max(Math.hypot(me.vx, me.vz), Math.abs(me.vy)) * dt / .2) || 1, q = dt / parts;
  for (let i = 0; i < parts; i++) {
    for (const [ax, d] of [['x', me.vx * q], ['z', me.vz * q]]) {
      if (!d) continue; const x = ax === 'x' ? Math.min(W - 1.4, Math.max(.4, me.x + d)) : me.x, z = ax === 'z' ? Math.min(D - 1.4, Math.max(.4, me.z + d)) : me.z;
      if (wall(x, me.y, z) && !wall(me.x, me.y, me.z)) continue;
      const g = groundAt(world, x, z, me.y), rise = g - me.y; if (!me.fly && rise > .02 && rise / Math.abs(d) > 2.6 && g > groundAt(world, me.x, me.z, me.y)) continue;   // too steep to climb
      me.x = x; me.z = z;
    }
    const y = me.y + me.vy * q, g = floorAt(me.x, me.y, me.z);
    if (me.vy > 0 && wall(me.x, y, me.z) && !wall(me.x, me.y, me.z)) me.vy = 0;
    else if (y <= g || (me.ground && me.vy <= 0 && !me.fly && me.y - g < .45)) { me.y = me.y < g ? Math.min(g, me.y + Math.max(.04, (g - me.y) * .5)) : g; me.vy = 0; me.ground = true; } else { me.y = Math.min(120, y); me.ground = false; }
  }
}
function aim() {
  const at = mode === 'walk' ? CENTER : over ? mouse : null; if (studio.allowed()) { if (!drag?.look) studio.hover(at); target = null; } else { studio.hover(null); target = mode === 'walk' ? view.pick(CENTER, 7) : null; }
  being = mode === 'walk' && S.world.phase === 'living' ? view.aim() : null;
  const o = target?.id && view.objs.get(target.id), name = o ? PIECES[o.k]?.name || S.models.find(m => m.id === o.k)?.name : target && LANDS[landAt(world, target.point.x, target.point.y, target.point.z)]?.name;
  const t = being ? `${S.species.find(s => s.id === being.s)?.name}, energy ${being.e}. E to commune` : name || ''; if ($('target').textContent !== t) $('target').textContent = t;
}
const harvest = () => { if (!target) return; if (target.id) act('harvest', { id: target.id }); else { const p = target.point; act('harvest', { x: p.x, y: p.y, z: p.z }); } };
function bind() {
  const c = $('view'); let rep; const look = (x, y) => { me.yaw -= x * .0024; me.pitch = Math.max(-1.55, Math.min(1.55, me.pitch - y * .0024)); };
  const where = e => mouse.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  c.addEventListener('pointerdown', e => {
    if (document.activeElement !== document.body) document.activeElement.blur(); where(e); over = true;
    if (mode === 'studio') { if (e.button === 0 && !e.altKey) { studio.hover(mouse); studio.press(e.ctrlKey || e.metaKey, e.shiftKey); drag = { tool: true }; } else drag = { look: true, pan: e.button === 1 || e.shiftKey }; c.setPointerCapture(e.pointerId); if (e.button === 1) e.preventDefault(); return; }
    if (document.pointerLockElement !== c) { drag = { look: noLock, free: true, moved: 0, b: e.button }; if (!noLock) c.requestPointerLock()?.catch?.(() => { noLock = true; }); return; }
    use(e.button);
  });
  const use = b => { if (studio.allowed()) { studio.press(b === 0, false); drag = { tool: true }; } else if (b === 0) { harvest(); clearInterval(rep); rep = setInterval(harvest, 420); } };
  document.addEventListener('pointerlockerror', () => { noLock = true; });   // embedded pages refuse it, so dragging looks around instead
  document.addEventListener('mousemove', e => {
    if (mode === 'walk') { if (document.pointerLockElement === c) look(e.movementX, e.movementY); else if (drag?.free && noLock) { drag.moved += Math.abs(e.movementX) + Math.abs(e.movementY); look(e.movementX * 1.5, e.movementY * 1.5); } return; }
    where(e); over = e.target === c || Boolean(drag); if (!drag?.look) return;
    if (drag.pan) { const k = orbit.dist * .0016; orbit.to.x -= (Math.cos(orbit.yaw) * e.movementX + Math.sin(orbit.yaw) * e.movementY * 1.2) * k; orbit.to.z -= (-Math.sin(orbit.yaw) * e.movementX + Math.cos(orbit.yaw) * e.movementY * 1.2) * k; } else { orbit.yaw -= e.movementX * .005; orbit.pitch = Math.min(1.54, Math.max(-.2, orbit.pitch + e.movementY * .005)); }
  });
  const up = () => { clearInterval(rep); studio.release(); if (drag?.free && noLock && drag.moved < 5) { use(drag.b); studio.release(); clearInterval(rep); } drag = null; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault());
  c.addEventListener('wheel', e => { e.preventDefault(); if (mode === 'studio' && !e.ctrlKey) orbit.dist = Math.min(420, Math.max(3, orbit.dist * (1 + Math.sign(e.deltaY) * .1))); else studio.nudge(-Math.sign(e.deltaY)); }, { passive: false });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && typing()) document.activeElement.blur(); else if (e.key === 'Escape' && open) show(open);
    if (typing()) return; const cmd = e.ctrlKey || e.metaKey, edit = studio.allowed(), st = mode === 'studio', sel = st && studio.T.tool === 'select' && studio.T.sel.size;
    if (cmd && e.code === 'KeyZ' && edit) { e.preventDefault(); return studio.undoLast(); } if ((cmd || e.shiftKey) && e.code === 'KeyD' && sel) { e.preventDefault(); return studio.duplicate(); } if (cmd || e.altKey) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow')) { if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur(); if (document.activeElement?.type !== 'range') e.preventDefault(); }
    if (e.code === 'Tab' && document.activeElement === document.body) { e.preventDefault(); if (!e.repeat) setMode(st ? 'walk' : 'studio'); return; }
    if (sel && !e.repeat) { const g = { KeyG: 'translate', KeyR: 'rotate', KeyS: 'scale' }[e.code]; if (g) return studio.setGizmo(g); if (e.code === 'KeyX' || e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); return studio.removeChosen(); } }
    keys.add(e.code); if (e.repeat) return;
    if (e.code === 'Enter' && document.activeElement?.tagName !== 'BUTTON') { document.exitPointerLock?.(); $('say').focus(); e.preventDefault(); }
    else if (/^Digit[1-4]$/.test(e.code) && edit) { const t = ['select', 'place', 'sculpt', 'paint'][+e.code.at(-1) - 1]; if (t === 'select' && !st) setMode('studio'); studio.setTool(t); }
    else if (e.code === 'KeyF' && !st) { if (edit) { me.fly = !me.fly; me.vy = 0; } else toast('Flying is for builders. The world is locked.', true); }
    else if (e.code === 'KeyR' && edit) studio.spin(e.shiftKey ? -1 : 1);
    else if ((e.code === 'BracketLeft' || e.code === 'BracketRight') && edit) studio.nudge(e.code === 'BracketLeft' ? -1 : 1);
    else if (e.code === 'KeyE' && being) act('commune', { id: being.id });
    else if (!st) { const i = KEYS.indexOf(e.code.slice(3)); if (e.code.startsWith('Key') && i >= 0) act('use', { ability: kit(myself())[i] }); }
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); clearInterval(rep); });
  $('chat').addEventListener('submit', e => { e.preventDefault(); const v = $('say').value.trim(); if (v) act('chat', { m: v }); $('say').value = ''; $('say').blur(); });
}
start().catch(() => card(title(), h('p', {}, 'The server is not answering. Start it and reload this page.')));
