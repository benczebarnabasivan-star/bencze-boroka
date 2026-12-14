import { T, S, cfg, tex, ar, mat, mesh, shadow, cam, fit, lerp, ss, tall, cap } from './core.js';
// The portrait. Scrolling flies through the little camera screen into her eye.
const EYE = [196 / 576, 1 - 393 / 858];
const FR = `uniform sampler2D map;uniform float grid,con;
void main(){vec3 c=texture2D(map,vUv).rgb;vec4 r=vec4(.208,.464,.275,.148);vec2 q=(vUv-r.xy)/r.zw;
if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec2 N=vec2(230.,186.),g=q*N,f=fract(g);vec3 k=texture2D(map,r.xy+(floor(g)+.5)/N*r.zw).rgb;
vec2 e=smoothstep(vec2(0.),vec2(.22),f)*smoothstep(vec2(1.),vec2(.78),f);float m=e.x*e.y;
vec3 s=vec3(smoothstep(.5,.0,abs(f.x-.2)),smoothstep(.5,.0,abs(f.x-.5)),smoothstep(.5,.0,abs(f.x-.8)));
c=mix(c,k*(.5+.62*m)*mix(vec3(1.),.78+.4*s,.55),grid);}
c=(c-.5)*con+.5;gl_FragColor=vec4(c,1.);}`;
let sc, c, g, print, sh, n1, n2, d0, V0, ph = 2;
function word(str) {
  const k = document.createElement('canvas'), x = k.getContext('2d'), f = 400, set = () => { x.font = `700 ${f}px FG`; if ('letterSpacing' in x) x.letterSpacing = -.045 * f + 'px'; };
  set(); k.width = Math.ceil(x.measureText(str).width + f * .12); k.height = f * 1.3; set();
  x.fillStyle = '#111'; x.textBaseline = 'alphabetic'; x.fillText(str, f * .02, f * 1.02);
  const t = new T.CanvasTexture(k); t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4;
  const m = mesh(mat('uniform sampler2D map;uniform float op;void main(){gl_FragColor=vec4(.067,.067,.067,texture2D(map,vUv).a*op);}', { map: t, op: 1 }));
  m.r = k.width / f; m.u = m.material.uniforms; return m;
}
export default {
  tex: ['p58_1'],
  init() {
    sc = new T.Scene(); sc.background = new T.Color('#efefed'); c = cam(30); g = new T.Group();
    print = mesh(mat(FR, { map: tex('p58_1'), grid: 0, con: 1.12 }), ph * ar('p58_1'), ph); sh = shadow(ph * ar('p58_1'), ph, .5); sh.position.set(.02, -.12, -.16);
    n1 = word('Bencze'); n2 = word('Boróka'); n1.renderOrder = 1; sh.renderOrder = 2; print.renderOrder = 3; n2.renderOrder = 4;
    g.add(sh, print); sc.add(n1, g, n2);
  },
  size() {
    V0 = Math.max(tall() ? 4 : 2.68, ph * ar('p58_1') / (tall() ? .68 : .5) / S.a); d0 = fit(c, V0);
    const pad = Math.min(48, Math.max(18, S.w * .028)), fs = tall() ? Math.min(S.w * .21, S.h * .15) : Math.min(S.w * .118, S.h * .235);
    const put = (m, z, x0, cy) => { const k = V0 / S.h * (d0 - z) / d0; m.scale.set(fs * m.r * k, fs * 1.3 * k, 1); const w = fs * m.r; m.position.set((x0(w) + w / 2 - S.w / 2) * k, (S.h / 2 - cy) * k, z); };
    put(n1, -.4, w => tall() ? pad : Math.max(pad, S.w / 2 - S.h / V0 * .55 - w), S.h * (tall() ? .16 : .3));
    put(n2, .42, w => tall() ? S.w - pad - w : Math.min(S.w - pad - w, S.w / 2 + S.h / V0 * .5), S.h * (tall() ? .8 : .68));
  },
  scene: () => [sc, c],
  update(p) {
    const e = ss(.05, .74, p), f = ss(.74, 1, p), V = V0 * Math.pow(.2 / V0, e) * Math.pow(.18, f), q = 1 - e;
    g.rotation.set((.07 + S.my * -.07) * q, (-.27 + S.mx * .2) * q, 0); g.updateMatrixWorld();
    const w = print.localToWorld(new T.Vector3(EYE[0] - .5, EYE[1] - .5, 0)), k = 1 - Math.max(0, V - .2) / (V0 - .2);
    c.position.set(w.x * k, w.y * k - .03 * q, w.z * k + V / V0 * d0); c.lookAt(w.x * k, w.y * k - .03 * q, 0);
    print.material.uniforms.grid.value = ss(1.1, .3, V) ; print.material.uniforms.con.value = lerp(1.12, 1.3, e);
    const o = 1 - ss(.1, .42, p); n1.u.op.value = o; n2.u.op.value = o;
    cap('.intro', 1 - ss(.03, .16, p));
  },
  // aperture radius, in half screen heights: waits around the eye, then closes into the pupil
  iris: p => p < .5 ? 9 : p < .8 ? lerp(S.a + 1.3, .82, ss(.5, .72, p)) : lerp(.82, 0, ss(.82, 1, p)),
  dark: p => p > .42,
};
