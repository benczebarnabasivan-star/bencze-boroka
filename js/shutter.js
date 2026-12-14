import { T, S, cfg, mat, mesh, photo, ar, cam, fit, lerp, clamp, ss, damp, tall, cap, win, FULL } from './core.js';
// Scroll speed = shutter time. Frames are added up like on film, so the lights in her own photos draw the trails.
const IDS = ['p13_1', 'p73_2', 'p14_2', 'p73_1', 'p13_2'], BACK = ['p73_3', 'p04_2', 'p14_1', 'p09_1', 'p04_1', 'p09_2'];
let sc, c, d, V, gap, pr, bk, tr, rt, acc = [], add, show, qs, qc, x = 0, px = 0, mag = 1, rushed = false;
function trails(n = 120, seg = 44) {
  const R = () => Math.random(), pos = [], A = [], B = [], C = [], col = [], idx = [], cols = [[1, .66, .27], [1, .84, .59], [1, .35, .2], [.94, .94, 1], [1, .5, .16]];
  for (let i = 0; i < n; i++) {
    const s = R() < .5 ? -1 : 1, y0 = (R() - .5) * .12, y1 = (R() - .5) * 2.7, x1 = .25 + R() * .36, k = cols[R() * 5 | 0], o = pos.length / 3, a0 = [(R() - .5) * .05, y0, s * x1, y0 + (R() - .5) * .02];
    for (let j = 0; j <= seg; j++) for (const e of [-1, 1]) {
      pos.push(j / seg, e, i); A.push(...a0); B.push(s * (x1 + .25), y1 * .6 + y0 * .4, s * 1.1, y1); C.push(.5 + (i % 7) / 7, i * .618 % 1); col.push(...k);
    }
    for (let j = 0; j < seg; j++) { const q = o + j * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  }
  const g = new T.BufferGeometry(), at = (k, a, s) => g.setAttribute(k, new T.Float32BufferAttribute(a, s));
  at('position', pos, 3); at('A', A, 4); at('B', B, 4); at('C', C, 2); at('col', col, 3); g.setIndex(idx);
  const m = mat('varying vec3 vC;varying vec2 vS;varying float vT;uniform float k,flow;void main(){float a=abs(vUv.y);float core=smoothstep(.2,.0,a),gl=pow(1.-a,3.)*.28;float dash=smoothstep(.15,.6,sin((vT*2.-flow*(.6+vS.y)+vS.y*9.)*3.)*.5+.5);gl_FragColor=vec4(vC*(core+gl)*k*mix(.25,1.,dash)*smoothstep(0.,.05,vT),1.);}', { k: 0, flow: 0, asp: 1, wd: .02 }, {
    blending: T.AdditiveBlending, depthTest: false, side: T.DoubleSide,
    vertexShader: 'attribute vec4 A,B;attribute vec2 C;attribute vec3 col;varying vec2 vUv,vS;varying vec3 vC;varying float vT;uniform float asp,wd;vec2 bz(float t){float u=1.-t;return u*u*u*A.xy+3.*u*u*t*A.zw+3.*u*t*t*B.xy+t*t*t*B.zw;}void main(){float t=position.x;vec2 p=bz(t),q=bz(t+.01)-p;q.x*=asp;vec2 n=normalize(vec2(-q.y,q.x));n.x/=asp;vUv=vec2(t,position.y);vS=C;vC=col;vT=t;gl_Position=vec4(p+n*position.y*wd*(.25+C.x*t*1.4)+vec2(0.,.04),0.,1.);}' });
  const r = mesh(m, 1, 1, g); r.scale.set(1, 1, 1); r.renderOrder = 20; return r;
}
export default {
  tex: [...IDS, ...BACK],
  init() {
    sc = new T.Scene(); sc.background = new T.Color('#080809'); c = cam(34);
    pr = IDS.map(i => photo(i, 1)); bk = BACK.map(i => photo(i, 1)); tr = trails(tall() ? 70 : 120); sc.add(...bk, ...pr, tr);
    bk.forEach(b => b.renderOrder = 1); pr.forEach(b => b.renderOrder = 5);
    qc = new T.OrthographicCamera(); const Q = (f, u) => { const s = new T.Scene(); s.add(mesh(mat(f, u, { vertexShader: FULL, transparent: false, depthTest: false }))); s.u = s.children[0].material.uniforms; return s; };
    add = Q('uniform sampler2D a,b;uniform float k;void main(){vec3 n=texture2D(a,vUv).rgb,o=texture2D(b,vUv).rgb;gl_FragColor=vec4(max(n,o*k-.004),1.);}', { a: null, b: null, k: 0 });
    show = Q('uniform sampler2D a;void main(){gl_FragColor=vec4(texture2D(a,vUv).rgb,1.);}', { a: null });
  },
  size(r) {
    V = 2.6; d = fit(c, V); const W = V * S.a, pw = Math.min(W * (tall() ? .9 : .56), 1.72 * 1.46), z = r.getDrawingBufferSize(new T.Vector2());
    gap = Math.max(pw * 1.22, W * (tall() ? 1.02 : .74));
    pr.forEach((m, i) => { m.size(pw / ar(m.id_)); if (m.scale.y > 1.8) m.size(1.8); m.position.set(i * gap, .13, 0); m.rotation.y = (i % 2 ? -1 : 1) * .05; });
    bk.forEach((m, i) => { m.size(i % 2 ? 1.35 : 1.7); m.position.set((i - .5) * gap * 1.12, i % 2 ? -.75 : .7, -2.4 - i % 3 * .5); m.u.bri.value = .5; });
    [rt, ...acc].forEach(t => t?.dispose()); rt = new T.WebGLRenderTarget(z.x, z.y, { samples: 4 }); acc = [0, 1].map(() => new T.WebGLRenderTarget(z.x, z.y, { depthBuffer: false }));
    tr.material.uniforms.asp.value = S.a; tr.material.uniforms.wd.value = tall() ? .022 : .03;
  },
  update(p) {
    const q = ss(0, 1, clamp((p - .07) / .86)) * .35 + clamp((p - .07) / .86) * .65, X = q * (IDS.length - 1) * gap, near = Math.round(X / gap) * gap;
    mag = damp(mag, (1 - S.shut) ** 2 * .96, 5, S.dt); x = lerp(X, near, S.fix ? (1 - S.shut) : mag);
    const dx = S.fix ? S.shut * .9 : x - px; px = x; if (S.shut > .5) rushed = true;
    c.position.set(x + S.mx * .12, .0 + S.my * -.06, d); c.lookAt(x + S.mx * .03, 0, 0);
    for (const m of pr) m.u.blur.value.x = clamp(Math.abs(dx) * 1.5 / m.scale.x, 0, .5) * S.shut ** .5;
    for (const m of bk) { m.u.blur.value.x = clamp(Math.abs(dx) / m.scale.x + S.shut * .22, 0, .5); m.u.op.value = .9; }
    const u = tr.material.uniforms; u.k.value = .09 + S.shut * .95; u.flow.value += S.dt * (.15 + S.shut * 4);
    const i = ss(.03, .1, p) * (1 - ss(.9, .97, p)), f = ss(.12, .5, S.shut);
    cap('.fast', i * f, 0, ` translateX(${(-S.shut * 14).toFixed(1)}px) skewX(${(-S.shut * 7).toFixed(1)}deg)`); cap('.slow', i * (1 - f));
  },
  draw(r) {
    r.setRenderTarget(rt); r.render(sc, c); add.u.a.value = rt.texture; add.u.b.value = acc[0].texture;
    add.u.k.value = S.fix ? 0 : Math.exp(-S.dt / (.02 + S.shut * .55)); r.setRenderTarget(acc[1]); r.render(add, qc); acc.reverse();
    r.setRenderTarget(null); show.u.a.value = acc[0].texture; r.render(show, qc);
  },
  dark: () => true,
  read() { const l = ['1/500', '1/250', '1/125', '1/60', '1/30', '1/15', '1/8', '1/4', '1/2'], t = cfg.read.shutter; return [l[Math.round(S.shut * 8)] + ' s', S.shut > .6 ? t[1] : S.shut > .12 ? t[2] : t[0]]; },
};
