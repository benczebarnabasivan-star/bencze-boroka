import { T, S, cfg, tex, ar, mat, mesh, cover, shadow, backdrop, cam, fit, hit, lerp, clamp, ss, damp, tall, cap, win } from './core.js';
// Her studio lights on the same person: Paramount, Rembrandt, then Rembrandt with a coloured backdrop light. Where the lamp hangs decides which light you see. Then the paper backdrops come down.
const IDS = ['p62_1', 'p64_1', 'p65_2', 'p66_1'];
const COL = [['#c79d68', '#4a3219', '#ffe2b0', '#ffe9c8'], ['#b3aea6', '#4b4744', '#ffffff', '#f4f1ea'], ['#e98566', '#6e2d20', '#ff9c72', '#ffffff'], ['#5aa86a', '#123420', '#8dffa0', '#ffffff']].map(a => a.map(x => new T.Color(x)));
const ROLLS = [['p19_1', 'p20_2'], ['p19_2', 'p20_1'], ['p18_1', 'p17_2'], ['p18_2', 'p20_3']];
let sc, c, bg, floor, por, sh, A, B, u = 0, off = 0, grab = null, W, V, d, s2, c2, sheet, rolls, inRolls = 0;

function lamp(order) {
  const g = new T.Group(), k = new T.MeshBasicMaterial({ color: '#111', side: T.DoubleSide, transparent: true }), q = new T.MeshBasicMaterial({ color: '#1d1d1d', transparent: true }), gl = new T.MeshBasicMaterial({ color: '#fff', side: T.DoubleSide, transparent: true });
  const add = (geo, m, y) => { const x = new T.Mesh(geo, m); x.position.y = y; x.renderOrder = order; g.add(x); return x; };
  add(new T.CylinderGeometry(.055, .17, .22, 28, 1, true), k, 0); add(new T.CylinderGeometry(.055, .055, .17, 20), q, .19);
  g.face = add(new T.CircleGeometry(.155, 28).rotateX(Math.PI / 2), gl, -.1);
  const b = mesh(mat('uniform vec3 col;uniform float op;void main(){float e=abs(vUv.x*2.-1.);float w=mix(.16,1.,1.-vUv.y);float a=smoothstep(w,w*.25,e);gl_FragColor=vec4(col,a*pow(vUv.y,1.5)*op);}', { col: new T.Color('#fff'), op: .6 }, { blending: T.AdditiveBlending, side: T.DoubleSide, depthTest: false }), 2.1, 2.1);
  b.position.y = -1.13; b.renderOrder = 0; g.add(b); g.beam = b;
  g.hitbox = new T.Mesh(new T.SphereGeometry(.34), new T.MeshBasicMaterial({ visible: false })); g.add(g.hitbox);
  return g;
}
// hang the lamp at x,y,z and point it at tx,ty
const aim = (l, x, y, z, tx, ty) => { l.position.set(x, y, z); l.rotation.set(0, 0, Math.atan2(tx - x, y - ty)); };

function roll(ids, i) {
  const g = new T.Group();
  const m = mesh(mat(`uniform sampler2D map;uniform vec2 cov;uniform vec3 top;uniform float L,ph,sm;
void main(){float y=vUv.y*L/ph;vec2 u=(vec2(vUv.x,min(y,1.))-.5)*cov+.5;vec3 e=vec3(0.);for(int i=-2;i<3;i++)e+=texture2D(map,vec2(clamp(u.x+float(i)*.02,.01,.99),.5+.485*cov.y),4.).rgb*.2;e=mix(top,e,sm);vec3 c=mix(mix(texture2D(map,u).rgb,e,smoothstep(.9,1.,y)),top,smoothstep(1.,1.9,y));
float s=smoothstep(0.,.1,vUv.x)*smoothstep(1.,.9,vUv.x);c*=mix(.87,1.,s);c*=1.-.28*smoothstep(.12,0.,(1.-vUv.y)*L);gl_FragColor=vec4(c,1.);}`,
    { map: null, cov: new T.Vector2(1, 1), top: new T.Color(), L: 1, ph: 1, sm: 0 },
    { side: T.DoubleSide, depthWrite: true, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.z+=pow(1.-uv.y,7.)*.1;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}' }), 1, 1, new T.PlaneGeometry(1, 1, 1, 24));
  const bar = new T.Mesh(new T.CylinderGeometry(.055, .055, 1, 24).rotateZ(Math.PI / 2), mat('varying float n;void main(){gl_FragColor=vec4(vec3(mix(.5,.99,smoothstep(-.9,.8,n))),1.);}', {}, { depthWrite: true, vertexShader: 'varying float n;void main(){n=normalize(normalMatrix*normal).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}' }));
  const s = shadow(1, 1, .4); s.renderOrder = 1; m.renderOrder = 2; bar.renderOrder = 3; g.add(s, m, bar);
  Object.assign(g, { ids, i, k: 0, m, bar, s, L: 0, vel: 0, u: m.material.uniforms });
  g.set = () => { const id = ids[g.k]; g.u.sm.value = !tall() && i < 2 ? 1 : 0; g.u.map.value = tex(id); g.u.top.value.set(cfg.P[id].top); g.u.ph.value = g.ph = g.w / (!tall() && i < 2 ? ar(id) : .88); cover(g.u.cov.value, ar(id), g.w / g.ph); };
  return g;
}

export default {
  tex: [...IDS, ...ROLLS.map(r => r[0])],
  init() {
    sc = new T.Scene(); c = cam(32); bg = backdrop('#000', '#000', [.5, .58], .8); sc.add(bg);
    floor = mesh(mat('uniform float W;void main(){vec2 q=vec2((vUv.x-.5)*W,vUv.y*7.)/.62;vec2 g=abs(fract(q-.5)-.5)/fwidth(q);float l=1.-min(min(g.x,g.y),1.);gl_FragColor=vec4(1.,1.,1.,l*.3*smoothstep(1.,.25,vUv.y));}', { W: 30 }), 30, 7);
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -1.06, -1.2); floor.renderOrder = -5;
    por = mesh(mat('uniform sampler2D a,b;uniform vec2 ca,cb;uniform float k;void main(){gl_FragColor=vec4(mix(texture2D(a,(vUv-.5)*ca+.5).rgb,texture2D(b,(vUv-.5)*cb+.5).rgb,k),1.);}', { a: null, b: null, ca: new T.Vector2(1, 1), cb: new T.Vector2(1, 1), k: 0 }));
    sh = shadow(1, 1, .5); sh.renderOrder = 2; por.renderOrder = 3; A = lamp(9); B = lamp(1); sc.add(floor, sh, por, A, B);
    s2 = new T.Scene(); c2 = cam(32);
    sheet = mesh(mat('void main(){float s=1.-.10*smoothstep(.06,0.,vUv.y);gl_FragColor=vec4(vec3(.937,.937,.929)*s,1.);}', {})); sheet.renderOrder = 0; s2.add(sheet);
    rolls = ROLLS.map(roll); s2.add(...rolls);
  },
  size() {
    A.scale.setScalar(tall() ? .72 : 1); B.scale.copy(A.scale);
    V = 2.6; d = fit(c, V); fit(c2, V); c2.position.set(0, 0, d); W = V * S.a; sheet.scale.set(W * 1.5, V * 1.5, 1);
    const pad = Math.min(48, Math.max(18, S.w * .028)) * V / S.h, g = pad * .9, use = tall() ? [1, 2] : [0, 1, 2, 3], ws = tall() ? [.54, .46] : [.3, .3, .2, .2], tot = W - pad * 2 - g * (use.length - 1);
    const lens = tall() ? { 1: .52, 2: .72 } : { 0: .5, 1: .6, 2: .86, 3: .7 };
    let x = -W / 2 + pad;
    rolls.forEach((r, i) => { const j = use.indexOf(i); r.visible = j >= 0; if (j < 0) return; r.w = ws[j] * tot; r.full = lens[i] * V; r.position.set(x + r.w / 2, V / 2 - Math.max(.3, 74 * V / S.h + .06), 0); x += r.w + g; r.bar.scale.x = r.w + .06; r.set(); });
  },
  update(p) {
    inRolls = ss(.6, .7, p);
    const t = clamp((p - .03) / .55) * 3, f = Math.floor(Math.min(t, 2.999)), st = f + ss(.45, .95, t - f);
    if (!grab?.lamp) off = damp(off, 0, Math.min(6, Math.abs(S.v) * 2), S.dt);
    u = S.fix ? st : damp(u, clamp(st + off, 0, 3), 9, S.dt);
    const i = Math.min(2, Math.floor(u)), k = u - i, kk = ss(.25, .75, k), U = por.material.uniforms, AR = tall() ? [.82, .78, .666, .666] : [.666, 1.2, .666, .666];
    U.a.value = tex(IDS[i]); U.b.value = tex(IDS[i + 1]); U.k.value = kk;
    const w0 = lerp(AR[i], AR[i + 1], ss(0, 1, k)), h = Math.min(tall() ? 1.42 : 1.82, W * .78 / w0), pw = h * w0;
    por.scale.set(pw, h, 1); por.position.set(0, 0, 0); sh.scale.set(pw * 1.42, h * 1.36, 1); sh.position.set(0, -.1, -.06);
    cover(U.ca.value, ar(IDS[i]), w0); cover(U.cb.value, ar(IDS[i + 1]), w0);
    const C = n => COL[i][n].clone().lerp(COL[i + 1][n], kk); bg.u.a.value = C(0); bg.u.b.value = C(1); bg.u.asp.value = S.a;
    const sp = Math.min(W * .4, 1.75), y = tall() ? .86 : .78;
    aim(A, lerp(-sp, sp, u / 3), y + .3 * Math.sin(u / 3 * Math.PI) ** .7, .3, 0, 0); aim(B, lerp(sp, -sp, u / 3) * 1.02, lerp(.15, -.35, u / 3), -.5, 0, 0);
    for (const [l, n, o] of [[A, 3, .55], [B, 2, .5]]) { l.beam.material.uniforms.col.value = C(n); l.beam.material.uniforms.op.value = o; l.face.material.color.copy(C(n)); }
    c.position.set(S.mx * .2, .05 + S.my * -.08, d); c.lookAt(0, 0, 0);
    // the white paper falls in front of the studio, then the coloured backdrops unroll
    sheet.position.set(0, (V * 1.27 + .1) * (1 - inRolls), -.4); c2.position.set(S.mx * .12, S.my * -.05, d); c2.lookAt(0, 0, 0);
    rolls.forEach((r, n) => {
      if (!r.visible) return;
      const on = p > .68 + n * .035, tgt = r.swap ? 0 : on ? r.full : 0;
      if (S.fix) r.L = tgt; else if (!r.held) { r.vel += ((tgt - r.L) * 46 - r.vel * 8.5) * S.dt; r.L = Math.max(0, r.L + r.vel * S.dt); }
      if (r.swap && r.L < .03) { r.swap = 0; r.k = (r.k + 1) % r.ids.length; r.set(); }
      const L = Math.max(r.L, .001); r.u.L.value = L; r.m.visible = r.s.visible = L > .02; r.m.scale.set(r.w, L, 1); r.m.position.y = -L / 2;
      r.s.scale.set(r.w * 1.4, L * 1.3, 1); r.s.position.set(0, -L / 2 - .08, -.05); r.bar.visible = inRolls > .9; r.bar.position.y = .02;
    });
    const l = win(p, .03, .08, .55, .6); cap('.light', l); cap('.lhint', l); cap('.rolls', win(p, .7, .76, .95, .99));
  },
  draw(r) {
    if (inRolls < 1) r.render(sc, c);
    if (inRolls > 0) { r.autoClear = inRolls >= 1; r.render(s2, c2); r.autoClear = true; }
  },
  scene: () => [sc, c],
  pick(e) {
    if (inRolls > .9) { const h = hit(c2, rolls.filter(r => r.visible).map(r => r.m), e); return h && { roll: rolls.find(r => r.m === h.object) }; }
    if (inRolls > .1) return; return hit(c, [A.hitbox], e) && { lamp: 1 };
  },
  down(e) { const g = this.pick(e); if (!g) return false; grab = { ...g, x: e.clientX, y: e.clientY, off, L: g.roll?.L }; if (g.roll && e.pointerType === 'mouse') g.roll.held = 1; return true; },
  move(e) {
    if (!grab) return; const dx = (e.clientX - grab.x) / S.w, dy = (e.clientY - grab.y) / S.h * V;
    if (grab.lamp) off = grab.off + dx * W / (Math.min(W * .4, 1.75) * 2) * 3; else if (grab.roll.held) grab.roll.L = clamp(grab.L + dy, .1, V);
  },
  up() { const r = grab?.roll; if (r) { r.held = 0; r.vel = 0; tex(r.ids[(r.k + 1) % r.ids.length]).ready.then(() => { r.swap = 1; }); } grab = null; },
  dark: p => p < .655, nodial: p => p > .64,
  read: () => inRolls > .5 ? [cfg.read.rolls, cfg.read.rollsSub] : [cfg.read.light[Math.round(u)], cfg.read.lightSub],
};
