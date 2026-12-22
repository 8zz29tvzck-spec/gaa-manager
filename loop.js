// The weekly loop: play the week's games, apply results, make the next draws, recover players, move the calendar on.
import { CONFIG, COMP, STAGE } from './config.js?v=20261222044326';
import { rng, hash } from './rng.js?v=20261222044326';
import { createMatch, runTo, summary, total } from './engine.js?v=20261222044326';
import { advanceComps, matchSeed, subsFor, seasonOver, weekLabel } from './season.js?v=20261222044326';
import { autoPick, repairSheet, weekTick } from './club.js?v=20261222044326';
import * as UNI from './universe.js?v=20261222044326';
import { afterGame, mood } from './voices.js?v=20261222044326';
import { RIVAL, book, rehearse } from './playbook.js?v=20261222044326';
import * as STAFF from './staff.js?v=20261222044326';
import * as DG from './delegate.js?v=20261222044326';
import * as LD from './leaders.js?v=20261222044326';
import { deskWeek } from './desk.js?v=20261222044326';
import { movesWeek } from './moves.js?v=20261222044326';
import { storyWeek } from './stories.js?v=20261222044326';
import { teamRating, squadOf } from './world.js?v=20261222044326';

export function sideFor(W, id, f) {
  const t = W.teams[id];
  if (id !== W.user) autoPick(W, id); else repairSheet(W, id);
  const opp = f.h === id ? f.a : f.h, under = W.uni ? teamRating(W, id) < teamRating(W, opp) : false;
  const xi = t.sheet.xi.map(pid => W.players[pid]);
  const bench = t.sheet.bench.map(pid => W.players[pid]).filter(p => p && !p.inj);
  return {
    id, name: t.name, short: t.short, xi, lines: CONFIG.slots.slice(), bench,
    tactics: id === W.user ? W.tactics[id] : aiTactics(W, id, f), auto: id === W.user ? W.auto : true,
    pb: W.uni && id === W.user ? book(W) : null,
    cond: 1 + UNI.countyMod(W, id, opp, under) + (W.uni && id === W.user ? LD.onField(W, under).v : 0),
  };
}

function aiTactics(W, id, f) {
  const opp = f.h === id ? f.a : f.h;
  const diff = teamRating(W, id) - teamRating(W, opp);
  const r = rng(hash(W.seed, 'tac', f.id, id));
  // A manager's own style comes first; the odd week they adapt to who is in front of them.
  const own = UNI.managerTactics(W, id), extra = own ? { ...RIVAL[UNI.managerOf(W, id).st] } : {};
  if (own && !r.chance(Math.abs(diff) > 8 ? 0.6 : 0.25)) return { ...own, ...extra };
  return {
    style: diff < -4 ? 'def' : diff > 4 ? 'att' : 'bal',
    kickout: r.pick(['short', 'mixed', 'mixed', 'long']),
    range: r.pick(['low', 'normal', 'normal', 'high']), ...extra,
  };
}

export function newMatch(W, f, inputs = []) {
  return createMatch({ seed: matchSeed(W, f), home: sideFor(W, f.h, f), away: sideFor(W, f.a, f), ko: f.ko, subsMax: subsFor(f), neutral: f.neutral, inputs, env: UNI.envFor(W, f) });
}

export function playFixture(W, f) { const m = runTo(newMatch(W, f)); applyMatch(W, f, m); return m; }

export function applyMatch(W, f, m) {
  const res = summary(m);
  f.res = res;
  const r = rng(hash(W.seed, W.year, 'after', f.id));
  const th = total(res.h), ta = total(res.a);
  for (const [pid, st] of Object.entries(res.ps)) {
    const p = W.players[pid]; if (!p) continue;
    if (st.min > 0.5) {
      p.sc.apps++; p.sc.g += st.g; p.sc.p += st.p; p.sc.t += st.two;
      p.cond = Math.max(40, p.cond - st.min * 0.5);
      const mine = p.cty === f.h ? th - ta : ta - th;
      p.form = Math.max(-5, Math.min(5, p.form + (st.g * 1.5 + st.p * 0.3) + mine / 8));
      if (r.chance(CONFIG.injury.perMatch * st.min / 70 * (p.cty === W.user && UNI.past(W, 'fitness') ? 0.65 : 1))) {
        p.inj = r.int(...CONFIG.injury.weeks);
        if (p.cty === W.user) note(W, `${p.n} was injured against ${W.teams[p.cty === f.h ? f.a : f.h].name} and is out for ${p.inj} week${p.inj > 1 ? 's' : ''}.`, 'injury');
      }
    }
  }
  if (f.h !== W.user && f.a !== W.user) { delete res.ps; delete res.rv; } // keep saves small: player lines only for the user's games
  else {
    const us = f.h === W.user ? 'h' : 'a', them = us === 'h' ? 'a' : 'h';
    const won = res.win === W.user, drew = !res.win;
    const opp = W.teams[f[them]].name;
    f.mine = true;
    note(W, `${won ? 'Won' : drew ? 'Drew' : 'Lost'} ${res[us].g}-${res[us].p} to ${res[them].g}-${res[them].p} ${f.h === W.user ? 'against' : 'away to'} ${opp} (${COMP[f.comp]} ${STAGE[f.stage] || f.stage}).`, 'result');
    if (W.uni) { afterGame(W, f); LD.afterMatch(W, won, drew); }
  }
}

export function note(W, text, kind = 'info') { W.nn = (W.nn || 0) + 1; W.news.unshift({ y: W.year, wk: W.wk, text, kind }); W.news.length = Math.min(W.news.length, 80); }

export const userFixture = (W, wk = W.wk) => W.fx.find(f => f.wk === wk && (f.h === W.user || f.a === W.user));
export const weekFixtures = (W, wk = W.wk) => W.fx.filter(f => f.wk === wk);

// Play everything this week (the user's game is quick-simmed if it hasn't been played live), then move on.
export function week(W) {
  for (const f of weekFixtures(W)) if (!f.res) playFixture(W, f);
  const done = weekFixtures(W);
  advanceComps(W);
  weekTick(W);
  if (W.uni) for (const p of squadOf(W, W.user || 'WIC')) mood(W, p, (60 - (p.mo ?? 60)) * 0.08); // spirits drift back to normal
  const before = { prov: { ...Object.fromEntries(Object.entries(W.comps.PROV).map(([k, v]) => [k, v.champ])) } };
  W.wk++;
  advanceComps(W);
  announce(W, before);
  if (W.uni) {
    for (const t of UNI.worldWeek(W, done, teamRating)) note(W, t, 'world');
    for (const t of storyWeek(W)) note(W, t, 'story');
    for (const t of deskWeek(W)) note(W, t, 'story');
    if (W.user) rehearse(W, done.some(f => f.h === W.user || f.a === W.user), LD.learnBoost(W) * STAFF.learn(W), STAFF.tapeMult(W));
    for (const t of movesWeek(W)) note(W, t, 'move');
    if (W.user) { STAFF.staffWeek(W); LD.leadersWeek(W); for (const t of DG.run(W)) note(W, t, 'staff'); }
  }
  return W;
}

function announce(W, before) {
  for (const [prov, P] of Object.entries(W.comps.PROV)) if (P.champ && !W.log.includes(`prov${W.year}${prov}`)) { W.log.push(`prov${W.year}${prov}`); note(W, `${W.teams[P.champ].name} are ${prov} champions.`, 'honour'); }
  if (W.comps.SFC.champ && !W.log.includes(`sfc${W.year}`)) { W.log.push(`sfc${W.year}`); note(W, `${W.teams[W.comps.SFC.champ].name} are All-Ireland champions.`, 'honour'); }
  if (W.comps.TC.champ && !W.log.includes(`tc${W.year}`)) { W.log.push(`tc${W.year}`); note(W, `${W.teams[W.comps.TC.champ].name} win the ${COMP.TC}.`, 'honour'); }
  if (W.user && W.sport !== 'hurling' && W.comps.SFC.teams.length && !W.log.includes(`q${W.year}`)) {
    W.log.push(`q${W.year}`);
    const inS = W.comps.SFC.teams.includes(W.user);
    note(W, inS ? `${W.teams[W.user].name} are in the Sam Maguire draw.` : `${W.teams[W.user].name} go into the Tailteann Cup.`, 'info');
  }
}

export const isSeasonOver = W => seasonOver(W) && !W.fx.some(f => !f.res);
export const lastWeek = W => Math.max(...W.fx.map(f => f.wk));

// Sim ahead until a stop condition. Returns why it stopped.
export function simAhead(W, until) {
  let guard = 0;
  while (guard++ < 60) {
    if (isSeasonOver(W)) return 'season';
    const uf = userFixture(W);
    if (uf && !uf.res && until.type !== 'quick' && guard > 1) return 'match';
    week(W);
    if (until.type === 'week' && W.wk >= until.wk) return 'week';
    if (until.type === 'next' && userFixture(W) && !userFixture(W).res) return 'match';
    if (until.type === 'quick') return 'week';
  }
  return 'guard';
}

export { weekLabel };
