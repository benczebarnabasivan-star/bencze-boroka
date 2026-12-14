import { T, S, cfg, tex, free, back, clamp, ss, damp, mat, mesh, FULL } from './core.js';
import hero from './hero.js';
import shutter from './shutter.js';
import freeze from './freeze.js';
import aperture from './aperture.js';
import scale from './scale.js';
import light from './light.js';
import pinhole from './pinhole.js';
import develop from './develop.js';
import cyan from './cyan.js';
import { rec, act } from './bus.js';

const $ = s => document.querySelector(s), root = document.documentElement, MOD = { hero, shutter, freeze, aperture, scale, light, pinhole, develop, cyan };
const qs = new URLSearchParams(location.search), fix = qs.get('ch') && { ch: qs.get('ch'), p: +qs.get('p') || 0, v: +qs.get('v') || 0 };
S.fix = !!fix; // test mode: ?ch=light&p=.4&v=.8 freezes one exact moment
const aboutImg = $('.about img');
const DIAL = ['zarido', 'rekesz', 'leptek', 'feny', 'lyukkamera', 'elohivas'];
// how one chapter becomes the next: type, colour, half length in screens
const JOIN = [['iris', 0, .5], ['flat', '#f3f8ff', .32], ['iris', 0, .5], ['curtain', '#0c0c0d', .5], ['flat', '#060606', .4], ['iris', 0, .6], ['flat', '#050000', .45], ['flat', '#efefed', .4]];

let r, over, oS, oC, ch = [], sheetTop = 1e9, s = 0, ls = 0, cur = -1, pr = 1, slow = 0, cut = null, lastRec = 0, near, fg, rd;

function overlay() {
  const m = mesh(mat(`uniform float mode,k,R,asp,rot;uniform vec3 col;
void main(){
if(mode>1.5){float y=1.-vUv.y,a=k>=0.?step(y,k):step(-k,y);float l=.75+.25*smoothstep(.0,.06,fract(y*9.));gl_FragColor=vec4(col*l*1.6,a);return;}
if(mode>.5){gl_FragColor=vec4(col,k);return;}
vec2 p=(vUv-.5)*2.*vec2(asp,1.);vec4 o=vec4(0.);
for(int i=0;i<7;i++){float a=rot+float(i)*.8975979;float d=dot(p,vec2(cos(a),sin(a)))-R,e=fwidth(d);
float g=.062+mod(float(i),3.)*.021+.02*smoothstep(0.,1.6,d);float q=smoothstep(-e,e,d),l=smoothstep(3.*e,0.,abs(d-e));o=mix(o,vec4(vec3(g,g*.98,g*.95)+l*.13,1.),q);}
gl_FragColor=o;}`, { mode: 0, k: 0, R: 9, asp: 1, rot: 0, col: new T.Color() }, { vertexShader: FULL, depthTest: false }));
  oS = new T.Scene(); oS.add(m); oC = new T.OrthographicCamera(); over = m.material.uniforms;
}
function drawOver([mode, o]) {
  over.mode.value = { iris: 0, flat: 1, curtain: 2 }[mode];
  for (const k in o) k === 'col' ? over.col.value.set(o.col) : over[k].value = o[k];
  r.autoClear = false; r.render(oS, oC); r.autoClear = true;
}
const shown = o => o && (o[0] === 'iris' ? o[1].R < S.a + 1.2 : o[1].k > .002 || (o[1].k < 0 && o[1].k > -.998));

function size() {
  S.w = innerWidth; S.h = innerHeight; const gh = $('#gl').clientHeight || S.h; S.a = S.w / gh;
  r.setPixelRatio(pr); r.setSize(S.w, gh, false); over.asp.value = S.a;
  let dl = 0;
  ch = [...document.querySelectorAll('.ch')].map(e => { const b = e.getBoundingClientRect(), k = DIAL.indexOf(e.id); if (k >= 0) dl = k; return { top: b.top + scrollY, h: b.height, m: MOD[e.dataset.ch], dial: dl }; });
  const last = ch.at(-1); sheetTop = last.top + last.h;
  for (const c of ch) if (c.m.ok) c.m.size(r);
}
function ready(i) { const m = ch[i]?.m; if (m && !m.ok) { m.init(); m.ok = 1; m.size(r); } return m; }
const load = i => Promise.all((ch[i]?.m.tex || []).map(id => tex(id).ready));
const idle = f => (window.requestIdleCallback || (g => setTimeout(g, 120)))(f, { timeout: 900 });
const warm = i => idle(() => { const m = ready(i); if (m?.scene) r.compile(...m.scene()); });

function frame(now) {
  if (!r) return; requestAnimationFrame(frame); now /= 1000;
  const raw = now - S.t, dt = S.dt = clamp(raw, .001, .05); S.t = now; S.idle += dt;
  let y = scrollY;
  if (fix) { const c = ch.find(c => c.m === MOD[fix.ch]); if (c) y = c.top + c.h * Math.min(fix.p, .9999); s = y; }
  if (Math.abs(y - s) > S.h * 6) s = ls = y;
  s = damp(s, y, S.touch ? 14 : 8.5, dt); if (Math.abs(y - s) < .3) s = y;
  S.v = damp(S.v, (s - ls) / S.h / dt, 9, dt); ls = s;
  S.shut = fix ? fix.v : damp(S.shut, clamp((Math.abs(S.v) - .2) / 1.6), 7, dt);
  const own = !S.touch || S.idle < 3; S.mx = fix ? 0 : damp(S.mx, own ? S.rx * 2 - 1 : Math.sin(now * .4) * .35, own ? 5 : 2, dt); S.my = fix ? 0 : damp(S.my, own ? S.ry * 2 - 1 : Math.cos(now * .3) * .2, own ? 5 : 2, dt);
  if (now - lastRec > .09 && (Math.abs(S.v) > .02 || S.idle < .2)) {
    lastRec = now; rec.push([S.rx, S.ry, clamp(s / Math.max(1, root.scrollHeight - S.h)), Math.min(4, Math.abs(S.v))]);
    if (rec.length > 1500) for (let i = rec.length - 2; i > 0; i -= 2) rec.splice(i, 1);
  }
  root.classList.toggle('dom', s > sheetTop - S.h * .55);
  if (root.classList.contains('dom')) { const q = aboutImg.getBoundingClientRect(); root.classList.toggle('on-about', q.top < 60 && q.bottom > 50); }
  let o = cut ? cutStep() : null;
  if (s >= sheetTop - 2) { if (o) { r.setRenderTarget(null); r.setClearColor(0, 0); r.clear(); drawOver(o); } return; } // photos cover the 3D: nothing to draw

  let i = ch.findIndex(c => s < c.top + c.h); if (i < 0) i = ch.length - 1;
  const c = ch[i], p = clamp((s - c.top) / c.h), m = ready(i);
  if (cur !== i) {
    if (cur >= 0) ch[cur].m.update(s > ch[cur].top ? 1 : 0); // leaves the old chapter tidy (captions off)
    cur = i; load(i + 1).then(() => warm(i + 1)); load(i + 2); load(i - 1).then(() => warm(i - 1));
    if (S.touch) { const keep = near = new Set([i - 1, i, i + 1, i + 2].flatMap(j => ch[j]?.m.tex || [])), up = () => keep === near && r && back(keep) && idle(up); free(keep); idle(up); }
  }
  m.update(p); r.setRenderTarget(null); m.draw ? m.draw(r) : r.render(...m.scene());
  if (!o) {
    const a = JOIN[i], z = JOIN[i - 1], dn = (c.top + c.h - s) / S.h, up = (s - c.top) / S.h;
    const J = a && dn < a[2] ? [a, 1 - dn / a[2], 1] : z && up < z[2] ? [z, 1 - up / z[2], -1] : null;
    if (m.iris) o = ['iris', { R: m.iris(p), rot: p * 1.4 }];
    else if (J) {
      const [[t, col], k, dir] = J, e = ss(0, 1, k);
      o = t === 'iris' ? ['iris', { R: (S.a + 1.3) * (1 - e) ** 1.6, rot: 1.4 - k * dir * .9 }] : t === 'flat' ? ['flat', { col, k: e }] : ['curtain', { col, k: dir > 0 ? e : Math.min(-1e-3, e - 1) }];
    }
  }
  if (shown(o)) drawOver(o);
  hud(i, p, m, c);
  if (!fix) pace(raw);
}
function hud(i, p, m, c) {
  const k = m.dark(p); if (k !== fg) { fg = k; root.style.setProperty('--fg', k ? '#efefed' : '#111'); root.style.setProperty('--sh', k ? '0 0 .9em rgba(0,0,0,.5)' : 'none'); }
  root.classList.toggle('hero-on', i === 0); root.classList.toggle('nodial', !!m.nodial?.(p));
  const n = ch[i + 1], b = ch[i - 1]; let d = c.dial;
  if (i && n && n.dial > c.dial) d += ss(.9, 1, p) * .5; if (b && b.dial < c.dial) d -= (1 - ss(0, .1, p)) * .5;
  $('.ring').style.setProperty('--turn', d * 12 + 'deg');
  if (hud.d !== c.dial) { hud.d = c.dial; document.querySelectorAll('.ring a').forEach((a, j) => j === c.dial ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
  const t = m.read?.(p); if (t && t.join() !== rd) { rd = t.join(); $('.read b').textContent = t[0]; $('.read span').textContent = t[1]; }
}
// slow graphics card: lower the resolution step by step instead of dropping frames
function pace(dt) { if (dt > .1 || document.hidden) return; slow = clamp(slow + (dt > .024 ? 1 : -.6), 0, 60); if (slow > 45 && pr > .8) { slow = 0; pr = Math.max(.75, pr * .8); size(); } }

// the shutter closes, something happens, it opens again: the dial, the links and the contact button use it
function shutterCut(fn) {
  if (!r) { fn(); return; } if (cut) return;
  cut = { t: 0, fn };
}
// counts drawn time, not clock time: after a hiccup the blades carry on instead of being skipped
function cutStep() {
  const A = .3, H = .07, B = .42; if (!cut.t) Object.assign($('#gl').style, { zIndex: 70, pointerEvents: 'none' }); let t = cut.t += S.dt;
  if (t >= A && cut.fn) { const f = cut.fn; cut.fn = null; f(); s = ls = scrollY; S.v = 0; cut.t = t = A; }
  if (t > A + H + B) { cut = null; Object.assign($('#gl').style, { zIndex: '', pointerEvents: '' }); r.setClearColor(0, 0); r.clear(); return null; }
  return ['iris', { R: (S.a + 1.3) * (t < A ? 1 - ss(0, A, t) : ss(A + H, A + H + B, t)), rot: t * 1.5 }];
}
const goTo = (id, focus) => shutterCut(() => {
  const e = document.getElementById(id), inCh = e.matches('.ch') && id !== 'eleje';
  scrollTo({ top: e.getBoundingClientRect().top + scrollY + (inCh ? innerHeight * .62 : 0), behavior: 'instant' }); if (focus) e.focus({ preventScroll: true });
});

function pointers() {
  let held = null; const g = $('#gl'), mod = () => cur >= 0 && !root.classList.contains('dom') ? ch[cur].m : null, put = e => { S.rx = e.clientX / S.w; S.ry = e.clientY / S.h; S.idle = 0; };
  addEventListener('pointermove', e => {
    put(e); const k = held || mod(); if (!k) { root.classList.remove('grab'); return; } k.move?.(e);
    if (e.pointerType === 'mouse') { root.classList.toggle('grab', !!k.pick?.(e)); root.classList.toggle('grabbing', !!held); }
  }, { passive: true });
  g.addEventListener('pointerdown', e => { put(e); const k = mod(); if (k?.down?.(e)) { held = k; g.setPointerCapture(e.pointerId); } });
  const up = () => { held?.up?.(); held = null; root.classList.remove('grabbing'); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
}

// the graphics card dropped the picture: three.js rebuilds it when it comes back, otherwise the plain version takes over
let lost;
function giveUp() { const f = cut?.fn; r = cut = null; act.go = null; act.cut = g => g(); root.className = 'js flat'; $('#gl').style.zIndex = ''; f?.(); }

async function start() {
  if (!root.classList.contains('flat')) try {
    r = new T.WebGLRenderer({ canvas: $('#gl'), antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!fix });
  } catch { root.className = 'js flat'; }
  window.__up = 1; if (!r) return; act.cut = shutterCut; act.go = goTo;
  $('#gl').addEventListener('webglcontextlost', () => { lost = setTimeout(giveUp, 3000); });
  $('#gl').addEventListener('webglcontextrestored', () => { clearTimeout(lost); if (r) size(); });
  r.outputColorSpace = T.LinearSRGBColorSpace; S.upload = t => r.initTexture(t); pr = Math.min(devicePixelRatio || 1, S.touch ? 1.75 : 2); overlay(); size(); s = ls = scrollY;
  const here = Math.max(0, ch.findIndex(c => scrollY < c.top + c.h)), want = [...new Set([0, 1, here].flatMap(i => ch[i].m.tex))], box = $('#cap'), at = performance.now(); let n = 0;
  const all = want.map(id => tex(id).ready.then(() => box.style.setProperty('--l', ++n / want.length)));
  await Promise.race([Promise.all([...all, document.fonts.load('700 40px FG', 'Boróka'), document.fonts.load('700 40px FG', 'ő')]), new Promise(f => setTimeout(f, 7000))]);
  if (fix) await Promise.all(MOD[fix.ch].tex.map(id => tex(id).ready));
  addEventListener('resize', () => { if (S.touch && innerWidth === S.w && Math.abs(innerHeight - S.h) < 130) return; size(); });
  pointers(); requestAnimationFrame(frame);
  if (qs.has('debug') || fix) window.__gl = { S, r, get ch() { return ch; }, get pr() { return pr; }, rec };
  if (fix) { box.remove(); setTimeout(() => { window.__shot = 1; }, 700); return; }
  await new Promise(f => setTimeout(f, Math.max(0, 900 - (performance.now() - at))));
  box.classList.add('up'); setTimeout(() => box.classList.add('off'), 950); setTimeout(() => box.remove(), 1800);
}
start();
