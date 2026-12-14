import { T, S, cfg, mat, photo, shadow, mesh, cam, lerp, clamp, ss, tall, cap, win, FULL } from './core.js';
// A true dolly zoom: the camera walks back while the lens gets longer. The figure keeps its size, the world behind it doesn't.
const H = 2.6, FL = -.74;
const SIDE = [['p30_4', -4, -3, 1.45], ['p30_6', 4.2, -3.4, 1.45], ['p30_5', -6.6, -4.6, 1.5], ['p30_2', 7.2, -4.3, 1.5], ['p30_8', -9.6, -5.4, 1.6], ['p30_3', 10.8, -5.6, 1.6]];
let sc, c, fig, fs, big, side, bg, mm = 24;
export default {
  tex: ['p30_1', 'p30_7', ...SIDE.map(s => s[0])],
  init() {
    sc = new T.Scene(); c = cam(90); c.near = .05; bg = mesh(mat('void main(){float y=vUv.y;vec3 f=mix(vec3(.937,.937,.929),vec3(.83,.826,.81),smoothstep(.05,.5,y));gl_FragColor=vec4(mix(f,vec3(.937,.937,.929),step(.5,y)),1.);}', {}, { vertexShader: FULL, depthTest: false })); bg.renderOrder = -10; sc.add(bg);
    big = photo('p30_7', 1); big.renderOrder = -5; sc.add(big);
    side = SIDE.map(([i, x, z, h]) => { const m = photo(i, h); m.renderOrder = Math.round(z * 2 + 8); m.b = { x, z, h }; const s = shadow(m.scale.x, h, .35); s.renderOrder = m.renderOrder - .5; m.s = s; sc.add(s, m); return m; });
    fig = photo('p30_1', 1); fs = shadow(1.5, 1, .5); fs.renderOrder = 18; fig.renderOrder = 20; sc.add(fs, fig);
  },
  size() {
    const W = H * S.a, k = tall() ? .5 : Math.max(.8, W / 4.62); fig.size(tall() ? W * .86 / 1.52 : 1.05); fig.position.set(tall() ? 0 : .1, FL + fig.scale.y / 2, 0); fs.scale.set(fig.scale.x * 1.4, fig.scale.y * 1.36, 1); fs.position.set(fig.position.x, fig.position.y - .08, -.05);
    const h = Math.max(H, W / 1.51) / (40 / 48) * 1.12; big.size(h); big.position.set(0, 0, -8);
    side.forEach(m => { const { x, z, h } = m.b, y = tall() ? (x < 0 ? .9 : 1.6) : 0; m.position.set(x * k, FL + h / 2 + y, z); m.s.position.set(x * k, FL + h / 2 + y - .1, z - .05); });
  },
  scene: () => [sc, c],
  update(p) {
    const e = ss(.12, .86, p), d = 1.1 * Math.pow(40 / 1.1, e); mm = Math.round(24 * Math.pow(200 / 24, e));
    c.aspect = S.a; c.fov = 2 * Math.atan(H / 2 / d) * 180 / Math.PI; c.near = d * .2; c.far = d + 30; c.updateProjectionMatrix();
    c.position.set(S.mx * .05 * d * (1 - e * .9), S.my * -.03 * d * (1 - e * .9), d); c.lookAt(0, 0, 0);
    cap('.sbig', win(p, .04, .12, .36, .48)); cap('.ssmall', win(p, .68, .8, .94, .99));
  },
  dark: p => p > .66, read: p => [mm + ' mm', p < .5 ? cfg.read.scaleA : cfg.read.scaleB],
};
