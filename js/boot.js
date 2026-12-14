// Runs before first paint (classic script): picks the 3D or the plain version.
(function (h) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { h.className = 'js flat'; return; }
  h.className = 'js hero-on';
  function plain() { if (!window.__up) h.className = 'js flat'; }
  addEventListener('error', function (e) { if (e.target && e.target.tagName === 'SCRIPT') plain(); }, true); // a file failed to load
  setTimeout(plain, 12000); // engine never started
})(document.documentElement);
