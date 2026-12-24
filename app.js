// GAA Manager UI: one county, its panel and tactics, the 2027 season week by week, live matches.
import { CONFIG, COMP, STAGE, PROVINCES } from './config.js?v=20261224172930';
import { COUNTIES, DIVISIONS_2027 } from './data/counties.js?v=20261224172930';
import { buildWorld, advanceYear, squadOf, teamRating, sportData } from './world.js?v=20261224172930';
import { ratingFor, ATTRS, ATTR_LABEL, HURLING_LABEL } from './gen.js?v=20261224172930';
import { autoPick, repairSheet, fit, sheetIssues, BENCH } from './club.js?v=20261224172930';
import { step, scoreStr, total, minute, runTo, answer, order, TACTICS, doSub, defaultTactics, danger } from './engine.js?v=20261224172930';
import { table, weekLabel, teamFixtures, nextFixture, status, ord, fxById, subsFor } from './season.js?v=20261224172930';
import * as L from './loop.js?v=20261224172930';
import * as UNI from './universe.js?v=20261224172930';
import * as VO from './voices.js?v=20261224172930';
import * as ST from './stories.js?v=20261224172930';
import * as PB from './playbook.js?v=20261224172930';
import * as HL from './replay.js?v=20261224172930';
import * as SC from './scandals.js?v=20261224172930';
import * as RU from './rules.js?v=20261224172930';
import * as BU from './boxui.js?v=20261224172930';
import * as TG from './targets.js?v=20261224172930';
import * as CO from './coach.js?v=20261224172930';
import * as YB from './yearbook.js?v=20261224172930';
import * as YU from './yearui.js?v=20261224172930';
import * as LD from './leaders.js?v=20261224172930';
import * as DG from './delegate.js?v=20261224172930';
import * as STAFF from './staff.js?v=20261224172930';
import { initSwipe, swipeOn, setSwipe, pairButtons, swipeTip } from './swipe.js?v=20261224172930';
import * as DESK from './desk.js?v=20261224172930';
import * as MV from './moves.js?v=20261224172930';
import * as TR from './training.js?v=20261224172930';
import * as BD from './board.js?v=20261224172930';
import * as MG from './mini.js?v=20261224172930';
import { hexRgb, lum, contrast, mix, toHex, readable, theme } from './theme.js?v=20261224172930';
import * as SV from './save.js?v=20261224172930';
import * as DU from './designui.js?v=20261224172930';
import * as F from './find.js?v=20261224172930';
import * as GD from './guide.js?v=20261224172930';
import * as SND from './sound.js?v=20261224172930';
import { initBack, syncBack } from './nav.js?v=20261224172930';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LINE_ORDER = ['FF', 'HF', 'MF', 'HB', 'FB', 'GK'];

let W = null;
let P = null;           // a career being set up: { W, past, deal, name }
let stopMini = null;
let S = { sport: 'football', mode: 'open', tab: 'home', squad: 'team', sel: null, tbl: 'league', div: 1, fx: 'mine', prov: null, sort: 'r' };
let O = null;           // overlay sheet: { kind, ... }
let LM = null;          // live match: { m, f, speed, timer, paused, tab }

// ---------- colours ----------
function badge(id, sm = '') {
  const t = W ? W.teams[id] : sportData(S.sport).teams.find(c => c.id === id);
  if (!t) return '';
  const a = hexRgb(t.colours[0]);
  const on = contrast(a, [255, 255, 255]) >= contrast(a, [21, 24, 20]) ? '#fff' : '#151814';
  return `<span class="badge ${sm}" style="--c1:${t.colours[0]};--c2:${t.colours[1]};--c3:${on}" aria-hidden="true">${esc(t.short)}</span>`;
}
const tn = id => W.teams[id]?.name || id;
const HURL = () => (W ? W.sport : S.sport) === 'hurling';
const divName = d => HURL() ? ['1A', '1B', '2', '3'][d - 1] : String(d);
const champWord = () => HURL() ? 'SHC' : 'SFC';
// The bottom two go down from every division but the last one the game models.
const downRow = (d, i) => d < W.comps.NFL.divs.length && i >= W.comps.NFL.divs[d - 1].length - 2;

function toast(msg) { const el = $('#toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; }, 1800); }
let asked = false, old = null, note = ''; // old: the career put aside when you last started again. note: a save that would not open.
function save() {
  if (!W) return; const was = SV.state.bad;
  SV.saveLocal(W).then(ok => {
    if (!ok && !was) toast('Your career could not be saved. Back it up now.');
    if (was !== SV.state.bad && !O) render();
    if (ok && !asked) { asked = true; SV.keepSafe(); }
  });
}
// A backup is worth asking for after each season, and once in the first one. W.saved says when the last one was made.
const backupMark = () => `${W.year}${L.isSeasonOver(W) ? 'e' : ''}`;
function backupDue() { const over = L.isSeasonOver(W), due = over ? `${W.year}e` : W.year > CONFIG.startYear ? `${W.year - 1}e` : W.wk >= 10 ? `${W.year}` : ''; return due > (W.saved || '') ? due : ''; }

// ---------- finding your way, and back ----------
// Each step away from a page leaves a note of exactly where you were, so Back can put it all back: page, tab, filters, scroll, open sections, and the sheet you were in.
let trail = [], seen = [];
const folds = () => [...document.querySelectorAll('#main details')].map(d => d.open);
function leave(link) { trail.push({ S: { ...S }, O, y: scrollY, sy: $('#sheet .sheet')?.scrollTop || 0, open: folds(), link }); if (trail.length > 30) trail.shift(); }
function goBack() {
  let t = trail.pop(); while (t?.O && ((t.O.kind === 'player' && !W.players[t.O.pid]) || (t.O.kind === 'live' && !LM))) t = trail.pop();
  O = t ? t.O : null; if (t) Object.assign(S, { more: null, tv: null }, t.S); else S.tab = 'home'; render();
  document.querySelectorAll('#main details').forEach((d, i) => { if (t?.open[i] !== undefined) d.open = t.open[i]; });
  scrollTo(0, t?.y || 0); if (O && t.sy) $('#sheet .sheet').scrollTop = t.sy;
}
const reset = () => { trail = []; O = null; }; // the week has moved on: there is nothing behind you worth going back to
const TITLES = { you: 'You as a manager', race: 'All-Stars race', book: 'Record book', story: 'Your story', staff: 'Backroom team', counties: 'Every county', ahead: 'Sim ahead' };
function goPage(k) {
  const to = F.PAGES[k][3]; if (typeof to === 'string') return open(to === 'story' ? 'career' : to, { title: TITLES[to] });
  leave(true); O = null; Object.assign(S, { more: null, sel: null }, to); render(); const el = to.to && $(to.to); if (el) el.scrollIntoView({ block: 'center' }); else scrollTo(0, 0);
}
const badSave = () => (SV.state.bad ? '<button class="alert wide" data-act="backup"><b>Your career is not being saved.</b> Tap to back it up before you close the game.</button>' : '');

// ---------- start ----------
const miniCards = () => Object.entries(MG.GAMES).map(([k, g]) => `<button class="mgcard" data-mg="${k}"><b>${g.n}</b><small>${g.d}</small><small>Best ${MG.best(k)} of ${g.max}</small></button>`).join('') + (/claude/.test(location.hostname) ? '' : '<a class="mgcard" href="legends/" style="grid-column:1/-1;color:inherit;text-decoration:none"><b>Legends XV</b><small>Draft an all-time fifteen in football, hurling or camogie and see how far it goes.</small></a>');
const modeSeg = () => `<div class="seg" role="group" aria-label="How different is this world?">${Object.entries(UNI.MODES).map(([k, m]) => `<button data-mode="${k}" aria-pressed="${S.mode === k}">${m.label}</button>`).join('')}</div><p class="sub" style="margin:6px 0 0">${UNI.MODES[S.mode].text}</p>`;
const loadBox = () => `<label class="btn alt sm">Open a backup file<input type="file" id="impf" class="sr" accept=".txt,text/plain"></label><details style="margin-top:6px"><summary>Or paste a save code</summary><textarea id="imp" aria-label="Save code"></textarea><button class="btn alt sm" data-act="import" style="margin-top:6px">Load it</button></details>`;
const oldCard = () => { const p = old && SV.peek(old); return p?.name ? `<section class="card"><div class="row"><span class="grow"><b>Your last career</b><br><span class="sub">${esc(p.name)}, ${p.year}. Kept until you replace the next one.</span></span><button class="btn alt sm" data-act="bringback">Bring it back</button></div></section>` : ''; };
function renderStart() {
  document.body.classList.add('onboard');
  $('#tabs').innerHTML = '';
  if (P) return renderSetup();
  $('#top').innerHTML = `<div class="who"><b>GAA Manager</b><span class="sub">Gaelic football · ${CONFIG.startYear} season</span></div>`;
  const groups = [1, 2, 3, 4].map(d => {
    const list = COUNTIES.filter(c => !c.noLeague && (DIV[c.id] === d)).sort((a, b) => a.name.localeCompare(b.name));
    return `<section class="card"><h2>Division ${d}</h2><div class="pickgrid">${list.map(c => `<button data-pick="${c.id}">${badge(c.id)}<span>${esc(c.name)}<small>${esc(c.prov)}</small></span></button>`).join('')}</div></section>`;
  }).join('');
  $('#main').innerHTML = `<div class="wide start" style="padding:0">
    <section class="card"><h1>Pick your county</h1><p class="sub">Take a county football team through the ${CONFIG.startYear} league, your province and the race for Sam Maguire. Every career is a different world.</p>${modeSeg()}
    ${note ? `<p class="alert">${esc(note)}</p>` : ''}
    <details><summary>Seed or saved game</summary>${loadBox()}<p class="sub" style="margin-top:10px">The same seed gives the same world.</p><input type="text" id="seed" value="${esc(S.seed || (S.seed = Math.random().toString(36).slice(2, 8)))}" aria-label="Seed"></details></section>${oldCard()}
    <section class="card"><div class="row"><span class="grow"><b>Be a player</b><br><span class="sub">One career instead of a whole county: school, club, college, and a county jersey if you are good enough. It has its own save.</span></span><button class="btn alt sm" data-act="pro">Open</button></div></section>
    ${groups}
    <section class="card"><h2>Mini games</h2><div class="mgrow">${miniCards()}</div></section>
    <p class="sub">Panels come from each county's 2026 championship team lists. Every rating is a game estimate. Managers, chairs, reporters and supporters are invented.</p></div>`;
}
// The job you are walking into: its situation, who you are, and what you promise the board.
function setupCareer(id) {
  S.seed = ($('#seed')?.value || S.seed || 'gaa').trim();
  const w = buildWorld(S.seed, id); UNI.initUniverse(w, S.mode); UNI.ensureUniverse(w);
  P = { W: w, past: 'club', deal: 0, deals: VO.dealOptions(w), name: P?.name || '' };
  render(); window.scrollTo(0, 0);
}
const pickRows = (rows, attr, cur) => `<div class="opts">${rows.map(([k, t, sub, bad]) => `<button data-${attr}="${k}" aria-pressed="${String(k) === String(cur)}"><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}${bad ? `<small class="warn">${esc(bad)}</small>` : ''}</button>`).join('')}</div>`;
function renderSetup() {
  const w = P.W, t = w.teams[w.user], b = UNI.BRIEFS[UNI.briefKey(w, w.user)], ch = w.uni.cast.chair; theme(t);
  $('#top').innerHTML = `${badge(w.user)}<div class="who"><b>${esc(t.name)}</b><span class="sub">Division ${t.div} · rated ${ord(VO.countyRank(w, w.user))} of 33</span></div><button class="btn alt sm" data-act="setback">Back</button>`;
  $('#main').innerHTML = `<div class="wide start" style="padding:0">
    <section class="hero"><p class="eyebrow">The job</p><h1>${esc(b[0])}</h1><p class="meta" style="margin-bottom:0">${esc(b[1].replace('{p} was', 'One of your best players was').replace('{p} is', 'One of your best players is'))}<br>Chair: ${esc(ch.n)}. ${UNI.CHAIRS[ch.k][0]}: ${UNI.CHAIRS[ch.k][1]}</p></section>
    <section class="card"><h3>Who are you?</h3><input type="text" id="mname" maxlength="28" placeholder="Your name" value="${esc(P.name)}" aria-label="Your name" style="margin-bottom:8px">${pickRows(Object.entries(UNI.PASTS).map(([k, x]) => [k, x[0], x[1], x[2]]), 'past', P.past)}</section>
    <section class="card"><h3>What do you promise the board?</h3>${pickRows(P.deals.map((d, i) => [i, d.t, `${VO.DEALS[d.k].years} season${VO.DEALS[d.k].years > 1 ? 's' : ''} · keep it +${VO.DEALS[d.k].up}, miss it −${VO.missCost(P ? P.W : W, d.k)} board confidence`]), 'deal', P.deal)}</section>
    <button class="btn" data-act="takejob">Take the job</button></div>`;
}
const DIV = {};
DIVISIONS_2027.forEach((d, i) => d.forEach(id => { DIV[id] = i + 1; }));

function startGame() {
  if (note) SV.clearLocal(); note = ''; W = P.W; reset(); S.tab = 'home'; GD.freshCareer(); VO.begin(W, { n: ($('#mname')?.value || '').trim(), past: P.past }); VO.takeDeal(W, P.deals[P.deal]); P = null;
  L.note(W, `Welcome to ${W.teams[W.user].name}. The league starts on the weekend of ${weekLabel(W, 1)}.`, 'info');
  MV.winterMoves(W);
  aims();
  UNI.preseason(W).reverse().forEach(t => L.note(W, t, 'world'));
  document.body.classList.remove('onboard');
  save(); render();
}

// ---------- frame ----------
const ICONS = {
  inbox: '<path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>',
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  squad: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/>',
  fixtures: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  tables: '<path d="M4 6h16M4 12h16M4 18h16"/><path d="M9 4v16"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
};
const TABS = [['home', 'Home'], ['inbox', 'Inbox'], ['squad', 'Squad'], ['fixtures', 'Fixtures'], ['tables', 'Tables'], ['more', 'More']];

function render() {
  if (!W) { renderStart(); return renderSheet(); }
  const t = W.teams[W.user]; theme(t);
  $('#top').innerHTML = `${trail.at(-1)?.link ? '<button class="btn alt sm back" data-act="back">‹ Back</button>' : badge(W.user)}<div class="who"><b>${esc(S.tab === 'more' && S.more ? F.PAGES[S.more][0] : t.name)}</b><span class="sub">${HURL() ? 'Hurling · ' : ''}${W.year} · ${W.wk < 1 ? 'Pre-season' : `Wk ${W.wk} · ${weekLabel(W, W.wk)}`}</span></div>
    <button class="btn alt sm icon" data-act="find" aria-label="Find a player, county or page"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg></button>`;
  if (S.tab === 'inbox' && W.uni) { S.fresh ??= unread(); W.seen = W.nn || 0; const g = DG.get(W); S.staffNew = (S.staffNew || 0) + (g.fresh || 0); g.fresh = 0; } else { S.fresh = null; S.staffNew = 0; if (S.tab === 'inbox') S.tab = 'home'; }
  const tabs = TABS.filter(x => W.uni || x[0] !== 'inbox'); $('#tabs').style.setProperty('--n', tabs.length);
  $('#tabs').innerHTML = tabs.map(([k, l]) => `<button data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24">${ICONS[k]}</svg>${l}${k === 'inbox' ? inboxBadge() : ''}</button>`).join('');
  $('#main').innerHTML = badSave() + ({ home, inbox, squad, fixtures, tables, more })[S.tab]() + stepBar();
  renderSheet();
}
// What to do next, on every page, within reach of a thumb.
function stepBar() {
  const over = L.isSeasonOver(W), uf = L.userFixture(W), due = uf && !uf.res, nf = nextFixture(W, W.user), must = !over && items().find(x => x.vital && /last week|this week/.test(x.when)), them = f => `${f.h === W.user ? 'v' : 'at'} ${tn(f.h === W.user ? f.a : f.h)}`;
  const bar = (a, t, x, more = '') => `<div class="cta">${more || '<button class="btn alt icon" data-act="ahead" aria-label="Sim ahead"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6l6 6-6 6M13 6l6 6-6 6"/></svg></button>'}<button class="btn grow" ${a}><span><b>${esc(t)}</b><small>${esc(x)}</small></span></button></div>`;
  if (over) return bar('data-act="go"', nightDue() ? 'All-Stars night' : 'Season review', `The ${W.year} season is over`, ' ');
  if (must) return bar(must.a, must.t, 'Needs your answer this week', '<button class="btn alt" data-act="go">Skip</button>');
  if (due && sheetIssues(W, W.user).length) return bar('data-act="repair"', 'Fix the team sheet', `${them(uf)} this weekend`);
  if (due) return bar('data-act="go"', 'Go to the match', them(uf));
  return bar('data-act="go"', 'On to next week', nf ? `Next game: ${them(nf)}, ${weekLabel(W, nf.wk)}` : TR.seasonDone(W) ? 'Your season is over' : 'Waiting for the draw');
}

// ---------- home ----------
function fxLine(f, opts = {}) {
  const r = f.res;
  const me = id => id === W.user ? 'me' : '';
  let sc = 'v';
  if (r) sc = `${scoreStr(r.h)} – ${scoreStr(r.a)}`;
  const tag = r && (r.pens ? `<span class="sub">pens ${r.pens[0]}-${r.pens[1]}</span>` : r.et ? '<span class="sub">aet</span>' : '');
  return `<div class="fx"><span class="h ${me(f.h)}">${esc(tn(f.h))}</span><span class="sc">${sc}${tag ? '<br>' + tag : ''}</span><span class="${me(f.a)}">${esc(tn(f.a))}</span></div>`;
}
const compLabel = f => `${f.comp === 'NFL' ? `${COMP.NFL} Division ${divName(+f.grp.slice(1))}` : f.comp === 'PROV' ? `${f.grp} ${champWord()}` : COMP[f.comp]} · ${/^R\d$/.test(f.stage) ? 'Round ' + f.stage.slice(1) : STAGE[f.stage] || f.stage}`;
const venue = f => f.neutral ? (f.stage === 'F' && (f.comp === 'SFC' || f.comp === 'TC' || (f.comp === 'NFL' && !HURL())) ? 'Croke Park' : 'Neutral venue') : W.teams[f.h].ground;
function resultMark(f) { if (!f.res) return ''; const w = f.res.win; return w === W.user ? '<span class="res-w">W</span>' : !w ? '<span class="res-d">D</span>' : '<span class="res-l">L</span>'; }

function home() {
  const nf = nextFixture(W, W.user);
  const over = L.isSeasonOver(W);
  let hero;
  if (over) hero = `<p class="eyebrow">${W.year} season</p><h1>Season over</h1><p class="meta">${W.comps.SFC.champ ? esc(tn(W.comps.SFC.champ)) + ' are All-Ireland champions.' : ''}</p>`;
  else if (nf) {
    const opp = nf.h === W.user ? nf.a : nf.h;
    const thisWeek = nf.wk === W.wk;
    hero = `<p class="eyebrow">${thisWeek ? 'This weekend' : 'Next match'} · ${weekLabel(W, nf.wk)}</p><h1>${nf.h === W.user ? 'v' : 'at'} ${esc(tn(opp))}</h1>
      <p class="meta">${esc(compLabel(nf))} · ${esc(venue(nf))}<br>Team rating ${teamRating(W, W.user)} v ${teamRating(W, opp)}${W.uni ? YU.tag(W, nf) : ''}</p>
      <div class="row wrap"><button class="btn ${thisWeek ? '' : 'alt'}" data-page="team">Team sheet</button>${thisWeek ? '' : '<button class="btn alt" data-act="tonext">Play on to it</button>'}</div>`;
  } else if (W.uni && TR.seasonDone(W)) hero = `<p class="eyebrow">Week ${W.wk}</p><h1>Your season is over</h1><p class="meta">The championship goes on without you. There are club games to see and young players to bring on.</p><div class="row wrap"><button class="btn alt" data-simto="end">Skip to the season review</button></div>`;
  else hero = `<p class="eyebrow">Week ${W.wk}</p><h1>No game fixed</h1><p class="meta">Your next game depends on a draw still to be made.</p>`;
  const issues = sheetIssues(W, W.user);
  const st = status(W, W.user).map(s => `<span class="chip on">${esc(s.text)}</span>`).join('');
  const recent = teamFixtures(W, W.user).filter(f => f.res).slice(-5).reverse();
  return `<section class="hero wide">${hero}</section>${GD.offer(W)}${inboxCard()}
  ${issues.length ? `<section class="card wide"><h3 class="warn">Team sheet needs a look</h3><p class="sub">${issues.map(esc).join('. ')}.</p><button class="btn sm" data-act="repair">Fix it for me</button></section>` : ''}
  ${W.uni ? YU.skillNote(W) + YU.targetCard(W, over || TR.seasonDone(W)) : ''}${W.uni && !over ? YU.ahead(W) + clubCard() + trainCard() : ''}${countyMood()}
  <section class="card"><h2>Where you stand</h2><div class="chips">${st}</div>${W.teams[W.user].div ? miniTable() : ''}</section>
  <section class="card"><h2>Recent results</h2>${recent.length ? `<ul class="list">${recent.map(f => `<li><button class="rowbtn" data-fx="${f.id}">${resultMark(f)}<span class="grow">${fxLine(f)}</span></button></li>`).join('')}</ul>` : '<p class="empty">No games played yet.</p>'}</section>
  <section class="card wide"><h2>News</h2><ul class="list news">${W.news.slice(0, W.uni ? 4 : 8).map(n => `<li><span class="sub" style="min-width:52px">${n.wk < 1 ? 'Pre' : 'Wk ' + n.wk}</span><span>${esc(n.text)}</span></li>`).join('') || '<li class="empty">Nothing yet.</li>'}</ul></section>`;
}
// ---------- training, and club games once you are out ----------
function trainCard() {
  const T = TR.ensure(W), by = DG.isOn(W, 'train') && DG.holder(W, 'train');
  const now = TR.legsOf(W, W.user), state = `Your fifteen are at ${now}% condition. Fitness built up: ${TR.fitWord(T.base)}.`;
  return `<section class="card traincard"><h2>This week's training</h2><p class="sub">${state}${by ? ` ${esc(by.n)} is choosing.` : ''}</p>
    ${by ? `<p style="margin:0"><b>${TR.PLAN[T.k][0]}</b> <span class="sub">${TR.PLAN[T.k][1]}</span></p><button class="btn alt sm" style="margin-top:8px" data-act="staff">Who decides</button>` : `<div class="opts">${Object.entries(TR.PLAN).map(([k, x]) => `<button data-train="${k}" aria-pressed="${T.k === k}"><b>${x[0]}</b><small>${x[1]}</small></button>`).join('')}</div>`}
    ${T.say ? `<p class="good" style="margin:8px 0 0">${esc(T.say)}</p>` : ''}</section>`;
}
function clubCard() {
  if (!TR.seasonDone(W)) return ''; const T = TR.ensure(W), ev = W.mv.ev, off = ev < 1 ? 'disabled' : '';
  return `<section class="card"><div class="row"><h2 class="grow" style="margin:0">Club games</h2><span class="sub">${evText(ev)}</span></div><p class="sub">Go looking for next year's panel. The men in your notebook can be rung this winter, and they will remember that you came.</p>
    ${T.saw ? `<p style="margin:0 0 8px">${esc(T.saw)}</p>` : ''}${T.watch.length ? `<ul class="list">${T.watch.map((w, i) => `<li><span class="ln">${w.p.line}</span><span class="grow"><b>${esc(w.p.n)}</b><br><span class="sub">${w.p.age}, rated ${TR.verdict(w)}</span></span>${w.seen < 3 ? `<button class="btn alt sm" data-watch="${i}" ${off}>See again</button>` : ''}<button class="drop" data-forget="${i}" aria-label="Cross out ${esc(w.p.n)}">✕</button></li>`).join('')}</ul>` : ''}
    <button class="btn sm" style="margin-top:8px" data-watch="new" ${off || (TR.full(W) ? 'disabled' : '')}>${TR.full(W) ? 'Notebook full' : 'Go to a game: 1 evening'}</button></section>`;
}
// ---------- inbox ----------
// Everything that wants something from you. `vital` ones cannot be dismissed; the rest can be hidden and brought back.
function allItems() {
  if (!W.uni) return [];
  const wk = n => (n <= 1 ? 'last week to answer' : `${n} weeks to answer`);
  const ds = DESK.waiting(W).map(d => ({ key: d.id, cat: d.type === 'lead' ? 'Leaders' : d.type === 'board' ? 'Board' : 'Decision', t: d.t, sub: d.x, when: wk(d.left), a: `data-story="${d.id}"`, vital: DG.big(d), d }));
  const ts = (W.mv?.talks || []).map(t => ({ key: `t${t.id}`, cat: 'Talks', t: `${W.players[t.pid]?.n || 'A player'} ${t.ask ? 'has asked you for something' : t.n <= 1 ? 'is about to decide' : t.kind === 'stay' ? 'may be leaving' : 'might join you'}`, sub: t.h[0] || '', when: t.n <= 1 ? 'decides this week' : `decides in ${t.n} weeks`, a: `data-talk="${t.id}"`, vital: t.n <= 1 || !!t.ask }));
  if (!ts.length && W.wk < 3 && W.mv?.free.length) ts.push({ key: `f${W.year}`, cat: 'Talks', t: 'Players could declare for you', sub: 'See who has a link to your county.', when: 'until 31 March', a: 'data-gotalks="1"' });
  const bk = backupDue(); if (bk) ts.push({ key: `bk${bk}`, cat: 'Backup', t: 'Save a backup of your career', sub: '', when: 'takes a few seconds', a: 'data-act="backup"', vital: false });
  return [...ds, ...ts].sort((x, y) => !!y.vital - !!x.vital);
}
const items = () => allItems().filter(x => x.vital || !DESK.isHidden(W, x.key));
const unread = () => Math.max(0, Math.min(W.news.length, (W.nn || 0) - (W.seen ?? (W.nn || 0))));
function inboxBadge() { const n = items().length; return n ? `<span class="nb" aria-label="${n} waiting">${n > 9 ? '9+' : n}</span>` : unread() || DG.get(W).fresh ? '<span class="nb dot" aria-label="News"></span>' : ''; }
const itemRow = (x, drop) => `<li ${!x.vital && drop ? 'data-drop' : ''}><button class="rowbtn" ${x.a}><span class="grow"><b>${esc(x.t)}</b><small>${esc(x.cat)}, ${esc(x.when)}</small></span>${x.vital || !drop ? '<span aria-hidden="true">›</span>' : ''}</button>${!x.vital && drop ? `<button class="drop" data-drop="${x.key}" aria-label="Dismiss: ${esc(x.t)}">✕</button>` : ''}</li>`;
function inboxCard() {
  if (!W.uni) return ''; const its = items(), f = DG.get(W).fresh; if (!its.length && !f) return '';
  return `<section class="card wide attn"><div class="row"><h2 class="grow" style="margin:0">Waiting for you</h2><button class="btn alt sm" data-page="inbox">Inbox</button></div>${its.length ? `<ul class="list items">${its.slice(0, 3).map(x => itemRow(x)).join('')}</ul>` : ''}${its.length > 3 || f ? `<p class="sub" style="margin:6px 0 0">${[its.length > 3 && `${its.length - 3} more in the inbox`, f && `your team handled ${f} thing${f > 1 ? 's' : ''}`].filter(Boolean).join('. ')}.</p>` : ''}</section>`;
}
function inbox() {
  const its = items(), must = its.filter(x => x.vital), can = its.filter(x => !x.vital), gone = allItems().length - its.length, g = DG.get(W), hand = its.filter(x => x.d && !x.vital && helper(x.d)), nNew = S.fresh || 0;
  return `${must.length ? `<section class="card wide attn"><h2>Needs an answer</h2><ul class="list items">${must.map(x => itemRow(x, 1)).join('')}</ul></section>` : ''}
  <section class="card wide"><div class="row"><h2 class="grow" style="margin:0">${must.length ? 'Can wait' : 'Inbox'}</h2>${gone ? `<button class="btn alt sm" data-act="undrop">Bring back ${gone}</button>` : ''}${can.length > 1 ? '<button class="btn alt sm" data-drop="all">Dismiss all</button>' : ''}</div>
    ${can.length ? `<ul class="list items">${can.map(x => itemRow(x, 1)).join('')}</ul><p class="sub" style="margin:6px 0 0">Dismissing decides nothing. What you leave alone is settled by your selector when its time is up.</p><p class="sub swipetip">Slide a message to the left to dismiss it.</p>` : `<p class="empty" style="margin:8px 0 0">${must.length ? 'Nothing else.' : 'Nothing needs you right now.'}</p>`}
    ${hand.length ? `<button class="btn alt sm" style="margin-top:8px" data-act="handall">Leave ${hand.length === 1 ? 'one' : hand.length} to your team</button>` : ''}</section>
  <section class="card wide"><div class="row"><h2 class="grow" style="margin:0">Your backroom team</h2><button class="btn alt sm" data-act="staff">Who decides</button></div>
    ${g.log.length ? `<ul class="list news">${g.log.slice(0, 5).map((x, i) => `<li class="${i < (S.staffNew || 0) ? 'unread' : ''}"><span class="sub" style="min-width:52px">Wk ${x.w}</span><span><b>${esc(x.by)}</b> ${esc(x.t)}</span></li>`).join('')}</ul>` : `<p class="sub" style="margin:8px 0 0">Hand over the decisions you do not care about, and what they do is listed here.</p>`}</section>
  <section class="card wide"><h2>News${nNew ? ` <span class="chip on">${nNew} new</span>` : ''}</h2><ul class="list news">${W.news.slice(0, 30).map((n, i) => `<li class="${i < nNew ? 'unread' : ''}"><span class="sub" style="min-width:52px">${n.wk < 1 ? 'Pre' : 'Wk ' + n.wk}</span><span>${esc(n.text)}</span></li>`).join('') || '<li class="empty">Nothing yet.</li>'}</ul></section>`;
}
const helper = d => { const k = DG.dutyOf(d); return k && DG.holder(W, k); };
function staffSheet() {
  const s = STAFF.ensure(W), ev = W.mv.ev;
  return `<section class="card"><h2>Who decides</h2><p class="sub">Hand something over and it stops reaching your inbox. Better people make better calls. Promises, players coming and going, and anything serious always stay with you.</p><ul class="list duties">${Object.entries(DG.DUTIES).map(([k, [t, , x]]) => { const h = DG.holder(W, k), on = DG.isOn(W, k); return `<li><span class="grow"><b>${t}</b><small>${x}</small><small>${esc(h.n)} ${DG.judgement(h.a)}.</small></span><div class="seg" role="group" aria-label="${t}"><button data-duty="${k}:0" aria-pressed="${!on}">Me</button><button data-duty="${k}:1" aria-pressed="${on}">Them</button></div></li>`; }).join('')}</ul></section>
  <section class="card"><div class="row"><h2 class="grow" style="margin:0">The team</h2><span class="sub">${ev} evening${ev === 1 ? '' : 's'} left</span></div><p class="sub">Ability is out of 20 and 10 changes nothing. Bringing somebody in takes an evening and some goodwill with the board.</p>
  ${STAFF.team(W).map(x => { const c = s.pool.list.filter(y => y.role === x.role); return `<details><summary>${STAFF.ROLES[x.role][0]}: ${esc(x.n)} <span class="num">${x.a}</span></summary><p class="sub">${STAFF.word(x.a)}. ${STAFF.ROLES[x.role][1]}</p>${c.length ? `<div class="opts">${c.map(y => `<button data-hire="${y.id}" ${ev < 1 ? 'disabled' : ''}><b>${esc(y.n)}, ${y.a}</b><small>${STAFF.word(y.a)}. Costs ${STAFF.cost(y)} board confidence.</small></button>`).join('')}</div>` : '<p class="sub">Nobody else is available this year.</p>'}</details>`; }).join('')}</section>`;
}
function storySheet() {
  const x = DESK.waiting(W).find(p => p.id === O.sid);
  if (O.done) return `<section class="card"><h2>${esc(O.head)}</h2><p>${esc(O.done)}</p><button class="btn" data-act="close">Continue</button></section>`;
  if (!x) return '<section class="card"><p class="empty">That one has been settled.</p></section>';
  const h = helper(x), two = x.ch.length === 2;
  return `<section class="card deck"><h2>${esc(x.t)}</h2><p>${esc(x.x)}</p>${two ? pairButtons(...x.ch.map((c, i) => [`data-choose="${i}"`, esc(c[0]), esc(c[1])])) : `<div class="opts">${x.ch.map((c, i) => `<button data-choose="${i}"><b>${esc(c[0])}</b><small>${esc(c[1])}</small></button>`).join('')}</div>`}${swipeTip(!two)}</section>
  <section class="card"><p class="sub" style="margin:0">${x.left <= 1 ? 'Your selector will answer for you if this is left another week.' : `You have ${x.left} weeks to answer.`}</p>${h ? `<button class="btn alt sm" style="margin-top:8px" data-act="letthem">Let ${esc(h.n)} decide</button><p class="sub" style="margin:6px 0 0">${esc(h.n)} ${DG.judgement(h.a)}.</p>` : ''}</section>`;
}
const meter = (l, v, word) => `<div class="meter"><span>${l}</span><b>${word}</b><span class="bar"><i style="width:${Math.round(v)}%;background:${v < 25 ? 'var(--bad)' : v < 45 ? 'var(--warn)' : 'var(--good)'}"></i></span></div>`;
function countyMood() {
  const u = W.uni; if (!u) return '';
  const sq = squadOf(W, W.user), mo = sq.reduce((a, p) => a + (p.mo ?? 60), 0) / sq.length, d = VO.dealLine(W), th = UNI.themeOf(W);
  return `<section class="card"><div class="row" style="margin-bottom:8px"><h2 class="grow" style="margin:0">Around the county</h2><button class="btn alt sm" data-act="story">Your story</button></div>
    <div class="meters">${meter('Board', W.board.conf, VO.boardWord(W.board.conf))}${meter('Public', u.fans, VO.fanWord(u.fans))}${meter('Panel', mo, VO.moodWord(mo))}</div>
    ${BD.ultLine(W) ? `<p class="bad" style="margin:8px 0 0"><b>${BD.ultLine(W)}</b></p>` : ''}${d ? `<p class="sub" style="margin:8px 0 0"><b>Your promise:</b> ${esc(d.t)}. ${esc(d.sub)}.</p>` : ''}${u.sea.theme !== 'none' ? `<p class="sub" style="margin:4px 0 0"><b>This year:</b> ${esc(th[0])}. ${esc(th[1])}</p>` : ''}
    ${(u.voices || []).map(v => `<blockquote>${esc(v[2])}<cite>${esc(v[0])}, ${esc(v[1])}</cite></blockquote>`).join('')}</section>`;
}
function careerSheet() {
  const u = W.uni, T = u.tot || { g: 0, w: 0 }, R = u.rec || {};
  const row = (l, v) => (v ? `<li><span class="grow">${l}</span><b>${esc(v)}</b></li>` : '');
  return `<section class="card"><h2>${esc(u.you?.n || 'The manager')}</h2><p class="sub">${u.you ? `${UNI.PASTS[u.you.past][0]} · ` : ''}${T.g} games, ${T.w} won${T.g ? ` (${Math.round(100 * T.w / T.g)}%)` : ''}${u.kept ? ` · ${u.kept} promise${u.kept > 1 ? 's' : ''} kept` : ''}</p><ul class="list">${row('Biggest win', R.big && `${R.big[1]} (${R.big[2]})`)}${row('Heaviest defeat', R.bad && `${R.bad[1]} (${R.bad[2]})`)}${row('Best run', R.run && `${R.run} wins`)}</ul></section>
    <section class="card"><h3>As it happened</h3><ul class="list tale">${u.log.map(x => `<li class="${x.k}"><span class="sub">${x.s}<br>${esc(x.r)}</span><span>${esc(x.t)}</span></li>`).join('') || '<li class="empty">Your story starts with the first game.</li>'}</ul></section>`;
}
function winterSheet() {
  const ds = O.deals;
  return `<section class="hero"><p class="eyebrow">Pre-season</p><h1>${W.year}</h1><p class="meta" style="margin:0">${esc(UNI.themeOf(W)[0])}. ${esc(UNI.themeOf(W)[1])}</p></section>
    ${O.heard.length ? `<section class="card"><h3>What you hear over the winter</h3><ul class="list news">${O.heard.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}
    ${ds ? `<section class="card"><h3>What do you promise the board this time?</h3>${pickRows(ds.map((d, i) => [i, d.t, `${VO.DEALS[d.k].years} season${VO.DEALS[d.k].years > 1 ? 's' : ''} · keep it +${VO.DEALS[d.k].up}, miss it −${VO.missCost(P ? P.W : W, d.k)} board confidence`]), 'newdeal', O.pick)}</section>` : ''}
    <button class="btn" data-act="winterdone">Start the season</button>`;
}
function rivalLine(id) {
  const c = UNI.managerOf(W, id); if (!c) return '';
  const rel = c.rel <= -2 ? ' There is bad blood between you.' : c.rel >= 3 ? ' An old friend.' : '';
  return `<section class="card"><h3>In the other corner</h3><p style="margin:0"><b>${esc(c.n)}</b> <span class="sub">${UNI.STYLES[c.st][0]} · ${UNI.TEMPERS[c.tm]}</span><br><span class="sub">${UNI.STYLES[c.st][1]}.${rel}</span></p></section>`;
}
function miniTable() {
  const d = W.teams[W.user].div; const t = table(W, `D${d}`);
  return `<table style="margin-top:8px"><thead><tr><th>Division ${divName(d)}</th><th>P</th><th>W</th><th>D</th><th>L</th><th>Diff</th><th>Pts</th></tr></thead><tbody>${t.map((r, i) => `<tr class="${r.id === W.user ? 'me' : ''} ${i < 2 && d > 1 ? 'up' : ''} ${downRow(d, i) ? 'down' : ''}"><td>${i + 1}. ${esc(tn(r.id))}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.f - r.a > 0 ? '+' : ''}${r.f - r.a}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>`;
}

// ---------- squad ----------
function squad() {
  const seg = `<div class="seg wide vtabs" role="group" aria-label="Squad view">${[['team', 'Team'], ['players', 'Panel'], ...(W.uni ? [['talks', `Talks${W.mv?.talks.length ? ` (${W.mv.talks.length})` : ''}`], ['lead', 'Leaders']] : []), ['tactics', 'Tactics']].map(([k, l]) => `<button data-sq="${k}" aria-pressed="${S.squad === k}">${l}</button>`).join('')}</div>`;
  return seg + ({ team: teamSheet, players: panel, talks: talksView, lead: leadView, tactics: tacticsView })[S.squad]();
}
function slotCell(i) {
  const t = W.teams[W.user]; const pid = t.sheet.xi[i]; const p = W.players[pid]; const line = CONFIG.slots[i];
  const f = p ? fit(p, line) : 0;
  return `<button class="slot ${S.sel === 'x' + i ? 'sel' : ''} ${!p || p.inj || p.ban ? 'off' : ''}" data-slot="x${i}" aria-label="${esc(CONFIG.slotNames[i])}: ${esc(p?.n || 'empty')}"><b>${esc(p ? p.n.split(' ').slice(-1)[0] : '—')}</b><i>${i + 1} · ${line}${p ? ' · ' + f : ''}${p && p.cond < 66 ? ' <span style="color:#ffc857">tired</span>' : ''}</i></button>`;
}
function teamSheet() {
  const t = W.teams[W.user]; if (!t.sheet) autoPick(W, W.user);
  const rows = [[12, 13, 14], [9, 10, 11], [7, 8], [4, 5, 6], [1, 2, 3], [0]];
  const pitch = `<div class="pitch" aria-label="Starting fifteen">${rows.map(r => `<div class="pline">${r.map(slotCell).join('')}</div>`).join('')}</div>`;
  const bench = t.sheet.bench.map((pid, i) => { const p = W.players[pid]; return `<li><button class="prow ${S.sel === 'b' + i ? 'sel' : ''}" data-slot="b${i}"><span class="ln">${p.line}</span><span>${esc(p.n)}${S.sel === 'b' + i ? ' ◂' : ''}<br><span class="sub">${p.age} · cond ${Math.round(p.cond)}%</span></span><span class="r">${ratingFor(p)}</span><span></span></button></li>`; }).join('');
  let picker = '';
  if (S.sel) {
    const isX = S.sel[0] === 'x', idx = +S.sel.slice(1);
    const line = isX ? CONFIG.slots[idx] : null;
    const cur = isX ? t.sheet.xi[idx] : t.sheet.bench[idx];
    const cands = squadOf(W, W.user).filter(p => p.id !== cur).map(p => ({ p, v: line ? fit(p, line) : ratingFor(p) })).sort((a, b) => b.v - a.v);
    const where = pid => t.sheet.xi.includes(pid) ? 'In team' : t.sheet.bench.includes(pid) ? 'Bench' : '';
    picker = `<section class="card"><h3>${isX ? esc(CONFIG.slotNames[idx]) : 'Bench place ' + (idx + 1)}: pick a player</h3><ul class="list">${cands.map(({ p, v }) => `<li><button class="prow" data-put="${p.id}" ${p.inj || p.ban ? 'disabled' : ''}><span class="ln">${p.line}</span><span>${esc(p.n)}<br><span class="sub">${p.inj ? `<span class="bad">Injured ${p.inj} wk</span>` : p.ban ? '<span class="bad">Suspended</span>' : `${where(p.id) || 'Not selected'} · cond ${Math.round(p.cond)}%`}</span></span><span class="r">${v}</span><span class="sub">${line && p.line !== line ? 'out of line' : ''}</span></button></li>`).join('')}</ul></section>`;
  }
  return `<section class="card wide"><div class="row"><h2 class="grow">Starting fifteen</h2><span class="sub">Rating ${teamRating(W, W.user)}</span><button class="btn alt sm" data-act="autopick">Auto-pick</button></div>
    <p class="sub">Tap a position, then pick who plays there. The number under each name is his rating in that position. Anyone under 66% condition is marked tired and will play below it.</p>${pitch}</section>
    ${picker}
    <section class="card"><h2>Bench (${t.sheet.bench.length}/${BENCH})</h2><p class="sub">${HURL() ? `${CONFIG.subs.champ} subs allowed in league and championship.` : `${CONFIG.subs.league} subs allowed in the ${CONFIG.startYear} league (trial), ${CONFIG.subs.champ} in the championship.`}</p><ul class="list">${bench}</ul></section>`;
}
function panel() {
  const ps = squadOf(W, W.user);
  const key = { r: p => -ratingFor(p), line: p => CONFIG.lines.indexOf(p.line) * 100 - ratingFor(p), age: p => p.age, sc: p => -(p.sc.g * 3 + p.sc.p) }[S.sort];
  ps.sort((a, b) => key(a) - key(b));
  const t = W.teams[W.user];
  const role = id => t.sheet.xi.includes(id) ? 'Starter' : t.sheet.bench.includes(id) ? 'Bench' : '';
  return `<section class="card wide"><div class="row"><h2 class="grow">Panel (${ps.length})</h2></div>
  <div class="seg" role="group" aria-label="Sort">${[['r', 'Rating'], ['line', 'Position'], ['age', 'Age'], ['sc', 'Scoring']].map(([k, l]) => `<button data-sort="${k}" aria-pressed="${S.sort === k}">${l}</button>`).join('')}</div>
  <ul class="list">${ps.map(p => `<li><button class="prow" data-player="${p.id}"><span class="ln">${p.line}</span><span>${esc(p.n)}${p.gen ? ' <span class="tag">gen</span>' : ''}<br><span class="sub">${p.age}${p.club ? ` · ${esc(p.club)}` : ''} · ${role(p.id) || 'Squad'}${p.inj ? ` · <span class="bad">injured ${p.inj} wk</span>` : ''}${p.ban ? ' · <span class="bad">suspended</span>' : ''}${p.sc.apps ? ` · ${p.sc.apps} apps, ${p.sc.g}-${p.sc.p}` : ''}</span></span><span class="r">${ratingFor(p)}</span><span><span class="bar" title="Condition"><i style="width:${p.cond}%"></i></span></span></button></li>`).join('')}</ul></section>`;
}
const TAC_HELP = {
  style: ['Approach', 'Attacking creates more and gives more away. Defensive packs bodies behind the ball, but leaves the arc open.'],
  kickout: ['Your kick-outs', 'Short is safe until they push up. Long is a contest, and winning one puts you on the attack.'],
  press: ['Their kick-outs', 'Pushing up squeezes the short one. Dropping off crowds the long one.'],
  range: ['Shooting', 'From distance means more two-pointers, best against a packed defence. Working it in finds goals against teams that push on.'],
};
const segRow = (attr, k, title, help, opts, cur) => `<section class="card"><h3>${title}</h3><p class="sub">${help}</p><div class="seg" role="group" aria-label="${title}">${opts.map(([v, l]) => `<button data-${attr}="${k}:${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div></section>`;
function tacticsView() {
  const tac = W.tactics[W.user] = { ...defaultTactics(), ...W.tactics[W.user] };
  if (HURL()) return segRow('tac', 'style', 'Approach', 'Attacking creates more chances and gives more away. Defensive packs bodies behind the ball.', Object.entries(TACTICS.style), tac.style)
    + segRow('tac', 'kickout', 'Puck-outs', 'Short puck-outs are usually kept. Long ones are a contest that favours strong half-forwards and midfielders.', Object.entries(TACTICS.kickout), tac.kickout)
    + segRow('tac', 'range', 'Shooting', 'Shooting from distance means more shots at the posts, at a lower success rate. Working it in means fewer, better chances.', Object.entries(TACTICS.range), tac.range) + autoCard();
  const B = PB.book(W), seg = S.tv || 'base';
  const head = `<div class="seg wide" role="group" aria-label="Tactics">${[['base', 'Shape'], ['plays', 'Playbook'], ['late', 'Match plan'], ['saved', 'Saved']].map(([k, l]) => `<button data-tv="${k}" aria-pressed="${seg === k}">${l}</button>`).join('')}</div>`;
  if (seg === 'plays') return head + DU.mineCard(W, foeSeen()) + Object.entries(PB.FAMILY).map(([f, [t, d]]) => `<section class="card"><h3>${t}</h3><p class="sub">${d}</p><div class="opts">${Object.entries(PB.PLAYS).filter(([, p]) => p.f === f).map(([k, p]) => { const kn = Math.round(PB.known(W, k) * 100), tp = PB.tape(W, k); return `<button data-play="${k}" aria-pressed="${tac.plays?.[f] === k}"><b>${p.n}</b><small>${p.d}</small><small>Best against ${TACWORD(p.beats)}. Read by ${TACWORD(p.fails)}.</small><span class="know"><span class="bar"><i style="width:${kn}%"></i></span><small>${kn}% learned${tp >= 0.5 ? ' · <span class="bad">rivals can read it</span>' : tp >= 0.24 ? ' · <span class="warn">rivals are noticing</span>' : ''}</small></span></button>`; }).join('')}</div></section>`).join('') + '<p class="sub wide">Carry up to one from each group. Playing it teaches it, and shows it to everybody else. Rest a play and it goes fresh again.</p>';
  if (seg === 'late') return head + [['mark', 'Mark a danger man', PB.MARK], ['lead', 'In front after 55 minutes', PB.LEAD], ['chase', 'Behind after 55 minutes', PB.CHASE]].map(([k, t, O]) => `<section class="card"><h3>${t}</h3><div class="opts two">${Object.entries(O).map(([v, x]) => `<button data-tac="${k}:${v}" aria-pressed="${tac[k] === v}"><b>${x[0]}</b><small>${x[1]}</small></button>`).join('')}</div></section>`).join('') + autoCard();
  if (seg === 'saved') return head + `<section class="card wide"><h3>Saved game plans</h3><p class="sub">Keep three complete set-ups, plays and match plan included.</p><ul class="list">${[0, 1, 2].map(i => { const p = B.plans[i]; return `<li><span class="grow"><b>Plan ${'ABC'[i]}</b><br><span class="sub">${p ? `${TACTICS.style[p.style]}, ${TACTICS.kickout[p.kickout].toLowerCase()} kick-outs, ${TACTICS.press[p.press].toLowerCase()}, ${TACTICS.range[p.range].toLowerCase()}` : 'Empty'}</span></span>${p ? `<button class="btn sm" data-loadplan="${i}">Use</button>` : ''}<button class="btn alt sm" data-saveplan="${i}">Save</button></li>`; }).join('')}</ul></section>`;
  return head + Object.entries(TAC_HELP).map(([k, [t, h]]) => segRow('tac', k, t, h, Object.entries(TACTICS[k]), tac[k])).join('');
}
const TACWORD = ([g, v]) => ({ 'press:push': 'teams that push up', 'press:drop': 'teams that drop off', 'press:mixed': 'teams that mix their press', 'style:def': 'a packed defence', 'style:att': 'an attacking side', 'kickout:long': 'long kick-out teams', 'kickout:short': 'short kick-out teams', 'range:high': 'long-range shooters', 'range:low': 'teams that work it in' })[`${g}:${v}`];
const autoCard = () => `<section class="card"><h3>Substitutions</h3><label class="row"><input type="checkbox" data-act="auto" ${W.auto ? 'checked' : ''}> <span>Let my assistant make changes in the second half</span></label></section>`;
// What you think you know about the next opponent. The free tip is a hunch; an evening's work gives you more, and it is right more often.
// How your scouts see the next side you play: right most of the time, and more often once you have sent someone to watch them.
function foeSeen() {
  const f = nextFixture(W, W.user); if (!f || !W.uni) return null; const opp = f.h === W.user ? f.a : f.h, full = PB.book(W).scout === f.id;
  return { id: opp, tac: PB.scoutRead(`${W.seed}|${W.year}|${f.id}`, { ...defaultTactics(), ...L.sideFor(W, opp, f).tactics }, full, STAFF.head(W, 'anal')?.a) };
}
function scoutCard(f, opp) {
  if (HURL() || !W.uni) return '';
  const real = { ...defaultTactics(), ...L.sideFor(W, opp, f).tactics }, mine = { ...defaultTactics(), ...W.tactics[W.user] }, full = PB.book(W).scout === f.id, a = STAFF.head(W, 'anal')?.a;
  const their = PB.scoutRead(`${W.seed}|${W.year}|${f.id}`, real, full, a), tips = PB.advice(mine, their), shown = full ? tips : tips.slice(0, 1), pct = Math.round(PB.sure(full, a) * 100), habit = PB.habitText(W);
  const star = danger({ on: W.teams[opp].sheet.xi.map((id, i) => ({ p: W.players[id], line: CONFIG.slots[i] })) });
  return `<section class="card"><div class="row"><h3 class="grow">Scouting</h3>${full ? '' : `<button class="btn alt sm" data-act="scout" ${W.mv?.ev ? '' : 'disabled'}>Full report: 1 evening</button>`}</div>
    <p class="sub">${full ? 'Your analyst has watched them.' : 'Only a hunch so far.'} Each of these is right about ${pct}% of the time.</p>
    <ul class="list news">${shown.map(t => `<li><span class="grow">${t.text}</span>${t.done ? '<b class="good">Set</b>' : `<button class="btn alt sm" data-tac="${t.set.join(':')}">Do it</button>`}</li>`).join('') || '<li>Nothing stands out in how they set up.</li>'}
    ${full ? PB.reads(mine.plays, their, PB.allPlays(W)).map(([v, t]) => `<li class="${v > 0 ? 'good' : 'bad'}">${t}</li>`).join('') : ''}${full && star ? `<li>Danger man: <button data-player="${star.p.id}"><b>${esc(star.p.n)}</b></button> (${ratingFor(star.p)}). ${mine.mark === 'star' ? '<b class="good">Marked</b>' : '<button class="btn alt sm" data-tac="mark:star">Mark him</button>'}</li>` : ''}</ul>
    ${habit.length ? `<p class="warn" style="margin:8px 0 0">You have ${habit.join(' and ')} three games running. They will have noticed.</p>` : ''}</section>`;
}
function reviewCard(f) {
  if (!f.res?.rv || HURL()) return ''; const us = f.h === W.user ? 0 : 1; if (![f.h, f.a].includes(W.user)) return '';
  return `<section class="card"><h3>What worked</h3><ul class="list news">${PB.review(f.res.rv[us], f.res.rv[1 - us], f.res.win === W.user, PB.allPlays(W)).map(([v, t]) => `<li><b class="${v > 0 ? 'good' : v < 0 ? 'bad' : 'sub'}">${v > 0 ? '▲' : v < 0 ? '▼' : '•'}</b><span>${t}</span></li>`).join('')}</ul></section>${BU.report(f.res.box?.[us])}`;
}

// ---------- talks: keeping men, and winning them ----------
const evText = n => (n === 1 ? '1 evening left this week' : `${n} evenings left this week`);
const weeksText = n => (n <= 1 ? 'decides this week' : `decides in ${n} weeks`);
const leaderLines = V => `<p style="margin:0 0 6px"><b>${V.word}</b></p><ul class="list news">${V.all.map(x => `<li><b class="${x.v > 0.3 ? 'good' : x.v < -0.3 ? 'bad' : 'sub'}">${x.v > 0.3 ? '▲' : x.v < -0.3 ? '▼' : '•'}</b><span><b>${esc(surname(x.p.n))}</b> "${x.t}"</span></li>`).join('')}</ul>`;
function leadView() {
  const g = LD.ensure(W), no = LD.canMeet(W), C = LD.circles(W), slots = [['cap', 'Captain', g.cap], ['vice', 'Vice-captain', g.vice], ...g.g.map((id, i) => [i, 'Leader', id])];
  const row = ([k, role, id]) => { const p = W.players[id], v = p && LD.influence(W, p); return `<li><button class="prow lead" data-lslot="${k}" aria-pressed="${S.ls === String(k)}"><span>${p ? `<b>${esc(p.n)}</b>` : '<b class="warn">Nobody</b>'} <span class="sub">${role}</span><br><span class="sub">${p ? `${LD.VOICES[LD.voiceOf(p)][0]}: ${LD.VOICES[LD.voiceOf(p)][1]} ${LD.weightWord(v)}${C[id].length ? `, ${C[id].length} look to him` : ''}.` : 'Tap to choose.'}</span></span><span class="r">${p ? Math.round(v) : ''}</span></button></li>`; };
  const pick = S.ls == null ? '' : `<section class="card"><h3>Choose your ${slots.find(s => String(s[0]) === S.ls)?.[1].toLowerCase() || 'leader'}</h3><p class="sub">The number is how much the panel listens to him, out of 20.</p><ul class="list">${LD.eligible(W).slice(0, 14).map(p => `<li><button class="prow lead" data-lpick="${p.id}"><span>${esc(p.n)} <span class="sub">${LD.roleName(W, p.id) || `${p.line}, ${p.age}`} · ${LD.VOICES[LD.voiceOf(p)][0]}</span></span><span class="r">${Math.round(LD.influence(W, p))}</span></button></li>`).join('')}</ul></section>`;
  return `<section class="card wide"><div class="meters">${meter('Trust', g.trust, LD.trustWord(g.trust))}</div><p class="sub" style="margin:8px 0 0">${g.trust >= LD.CALL_TRUST ? 'They trust you enough to ring players for you. Look for it in Talks.' : `At ${LD.CALL_TRUST} trust they will ring players for you. You are at ${Math.round(g.trust)}.`}</p></section>
    <section class="card"><h3>Leadership group</h3><ul class="list">${slots.map(row).join('')}</ul></section>${pick}
    <section class="card"><h3>Call a meeting</h3>${no ? `<p class="sub">${no}</p>` : ''}<div class="opts">${Object.entries(LD.AGENDA).map(([k, x]) => `<button data-meet="${k}" ${no ? 'disabled' : ''}><b>${x[0]}</b><small>${x[1]}</small></button>`).join('')}</div></section>
    ${g.log.length ? `<section class="card"><h3>Lately</h3><ul class="list news">${g.log.slice(0, 6).map(x => `<li><span class="sub" style="min-width:44px">${x.w < 1 ? 'Pre' : 'Wk ' + x.w}</span><span>${esc(x.t)}</span></li>`).join('')}</ul></section>` : ''}`;
}
function talksView() {
  const M = MV.ensure(W), T = W.teams[W.user], P = pid => W.players[pid];
  const row = t => { const p = P(t.pid), s = MV.standing(W, t); return `<li><button class="prow talk" data-talk="${t.id}"><span class="ln">${p.line}</span><span>${esc(p.n)}<br><span class="sub">${t.kind === 'stay' ? MV.WHY[t.why][0] : 'Could join you'} · ${weeksText(t.n)}</span></span><span class="r">${ratingFor(p)}</span><span class="st ${t.ask ? 'ask' : s[0]}">${t.ask ? 'Asks' : { lead: 'Ahead', even: 'Level', behind: 'Behind', '?': 'Unsure' }[s[0]]}</span></button></li>`; };
  const stay = M.talks.filter(t => t.kind === 'stay'), join = M.talks.filter(t => t.kind === 'join'), free = M.free.filter(f => P(f.pid) && !MV.talkOf(W, f.pid));
  const left = MV.CLOSE - W.wk;
  return `<section class="card wide"><div class="row"><h2 class="grow" style="margin:0">Talks</h2><span class="chip on">${evText(M.ev)}</span></div><p class="sub" style="margin:4px 0 0">You have two evenings a week. ${left >= 0 ? `Declarations for your county close on 31 March, ${left ? `${left} week${left > 1 ? 's' : ''} away` : 'this week'}.` : 'Declarations closed on 31 March.'} ${MV.wordText(M.word)}.</p></section>
    <section class="card"><h3>Wavering</h3><ul class="list">${stay.map(row).join('') || '<li class="empty">Everyone on your panel is committed for now.</li>'}</ul></section>
    <section class="card"><h3>Coming in</h3><ul class="list">${join.map(row).join('')}${MV.canJoin(W) ? free.map(f => { const p = P(f.pid); return `<li><button class="prow talk" data-ring="${p.id}"><span class="ln">${p.line}</span><span>${esc(p.n)}<br><span class="sub">${p.age} · ${esc(f.link)}</span></span><span class="r">${ratingFor(p)}</span><span class="chip">Ring</span></button></li>`; }).join('') : ''}${!join.length && !(MV.canJoin(W) && free.length) ? '<li class="empty">Nobody with a link to the county is free until next winter.</li>' : ''}</ul></section>
    <section class="card wide"><h3>Your panel: ${T.players.length} of ${MV.CAP}</h3><p class="sub">Short of bodies? Bring in an under-20 for one evening's work. To let someone go, open him from the Panel list.</p><button class="btn alt sm" data-act="callup" ${M.ev < 1 || !MV.callUpsLeft(W) || T.players.length >= MV.CAP ? 'disabled' : ''}>Call up an under-20 (${MV.callUpsLeft(W)} left)</button></section>`;
}
function talkSheet() {
  const M = MV.ensure(W), t = M.talks.find(x => x.id === O.tid);
  if (!t) return `<section class="card"><p>${esc(O.done || 'He has made up his mind.')}</p><button class="btn" data-act="close">Back</button></section>`;
  const p = W.players[t.pid], s = MV.standing(W, t), dis = M.ev < 1 || t.ask ? 'disabled' : '';
  return `<section class="card"><div class="row"><span class="ln">${p.line}</span><h2 class="grow" style="margin:0">${esc(p.n)}</h2><span style="font:800 26px var(--display)">${ratingFor(p)}</span></div>
      <p class="sub" style="margin:2px 0 6px">Age ${p.age} · ${weeksText(t.n)} · ${MV.relWord(p)}${t.seen ? ` · ${MV.WANTS[MV.topWant(p)][1]}` : ''}</p>
      <p style="margin:0"><b class="${s[0] === 'behind' ? 'bad' : s[0] === 'lead' ? 'good' : ''}">${s[1]}</b> <span class="sub">Against you: ${esc(MV.rivalsIn(W, t).join(', '))}.</span></p></section>
    ${t.ask ? `<section class="card ask2"><h3>${MV.ASK[t.ask][1]}</h3><p class="sub">${MV.ASK[t.ask][2]}</p><div class="opts"><button data-ans="0"><b>Yes</b></button><button data-ans="1"><b>Meet him halfway</b></button><button data-ans="2"><b>No</b></button></div></section>`
    : `<section class="card"><div class="row"><h3 class="grow">Spend an evening</h3><span class="sub">${evText(M.ev)}</span></div><div class="opts two">${Object.entries(MV.PITCH).map(([k, x]) => `<button data-pitch="${k}" ${dis}><b>${x[0]}</b><small>${x[1]}</small></button>`).join('')}</div></section>
    ${LD.caller(W, t) ? `<section class="card"><div class="row"><span class="grow"><b>${esc(LD.caller(W, t).n)}</b> would ring him for you. <span class="sub">One call a leader each season. Costs you no time.</span></span><button class="btn sm" data-act="leadcall">Ask him</button></div></section>` : ''}
    ${t.pr ? '' : `<section class="card"><h3>Give him your word</h3><p class="sub">One promise each. It costs no time, but you have to keep it.</p><div class="opts">${Object.entries(MV.ASK).map(([k, x]) => `<button data-word="${k}"><b>${x[0]}</b><small>${x[2]}</small></button>`).join('')}</div></section>`}`}
    <section class="card"><h3>What your leaders say</h3>${leaderLines(LD.views(W, p, t.kind === 'join' ? 'in' : 'out'))}</section>
    <section class="card"><h3>So far</h3><ul class="list news">${t.h.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
    ${t.kind === 'stay' ? `<button class="btn alt" data-act="bless">Let him go with your blessing</button>` : ''}`;
}

// ---------- fixtures ----------
function fixtures() {
  const seg = `<div class="seg wide vtabs" role="group" aria-label="Fixtures">${[['mine', 'My games'], ['week', 'This week'], ['all', 'All']].map(([k, l]) => `<button data-fxv="${k}" aria-pressed="${S.fx === k}">${l}</button>`).join('')}</div>`;
  let list;
  if (S.fx === 'mine') list = teamFixtures(W, W.user);
  else if (S.fx === 'week') { const wk = W.fx.some(f => f.wk === W.wk) ? W.wk : Math.min(...W.fx.filter(f => f.wk > W.wk).map(f => f.wk)); list = W.fx.filter(f => f.wk === wk); }
  else list = W.fx.slice().sort((a, b) => a.wk - b.wk || a.id - b.id);
  let out = '', last = null;
  for (const f of list) {
    const head = `${weekLabel(W, f.wk)} · ${compLabel(f)}`;
    if (head !== last) { out += `</ul><p class="wk">${esc(head)}</p><ul class="list">`; last = head; }
    out += `<li><button class="rowbtn" data-fx="${f.id}">${f.h === W.user || f.a === W.user ? resultMark(f) : ''}<span class="grow">${fxLine(f)}</span></button></li>`;
  }
  return seg + `<section class="card wide"><ul class="list">${out}</ul>${list.length ? '' : '<p class="empty">No fixtures this week.</p>'}<p class="sub" style="margin-top:8px">Knockout games appear after each draw. Weeks follow the GAA's 2027 master fixture schedule; exact days and venues are estimates.</p></section>`;
}

// ---------- tables ----------
function tables() {
  const seg = `<div class="seg wide vtabs" role="group" aria-label="Competition">${[['league', 'League'], ['prov', 'Provincial'], ['sfc', HURL() ? 'MacCarthy' : 'Sam Maguire'], ['tc', HURL() ? 'McDonagh' : 'Tailteann'], ['hon', 'Honours']].map(([k, l]) => `<button data-tbl="${k}" aria-pressed="${S.tbl === k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (S.tbl === 'league') {
    const d = S.div; const t = table(W, `D${d}`); const fin = W.fx.find(f => f.comp === 'NFL' && f.grp === `D${d}` && f.stage === 'F');
    body = `<div class="seg wide" role="group" aria-label="Division">${W.comps.NFL.divs.map((_, k) => k + 1).map(i => `<button data-div="${i}" aria-pressed="${d === i}">Div ${divName(i)}</button>`).join('')}</div>
    <section class="card wide">${leagueTable(t, d)}
    <p class="sub" style="margin-top:8px">Two points for a win, one for a draw. Top two play the ${d === 1 ? 'league final' : 'divisional final and go up'}${d < W.comps.NFL.divs.length ? '; bottom two go down' : ''}. Ties split on scoring difference, then scores for.${HURL() ? ' Seven teams, so each team has one weekend off.' : ''}</p>
    ${fin ? `<h3>${d === 1 ? 'League final' : 'Division ' + divName(d) + ' final'}</h3>${fxLine(fin)}` : ''}</section>`;
  } else if (S.tbl === 'prov' && HURL()) {
    const mine = W.teams[W.user].prov; const pv = PROVINCES.includes(S.prov) ? S.prov : PROVINCES.includes(mine) ? mine : 'Munster';
    const P = W.comps.PROV[pv];
    const rr = W.fx.filter(f => f.comp === 'PROV' && f.grp === pv && f.stage !== 'F');
    body = `<div class="seg wide" role="group" aria-label="Province">${PROVINCES.map(p => `<button data-prov="${p}" aria-pressed="${pv === p}">${p}</button>`).join('')}</div>
    <section class="card wide"><h2>${pv} Senior Hurling Championship</h2>${P.champ ? `<p><b>Champions: ${esc(tn(P.champ))}</b></p>` : ''}${leagueTable(table(W, pv, 'PROV', P.teams), 0, i => i < 2 ? 'up' : i === 2 ? 'mid' : '')}
    <p class="sub" style="margin-top:8px">Round robin: top two meet in the ${pv} final, third goes into an All-Ireland quarter-final.${pv === 'Leinster' ? ' The bottom team drops to the Joe McDonagh Cup.' : ''}</p></section>`
      + koCard([...[1, 2, 3, 4, 5].map(k => [`Round ${k}`, rr.filter(f => f.stage === 'R' + k).map(f => f.id)]).filter(x => x[1].length), ...P.rounds.map(r => [STAGE[r.stage], r.fx])], 'Fixtures', null);
  } else if (S.tbl === 'prov') {
    const pv = S.prov || W.teams[W.user].prov;
    body = `<div class="seg wide" role="group" aria-label="Province">${PROVINCES.map(p => `<button data-prov="${p}" aria-pressed="${pv === p}">${p}</button>`).join('')}</div>` + koCard(W.comps.PROV[pv].rounds.map(r => [STAGE[r.stage], r.fx]), `${pv} Senior Football Championship`, W.comps.PROV[pv].champ);
  } else if (S.tbl === 'tc' && HURL()) {
    const T = W.comps.TC;
    const rr = W.fx.filter(f => f.comp === 'TC' && /^R\d$/.test(f.stage));
    body = `<section class="card wide"><h2>Joe McDonagh Cup</h2>${T.champ ? `<p><b>Winners: ${esc(tn(T.champ))}</b></p>` : ''}${leagueTable(table(W, 'TC', 'TC', T.teams), 0, i => i === 0 ? 'up' : i < 3 ? 'mid' : '')}
    <p class="sub" style="margin-top:8px">Six teams, one round robin. Second plays third in the semi-final and the winners meet the table-toppers in the final. The winners go up to the Leinster SHC next year.</p></section>`
      + koCard([...[1, 2, 3, 4, 5].map(k => [`Round ${k}`, rr.filter(f => f.stage === 'R' + k).map(f => f.id)]).filter(x => x[1].length), ...['SF', 'F'].filter(k => T.rounds[k]).map(k => [STAGE[k], T.rounds[k]])], 'Fixtures', null);
  } else if (S.tbl === 'sfc' && HURL()) {
    const C = W.comps.SFC; const rounds = ['QF', 'SF', 'F'].filter(k => C.rounds[k]).map(k => [STAGE[k], C.rounds[k]]);
    body = `<section class="card wide"><p class="sub">The Munster and Leinster champions go straight to the semi-finals. The runners-up play the other province's third-placed team in the quarter-finals.</p></section>` + (rounds.length ? koCard(rounds, 'Liam MacCarthy Cup', C.champ) : '<section class="card wide"><p class="empty">The quarter-finals are drawn once both provincial finals are played.</p></section>');
  } else if (S.tbl === 'sfc' || S.tbl === 'tc') {
    const C = W.comps[S.tbl.toUpperCase()]; const keys = S.tbl === 'sfc' ? ['R1', 'R2A', 'R2B', 'R3', 'QF', 'SF', 'F'] : ['R1', 'R2A', 'R2B', 'R3', 'PQ', 'QF', 'SF', 'F'];
    const rounds = keys.filter(k => C.rounds[k]).map(k => [STAGE[k], C.rounds[k]]);
    const intro = S.tbl === 'sfc'
      ? 'Sixteen teams: the eight provincial finalists and the next eight in the league rankings (last year\'s Tailteann Cup winners take the last place if needed). Round 1 losers get a second chance through Round 2B and Round 3.'
      : 'The sixteen league teams not in the Sam Maguire, plus New York, who join at the preliminary quarter-final. The winners go into next year\'s Sam Maguire.';
    body = `<section class="card wide"><p class="sub">${intro}</p>${C.teams.length ? `<div class="chips">${C.teams.map(id => `<span class="chip ${id === W.user ? 'on' : ''}">${esc(tn(id))}</span>`).join('')}</div>` : '<p class="empty">Teams are decided once the league and the provincial finals are over.</p>'}</section>` + (rounds.length ? koCard(rounds, COMP[S.tbl.toUpperCase()], C.champ) : '');
  } else {
    body = `<section class="card wide"><h2>Roll of honour</h2><table><thead><tr><th>Year</th><th class="l">All-Ireland</th><th class="l">League</th><th class="l">${HURL() ? 'McDonagh' : 'Tailteann'}</th></tr></thead><tbody>${W.hist.slice().reverse().map(h => `<tr><td>${h.year}</td><td class="l">${esc(tn(h.SFC) || '—')}</td><td class="l">${esc(tn(h.NFL) || '—')}</td><td class="l">${esc(tn(h.TC) || '—')}</td></tr>`).join('')}</tbody></table>
    <h3 style="margin-top:12px">Provincial champions</h3><table><thead><tr><th>Year</th>${PROVINCES.map(p => `<th class="l">${p}</th>`).join('')}</tr></thead><tbody>${W.hist.slice().reverse().map(h => `<tr><td>${h.year}</td>${PROVINCES.map(p => `<td class="l">${esc(tn(h[p]) || '—')}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <p class="sub" style="margin-top:8px">2026 honours are the real results.</p></section>`;
  }
  return seg + body;
}
function leagueTable(t, d, cls = null) {
  return `<table><thead><tr><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>For</th><th>Agst</th><th>Diff</th><th>Pts</th></tr></thead><tbody>${t.map((r, i) => `<tr class="${r.id === W.user ? 'me' : ''} ${cls ? cls(i) : `${i < 2 && d > 1 ? 'up' : ''} ${downRow(d, i) ? 'down' : ''}`}"><td>${i + 1}. ${esc(tn(r.id))}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.f}</td><td>${r.a}</td><td>${r.f - r.a > 0 ? '+' : ''}${r.f - r.a}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>`;
}
function koCard(rounds, title, champ) {
  return `<section class="card wide"><h2>${esc(title)}</h2>${champ ? `<p><b>Champions: ${esc(tn(champ))}</b></p>` : ''}${rounds.map(([name, ids]) => `<p class="wk">${esc(name)}${ids.length ? ' · ' + weekLabel(W, fxById(W, ids[0]).wk) : ''}</p><ul class="list">${ids.map(id => { const f = fxById(W, id); return `<li><button class="rowbtn" data-fx="${f.id}"><span class="grow">${fxLine(f)}</span></button></li>`; }).join('')}</ul>`).join('') || '<p class="empty">Not drawn yet.</p>'}</section>`;
}

// ---------- more ----------
function more() {
  const pro = `<section class="card"><div class="row"><span class="grow"><b>Be a player</b><br><span class="sub">One career instead of a whole county: school, club, college, and a county jersey if you are good enough. It has its own save.</span></span><button class="btn alt sm" data-act="pro">Open</button></div></section>`;
  const page = { settings, saves, help: () => GD.helpPage(W), rules }[S.more]; if (page) return page();
  return `<section class="card"><h2>Your career</h2>${F.tiles(W, 'career')}</section><section class="card"><h2>The game</h2>${F.tiles(W, 'game')}</section>
  ${pro}<section class="card"><h2>Mini games</h2><div class="mgrow">${miniCards()}</div></section>`;
}
const onOff = (attr, on, label) => `<div class="seg" role="group" aria-label="${label}"><button data-${attr}="1" aria-pressed="${on}">On</button><button data-${attr}="0" aria-pressed="${!on}">Off</button></div>`;
function settings() {
  return `<section class="card"><h2>Display</h2><div class="seg" role="group" aria-label="Theme">${[['', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button data-theme="${k}" aria-pressed="${(document.documentElement.dataset.theme || '') === k}">${l}</button>`).join('')}</div></section>
  <section class="card"><h2>Crowd sound</h2>${onOff('snd', SND.soundOn(), 'Crowd sound')}<p class="sub" style="margin:6px 0 0">The crowd, the whistle and the ball during matches. It plays along with your own music, and a phone on silent stays silent.</p></section>
  ${HURL() ? '' : `<section class="card"><h2>Match highlights</h2>${hlSeg()}<p class="sub" style="margin:6px 0 0">Clips play during a live match and hold the score back until you have seen it.</p></section>
  <section class="card"><h2>Sideline decisions</h2>${onOff('asks', asksOn(), 'Stop the match for my decisions')}<p class="sub" style="margin:6px 0 0">Stops a live match about five times for a call from you. When off, your selectors decide.</p></section>`}
  <section class="card"><h2>Swipe controls</h2>${onOff('swipe', swipeOn(), 'Swipe controls')}<p class="sub" style="margin:6px 0 0">Swipe sideways between pages, towards a choice to pick it, or a message to the left to dismiss it. Everything also works by tapping.</p></section>
  <section class="card"><h2>Hints</h2>${onOff('hints', GD.hintsOn(), 'Hints')}<p class="sub" style="margin:6px 0 0">Now and then, a short note about something you haven't used. Never during a match.</p></section>`;
}
const ago = t => { const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} day${m >= 2160 ? 's' : ''} ago`; };
function saves() {
  const s = SV.state, home = SV.onPhone() && !SV.installed();
  return `<section class="card ${backupDue() ? 'attn' : ''}"><h2>Back up your career</h2><p>${W.saved ? `Last backup: ${W.saved.replace('e', ', end of season')}.` : 'You have not made a backup yet.'} A backup file opens on any device, and saves you if this browser is ever cleared.</p><button class="btn" data-act="backup">Make a backup</button></section>
  <section class="card"><h2>Automatic saves</h2><p>${s.bad ? '<b class="bad">The last save failed.</b>' : `Saved ${s.at ? ago(s.at) : 'after every week and match'}${s.two ? ', in two places in this browser' : ''}.`}</p>${home ? '<p class="sub">Phone browsers can clear a game you have not opened for a week or so. Adding it to your Home Screen makes that less likely. The Home Screen version starts empty, so back up here first, then open the file there.</p>' : ''}<button class="btn alt sm" data-act="save">Save now</button></section>
  <section class="card"><h2>Load a career</h2><p class="sub">It replaces this one, which is put aside in case you want it back.</p>${loadBox()}</section>${oldCard()}
  <section class="card"><h2>New game</h2><p class="sub">Starts again with a new county. This career is put aside, and you can bring it back until you start another.</p><button class="btn alt sm" data-act="newgame">Start a new game</button></section>`;
}
function rules() {
  return `${HURL() ? '' : `<section class="card"><h2>Rules this year</h2>${trialList()}</section>`}
  <section class="card"><h2>About</h2><p class="sub">${HURL()
    ? `Hurling. Divisions 1A to 3, the Munster and Leinster round robins, the All-Ireland series and the Joe McDonagh Cup follow the ${CONFIG.startYear} set-up as known in December 2026 (goal 3, point 1; no two-pointer in hurling). The Christy Ring Cup and lower tiers are not modelled, so the counties in them play the league only. Panels start from the real players named in each county's 2026 team lists; counties with no list found have generated panels.`
    : `Divisions, provinces, competition formats and scoring rules follow the real ${CONFIG.startYear} set-up as published by December 2026 (goal 3, point 1, two points from outside the 40m arc). Panels start from the real players named in each county's 2026 championship team lists (players who have since retired are left out).`} Players marked "gen" are generated. Clubs are shown where a source gave them. Ages, ratings and attributes are game estimates, not official figures. Seed: ${esc(W.seed)}.</p></section>`;
}
function backupSheet() {
  return `<section class="card"><p>Save the file somewhere safe, such as Files or iCloud Drive. To load it, go to More, then Save and backup.</p>
  <details><summary>Or copy it as text</summary><textarea id="exp" readonly aria-label="Save code" style="margin-top:8px">${esc(O.text || 'Getting it ready')}</textarea><button class="btn alt sm" style="margin-top:6px" data-act="copysave" ${O.text ? '' : 'disabled'}>Copy text</button></details></section>
  <div class="cta"><button class="btn grow" data-act="savefile" ${O.text ? '' : 'disabled'}>Save backup file</button></div>`;
}
const backedUp = t => { W.saved = backupMark(); save(); toast(t); };

// ---------- sheets ----------
function renderSheet() {
  const el = $('#sheet');
  if (stopMini && O?.kind !== 'mini') { stopMini(); stopMini = null; }
  crowd(); syncBack();
  if (!O) { el.innerHTML = ''; document.body.style.overflow = ''; $('#main').inert = false; GD.after(); return; }
  document.body.style.overflow = 'hidden';
  const k = O.kind;
  const body = ({ prematch: prematchSheet, live: liveSheet, player: playerSheet, fx: fxSheet, talk: talkSheet, story: storySheet, design: () => DU.sheet(W, O, foeSeen()), find: () => F.sheet(W, O, seen, badge), counties: () => F.counties(W, badge), county: () => F.countySheet(W, O.id, badge, fxLine), backup: backupSheet, career: careerSheet, staff: staffSheet, winter: winterSheet, mini: () => MG.shell(O.game), ahead: aheadSheet, review: reviewSheet, skill: () => YU.skillSheet(W), you: () => YU.youSheet(W), race: () => YU.raceSheet(W), book: () => YU.bookSheet(W), night: () => YU.nightSheet(W, O.st), cup: () => YU.cupSheet(W, O.f, compLabel(O.f).replace(/ · .*/, '')) })[k]();
  const fresh = !O.shown; O.shown = true; // animate only when the sheet first opens, not on every live update
  const keepScroll = el.firstElementChild?.scrollTop || 0;
  el.innerHTML = `<div class="sheet ${k === 'live' ? 'match' : ''} ${fresh ? 'in' : ''}" data-kind="${k}" role="dialog" aria-modal="true" aria-label="${esc(O.title || '')}"><div class="sbar">${k === 'live' && !LM?.m.done ? `<b class="grow">${esc(O.title)}</b>${SND.button()}` : `<button data-act="close">‹ Back</button><b class="grow">${esc(O.title || '')}</b>${k === 'live' ? SND.button() : k === 'design' ? DU.nameBox(O) : ''}`}</div><div class="sbody">${body}</div></div>`;
  if (!fresh) el.firstElementChild.scrollTop = keepScroll;
  if (k === 'mini') { stopMini?.(); stopMini = MG.mount(el, O.game); }
  $('#main').inert = true; if (fresh && k === 'find') $('#findq').focus({ preventScroll: true }); GD.after();
}
// How loud the ground is right now.
const crowd = () => SND.level(O?.kind !== 'live' || !LM || LM.m.done || document.hidden ? 0 : HL.active() ? 0.6 : LM.paused || LM.m.ask || LM.box ? 0.14 : 0.3);
// Sheets you only look at open on top of whatever was there. The rest take its place.
const LOOKS = new Set(['player', 'fx', 'county', 'counties', 'race', 'book', 'you', 'career', 'staff', 'find', 'backup', 'skill', 'design']);
function open(kind, extra = {}) { $('#toast').hidden = true; if (!O || LOOKS.has(kind)) leave(); O = { kind, ...extra }; renderSheet(); }
const close = goBack;

function prematchSheet() {
  const f = O.f; const opp = f.h === W.user ? f.a : f.h;
  const issues = sheetIssues(W, W.user);
  const tac = W.tactics[W.user];
  return `<section class="hero"><p class="eyebrow">${esc(compLabel(f))}</p><h1>${esc(tn(f.h))} v ${esc(tn(f.a))}</h1><p class="meta">${esc(venue(f))} · ${weekLabel(W, f.wk)}<br>Team rating ${teamRating(W, W.user)} v ${teamRating(W, opp)}${HURL() ? '' : `<br>Condition ${TR.legsOf(W, W.user)}% v ${TR.legsOf(W, opp)}%`}${f.ko ? ' · Knockout: extra time and penalties if level' : ''}</p>
    </section><div class="cta"><button class="btn alt" data-act="quick">Quick result</button><button class="btn grow" data-act="live">Play live</button></div>
    ${W.uni ? VO.opening(W, f).map(t => `<p class="open">${esc(t)}</p>`).join('') + rivalLine(opp) + scoutCard(f, opp) : ''}
    ${issues.length ? `<section class="card"><p class="warn">${issues.map(esc).join('. ')}.</p><button class="btn sm" data-act="repair">Fix it for me</button></section>` : ''}
    <section class="card"><h3>Tactics</h3><p class="sub">${TACTICS.style[tac.style]} · ${TACTICS.kickout[tac.kickout]} ${HURL() ? 'puck-outs' : 'kick-outs'} · ${TACTICS.range[tac.range]}. You can change these during the match.</p><button class="btn alt sm" data-act="totactics">Change tactics or team</button></section>
    ${trialCard(f)}<section class="card"><h3>${esc(tn(opp))}: form</h3>${teamFixtures(W, opp).filter(x => x.res).slice(-4).reverse().map(x => fxLine(x)).join('') || '<p class="empty">No games yet.</p>'}</section>`;
}

const trialList = () => `<p class="sub">The ${CONFIG.startYear} league is trying these out. The championship is not.</p><ul class="list">${RU.TRIALS.map(([a, b]) => `<li><span class="grow"><b>${a}</b><br><span class="sub">${b}</span></span></li>`).join('')}</ul><p class="sub">Congress votes in February 2027 on what comes next. The game will follow once that is known.</p>`;
const trialCard = f => (HURL() || f.comp !== 'NFL' ? '' : `<details class="card"><summary>League trial rules are on tonight</summary>${trialList()}</details>`);
// ---------- live match ----------
const { surname } = UNI;
const PLAYED = e => ({ quick: ' from a quick tap', square: ' under the high ball', runner: ', bursting off the shoulder', loop: ' off the loop' })[e.play] || (e.call ? `, straight from ${e.call}` : '');
const EV = {
  goal: e => ({ pen: `GOAL! ${e.name} buries the penalty.`, markon: `GOAL! ${e.name} played on from the catch and found the net.`, breach: `GOAL! ${e.name} drives the free through the lot of them.`, short: `GOAL! They worked it short and ${e.name} finishes.` })[e.src] || `GOAL! ${e.name} finds the net${PLAYED(e)}.`,
  point: e => ({ pen: `${e.name} takes the point from the penalty.`, mark: `${e.name} points the mark.`, markon: `${e.name} plays on, the goal is not on, and he takes his point.`, breach: `${e.name} goes for goal. It flies over the bar for one.`, short: `Point, ${e.name}, after they kept the ball.` })[e.src] || `Point, ${e.name}${PLAYED(e)}.`,
  two: e => (e.src === 'short' ? `Two-pointer! They kept the ball and ${e.name} found the space outside the arc.` : `Two-pointer! ${e.name} from outside the arc${PLAYED(e)}.`),
  free: e => ({ 45: `${e.name} puts the 45 over the bar.`, side: `${e.name} points it from the sideline.`, breach: `${e.name} taps over the free.` })[e.src] || `${e.name} converts the free.`,
  free2: e => ({ side: `What a kick! ${e.name} lands it from the sideline for two.`, breach: `${e.name} brought it back outside the arc and it is worth two.` })[e.src] || `${e.name} lands a two-point free from distance.`,
  freewide: e => ({ 45: `The 45 from ${e.name} drifts wide.`, side: `${e.name} has a go from the sideline. Wide.`, breach: e.far ? `${e.name} brought it back for two and missed.` : `${e.name} misses from in front of the posts!` })[e.src] || `${e.name} misses the free${e.far ? ' from distance' : ''}.`,
  wide: e => ({ pen: `${e.name} puts the penalty wide!`, mark: `${e.name} misses the kick from the mark.`, short: `They work it short and ${e.name} kicks it wide.` })[e.src] || `${e.name} ${HURL() ? 'drives' : 'kicks'} wide.`, freefar: e => `${e.name} points a long-range free.`, wide2: e => `${e.name} tries one from outside the arc. Wide.`,
  save: e => `${{ pen: `Penalty saved! ${e.name} is denied.`, markon: `${e.name} plays on from the catch and the keeper gets a hand to it.`, breach: `${e.name} blasts the free and it is stopped on the line.` }[e.src] || `Great save! ${e.name} denied.`}${e.out ? ' Round the post for a 45.' : ''}`,
  tip: e => `A hand gets to the shot from ${e.name}. It goes out over the end line for a 45.`, penalty: e => `Penalty! ${e.name} is fouled with the goal in front of him.`,
  mark: e => (e.inside ? `${e.name} catches it clean inside the 20. Mark.` : `${e.name} rises highest for the kick-out. Mark.`), sideline: e => `Sideline ball, ${e.d} metres from the end line.`,
  breach: e => `Not enough men in one half: the 4/3 rule is broken. Free to the other side, ${e.d} metres out.`, lost: e => `They ${e.of === '45' ? 'play the 45 short' : 'keep the sideline ball'} and lose it.`, reshape: e => (e.v === 'def' ? 'A forward is pulled back to cover the gap.' : 'A man down, and they push on anyway.'),
  yellow: e => `Yellow card: ${e.name}.`, red: e => (e.why === 'two' ? `Red card: a second caution for ${e.name}, and he is gone.` : `Red card! ${e.name} is sent off for a dangerous challenge.`),
  black: e => HURL() ? `Sin bin: ${e.name} goes off for ten minutes for a cynical foul.` : `Black card: ${e.name} goes to the sin bin for ten minutes.`, back: e => `${e.name} is back from the sin bin.`,
  sub: e => `Substitution: ${e.name} on for ${e.outName}.`, ht: () => 'Half-time.', et: () => 'Level at full-time. Extra time.', eth: () => 'Half-time in extra time.',
  ft: () => 'Full-time.', pens: e => `Penalties: ${e.pens[0]}-${e.pens[1]}.`, turnover: e => (e.lost ? `They try ${e.lost}, one pass too many, and it is gone.` : 'Turnover in the middle.'), shift: e => `The ${W.teams[LM ? LM.m.s[e.side].id : LASTM?.m.s[e.side].id]?.name || 'other'} manager has changed something: ${TAC_HELP[e.k][0].toLowerCase().replace('your', 'own').replace('their', 'opposition')}, now ${TACTICS[e.k][e.v].toLowerCase()}.`,
  shout: e => e.txt, called: e => e.txt, worn: e => e.txt, order: e => e.txt,
  steal: () => 'Kick-out intercepted! They are in here.',
};
function startLive(f) {
  const m = L.newMatch(W, f); m.film = !HURL(); if (m.film) HL.warm(); LASTM = m.film ? { m, id: f.id } : null;
  if (m.film && asksOn()) m.coach = f.h === W.user ? 0 : 1;
  if (m.film && asksOn()) order(m, { side: m.coach, kind: 'box', on: true }); LM = { m, f, speed: 1, paused: false, us: f.h === W.user ? 0 : 1, tab: 'feed', open: VO.opening(W, f) };
  open('live', { title: `${W.teams[f.h].short} v ${W.teams[f.a].short}` });
  tickLive();
}
function tickLive() {
  clearTimeout(LM?.timer);
  if (!LM || LM.m.done || LM.paused || LM.m.ask || LM.box) return;
  const m = LM.m; const n = LM.speed >= 99 ? 999 : LM.speed, from = m.ev.length;
  for (let i = 0; i < n && !m.done && !m.ask; i++) {
    const before = m.ev.length; step(m);
    if (m.ev.slice(before).some(e => e.type === 'ht' || e.type === 'et')) { LM.paused = true; LM.ht = m.ev.slice(before).some(e => e.type === 'ht'); break; }
  }
  showFrom(from);
}
function showFrom(from, mine) { // clips for what has just happened, then on with the match, unless it is waiting for you
  const m = LM.m, on = () => { if (LM && !LM.m.done && !LM.paused && !LM.m.ask && !LM.box) LM.timer = setTimeout(tickLive, LM.speed >= 99 ? 0 : clips.length ? 350 : 650); };
  const clips = m.film && LM.speed < 99 && HL.prefs().mode !== 'off' ? m.ev.slice(from).filter(e => HL.wanted(e) || (mine && e.src && e.on && e.pid !== undefined && !['tip', 'lost'].includes(e.type))) : []; // you always see what came of your own call
  if (m.done) finishLive(); else renderSheet();
  if (LM.speed < 99 || m.done) { const e = clips.length ? null : m.ev.slice(from).reverse().find(x => ['ft', 'ht', 'eth', 'goal', 'two', 'free2', 'point', 'free', 'freefar', 'wide', 'wide2', 'freewide', 'save', 'black', 'red', 'penalty'].includes(x.type)); if (e) SND.lineSound(e); }
  if (m.ask) $('#sheet .sheet')?.scrollTo(0, 0);
  if (clips.length) return playClips(m, clips, on);
  on();
}
// Decisions that stop the match. The chances shown are the ones the engine rolls against (rules.js).
const asksOn = () => { try { return localStorage.getItem('gaam.asks') !== 'off'; } catch { return true; } };
function setAsks(v) { try { localStorage.setItem('gaam.asks', v ? 'on' : 'off'); } catch {} if (LM && !LM.m.done) myBox(v); }
// Whether you are the one on the sideline. When you are not, your selectors shout and decide.
function myBox(on) { const m = LM.m; m.coach = on ? LM.us : null; if (!!m.s[LM.us].box.own !== !!on) order(m, { side: LM.us, kind: 'box', on: !!on }); if (!on) LM.box = null; }
function decide(v) { const m = LM.m, from = m.ev.length; clearTimeout(LM.timer); answer(m, v); showFrom(from, true); }
function askCard() {
  const q = LM.m.ask, us = LM.m.s[LM.us], mg = total(us.sc) - total(LM.m.s[1 - LM.us].sc);
  return `<section class="card attn askcard" role="group" aria-label="Your decision"><div class="row"><h2 class="grow" style="margin:0">${esc(RU.KINDS[q.kind].t)}</h2><b>${mg ? `${Math.abs(mg)} ${mg > 0 ? 'up' : 'down'}` : 'Level'}</b></div><p style="margin:4px 0 8px">${esc(RU.question(q, mg))}</p>
    <div class="opts">${q.opts.map(o => `<button data-mans="${o.v}"><b>${esc(o.label)}</b><small>${esc(RU.words(o))}</small></button>`).join('')}</div>
    <button class="link" data-act="asksoff" data-noswipe>Let my selectors make these calls</button></section>`;
}
// Highlights: the clip covers the score and the commentary until it has shown what happened.
let LASTM = null; // the last match you played, kept so its highlights can be watched again until you close the game
const playClips = (m, plays, onEnd) => HL.play({ m, plays, teams: m.s.map(s => W.teams[s.id]), text: e => EV[e.type]?.(e) || '', onSound: SND.clipSound, onEnd: () => { crowd(); onEnd?.(); } });
const hlSeg = () => { const p = HL.prefs(); return `<div class="seg" role="group" aria-label="Highlights">${[['off', 'Off'], ['2d', '2D'], ['3d', '3D']].map(([k, l]) => `<button data-hlm="${k}" aria-pressed="${p.mode === k}">${l}</button>`).join('')}</div>${p.mode === 'off' ? '' : `<div class="seg" role="group" aria-label="Which highlights" style="margin-top:6px"><button data-hls="0" aria-pressed="${!p.scores}">Key moments</button><button data-hls="1" aria-pressed="${p.scores}">Every score, nothing else</button></div>`}`; };
const reelRow = m => { const n = HL.reel(m).length; return n ? `<button class="btn alt" data-act="reel">Watch highlights (${n})</button>` : ''; };
function finishLive() {
  L.applyMatch(W, LM.f, LM.m);
  save(); renderSheet();
}
// Set pieces and cards for the stats, only the ones that came up. sp: [taken, scored].
const spRows = (h, a) => [['45', '45s'], ['breach', '4/3 frees'], ['side', 'Sidelines'], ['mark', 'Marks inside 20'], ['pen', 'Penalties']].map(([k, l]) => { const x = h.sp?.[k], y = a.sp?.[k], t = v => (v ? `${v[1]}/${v[0]}` : '-'); return x || y ? `<span>${t(x)}</span><span>${l}</span><span>${t(y)}</span>` : ''; }).join('');
function cardRow(ps, h, a) { const n = id => { const l = Object.entries(ps || {}).filter(([pid]) => W.players[pid]?.cty === id).map(([, s]) => s), c = (k, w) => { const v = l.filter(s => s[k]).length; return v ? `${v} ${w}` : ''; }; return [c('y', 'yellow'), c('b', 'black'), c('r', 'red')].filter(Boolean).join(', ') || '-'; }; const x = n(h), y = n(a); return x === '-' && y === '-' ? '' : `<span class="sm">${x}</span><span>Cards</span><span class="sm">${y}</span>`; }
function liveSheet() {
  const m = LM.m; const [H, A] = m.s;
  const clock = m.done ? 'FT' : LM.ht ? 'HT' : `${Math.min(minute(m), m.period >= 3 ? 90 : 70)}'`;
  const per = ['', '1st half', '2nd half', 'Extra time', 'Extra time'][m.period];
  const sb = `<div class="score"><div>${badge(H.id)}<div class="t">${esc(H.short)}</div><div class="g">${scoreStr(H.sc)}</div><div class="tot">(${total(H.sc)})</div></div>
    <div><div class="clock">${clock}</div><div class="sub">${m.done ? (m.pens ? `Pens ${m.pens[0]}-${m.pens[1]}` : m.et ? 'After extra time' : 'Full-time') : LM.ht ? 'Half-time' : per}</div></div>
    <div>${badge(A.id)}<div class="t">${esc(A.short)}</div><div class="g">${scoreStr(A.sc)}</div><div class="tot">(${total(A.sc)})</div></div></div>`;
  const stats = `<div class="statgrid"><span>${H.sc.poss}</span><span>Possessions</span><span>${A.sc.poss}</span><span>${H.sc.sh}</span><span>Shots</span><span>${A.sc.sh}</span>${HURL() ? '' : `<span>${H.sc.two}</span><span>Two-pointers</span><span>${A.sc.two}</span>`}<span>${H.sc.w}</span><span>Wides</span><span>${A.sc.w}</span>${HURL() ? '' : spRows(H.sc, A.sc) + cardRow(m.ps, H.id, A.id)}<span>${H.subs}</span><span>Subs used</span><span>${A.subs}</span></div>`;
  const evs = m.ev.slice().reverse().filter(e => EV[e.type]).map(e => {
    const big = ['goal', 'two', 'free2', 'ht', 'ft', 'et', 'pens', 'black', 'red', 'penalty'].includes(e.type);
    const who = e.side >= 0 ? `<b>${esc(m.s[e.side].short)}</b> ` : '';
    return `<li class="${big ? 'big' : ''} ${e.type === 'goal' ? 'goal' : ''}"><b class="m">${e.min}'</b><span class="grow">${who}${esc(EV[e.type](e))}</span>${e.on && !['back', 'sub', 'pens', 'yellow', 'breach', 'tip', 'mark', 'penalty', 'sideline', 'lost', 'reshape', 'shift'].includes(e.type) && HL.whole(LM.m, e) ? `<button class="watch" data-clip="${e.i}" aria-label="Watch it again">▶</button>` : ''}</li>`;
  }).join('');
  const us = m.s[LM.us];
  let ctl;
  if (m.done) ctl = `<button class="btn" data-act="livedone">Done</button>`;
  else ctl = `<button class="btn" data-act="pause">${LM.ht ? 'Second half' : LM.paused ? 'Resume' : 'Pause'}</button>
    <div class="seg grow" role="group" aria-label="Speed">${[[1, 'Normal'], [4, 'Fast'], [99, 'Finish']].map(([v, l]) => `<button data-speed="${v}" aria-pressed="${LM.speed === v}">${l}</button>`).join('')}</div>`;
  const tac = us.tac;
  const feed = `<section class="card pn p-feed"><h3>Commentary</h3><ul class="feed">${evs}${W.uni ? LM.open.map(t => `<li><b class="m">0'</b><span>${esc(t)}</span></li>`).join('') : ''}</ul></section>`;
  if (m.done) return `<div class="side">${sb}<div class="row">${ctl}${m.film ? reelRow(m) : ''}</div><section class="card">${stats}</section></div><div>${reviewCard(LM.f)}${playerLines(m)}${feed}</div>`;
  if (m.ask) return `<div class="wide asking">${sb}${askCard()}<section class="card"><h3>Commentary</h3><ul class="feed">${evs}</ul></section></div>`;
  if (LM.box) return `<div class="wide asking">${sb}<section class="card bxtray">${BU.tray(m, LM.us, LM.box)}</section></div>`;
  const tabs = [['feed', 'Commentary'], ['stats', 'Stats'], ['tac', 'Tactics'], ['subs', `Subs ${us.subs}/${m.subsMax + (m.et ? 2 : 0)}`]];
  const panels = `<section class="card pn p-stats">${stats}</section>
    <section class="card pn p-tac">${Object.keys(TACTICS).filter(k => !(HURL() && k === 'press')).map(k => `${HURL() ? '' : `<span class="sub">${TAC_HELP[k][0]}</span>`}<div class="seg" role="group" aria-label="${k}" style="margin-bottom:6px">${Object.entries(TACTICS[k]).map(([v, l]) => `<button data-ltac="${k}:${v}" aria-pressed="${tac[k] === v}">${l}</button>`).join('')}</div>`).join('')}
    <label class="row"><input type="checkbox" data-act="lauto" ${us.auto ? 'checked' : ''}> <span class="sub">Assistant makes changes</span></label>${m.film ? `<label class="row"><input type="checkbox" data-act="lasks" ${asksOn() ? 'checked' : ''}> <span class="sub">Stop the match for my decisions</span></label><span class="sub">Highlights</span>${hlSeg()}` : ''}</section>
    <section class="card pn p-subs">${LM.subOut ? subIn(us) : subOut(us)}</section>`;
  return `<div class="lv" data-tab="${LM.tab}" style="display:contents"><div class="side">${sb}<div class="row">${ctl}</div>${m.film && m.coach === LM.us ? BU.row(m, LM.us) : ''}${LM.ht && W.uni ? breakCard() : ''}
    <div class="seg vtabs" role="group" aria-label="Match panels">${tabs.map(([k, l]) => `<button class="t-${k}" data-ltab="${k}" aria-pressed="${LM.tab === k}">${l}</button>`).join('')}</div>${panels}</div><div>${feed}</div></div>`;
}
// Half-time: one talk, and one thing your selector would change.
function breakCard() {
  const m = LM.m, us = m.s[LM.us], them = m.s[1 - LM.us], tip = PB.advice(us.tac, them.tac).find(t => !t.done);
  const beat = us.on.filter(o => o.line !== 'GK').sort((a, b) => a.p.cond - b.p.cond)[0], can = us.subs < m.subsMax;
  const talk = LM.said ? `<p style="margin:0">${esc(LM.said)}</p>` : `<div class="opts">${Object.entries(L.TALKS).map(([k, x]) => `<button data-talkht="${k}"><b>${x[0]}</b><small>${x[1]}</small></button>`).join('')}</div>`;
  const idea = LM.took ? 'Done. They may answer it.' : tip ? `${tip.text}` : can && beat?.p.cond < 66 ? `${beat.p.n} started tired and is running on empty. Think about a change.` : 'Nothing to fix. Keep going.';
  return `<section class="card attn"><h3>In the dressing room</h3>${talk}<h3 style="margin-top:12px">${esc(W.uni.cast.sel.n)} thinks</h3><div class="row"><span class="grow">${esc(idea)}</span>${tip && !LM.took ? `<button class="btn alt sm" data-httac="${tip.set.join(':')}">Do it</button>` : !tip && can && beat?.p.cond < 66 ? `<button class="btn alt sm" data-subout="${beat.p.id}">Change him</button>` : ''}</div></section>`;
}
function subOut(us) {
  const m = LM.m;
  if (us.subs >= m.subsMax + (m.et ? 2 : 0)) return '<p class="empty">All substitutions used.</p>';
  return `<p class="sub">Who comes off?</p><ul class="list">${us.on.map(o => `<li><button class="prow" data-subout="${o.p.id}"><span class="ln">${o.line}</span><span>${esc(o.p.n)}<br><span class="sub">started at ${Math.round(o.p.cond)}%</span></span><span class="r">${fit(o.p, o.line)}</span><span class="sub">${Math.round((m.t - o.from) / 60)}'</span></button></li>`).join('')}</ul>`;
}
function subIn(us) {
  const o = us.on.find(x => x.p.id === LM.subOut);
  if (!o) { LM.subOut = null; return subOut(us); }
  return `<p class="sub">Replacing ${esc(o.p.n)} (${o.line}). <button class="btn alt sm" data-act="subcancel">Cancel</button></p><ul class="list">${us.bench.map(p => ({ p, v: fit(p, o.line) })).sort((a, b) => b.v - a.v).map(({ p, v }) => `<li><button class="prow" data-subin="${p.id}"><span class="ln">${p.line}</span><span>${esc(p.n)}<br><span class="sub">${Math.round(p.cond)}%</span></span><span class="r">${v}</span><span></span></button></li>`).join('')}</ul>`;
}
function playerLines(m) {
  const side = m.s[LM.us];
  const rows = Object.entries(m.ps).map(([pid, st]) => ({ p: W.players[pid], st })).filter(x => x.p && x.p.cty === side.id && (x.st.g || x.st.p)).sort((a, b) => (b.st.g * 3 + b.st.p) - (a.st.g * 3 + a.st.p));
  const opp = m.s[1 - LM.us];
  const orows = Object.entries(m.ps).map(([pid, st]) => ({ p: W.players[pid], st })).filter(x => x.p && x.p.cty === opp.id && (x.st.g || x.st.p)).sort((a, b) => (b.st.g * 3 + b.st.p) - (a.st.g * 3 + a.st.p));
  const t = (name, rs) => `<h3>${esc(name)} scorers</h3><ul class="list">${rs.map(x => `<li><span class="grow">${esc(x.p.n)}</span><span class="num">${x.st.g}-${x.st.p}${x.st.two ? ` <span class="sub">(${x.st.two} two-pointer${x.st.two > 1 ? 's' : ''})</span>` : ''}</span></li>`).join('') || '<li class="empty">None</li>'}</ul>`;
  return `<section class="card">${t(side.name, rows)}${t(opp.name, orows)}</section>`;
}

const curPanels = () => sportData(W.sport).panels;
const PK = { n: 'Position from the named jersey number.', s: "Position from a source's description of the player's role.", e: 'Position is a game estimate (named as a substitute).' };
function PANEL_CHECK(p) {
  const P = curPanels()[p.cty]; if (!P) return '';
  const chk = P.chk > 1 ? `Panel checked against ${P.chk} separate team lists.` : 'Panel from one team list (not yet cross-checked).';
  const pr = p.press ? ` Press marks: ${p.press[0]} out of 10 average over ${p.press[1]} game${p.press[1] > 1 ? 's' : ''}.` : '';
  return `${chk} ${PK[p.pk] || ''}${p.club ? '' : ' Club not yet confirmed by a source.'}${pr}`;
}
function playerSheet() {
  const p = W.players[O.pid];
  const attrs = ATTRS.filter(k => k !== 'keep' || p.line === 'GK').map(k => `<div><span>${(HURL() ? HURLING_LABEL : ATTR_LABEL)[k]}</span><b class="num">${p.a[k]}</b></div>`).join('');
  const byLine = CONFIG.lines.map(l => `<span class="chip ${l === p.line ? 'on' : ''}">${l} ${fit(p, l)}</span>`).join('');
  return `<section class="card"><div class="row"><span class="ln">${p.line}</span><h2 class="grow" style="margin:0">${esc(p.n)}</h2><span class="r" style="font:800 28px var(--display)">${ratingFor(p)}</span></div>
    <p class="sub">${esc(tn(p.cty))}${p.club ? ` · ${esc(p.club)}` : ''} · age ${p.age} · condition ${Math.round(p.cond)}%${W.uni && p.cty === W.user ? `${LD.roleName(W, p.id) ? ` · ${LD.roleName(W, p.id).toLowerCase()}` : ''} · ${VO.moodWord(p.mo ?? 60).toLowerCase()}` : ''}${p.inj ? ` · <span class="bad">injured, ${p.inj} week${p.inj > 1 ? 's' : ''}</span>` : ''}${p.ban ? ' · <span class="bad">suspended for the next match</span>' : ''}</p>
    <p class="sub">This season: ${p.sc.apps} appearances, ${p.sc.g}-${p.sc.p}${p.sc.t ? ` (${p.sc.t} two-pointers)` : ''}</p></section>
    <section class="card"><h3>Rating by position</h3><div class="chips">${byLine}</div></section>
    <section class="card"><h3>Attributes</h3><div class="attrs">${attrs}</div><p class="sub" style="margin-top:8px">${p.gen ? 'Generated player to fill out the panel.' : `Real player, named in ${esc(curPanels()[p.cty]?.src || '2026 team lists')}. ${PANEL_CHECK(p)}`} Age, ratings and attributes are game estimates.</p></section>${W.uni && p.cty === W.user ? `<section class="card"><h3>Leave the panel</h3><p class="sub">He ${MV.relWord(p)}. Tell him yourself for one evening, or send a text and live with it.</p>${leaderLines(LD.views(W, p, 'out'))}<div class="row wrap"><button class="btn alt sm" data-cut="${p.id}" data-how="talk">Tell him in person</button><button class="btn alt sm" data-cut="${p.id}" data-how="text">Send a text</button></div></section>` : ''}`;
}
function fxSheet() {
  const f = fxById(W, O.id);
  if (!f.res) return `<section class="card"><p class="sub">${esc(compLabel(f))} · ${weekLabel(W, f.wk)} · ${esc(venue(f))}</p>${fxLine(f)}</section>`;
  const r = f.res;
  const sc = (pid, st) => `<li><span class="grow">${esc(W.players[pid]?.n || 'Retired player')}</span><span class="num">${st.g}-${st.p}</span></li>`;
  const lines = r.ps ? ['h', 'a'].map(s => { const id = f[s]; const rows = Object.entries(r.ps).filter(([pid, st]) => W.players[pid]?.cty === id && (st.g || st.p)).sort((a, b) => (b[1].g * 3 + b[1].p) - (a[1].g * 3 + a[1].p)); return `<h3>${esc(tn(id))}</h3><ul class="list">${rows.map(([pid, st]) => sc(pid, st)).join('') || '<li class="empty">No scorers</li>'}</ul>`; }).join('') : '';
  return `<section class="card"><p class="sub">${esc(compLabel(f))} · ${weekLabel(W, f.wk)} · ${esc(venue(f))}</p>${fxLine(f)}
    <div class="statgrid" style="margin-top:10px"><span>${total(r.h)}</span><span>Total</span><span>${total(r.a)}</span>${HURL() ? '' : `<span>${r.h.two}</span><span>Two-pointers</span><span>${r.a.two}</span>`}<span>${r.h.sh}</span><span>Shots</span><span>${r.a.sh}</span><span>${r.h.w}</span><span>Wides</span><span>${r.a.w}</span>${HURL() ? '' : spRows(r.h, r.a) + cardRow(r.ps, f.h, f.a)}</div></section>
    ${LASTM?.id === f.id && W.fx.includes(f) ? reelRow(LASTM.m) : ''}${reviewCard(f)}${lines ? `<section class="card">${lines}</section>` : ''}`;
}
function aheadSheet() {
  const weeks = [...new Set(W.fx.filter(f => f.wk > W.wk && !f.res).map(f => f.wk))].sort((a, b) => a - b);
  const mine = new Set(teamFixtures(W, W.user).filter(f => !f.res).map(f => f.wk));
  const what = wk => [...new Set(W.fx.filter(f => f.wk === wk).map(f => f.comp === 'PROV' ? 'Provincial' : f.comp === 'NFL' ? (f.stage === 'F' ? 'League finals' : 'League') : COMP[f.comp]))].join(', ');
  const nf = nextFixture(W, W.user);
  return `<section class="card"><h2>Sim ahead</h2><p class="sub">The game stops at your own matches so you can pick your team. Tick quick results to play through them.</p>
    <label class="row" style="margin-bottom:8px"><input type="checkbox" id="qk" ${O.quick ? 'checked' : ''} data-act="qk"> <span>Quick results for my matches too</span></label>
    <div class="row wrap">${nf ? `<button class="btn sm" data-simto="${nf.wk}">To my next match (${weekLabel(W, nf.wk)})</button>` : `<button class="btn sm" data-simto="draw">To my next draw</button>`}<button class="btn alt sm" data-simto="end">To the end of the season</button></div></section>
    <section class="card"><h3>Or stop at a week</h3><ul class="list">${weeks.map(wk => `<li><button class="rowbtn" data-simto="${wk}"><span class="sub" style="min-width:58px">Wk ${wk}</span><span class="grow">${weekLabel(W, wk)} · ${esc(what(wk))}</span>${mine.has(wk) ? '<span class="chip on">You play</span>' : ''}</button></li>`).join('') || '<li class="empty">Later weeks depend on draws still to be made.</li>'}</ul></section>`;
}
function reviewSheet() {
  const c = W.comps; const t = W.teams[W.user];
  const mine = teamFixtures(W, W.user).filter(f => f.res);
  const w = mine.filter(f => f.res.win === W.user).length, d = mine.filter(f => !f.res.win).length;
  const top = squadOf(W, W.user).sort((a, b) => (b.sc.g * 3 + b.sc.p) - (a.sc.g * 3 + a.sc.p)).slice(0, 5);
  const pos = t.div ? table(W, `D${t.div}`).findIndex(r => r.id === W.user) + 1 : 0;
  return `<section class="hero"><p class="eyebrow">${W.year} season review</p><h1>${esc(t.name)}</h1><p class="meta">Played ${mine.length}, won ${w}, drew ${d}, lost ${mine.length - w - d}.${pos ? ` Finished ${ord(pos)} in Division ${divName(t.div)}.` : ''}</p></section>${O.end?.sacked ? '' : `<div class="cta"><button class="btn grow" data-act="nextseason">On to ${W.year + 1}</button></div>`}${W.uni ? YU.review(W) : ''}${endCard()}${partyCard()}
    <section class="card"><h3>Honours</h3><ul class="list"><li><span class="grow">${COMP.SFC}</span><b>${esc(tn(c.SFC.champ))}</b></li><li><span class="grow">${COMP.TC}</span><b>${esc(tn(c.TC.champ))}</b></li>${PROVINCES.map(p => `<li><span class="grow">${p}</span><b>${esc(tn(c.PROV[p].champ))}</b></li>`).join('')}</ul></section>
    ${W.uni ? '' : `<section class="card"><h3>Top scorers</h3><ul class="list">${top.map(p => `<li><span class="grow">${esc(p.n)}</span><span class="num">${p.sc.g}-${p.sc.p} (${p.sc.g * 3 + p.sc.p})</span></li>`).join('')}</ul></section>`}<p class="sub">Next season: the top two in each division go up and the bottom two go down. Players age a year, older players may retire and new players join the panel.</p>`;
}

// The Monday after: you set the rules, and you deal with whatever comes of it.
function partyCard() {
  if (!W.uni || O.end?.sacked) return ''; const P = SC.party(W); if (P?.gone) return '';
  if (P) return `<section class="card"><h3>The Monday after</h3><p style="margin:0">${esc(P.t)}</p>${P.mess && !P.fall ? `<div class="opts" style="margin-top:8px">${SC.FALLOUT.map((x, i) => `<button data-fall="${i}"><b>${x[0]}</b><small>${x[1]}</small></button>`).join('')}</div>` : P.fall ? `<p style="margin:8px 0 0">${esc(P.fall)}</p>` : ''}</section>`;
  const k = O.pp || (O.pp = { where: 'pub', rule: 'none', boss: 'cap' }), cap = LD.list(W)[0];
  return `<section class="card"><h3>The Monday after</h3><p class="sub">${esc(cap?.n || 'Your captain')} is in the doorway dressed as a lighthouse. "Season's over. Any rules?"</p>
    ${Object.entries(SC.PARTY).map(([g, [t, O2]]) => `<h4>${t}</h4><div class="seg wrapseg" role="group" aria-label="${t}">${Object.entries(O2).map(([v, x]) => `<button data-pp="${g}:${v}" aria-pressed="${k[g] === v}">${x[0]}</button>`).join('')}</div><p class="sub" style="margin:4px 0 8px">${O2[k[g]][1]}</p>`).join('')}
    <div class="row wrap"><button class="btn" data-act="party">Off you go</button><button class="btn alt" data-act="noparty">Call it off</button></div></section>`;
}
function endCard() {
  const e = O.end; if (!e) return '';
  const chap = W.uni.log.find(x => x.k === 'chapter' && x.s === W.year);
  return `<section class="card"><h2>${esc(e.title)}</h2><p>${esc((chap?.t || '').replace(/^.*?[.?!] /, ''))}</p>${e.news.map(t => `<p>${esc(t)}</p>`).join('')}<div class="meters">${meter('Board', W.board.conf, VO.boardWord(W.board.conf))}${meter('Public', W.uni.fans, VO.fanWord(W.uni.fans))}</div></section>
    ${e.offers.length ? `<section class="card ${e.sacked ? 'wide' : ''}"><h3>${e.sacked ? 'Who will have you?' : 'The phone rings'}</h3><p class="sub">${e.sacked ? 'Three counties need a manager. Pick one to carry on.' : 'Another county wants you. You can stay where you are.'}</p><div class="opts">${e.offers.map(id => `<button data-move="${id}"><b>${esc(tn(id))}</b><small>Division ${W.teams[id].div || '-'} · rated ${ord(VO.countyRank(W, id))} in the country</small></button>`).join('')}</div></section>` : ''}`;
}
const nightDue = () => !!W.uni && W.aw?.seen !== W.year && !(W.uni.shut === W.year && !W.aw);
// Your year's targets are put in front of you as soon as there is a fixture list.
function aims() { if (W.uni && W.user) { TG.offerBig(W); if (!TG.running(W) && !TG.choices(W) && !TR.seasonDone(W)) TG.offer(W); } }
function review() { if (W.uni) { YB.close(W); if (nightDue() && W.aw?.y === W.year) { save(); return open('night', { title: 'All-Stars night', st: 0 }); } } const end = W.uni ? VO.endSeason(W) : null; save(); open('review', { title: 'Season review', end }); }

// ---------- actions ----------
function go() {
  if (L.isSeasonOver(W)) return review();
  const uf = L.userFixture(W);
  if (uf && !uf.res) return open('prematch', { f: uf, title: 'Match day' });
  trail = []; L.week(W); save();
  const nu = L.userFixture(W);
  const ask = items().filter(x => x.d).length;
  if (ask) toast(ask > 1 ? `${ask} decisions waiting` : 'A decision is waiting');
  else if (nu && !nu.res) toast(`Match day: ${tn(nu.h)} v ${tn(nu.a)}`);
  render();
}
function simTo(target, quick) {
  let guard = 0;
  const stopAtMine = () => { const uf = L.userFixture(W); return uf && !uf.res && !quick; };
  while (guard++ < 60 && !L.isSeasonOver(W)) {
    if (stopAtMine() || (!quick && guard > 1 && items().some(x => x.d))) break;
    if (target === 'draw' && nextFixture(W, W.user)) { if (nextFixture(W, W.user).wk === W.wk) break; }
    if (typeof target === 'number' && W.wk >= target) break;
    L.week(W);
  }
  save(); reset(); render();
  const uf = L.userFixture(W);
  if (uf && !uf.res) open('prematch', { f: uf, title: 'Match day' });
  else if (L.isSeasonOver(W)) review();
}

document.addEventListener('click', async e => {
  const b = e.target.closest('button,input[type=checkbox]'); if (!b) return;
  const d = b.dataset;
  if (O?.kind === 'live' || d.act === 'live' || d.act === 'sound' || d.snd) SND.unlock(); // phones only start sound from a tap
  if (d.guide) return GD.act(d.guide, d.v);
  GD.tapped(d);
  if (d.page) return goPage(d.page);
  if (d.design) { open('design', { title: '', ...DU.start(W, d.design, foeSeen()) }); return DU.watch(O); }
  if (d.dz) {
    if (d.dz === 'watch') return DU.watch(O, true); const r = DU.act(W, O, d.dz, d.v, foeSeen()); if (r.msg) toast(r.msg);
    if (r.done) { save(); return goBack(); } renderSheet(); if (r.watch) DU.watch(O); return;
  }
  if (d.county) return open('county', { id: d.county, title: tn(d.county) });
  if (d.snd) { SND.setSound(d.snd === '1'); return render(); }
  if (d.asks) { setAsks(d.asks === '1'); return render(); }
  if (d.hints) { GD.setHints(d.hints === '1' || d.hints === 'on'); return render(); }
  if (d.mode) { S.mode = d.mode; S.seed = $('#seed')?.value || S.seed; return render(); }
  if (d.pick) return setupCareer(d.pick);
  if (d.past || d.deal) { P.name = $('#mname')?.value || ''; if (d.past) P.past = d.past; else P.deal = +d.deal; return render(); }
  if (d.aim) { TG.pick(W, +d.aim); save(); toast('That is your target'); return render(); }
  if (d.aimbig) { TG.pickBig(W, +d.aimbig); save(); toast('That is your target'); return render(); }
  if (d.skill) { if (CO.learn(W, d.skill)) toast(`Learned: ${CO.SKILLS[d.skill][1]}`); save(); render(); return CO.due(W) > 0 ? renderSheet() : close(); }
  if (d.newdeal) { O.pick = +d.newdeal; return renderSheet(); }
  if (d.mg) { stopMini?.(); stopMini = null; return open('mini', { game: d.mg, title: MG.GAMES[d.mg].n }); }
  if (d.drop) { const live = allItems().map(x => x.key); DESK.hide(W, d.drop === 'all' ? items().filter(x => !x.vital).map(x => x.key) : [d.drop], live); save(); toast('Dismissed. You can bring it back.'); return render(); }
  if (d.swipe) { setSwipe(d.swipe === '1'); return render(); }
  if (d.duty) { const [k, v] = d.duty.split(':'); DG.set(W, k, v === '1'); if (v === '1') DG.run(W).reverse().forEach(t => L.note(W, t, 'staff')); save(); return renderSheet(); }
  if (d.hire) { const l = STAFF.hire(W, +d.hire); if (l) { L.note(W, l, 'staff'); toast(l); } save(); return renderSheet(); }
  if (d.story) return open('story', { sid: d.story, title: 'Your call' });
  if (d.choose) { const x = DESK.waiting(W).find(p => p.id === O.sid); const say = DESK.answer(W, O.sid, +d.choose); O.head = x?.t; O.done = say || 'Done.'; if (say) L.note(W, say, 'story'); save(); return renderSheet(); }
  if (d.gotalks) { leave(true); S.tab = 'squad'; S.squad = 'talks'; render(); return window.scrollTo(0, 0); }
  if (d.talk) return open('talk', { tid: +d.talk, title: 'Talks' });
  if (d.ring) { const t = MV.approach(W, +d.ring); if (!t) return toast(W.mv.ev < 1 ? 'No evenings left this week' : 'It is too late this year'); save(); render(); return open('talk', { tid: t.id, title: 'Talks' }); }
  if (d.pitch) { const l = MV.talk(W, O.tid, d.pitch); save(); if (l) toast(l); return renderSheet(); }
  if (d.word) { MV.promise(W, O.tid, d.word); save(); return renderSheet(); }
  if (d.ans) { MV.answerAsk(W, O.tid, +d.ans); save(); return renderSheet(); }
  if (d.cut) { const p = W.players[+d.cut], soft = d.how === 'talk'; if (cutArm !== d.cut + d.how) { cutArm = d.cut + d.how; return toast('Tap again to confirm'); } cutArm = ''; const cr = MV.cut(W, +d.cut, soft); if (!cr) return toast(soft && W.mv.ev < 1 ? 'No evenings left this week' : 'Your panel is as small as it can go'); L.note(W, `${p.n} is off the panel.${cr === true ? '' : ' ' + cr}`, 'move'); save(); return close(); }
  if (d.pp) { const [g, v] = d.pp.split(':'); O.pp[g] = v; return renderSheet(); }
  if (d.fall) { SC.fallout(W, +d.fall); save(); return renderSheet(); }
  if (d.move) { VO.moveCounty(W, d.move); W.uni.party = { y: W.year, gone: 1 }; W.uni.end = { ...W.uni.end, sacked: false, offers: [], news: [`You are the new ${tn(d.move)} manager. ${UNI.BRIEFS[W.uni.brief][0]}.`] }; autoPick(W, W.user); save(); render(); return open('review', { title: 'Season review', end: W.uni.end }); }
  if (d.tab) { if (S.tab !== d.tab) leave(!b.closest('#tabs')); S.tab = d.tab; O = null; S.sel = S.more = null; render(); window.scrollTo(0, 0); return; }
  if (d.lslot) { S.ls = S.ls === d.lslot ? null : d.lslot; return render(); }
  if (d.lpick) { const l = LD.choose(W, /\d/.test(S.ls) ? +S.ls : S.ls, +d.lpick); S.ls = null; save(); if (l) toast(l); return render(); }
  if (d.meet) { const l = LD.meet(W, d.meet); save(); toast(l); return render(); }
  if (d.sq) { S.ls = null; S.squad = d.sq; S.sel = null; return render(); }
  if (d.sort) { S.sort = d.sort; return render(); }
  if (d.fxv) { S.fx = d.fxv; return render(); }
  if (d.tbl) { S.tbl = d.tbl; return render(); }
  if (d.div) { S.div = +d.div; return render(); }
  if (d.prov) { S.prov = d.prov; return render(); }
  if (d.theme !== undefined) { if (d.theme) document.documentElement.dataset.theme = d.theme; else delete document.documentElement.dataset.theme; try { localStorage.setItem('gaam.theme', d.theme); } catch {} return render(); }
  if (d.player) { seen = [+d.player, ...seen.filter(x => x !== +d.player)].slice(0, 5); return open('player', { pid: +d.player, title: 'Player' }); }
  if (d.fx) return open('fx', { id: +d.fx, title: 'Match' });
  if (d.slot) { S.sel = S.sel === d.slot ? null : d.slot; return render(); }
  if (d.put) {
    const t = W.teams[W.user].sheet; const pid = +d.put; const isX = S.sel[0] === 'x', idx = +S.sel.slice(1);
    const arr = isX ? t.xi : t.bench; const cur = arr[idx];
    const xi = t.xi.indexOf(pid), bi = t.bench.indexOf(pid);
    if (xi >= 0) t.xi[xi] = cur ?? null; else if (bi >= 0) { if (cur) t.bench[bi] = cur; else t.bench.splice(bi, 1); }
    arr[idx] = pid; t.bench = t.bench.filter(Boolean);
    S.sel = null; save(); return render();
  }
  if (d.tac) { const [k, v] = d.tac.split(':'); W.tactics[W.user][k] = v; save(); return O ? renderSheet() : render(); }
  if (d.tv) { S.tv = d.tv; return render(); }
  if (d.play) { const T = W.tactics[W.user], f = PB.allPlays(W)[d.play].f; T.plays = { ...T.plays, [f]: T.plays?.[f] === d.play ? null : d.play }; save(); return render(); }
  if (d.saveplan) { PB.savePlan(W, +d.saveplan); save(); toast('Plan saved'); return render(); }
  if (d.loadplan) { PB.loadPlan(W, +d.loadplan); save(); toast('Plan set'); return render(); }
  if (d.simto) { const v = d.simto; const q = $('#qk')?.checked; return simTo(v === 'end' ? 999 : v === 'draw' ? 'draw' : +v, q); }
  if (d.hlm || d.hls) { if (d.hlm) HL.setPref('mode', d.hlm); else HL.setPref('scores', d.hls === '1'); return LM ? renderSheet() : render(); }
  if (d.clip) { const m = LM ? LM.m : LASTM?.m, e = m?.ev[+d.clip] && HL.whole(m, m.ev[+d.clip]); if (!e) return; if (HL.prefs().mode === 'off') HL.setPref('mode', '2d'); clearTimeout(LM?.timer); return playClips(m, [e], () => { if (LM && !LM.m.done && !LM.paused) LM.timer = setTimeout(tickLive, 350); }); }
  if (d.mans) return decide(d.mans);
  if (d.speed) { LM.speed = +d.speed; myBox(LM.speed < 99 && LM.m.film && asksOn()); if (LM.speed === 99) LM.ht = false; if (LM.paused && LM.speed === 99) LM.paused = false; renderSheet(); return tickLive(); }
  if (d.talkht) { const t = L.halfTimeTalk(W, LM.m, LM.us, d.talkht); LM.m.inputs.push({ tick: LM.m.tick, side: LM.us, kind: 'talk', v: t.v }); LM.said = t.say; return renderSheet(); }
  if (d.httac) { const [k, v] = d.httac.split(':'); LM.m.inputs.push({ tick: LM.m.tick, side: LM.us, kind: 'tac', tac: { [k]: v } }); LM.m.s[LM.us].tac[k] = v; LM.took = true; return renderSheet(); }
  if (d.train) { TR.setPlan(W, d.train); save(); return render(); }
  if (d.watch) { const l = TR.watch(W, d.watch === 'new' ? null : +d.watch); if (l) TR.ensure(W).saw = l; save(); return render(); }
  if (d.forget) { TR.forget(W, +d.forget); TR.ensure(W).saw = ''; save(); return render(); }
  if (d.ltac) { const [k, v] = d.ltac.split(':'); LM.m.inputs.push({ tick: LM.m.tick, side: LM.us, kind: 'tac', tac: { [k]: v } }); LM.m.s[LM.us].tac[k] = v; return renderSheet(); }
  if (d.box !== undefined) { clearTimeout(LM.timer); LM.box = d.box || null; renderSheet(); $('#sheet .sheet')?.scrollTo(0, 0); if (!LM.box) LM.timer = setTimeout(tickLive, 650); return; }
  if (d.shout) { const m = LM.m, from = m.ev.length; order(m, { side: LM.us, kind: 'shout', k: d.shout, id: d.id ? +d.id || d.id : null }); LM.box = null; LM.tab = 'feed'; return showFrom(from); }
  if (d.callplay !== undefined) { clearTimeout(LM.timer); order(LM.m, { side: LM.us, kind: 'call', k: d.callplay }); LM.box = null; return showFrom(LM.m.ev.length); }
  if (d.ltab) { LM.tab = d.ltab; return renderSheet(); }
  if (d.subout) { LM.tab = 'subs'; LM.subOut = +d.subout; return renderSheet(); }
  if (d.subin) {
    const m = LM.m; const inp = { tick: m.tick, side: LM.us, kind: 'sub', out: LM.subOut, in: +d.subin };
    // Applied now so the screen shows it; stored so a replay makes the same change at the same moment.
    if (doSub(m, LM.us, inp.out, inp.in)) m.inputs.push(inp);
    LM.subOut = null; return renderSheet();
  }
  switch (d.act) {
    case 'go': return go();
    case 'tonext': { const nf = nextFixture(W, W.user); return simTo(nf ? nf.wk : 'draw', false); }
    case 'ahead': return open('ahead', { title: 'Sim ahead' });
    case 'close': if (O?.kind === 'winter' && O.deals) VO.takeDeal(W, O.deals[O.pick]); if (LM && O?.kind === 'live') { clearTimeout(LM.timer); LM = null; } return close();
    case 'back': return goBack();
    case 'find': return open('find', { title: 'Find' });
    case 'sound': { SND.setSound(!SND.soundOn()); document.querySelectorAll('.snd').forEach(x => x.setAttribute('aria-pressed', SND.soundOn())); return crowd(); }
    case 'backup': { open('backup', { title: 'Back up your career' }); const o = O; o.text = await SV.exportCode(W); if (O === o) renderSheet(); return; }
    case 'savefile': if (await SV.backupFile(O.text, `gaa-manager-${tn(W.user).toLowerCase().replace(/[^a-z]+/g, '-')}-${W.year}.txt`)) backedUp('Backup saved'); return;
    case 'copysave': try { await navigator.clipboard.writeText(O.text); backedUp('Save copied'); } catch { $('#exp').select(); toast('Select all and copy the text'); } return;
    case 'bringback': return load(old);
    case 'repair': repairSheet(W, W.user); save(); return O ? renderSheet() : render();
    case 'autopick': autoPick(W, W.user); S.sel = null; save(); return render();
    case 'auto': W.auto = b.checked; save(); return;
    case 'totactics': leave(true); O = null; S.tab = 'squad'; S.squad = 'tactics'; return render();
    case 'live': return startLive(O.f);
    case 'quick': { const f = O.f; if (HURL()) L.playFixture(W, f); else { const m = L.newMatch(W, f); m.film = true; runTo(m); L.applyMatch(W, f, m); LASTM = { m, id: f.id }; HL.warm(); } save(); reset(); render(); return open('fx', { id: f.id, title: 'Result' }); }
    case 'asksoff': setAsks(false); toast('Your selectors have it. Turn it back on under Tactics.'); return decide(LM.m.ask?.def);
    case 'lasks': return setAsks(b.checked);
    case 'pause': LM.paused = !LM.paused; LM.ht = false; renderSheet(); return tickLive();
    case 'lauto': LM.m.s[LM.us].auto = b.checked; LM.m.inputs.push({ tick: LM.m.tick, side: LM.us, kind: 'auto', on: b.checked }); return;
    case 'subcancel': LM.subOut = null; return renderSheet();
    case 'reel': { const m = LM ? LM.m : LASTM?.m; if (m) { if (HL.prefs().mode === 'off') HL.setPref('mode', '2d'); playClips(m, HL.reel(m), () => {}); } return; }
    case 'livedone': { const f = LM.f; LM = null; reset(); render(); if (W.uni && f.stage === 'F' && f.res?.win === W.user) { SND.cheer(true); open('cup', { f, title: 'Champions' }); } return; }
    case 'skill': return open('skill', { title: 'A new skill' });
    case 'you': return open('you', { title: 'You as a manager' });
    case 'race': return open('race', { title: 'All-Stars race' });
    case 'book': return open('book', { title: 'Record book' });
    case 'nightnext': if (++O.st >= 8) { W.aw.seen = W.year; save(); } renderSheet(); return $('#sheet .sheet')?.scrollTo(0, 0);
    case 'nightend': O.st = 8; W.aw.seen = W.year; save(); renderSheet(); return $('#sheet .sheet')?.scrollTo(0, 0);
    case 'nextseason': {
      const kept = MV.closeYear(W); SC.partyOver(W); ST.winter(W); DESK.clear(W); const heard = [...kept, ...(advanceYear(W) || [])]; if (W.uni) MV.winterMoves(W); if (W.uni) W.uni.startRank = VO.countyRank(W, W.user); aims();
      L.note(W, `The ${W.year} season begins. League round 1 is on the weekend of ${weekLabel(W, 1)}.`); heard.slice().reverse().forEach(t => L.note(W, t, 'world'));
      save(); reset(); S.tab = 'home'; render(); scrollTo(0, 0);
      return W.uni ? open('winter', { title: `${W.year} pre-season`, heard, deals: W.uni.deal ? null : VO.dealOptions(W), pick: 0 }) : undefined;
    }
    case 'leadcall': { const l = LD.call(W, W.mv.talks.find(x => x.id === O.tid)); save(); if (l) toast(l); return renderSheet(); }
    case 'party': SC.hold(W, O.pp); save(); return renderSheet();
    case 'noparty': SC.hold(W, null); save(); return renderSheet();
    case 'bless': { const l = MV.release(W, O.tid); if (l) { O.done = l; L.note(W, l, 'move'); save(); } return renderSheet(); }
    case 'callup': { const p = MV.callUp(W); if (p) { L.note(W, `${p.n}, ${p.age}, is called up from the under-20s.`, 'move'); save(); toast(`${p.n} joins the panel`); } return render(); }
    case 'scout': if (W.mv.ev > 0) { W.mv.ev--; PB.book(W).scout = O.f.id; save(); } return renderSheet();
    case 'winterdone': if (O.deals) VO.takeDeal(W, O.deals[O.pick]); save(); return close();
    case 'setback': P = null; return render();
    case 'takejob': startGame(); return window.scrollTo(0, 0);
    case 'undrop': DESK.unhide(W); save(); return render();
    case 'staff': return open('staff', { title: 'Backroom team' });
    case 'handall': { const r = items().filter(x => x.d && !x.vital).map(x => DG.decide(W, x.d.id)).filter(Boolean); r.forEach(x => L.note(W, x.text, 'staff')); save(); toast(`Your team handled ${r.length}`); return render(); }
    case 'letthem': { const x = DESK.waiting(W).find(p => p.id === O.sid), r = x && DG.decide(W, O.sid); if (r) { O.head = x.t; O.done = `${r.by.n} decides. ${r.text.slice(x.t.length + 2).replace(/^./, c => c.toUpperCase())}`; L.note(W, r.text, 'staff'); save(); } return renderSheet(); }
    case 'pro': save(); try { localStorage.setItem('gaam.mode', 'pro'); } catch {} return location.reload();
    case 'story': return open('career', { title: 'Your story' });
    case 'save': save(); return toast('Saved');
    case 'import': return load($('#imp').value);
    case 'newgame': if (confirmNew()) { old = JSON.stringify(W); SV.clearLocal(undefined, old); W = null; P = null; S.seed = null; S.more = null; reset(); render(); scrollTo(0, 0); } return;
  }
});
// Opens a backup or the career you put aside. The one it replaces is kept, in case that was a mistake.
async function load(text) {
  try { const N = await SV.importCode(text || ''); if (N.pro) throw new Error('pro'); const was = W; if (was) { old = JSON.stringify(was); await SV.clearLocal(undefined, old); } else old = null; W = N; } catch (e) { return toast(e.message === 'pro' ? 'That is a Be a player career. Open it there.' : 'That save did not load'); }
  note = ''; document.body.classList.remove('onboard'); reset(); S.tab = 'home'; S.more = null; save(); aims(); render(); scrollTo(0, 0); toast('Career loaded');
}
document.addEventListener('change', async e => { if (e.target.id === 'impf' && e.target.files[0]) load(await e.target.files[0].text()); });
document.addEventListener('input', e => { if (e.target.id === 'findq') { O.q = e.target.value; $('#findres').innerHTML = F.results(W, O.q, seen, badge); } });
document.addEventListener('visibilitychange', () => { if (!LM || LM.m.done) return; if (document.hidden) { clearTimeout(LM.timer); SND.level(0, 0.05); } else if (O?.kind === 'live') { crowd(); if (!HL.active()) tickLive(); } });
initBack(() => !!W && (!!O || trail.length > 0 || S.tab !== 'home'), () => {
  if (HL.active()) return HL.pause(true);
  if (O?.kind === 'live' && LM && !LM.m.done) { LM.paused = true; clearTimeout(LM.timer); renderSheet(); return toast('Match paused'); }
  if (O) return $('.sheet .sbar [data-act="close"]')?.click();
  goBack();
});
let newArm = 0, cutArm = '';
function confirmNew() { if (Date.now() - newArm < 4000) return true; newArm = Date.now(); toast('Tap again to start a new game'); return false; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && O && !(O.kind === 'live' && LM && !LM.m.done)) { $('.sheet .sbar [data-act="close"]')?.click(); } });

// ---------- boot ----------
try { const t = localStorage.getItem('gaam.theme'); if (t) document.documentElement.dataset.theme = t; } catch {}
try { W = await SV.loadLocal(); } catch (e) { note = `${e.message} It has been left as it is until you start a new one.`; }
if (W) aims();
initSwipe();
DU.init(() => O, renderSheet);
GD.init(() => ({ W, S, O, busy: HL.active() || !!stopMini, todo: W ? items().length : 0, swipe: swipeOn(), render, close: () => { trail = []; O = null; }, toast }));
render();
SV.lastCareer().then(t => { old = t; if (t && !W && !P) render(); });
