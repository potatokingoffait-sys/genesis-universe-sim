// Everything on screen: smooth land, pieces, water, sky, light, beings and people.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { W, H, D, CHUNK, LANDS, at, density, groundAt, index } from '/shared/world.js';
import { PIECES, Solids, modelBox } from '/shared/pieces.js';
import { lightness } from '/shared/life.js';
import { skin, TIME, GRID } from './skin.js';
import { pieceGeometry, bodyGeometry, finishOf, grassGeometry } from './models.js';

const LC = LANDS.map(l => new THREE.Color(l.color ?? 0)), ROCK = new THREE.Color(0x7b736a), m4 = new THREE.Matrix4(), col = new THREE.Color();
const rand = n => { const h = Math.sin(n * 127.1) * 43758.5453; return h - Math.floor(h); };
function label(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 512; c.height = 80; g.font = '52px Jersey, monospace'; const w = Math.min(500, g.measureText(text).width + 36);
  g.fillStyle = '#1f1838d0'; g.fillRect(256 - w / 2, 6, w, 66); g.fillStyle = '#f3effc'; g.textAlign = 'center'; g.fillText(text, 256, 56, 470);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, toneMapped: false })); s.scale.set(2.6, .41, 1); s.position.y = 2.2; return s;
}
export const poseOf = o => new THREE.Matrix4().compose(new THREE.Vector3(...o.p), new THREE.Quaternion(...o.q), new THREE.Vector3(...o.s));

export class View {
  constructor(canvas, fine) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = .92; this.r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(65, 1, .1, 2400); this.cam.rotation.order = 'YXZ'; this.scene.fog = new THREE.Fog(0, 90, 420);
    this.sun = new THREE.DirectionalLight(0xffffff, 3); this.sun.castShadow = true; Object.assign(this.sun.shadow, { bias: -.0004, normalBias: .05 });
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x6b5a4c, .5); this.lamp = new THREE.PointLight(0xffdca0, 0, 30, 1.4); this.scene.add(this.sun, this.sun.target, this.hemi, this.lamp);
    this.glowLights = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(0xffb060, 0, 16, 1.6); this.scene.add(l); return l; });
    this.mats = {}; this.landMat = this.mat('land'); this.grassMat = skin('skin', { side: THREE.DoubleSide, roughness: .9 });
    const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); } float fb(vec2 p){ return n(p)*.5+n(p*2.1)*.27+n(p*4.3)*.15+n(p*8.9)*.08; }`;
    this.skyU = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, under: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, disc: { value: new THREE.Color('#fff2cc') }, day: { value: 1 }, uTime: TIME, show: { value: 1 } };
    const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false, uniforms: this.skyU, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform vec3 top, low, under, sun, disc; uniform float day, uTime, show; varying vec3 d; ${NOISE}
        void main(){ vec3 v = normalize(d); vec3 c = v.y > 0. ? mix(low, top, pow(clamp(v.y*1.5,0.,1.), .62)) : mix(low, under, pow(clamp(-v.y*2.2,0.,1.), .5)); float a = max(dot(v, sun), 0.);
        c += disc * (.22*pow(a, 24.) + .1*pow(a, 5.)) * (.25+.75*day);
        if (v.y > .02) { vec2 q = v.xz/(v.y+.22)*1.5 + uTime*.004; float f = smoothstep(.5,.78, fb(q)); float l = smoothstep(.4,.9, fb(q + sun.xz*.12)); c = mix(c, mix(vec3(1.), low*.8, l*.7)*(.12+.88*day) + disc*.12*pow(a,4.), f*smoothstep(.02,.22,v.y)*.8); }
        c += disc * show * smoothstep(.9988,.9993,a) * 3.;
        vec3 mo = normalize(vec3(-sun.x, -sun.y, sun.z*.6)); float q = dot(v, mo); if (q > .99) { float md = smoothstep(.99935,.99945,q); vec3 t = normalize(cross(mo, vec3(0.,1.,0.))); vec2 mp = vec2(dot(v,t), dot(v,cross(t,mo)))*140.; c += show*(1.-day)*(vec3(.9,.92,.85)*md*(.72+.4*fb(mp+9.)) + vec3(.16,.19,.28)*smoothstep(.993,1.,q)); } gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        }` });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1900, 32, 20), skyMat); this.scene.add(this.sky);
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat)); this.pmrem = new THREE.PMREMGenerator(this.r); this.envAt = -9;
    const sp = []; for (let i = 0; i < 1800; i++) { const y = rand(i) * 1.2 - .2, a = rand(i + 5000) * 6.283, r = Math.sqrt(1 - Math.min(1, y * y)); sp.push(Math.cos(a) * r * 1800, y * 1800, Math.sin(a) * r * 1800); }
    this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 1.9, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false, toneMapped: false })); this.scene.add(this.stars);
    // water reads a height map of the land, so it is clear in the shallows and foams at the shore
    this.tops = new Uint16Array(W * D); this.topMap = new THREE.DataTexture(this.tops, W, D, THREE.RedFormat, THREE.HalfFloatType); this.topMap.minFilter = this.topMap.magFilter = THREE.LinearFilter;
    const wm = new THREE.MeshStandardMaterial({ color: '#1d6f8f', roughness: .08, metalness: .1, transparent: true });
    wm.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: TIME, tops: { value: this.topMap }, sea: this.seaU = { value: 0 } });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp = (modelMatrix * vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wp; uniform float uTime, sea; uniform sampler2D tops; ${NOISE}`)
        .replace('#include <color_fragment>', `vec2 uv = (wp.xz + .5) / vec2(${W}., ${D}.); float ins = step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.); float dep = mix(12., sea - texture2D(tops, uv).r, ins); float deep = smoothstep(0., 7., dep);
          diffuseColor.rgb = mix(vec3(.12,.52,.52), vec3(.012,.10,.19), deep); float foam = smoothstep(.55,.0,dep + .32*(fb(wp.xz*1.3 + uTime*.12)-.5)*2. - .12*sin(uTime*.9 + wp.x*.2)) * smoothstep(.36,.6, fb(wp.xz*3. - uTime*.08)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.92,.97,1.), foam*.85); diffuseColor.a = max(mix(.42,.93,deep), foam);`)
        .replace('#include <normal_fragment_maps>', `vec2 w1 = wp.xz*.35 + uTime*.05, w2 = wp.xz*1.2 - uTime*.09; float e=.12, fadeN = 1./(1.+vViewPosition.z*.03); vec2 dn = vec2(fb(w1+vec2(e,0.))-fb(w1-vec2(e,0.)), fb(w1+vec2(0.,e))-fb(w1-vec2(0.,e)))*1.6 + vec2(n(w2+vec2(e,0.))-n(w2-vec2(e,0.)), n(w2+vec2(0.,e))-n(w2-vec2(0.,e)))*.35; normal = normalize((viewMatrix * vec4(normalize(vec3(-dn.x*fadeN, 1., -dn.y*fadeN)),0.)).xyz);`); };
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600).rotateX(-Math.PI / 2), wm); this.water.position.set(W / 2, 0, D / 2); this.water.visible = false; this.scene.add(this.water);

    this.chunks = new Map(); this.dirty = new Set(); this.kinds = new Map(); this.beings = new Map(); this.people = new Map();
    this.objs = new Map(); this.buckets = new Map(); this.stale = new Set(); this.files = new Map(); this.loose = new Map(); this.models = [];
    this.solids = new Solids(o => PIECES[o.k]?.solid || modelBox(this.models.find(m => m.id === o.k)));
    this.outline = new THREE.Group(); this.scene.add(this.outline); this.outMat = new THREE.MeshBasicMaterial({ color: 0xff9a2e, side: THREE.BackSide, toneMapped: false });
    this.outMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.); vec3 nn = normalize(normalMatrix * normal); mvPosition.xyz += nn * max(.018, -mvPosition.z * .0035); gl_Position = projectionMatrix * mvPosition;'); };
    this.ring = new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(96 * 3), 3)), new THREE.LineBasicMaterial({ color: 0xffc65c, depthTest: false, transparent: true, toneMapped: false })); this.ring.frustumCulled = false; this.ring.visible = false; this.ring.renderOrder = 20; this.scene.add(this.ring);
    this.caster = new THREE.Raycaster(); this.sunDir = new THREE.Vector3(0, 1, 0); this.setQuality(fine);
    const fit = () => { this.r.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.updateProjectionMatrix(); }; this.fit = fit; addEventListener('resize', fit); fit();
  }
  setQuality(fine) { this.fine = fine; this.r.setPixelRatio(fine ? Math.min(2, devicePixelRatio) : Math.min(1, devicePixelRatio)); this.r.shadowMap.enabled = fine; this.sun.castShadow = fine; this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); if (this.fit) this.fit(); }
  mat(kind) { return this.mats[kind] ||= skin(kind); }

  // ---------- Land: surface nets over the density field ----------
  load(w) { this.w = w; for (let x = 0; x < W / CHUNK; x++) for (let z = 0; z < D / CHUNK; z++) this.dirty.add(x + ',' + z); }
  touch(x, z, r) { const c = v => Math.floor(v / CHUNK), lim = (v, m) => Math.min(m / CHUNK - 1, Math.max(0, c(v))); for (let a = lim(x - r - 7, W); a <= lim(x + r + 7, W); a++) for (let b = lim(z - r - 7, D); b <= lim(z + r + 7, D); b++) this.dirty.add(a + ',' + b); }
  mesh(key) {
    const [cx, cz] = key.split(',').map(Number), w = this.w, x0 = cx * CHUNK - 1, z0 = cz * CHUNK - 1, n = CHUNK + 1, pos = [], nor = [], color = [], mask = [], idx = [], ids = new Int32Array(n * n * (H + 1)).fill(-1), tufts = [];
    const old = this.chunks.get(key); if (old) for (const m of old) { this.scene.remove(m); if (m.isInstancedMesh) m.dispose(); else m.geometry.dispose(); }
    const cell = (x, y, z) => ids[(x - x0) + n * ((z - z0) + n * (y + 1))], c = new Float64Array(8);
    for (let y = -1; y < H; y++) for (let z = z0; z < z0 + n; z++) for (let x = x0; x < x0 + n; x++) {
      let bits = 0; for (let i = 0; i < 8; i++) { c[i] = at(w, x + (i & 1), y + (i >> 1 & 1), z + (i >> 2)); if (c[i] > 0) bits |= 1 << i; }
      if (bits === 0 || bits === 255) continue;
      let px = 0, py = 0, pz = 0, k = 0;
      for (let i = 0; i < 8; i++) for (const b of [1, 2, 4]) { const j = i | b; if (j === i || (c[i] > 0) === (c[j] > 0)) continue; const t = c[i] / (c[i] - c[j]); px += (i & 1) + (b === 1 ? t : 0); py += (i >> 1 & 1) + (b === 2 ? t : 0); pz += (i >> 2) + (b === 4 ? t : 0); k++; }
      px = x + px / k; py = y + py / k; pz = z + pz / k;
      const e = 1.1; let nx = density(w, px - e, py, pz) - density(w, px + e, py, pz), ny = density(w, px, py - e, pz) - density(w, px, py + e, pz), nz = density(w, px, py, pz - e) - density(w, px, py, pz + e); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let r = 0, g = 0, b = 0, glow = 0, bare = 0, grass = 0, s = 0; const steep = Math.min(1, Math.max(0, (.80 - ny) / .16));
      for (let i = 0; i < 8; i++) { if (c[i] <= 0) continue; const a = x + (i & 1), q = y + (i >> 1 & 1), d = z + (i >> 2), id = w.m[index(a, q, d)] || 1, L = LANDS[id], C = LC[id], t = L.steep ? steep : 0, S = L.steep === 4 ? ROCK : LC[5]; r += C.r * (1 - t) + S.r * t; g += C.g * (1 - t) + S.g * t; b += C.b * (1 - t) + S.b * t; glow += L.glow || 0; bare += id === 1; grass += id === 2 || id === 3 || id === 10; s++; }
      let occ = 0; for (const h of [.8, 1.8, 3.2]) occ += Math.min(1, Math.max(0, (density(w, px + nx * h, py + ny * h, pz + nz * h) + h * 780) / (h * 1300))); const ao = 1 - .26 * occ;
      ids[(x - x0) + n * ((z - z0) + n * (y + 1))] = pos.length / 3; pos.push(px, py, pz); nor.push(nx, ny, nz); color.push(r / s * ao, g / s * ao, b / s * ao); mask.push(ny > .7 ? bare / s : 0, glow / s, 0);
      if (grass / s > .6 && ny > .84 && x >= x0 + 1 && z >= z0 + 1) for (let i = 0; i < 2; i++) { const R = x * 71 + z * 1311 + i * 17 + y, u = rand(R) - .5, v = rand(R + .5) - .5; tufts.push(px + u, py - (u * nx + v * nz) / ny - .03, pz + v, rand(R + 1), r / s, g / s, b / s); }
    }
    const quad = (a, b, d, e, flip) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; if (flip) idx.push(a, e, d, a, d, b); else idx.push(a, b, d, a, d, e); };
    for (let y = -1; y < H; y++) for (let z = cz ? z0 + 1 : z0; z < z0 + n; z++) for (let x = cx ? x0 + 1 : x0; x < x0 + n; x++) {
      const a = at(w, x, y, z) > 0;
      if (y > -1 && z > z0 && a !== at(w, x + 1, y, z) > 0) quad(cell(x, y - 1, z - 1), cell(x, y, z - 1), cell(x, y, z), cell(x, y - 1, z), !a);
      if (x > x0 && z > z0 && a !== at(w, x, y + 1, z) > 0) quad(cell(x - 1, y, z - 1), cell(x - 1, y, z), cell(x, y, z), cell(x, y, z - 1), !a);
      if (y > -1 && x > x0 && a !== at(w, x, y, z + 1) > 0) quad(cell(x - 1, y - 1, z), cell(x, y - 1, z), cell(x, y, z), cell(x - 1, y, z), !a);
    }
    const g = new THREE.BufferGeometry(); for (const [k, v] of Object.entries({ position: pos, normal: nor, color, aMask: mask })) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); g.setIndex(idx);
    const land = new THREE.Mesh(g, this.landMat); land.castShadow = land.receiveShadow = true; this.scene.add(land); const out = [land];
    if (tufts.length) { const c = tufts.length / 7, t = new THREE.InstancedMesh(grassGeometry(), this.grassMat, c), o = new THREE.Object3D(); for (let i = 0; i < c; i++) { const [x, y, z, r, cr, cg, cb] = tufts.slice(i * 7, i * 7 + 7); o.position.set(x, y, z); o.rotation.y = r * 6.28; o.scale.setScalar(.6 + r * .75); o.updateMatrix(); t.setMatrixAt(i, o.matrix); t.setColorAt(i, col.setRGB(cr * (.95 + r * .25), cg * (.98 + r * .25), cb * .9)); } t.receiveShadow = true; t.userData.at = [cx * CHUNK + 8, cz * CHUNK + 8]; this.scene.add(t); out.push(t); }
    this.chunks.set(key, out);
    for (let z = z0 + 1; z < z0 + n; z++) for (let x = x0 + 1; x < x0 + n; x++) this.tops[x + W * z] = THREE.DataUtils.toHalfFloat(groundAt(w, x, z)); this.topMap.needsUpdate = true;
  }

  // ---------- Pieces ----------
  setModels(list) { this.models = list; for (const o of this.objs.values()) if (o.k[0] === 'g') { this.solids.add(o); this.showLoose(o); } }
  setObjects(list) { for (const id of [...this.objs.keys()]) this.del(id); for (const o of list) this.add(o); }
  bucket(o) { return `${o.k}|${finishOf(o.k, o.f)}`; }
  add(o) { const old = this.objs.get(o.id); if (old) this.stale.add(this.bucket(old)); this.objs.set(o.id, o); this.solids.add(o); if (PIECES[o.k]) this.stale.add(this.bucket(o)); else this.showLoose(o); }
  del(id) { const o = this.objs.get(id); if (!o) return; this.objs.delete(id); this.solids.remove(id); if (PIECES[o.k]) this.stale.add(this.bucket(o)); else { const m = this.loose.get(id); if (m) this.scene.remove(m); this.loose.delete(id); } }
  rebuild() {
    if (!this.stale.size) return; const lists = new Map([...this.stale].map(k => [k, []])); const f = this.culled, far = f?.r ** 2; for (const o of this.objs.values()) if (PIECES[o.k] && (!f || (o.p[0] - f.x) ** 2 + (o.p[2] - f.z) ** 2 < far * (o.k === 'flowers' || o.k === 'fern' || o.k === 'bush' ? .3 : 1))) lists.get(this.bucket(o))?.push(o);
    for (const [key, list] of lists) {
      let m = this.buckets.get(key); if (m && (list.length > m.userData.max || !list.length)) { this.scene.remove(m); m.dispose(); this.buckets.delete(key); m = null; } if (!list.length) continue;
      if (!m) { const [k, f] = key.split('|'), max = Math.ceil(list.length * 1.5) + 8; m = new THREE.InstancedMesh(pieceGeometry(k), this.mat(f), max); m.userData.max = max; m.castShadow = f !== 'glass'; m.receiveShadow = true; m.frustumCulled = false; this.scene.add(m); this.buckets.set(key, m); }
      list.forEach((o, i) => { m.setMatrixAt(i, poseOf(o)); m.setColorAt(i, col.set(o.c)); }); m.count = list.length; m.userData.ids = list.map(o => o.id); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; m.boundingSphere = null;
    }
    this.stale.clear(); this.lit = [...this.objs.values()].filter(o => PIECES[o.k]?.glow || o.f === 'glow');
  }
  file(id) {   // loads an uploaded model once, centred on its base
    if (!this.files.has(id)) { const m = this.models.find(x => x.id === id); if (!m) return Promise.resolve(null); this.files.set(id, new GLTFLoader().loadAsync(`/models/${m.file}`).then(g => fitModel(g.scene).group).catch(() => null)); }
    return this.files.get(id);
  }
  async showLoose(o) { const g = await this.file(o.k); if (!g || this.objs.get(o.id) !== o) return; const was = this.loose.get(o.id); if (was) this.scene.remove(was); const c = new THREE.Group(); c.add(g.clone()); c.userData.id = o.id; poseOf(o).decompose(c.position, c.quaternion, c.scale); this.scene.add(c); this.loose.set(o.id, c); }
  pick(ndc, range = 400, skipObjects = false) {   // what the pointer is on: land, water or a piece
    this.caster.setFromCamera(ndc, this.cam); this.caster.far = range; const o = this.caster.ray.origin, d = this.caster.ray.direction, w = this.w; let best = null;
    let last = 0; const inBox = t => { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; return density(w, x, y, z); };
    for (let t = .2; t < range; t += t < 30 ? .35 : .7) { if (inBox(t) > 0) { let a = last, b = t; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (inBox(m) > 0) b = m; else a = m; } const p = this.caster.ray.at(b, new THREE.Vector3()), e = .6, q = (x, y, z) => density(w, p.x + x, p.y + y, p.z + z); best = { point: p, distance: b, normal: new THREE.Vector3(q(-e, 0, 0) - q(e, 0, 0), q(0, -e, 0) - q(0, e, 0), q(0, 0, -e) - q(0, 0, e)).normalize() }; break; } last = t; if (d.y < 0 ? o.y + d.y * t < -2 : o.y + d.y * t > H + 2) break; }
    if (!skipObjects) { const hits = this.caster.intersectObjects([...this.buckets.values(), ...this.loose.values()], true), h = hits[0]; if (h && (!best || h.distance < best.distance)) { let id, n = h.normal || h.face?.normal; if (h.object.isInstancedMesh) { id = h.object.userData.ids[h.instanceId]; h.object.getMatrixAt(h.instanceId, m4); n = n.clone().transformDirection(m4); } else { let q = h.object; while (q && !q.userData.id) q = q.parent; id = q?.userData.id; n = n.clone().transformDirection(h.object.matrixWorld); } best = { point: h.point, distance: h.distance, normal: n, id }; } }
    return best;
  }
  mark(ids) {   // orange outline, as in Blender
    this.outline.clear(); for (const id of ids) { const o = this.objs.get(id); if (!o) continue; if (PIECES[o.k]) { const m = new THREE.Mesh(pieceGeometry(o.k), this.outMat); m.matrixAutoUpdate = false; m.matrix.copy(poseOf(o)); this.outline.add(m); } else { const l = this.loose.get(id); if (l) this.outline.add(new THREE.BoxHelper(l, 0xff9a2e)); } }
  }
  showRing(p, r) { this.ring.visible = Boolean(p); if (!p) return; const a = this.ring.geometry.attributes.position; for (let i = 0; i < 96; i++) { const x = p.x + Math.cos(i / 96 * 6.2832) * r, z = p.z + Math.sin(i / 96 * 6.2832) * r; a.setXYZ(i, x, groundAt(this.w, Math.min(W - 1, Math.max(0, x)), Math.min(D - 1, Math.max(0, z)), p.y + 2) + .08, z); } a.needsUpdate = true; }

  // ---------- Beings and people ----------
  setSpecies(list) {
    for (const k of this.kinds.values()) { this.scene.remove(k.mesh); k.mesh.dispose(); k.mesh.material.dispose(); } this.kinds.clear();
    for (const s of list) { const ghost = s.motion === 'phase' || s.shape === 'wisp', mesh = new THREE.InstancedMesh(bodyGeometry(s.shape), skin('skin', { transparent: ghost, opacity: ghost ? .62 : 1, emissive: new THREE.Color(s.color), emissiveIntensity: ghost ? .3 : 0, roughness: s.shape === 'machine' ? .35 : .6, metalness: s.shape === 'machine' ? .6 : 0 }), 64); for (let i = 0; i < 64; i++) mesh.setColorAt(i, col.set(s.color)); mesh.castShadow = !ghost; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; this.scene.add(mesh); this.kinds.set(s.id, { mesh, s, light: Math.max(.06, lightness(s.color)) }); }
  }
  live(rows) { const seen = new Set(); for (const [id, s, x, y, z, dir, e, st, big, tone] of rows) { seen.add(id); const b = this.beings.get(id); if (b) Object.assign(b, { tx: x, ty: y, tz: z, tdir: dir, e, st, big, tone }); else this.beings.set(id, { id, s, x, y, z, dir, tx: x, ty: y, tz: z, tdir: dir, e, st, big, tone }); } for (const id of this.beings.keys()) if (!seen.has(id)) this.beings.delete(id); }
  person(color) { const m = new THREE.InstancedMesh(bodyGeometry('humanoid'), this.mat('skin'), 1); m.setMatrixAt(0, m4.identity()); m.setColorAt(0, col.set(color)); m.castShadow = true; m.frustumCulled = false; return m; }
  setPeople(players, me) { for (const [id, g] of this.people) if (!players.some(p => p.id === id && p.online) || id === me) { this.scene.remove(g); this.people.delete(id); } for (const p of players) if (p.online && p.id !== me && !this.people.has(p.id)) { const g = new THREE.Group(); g.add(this.person(p.look), label(p.name)); g.visible = false; g.t = null; this.scene.add(g); this.people.set(p.id, g); } }
  movePeople(rows) { for (const [id, x, y, z, yaw] of rows) { const g = this.people.get(id); if (!g) continue; if (!g.t) g.position.set(x, y, z); g.t = [x, y, z, yaw]; } }

  setTime(t, starColor) {   // t: 0 sunrise, .25 noon, .5 sunset
    const a = t * Math.PI * 2, up = Math.sin(a), day = THREE.MathUtils.smoothstep(up, -.12, .28), dusk = Math.max(0, 1 - Math.abs(up) * 2.6), mix = (n, d, k) => new THREE.Color(n).lerp(new THREE.Color(d), day).lerp(new THREE.Color(k), dusk * .8), u = this.skyU;
    u.top.value.copy(mix('#0b0a26', '#2f74c4', '#46488f')); u.low.value.copy(mix('#1c1a44', '#b7d8ea', '#ff9c62')); u.under.value.copy(mix('#0d0c22', '#7f94a8', '#6a4a62')); u.disc.value.set(starColor); u.day.value = day;
    u.sun.value.set(Math.cos(a), up, .42).normalize(); this.sunDir.copy(u.sun.value); if (up < 0) this.sunDir.set(-.4, .8, .35).normalize(); else this.sunDir.y = Math.max(.14, this.sunDir.y);
    this.scene.fog.color.copy(u.low.value); this.stars.material.opacity = 1 - day; this.night = 1 - day;
    this.sun.color.set(up < 0 ? '#aebcff' : starColor).lerp(new THREE.Color('#ff9a5c'), up > 0 ? dusk * .7 : 0); this.sun.intensity = up < 0 ? 1.7 * (1 - day) : 4.2 * day + .1; this.hemi.intensity = 1.5 - 1.0 * day; this.hemi.color.copy(u.low.value).lerp(new THREE.Color('#8f9fe0'), (1 - day) * .6);
    if (Math.abs(t - this.envAt) > .012 && this.fine !== undefined) { this.envAt = t; u.show.value = 0; const e = this.pmrem.fromScene(this.envScene, .03); u.show.value = 1; this.env?.dispose(); this.env = e; this.scene.environment = e.texture; this.scene.environmentIntensity = .75; }
  }
  // Name signs float over places; far ones stay hidden so the view is not crowded.
  setPlaces(list) { for (const s of this.signs || []) { this.scene.remove(s); s.material.map.dispose(); s.material.dispose(); } this.signs = list.map(p => { const s = label(p.name); s.material.color.set(p.by === 'past' ? '#ffffff' : '#a8ffe0'); s.userData.p = p; s.visible = false; this.scene.add(s); return s; }); }
  showPlaces(f) { const c = this.cam.position; for (const s of this.signs || []) { const p = s.userData.p, d = Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z); s.visible = d < 58 && d > 5; if (s.visible) { const k = Math.max(.7, d * .045); s.scale.set(2.6 * k, .41 * k, 1); s.position.set(p.x, p.y + 4.2 + k, p.z); s.material.opacity = Math.min(1, (58 - d) / 14); } } void f; }
  setSea(v) { this.water.visible = v > 0; this.water.position.y = v; if (this.seaU) this.seaU.value = v; else this.seaWait = v; }

  frame(dt, sight, light, focus, span) {
    const c = this.cam.position; let budget = this.dirty.size > 20 ? 60 : 8; const t0 = performance.now(), until = t0 + Math.min(400, Math.max(14, (t0 - (this.seen || t0)) * .6)); this.seen = t0;
    // build land in slices, nearest first; a slow computer gets longer ones, so land keeps up with travel
    if (this.dirty.size > budget * 2) { const near = [...this.dirty].map(k => { const [a, b] = k.split(',').map(Number); return [k, (a * CHUNK + 8 - focus.x) ** 2 + (b * CHUNK + 8 - focus.z) ** 2]; }).sort((a, b) => a[1] - b[1]); for (const [k] of near.slice(0, budget)) { this.dirty.delete(k); this.mesh(k); if (performance.now() > until) break; } } else for (const k of this.dirty) { if (!budget-- || performance.now() > until) break; this.dirty.delete(k); this.mesh(k); }
    // Draw only what is near: pieces and land beyond the haze are skipped, and refreshed as the view moves.
    const reach = Math.max(this.fine ? 115 : 85, c.distanceTo(focus) * 1.7), q = this.culled; if (!q || Math.hypot(q.x - focus.x, q.z - focus.z) > 10 || Math.abs(reach / q.r - 1) > .2) { this.culled = { x: focus.x, z: focus.z, r: reach }; for (const o of this.objs.values()) if (PIECES[o.k]) this.stale.add(this.bucket(o)); }
    this.rebuild(); this.showPlaces(focus); TIME.value += dt; if (this.seaWait !== undefined && this.seaU) { this.seaU.value = this.seaWait; this.seaWait = undefined; } if (this.seaU) this.seaU.value = this.water.position.y;
    this.sky.position.copy(c); this.stars.position.copy(c); this.lamp.position.copy(c); this.lamp.intensity = light ? 70 : 0;
    const s = this.sun.shadow; if (this.span !== span) { this.span = span; const q = s.camera; q.left = q.bottom = -span; q.right = q.top = span; q.near = 1; q.far = 260; q.updateProjectionMatrix(); s.mapSize.set(2048, 2048); }
    const px = span * 2 / 2048, f = focus.clone(); f.set(Math.round(f.x / px / 8) * px * 8, Math.round(f.y), Math.round(f.z / px / 8) * px * 8); this.sun.target.position.copy(f); this.sun.position.copy(f).addScaledVector(this.sunDir, 130);
    const near = (this.lit || []).map(o => [o, (o.p[0] - c.x) ** 2 + (o.p[2] - c.z) ** 2]).sort((a, b) => a[1] - b[1]); this.glowLights.forEach((l, i) => { const o = near[i]?.[0]; l.intensity = o ? 9 + this.night * 26 : 0; if (o) { l.position.set(o.p[0], o.p[1] + (o.k === 'fire' ? .9 : 2.2) * o.s[1], o.p[2]); l.color.set(o.c); } });
    const haze = (this.scene.fog.far + 24) ** 2; for (const [key, list] of this.chunks) { const [a, b] = key.split(',').map(Number); list[0].visible = (a * CHUNK + 8 - c.x) ** 2 + (b * CHUNK + 8 - c.z) ** 2 < haze; }
    for (const list of this.chunks.values()) if (list[1]) list[1].visible = this.fine && (list[1].userData.at[0] - c.x) ** 2 + (list[1].userData.at[1] - c.z) ** 2 < 3000;
    const k = Math.min(1, dt * 7), o = this._o ||= new THREE.Object3D(), now = TIME.value; for (const v of this.kinds.values()) v.mesh.count = 0;
    for (const b of this.beings.values()) { const v = this.kinds.get(b.s); if (!v || v.mesh.count >= 64) continue; if ((b.tx - focus.x) ** 2 + (b.tz - focus.z) ** 2 > this.culled.r ** 2) { b.x = b.tx; b.y = b.ty; b.z = b.tz; continue; } b.x += (b.tx - b.x) * k; b.y += (b.ty - b.y) * k; b.z += (b.tz - b.z) * k; b.dir += Math.atan2(Math.sin(b.tdir - b.dir), Math.cos(b.tdir - b.dir)) * k; const walk = v.s.motion === 'walk', swim = v.s.motion === 'swim'; o.position.set(b.x, b.y + (walk ? Math.abs(Math.sin(now * 7 + b.id)) * .05 : swim ? Math.sin(now * 1.3 + b.id) * .3 : Math.sin(now * 2 + b.id) * .16 + .1), b.z); o.rotation.set(0, -b.dir, walk ? Math.sin(now * 7 + b.id) * .03 : swim ? Math.cos(now * 1.3 + b.id) * .18 : 0); o.scale.setScalar((.85 + b.e / 330) * (v.s.size || 1) * (b.big || 1)); o.updateMatrix(); if (b.tone >= 0) { const k = Math.min(1.9, Math.max(.35, b.tone / v.light)); v.mesh.setColorAt(v.mesh.count, col.set(v.s.color).multiplyScalar(k)); v.mesh.instanceColor.needsUpdate = true; } v.mesh.setMatrixAt(v.mesh.count++, o.matrix); }
    for (const v of this.kinds.values()) { v.mesh.instanceMatrix.needsUpdate = true; if (v.mesh.material.depthTest === sight) { v.mesh.material.depthTest = !sight; v.mesh.renderOrder = sight ? 9 : 0; } }
    for (const g of this.people.values()) if (g.t) { g.position.lerp(new THREE.Vector3(...g.t), k); g.rotation.y = g.t[3] + Math.PI / 2; g.visible = Math.hypot(g.position.x - c.x, g.position.y + 1.6 - c.y, g.position.z - c.z) > .9; }
    this.r.render(this.scene, this.cam);
  }
  aim(range = 9) { const d = this.cam.getWorldDirection(new THREE.Vector3()), t = new THREE.Vector3(); let best = null, bc = .94; for (const b of this.beings.values()) { t.set(b.x, b.y + .8, b.z).sub(this.cam.position); const l = t.length(); if (l > range) continue; const c = t.dot(d) / l; if (c > bc) { bc = c; best = b; } } return best; }

  // The whole world as one .glb that opens in Blender: land, water and every piece as its own named object.
  async exportWorld(name) {
    const root = new THREE.Group(), plain = new Map(), M = { matte: [.86, 0], natural: [.92, 0], stone: [.9, 0], brick: [.92, 0], wood: [.72, 0], tile: [.62, 0], metal: [.26, 1], glass: [.05, .1], glow: [.5, 0] }; root.name = name;
    const mat = f => { if (!plain.has(f)) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: M[f][0], metalness: M[f][1], ...(f === 'glass' ? { transparent: true, opacity: .34 } : {}) }); m.name = f; plain.set(f, m); } return plain.get(f); };
    for (const k of [...this.dirty]) { this.dirty.delete(k); this.mesh(k); }
    const land = mergeGeometries([...this.chunks.values()].map(l => l[0].geometry).filter(g => g.index?.count)); land.deleteAttribute('aMask'); const lm = new THREE.Mesh(land, mat('natural')); lm.name = 'Land'; root.add(lm);
    if (this.water.visible) { const w = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#1d6f8f', roughness: .08, transparent: true, opacity: .7 })); w.name = 'Water'; w.position.copy(this.water.position); root.add(w); }
    const baked = new Map();
    for (const o of this.objs.values()) {
      if (PIECES[o.k]) { const key = o.k + o.c; if (!baked.has(key)) { const g = pieceGeometry(o.k).clone(), c = g.attributes.color, a = g.attributes.aMask; col.set(o.c); for (let i = 0; i < c.count; i++) if (a.getX(i)) c.setXYZ(i, c.getX(i) * col.r, c.getY(i) * col.g, c.getZ(i) * col.b); g.deleteAttribute('aMask'); baked.set(key, g); } const m = new THREE.Mesh(baked.get(key), mat(finishOf(o.k, o.f))); m.name = PIECES[o.k].name; poseOf(o).decompose(m.position, m.quaternion, m.scale); root.add(m); }
      else { const g = await this.file(o.k); if (g) { const c = new THREE.Group(); c.add(g.clone()); c.name = this.models.find(m => m.id === o.k)?.name || 'Model'; poseOf(o).decompose(c.position, c.quaternion, c.scale); root.add(c); } }
    }
    return new GLTFExporter().parseAsync(root, { binary: true });
  }
}
export function fitModel(scene) {   // stands a loaded model on its base and brings extreme sizes into range
  scene.updateMatrixWorld(true); scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } if (o.isLight || o.isCamera) o.visible = false; });
  const b = new THREE.Box3().setFromObject(scene), size = b.getSize(new THREE.Vector3()), mid = b.getCenter(new THREE.Vector3()), big = Math.max(size.x, size.y, size.z) || 1, k = big > 12 ? 12 / big : big < .3 ? 1 / big : 1, group = new THREE.Group(), inner = new THREE.Group();
  inner.add(scene); inner.position.set(-mid.x * k, -b.min.y * k, -mid.z * k); inner.scale.setScalar(k); group.add(inner); return { group, box: size.multiplyScalar(k).toArray() };
}
// Small pictures of each piece for the tray.
export function thumbnails() {
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 100), mats = {}, done = {}; r.setSize(112, 112); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
  const l = new THREE.DirectionalLight(0xfff1d8, 4); l.position.set(3, 5, 4); s.add(l, new THREE.HemisphereLight(0xcfe0ff, 0x6b5a55, 2.2));
  return (k, parts) => { const key = parts ? k : 'p' + k; if (done[key]) return done[key]; const g = new THREE.Group(); for (const o of parts || [{ k, p: [0, 0, 0], q: [0, 0, 0, 1], s: [1, 1, 1], c: PIECES[k].color || '#d9c7a8', f: PIECES[k].finish || 'matte' }]) { if (!PIECES[o.k]) continue; const f = finishOf(o.k, o.f), m = new THREE.InstancedMesh(pieceGeometry(o.k), mats[f] ||= skin(f), 1); m.setMatrixAt(0, poseOf(o)); m.setColorAt(0, col.set(o.c)); m.computeBoundingSphere(); g.add(m); }
    const ball = new THREE.Sphere(); g.children.forEach((m, i) => (i ? ball.union(m.boundingSphere) : ball.copy(m.boundingSphere))); s.add(g); const d = ball.radius / Math.sin(14 * Math.PI / 180) * .92; cam.position.copy(ball.center).add(new THREE.Vector3(.75, .5, 1).normalize().multiplyScalar(d)); cam.lookAt(ball.center); r.render(s, cam); s.remove(g); return (done[key] = r.domElement.toDataURL()); };
}
