// Building: pick a thing, click the world. The same tools work while walking or from the studio camera.
import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { S, act, h, toast, pressed, live, field, can, who } from './ui.js';
import { thumbnails, poseOf, fitModel } from './scene.js';
import { pieceGeometry, finishOf } from './models.js';
import { PIECES, CATS, FINISHES } from '/shared/pieces.js';
import { LANDS, BRUSHES, OPPOSITE, groundAt, W, D } from '/shared/world.js';

export const T = { tool: 'place', cat: 'nature', k: 'oak', color: '#5d9440', finish: 'matte', yaw: .6, size: 1, snap: true, brush: 'raise', land: 0, r: 6, power: .5, sel: new Set(), gizmo: 'translate' };
const TOOLS = { select: ['Select', 'Pick pieces to move, turn or resize'], place: ['Place', 'Put pieces in the world'], sculpt: ['Sculpt', 'Shape the land'], paint: ['Paint', 'Change what the land is made of'] };
const COLORS = ['#efe3cd', '#d9c7a8', '#b88a55', '#8d5f3a', '#a8492f', '#e07a4f', '#f2b33d', '#5d9440', '#2f6b4a', '#3f9ec2', '#3f5f8c', '#8f6bc4', '#e58fb0', '#8f8c89', '#3a3742', '#ffffff'];
const undo = []; let view, thumb, gizmo, pivot, ghost, ghostKey = '', stroke = 0, held = null, spot = null, lastDab = 0, lastPut = null, pending = 0, clip = null, tray, bar, note, modeOf = () => 'studio', flat = 0;
export const orbit = { to: new THREE.Vector3(W / 2, 17, D / 2), yaw: .2, pitch: .55, dist: 40 };
const round = (v, s) => Math.round(v / s) * s, r4 = v => Math.round(v * 1e4) / 1e4;
const isFile = k => k[0] === 'g' && k !== 'glow' && !PIECES[k], isModel = k => k[0] === 'm' && !PIECES[k];
export const allowed = () => S.world.phase === 'creation' || can('build');

export function startStudio(v, getMode) {
  view = v; modeOf = getMode; tray = document.getElementById('tray'); bar = document.getElementById('tools'); note = document.getElementById('note');
  gizmo = new TransformControls(view.cam, view.r.domElement); gizmo.setSize(.85); pivot = new THREE.Object3D(); view.scene.add(pivot, gizmo.getHelper());
  let from = null;
  gizmo.addEventListener('mouseDown', () => { pivot.updateMatrix(); from = { inv: pivot.matrix.clone().invert(), was: [...T.sel].map(id => structuredClone(view.objs.get(id))).filter(Boolean) }; });
  gizmo.addEventListener('objectChange', () => { if (!from) return; pivot.updateMatrix(); const d = pivot.matrix.clone().multiply(from.inv); for (const o of from.was) { const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); d.clone().multiply(poseOf(o)).decompose(p, q, s); view.add({ ...o, p: p.toArray().map(r4), q: q.toArray().map(r4), s: s.toArray().map(x => r4(Math.min(12, Math.max(.1, Math.abs(x))))) }); } view.mark(T.sel); });
  gizmo.addEventListener('mouseUp', () => { if (!from) return; send(from.was.map(o => view.objs.get(o.id)), from.was); from = null; aimGizmo(); });
  draw();
}
const send = (now, was) => { act('shift', { list: now.map(({ id, p, q, s, c, f }) => ({ id, p, q, s, c, f })) }); if (was) undo.push({ t: 'shift', list: was.map(({ id, p, q, s, c, f }) => ({ id, p, q, s, c, f })) }); };
export function undoLast() { const u = undo.pop(); if (!u) return toast('Nothing to undo.'); if (u.t === 'put') pending--; act(u.t, u); }
export function objChanged(m) {   // the server's answer to any piece change
  for (const o of m.add || []) view.add(o); for (const o of m.set || []) view.add(o); for (const id of m.del || []) { view.del(id); T.sel.delete(id); }
  if (m.add && m.by === S.me.id) { if (pending >= 0) undo.push({ t: 'drop', ids: m.add.map(o => o.id) }); else pending++; if (clip) { clip = null; choose(m.add.map(o => o.id)); } }
  if ((m.set || m.del) && T.sel.size + (m.del?.length || 0)) { view.mark(T.sel); if (!gizmo?.dragging) aimGizmo(); }
}
export function refused(list) { /* put back anything the server would not accept */ for (const o of list) view.add(o); }

// ---------- Choosing and editing pieces ----------
function choose(ids) { T.sel = new Set(ids); view.mark(T.sel); aimGizmo(); draw(); }
function aimGizmo() {
  const os = [...T.sel].map(i => view.objs.get(i)).filter(Boolean); if (!os.length || modeOf() !== 'studio' || T.tool !== 'select' || !allowed()) return gizmo?.detach();
  const c = os.reduce((v, o) => v.add(new THREE.Vector3(...o.p)), new THREE.Vector3()).divideScalar(os.length); pivot.position.copy(c); pivot.scale.set(1, 1, 1); if (os.length === 1) pivot.quaternion.set(...os[0].q); else pivot.quaternion.identity();
  gizmo.attach(pivot); gizmo.setMode(T.gizmo); gizmo.setSpace(T.gizmo === 'translate' ? 'world' : 'local'); gizmo.setTranslationSnap(T.snap ? .25 : null); gizmo.setRotationSnap(T.snap ? Math.PI / 12 : null); gizmo.setScaleSnap(T.snap ? .1 : null);
}
export function setGizmo(m) { T.gizmo = m; aimGizmo(); draw(); }
const chosen = () => [...T.sel].map(i => view.objs.get(i)).filter(Boolean);
function restyle(p) { const was = chosen().map(o => structuredClone(o)); if (was.length) send(was.map(o => ({ ...o, ...p })), was); }
export function removeChosen() { const os = chosen(); if (!os.length) return; undo.push({ t: 'put', list: os.map(({ k, p, q, s, c, f }) => ({ k, p, q, s, c, f })) }); act('drop', { ids: os.map(o => o.id) }); choose([]); }
export function duplicate() { const os = chosen(); if (!os.length) return; clip = true; act('put', { list: os.map(({ k, p, q, s, c, f }) => ({ k, p: [p[0] + 1.5, p[1], p[2] + 1.5], q, s, c, f })) }); }
function settle() { const was = chosen().map(o => structuredClone(o)); if (!was.length) return; const low = Math.min(...was.map(o => o.p[1])), at = was.reduce((v, o) => [v[0] + o.p[0] / was.length, v[1] + o.p[2] / was.length], [0, 0]), y = groundAt(view.w, at[0], at[1], low + 1); send(was.map(o => ({ ...o, p: [o.p[0], r4(o.p[1] - low + y), o.p[2]] })), was); }
function saveModel(name) { const os = chosen(); if (!os.length) return; const n = os.length, cx = os.reduce((a, o) => a + o.p[0], 0) / n, cz = os.reduce((a, o) => a + o.p[2], 0) / n, y = Math.min(...os.map(o => o.p[1])); act('model', { name, parts: os.map(({ k, p, q, s, c, f }) => ({ k, p: [r4(p[0] - cx), r4(p[1] - y), r4(p[2] - cz)], q, s, c, f })) }); toast(`${name} is saved under My models, in Place.`); }

// ---------- Placing ----------
const turned = () => new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), T.yaw);
function partsFor(k) { if (isModel(k)) return S.models.find(m => m.id === k)?.parts || []; return [{ k, p: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1], c: T.color, f: T.finish }]; }
function placed() {   // where the held piece would land
  if (!spot) return null; const p = spot.point.clone(), build = PIECES[T.k]?.cat === 'build' || PIECES[T.k]?.cat === 'shape' || isModel(T.k) || isFile(T.k);
  if (spot.id && spot.normal.y < .5) p.addScaledVector(spot.normal, .5 * T.size);
  if (T.snap && build) { p.x = round(p.x, .5); p.z = round(p.z, .5); if (!spot.id || spot.normal.y < .5) p.y = round(p.y, .25); }
  if (!spot.id && PIECES[T.k]?.cat === 'nature') p.y -= .06; const m = new THREE.Matrix4().compose(p, turned(), new THREE.Vector3(T.size, T.size, T.size));
  return partsFor(T.k).map(o => { const a = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.clone().multiply(poseOf(o)).decompose(a, q, s); return { k: o.k, p: a.toArray().map(r4), q: q.toArray().map(r4), s: s.toArray().map(x => r4(Math.min(12, Math.max(.1, x)))), c: o.c, f: o.f }; });
}
function place() { const list = placed(); if (!list?.length) return; if (list.some(o => o.p[0] < 0 || o.p[2] < 0 || o.p[0] > W || o.p[2] > D)) return; act('put', { list }); lastPut = spot.point.clone(); if (PIECES[T.k]?.cat === 'nature') { T.yaw = Math.random() * 6.28; T.size = Math.round((.8 + Math.random() * .5) * 100) / 100; } }
function drawGhost() {
  const on = T.tool === 'place' && spot && allowed(); if (ghost) ghost.visible = Boolean(on); if (!on) return; const key = T.k + T.finish;
  if (key !== ghostKey) { if (ghost) view.scene.remove(ghost); ghost = new THREE.Group(); ghostKey = key; const g = ghost; view.scene.add(g); const mat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .55, depthWrite: false }); if (isFile(T.k)) view.file(T.k).then(f => f && g.add(f.clone())); else for (const o of partsFor(T.k)) if (PIECES[o.k]) { const m = new THREE.Mesh(pieceGeometry(o.k), mat.clone()); m.matrixAutoUpdate = false; g.add(m); } }
  const list = placed(); if (isFile(T.k)) poseOf(list[0]).decompose(ghost.position, ghost.quaternion, ghost.scale); else { ghost.position.set(0, 0, 0); ghost.children.forEach((m, i) => { m.matrix.copy(poseOf(list[i])); m.material.color.set(list[i].c).lerp(new THREE.Color('#fff'), .15); }); }
}

// ---------- Pointer ----------
export function hover(ndc) { if (!ndc || gizmo?.dragging) return; const sculpting = T.tool === 'sculpt' || T.tool === 'paint'; if (held && sculpting && spot) { const s = view.pick(ndc, modeOf() === 'walk' ? 40 : 400, true); if (s) spot = s; } else spot = view.pick(ndc, modeOf() === 'walk' ? 14 + (sculpting ? 20 : 0) : 400, sculpting); view.showRing(sculpting && allowed() ? spot?.point : null, T.r); drawGhost(); }
export function press(back, add) {   // back = the opposite action: lower instead of raise, remove instead of place
  if (!allowed() || gizmo?.dragging || (gizmo?.axis && T.tool === 'select')) return; stroke++; held = { back };
  if (T.tool === 'sculpt' || T.tool === 'paint') { flat = spot?.point.y || 0; dab(); }
  else if (T.tool === 'place') { if (back) { if (spot?.id) dropOne(spot.id); } else place(); }
  else if (spot?.id) { const o = view.objs.get(spot.id), ids = o.g && !add ? [...view.objs.values()].filter(x => x.g === o.g).map(x => x.id) : [o.id]; if (add) { const s = new Set(T.sel); for (const i of ids) s.has(i) ? s.delete(i) : s.add(i); choose(s); } else choose(ids); } else if (!add) choose([]);
}
function dropOne(id) { const o = view.objs.get(id); if (!o) return; const ids = o.g ? [...view.objs.values()].filter(x => x.g === o.g) : [o]; undo.push({ t: 'put', list: ids.map(({ k, p, q, s, c, f }) => ({ k, p, q, s, c, f })) }); act('drop', { ids: ids.map(x => x.id) }); }
export function release() { if (held && stroke === held.done) undo.push({ t: 'unsculpt' }); held = null; }
function dab() { if (!spot) return; const mode = T.tool === 'paint' ? 'paint' : held.back ? OPPOSITE[T.brush] : T.brush; if (mode === 'paint' && !T.land) return toast('Choose a material first.', true); const p = spot.point; held.done = stroke; act('sculpt', { mode, x: r4(p.x), y: r4(Math.min(63, Math.max(0, p.y))), z: r4(p.z), r: T.r, s: T.power, mat: T.land, h: r4(Math.max(0, flat)), stroke }); }
export function tick(now) { if (!held || !allowed()) return; if ((T.tool === 'sculpt' || T.tool === 'paint') && now - lastDab > 90) { lastDab = now; dab(); } else if (T.tool === 'place' && !held.back && PIECES[T.k]?.cat === 'nature' && spot && !spot.id && lastPut && lastPut.distanceTo(spot.point) > Math.max(1.2, view_gap())) place(); }
const view_gap = () => ({ oak: 3.4, pine: 2.6, birch: 2.2, palm: 3, blossom: 2.8, cliff: 4 }[T.k] || 1.4);
export function setTool(t) { if (!TOOLS[t]) return; T.tool = t; spot = null; view.showRing(null); if (ghost) ghost.visible = false; if (t !== 'select') { T.sel.clear(); view.mark([]); } aimGizmo(); draw(); }
export function nudge(k) {   // size keys
  if (T.tool === 'sculpt' || T.tool === 'paint') T.r = Math.min(16, Math.max(1, T.r + k)); else if (T.tool === 'place') T.size = Math.min(6, Math.max(.2, Math.round((T.size + k * .1) * 10) / 10)); draw();
}
export function spin(k) { T.yaw = round(T.yaw, Math.PI / 12) + k * Math.PI / (T.snap ? 4 : 12); drawGhost(); }
export function modeChanged() { aimGizmo(); draw(); }

// ---------- Tray ----------
const swatches = (now, set) => [...COLORS.map(c => h('button.sw', { type: 'button', title: c, ariaLabel: `Color ${c}`, ...pressed(now === c), style: `background:${c}`, onclick: () => { set(c); draw(); } })), h('input.sw', { type: 'color', value: now, ariaLabel: 'Any color', onchange: e => { set(e.target.value); draw(); } })];
const chips = (o, now, set) => Object.entries(o).map(([k, t]) => h('button.small', { type: 'button', ...pressed(k === now), onclick: () => { set(k); draw(); } }, t));
const slide = (t, min, max, step, v, set) => h('label.slide', {}, `${t} ${v}`, h('input', { type: 'range', min, max, step, value: v, oninput(e) { set(+e.target.value); e.target.parentNode.firstChild.data = `${t} ${e.target.value}`; } }));
const lands = skip => LANDS.map((l, i) => i >= skip && h('button.land', { type: 'button', title: l.name, ...pressed(T.land === i), onclick: () => { T.land = i; draw(); } }, h('i', { style: i ? `background:#${l.color.toString(16).padStart(6, '0')}` : 'background:repeating-linear-gradient(45deg,#54478a 0 5px,#2a2150 5px 10px)' }), l.name));
export function draw() {
  if (!tray) return; const ok = allowed(), walk = modeOf() === 'walk'; bar.hidden = tray.hidden = !ok; document.body.classList.toggle('walk', walk); if (!ok) { note.replaceChildren(walk ? 'Left click harvests. E communes with a being. Tab for an overview.' : 'Overview. Drag with the right button to look around. Tab to walk.'); return; }
  bar.replaceChildren(...Object.entries(TOOLS).map(([k, [t, d]], i) => h('button', { type: 'button', title: d, ...pressed(T.tool === k), onclick: () => setTool(k) }, h('kbd', {}, i + 1), t)), h('button', { type: 'button', title: 'Undo your last change (Ctrl+Z)', onclick: undoLast }, 'Undo'));
  const rows = []; const scroll = tray.querySelector('.pieces')?.scrollLeft || 0;
  if (T.tool === 'place') {
    const mine = S.models.filter(m => m.ok); thumb ||= thumbnails();
    rows.push(h('div.line', {}, chips({ ...CATS, mine: `My models${mine.length ? ` ${mine.length}` : ''}` }, T.cat, k => { T.cat = k; }), h('span.gap'), h('label.tick', {}, h('input', { type: 'checkbox', checked: T.snap, onchange: e => { T.snap = e.target.checked; } }), 'Snap to grid')));
    const pick = (k, name, img) => h('button.piece', { type: 'button', ...pressed(T.k === k), onclick() { T.k = k; const p = PIECES[k]; if (p) { T.color = p.color || (p.cat === 'nature' ? T.color : '#d9c7a8'); T.finish = p.finish || 'matte'; } T.size = 1; if (p?.cat === 'build') T.yaw = round(T.yaw, Math.PI / 2); draw(); } }, img ? h('img', { src: img, alt: '' }) : h('span.cube', {}, '3D'), name);
    rows.push(h('div.pieces', {}, T.cat === 'mine' ? (mine.length ? mine.map(m => pick(m.id, m.name, m.parts && thumb(m.id, m.parts))) : h('p.soft', {}, 'Nothing yet. Select some pieces and save them as a model, or bring in a .glb from Blender in the World panel.')) : Object.entries(PIECES).filter(([, p]) => p.cat === T.cat).map(([k, p]) => pick(k, p.name, thumb(k)))));
    if (PIECES[T.k]) rows.push(h('div.line', {}, swatches(T.color, c => { T.color = c; }), PIECES[T.k].cat !== 'nature' && chips(FINISHES, T.finish, f => { T.finish = f; })));
  } else if (T.tool === 'sculpt') { const { paint, ...b } = BRUSHES; rows.push(h('div.line', {}, chips(b, T.brush, k => { T.brush = k; }), slide('Size', 1, 16, 1, T.r, v => { T.r = v; }), slide('Strength', .1, 1, .1, T.power, v => { T.power = v; })), h('div.line.lands', {}, lands(0))); }
  else if (T.tool === 'paint') rows.push(h('div.line', {}, slide('Size', 1, 16, 1, T.r, v => { T.r = v; })), h('div.line.lands', {}, lands(1)));
  else if (T.sel.size) { const o = chosen()[0], name = h('input', { placeholder: 'Name it to save as a model', maxLength: 28, ariaLabel: 'Model name' }); rows.push(h('div.line', {}, h('b', {}, T.sel.size === 1 ? PIECES[o?.k]?.name || S.models.find(m => m.id === o?.k)?.name || 'Piece' : `${T.sel.size} pieces`), o && h('span.soft', {}, o.by === 'past' ? 'part of our history' : `by ${who(o.by)}`), chips({ translate: 'Move (G)', rotate: 'Turn (R)', scale: 'Resize (S)' }, T.gizmo, setGizmo), h('button.small', { type: 'button', onclick: settle }, 'Set on ground'), h('button.small', { type: 'button', onclick: duplicate }, 'Duplicate'), h('button.small.bad', { type: 'button', onclick: removeChosen }, 'Delete')), h('div.line', {}, swatches(o?.c || '#ffffff', c => restyle({ c })), PIECES[o?.k]?.cat !== 'nature' && chips(FINISHES, o?.f, f => restyle({ f }))), h('div.line', {}, name, h('button.small', { type: 'button', onclick: () => (name.value.trim().length > 1 ? saveModel(name.value.trim()) : toast('Give it a name first.', true)) }, 'Save as model'))); }
  else rows.push(h('p.soft', {}, 'Click a piece to select it. Hold Shift to select more.'));
  tray.replaceChildren(...rows); const s = tray.querySelector('.pieces'); if (s) s.scrollLeft = scroll;
  const what = { place: walk ? 'Right click places, left click removes' : 'Click places, Ctrl+click removes', sculpt: walk ? 'Hold right click to shape, left click for the opposite' : 'Hold to shape, Ctrl for the opposite', paint: walk ? 'Hold right click to paint' : 'Hold to paint', select: 'Click selects, Shift adds' }[T.tool], more = T.tool === 'place' ? 'R turns, [ ] resizes. ' : T.tool === 'select' ? '' : '[ ] brush size. ';
  note.replaceChildren(`${what}. ${more}${walk ? 'F flies, Tab opens the studio' : 'Right drag orbits, middle drag pans, wheel zooms, Tab to walk'}`);
}

// ---------- Blender files ----------
export function blenderBox() {
  const pickFile = h('input', { type: 'file', accept: '.glb', ariaLabel: 'Choose a .glb file' }), solid = h('input', { type: 'checkbox', checked: true }), go = h('button.main', { type: 'button', onclick: upload }, 'Add this model');
  async function upload() {
    const f = pickFile.files[0]; if (!f) return toast('Choose a .glb file first.', true); if (f.size > 4e6) return toast('Keep model files under 4 MB.', true); go.disabled = true;
    try { const buf = await f.arrayBuffer(); let box; try { box = fitModel((await new GLTFLoader().parseAsync(buf.slice(0), '')).scene).box; } catch { throw new Error('That file could not be read. In Blender, use File, Export, glTF 2.0 and choose glTF Binary.'); }
      const r = await fetch('/api/model', { method: 'POST', headers: { 'content-type': 'model/gltf-binary', 'x-model': encodeURIComponent(JSON.stringify({ name: f.name.replace(/\.glb$/i, ''), box, solid: solid.checked })) }, body: buf }), j = await r.json(); if (!r.ok) throw new Error(j.error); toast(j.ok ? 'Added. Find it in Place, under My models.' : 'Sent. God or a helper approves uploads before anyone can place them.'); pickFile.value = ''; } catch (e) { toast(e.message, true); } go.disabled = false;
  }
  const save = h('button', { type: 'button', async onclick() { save.disabled = true; save.textContent = 'Preparing'; try { const b = await view.exportWorld(S.world.name), a = h('a', { href: URL.createObjectURL(new Blob([b], { type: 'model/gltf-binary' })), download: `${S.world.name.replace(/[^\p{L}\p{N} _-]/gu, '')}.glb` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); } catch { toast('The export did not work.', true); } save.disabled = false; save.textContent = 'Download this world'; } }, 'Download this world');
  return [h('h3', {}, 'Blender'), h('p.soft', {}, 'Bring in your own model, or take the whole world out as a .glb file and open it in Blender.'), h('div.item', {}, h('div.stack', { style: 'margin:0' }, pickFile, h('label.tick', {}, solid, 'Solid, so people cannot walk through it'), go)), h('div', { style: 'margin-top:10px' }, save),
    live(['models', 'players'], () => h('div.list', {}, S.models.map(m => h('div.item', {}, h('div.row', {}, h('span', {}, h('b', {}, m.name), ` by ${who(m.by)}`), h('span', {}, !m.ok && (can('catalog') ? h('button.small', { type: 'button', onclick: () => act('allow', { id: m.id }) }, 'Approve') : h('small', {}, 'Waiting')), ' ', (m.by === S.me.id || can('catalog')) && h('button.small', { type: 'button', onclick: () => act('unmodel', { id: m.id }) }, 'Remove'))), h('small.soft', {}, m.file ? `From a file, ${m.tris.toLocaleString('en')} triangles` : `${m.parts.length} pieces`)))))];
}
