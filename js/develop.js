import { T, S, cfg, tex, ar, mat, mesh, backdrop, cam, fit, hit, lerp, clamp, ss, tall, cap, win } from './core.js';
// Her real negative and the print made from it. Scrolling is the time in the tray; the pointer stirs the water.
let sc, c, tray, U, d, V, n = 0, last = 0;
const FR = `uniform sampler2D a,b;uniform float t,dev,ta;uniform vec3 rip[8];uniform vec2 sa,sb,pa,pb;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec2 rot(vec2 p,float a){return mat2(cos(a),-sin(a),sin(a),cos(a))*p;}
bool inside(vec2 u){return u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.;}
void main(){vec2 p=(vUv-.5)*vec2(ta,1.),g=vec2(0.);
for(int i=0;i<8;i++){float age=t-rip[i].z;if(age>0.&&age<4.){vec2 q=p-rip[i].xy;float r=length(q)+1e-4,w=r-age*.23;g+=q/r*cos(w*62.)*exp(-w*w*190.)*exp(-age*1.1);}}
g+=.16*vec2(sin(p.y*17.+t*.9)+sin(p.x*11.-t*.6),cos(p.x*14.+t*.7));
float o=box(p,vec2(ta*.5-.03,.47),.06),k0=box(p,vec2(ta*.5-.075,.425),.04),al=smoothstep(.002,-.002,o);vec3 c;
if(k0>0.)c=mix(vec3(.30,.06,.045),vec3(.5,.1,.075),smoothstep(.0,.035,k0)*smoothstep(.045,.03,k0));
else{vec2 s=p+g*.0045;c=vec3(.17,.02,.016)*(1.-.5*smoothstep(-.12,0.,k0));
vec2 q=rot(s-pa,.075);float m=box(q+vec2(-.012,.02),sa*.5,.01);c*=1.-.55*smoothstep(.04,0.,m);vec2 u=q/sa+.5;if(inside(u))c=vec3(1.,.2,.15)*(texture2D(a,u).r*.85+.05);
q=rot(s-pb,-.06);m=box(q+vec2(-.012,.02),sb*.5,.01);c*=1.-.55*smoothstep(.04,0.,m);u=q/sb+.5;if(inside(u)){float l=texture2D(b,u).r,k=smoothstep(0.,1.,dev*1.9-l*.8);c=vec3(1.,.235,.17)*mix(.93,l*.93+.03,k);}
float sp=max(0.,dot(normalize(vec3(g*.5,1.)),normalize(vec3(.18,.5,.85))));c+=vec3(1.,.42,.33)*(pow(sp,38.)*.16);c*=1.-.3*smoothstep(-.05,0.,k0);}
gl_FragColor=vec4(c,al);}`;
export default {
  tex: ['p43_1', 'p44_3'],
  init() {
    sc = new T.Scene(); c = cam(34); sc.add(backdrop('#7a0d09', '#0a0000', [.49, .9], .95));
    tray = mesh(mat(FR, { a: tex('p43_1'), b: tex('p44_3'), t: 0, dev: 0, ta: 1.5, rip: [...Array(8)].map(() => new T.Vector3(0, 0, -99)), sa: new T.Vector2(), sb: new T.Vector2(), pa: new T.Vector2(), pb: new T.Vector2() }));
    U = tray.material.uniforms; tray.sh = shade(); sc.add(tray.sh, tray); tray.renderOrder = 2;
  },
  size() {
    V = 2.6; d = fit(c, V); const W = V * S.a, ta = tall() ? .74 : 1.55, h = tall() ? Math.min(2.2, W * .94 / ta) : 1.98; U.ta.value = ta;
    tray.scale.set(h * ta, h, 1); tray.rotation.x = -.62; tray.position.set(tall() ? 0 : -.12, tall() ? .28 : .16, 0);
    tray.sh.scale.set(h * ta * 1.35, h * 1.5, 1); tray.sh.rotation.x = -.62; tray.sh.position.copy(tray.position).add(new T.Vector3(0, -.12, -.06));
    const f = tall() ? .46 : .74; U.sa.value.set(f * ar('p43_1'), f); U.sb.value.set(f * ar('p44_3'), f);
    if (tall()) { U.pa.value.set(-.1, .2); U.pb.value.set(.1, -.19); } else { U.pa.value.set(-.335, 0); U.pb.value.set(.31, 0); }
  },
  scene: () => [sc, c],
  update(p) {
    U.t.value = S.t; U.dev.value = ss(.08, .85, p);
    c.position.set(S.mx * .15, S.my * -.1, d * lerp(1.12, .86, ss(0, 1, p))); c.lookAt(0, 0, 0);
    if (S.t - last > 2.2) this.drop((Math.random() - .5) * U.ta.value * .7, (Math.random() - .5) * .7);
    cap('.wait', win(p, .08, .18, .8, .92));
  },
  drop(x, y) { U.rip.value[n++ % 8].set(x, y, S.t); last = S.t; },
  move(e) { if (S.t - last < .12) return; const h = hit(c, [tray], e); if (h) this.drop((h.uv.x - .5) * U.ta.value, h.uv.y - .5); },
  down(e) { this.move(e); return false; },
  dark: () => true,
  read: p => { const s = Math.round(clamp((p - .06) / .82) * 90); return [`${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`, cfg.read.dev]; },
};
const shade = () => { const m = mesh(mat('void main(){vec2 d=max(abs(vUv-.5)-.3,0.)/.2;float s=1.-clamp(length(d),0.,1.);gl_FragColor=vec4(0.,0.,0.,.8*s*s);}', {})); m.renderOrder = 1; return m; };
