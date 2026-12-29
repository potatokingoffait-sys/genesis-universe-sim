// Checks a .glb before it is stored: real glTF 2, self-contained, and light enough to draw.
const LIMIT = 80000, OK = /^(KHR_materials_|KHR_texture_transform$|KHR_mesh_quantization$|EXT_texture_webp$|KHR_lights_punctual$)/;
export function inspectModel(b) {
  const no = m => { throw new Error(m); };
  if (b.length < 20 || b.readUInt32LE(0) !== 0x46546c67 || b.readUInt32LE(4) !== 2 || b.readUInt32LE(16) !== 0x4e4f534a) no('That is not a .glb file. In Blender, use File, Export, glTF 2.0 and choose glTF Binary.');
  const n = b.readUInt32LE(12); if (20 + n > b.length) no('That file is cut short.');
  let j; try { j = JSON.parse(b.toString('utf8', 20, 20 + n)); } catch { no('That file is damaged.'); }
  for (const x of [...(j.buffers || []), ...(j.images || [])]) if (x.uri && !String(x.uri).startsWith('data:')) no('The model points at outside files. Export it as glTF Binary so everything is inside.');
  const bad = (j.extensionsRequired || []).find(e => !OK.test(e)); if (bad) no(`The model uses ${bad}, which is not supported. Export again without compression.`);
  let tris = 0; const uses = {}; for (const o of j.nodes || []) if (o.mesh !== undefined) uses[o.mesh] = (uses[o.mesh] || 0) + 1;
  (j.meshes || []).forEach((m, i) => { for (const p of m.primitives || []) { const a = j.accessors?.[p.indices ?? p.attributes?.POSITION]; tris += (a?.count || 0) / 3 * (uses[i] || 1); } });
  tris = Math.round(tris); if (!tris) no('There is nothing to draw in that file.'); if (tris > LIMIT) no(`That model has ${tris.toLocaleString('en')} triangles. The limit is ${LIMIT.toLocaleString('en')}; try the Decimate modifier.`);
  return tris;
}
