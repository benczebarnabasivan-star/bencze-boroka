// Small shared part without 3D, so the page itself (dom.js) works even if a 3D file never arrives.
export const cfg = JSON.parse(document.getElementById('cfg').textContent);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
// the visitor's own movement, kept in this tab only, for the last picture
export const rec = [];
const t0 = performance.now();
export const seconds = () => Math.round((performance.now() - t0) / 1000);
// main.js swaps these for the closing shutter once the 3D runs
export const act = { cut: fn => fn(), go: null };
