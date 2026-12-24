// The 3D highlight view. three.js loads only when this file does, the first time 3D is used.
import * as T from './vendor/three.mjs';
import { LEN, WIDE, MID, MEN, REF, F, ST, sampler } from './highlights.js?v=20261224125137';
import { paintField, APRON } from './pitch2d.js?v=20261224125137';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => u * u * (3 - 2 * u), sat = v => clamp(v, 0, 1);
const SKIN = '#b98260', HAIR = '#2b211c', BOOT = '#17171a';

// ---------- the player model ----------
// One set of joints is posed for each man in turn and copied into shared meshes, so 35 people cost a dozen draws.
function rig() {
  const N = (parent, x = 0, y = 0, z = 0) => { const o = new T.Object3D(); o.position.set(x, y, z); parent?.add(o); return o; };
  const root = N(null), hip = N(root), torso = N(hip, 0, 0.06, 0), head = N(torso, 0.03, 0.72, 0);
  const arm = s => { const a = N(torso, 0, 0.5, s * 0.27), f = N(a, 0, -0.3, 0); return [a, f]; };
  const leg = s => { const l = N(hip, 0, -0.02, s * 0.12), k = N(l, 0, -0.45, 0); return [l, k]; };
  const [aL, fL] = arm(-1), [aR, fR] = arm(1), [lL, kL] = leg(-1), [lR, kR] = leg(1);
  return { root, hip, torso, head, aL, fL, aR, fR, lL, kL, lR, kR };
}
function pose(J, st, ss, v, dist, carry) {
  const A = sat(v / 7), ph = dist / (0.75 + A * 0.75) * Math.PI, sw = Math.sin(ph), amp = v < 0.3 ? 0 : 0.22 + A * 0.68;
  let y = 0.93 - A * 0.05 + Math.abs(Math.cos(ph)) * 0.05 * A, lean = 0.05 + A * 0.24, roll = 0;
  let lL = sw * amp, lR = -sw * amp, kL = 0.12 + Math.max(0, Math.cos(ph)) * 1.5 * A, kR = 0.12 + Math.max(0, -Math.cos(ph)) * 1.5 * A;
  let aL = -sw * amp * 0.9, aR = sw * amp * 0.9, fL = 0.35 + A * 1.1, fR = 0.35 + A * 1.1, oL = 0.14, oR = 0.14, nod = 0;
  if (v < 0.5) { lean = 0.16; lL = lR = 0.14; kL = kR = 0.26; y = 0.9; }
  if (carry) { aR = 0.5; fR = 1.75; oR = -0.1; }
  if (st === ST.DOWN || st === ST.UP) {
    const u = st === ST.DOWN ? ease(sat(ss / 0.4)) : 1 - ease(sat(ss / 0.75));
    y += (0.24 - y) * u; lean += (1.42 - lean) * u; lL *= 1 - u; lR = lR * (1 - u) + 0.35 * u; kR = kR * (1 - u) + 0.8 * u; aL = aL * (1 - u) + 1.2 * u; aR = aR * (1 - u) + 0.9 * u; fL = 0.6; fR = 1.2; roll = 0.25 * u;
  } else if (st === ST.TACKLE) {
    const u = ease(sat(ss / 0.28)); y += (0.42 - y) * u; lean += (1.18 - lean) * u; lL = -0.1 * u; lR = 0.45 * u; kL = 0.3; kR = 0.9 * u; aL = aR = 1.75 * u; fL = fR = 0.5; oL = oR = 0.35 - 0.3 * u;
  } else if (st === ST.DIVE) {
    const u = sat(ss / 0.42); y = 0.93 + Math.sin(u * Math.PI) * 0.12 - 0.72 * u * u; lean = 0.4 + 1.08 * ease(sat(ss / 0.25)); lL = -0.25; lR = 0.1; kL = 0.5; kR = 0.3; aL = 2.5; aR = 2.75; fL = 0.2; fR = 0.15;
  } else if (st === ST.KICK) {
    const u = ss < 0.18 ? -0.9 * (ss / 0.18) : -0.9 + 2.5 * ease(sat((ss - 0.18) / 0.16)), back = sat((ss - 0.5) / 0.4);
    lR = u * (1 - back); kR = ss < 0.2 ? 1.2 : 0.15; lL = 0; kL = 0.15; lean = -0.12; aL = 0.9 * (1 - back); aR = -0.6; oL = 0.7; oR = 0.6; fL = fR = 0.3; y = 0.92;
  } else if (st === ST.JUMP) {
    const u = sat(ss / 0.62); y = 0.93 + Math.sin(u * Math.PI) * 0.75; lean = 0.02; aL = aR = 2.75; fL = fR = 0.3; lL = 0.5; kL = 1.1; lR = -0.1; kR = 0.4;
  } else if (st === ST.JOY) {
    const b = Math.abs(Math.sin(ss * 5.5)); y += b * 0.22; aL = 2.6 + b * 0.3; aR = 2.8 - b * 0.4; fL = 0.3; fR = 0.4; oL = oR = 0.3; lean = 0;
  } else if (st === ST.SAD) { lean = 0.24; nod = 0.55; aL = aR = -0.35; fL = fR = 1.35; oL = oR = 0.55; }
  else if (st === ST.SIGNAL || st === ST.FLAG) { aR = 2.9 * ease(sat(ss / 0.3)) - (st === ST.FLAG ? 0.25 * Math.abs(Math.sin(ss * 8)) : 0); fR = 0.05; lean = 0; }
  else if (st === ST.PASS) { const u = Math.sin(sat(ss / 0.35) * Math.PI); aR = -0.6 + 2 * u; aL = 0.9; fL = 1.3; fR = 0.4; } // the fist through the ball
  J.hip.position.y = y; J.hip.rotation.set(roll, 0, -lean); J.torso.rotation.z = st === ST.RUN ? -0.05 : 0; J.head.rotation.z = lean * 0.6 - nod;
  J.lL.rotation.z = lL + lean * 0.85; J.lR.rotation.z = lR + lean * 0.85; J.kL.rotation.z = -kL; J.kR.rotation.z = -kR;
  if (st === ST.DOWN || st === ST.DIVE || st === ST.TACKLE || st === ST.UP) { J.lL.rotation.z = lL; J.lR.rotation.z = lR; }
  J.aL.rotation.set(oL, 0, aL); J.aR.rotation.set(-oR, 0, aR); J.fL.rotation.z = fL; J.fR.rotation.z = fR;
}

const numberTex = (n, k) => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.font = '800 52px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = k.ink; g.fillText(n, 32, 35);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
};
function crowdTex(cols) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#23252b'; g.fillRect(0, 0, 512, 256);
  const mix = [...cols, ...cols, '#d8d3c8', '#3b4250', '#7a4b3a', '#a9b3bd', '#1b1d22'];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 42; x++) {
    if (Math.random() < 0.1) continue; const px = x * 12.2 + Math.random() * 3, py = y * 16 + 5;
    g.fillStyle = mix[Math.floor(Math.random() * mix.length)]; g.fillRect(px, py + 4, 8, 8); g.fillStyle = ['#c99a78', '#8a5a40', '#e0b797'][Math.floor(Math.random() * 3)]; g.fillRect(px + 2, py - 1, 4, 5);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = 1000; return t; // 1000 = repeat
}
function boardTex(home, name) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 32; const g = c.getContext('2d');
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? home.trim : home.body; g.fillRect(i * 256, 0, 256, 32); g.fillStyle = i % 2 ? home.body : home.ink; g.font = '800 23px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i % 2 ? 'GAA MANAGER' : name.toUpperCase(), i * 256 + 128, 17); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = 1000; t.repeat.set(3, 1); return t;
}

export function create3D(canvas, { onLost } = {}) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.outputColorSpace = T.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const lost = e => { e.preventDefault(); onLost?.(); }; canvas.addEventListener('webglcontextlost', lost);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.5, 320);
  const hemi = new T.HemisphereLight('#e8f0ff', '#47603f', 1.7), sun = new T.DirectionalLight('#fff4e0', 2.3);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 10, far: 110 }); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target);
  const J = rig(), M = new T.Matrix4(), V = new T.Vector3(), col = new T.Color(), HIDE = new T.Matrix4().makeScale(0, 0, 0);
  const lam = (o = {}) => new T.MeshLambertMaterial(o);

  // body parts: joint, shape, offset from the joint, and what colour it takes from the kit
  const cap = (r, l) => new T.CapsuleGeometry(r, l, 3, 8), parts = [];
  const add = (joints, geo, off, colour, size) => { geo.translate(...off); if (size) geo.scale(...size); const im = new T.InstancedMesh(geo, lam(), MEN * joints.length); im.castShadow = true; im.frustumCulled = false; scene.add(im); parts.push({ joints, im, colour }); };
  const chest = new T.CylinderGeometry(0.235, 0.18, 0.5, 12), hoop = new T.CylinderGeometry(0.226, 0.212, 0.12, 12);
  add(['torso'], chest, [0, 0.29, 0], k => k.body, [0.68, 1, 1]);
  add(['torso'], new T.SphereGeometry(0.235, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), [0, 0, 0], k => k.body, [0.68, 0.45, 1]); parts.at(-1).im.geometry.translate(0, 0.54, 0);
  add(['torso'], hoop, [0, 0.33, 0], k => k.trim, [0.7, 1, 1.02]);
  add(['hip'], new T.CylinderGeometry(0.185, 0.2, 0.2, 10), [0, 0, 0], k => k.shorts, [0.78, 1, 1.05]);
  add(['head'], new T.SphereGeometry(0.115, 12, 10), [0, 0.06, 0], () => SKIN, [1, 1.15, 0.9]);
  add(['head'], new T.SphereGeometry(0.122, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.45), [-0.012, 0.062, 0], () => HAIR, [1, 1.15, 0.92]);
  add(['aL', 'aR'], cap(0.068, 0.2), [0, -0.12, 0], k => k.body);
  add(['fL', 'fR'], cap(0.05, 0.22), [0, -0.12, 0], () => SKIN);
  add(['lL', 'lR'], cap(0.088, 0.3), [0, -0.21, 0], () => SKIN);
  add(['lL', 'lR'], new T.CylinderGeometry(0.108, 0.118, 0.26, 10), [0, -0.12, 0], k => k.shorts);
  add(['kL', 'kR'], cap(0.062, 0.28), [0, -0.2, 0], k => k.socks);
  add(['kL', 'kR'], new T.BoxGeometry(0.25, 0.08, 0.095), [0.05, -0.42, 0], () => BOOT);
  const backs = [], backGeo = new T.PlaneGeometry(0.3, 0.3); backGeo.rotateY(-Math.PI / 2);
  for (let i = 0; i < 30; i++) { const b = new T.Mesh(backGeo, lam({ transparent: true, side: T.DoubleSide })); b.matrixAutoUpdate = false; b.frustumCulled = false; scene.add(b); backs.push(b); }
  const ball = new T.Mesh(new T.SphereGeometry(0.125, 14, 10), lam({ color: '#f8f6ee' })); ball.castShadow = true; scene.add(ball);
  for (const a of [0, Math.PI / 2]) { const seam = new T.Mesh(new T.CylinderGeometry(0.1265, 0.1265, 0.022, 14), lam({ color: '#2b2b2b' })); seam.rotation.x = a; ball.add(seam); }
  const flag = new T.Mesh(new T.PlaneGeometry(0.75, 0.55), new T.MeshBasicMaterial({ side: T.DoubleSide })); flag.visible = false; scene.add(flag);

  // the ground
  const HL = LEN / 2, HW = WIDE / 2, field = new T.Mesh(new T.PlaneGeometry(LEN + APRON * 2, WIDE + APRON * 2), lam()); field.rotation.x = -Math.PI / 2; field.receiveShadow = true; scene.add(field);
  const verge = new T.Mesh(new T.PlaneGeometry(460, 460), lam({ color: '#27472c' })); verge.rotation.x = -Math.PI / 2; verge.position.y = -0.05; scene.add(verge);
  // posts 6.5 m apart with the bar at 2.5 m, and a net behind
  const white = lam({ color: '#ffffff' }), net = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; for (let i = 0; i <= 64; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = 1000; t.repeat.set(12, 5); return new T.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.6, side: T.DoubleSide }); })();
  for (const d of [-1, 1]) {
    for (const z of [-3.25, 3.25]) { const p = new T.Mesh(new T.CylinderGeometry(0.065, 0.075, 12, 8), white); p.position.set(d * HL, 6, z); p.castShadow = true; scene.add(p); const side = new T.Mesh(new T.PlaneGeometry(1.7, 2.5), net); side.position.set(d * (HL + 0.85), 1.25, z); scene.add(side); }
    const b = new T.Mesh(new T.CylinderGeometry(0.065, 0.065, 6.5, 8), white); b.rotation.x = Math.PI / 2; b.position.set(d * HL, 2.5, 0); scene.add(b); const back = new T.Mesh(new T.PlaneGeometry(6.5, 2.5), net); back.rotation.y = Math.PI / 2; back.position.set(d * (HL + 1.7), 1.25, 0); scene.add(back);
  }
  for (const x of [-HL, -HL + 13, -HL + 20, -HL + 45, 0, HL - 45, HL - 20, HL - 13, HL]) for (const z of [-HW - 0.6, HW + 0.6]) { const p = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1.3, 6), lam({ color: '#f2c230' })); p.position.set(x, 0.65, z); scene.add(p); }
  // the stands face the field; from behind they aren't drawn, so the camera can sit in the crowd
  const crowdMat = new T.MeshBasicMaterial(), boardMat = new T.MeshBasicMaterial(), wallMat = new T.MeshBasicMaterial({ color: '#1b1e26' });
  const stand = (len, yaw, dist) => {
    const slope = new T.PlaneGeometry(len, 27); slope.rotateX(-0.95); const uv = slope.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * len / 24); const s = new T.Mesh(slope, crowdMat);
    s.position.set(0, 12.2, -dist - 9.5); const h = new T.Object3D(); h.rotation.y = yaw; h.add(s);
    const b = new T.Mesh(new T.PlaneGeometry(len - 6, 0.95), boardMat); b.position.set(0, 0.5, -dist + 3); h.add(b);
    const wall = new T.Mesh(new T.PlaneGeometry(len, 2.2), wallMat); wall.position.set(0, 0.9, -dist + 1.4); h.add(wall); scene.add(h);
  };
  stand(172, 0, HW + 8); stand(172, Math.PI, HW + 8); stand(108, Math.PI / 2, HL + 12); stand(108, -Math.PI / 2, HL + 12);
  const rainGeo = new T.BufferGeometry(), drops = new Float32Array(500 * 6); for (let i = 0; i < 500; i++) { const x = Math.random() * 50 - 25, y = Math.random() * 16, z = Math.random() * 50 - 25; drops.set([x, y, z, x + 0.05, y + 0.55, z], i * 6); }
  rainGeo.setAttribute('position', new T.BufferAttribute(drops, 3)); const rain = new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: '#cfdcea', transparent: true, opacity: 0.32 })); rain.frustumCulled = false; scene.add(rain);

  let clip, at, W = 1, H = 1, view = 'tv', tryAt = Infinity, dir = 1; const pos = new T.Vector3(), look = new T.Vector3(), owned = [];
  const free = () => { for (const t of owned.splice(0)) t.dispose(); };
  return {
    kind: '3d',
    get view() { return view; }, set view(v) { view = v; },
    load(c, k, names) {
      free(); clip = c; at = sampler(c); dir = c.dir; tryAt = c.marks.find(m => m.kind === 'score' && m.kind2 === 'goal')?.t ?? Infinity; flag.material.color.set(c.flag || '#ffffff');
      const own = t => { owned.push(t); return t; };
      const f = own(new T.CanvasTexture(paintField(11, c.wet, c.arcEnd))); f.colorSpace = T.SRGBColorSpace; f.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); field.material.map = f; field.material.needsUpdate = true;
      crowdMat.map = own(crowdTex([k[0].body, k[0].trim, k[0].body, k[1].body])); crowdMat.color.set(c.wet ? '#7d8594' : '#a5a6ad'); crowdMat.needsUpdate = true;
      boardMat.map = own(boardTex(k[0], names[0])); boardMat.needsUpdate = true; 
      const sky = c.wet ? '#39424f' : '#16233f'; R.setClearColor(sky); scene.fog = new T.Fog(sky, 110, 260); hemi.intensity = c.wet ? 1.5 : 1.8; sun.intensity = c.wet ? 1.2 : 2.4; rain.visible = !!c.wet;
      const kitOf = i => { const w = c.who[i]; if (!w) return i === REF ? { body: '#151515', trim: '#151515', shorts: '#151515', socks: '#151515' } : { body: '#f4f4f4', trim: '#f4f4f4', shorts: '#f4f4f4', socks: '#2a2a2a' }; const q = k[w.side]; return w.gk ? { body: q.gk, trim: q.gk, shorts: '#ffffff', socks: q.body } : { body: q.body, trim: q.trim, shorts: '#ffffff', socks: q.body }; }; // umpires in their white coats
      for (const p of parts) for (let i = 0; i < MEN; i++) for (let j = 0; j < p.joints.length; j++) p.im.setColorAt(i * p.joints.length + j, col.set(p.colour(kitOf(i))));
      for (const p of parts) p.im.instanceColor.needsUpdate = true;
      backs.forEach((b, i) => { const w = c.who[i]; b.visible = !!w; if (w) { b.material.map = own(numberTex(w.no, w.gk ? { ink: k[w.side].gkInk } : k[w.side])); b.material.needsUpdate = true; } });
    },
    resize(w, h, r) { W = w; H = h; R.setPixelRatio(r); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 50 : 36; cam.updateProjectionMatrix(); },
    draw(t) {
      const o = at(t), holder = o.ball[3]; flag.visible = false;
      for (let i = 0; i < MEN; i++) {
        const q = i * F, st = o.men[q + 4], big = clip.who[i]?.big ? 1.07 : 1;
        if (st < 0) { for (const p of parts) for (let j = 0; j < p.joints.length; j++) p.im.setMatrixAt(i * p.joints.length + j, HIDE); if (backs[i]) backs[i].visible = false; continue; }
        J.root.position.set(o.men[q] - LEN / 2, 0, o.men[q + 1] - WIDE / 2); J.root.rotation.y = -o.men[q + 2]; J.root.scale.set(big, 1 + (big - 1) * 0.3, big);
        pose(J, st, o.men[q + 5], o.men[q + 3], o.men[q + 6], holder === i); J.root.updateMatrixWorld(true);
        for (const p of parts) p.joints.forEach((n, j) => p.im.setMatrixAt(i * p.joints.length + j, J[n].matrixWorld));
        if (backs[i]) { M.makeTranslation(-0.168, 0.35, 0); backs[i].matrix.multiplyMatrices(J.torso.matrixWorld, M); backs[i].matrixWorldNeedsUpdate = true; }
        if (st === ST.FLAG) { flag.visible = true; V.set(0.05, -0.62, 0).applyMatrix4(J.fR.matrixWorld); flag.position.copy(V); flag.rotation.y = Math.sin(t * 9) * 0.5; }
        if (holder === i) { // the ball sits in the arm, or goes down with the hands
          const low = st === ST.DIVE || st === ST.JUMP, n = J.fR.matrixWorld; V.set(low ? 0.02 : 0.1, -0.3, low ? -0.12 : -0.04).applyMatrix4(n); ball.position.copy(V); if (ball.position.y < 0.13) ball.position.y = 0.13; ball.rotation.set(0, -o.men[q + 2] + 0.5, low ? 0 : 0.5);
        }
      }
      for (const p of parts) p.im.instanceMatrix.needsUpdate = true;
      if (holder >= 0 && ![ST.DOWN, ST.JUMP].includes(o.men[holder * F + 4]) && o.ball[2] < 0.98) { ball.position.set(o.ball[0] - LEN / 2, o.ball[2], o.ball[1] - WIDE / 2); ball.rotation.set(0, 0, -t * 9); } // out on the toe
      if (holder < 0) { ball.position.set(o.ball[0] - LEN / 2, Math.max(0.13, o.ball[2]), o.ball[1] - WIDE / 2); const spin = o.ball[2] > 0.4 ? t * 11 : 0; ball.rotation.set(0, dir > 0 ? 0 : Math.PI, -spin); }
      // camera
      const cx = o.cam[0] - LEN / 2, cz = o.cam[1] - WIDE / 2, tall = W < H, zoom = 1 - 0.34 * ease(sat((t - tryAt) / 1.6)), high = Math.max(0, ball.position.y - 5) * 0.22;
      if (view === 'tv') { const k = (tall ? 0.98 : 1.02) * zoom; pos.set(cx * 0.95, 15.5 * k + high * 0.5, cz + 27 * k); look.set(cx, 0.8 + high, cz - 0.5); }
      else { const k = (tall ? 0.86 : 0.78) * zoom; pos.set(cx - dir * 21 * k, 9.5 * k, cz * 0.86); look.set(cx + dir * 5, 0.8 + high, cz * 0.95); }
      const s = clip.shot; // for the strike, get behind the kicker so that he, the ball and the posts are all in the picture, and stay there until it is in
      if (s && t > s.t0 - 0.5 && t < s.t1 + (clip.close ? 1.1 : 60)) {
        const gx = dir * LEN / 2, sx = s.x - LEN / 2, sz = s.y - WIDE / 2, d = Math.hypot(gx - sx, sz) || 1, u = ease(sat((t - s.t0 - 0.3) / Math.max(0.4, s.t1 - s.t0 - 0.3))), back = Math.max(d + 9 - Math.max(0, d - 13) * u, 15);
        pos.set(gx - (gx - sx) / d * back, 4.6 + d * 0.03, sz / d * back); look.set(gx, 2 + Math.min(ball.position.y, 16) * 0.42, 0);
      }
      ball.scale.setScalar(holder < 0 ? 1.7 : 1); // easier to follow in the air on a small screen
      cam.position.copy(pos); cam.lookAt(look);
      sun.target.position.set(cx, 0, cz); sun.position.set(cx - 22, 46, cz + 24); if (rain.visible) rain.position.set(cx, -((t * 17) % 5), cz);
      R.render(scene, cam);
      const p = holder >= 0 && clip.who[holder]; if (!p) return null;
      V.set(o.men[holder * F] - LEN / 2, 2.35, o.men[holder * F + 1] - WIDE / 2).project(cam); return { name: p.name, no: p.no, x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H };
    },
    info: () => R.info.render,
    dispose() { canvas.removeEventListener('webglcontextlost', lost); free(); scene.traverse(x => { x.geometry?.dispose?.(); x.material?.dispose?.(); x.dispose?.(); }); R.dispose(); R.forceContextLoss?.(); },
  };
}
