// Be a player: runs the screens in proui.js on the rules in pro.js. Its own save, separate from the manager's game.
import { CONFIG } from './config.js?v=20261224170757';
import { COUNTIES } from './data/counties.js?v=20261224170757';
import { CLUBS } from './data/clubs.js?v=20261224170757';
import { rng } from './rng.js?v=20261224170757';
import { theme as colours } from './theme.js?v=20261224170757';
import * as SV from './save.js?v=20261224170757';
import * as P from './pro.js?v=20261224170757';
import * as PV from './povui.js?v=20261224170757';
import * as SND from './sound.js?v=20261224170757';
import { initBack, syncBack } from './nav.js?v=20261224170757';
import * as U from './proui.js?v=20261224170757';

const $ = s => document.querySelector(s), later = ms => new Promise(r => setTimeout(r, ms));
let W = null, D = null, O = null, tab = 'home', span = 'season', kept = null, busy = false, stop = false, bad = false, note = '', asked = false, code = '', old = null;
// D: a player being created. O: the sheet on top, { kind, ... }. kept: a saved career not opened yet. bad: the last save did not work. code: the backup, ready to share. old: the career put aside by the last new one.

// ---------- saving ----------
function persist() {
  if (!W?.pro) return; const was = bad;
  SV.saveLocal(W, SV.PRO_KEY).then(ok => {
    bad = !ok; if (bad && !was) toast('Your career could not be saved. Make a backup file from More.');
    if (bad !== was && !busy) render(); if (ok && !asked) { asked = true; SV.keepSafe(); }
  });
}
const HALL = 'gaam.pro.hall', hall = () => { try { return JSON.parse(localStorage.getItem(HALL) || '[]'); } catch { return []; } };
let toastT = 0;
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 3200); }

// ---------- drawing ----------
const TABS = [['home', 'Home', '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>'], ['you', 'You', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-7 8-7s8 3 8 7"/>'], ['season', 'Season', '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>'], ['career', 'Career', '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4v2a4 4 0 0 0 4 4M16 5h4v2a4 4 0 0 1-4 4M12 13v4M8 21h8"/>'], ['more', 'More', '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>']];
const CREATE = [null, U.who, U.county, U.club, U.archetype, d => U.parent(d, 'dad'), d => U.parent(d, 'mum'), U.youth, U.youth, U.youth, U.youth];
let shown = '';
function render() {
  const on = !!W?.pro && !D, play = on && W.pro.stage !== 'done' && !W.pro.fresh, cty = D?.cty ? COUNTIES.find(c => c.id === D.cty) : on ? W.teams[W.pro.cty] : null;
  colours(cty || { colours: ['#006a3a', '#f5c400'] }); document.body.className = `pro${play ? '' : ' onboard'}`;
  $('#top').innerHTML = play ? `${U.badge(cty)}<div class="who"><b>${U.esc(cty.name)}</b><span class="sub">${U.when(W)}</span></div>${tab !== 'home' ? '<button class="btn sm" data-p="tab:home">Your week</button>' : ''}` : '<div class="who"><b>Be a player</b></div>';
  $('#tabs').innerHTML = play ? TABS.map(([k, l, ic]) => `<button data-p="tab:${k}" ${tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg>${l}</button>`).join('') : '';
  let th = ''; try { th = localStorage.getItem('gaam.theme') || ''; } catch {}
  $('#main').innerHTML = D ? CREATE[D.step](D) : !on ? U.start(kept, hall(), note, old && SV.peek(old)) : W.pro.stage === 'done' ? U.ending(W) : W.pro.fresh ? U.ready(W) : tab === 'you' ? U.you(W, span) : tab === 'season' ? U.season(W) : tab === 'career' ? U.career(W) : tab === 'more' ? U.more(th, bad ? 'The last save failed.' : 'Saved in this browser after every week.', bad, { snd: SND.soundOn(), old: old && SV.peek(old), home: SV.onPhone() && !SV.installed() }) : (W.year > CONFIG.startYear && (W.pro.bk || 0) < W.year ? '<section class="card"><div class="row"><span class="grow"><b>Another season done</b><br><span class="sub">Save a backup of your career.</span></span><button class="btn alt sm" data-p="tab:more">Back up</button></div></section>' : '') + U.home(W);
  const body = play && O ? sheet() : '', key = body ? `${O.kind}|${O.id || ''}` : `${tab}|${D?.step || ''}|${on && W.pro.stage}`, same = key === shown, top = same ? $('#sheet .sheet')?.scrollTop || 0 : 0;
  $('#sheet').innerHTML = body ? `<div class="sheet${same ? '' : ' in'}" data-kind="${O.kind}" role="dialog" aria-modal="true" tabindex="-1"><div class="sbar">${O.shut ? '<button data-p="close">‹ Back</button>' : ''}<span class="grow">${U.esc(W.teams[W.pro.cty].name)} · ${U.when(W)}</span>${O.kind === 'match' ? SND.button() : ''}</div><div class="sbody">${body}</div></div>` : '';
  $('#main').inert = $('#tabs').inert = !!body; if (play && tab === 'more' && !code) SV.exportCode(W).then(t => { code = t; }); syncBack(); crowd(); if (body && top && O.kind !== 'match') $('#sheet .sheet').scrollTop = top;
  const live = play && O?.kind === 'match', eyes = live && PV.wanted() && (O.last ? O.seen : O.M.now && !O.M.now.plan); // the view from the pitch sits on top of the match sheet
  if (eyes) { O.seen = 1; PV.show(W, O, render); } else if (live) PV.hide(); else PV.close(); if ($('#sheet').firstElementChild) $('#sheet').firstElementChild.inert = !!eyes && PV.able();
  if (!same) { shown = key; if (body) $('#sheet .sheet').focus({ preventScroll: true }); else scrollTo(0, 0); }
}
// How loud the ground is right now.
const crowd = () => SND.level(O?.kind !== 'match' || document.hidden ? 0 : O.last ? 0.3 : 0.16);
function sheet() {
  const x = W.pro.q[0], k = O.kind;
  return { event: () => U.event(W, x), after: () => U.after(W, x), night: () => U.night(W), review: () => U.review(W), outcome: () => U.outcome(W, O.o), match: () => U.match(W, O, PV.able()), result: () => U.result(W, O.s, O.M), simmenu: () => U.simMenu(W), simming: () => U.simming(W), moves: () => U.moveList(W), abilities: () => U.abilityList(W, O.view), confirm: () => U.confirm(O) }[k]();
}
// Opens whatever is waiting for an answer, or shows Home.
function next() {
  O = null; const P0 = W.pro; if (P0.done && P0.stage !== 'done') return finish(P0.done);
  while (P0.q.length && ((P0.q[0].k === 'review' && !P0.review) || (P0.q[0].k === 'event' && !P.eventOf(P0.q[0].id, W)))) P0.q.shift();
  if (P0.q.length) O = { kind: P0.q[0].k, id: P0.q[0].id };
}
function finish(why) { const e = P.finish(W, why), L = hall().filter(h => h.id !== e.id); L.unshift(e); try { localStorage.setItem(HALL, JSON.stringify(L.slice(0, 12))); } catch {} O = null; persist(); }

// ---------- creating ----------
const seedOf = () => 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
function begin() { const seed = seedOf(); D = { step: 1, seed, first: '', last: '', line: '', cty: '', club: null, clubs: [], arch: '', dad: null, mum: null, dads: [], mums: [], youth: [], n: 0, years: P.yearsOf(seed) }; O = null; }
const roll = (side, n = 0) => { D[side + 's'] = P.rollParents(`${D.seed}|${n}`, side, D.last.trim(), n ? [] : hall()); D[side] = null; };
async function born() {
  busy = true; $('#main').innerHTML = '<section class="card center"><h1 role="status">Turning sixteen</h1><p class="sub">Building the world around you.</p></section>'; await later(40);
  if (W?.pro || note) { if (W?.pro) old = JSON.stringify(W); SV.clearLocal(SV.PRO_KEY, W?.pro ? old : null); note = ''; } W = P.create({ ...D, first: D.first.trim(), last: D.last.trim() }); W.pro.fresh = 1; D = null; O = null; tab = 'home'; busy = false; persist(); render(); scrollTo(0, 0);
}

// ---------- the week ----------
function endMatch() { const s = P.endMatch(W, O.M); O = { kind: 'result', s, M: O.M }; persist(); }
async function sim(to) {
  busy = true; stop = false; O = { kind: 'simming' }; render(); let n = 0; const X = W.pro;
  while (!stop && n++ < 60) {
    await later(16); P.autoWeek(W); X.q = X.q.filter(x => x.k !== 'event' || to === 'next' || P.major(x.id)); if (X.q.length || X.done || P.simStop(W, to)) break; render();
  }
  busy = false; persist(); next(); render();
}

// ---------- taps ----------
const DO = {
  resume() { SV.loadLocal(SV.PRO_KEY).then(x => { W = x; next(); render(); }); return 'async'; }, new() { begin(); }, manager() { persist(); try { localStorage.setItem('gaam.mode', ''); } catch {} location.reload(); return 'async'; }, sound() { SND.setSound(!SND.soundOn()); document.querySelectorAll('.snd').forEach(b => b.setAttribute('aria-pressed', SND.soundOn())); crowd(); return 'async'; }, snd(v) { SND.setSound(v === 'on'); },
  bringback() { SV.importCode(old).then(async x => { const was = W?.pro ? JSON.stringify(W) : null; await SV.clearLocal(SV.PRO_KEY, was); W = x; old = was; D = null; tab = 'home'; persist(); next(); render(); toast('Career loaded.'); }, () => toast('That career did not open.')); return 'async'; },
  back() { if (D.step === 1) D = null; else D.step--; }, next() { if (D.step === 1) { for (const s of ['dad', 'mum']) if (!D[s] || D.sur !== D.last) roll(s); D.sur = D.last; } if (D.step === 10) { born(); return 'async'; } D.step++; },
  anyname() { [D.first, D.last] = P.anyName(rng(seedOf())); }, line(v) { if (D.line !== v) D.arch = ''; D.line = v; }, arch(v) { D.arch = v; },
  cty(v) { D.cty = v; const n = (CLUBS[v] || CLUBS.LDN).length, r = rng(D.seed + v); D.clubs = [r.int(0, 1), r.int(3, Math.min(5, n - 3)), r.int(Math.max(6, n - 4), n - 1)]; D.club = null; }, club(v) { D.club = +v; },
  dad(i) { D.dad = D.dads[+i]; }, mum(i) { D.mum = D.mums[+i]; }, reroll(s) { roll(s, ++D.n); }, youth(i) { D.youth[D.step - 7] = +i; if (D.step < 10) D.step++; },
  begin() { delete W.pro.fresh; persist(); },
  tab(v) { tab = v; O = null; scrollTo(0, 0); }, span(v) { span = v; }, focus(v) { W.pro.plan.focus = v; persist(); }, spare(v) { W.pro.plan.spare = v; persist(); },
  pov(v) { PV.want(v === 'on'); O.seen = 0; },
  play() { const g = P.nextGame(W); if (!g) return; PV.warm(); const M = P.startMatch(W, g); M.badges = M.side ? [P.oppOf(W, g), W.teams[W.pro.cty]] : [W.teams[W.pro.cty], P.oppOf(W, g)]; O = { kind: 'match', M }; if (!P.toMoment(W, M)) endMatch(); },
  moment(i) { if (Date.now() - (O.at || 0) < 350) return; const eyes = PV.live() && !O.M.now.plan, o = P.play(W, O.M, +i); if (eyes) { busy = true; PV.play(+i, o).then(() => { busy = false; DO.played(o); render(); }); return 'async'; } DO.played(o); },
  played(o) { O.at = Date.now(); if (!o.more) O.last = o; else { O.prev = o; if (!P.toMoment(W, O.M)) return endMatch(); } $('#sheet .sheet')?.scrollTo(0, 0); },
  playon() { O.last = O.prev = null; O.at = Date.now(); if (!P.toMoment(W, O.M)) endMatch(); $('#sheet .sheet')?.scrollTo(0, 0); }, sig() { O.M.armed = O.M.armed ? 0 : 1; },
  msim(v) { const M = O.M; O.prev = O.last = null; const t = { skip: M.m.t + 1, half: M.m.half * 60, late: M.m.half * 120 - 600 }[v]; if (!P.simTo(W, M, t)) endMatch(); $('#sheet .sheet')?.scrollTo(0, 0); }, simrest() { P.runOut(W, O.M); endMatch(); },
  week() { P.endWeek(W); persist(); next(); }, choose(i) { const o = P.choose(W, +i); persist(); if (o) O = { kind: 'outcome', o }; else next(); }, after(i) { const r = P.answerAfter(W, +i); toast(r.ch.map(([k, v]) => `${k} ${v > 0 ? 'up' : 'down'}`).join(', ') || 'Said.'); persist(); next(); },
  nextup() { next(); }, nextq() { W.pro.q.shift(); persist(); next(); }, close() { if (O?.shut) O = null; else next(); },
  moves() { O = { kind: 'moves', shut: 1 }; }, move(v) { if (P.startMove(W, v)) next(); }, abilities() { O = { kind: 'abilities', shut: 1, view: W.pro.ab.own.length && !P.points(W) ? 'mine' : 'learn' }; }, abview(v) { O.view = v; },
  buy(v) { if (P.buy(W, v)) { persist(); toast(`${P.nameOf(v)}${W.pro.ab.on.includes(v) ? ' is working for you' : ' learned. Turn it on under Yours'}.`); } }, equip(v) { if (P.equip(W, v)) persist(); }, mix(v) { if (P.mix(W, v)) { persist(); toast(`${P.nameOf(v)}: two abilities, one slot.`); } }, unmix(v) { if (P.unmix(W, v)) persist(); },
  simmenu() { O = { kind: 'simmenu', shut: 1 }; }, sim(v) { sim(v); return 'async'; }, simstop() { stop = true; return 'async'; },
  nextseason() { W.pro.q = W.pro.q.filter(x => x.k !== 'review'); P.newSeason(W); persist(); next(); scrollTo(0, 0); },
  askretire() { O = { kind: 'confirm', shut: 1, t: 'Retire?', x: 'This ends your career for good.', yes: 'retire', label: 'Retire' }; }, retire() { finish('You chose the moment yourself.'); scrollTo(0, 0); }, asknew() { O = { kind: 'confirm', shut: 1, t: 'Start a new career?', x: 'This one is replaced once your new player turns sixteen.', yes: 'new', label: 'Start again' }; },
  theme(v) { try { v ? localStorage.setItem('gaam.theme', v) : localStorage.removeItem('gaam.theme'); } catch {} setTheme(v); },
  export() { if (!code) { toast('Getting it ready. Try again in a second.'); return 'async'; } SV.backupFile(code, `gaa-player-${W.year}.txt`).then(ok => { if (!ok) return; W.pro.bk = W.year; persist(); render(); toast('Backup saved.'); }); return 'async'; },
};
const setTheme = v => { if (v) document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme; };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-p]'); if (!b || b.disabled) return; $('#toast').hidden = true;
  if (O?.kind === 'match' || /^(play|sound|snd)/.test(b.dataset.p)) SND.unlock(); // phones only start sound from a tap
  const [k, v] = b.dataset.p.split(/:(.*)/); if (k !== 'export') code = ''; if (busy && k !== 'simstop') return;
  const f = document.activeElement?.dataset?.p; if (DO[k]?.(v) === 'async') return; render();
  if (f) document.querySelector(`[data-p="${CSS.escape(f)}"]`)?.focus({ preventScroll: true });
});
document.addEventListener('input', e => {
  if (!D || !['p-first', 'p-last'].includes(e.target.id)) return; D[e.target.id === 'p-first' ? 'first' : 'last'] = e.target.value;
  const n = $('[data-p="next"]'); if (n) n.disabled = !(D.first.trim() && D.last.trim() && D.line);
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'p-file') return; const f = e.target.files[0]; if (!f) return;
  try { const s = await SV.importCode(await f.text()); if (!s.pro) throw new Error('That is a save from the manager game.'); if (W?.pro) { old = JSON.stringify(W); await SV.clearLocal(SV.PRO_KEY, old); } W = s; D = null; code = ''; persist(); next(); toast('Career loaded.'); } catch (x) { toast(/^That/.test(x.message) ? x.message : 'That file did not load.'); } render();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && O?.shut) { O = null; render(); } });

try { setTheme(localStorage.getItem('gaam.theme') || ''); } catch {}
// The phone's back gesture: out of a sheet you can close, back a step while creating, or to Home. Never out of a match or a decision.
initBack(() => !!D || (!!W?.pro && W.pro.stage !== 'done' && !W.pro.fresh && (!!O || tab !== 'home')), () => { if (busy) return; if (D) DO.back(); else if (O) { if (O.shut) O = null; } else tab = 'home'; render(); });
document.addEventListener('visibilitychange', () => crowd());
try { W = await SV.loadLocal(SV.PRO_KEY); if (W?.pro) { if (W.pro.stage !== 'done') next(); } else W = null; } catch (x) { console.error(x); W = null; note = 'A saved career was found, but it could not be opened. It has been left as it is until you start a new one.'; }
render();
SV.lastCareer(SV.PRO_KEY).then(t => { old = t; if (t && !busy && !O && !D) render(); });
