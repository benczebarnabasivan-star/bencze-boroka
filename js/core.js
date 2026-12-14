import * as T from '../vendor/three.module.js';
export { T };
T.ColorManagement.enabled = false; // her photos go to the screen untouched
import { cfg, clamp, lerp } from './bus.js';
export { cfg, clamp, lerp };
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
// shared state: size, scroll speed (v, screens/s), shut 0..1 = how long the shutter stays open, pointer -1..1
export const S = { w: 1, h: 1, a: 1, v: 0, shut: 0, t: 0, dt: .016, mx: 0, my: 0, rx: 0, ry: 0, idle: 99, touch: matchMedia('(hover:none)').matches };
export const tall = () => S.a < 1;

const cache = {};
export function tex(id) {
  if (cache[id]) return cache[id];
  const t = cache[id] = new T.Texture();
  t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4;
  const im = new Image(); im.src = `${cfg.b}img/${id}.webp`;
  t.ready = im.decode().then(() => { t.image = im; t.needsUpdate = true; S.upload?.(t); }, () => {});
  return t;
}
// phones: photos of far-away chapters leave the graphics memory, the files stay loaded and go back up when they get near
export const free = keep => Object.keys(cache).forEach(id => { const t = cache[id]; if (t.image && !t.out && !keep.has(id)) { t.dispose(); t.out = 1; } });
export const back = keep => { const t = [...keep].map(id => cache[id]).find(t => t?.out); if (t) { t.out = 0; S.upload(t); } return !!t; };
export const ar = id => cfg.P[id].w / cfg.P[id].h;

const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
export const FULL = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy*2.,0.,1.);}'; // unit plane -> whole screen
const plane = new T.PlaneGeometry(1, 1);
export function mat(frag, uniforms, o = {}) {
  const u = {}; for (const k in uniforms) u[k] = { value: uniforms[k] };
  return new T.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;' + frag, uniforms: u, transparent: true, depthWrite: false, ...o });
}
export const mesh = (m, w = 1, h = 1, g = plane) => { const x = new T.Mesh(g, m); x.scale.set(w, h, 1); x.frustumCulled = false; return x; };

const PHOTO = `uniform sampler2D map;uniform vec2 cov,off,blur;uniform float op,bri,bias;
float rnd(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
void main(){vec2 u=(vUv-.5)*cov+.5+off;vec3 c=vec3(0.);
if(dot(blur,blur)<1e-7)c=texture2D(map,u,bias).rgb;else{float j=rnd(gl_FragCoord.xy);for(int i=0;i<16;i++)c+=texture2D(map,u+blur*((float(i)+j)/16.-.5)).rgb;c/=16.;}
gl_FragColor=vec4(c*bri,op);}`;
// a print: h = height in world units, w optional (then the photo is cropped to fit, never stretched)
export function photo(id, h, w) {
  const m = mesh(mat(PHOTO, { map: tex(id), cov: new T.Vector2(1, 1), off: new T.Vector2(), blur: new T.Vector2(), op: 1, bri: 1, bias: 0 }));
  m.id_ = id; m.u = m.material.uniforms;
  m.size = (h, w = h * ar(m.id_)) => { m.scale.set(w, h, 1); cover(m.u.cov.value, ar(m.id_), w / h); return m; };
  return m.size(h, w);
}
export const cover = (v, img, box) => v.set(Math.min(1, box / img), Math.min(1, img / box));
export function shadow(w, h, op = .45) {
  return mesh(mat('uniform float op;void main(){vec2 d=max(abs(vUv-.5)-.31,0.)/.19;float s=1.-clamp(length(d),0.,1.);gl_FragColor=vec4(0.,0.,0.,op*s*s);}', { op }), w * 1.42, h * 1.36);
}
// full-screen gradient: centre c, inner colour a, outer colour b
export function backdrop(a, b, c = [.5, .58], r = .85) {
  const m = mesh(mat('uniform vec3 a,b;uniform vec2 c;uniform float r,asp;void main(){vec2 d=(vUv-c)*vec2(asp,1.);gl_FragColor=vec4(mix(a,b,smoothstep(0.,1.,length(d)/(r*max(1.,asp*.7)))),1.);}',
    { a: new T.Color(a), b: new T.Color(b), c: new T.Vector2(...c), r, asp: 1 }, { vertexShader: FULL, depthTest: false }));
  m.renderOrder = -10; m.u = m.material.uniforms; return m;
}
export const cam = (fov = 32) => new T.PerspectiveCamera(fov, 1, .01, 400);
// put the camera so that V world units fit the screen height at z = 0
export function fit(c, V) { c.aspect = S.a; c.updateProjectionMatrix(); return V / 2 / Math.tan(c.fov * Math.PI / 360); }
const ray = new T.Raycaster(), v2 = new T.Vector2();
export function hit(c, objs, e) { v2.set(e.clientX / S.w * 2 - 1, 1 - e.clientY / S.h * 2); ray.setFromCamera(v2, c); return ray.intersectObjects(objs, false)[0]; }

// captions: cap('.slow', opacity 0..1, optional y shift in px)
const els = {};
export function cap(sel, o, y = (1 - o) * 26, extra = '') {
  const e = els[sel] ??= document.querySelector(sel);
  o = Math.round(o * 100) / 100;
  if (e.o_ === o && !extra) return; e.o_ = o;
  e.style.opacity = o; e.style.visibility = o ? 'visible' : 'hidden'; e.style.transform = `translateY(${y.toFixed(1)}px)${extra}`;
}
export const win = (p, a, b, c, d) => ss(a, b, p) * (1 - ss(c, d, p));
