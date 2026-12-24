// Thins the player out to three levels of detail and packs him for the game.
// Usage: node mesh.mjs <body.json from body.py> <out.bin> <folder that has node_modules/meshoptimizer>
import { readFileSync, writeFileSync } from 'fs';
import { createRequire } from 'module';
const [, , IN, OUT, LIB] = process.argv, { MeshoptSimplifier: S } = await import(createRequire(LIB + '/x.js').resolve('meshoptimizer'));
await S.ready; const D = JSON.parse(readFileSync(IN)), B = D.bones.length, KIND = ['skin', 'shirt', 'shorts', 'sock', 'boot', 'hair', 'eye'], LEVELS = [[14500, 0.004], [5200, 0.012], [1500, 0.05]];
const total = D.parts.reduce((s, p) => s + p.t.length / 3 * p.lod ** 0, 0), chunks = [], heads = [];
// How much sky each point sees (armpits, collars and hems are darker), from short rays through a grid of 8 mm cells
const CELL = 0.008, grid = new Set(), cell = (x, y, z) => (Math.round((x + 1) / CELL) * 1024 + Math.round((y + 0.2) / CELL)) * 1024 + Math.round((z + 1) / CELL), rays = Array.from({ length: 56 }, (_, i) => { const y = 1 - (i + 0.5) / 28, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
for (const p of D.parts) for (let i = 0; i < p.t.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => p.p.slice(p.t[i + k] * 3, p.t[i + k] * 3 + 3)), n = Math.ceil(Math.max(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])) / CELL * 1.5) + 1; for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) { const f = u / n, g = v / n, h = 1 - f - g; grid.add(cell(a[0] * h + b[0] * f + c[0] * g, a[1] * h + b[1] * f + c[1] * g, a[2] * h + b[2] * f + c[2] * g)); } }
for (const p of D.parts) { p.ao = []; for (let i = 0; i < p.p.length; i += 3) { let open = 0, all = 0; const n = p.n.slice(i, i + 3), o = [0, 1, 2].map(k => p.p[i + k] + n[k] * 0.02); for (const r of rays) { const w = r[0] * n[0] + r[1] * n[1] + r[2] * n[2]; if (w < 0.15) continue; all += w; let hit = 0; for (let s = 1; s < 26 && !hit; s++) if (grid.has(cell(o[0] + r[0] * s * CELL, o[1] + r[1] * s * CELL, o[2] + r[2] * s * CELL))) hit = 1 - s / 32; open += w * (1 - hit); } p.ao.push(open / all); } }
for (const [goal, slack] of LEVELS) {
  const P = [], N = [], K = [], AO = [], BI = [], BW = [], BU = [], I = [];
  for (const p of D.parts) {
    const pos = new Float32Array(p.p), nor = new Float32Array(p.n), n = pos.length / 3, share = Math.max(goal > 9000 ? 40 : goal > 4000 ? 24 : 8, Math.round(goal * (p.t.length / 3) / total * (p.kind === 'boot' ? 2.2 : p.kind === 'shirt' ? 1.15 : p.kind === 'eye' ? 0.6 : 1)));
    // faces and hands keep more of their points than arms and legs: weigh the rest down
    const [ix] = S.simplifyWithAttributes(new Uint32Array(p.t), pos, 3, nor, 3, [0.35, 0.35, 0.35], null, Math.min(p.t.length, share * 3), slack, goal < 2000 ? ['Permissive'] : []), map = new Map();
    for (const v of ix) { if (!map.has(v)) { map.set(v, P.length / 3); P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); N.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]); BU.push(p.b[v * 3], p.b[v * 3 + 1], p.b[v * 3 + 2]); K.push(KIND.indexOf(p.kind)); AO.push(Math.round(p.ao[v] * 255), Math.round(p.d[v] * 255));
      const w = p.w.slice(v * B, v * B + B).map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = w.reduce((a, b) => a + b[0], 0) || 1, q = w.map(x => Math.round(x[0] / s * 255)); q[0] += 255 - q.reduce((a, b) => a + b, 0); BI.push(...w.map(x => x[1])); BW.push(...q); } I.push(map.get(v)); }
    if (goal > 9000) console.log(p.kind, p.t.length / 3, '->', ix.length / 3, n);
  }
  const n = P.length / 3; if (n > 65535) throw 1; heads.push([n, I.length]);
  chunks.push(new Uint16Array(P.map(v => Math.round((v + 1) / 3 * 65535))), new Int8Array(N.map(v => Math.round(v * 127))), new Int8Array(BU.map(v => Math.max(-127, Math.min(127, Math.round(v / 0.08 * 127))))), new Uint8Array(K), new Uint8Array(AO), new Uint8Array(BI), new Uint8Array(BW), new Uint16Array(I)); console.log('level', n, I.length / 3);
}
const pad = b => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, ' ')]), head = pad(Buffer.from(JSON.stringify({ bones: D.bones, parent: D.parent, joints: D.joints, tips: D.tips, eyes: D.eyes, levels: heads }))), len = Buffer.alloc(4); len.writeUInt32LE(head.length);
writeFileSync(OUT, Buffer.concat([len, head, ...chunks.map(c => pad(Buffer.from(c.buffer)))])); console.log((readFileSync(OUT).length / 1024).toFixed(0) + ' KB');
