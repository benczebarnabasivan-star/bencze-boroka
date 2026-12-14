import { cfg, clamp, lerp, rec, seconds, act } from './bus.js';
// Contact sheet, big view, contact button and the visitor's own exposure. Has its own script tag and needs no 3D file.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement, flat = () => root.classList.contains('flat');

function startDom() {
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a || !act.go || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); act.go(a.hash.slice(1), a.hash === '#kepek');
  });
  const items = $$('.frames li'), src = l => `${cfg.b}img/${l.querySelector('button').dataset.id}.webp`; let seen = items;
  $$('.chips button').forEach(b => { b.onclick = () => {
    $$('.chips button').forEach(x => x.setAttribute('aria-pressed', x === b));
    $('.note').textContent = b.dataset.n || '';
    items.forEach(l => { l.hidden = b.dataset.f !== '*' && l.dataset.s !== b.dataset.f; }); seen = items.filter(l => !l.hidden); hide();
  }; });

  // loupe: shows the full photo 2.5 times bigger than the frame under the cursor
  const lp = $('.loupe'), li = lp.querySelector('img'), sh = $('.sheet'), fr = $('.frames'), K = 2.5, hide = () => lp.classList.remove('on');
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) fr.addEventListener('pointermove', e => {
    const b = e.target.closest('.frames button'); if (!b) return hide();
    const im = b.querySelector('img'), q = im.getBoundingClientRect(), o = sh.getBoundingClientRect(), u = src(b.parentNode);
    if (li.dataset.u !== u) { li.dataset.u = u; li.src = im.src; const f = new Image(); f.src = u; f.decode().then(() => { if (li.dataset.u === u) li.src = u; }, () => {}); }
    lp.style.setProperty('--x', e.clientX - o.left + 'px'); lp.style.setProperty('--y', e.clientY - o.top + 'px');
    Object.assign(li.style, { width: q.width * K + 'px', height: q.height * K + 'px', left: 147 - (e.clientX - q.left) * K + 'px', top: 147 - (e.clientY - q.top) * K + 'px' }); lp.classList.add('on');
  });
  fr.addEventListener('pointerleave', hide); addEventListener('scroll', hide, { passive: true });

  // big view
  const box = $('.box'), bi = box.querySelector('img'); let at = 0, tx = null;
  const show = i => { at = (i + seen.length) % seen.length; bi.src = src(seen[at]); bi.alt = seen[at].querySelector('img').alt; };
  fr.addEventListener('click', e => { const l = e.target.closest('.frames li'); if (!l) return; hide(); show(seen.indexOf(l)); box.showModal(); root.style.overflow = 'hidden'; });
  box.querySelector('.x').onclick = () => box.close(); box.querySelector('.pv').onclick = () => show(at - 1); box.querySelector('.nx').onclick = () => show(at + 1);
  box.addEventListener('close', () => { root.style.overflow = ''; seen[at]?.querySelector('button').focus(); });
  box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(at - 1); if (e.key === 'ArrowRight') show(at + 1); });
  bi.addEventListener('pointerdown', e => { tx = e.clientX; e.preventDefault(); });
  bi.addEventListener('pointerup', e => { if (tx !== null && Math.abs(e.clientX - tx) > 50) show(at + (e.clientX < tx ? 1 : -1)); tx = null; });

  // her videos: one plays at a time, leaving the screen pauses, the end closes the blades again
  const films = $$('.film').map(f => [f, f.querySelector('video'), f.querySelector('button')]);
  for (const [f, v, b] of films) {
    v.controls = false; v.tabIndex = -1; const shut = () => { f.classList.remove('open'); v.controls = false; v.tabIndex = -1; };
    b.onclick = () => { f.classList.add('open'); v.controls = true; v.tabIndex = 0; v.focus({ preventScroll: true }); v.play().catch(() => {}); };
    v.onplay = () => films.forEach(([, o]) => o !== v && o.pause()); v.onended = () => { document.fullscreenElement && document.exitFullscreen(); shut(); v.load(); };
    new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); }).observe(v);
  }

  // contact: the address is put together only after the click, so bots can't collect it
  const btn = $('.shutter'), mail = $('.mail');
  btn.onclick = () => {
    const f = () => { const m = cfg.mail.join('@'), a = $('.addr'); a.textContent = m; a.href = 'mailto:' + m; mail.hidden = false; btn.setAttribute('aria-expanded', 'true'); a.focus({ preventScroll: true }); };
    act.cut(f);
  };
  $('.copy').onclick = async e => { const b = e.currentTarget, o = b.dataset.o ??= b.textContent; try { await navigator.clipboard.writeText(cfg.mail.join('@')); b.textContent = cfg.copied; setTimeout(() => { b.textContent = o; }, 1800); } catch { getSelection().selectAllChildren($('.addr')); } };

  // your exposure
  const cv = $('.print canvas'), tEl = $('.print [data-t]'); let drawn = 0;
  const draw = () => {
    const s = seconds(), m = s / 60 | 0; tEl.textContent = cfg.exp[m ? 1 : 0].replace('{m}', m).replace('{s}', s % 60);
    if (flat()) return exposure(cv, 1);
    const a = performance.now(), f = () => { const k = clamp((performance.now() - a) / 2600); exposure(cv, 1 - (1 - k) ** 3); if (k < 1) requestAnimationFrame(f); }; f();
  };
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !drawn) { drawn = 1; draw(); } else if (!e.isIntersecting) drawn = 0; }, { threshold: .35 }).observe(cv);
  $('.save').onclick = () => {
    exposure(cv, 1); const o = document.createElement('canvas'), g = o.getContext('2d'); o.width = 1320; o.height = 1530; g.fillStyle = '#f2f1ec'; g.fillRect(0, 0, 1320, 1530); g.drawImage(cv, 60, 60);
    g.fillStyle = '#111'; g.font = '600 44px FG'; g.fillText($('.print figcaption').textContent.trim(), 60, 1366); g.font = '400 34px FG'; g.fillText('Bencze Boróka', 60, 1430);
    o.toBlob(b => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = cfg.save; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3); });
  };
}

// light painting from the visitor's own path: pointer and scroll position decide the line, speed decides its width
const COLS = ['255,170,70', '120,200,255', '235,235,230', '255,125,90', '120,235,150', '255,190,90', '255,70,50', '90,140,255'];
function exposure(cv, k) {
  const g = cv.getContext('2d'), N = cv.width, M = 260, q = [], P = rec.length > 3 ? rec : [[.5, .3, 0, .2], [.55, .5, .3, 1], [.45, .6, .7, 1], [.5, .7, 1, .3]];
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#050506'; g.fillRect(0, 0, N, N); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < M; i++) { const f = i / (M - 1) * (P.length - 1), a = f | 0, b = Math.min(P.length - 1, a + 1); q.push([0, 1, 2, 3].map(n => lerp(P[a][n], P[b][n], f - a))); }
  for (let n = 0; n < 4; n++) for (let i = 1; i < M - 1; i++) for (const j of [0, 1, 3]) q[i][j] = (q[i - 1][j] + q[i][j] * 2 + q[i + 1][j]) / 4;
  const xs = q.map(v => v[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), sp = Math.max(.25, x1 - x0), end = Math.max(2, M * k | 0);
  for (let c = 0; c < 28; c++) {
    const o = c / 27 - .5;
    for (let s = 0; s < end - 1; s += 12) {
      const e = Math.min(end - 1, s + 12), col = COLS[Math.min(7, q[Math.min(M - 1, s + 6)][2] * 8 | 0)]; g.beginPath();
      for (let i = s; i <= e; i++) {
        const v = q[i], u = i / M, x = N * (.5 + (v[0] - (x0 + x1) / 2) / sp * .5 + Math.sin(u * 15 + o * 2.2) * .1 + o * (.1 + v[3] * .05)), y = N * (.13 + v[2] * .7 + (v[1] - .5) * .2 + Math.cos(u * 12 + o * 2.8) * .07 + o * .05);
        i === s ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      for (const [w, a] of [[12, .03], [4, .08], [1.5, .55]]) { g.lineWidth = w; g.strokeStyle = `rgba(${c % 5 ? col : '255,250,240'},${a})`; g.stroke(); }
    }
  }
}
startDom();
