// Team sheet, fitness and the weekly club tick.
import { CONFIG } from './config.js?v=20261224140132';
import { ratingFor, legs } from './gen.js?v=20261224140132';

export const BENCH = 11; // a match-day panel of 26: fifteen starters and eleven on the bench
export const available = p => p && !p.inj && !p.ban; // ban: matches still to sit out after a straight red
// A player out of his own line plays a few points below his rating.
export const fit = (p, line) => ratingFor(p, line) - (p.line === line ? 0 : (line === 'GK' || p.line === 'GK') ? 30 : 5);

export function autoPick(W, id) {
  const t = W.teams[id];
  const pool = t.players.map(pid => W.players[pid]).filter(available);
  const used = new Set(); const xi = new Array(CONFIG.slots.length).fill(null);
  // Fill the scarcest lines first: keeper, then midfield, then the rest.
  const order = CONFIG.slots.map((l, i) => i).sort((a, b) => ['GK', 'MF', 'FF', 'FB', 'HB', 'HF'].indexOf(CONFIG.slots[a]) - ['GK', 'MF', 'FF', 'FB', 'HB', 'HF'].indexOf(CONFIG.slots[b]));
  for (const i of order) {
    const line = CONFIG.slots[i];
    let best = null, bv = -1;
    for (const p of pool) { if (used.has(p.id)) continue; const v = fit(p, line) * legs(p); if (v > bv) { bv = v; best = p; } }
    if (best) { xi[i] = best.id; used.add(best.id); }
  }
  const rest = pool.filter(p => !used.has(p.id)).sort((a, b) => ratingFor(b) - ratingFor(a));
  // Keep a spare keeper on the bench if there is one.
  const gk = rest.find(p => p.line === 'GK');
  const bench = (gk ? [gk, ...rest.filter(p => p !== gk)] : rest).slice(0, BENCH).map(p => p.id);
  t.sheet = { xi, bench };
  return t.sheet;
}

export function sheetIssues(W, id) {
  const t = W.teams[id], out = [];
  if (!t.sheet) return ['No team picked'];
  t.sheet.xi.forEach((pid, i) => { const p = W.players[pid]; if (!p) out.push(`No one at ${CONFIG.slotNames[i]}`); else if (p.inj) out.push(`${p.n} is injured`); else if (p.ban) out.push(`${p.n} is suspended`); });
  return out;
}
// Swaps injured or missing players for the best available, keeping the rest of the user's picks.
export function repairSheet(W, id) {
  const t = W.teams[id]; if (!t.sheet) return autoPick(W, id);
  const inTeam = new Set([...t.sheet.xi, ...t.sheet.bench].filter(Boolean));
  const spare = () => t.players.map(pid => W.players[pid]).filter(p => available(p) && !inTeam.has(p.id));
  t.sheet.xi = t.sheet.xi.map((pid, i) => {
    const p = W.players[pid]; if (p && available(p)) return pid;
    const line = CONFIG.slots[i];
    const fromBench = t.sheet.bench.map(b => W.players[b]).filter(available).sort((a, b) => fit(b, line) - fit(a, line))[0];
    const cand = [fromBench, ...spare()].filter(Boolean).sort((a, b) => fit(b, line) - fit(a, line))[0];
    if (!cand) return null;
    t.sheet.bench = t.sheet.bench.filter(b => b !== cand.id); inTeam.add(cand.id);
    return cand.id;
  });
  t.sheet.bench = t.sheet.bench.filter(b => available(W.players[b]));
  for (const p of spare().sort((a, b) => ratingFor(b) - ratingFor(a))) { if (t.sheet.bench.length >= BENCH) break; t.sheet.bench.push(p.id); inTeam.add(p.id); }
  return t.sheet;
}

export function weekTick(W) {
  for (const pid in W.players) {
    const p = W.players[pid];
    if (p.inj > 0) p.inj--;
    p.cond = Math.min(100, p.cond + (9 + p.a.stamina / 20) * (p.cty === W.user && W.uni?.you?.past === 'fitness' ? 1.25 : 1) * (p.nights === W.year ? 0.75 : 1));
    p.form *= 0.8;
  }
}
