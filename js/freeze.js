import { T, S, cfg, mat, photo, shadow, backdrop, cam, fit, lerp, ss, tall, cap, win } from './core.js';
// One frozen instant. Scrolling walks around it; every drop shows the photo upside down, as real drops do.
let sc, c, main, a, b, drops, d, V;
export default {
  tex: ['p71_3', 'p71_1', 'p71_2'],
  init() {
    sc = new T.Scene(); c = cam(34); sc.add(backdrop('#0e4a77', '#04192b', [.5, .75], .9));
    main = photo('p71_3', 1.8); a = photo('p71_1', 1.1); b = photo('p71_2', 1.1); a.u.bri.value = b.u.bri.value = .8;
    [a, b, main].forEach((m, i) => { m.renderOrder = i; m.material.side = T.DoubleSide; m.material.depthWrite = true; }); sc.add(a, b, main);
    const n = tall() ? 190 : 360, g = new T.SphereGeometry(1, 20, 14);
    drops = new T.InstancedMesh(g, mat(`varying vec3 vN,vV,vW;uniform sampler2D map;uniform vec2 sz;void main(){vec3 N=normalize(vN),E=normalize(-vV);float f=pow(1.-max(dot(N,E),0.),2.2);
vec2 u=vW.xy/sz+.5-N.xy*vec2(.2,.24);vec3 c=texture2D(map,clamp(u,.02,.98)).rgb*1.25+vec3(.03,.1,.16);c=mix(c,vec3(.75,.9,1.),f*.5);vec3 L=normalize(vec3(-.45,.7,.6));c+=pow(max(dot(N,L),0.),70.)*1.3+pow(max(dot(N,normalize(vec3(.5,-.6,.5))),0.),20.)*.25*vec3(.5,.8,1.);gl_FragColor=vec4(c,.96);}`,
      { map: main.u.map.value, sz: new T.Vector2(1.8 * 1.51, 1.8) }, { depthWrite: true, vertexShader: 'varying vec3 vN,vV,vW;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vW=w.xyz;vec4 v=viewMatrix*w;vV=v.xyz;vN=normalize(mat3(viewMatrix*modelMatrix)*position);gl_Position=projectionMatrix*v;}' }), n);
    const m = new T.Matrix4(), q = new T.Quaternion(), R = Math.random;
    for (let i = 0; i < n; i++) { // a splash thrown up from where the fish leaves the water
      const t = Math.PI * R(), r = .14 + R() ** 1.3 * 1.75, f = (R() - .5) * 2, s = .005 + R() ** 7 * .05;
      m.compose(new T.Vector3(.3 + Math.cos(t) * r * 1.15, -.3 + Math.sin(t) * r * .85 - R() * .12, f * (.25 + r * .7) + (Math.abs(f) < .12 ? .12 : 0)), q, new T.Vector3(s, s * (1 + R() * .3), s)); drops.setMatrixAt(i, m);
    }
    drops.frustumCulled = false; drops.renderOrder = 5; sc.add(drops);
  },
  size() {
    V = Math.max(2.6, 2.72 / S.a * .62); if (tall()) V = 3.4; d = fit(c, V); const W = V * S.a;
    a.position.set(-Math.min(2.5, W * .8), .25, -1.7); a.rotation.y = .5; b.position.set(Math.min(2.6, W * .85), .1, -1.5); b.rotation.y = -.55;
  },
  scene: () => [sc, c],
  update(p) {
    const t = lerp(-.72, .72, ss(0, 1, p) * .4 + p * .6) + S.mx * .1; c.position.set(Math.sin(t) * d, .12 + S.my * -.2 + (1 - p) * .25, Math.cos(t) * d); c.lookAt(0, tall() ? -.1 : 0, 0);
    cap('.freeze', win(p, .14, .24, .8, .9));
  },
  dark: () => true, read: () => ['1/2000 s', cfg.read.freeze],
};
