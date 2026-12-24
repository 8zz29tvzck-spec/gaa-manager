// The 3D highlight view. three.js loads only when this file does, the first time 3D is used.
import * as T from './vendor/three-2.mjs';
import { HZ, LEN, WIDE, MEN, REF, F, ST, sampler } from './highlights.js?v=20261224172930';
import { createPlayers, createArms } from './body3d.js?v=20261224172930';
import { paintField, APRON } from './pitch2d.js?v=20261224172930';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => u * u * (3 - 2 * u), sat = v => clamp(v, 0, 1), HL = LEN / 2, HW = WIDE / 2, BR = 0.108; // half the pitch, and the ball
function crowdTex(cols) { // rows of people: shoulders, heads, a few scarves and arms in the air, darker towards the feet of the row behind
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#15171d'; g.fillRect(0, 0, 1024, 512);
  const mix = [...cols, ...cols, '#d8d3c8', '#3b4250', '#5d4238', '#8f9aa6', '#1b1d22', '#2b3a55', '#6c6f76'], R = Math.random, faces = ['#c99a78', '#8a5a40', '#e0b797', '#a87455', '#6b4632'], hair = ['#1c1613', '#3a2a20', '#6b4a2c', '#111', '#8a6a42'];
  for (let y = 0; y < 16; y++) { g.fillStyle = '#23262e'; g.fillRect(0, y * 32 + 27, 1024, 5); for (let x = 0; x < 48; x++) {
    if (R() < 0.07) continue; const px = x * 21.3 + 10 + R() * 5 - 2.5, py = y * 32 + 13 + R() * 3, shirt = mix[Math.floor(R() * mix.length)], face = faces[Math.floor(R() * 5)];
    if (R() < 0.12) { g.strokeStyle = shirt; g.lineWidth = 4; g.beginPath(); g.moveTo(px - 6, py + 9); g.lineTo(px - 9, py - 5); g.moveTo(px + 6, py + 9); g.lineTo(px + 9, py - 5); g.stroke(); }
    g.fillStyle = shirt; g.beginPath(); g.moveTo(px - 9, py + 18); g.quadraticCurveTo(px - 9, py + 5, px, py + 5); g.quadraticCurveTo(px + 9, py + 5, px + 9, py + 18); g.fill(); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(px - 9, py + 12, 18, 6); if (R() < 0.15) { g.fillStyle = cols[Math.floor(R() * cols.length)]; g.fillRect(px - 5, py + 4, 10, 4); }
    g.fillStyle = face; g.beginPath(); g.ellipse(px, py, 4.8, 5.8, 0, 0, 7); g.fill(); g.fillStyle = R() < 0.2 ? cols[Math.floor(R() * cols.length)] : hair[Math.floor(R() * 5)]; g.beginPath(); g.ellipse(px, py - 2.6, 5.1, 3.7, 0, Math.PI, 7); g.fill();
  } }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = 1000; t.anisotropy = 8; return t; // 1000 = repeat
}
function tex(w, h, paint) { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
const turfTex = () => { const t = tex(256, 256, g => { for (let i = 0; i < 5200; i++) { const d = Math.random(); g.strokeStyle = d < 0.5 ? `rgba(12,40,16,${0.1 + d * 0.5})` : `rgba(150,205,120,${(d - 0.45) * 0.42})`; const x = Math.random() * 256, y = Math.random() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 5 - 2.5, y - 3 - Math.random() * 6); g.stroke(); } }); t.wrapS = t.wrapT = 1000; t.repeat.set(88, 56); t.anisotropy = 8; return t; };
const skyTex = () => tex(8, 256, g => { const k = g.createLinearGradient(0, 0, 0, 256); k.addColorStop(0, '#070d1f'); k.addColorStop(0.55, '#14254a'); k.addColorStop(0.85, '#3a4f7d'); k.addColorStop(1, '#6d7da0'); g.fillStyle = k; g.fillRect(0, 0, 8, 256); });
const lampTex = () => tex(208, 128, g => { g.fillStyle = '#141a28'; g.fillRect(34, 24, 140, 80); for (let y = 0; y < 4; y++) for (let x = 0; x < 7; x++) { const X = 44 + x * 20, Y = 34 + y * 20, k = g.createRadialGradient(X, Y, 1, X, Y, 26); k.addColorStop(0, 'rgba(255,252,235,1)'); k.addColorStop(0.3, 'rgba(255,246,215,.75)'); k.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = k; g.fillRect(X - 26, Y - 26, 52, 52); } });
const ballTex = () => tex(512, 256, g => { // a white football: panels in threes, dark seams, a little grip
  g.fillStyle = '#f6f4ec'; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(60,60,60,.07)'; for (let y = 6; y < 256; y += 7) for (let x = (y % 2) * 3; x < 512; x += 7) g.fillRect(x, y, 2, 2);
  g.strokeStyle = '#2c2c30'; g.lineWidth = 5; for (const y of [64, 192]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); } for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(i * 128 + 32, 64); g.lineTo(i * 128 + 32, 192); g.moveTo(i * 128 + 96, 64); g.lineTo(i * 128 + 96, 192); g.stroke(); g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 64); g.moveTo(i * 128 + 64, 192); g.lineTo(i * 128 + 64, 256); g.stroke(); }
  g.fillStyle = '#1f7a45'; for (const x of [64, 320]) g.fillRect(x - 18, 112, 36, 32); });
function boardTex(home, name) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 32; const g = c.getContext('2d');
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? home.trim : home.body; g.fillRect(i * 256, 0, 256, 32); g.fillStyle = i % 2 ? home.body : home.ink; g.font = '800 23px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i % 2 ? 'GAA MANAGER' : name.toUpperCase(), i * 256 + 128, 17); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = 1000; t.repeat.set(3, 1); return t;
}

export function create3D(canvas, { onLost } = {}) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  R.outputColorSpace = T.SRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const lost = e => { e.preventDefault(); onLost?.(); }; canvas.addEventListener('webglcontextlost', lost);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.08, 330); scene.add(cam);
  const hemi = new T.HemisphereLight('#e8f0ff', '#47603f', 1.7), sun = new T.DirectionalLight('#fff4e0', 2.3);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 10, far: 110 }); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.03;
  const rim = new T.DirectionalLight('#a9c6ff', 0.9); rim.position.set(20, 22, -40); scene.add(hemi, sun, sun.target, rim);
  const M = new T.Matrix4(), V = new T.Vector3(), V2 = new T.Vector3();
  const lam = (o = {}) => new T.MeshLambertMaterial(o), squad = createPlayers(scene);

  const ballGeo = new T.SphereGeometry(BR, 22, 16); const ballMap = ballTex(), ball = new T.Mesh(ballGeo, lam({ map: ballMap })); ball.castShadow = true; scene.add(ball);
  const flight = { t: null, from: -1, cut: 0, x: 0, y: 0, z: 0, two: false, off: new T.Vector3() }, QA = new T.Quaternion();

  // your own arms, seen only when you look through a player's eyes, and the ball between your hands
  const arms = new T.Object3D(), mine = new T.Object3D(); cam.add(arms); arms.visible = false; const reachers = createArms(arms), shell = new T.Mesh(new T.SphereGeometry(1, 28, 20), new T.MeshStandardMaterial({ map: ballMap, roughness: 0.62, transparent: true })); shell.scale.setScalar(BR); shell.renderOrder = 10; shell.frustumCulled = false; mine.add(shell); arms.add(mine);
  // both are drawn last, over a fresh depth buffer, so the ground and other players never cut through them
  const wipe = new T.Mesh(new T.PlaneGeometry(0.001, 0.001), new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthTest: false, depthWrite: false })); wipe.renderOrder = 9; wipe.frustumCulled = false; wipe.position.z = -1; wipe.onBeforeRender = r => r.clearDepth(); arms.add(wipe);

  // the ground
  const field = new T.Mesh(new T.PlaneGeometry(LEN + APRON * 2, WIDE + APRON * 2), lam()); field.rotation.x = -Math.PI / 2; field.receiveShadow = true; scene.add(field);
  const turf = new T.Mesh(new T.PlaneGeometry(LEN + APRON * 2, WIDE + APRON * 2), lam({ map: turfTex(), transparent: true, depthWrite: false })); turf.rotation.x = -Math.PI / 2; turf.position.y = 0.012; scene.add(turf); // blades of grass, only worth drawing from head height
  const sky = new T.Mesh(new T.SphereGeometry(290, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new T.MeshBasicMaterial({ map: skyTex(), side: T.BackSide, fog: false })); scene.add(sky);
  const towers = new T.Object3D(); scene.add(towers); const lampMat = new T.MeshBasicMaterial({ map: lampTex(), fog: false, transparent: true, side: T.DoubleSide }), mastMat = new T.MeshBasicMaterial({ color: '#0d1220', fog: false });
  for (const x of [-92, -32, 32, 92]) for (const z of [-76, 76]) { const m = new T.Mesh(new T.CylinderGeometry(0.4, 0.6, 38, 6), mastMat), l = new T.Mesh(new T.PlaneGeometry(13, 8), lampMat); m.position.set(x, 19, z); l.position.set(x, 38, z * 0.98); l.lookAt(0, 6, 0); towers.add(m, l); }
  for (const z of [-26, 26]) for (const x of [-114, 114]) { const m = new T.Mesh(new T.CylinderGeometry(0.4, 0.6, 38, 6), mastMat), l = new T.Mesh(new T.PlaneGeometry(13, 8), lampMat); m.position.set(x, 19, z); l.position.set(x * 0.98, 38, z); l.lookAt(0, 6, 0); towers.add(m, l); }
  const verge = new T.Mesh(new T.PlaneGeometry(520, 520), lam({ color: '#27472c' })); verge.rotation.x = -Math.PI / 2; verge.position.y = -0.05; scene.add(verge);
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
    s.position.set(0, 9.9, -dist - 9.5); const h = new T.Object3D(); h.rotation.y = yaw; h.add(s);
    const b = new T.Mesh(new T.PlaneGeometry(len - 6, 0.95), boardMat); b.position.set(0, 0.5, -dist + 3); h.add(b);
    const wall = new T.Mesh(new T.PlaneGeometry(len, 2.2), wallMat); wall.position.set(0, 0.9, -dist + 1.4); h.add(wall); scene.add(h);
  };
  stand(172, 0, HW + 8); stand(172, Math.PI, HW + 8); stand(108, Math.PI / 2, HL + 12); stand(108, -Math.PI / 2, HL + 12);
  const flag = new T.Mesh(new T.PlaneGeometry(0.75, 0.55), new T.MeshBasicMaterial({ side: T.DoubleSide })); flag.visible = false; scene.add(flag);
  const rainGeo = new T.BufferGeometry(), drops = new Float32Array(500 * 6); for (let i = 0; i < 500; i++) { const x = Math.random() * 50 - 25, y = Math.random() * 16, z = Math.random() * 50 - 25; drops.set([x, y, z, x + 0.05, y + 0.55, z], i * 6); }
  rainGeo.setAttribute('position', new T.BufferAttribute(drops, 3)); const rain = new T.LineSegments(rainGeo, new T.LineBasicMaterial({ color: '#cfdcea', transparent: true, opacity: 0.32 })); rain.frustumCulled = false; scene.add(rain);

  let clip, at, clock = 0, feel = { t: null, cut: 0, has: false, hug: 0, low: 0, swing: 0, show: 0, near: 0, catch: 0 }, W = 1, H = 1, view = 'tv', tryAt = Infinity, dir = 1; const pos = new T.Vector3(), look = new T.Vector3(), owned = [];
  // in someone's hands, or out on his toe when the clip says so. A catch slides into place rather than jumping there
  function inHands(m, o) {
    squad.ballAt(m, V); const low = (o.tap || o.ball[2] < 0.98) && ![ST.DOWN, ST.UP, ST.DIVE, ST.JUMP].includes(m.st); if (low) V.set(o.ball[0] - HL, Math.max(BR, o.ball[2]), o.ball[1] - HW);
    const dt = flight.t === null ? 1 : Math.max(0, clock - flight.t); if (flight.from !== m.i || flight.two !== low) { flight.off.copy(ball.position).sub(V); if (flight.off.length() > 1.6 || flight.t === null) flight.off.set(0, 0, 0); flight.two = low; }
    flight.off.multiplyScalar(Math.exp(-dt * 16)); V.add(flight.off); if (V.y < BR) V.y = BR; ball.position.copy(V); if (low) { QA.setFromAxisAngle(V2.set(Math.sin(m.h), 0, -Math.cos(m.h)), dt * 9); ball.quaternion.premultiply(QA); }
  }
  function loose(o, now) { // in the air or along the grass, always turning the way it is going
    let dt = flight.t === null ? 0 : now - flight.t; const x = o.ball[0] - HL, y = Math.max(BR, o.ball[2]), z = o.ball[1] - HW, px = ball.position.x, py = ball.position.y, pz = ball.position.z;
    if (flight.from >= 0 || flight.t === null || o.cut !== flight.cut) { flight.cut = o.cut; flight.off.set(px - x, py - y, pz - z); if (flight.t === null || flight.off.length() > 1.6) flight.off.set(0, 0, 0); }
    flight.off.multiplyScalar(Math.exp(-Math.max(0, dt) * 12)); ball.position.set(x + flight.off.x, y + flight.off.y, z + flight.off.z); if (!(dt > 0) || dt > 0.3) return;
    const vx = (x - flight.x) / dt, vz = (z - flight.z) / dt, flat = Math.hypot(vx, vz); if (flat > 0.4 && flat < 60) { QA.setFromAxisAngle(V.set(vz / flat, 0, -vx / flat), dt * (y < 0.35 ? flat / BR : -11)); ball.quaternion.premultiply(QA); } // backspin off the boot, rolling on the ground
  }
  // how much of the next moments the ball spends in the air: close in on a man running with it, back off for a pass
  function air(t) { const c = clip, i = t * HZ, w = Math.round(HZ * 0.9); let n = 0; for (let j = Math.ceil(i - w); j <= i + w; j++) if (c.ball[clamp(j, 0, c.n - 1) * 4 + 3] < 0) n += 1 - Math.abs(j - i) / (w + 1); return ease(sat(n / (w * 0.45))); }
  const free = () => { for (const t of owned.splice(0)) t.dispose(); };
  // Through a player's eyes. clip.pov: { me, look: [x, y, height], hands, eye, roll, pins } (made by pov.js)
  function eyes(t, o) {
    const v = clip.pov, q = v.me * F, x = o.men[q] - HL, z = o.men[q + 1] - HW, run = sat(o.men[q + 3] / 6), step = o.men[q + 6] / 1.45 * Math.PI, bob = Math.sin(step * 2) * 0.035 * run;
    look.set(v.look[0] - HL, v.look[2] ?? 1.4, v.look[1] - HW);
    pos.set(x, (v.eye ?? 1.68) + bob, z); if (pos.y < 0.2) pos.y = 0.2;
    const wide = Math.min(74, Math.max(46, 2 * Math.atan(Math.tan((v.wide || 66) * Math.PI / 360) * H / W) * 180 / Math.PI)) * (1 - 0.42 * ease(Math.min(1, v.zoom || 0)) - 0.24 * ease(clamp((v.zoom || 0) - 1, 0, 1))); if (Math.abs(cam.fov - wide) > 0.01) { cam.fov = wide; cam.updateProjectionMatrix(); }
    cam.position.copy(pos); cam.lookAt(look); cam.rotateZ(Math.sin(step) * 0.008 * run + (v.roll || 0));
    const tap = o.ball[3] === v.me && o.tap, has = v.hands === 'ball' && !tap, up = v.hands === 'up', hug = v.arms === 'hug', low = v.arms === 'ground', dt = feel.t === null || (v.cut || 0) !== feel.cut ? 1 : clamp((v.t || 0) - feel.t, 0, 0.1), go = (k, to, rate) => { feel[k] += (to - feel[k]) * (1 - Math.exp(-dt * rate)); }; feel.t = v.t || 0; feel.cut = v.cut || 0;
    if (has && !feel.has) feel.catch = 1; feel.has = has; feel.catch *= Math.exp(-dt * 9); go('hug', hug ? 1 : 0, 12); go('low', low ? 1 : 0, 9); go('swing', v.swing || 0, 26); go('show', has || ((v.hands || hug) && !(v.zoom > 0.12)) ? 1 : 0, 9); const c3 = o.ball[3] < 0 ? Math.hypot(o.ball[0] - HL - x, o.ball[1] - HW - z) : 9; go('near', !has && !tap && v.hands === 'open' && c3 < 5 ? 1 - c3 / 5 : 0, 12);
    arms.visible = feel.show > 0.03; if (arms.visible) {
      const k = Math.tan(cam.fov * Math.PI / 360), stepX = Math.sin(step) * 0.014 * run, H1 = feel.hug, G = feel.low, sw = feel.swing; mine.visible = has;
      const y0 = (up ? (W > H ? -0.55 : -0.2) : W > H ? -0.72 : -0.43) * k * (has ? 1 : 0.95), y = y0 + bob * 0.5 + (v.lift || 0) - (1 - feel.show) * 0.35 + feel.near * 0.05 - feel.catch * 0.045;
      arms.position.set(stepX + (has ? -sw * 0.15 : sw * 0.16), y + (has ? -H1 * 0.035 + G * 0.05 : H1 * 0.05), -0.52 + (has ? H1 * 0.05 + feel.catch * 0.05 - G * 0.16 : -H1 * 0.1 - Math.abs(sw) * 0.09));
      arms.rotation.set((has ? -0.5 - G * 0.55 : up ? 0.5 : -0.2 - feel.near * 0.15), (has ? sw * 0.5 : -sw * 0.35), has ? stepX * 3.5 + sw * 0.35 : -sw * 0.2);
      const w = Math.min(0.2, k * W / H * 0.52 * 0.62) * (1 - feel.near * 0.35 - H1 * 0.15), c = 0.2 + feel.catch * 0.05;
      reachers.mesh.rotation.x = has ? G * 0.8 : 0;
      if (has) reachers.set([-0.113, -0.004, 0.02, 0.3, 0.55, -0.85, 1, 0.05, 0.42, c + 0.12, -0.6], [0.113, -0.004, 0.02, -0.3, 0.55, -0.85, -1, 0.05, 0.42, c + 0.12, -0.6]);
      else reachers.set([-w, stepX * 0.6, 0, 0.18 + H1 * 0.5, up ? 0.95 : 0.62, up ? -0.2 : -0.75, 0.55, up ? 0.1 : 0.35, up ? -0.9 : -0.5, 0.14 + H1 * 0.2, 0.3], [w, -stepX * 0.6, 0, -0.18 - H1 * 0.5, up ? 0.95 : 0.62, up ? -0.2 : -0.75, -0.55, up ? 0.1 : 0.35, up ? -0.9 : -0.5, 0.14 + H1 * 0.2, 0.3]);
    }
    sun.target.position.set(x + 8, 0, z); sun.position.set(x - 14, 46, z + 24); if (rain.visible) rain.position.set(x, -((t * 17) % 5), z);
    ball.visible = o.ball[3] !== v.me || !!tap; // yours is drawn in your hands
    if (o.ball[3] < 0) ball.scale.setScalar(Math.min(2.4, Math.max(1, ball.position.distanceTo(pos) / 11))); // a ball a long way off stays big enough to follow
    cam.updateMatrixWorld(true); R.render(scene, cam);
    return (v.pins || []).map(p => { V.set(p[0] - HL, p[2], p[1] - HW).project(cam); return { x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H, on: V.z < 1 }; });
  }
  return {
    kind: '3d',
    get view() { return view; }, set view(v) { view = v; },
    load(c, k, names) {
      free(); clip = c; at = sampler(c); dir = c.dir || 1; tryAt = c.marks.find(m => m.kind === 'score' && m.kind2 === 'goal')?.t ?? Infinity; flag.material.color.set(c.flag || '#ffffff');
      const own = t => { owned.push(t); return t; };
      const f = own(new T.CanvasTexture(paintField(11, c.wet, c.arcEnd))); f.colorSpace = T.SRGBColorSpace; f.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); field.material.map = f; field.material.needsUpdate = true;
      crowdMat.map = own(crowdTex([k[0].body, k[0].trim, k[0].body, k[1].body])); crowdMat.color.set(c.wet ? '#7d8594' : '#a5a6ad'); crowdMat.needsUpdate = true;
      boardMat.map = own(boardTex(k[0], names[0])); boardMat.needsUpdate = true;
      const sky = c.wet ? '#39424f' : '#16233f'; R.setClearColor(sky); scene.fog = new T.Fog(sky, 115, 285); hemi.intensity = c.wet ? 1.35 : 1.4; sun.intensity = c.wet ? 1.5 : 2.7; rim.intensity = c.wet ? 0.9 : 1.1; rain.visible = !!c.wet;
      const kitOf = i => { const w = c.who[i], q = w && k[w.side]; return !w || !q ? (i === REF ? { body: '#151515', trim: '#8a8a8a', shorts: '#151515', no: 0 } : { body: '#f4f4f4', trim: '#f4f4f4', shorts: '#e9e9e6', no: 0 }) : { body: w.gk ? q.gk : q.body, trim: w.gk ? q.gk : q.trim, shorts: '#f7f7f5', ink: w.gk ? q.gkInk : q.ink, no: w.no }; }; // umpires in their white coats
      squad.colours(kitOf); if (c.pov) reachers.colour(kitOf(c.pov.me)); flight.t = null; feel.t = null;
    },
    resize(w, h, r) { W = w; H = h; R.setPixelRatio(r); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 50 : 36; cam.updateProjectionMatrix(); },
    draw(t) {
      flag.visible = false; const o = at(t), holder = o.ball[3], pv = clip.pov; if (pv && clip.flag) flag.material.color.set(clip.flag); const now = pv ? pv.t || 0 : t; if (!pv) arms.visible = false;
      if (pv) { o.cut = pv.cut || 0; if (pv.boot > 0) { const q = pv.me * F; o.men[q + 2] = pv.kickYaw; o.men[q + 4] = ST.KICK; o.men[q + 5] = pv.boot * 0.62; } }
      clock = now; squad.camera(cam, H); squad.draw(o, now, clip, { calm: !!pv?.calm, self: pv ? pv.me : -1, legs: !!pv && (pv.eye ?? 1.7) > 1.35, each: (i, m) => {
        if (m && holder === i) inHands(m, o); if (m && m.st === ST.FLAG) { flag.visible = true; squad.at(m, 'handR', 0, 0.1, 0, V); flag.position.set(V.x, V.y + 0.32, V.z); flag.rotation.y = Math.sin(t * 9) * 0.5; }
      } });
      if (holder < 0) loose(o, now); flight.t = now; flight.from = holder; flight.x = o.ball[0] - HL; flight.y = Math.max(BR, o.ball[2]); flight.z = o.ball[1] - HW;
      ball.scale.setScalar(1); ball.visible = true; if (clip.pov) return eyes(t, o);
      // camera
      const cx = o.cam[0] - HL, cz = o.cam[1] - HW, tall = W < H, zoom = 1 - 0.34 * ease(sat((t - tryAt) / 1.6)), high = Math.max(0, ball.position.y - 5) * 0.22;
      if (view === 'tv') { const up = air(t), k = (tall ? 0.46 + up * 0.28 : 0.56 + up * 0.28) * zoom; pos.set(cx * 0.97, 14 * k + 1 + high * 0.5, cz + 27 * k); look.set(cx, 0.8 + high, cz - 0.5); }
      else { const k = (tall ? 0.86 : 0.78) * zoom; pos.set(cx - dir * 21 * k, 9.5 * k, cz * 0.86); look.set(cx + dir * 5, 0.8 + high, cz * 0.95); }
      const s = clip.shot; // for the strike, get behind the kicker so that he, the ball and the posts are all in the picture, and stay there until it is in
      if (s && t > s.t0 - 0.5 && t < s.t1 + (clip.close ? 1.1 : 60)) {
        const gx = dir * HL, sx = s.x - HL, sz = s.y - HW, d = Math.hypot(gx - sx, sz) || 1, u = ease(sat((t - s.t0 - 0.3) / Math.max(0.4, s.t1 - s.t0 - 0.3))), back = Math.max(d + 9 - Math.max(0, d - 13) * u, 15);
        pos.set(gx - (gx - sx) / d * back, 4.6 + d * 0.03, sz / d * back); look.set(gx, 2 + Math.min(ball.position.y, 16) * 0.42, 0);
      }
      if (holder < 0) ball.scale.setScalar(clamp(ball.position.distanceTo(pos) / 17, 1, 1.9)); // easier to follow in the air on a small screen
      cam.position.copy(pos); cam.lookAt(look);
      sun.target.position.set(cx, 0, cz); sun.position.set(cx - 22, 46, cz + 24); if (rain.visible) rain.position.set(cx, -((t * 17) % 5), cz);
      R.render(scene, cam);
      const p = holder >= 0 && clip.who[holder]; if (!p) return null;
      V.set(o.men[holder * F] - HL, 2.35, o.men[holder * F + 1] - HW).project(cam); return { name: p.name, no: p.no, x: (V.x + 1) / 2 * W, y: (1 - V.y) / 2 * H };
    },
    calm(r) { R.shadowMap.enabled = false; sun.castShadow = false; R.setPixelRatio(r); R.setSize(W, H, false); }, // a slower phone: fewer pixels, no shadows
    info: () => R.info.render,
    dispose() { canvas.removeEventListener('webglcontextlost', lost); free(); scene.traverse(x => { x.geometry?.dispose?.(); x.material?.dispose?.(); x.dispose?.(); }); R.dispose(); R.forceContextLoss?.(); },
  };
}
