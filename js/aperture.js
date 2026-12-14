import { T, S, cfg, tex, mat, mesh, shadow, backdrop, cam, fit, hit, lerp, clamp, ss, damp, tall, cap, win } from './core.js';
// Her aperture pairs and focal length series. The iris blades carry the stopped-down photo: as they close, everything turns sharp.
// Behind it hang lights: wide open they are big soft heptagons, closed down they shrink to points, as in a real lens.
const PIC = { o1: ['c90_1', .5], c1: ['c90_2', .5], o2: ['c89_1', .4], c2: ['c89_2', .42], d1: ['c94_1', .48], d2: ['c94_2', .47], d3: ['c94_3', .52] };
const COL = [['#4a2209', '#070302'], ['#39434a', '#07090a'], ['#4a3827', '#0a0705']].map(a => a.map(x => new T.Color(x)));
// opening 0..1 along the chapter, and which two photos meet at the blades
const KEY = [[.17, .29, 'o1', 'c1', 1], [.36, .46, 'o2', 'c1', 0], [.5, .61, 'o2', 'c2', 1], [.66, .74, 'd1', 'c2', 0]];
const AT = { o1: [.53, .56], o2: [.36, .52], d1: [.48, .5] };
let sc, c, bg, pic, sh, U, bo, BU, W, V, d, off = 0, grab = null, q = 0, open = 1;

export default {
  tex: Object.values(PIC).map(a => a[0]),
  init() {
    sc = new T.Scene(); c = cam(32); bg = backdrop('#000', '#000', [.5, .55], .9); sc.add(bg);
    const n = 90, g = new T.InstancedBufferGeometry().copy(new T.CircleGeometry(1, 7)), p = [], k = [], R = Math.random, warm = ['#ffb04a', '#ff7a2a', '#ffd79a', '#ffc21f', '#ff5230'].map(x => new T.Color(x));
    for (let i = 0; i < n; i++) { const z = i < 8 ? .7 + R() * .5 : -1.2 - R() * 5, a = i / n * 40 + R(), r = (i < 8 ? 1.5 : .5 + R() * 1.5) * (1 - z * .25); p.push(Math.cos(a) * r * 1.5, Math.sin(a) * r * .75, z, .5 + R()); const w = warm[i % 5]; k.push(w.r, w.g, w.b, R()); }
    g.setAttribute('ip', new T.InstancedBufferAttribute(new Float32Array(p), 4)); g.setAttribute('ic', new T.InstancedBufferAttribute(new Float32Array(k), 4)); g.instanceCount = n;
    bo = mesh(mat('varying vec3 vC;varying float e,s;uniform float op;void main(){float a=mix(1.,.5+.5*smoothstep(.72,.97,e),s)*smoothstep(1.,.96,e);gl_FragColor=vec4(vC,a*op*mix(1.,.16,s));}',
      { o: 1, op: 1, cold: 0, asp: 1, rot: 0 }, { blending: T.AdditiveBlending, depthTest: false, vertexShader: `attribute vec4 ip,ic;varying vec3 vC;varying float e,s;uniform float o,cold,asp,rot;
void main(){e=step(.5,length(position.xy));s=smoothstep(0.,.5,o);vC=mix(ic.rgb,mix(vec3(.72,.84,.9),vec3(1.,.96,.88),ic.a),cold)*(.45+.55*ic.a);float r=ip.w*mix(.014,.3,o),k=cos(rot),l=sin(rot);vec2 q=mat2(k,-l,l,k)*position.xy*r;gl_Position=projectionMatrix*modelViewMatrix*vec4(ip.xy*vec2(asp,1.)+q,ip.z,1.);}` }), 1, 1, g);
    BU = bo.material.uniforms; bo.renderOrder = 1; sc.add(bo);
    pic = mesh(mat(`uniform sampler2D a,b;uniform vec2 cov,ctr;uniform float xa,xb,R,rot,asp,m,k,z;
vec2 U(float x){return (vUv-.5)*cov+vec2(x,.5);}
vec2 fold(vec2 u){return 1.-abs(1.-abs(u));}
vec2 push(vec2 u,vec2 o,float s){vec2 q=(u-o)/vec2(.23,.5);float n=smoothstep(.75,1.7,length(q));return fold(o+(u-o)/mix(1.,s,n));}
void main(){vec3 c;
if(m>.5){c=mix(texture2D(a,push(U(xa),vec2(.47,.3),mix(1.,z,k))).rgb,texture2D(b,push(U(xb),vec2(.47,.3),mix(1./z,1.,k))).rgb,smoothstep(.3,.7,k));}
else{vec2 p=(vUv-ctr)*2.*vec2(asp,1.);vec3 B=texture2D(b,U(xb)).rgb;c=texture2D(a,U(xa)).rgb;float ln=smoothstep(0.,.3,R),dm=-9.,w=0.;vec3 o=c;
for(int i=0;i<7;i++){float t=rot+float(i)*.8975979,q=dot(p,vec2(cos(t),sin(t)))-R,e=fwidth(q);dm=max(dm,q);
float f=smoothstep(-e,e,q),l=smoothstep(2.2*e,0.,abs(q-e)),s=.66+mod(float(i),3.)*.07+.3*smoothstep(0.,1.1,q);o=mix(o,B*mix(1.,min(s,1.),ln)+l*.42*ln,f);}
float in_=1.-smoothstep(-.004,.004,dm);c=mix(o,c*(1.-.6*smoothstep(-.13,0.,dm)*ln),in_);}
gl_FragColor=vec4(c,1.);}`, { a: null, b: null, cov: new T.Vector2(1, 1), ctr: new T.Vector2(.5, .5), xa: .5, xb: .5, R: 3, rot: 0, asp: 1.5, m: 0, k: 0, z: 1.5 }));
    U = pic.material.uniforms; pic.renderOrder = 4; sh = shadow(1, 1, .75); sh.renderOrder = 3; sc.add(sh, pic);
  },
  size() {
    V = 2.6; d = fit(c, V); W = V * S.a; const r = tall() ? 1 : 1.5, h = Math.min(tall() ? 1.5 : 1.86, W * (tall() ? .9 : .66) / r);
    pic.scale.set(h * r, h, 1); sh.scale.set(h * r * 1.42, h * 1.36, 1); U.asp.value = r; U.cov.value.set(r / 1.5, 1); BU.asp.value = clamp(S.a * .62, .42, 1.3);
    const x = tall() ? 0 : W * .04, y = tall() ? .2 : .06; pic.position.set(x, y, 0); sh.position.set(x, y - .12, -.06);
  },
  scene: () => [sc, c],
  update(p) {
    if (!grab) off = damp(off, 0, Math.min(6, Math.abs(S.v) * 2), S.dt);
    q = S.fix ? p : clamp(p + off, Math.min(p, .03), Math.max(p, .97));
    let i = KEY.findIndex((k, n) => !KEY[n + 1] || q < (k[1] + KEY[n + 1][0]) / 2), K = KEY[i], e = ss(K[0], K[1], q); open = K[4] ? 1 - e : e;
    const dog = q > KEY[3][1], A = dog ? (q < .82 ? 'd1' : 'd2') : K[2], B = dog ? (q < .82 ? 'd2' : 'd3') : K[3], set = (u, x, n) => { U[u].value = tex(PIC[n][0]); U[x].value = tall() ? PIC[n][1] : .5; };
    set('a', 'xa', A); set('b', 'xb', B); U.m.value = dog ? 1 : 0; U.k.value = q < .82 ? ss(.765, .81, q) : ss(.83, .875, q); U.z.value = q < .82 ? 1.5 : 1.22;
    const at = AT[K[2]]; U.ctr.value.set(clamp((at[0] - U.xa.value) / U.cov.value.x + .5), at[1]); U.R.value = 2.9 * Math.pow(open, 1.7); U.rot.value = .4 + open * 1.1;
    const n = ss(.37, .45, q), k = ss(.66, .74, q), C = j => COL[0][j].clone().lerp(COL[1][j], n).lerp(COL[2][j], k); bg.u.a.value = C(0); bg.u.b.value = C(1); bg.u.asp.value = S.a;
    BU.o.value = open; BU.cold.value = n; BU.op.value = 1 - k; BU.rot.value = .4 + open * 1.1; bo.visible = k < 1;
    const s = tall() ? .05 : .09; pic.rotation.set(S.my * s * .6, S.mx * s, 0); sh.rotation.copy(pic.rotation);
    c.position.set(S.mx * .22, S.my * -.12, d); c.lookAt(0, 0, 0);
    cap('.aopen', win(q, .06, .09, .17, .22)); cap('.ashut', win(q, .27, .31, .36, .4)); cap('.astep', win(q, .785, .815, .9, .94));
  },
  pick: e => !!hit(c, [pic], e) && { turn: 1 },
  down(e) { if (!this.pick(e)) return false; grab = { x: e.clientX, off }; return true; },
  move(e) { if (grab) off = grab.off + (e.clientX - grab.x) / S.w * (tall() ? .3 : .45); },
  up() { grab = null; },
  dark: () => true,
  read: () => { const R = cfg.read.ap; return q > KEY[3][0] + .06 ? (q > .82 ? R[3] : R[2]) : open > .45 ? R[0] : R[1]; },
};
