// One lit material with procedural surfaces: brick, planks, stone, tiles and land are drawn by the shader, so there are no image files.
import * as THREE from 'three';
export const TIME = { value: 0 }, GRID = { value: 1 };
const NOISE = `
float h3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return n3(p)*.5 + n3(p*2.1+7.)*.28 + n3(p*4.3+3.)*.15 + n3(p*8.7)*.07; }
vec2 face(vec3 p, vec3 n){ n = abs(n); return n.y > .6 ? p.xz : n.x > n.z ? p.zy : p.xy; }`;
// Each returns height for the bump in `hh` and a brightness in `shade`.
const PATTERN = {
  matte: 'hh = fbm(p*5.)*.03; shade = .94 + .12*fbm(p*2.);',
  natural: 'hh = fbm(p*4.)*.10; shade = .74 + .5*fbm(p*2.3);',
  stone: 'vec2 u = face(p,vNl); float row = floor(u.y/.6); vec2 c = vec2(fract(u.x/1.1 + .5*mod(row,2.)), fract(u.y/.6)); float e = min(min(c.x,1.-c.x)*1.1, min(c.y,1.-c.y)*.6); float j = smoothstep(.0,.05,e); hh = j*.05 + fbm(p*6.)*.05; shade = mix(.55, .82 + .22*h3(vec3(row, floor(u.x/1.1 + .5*mod(row,2.)), 1.)) + .16*fbm(p*4.), j);',
  brick: 'vec2 u = face(p,vNl); float row = floor(u.y/.2); vec2 c = vec2(fract(u.x/.5 + .5*mod(row,2.)), fract(u.y/.2)); float e = min(min(c.x,1.-c.x)*.5, min(c.y,1.-c.y)*.2); float j = smoothstep(.006,.024,e); hh = j*.03 + fbm(p*14.)*.012; shade = mix(1.25, .76 + .34*h3(vec3(row, floor(u.x/.5 + .5*mod(row,2.)), 2.)), j);',
  wood: 'vec2 u = face(p,vNl); float b = floor(u.x/.32); float e = abs(fract(u.x/.32)-.5)*.32; float g = fbm(vec3(u.x*22., u.y*1.3 + b*7., b)); hh = smoothstep(.16,.145,e)*.02 + g*.012; shade = (.72 + .22*h3(vec3(b,3.,1.)) + .3*g) * mix(.55, 1., smoothstep(.16,.148,e));',
  tile: 'vec2 u = vec2(abs(vNl.x) > abs(vNl.z) ? p.z : p.x, p.y); float row = floor(u.y/.2); vec2 c = vec2(fract(u.x/.32 + .5*mod(row,2.))-.5, fract(u.y/.2)); float r = c.y - .28 + c.x*c.x*1.3; float k = smoothstep(.0,.1,r); hh = (1.-c.y)*.05*k; shade = mix(.62, .84 + .3*h3(vec3(row, floor(u.x/.32 + .5*mod(row,2.)), 5.)), k);',
  metal: 'float s = n3(vec3(p.x*3., p.y*60., p.z*3.)); hh = s*.0015; shade = .92 + .1*s; rough = .12*fbm(p*3.);',
  glass: 'hh = 0.; shade = 1.;', glow: 'hh = 0.; shade = 1.;', skin: 'hh = 0.; shade = .95 + .1*fbm(p*4.);',
  land: 'float f = fbm(p*.9), g = mix(fbm(p*5.), .5, smoothstep(.05,.3,length(fwidth(p)))); f = mix(f, .5, smoothstep(.4,1.6,length(fwidth(p)))); hh = f*.10 + g*.07; shade = .70 + .40*f + .22*g; float bare = vMask.x * uGrid; vec2 q = abs(fract(p.xz) - .5), w = fwidth(p.xz)*1.2; float ln = max(smoothstep(.5-w.x,.5,q.x), smoothstep(.5-w.y,.5,q.y)); vec2 q4 = abs(fract(p.xz/8.) - .5), w4 = w/8.*1.5; ln = max(ln*.35, max(smoothstep(.5-w4.x,.5,q4.x), smoothstep(.5-w4.y,.5,q4.y))); shade = mix(shade, .92 - .28*ln, bare); hh *= 1. - bare;',
};
const LOOK = { matte: [.86, 0], natural: [.92, 0], stone: [.9, 0], brick: [.92, 0], wood: [.72, 0], tile: [.62, 0], metal: [.26, .95], glass: [.05, .1], glow: [.5, 0], skin: [.6, 0], land: [.95, 0] };
export function skin(kind, o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: LOOK[kind][0], metalness: LOOK[kind][1], ...(kind === 'glass' ? { transparent: true, opacity: .34, depthWrite: false } : {}), ...o });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = TIME; s.uniforms.uGrid = GRID;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aMask; varying vec3 vMask, vLoc, vNl; uniform float uTime;')
      .replace('#include <color_vertex>', 'vColor = color;\n#ifdef USE_INSTANCING_COLOR\nvColor = mix(color, color * instanceColor, aMask.x);\n#endif')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vMask = aMask; vNl = normal; vLoc = position;
        #ifdef USE_INSTANCING
        vLoc *= vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        float ph = instanceMatrix[3].x * .4 + instanceMatrix[3].z * .3 + position.y * .5;
        transformed.xz += vec2(sin(uTime * 1.4 + ph), cos(uTime * 1.1 + ph)) * aMask.z;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMask, vLoc, vNl; uniform float uTime, uGrid; ${NOISE}`)
      .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor; float hh = 0., shade = 1., rough = 0.; { vec3 p = vLoc; ${PATTERN[kind]} } ${kind === 'land' || kind === 'natural' || kind === 'skin' ? '' : 'shade = mix(1., shade, vMask.x); hh *= vMask.x;'} diffuseColor.rgb *= shade;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + rough, .03, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1) * faceDirection;
        vec3 gr = sign(det) * (dFdx(hh) * r1 + dFdy(hh) * r2); normal = normalize(abs(det) * normal - gr * smoothstep(70., 12., vViewPosition.z)); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor * ${kind === 'glow' ? 'max(1.3 * vMask.x, vMask.y)' : 'vMask.y'};`);
  };
  m.customProgramCacheKey = () => 'gu-' + kind; return m;
}
