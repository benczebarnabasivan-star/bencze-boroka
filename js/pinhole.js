import { T, S, cfg, tex, ar, mat, mesh, cover, cam, lerp, clamp, ss, damp, tall, cap, win } from './core.js';
// Standing inside a camera obscura: the picture lies upside down on the back wall. The sheet of paper catches it sharp.
const RW = 3.7, RH = 2.3, RD = 3.4;
let sc, c, rig, paper, dust, back, x = 0, y = 0, vx = 0, U, R = 0;
const WALL = `uniform sampler2D map;uniform vec2 cov;uniform float bias,bri,flip,edge;
void main(){vec2 u=(vUv-.5)*cov*flip+.5;vec3 c=vec3(0.);
float n=0.;for(int i=0;i<25;i++){vec2 o=vec2(mod(float(i),5.)-2.,floor(float(i)/5.)-2.);float w=exp(-dot(o,o)*.22);c+=texture2D(map,u+o*.0034*bias,bias+.6).rgb*w;n+=w;}
c/=n;vec2 e=smoothstep(vec2(0.),vec2(.3),vUv)*smoothstep(vec2(1.),vec2(.7),vUv);gl_FragColor=vec4(c*bri*mix(1.,.25+.75*e.x*e.y,edge),1.);}`;
export default {
  tex: ['p08_2', 'p69_9', 'p69_6', 'p70_1'],
  init() {
    sc = new T.Scene(); sc.background = new T.Color('#050504'); c = cam(56);
    const wall = (id, w, h, bias, bri, flip = 1) => { const m = mesh(mat(WALL, { map: tex(id), cov: cover(new T.Vector2(), ar(id), w / h), bias, bri, flip, edge: 1 }), w, h); sc.add(m); return m; };
    back = wall('p08_2', RW, RH, 2.2, .85, -1); back.position.z = -RD / 2;
    const l = wall('p69_9', RD, RH, 2, .9); l.rotation.y = Math.PI / 2; l.position.x = -RW / 2;
    const r = wall('p69_6', RD, RH, 2, .62); r.rotation.y = -Math.PI / 2; r.position.x = RW / 2;
    for (const s of [-1, 1]) { // floor and ceiling: a faint glow near the picture
      const m = mesh(mat('uniform float s;void main(){float d=s<0.?1.-vUv.y:vUv.y;gl_FragColor=vec4(mix(vec3(.12,.1,.06),vec3(.01),smoothstep(0.,.8,d)),1.);}', { s }, { side: T.DoubleSide }), RW, RD);
      m.rotation.x = s * Math.PI / 2; m.position.y = s * RH / 2; sc.add(m);
    }
    const n = tall() ? 110 : 220, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([...Array(n * 3)].map((_, i) => (Math.random() - .5) * [RW * .7, RH * .8, RD][i % 3]), 3));
    dust = new T.Points(g, new T.PointsMaterial({ color: '#ffe9bd', size: .008, transparent: true, opacity: .45, depthWrite: false, blending: T.AdditiveBlending })); sc.add(dust);
    rig = new T.Group(); c.add(rig); sc.add(c);
    paper = mesh(mat(`uniform sampler2D map,room;uniform vec2 res,cov,cr;uniform float k,own;
void main(){vec2 s=mix(gl_FragCoord.xy/res-.5,vUv-.5,own);vec3 c=texture2D(map,s*cov*.96+.5).rgb*1.03;c=mix(c,texture2D(room,(vUv-.5)*cr+.5).rgb*1.25,k);
float l=dot(vUv,vec2(.7,-.7));c*=1.08-.2*smoothstep(-.2,.8,l);vec2 e=min(vUv,1.-vUv);c=mix(vec3(.96,.93,.86),c,smoothstep(0.,.006,min(e.x,e.y)));gl_FragColor=vec4(c,1.);}`,
      { map: tex('p08_2'), room: tex('p70_1'), res: new T.Vector2(1, 1), cov: new T.Vector2(1, 1), cr: new T.Vector2(1, 1), k: 0, own: tall() ? .75 : .35 }, { depthTest: false }));
    paper.renderOrder = 20; rig.add(paper); U = paper.material.uniforms;
    const gl = mesh(mat('void main(){float r=length(vUv-.5)*2.;gl_FragColor=vec4(1.,.86,.6,.22*pow(max(0.,1.-r),2.));}', {}, { blending: T.AdditiveBlending, depthTest: false })); gl.renderOrder = 19; rig.add(gl); rig.glow = gl;
  },
  size(r) { c.fov = tall() ? 74 : 50; c.aspect = S.a; c.updateProjectionMatrix(); r.getDrawingBufferSize(U.res.value); cover(U.cov.value, ar('p08_2'), S.a); },
  scene: () => [sc, c],
  update(p) {
    R = Math.PI * ss(.24, .4, p);
    c.position.set(S.mx * .16, S.my * -.1, lerp(1.35, .75, ss(0, .6, p))); c.up.set(Math.sin(R), Math.cos(R), 0); c.lookAt(S.mx * -.1, 0, -RD / 2);
    const s = ss(.38, .48, p), k = ss(.72, .82, p), vh = 2 * Math.tan(c.fov * Math.PI / 360), vw = vh * S.a, idle = S.idle > 2.5 || S.fix;
    const tx = (idle ? Math.sin(S.t * .55) * .2 : S.mx * .5) * vw * .62 * (1 - k), ty = (idle ? Math.sin(S.t * .83) * .13 : -S.my * .5) * vh * .62 * (1 - k) + (tall() ? .09 : .05) * vh, ox = x;
    x = damp(x, tx, S.fix ? 1e3 : 7, S.dt); y = damp(y, ty, S.fix ? 1e3 : 7, S.dt); vx = damp(vx, (x - ox) / Math.max(S.dt, .004), 8, S.dt);
    const w0 = Math.min(vw * .78, vh * .9), h0 = w0 / 1.46, h1 = Math.min(vh * .74, vw * .8 / ar('p70_1')), w = lerp(w0, h1 * ar('p70_1'), k), h = lerp(h0, h1, k);
    paper.scale.set(w, h, 1); paper.position.set(x, y - (1 - s) * vh * 1.2, -1);
    paper.rotation.set(.1 * (1 - k), clamp(-vx * .35 - .16 * (1 - k), -.7, .7), clamp(vx * -.08, -.2, .2) - .05 * (1 - k)); rig.visible = s > 0;
    rig.glow.position.copy(paper.position); rig.glow.scale.set(w * 1.9, h * 2.1, 1);
    cover(U.cr.value, ar('p70_1'), w / h); U.k.value = k; back.material.uniforms.bri.value = lerp(.85, .22, s);
    dust.rotation.y = S.t * .02; dust.position.y = Math.sin(S.t * .2) * .05;
    cap('.upside', win(p, .05, .12, .4, .47), 0, ` rotate(${(180 - R * 180 / Math.PI).toFixed(1)}deg)`); cap('.psheet', win(p, .5, .56, .7, .74)); cap('.proom', win(p, .8, .86, .95, .99));
  },
  dark: () => true, read: p => [cfg.read.pin, p < .34 ? cfg.read.pinA : cfg.read.pinB],
};
