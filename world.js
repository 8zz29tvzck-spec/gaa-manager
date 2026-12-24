// The world object W is the only game state. Built from a seed: the same seed gives the same players and draws.
import { close as closeBook } from './yearbook.js?v=20261224162615';
import * as CO from './coach.js?v=20261224162615';
import * as BK from './records.js?v=20261224162615';
import { CONFIG, applySport } from './config.js?v=20261224162615';
import { rng, hash } from './rng.js?v=20261224162615';
import { COUNTIES, DIVISIONS_2027, TAILTEANN_HOLDER_2026, HONOURS_2026 } from './data/counties.js?v=20261224162615';
import { PANELS } from './data/panels.js?v=20261224162615';
import { HURLING_TEAMS, HDIVISIONS_2027, HHONOURS_2026 } from './data/hurling.js?v=20261224162615';
import { HPANELS } from './data/hpanels.js?v=20261224162615';
import { makeSquad, resetIds, getNextId, youth, ratingFor } from './gen.js?v=20261224162615';
import { setupSeason, table, hurlingMoves } from './season.js?v=20261224162615';
import { autoPick } from './club.js?v=20261224162615';
import { defaultTactics } from './engine.js?v=20261224162615';
import { newSeason } from './universe.js?v=20261224162615';
import { developPlayer } from './dev.js?v=20261224162615';

// The teams, divisions, panels and 2026 honours for each sport. Hurling teams borrow names and colours from the football list.
export function sportData(sport) {
  if (sport !== 'hurling') return { teams: COUNTIES, divs: DIVISIONS_2027, panels: PANELS, honours: HONOURS_2026 };
  const teams = HURLING_TEAMS.map(h => { const f = COUNTIES.find(c => c.id === h.id) || {}; return { short: h.id, colours: ['#666666', '#ffffff'], ...f, ...h }; });
  return { teams, divs: HDIVISIONS_2027, panels: HPANELS, honours: HHONOURS_2026 };
}

export function buildWorld(seed = 'gaa', userCty = null, sport = 'football') {
  applySport(sport);
  resetIds(1);
  const D = sportData(CONFIG.sport);
  const r = rng(CONFIG.sport === 'hurling' ? hash('world', seed, 'hurling') : hash('world', seed));
  const W = {
    e: CONFIG.version, sport: CONFIG.sport, seed: String(seed), year: CONFIG.startYear, wk: 0, user: userCty, teams: {}, players: {},
    fx: [], nextFx: 1, comps: { NFL: { divs: D.divs.map(d => d.slice()) } }, tcHolder: CONFIG.sport === 'hurling' ? null : TAILTEANN_HOLDER_2026,
    news: [], hist: [{ year: 2026, ...D.honours }], log: [], tactics: {}, auto: true,
  };
  if (CONFIG.sport === 'hurling') W.hprov = Object.fromEntries(D.teams.map(t => [t.id, t.prov]));
  for (const c of D.teams) {
    const div = D.divs.findIndex(d => d.includes(c.id)) + 1 || null;
    const t = { ...c, div, players: [] };
    W.teams[c.id] = t;
    // A sub-stream per county: changing one county's data doesn't reshuffle the rest.
    for (const p of makeSquad(r.fork(c.id), c.id, c.rep, D.panels[c.id])) { W.players[p.id] = p; t.players.push(p.id); }
    W.tactics[c.id] = defaultTactics();
  }
  W.pid = getNextId();
  setupSeason(W);
  for (const id in W.teams) {
    autoPick(W, id);
    // Counties with a real panel start with the fifteen they last named, in those positions.
    if (D.panels[id] && D.panels[id].xv.length) { const t = W.teams[id]; const xi = t.players.slice(0, 15); t.sheet.xi = xi; t.sheet.bench = t.players.filter(p => !xi.includes(p)).map(p => W.players[p]).filter(p => !p.inj).sort((a, b) => (b.line === 'GK') - (a.line === 'GK') || ratingFor(b) - ratingFor(a)).slice(0, 11).map(p => p.id); }
  }
  return W;
}

export const squadOf = (W, id) => W.teams[id].players.map(pid => W.players[pid]);
export function teamRating(W, id) {
  const t = W.teams[id]; if (!t.sheet) autoPick(W, id);
  const xi = t.sheet.xi.map(pid => W.players[pid]);
  return Math.round(xi.reduce((s, p, i) => s + ratingFor(p, CONFIG.slots[i]), 0) / xi.length);
}

// End of season: honours, promotion and relegation, ageing and development, retirements and new players.
export function advanceYear(W) {
  closeBook(W);
  const r = rng(hash(W.seed, 'year', W.year));
  const prov = Object.fromEntries(Object.entries(W.comps.PROV).map(([k, v]) => [k, v.champ]));
  const nflF = W.fx.find(f => f.comp === 'NFL' && f.grp === 'D1' && f.stage === 'F');
  const was = W.user && W.uni ? squadOf(W, W.user) : [];
  W.hist.push({ year: W.year, u: W.user, SFC: W.comps.SFC.champ, NFL: nflF?.res?.win || null, TC: W.comps.TC.champ, ...prov });
  W.tcHolder = W.comps.TC.champ;
  if (W.sport === 'hurling') { const mv = hurlingMoves(W); if (mv) W.news.unshift({ y: W.year, wk: W.wk, kind: 'honour', text: `${W.teams[mv.up].name} go up to the Leinster SHC; ${W.teams[mv.down].name} drop to the Joe McDonagh Cup.` }); }
  // Top two up, bottom two down, between each pair of divisions.
  const tabs = W.comps.NFL.divs.map((_, i) => table(W, `D${i + 1}`).map(x => x.id));
  const nd = tabs.map(t => t.slice());
  for (let i = 0; i < tabs.length - 1; i++) {
    const down = tabs[i].slice(-2), up = tabs[i + 1].slice(0, 2);
    nd[i] = nd[i].filter(x => !down.includes(x)).concat(up);
    nd[i + 1] = nd[i + 1].filter(x => !up.includes(x)).concat(down);
  }
  W.comps.NFL.divs = nd.map((d, i) => { const s = d.slice(); for (let k = s.length - 1; k > 0; k--) { const j = Math.floor(r.next() * (k + 1)); [s[k], s[j]] = [s[j], s[k]]; } return s; });
  W.comps.NFL.divs.forEach((d, i) => d.forEach(id => { W.teams[id].div = i + 1; }));
  // Players.
  for (const id in W.teams) {
    const t = W.teams[id], keep = [];
    for (const pid of t.players) {
      const p = W.players[pid];
      p.age++;
      developPlayer(r.fork(`d${pid}`), p, id === W.user && W.uni?.you?.past === 'teacher' && p.age <= 23 ? 1.4 : 1 + (id === W.user ? CO.has(W, p.age <= 23 ? 'youth' : p.age <= 28 ? 'late' : '') || 0 : 0));
      const quit = p.age >= CONFIG.dev.retire ? r.chance(0.5 + (p.age - CONFIG.dev.retire) * 0.2) : p.age >= 31 && r.chance(0.08);
      if (quit) { delete W.players[pid]; continue; }
      p.inj = 0; delete p.ban; p.cond = 100; p.form = 0; p.sc = { g: 0, p: 0, t: 0, apps: 0 };
      keep.push(pid);
    }
    t.players = keep;
    resetIds(W.pid);
    const yr = r.fork(`y${id}`);
    while (t.players.length < CONFIG.squad.size) { const p = youth(yr, id, t.rep); W.players[p.id] = p; t.players.push(p.id); }
    W.pid = getNextId();
  }
  for (const p of Object.values(W.players)) if (p.out) { p.age++; p.sc = { g: 0, p: 0, t: 0, apps: 0 }; } // away from any panel for the year
  W.year++; W.wk = 0;
  setupSeason(W);
  for (const id in W.teams) autoPick(W, id);
  // Winter: managers change, players come back changed, a new season theme. Returns what you hear about it.
  const heard = W.uni ? newSeason(W) : [];
  for (const id in W.teams) autoPick(W, id);
  return [...BK.farewell(W, was.filter(p => !W.players[p.id])), ...heard];
}
