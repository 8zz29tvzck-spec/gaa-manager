// Balance check: a greedy bot drafts many teams; report season records.
import football from '../data/football.js';
import hurling from '../data/hurling.js';
import { SLOTS, fit, simulateSeason, teamStrength } from '../rules.js';
for (const [code, rows] of [['football', football], ['hurling', hurling]]) {
  const players = rows.map(r => ({ name: r[0], county: r[1], groups: r[2].split(' '), decades: r[3].split(' ').map(Number), rating: r[4] }));
  const pools = new Map();
  for (const p of players) for (const d of p.decades) { const k = p.county + '|' + d; (pools.get(k) || pools.set(k, []).get(k)).push(p); }
  for (const [k, v] of pools) if (v.length < 4) pools.delete(k);
  const keys = [...pools.keys()];
  for (const style of ['greedy', 'random']) {
    const recs = [], strs = []; let perfect = 0, titles = 0;
    for (let run = 0; run < 400; run++) {
      const team = {};
      while (Object.keys(team).length < 15) {
        const open = SLOTS.filter(s => !team[s.k]);
        const valid = keys.filter(k => pools.get(k).some(p => open.some(s => p.groups.includes(s.g))));
        const k = valid[Math.floor(Math.random() * valid.length)];
        let best = null;
        for (const p of pools.get(k)) for (const s of open) { const f = fit(p, s); if (!f.ok) continue; const v = style === 'greedy' ? p.rating - f.pen : Math.random(); if (!best || v > best.v) best = { v, p, s, pen: f.pen }; }
        team[best.s.k] = { player: best.p, pen: best.pen, spin: k };
      }
      const r = simulateSeason(team, code, Math.floor(Math.random() * 2 ** 32));
      recs.push(r.w); strs.push(r.strength); if (r.l === 0) perfect++; if (r.cups.some(c => c.startsWith('All-Ireland'))) titles++;
    }
    recs.sort((a, b) => a - b); strs.sort((a, b) => a - b);
    console.log(code, style, 'wins median', recs[200], 'p90', recs[360], 'max', recs[399], 'perfect%', perfect / 4, 'AI%', titles / 4, 'str med', strs[200].toFixed(1), 'p90', strs[360].toFixed(1), 'max', strs[399].toFixed(1));
  }
}
