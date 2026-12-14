import { T, S, cfg, tex, ar, mat, mesh, cam, fit, lerp, clamp, ss, damp, tall, cap, win } from './core.js';
// Cyanotype: brush the paper and the same portrait appears in blue. Scrolling paints too, so nobody misses it.
let sc, c, wall, br, cv, g, mt, d, V, W, q = 0, lx = null, ly, bx = 0, by = 0, hold = -9, path = [];
const bristles = [...Array(34)].map((_, i) => ({ o: i / 33 - .5, a: .55 + Math.random() * .45, w: .035 + Math.random() * .05, j: Math.random() }));
const at = t => { const n = path.length - 1, f = clamp(t) * n, i = Math.min(n - 1, f | 0); return [lerp(path[i][0], path[i + 1][0], f - i), lerp(path[i][1], path[i + 1][1], f - i)]; };
function stroke(x0, y0, x1, y1) { // 0..1 across the screen
  const w = cv.width, h = cv.height, B = h * (tall() ? .115 : .16), dx = (x1 - x0) * w, dy = (y1 - y0) * h, L = Math.hypot(dx, dy); if (L < .5) return;
  const nx = -dy / L, ny = dx / L;
  for (const b of bristles) { const o = b.o * B, j = b.j * B * .3; g.globalAlpha = b.a; g.lineWidth = b.w * B; g.beginPath(); g.moveTo(x0 * w + nx * o - dx / L * j, y0 * h + ny * o - dy / L * j); g.lineTo(x1 * w + nx * o + dx / L * j, y1 * h + ny * o + dy / L * j); g.stroke(); }
  mt.needsUpdate = true;
}
const FR = `uniform sampler2D m,map;uniform vec4 r;uniform float asp;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec2 p=vUv*vec2(asp,1.);float f=n(p*vec2(22.,60.))*.6+n(p*vec2(60.,160.))*.4;vec2 w=vUv+(vec2(n(p*26.),n(p*26.+7.))-.5)*.012;
float a=smoothstep(.34,.62,texture2D(m,w).a+(f-.5)*.34);vec3 pa=vec3(.937,.937,.929)-.018*f,b=mix(vec3(.05,.19,.47),vec3(.09,.28,.60),f*.6);
vec2 u=(vUv-r.xy)/r.zw;if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.)b=texture2D(map,u).rgb;gl_FragColor=vec4(mix(pa,b,a),1.);}`;
export default {
  tex: ['p46_2in'],
  init() {
    sc = new T.Scene(); sc.background = new T.Color('#efefed'); c = cam(32); cv = document.createElement('canvas'); cv.width = cv.height = 8; g = cv.getContext('2d');
    mt = new T.CanvasTexture(cv); mt.generateMipmaps = false; mt.minFilter = T.LinearFilter;
    wall = mesh(mat(FR, { m: mt, map: tex('p46_2in'), r: new T.Vector4(), asp: 1 })); sc.add(wall);
    br = new T.Group(); const add = (geo, k, x) => { const m = new T.Mesh(geo, new T.MeshLambertMaterial({ color: k })); m.position.x = x; m.renderOrder = 5; br.add(m); };
    add(new T.BoxGeometry(.13, .34, .05), '#123a86', 0); add(new T.BoxGeometry(.1, .355, .065), '#c3c6ca', .115);
    const s = new T.Shape(); s.moveTo(0, -.13); s.bezierCurveTo(.1, -.12, .1, -.045, .2, -.045); s.lineTo(.78, -.055); s.absarc(.78, 0, .055, -Math.PI / 2, Math.PI / 2, false); s.lineTo(.2, .045); s.bezierCurveTo(.1, .045, .1, .12, 0, .13);
    add(new T.ExtrudeGeometry(s, { depth: .03, bevelSize: .012, bevelThickness: .012, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -.015), '#c99a5f', .165);
    sc.add(br, new T.AmbientLight('#fff', 1.5)); const l = new T.DirectionalLight('#fff', 1.7); l.position.set(-1, 2, 3); sc.add(l);
  },
  size() {
    V = 2.6; d = fit(c, V); W = V * S.a; wall.scale.set(W, V, 1); wall.material.uniforms.asp.value = S.a;
    cv.height = 620; cv.width = Math.round(620 * S.a); g.strokeStyle = '#000'; q = 0; lx = null; mt.dispose(); mt.needsUpdate = true;
    const A = ar('p46_2in'), h = tall() ? Math.min(.6, .78 / A * S.a) : .76, w = h * A / S.a, cx = tall() ? .5 : .47, cy = tall() ? .58 : .56; wall.material.uniforms.r.value.set(cx - w / 2, cy - h / 2, w, h);
    const ex = tall() ? .04 : w * .42, x0 = cx - w / 2 - ex, x1 = cx + w / 2 + ex, rows = tall() ? 7 : 6, t = 1 - cy - h / 2 + .06, b = 1 - cy + h / 2 - .05; path = [];
    for (let i = 0; i < rows; i++) { const y = lerp(t, b, i / (rows - 1)), k = (i * .37 % 1 - .5) * .05; path.push([i % 2 ? x1 + k : x0 + k, y], [i % 2 ? x0 - k : x1 - k, y + .006]); }
  },
  scene: () => [sc, c],
  update(p) {
    const to = ss(.1, .72, p) * .55 + clamp((p - .1) / .62) * .45;
    while (q < to - 1e-4) { const a = at(q), n = Math.min(to, q + .006), b = at(n); stroke(...a, ...b); q = n; }
    const free = S.t - hold < 1.6 && !S.fix, a = free ? [S.rx, S.ry] : at(to), K = S.fix ? 1e3 : 16; bx = damp(bx, (a[0] - .5) * W, K, S.dt); by = damp(by, (.5 - a[1]) * V, K, S.dt);
    const out = free ? 0 : ss(.74, .86, p); br.position.set(bx + out * W * .5, by - out * V * .35, .16); br.rotation.set(-.25, .3, -.42); br.scale.setScalar(tall() ? .72 : 1.05);
    c.position.set(0, 0, d); c.lookAt(0, 0, 0); cap('.paint', win(p, .05, .12, .52, .62));
  },
  move(e) { const x = e.clientX / S.w, y = e.clientY / S.h; if (lx !== null && S.t - hold < .25) stroke(lx, ly, x, y); lx = x; ly = y; hold = S.t; },
  down(e) { lx = null; this.move(e); return false; },
  dark: () => false, read: () => [cfg.read.cyan, cfg.read.cyanSub],
};
