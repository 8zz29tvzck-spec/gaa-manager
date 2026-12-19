// GAA Manager UI: one county, its panel and tactics, the 2027 season week by week, live matches.
import { CONFIG, COMP, STAGE, PROVINCES } from './config.js?v=20261219111634';
import { COUNTIES, DIVISIONS_2027 } from './data/counties.js?v=20261219111634';
import { HDIVISIONS_2027 } from './data/hurling.js?v=20261219111634';
import { buildWorld, advanceYear, squadOf, teamRating, sportData } from './world.js?v=20261219111634';
import { ratingFor, ATTRS, ATTR_LABEL, HURLING_LABEL } from './gen.js?v=20261219111634';
import { autoPick, repairSheet, fit, sheetIssues, BENCH } from './club.js?v=20261219111634';
import { step, scoreStr, total, minute, TACTICS, doSub } from './engine.js?v=20261219111634';
import { table, weekLabel, teamFixtures, nextFixture, status, ord, fxById, subsFor } from './season.js?v=20261219111634';
import * as L from './loop.js?v=20261219111634';
import * as SV from './save.js?v=20261219111634';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LINE_ORDER = ['FF', 'HF', 'MF', 'HB', 'FB', 'GK'];

let W = null;
let S = { sport: 'football', tab: 'home', squad: 'team', sel: null, tbl: 'league', div: 1, fx: 'mine', prov: null, sort: 'r' };
let O = null;           // overlay sheet: { kind, ... }
let LM = null;          // live match: { m, f, speed, timer, paused, tab }

// ---------- colours ----------
const hexRgb = h => { h = String(h).replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const toHex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const readable = (col, bg) => { const to = lum(bg) > 0.4 ? [0, 0, 0] : [255, 255, 255]; let c = col; for (let t = 0.05; t <= 1 && contrast(c, bg) < 4.5; t += 0.05) c = mix(col, to, t); return toHex(c); };
function theme(t) {
  const st = document.documentElement.style;
  let a = hexRgb(t.colours[0]), b = hexRgb(t.colours[1]);
  if (lum(a) > 0.7 || lum(a) < 0.01) [a, b] = [b, a];
  st.setProperty('--club', toHex(a)); st.setProperty('--club2', toHex(b));
  st.setProperty('--club-on', contrast(a, [255, 255, 255]) >= contrast(a, [21, 24, 20]) ? '#ffffff' : '#151814');
  st.setProperty('--accent-l', readable(a, [241, 239, 234])); st.setProperty('--accent-d', readable(a, [17, 20, 18]));
}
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
function save() { if (W) SV.saveLocal(W); }

// ---------- start ----------
function renderStart() {
  document.body.classList.add('onboard');
  const hurl = S.sport === 'hurling';
  $('#top').innerHTML = `<div class="who"><b>GAA Manager</b><span class="sub">${hurl ? 'Hurling' : 'Gaelic football'} · ${CONFIG.startYear} season</span></div>`;
  $('#tabs').innerHTML = '';
  let groups;
  if (hurl) {
    // Hurling: the counties in the Liam MacCarthy Cup and the Joe McDonagh Cup can be managed.
    const H = sportData('hurling').teams;
    groups = [['Munster SHC', 'Munster'], ['Leinster SHC', 'Leinster'], ['Joe McDonagh Cup', 'JMD']].map(([title, prov]) => {
      const list = H.filter(c => c.prov === prov).sort((a, b) => a.name.localeCompare(b.name));
      return `<section class="card"><h2>${title}</h2><div class="pickgrid">${list.map(c => `<button data-pick="${c.id}">${badge(c.id)}<span>${esc(c.name)}<small>Division ${['1A', '1B', '2', '3'][HDIV[c.id] - 1]}</small></span></button>`).join('')}</div></section>`;
    }).join('');
  } else groups = [1, 2, 3, 4].map(d => {
    const list = COUNTIES.filter(c => !c.noLeague && (DIV[c.id] === d)).sort((a, b) => a.name.localeCompare(b.name));
    return `<section class="card"><h2>Division ${d}</h2><div class="pickgrid">${list.map(c => `<button data-pick="${c.id}">${badge(c.id)}<span>${esc(c.name)}<small>${esc(c.prov)}</small></span></button>`).join('')}</div></section>`;
  }).join('');
  const intro = hurl
    ? `Manage a county hurling team through the ${CONFIG.startYear} Allianz Hurling League, the Munster or Leinster round robin and the All-Ireland series, or the Joe McDonagh Cup. Divisions and championships follow the 2026 results. Panels are built from each county's 2026 team lists, and every rating is a game estimate.`
    : `Manage a county football team through the ${CONFIG.startYear} Allianz League, your provincial championship and the All-Ireland series. Divisions are the confirmed ${CONFIG.startYear} line-ups. Panels are built from each county's 2026 championship team lists, and every rating is a game estimate.`;
  $('#main').innerHTML = `<div class="wide start" style="padding:0">
    <section class="card"><div class="seg" role="group" aria-label="Sport" style="margin-bottom:10px">${[['football', 'Football'], ['hurling', 'Hurling']].map(([k, l]) => `<button data-sport="${k}" aria-pressed="${S.sport === k}">${l}</button>`).join('')}</div>
    <h1>Pick your county</h1><p class="sub">${intro}</p>
    <details><summary>Game seed</summary><p class="sub">The same seed gives the same players and draws.</p><input type="text" id="seed" value="${S.seed || (S.seed = Math.random().toString(36).slice(2, 8))}" aria-label="Seed"></details>
    <details><summary>Load a saved game code</summary><textarea id="imp" aria-label="Save code"></textarea><button class="btn alt sm" data-act="import" style="margin-top:6px">Load</button></details></section>
    ${groups}</div>`;
}
const DIV = {};
DIVISIONS_2027.forEach((d, i) => d.forEach(id => { DIV[id] = i + 1; }));
const HDIV = {};
HDIVISIONS_2027.forEach((d, i) => d.forEach(id => { HDIV[id] = i + 1; }));

function startGame(id) {
  const seed = ($('#seed')?.value || 'gaa').trim();
  W = buildWorld(seed, id, S.sport);
  W.user = id;
  L.note(W, `Welcome to ${W.teams[id].name}. The league starts on the weekend of ${weekLabel(W, 1)}.`, 'info');
  document.body.classList.remove('onboard');
  save(); render();
}

// ---------- frame ----------
const ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  squad: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/>',
  fixtures: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  tables: '<path d="M4 6h16M4 12h16M4 18h16"/><path d="M9 4v16"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
};
const TABS = [['home', 'Home'], ['squad', 'Squad'], ['fixtures', 'Fixtures'], ['tables', 'Tables'], ['more', 'More']];

function render() {
  if (!W) return renderStart();
  const t = W.teams[W.user]; theme(t);
  const uf = L.userFixture(W);
  const over = L.isSeasonOver(W);
  const cta = over ? 'Season review' : uf && !uf.res ? 'Match day' : 'Continue';
  $('#top').innerHTML = `${badge(W.user)}<div class="who"><b>${esc(t.name)}</b><span class="sub">${HURL() ? 'Hurling · ' : ''}${W.year} · ${W.wk < 1 ? 'Pre-season' : `Wk ${W.wk} · ${weekLabel(W, W.wk)}`}</span></div>
    <button class="btn alt sm" data-act="ahead" aria-label="Sim ahead" title="Sim ahead"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 6l6 6-6 6M13 6l6 6-6 6"/></svg><span class="wideonly">&nbsp;Sim ahead</span></button><button class="btn sm" data-act="go">${cta}</button>`;
  $('#tabs').innerHTML = TABS.map(([k, l]) => `<button data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24">${ICONS[k]}</svg>${l}</button>`).join('');
  $('#main').innerHTML = ({ home, squad, fixtures, tables, more })[S.tab]();
  renderSheet();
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
  if (over) hero = `<p class="eyebrow">${W.year} season</p><h1>Season over</h1><p class="meta">${W.comps.SFC.champ ? esc(tn(W.comps.SFC.champ)) + ' are All-Ireland champions.' : ''}</p><button class="btn" data-act="go">Season review</button>`;
  else if (nf) {
    const opp = nf.h === W.user ? nf.a : nf.h;
    const thisWeek = nf.wk === W.wk;
    hero = `<p class="eyebrow">${thisWeek ? 'This weekend' : 'Next match'} · ${weekLabel(W, nf.wk)}</p><h1>${nf.h === W.user ? 'v' : 'at'} ${esc(tn(opp))}</h1>
      <p class="meta">${esc(compLabel(nf))} · ${esc(venue(nf))}<br>Team rating ${teamRating(W, W.user)} v ${teamRating(W, opp)}</p>
      <div class="row wrap">${thisWeek ? `<button class="btn" data-act="go">Go to match</button>` : `<button class="btn" data-act="tonext">Play on to it</button>`}<button class="btn alt" data-tab="squad">Team sheet</button></div>`;
  } else hero = `<p class="eyebrow">Week ${W.wk}</p><h1>No game fixed</h1><p class="meta">Your next game depends on a draw still to be made.</p><button class="btn" data-act="go">Continue</button>`;
  const issues = sheetIssues(W, W.user);
  const st = status(W, W.user).map(s => `<span class="chip on">${esc(s.text)}</span>`).join('');
  const recent = teamFixtures(W, W.user).filter(f => f.res).slice(-5).reverse();
  return `<section class="hero wide">${hero}</section>
  ${issues.length ? `<section class="card wide"><h3 class="warn">Team sheet needs a look</h3><p class="sub">${issues.map(esc).join('. ')}.</p><button class="btn sm" data-act="repair">Fix it for me</button></section>` : ''}
  <section class="card"><h2>Where you stand</h2><div class="chips">${st}</div>${W.teams[W.user].div ? miniTable() : ''}</section>
  <section class="card"><h2>Recent results</h2>${recent.length ? `<ul class="list">${recent.map(f => `<li><button class="rowbtn" data-fx="${f.id}">${resultMark(f)}<span class="grow">${fxLine(f)}</span></button></li>`).join('')}</ul>` : '<p class="empty">No games played yet.</p>'}</section>
  <section class="card wide"><h2>News</h2><ul class="list news">${W.news.slice(0, 8).map(n => `<li><span class="sub" style="min-width:52px">${n.wk < 1 ? 'Pre' : 'Wk ' + n.wk}</span><span>${esc(n.text)}</span></li>`).join('') || '<li class="empty">Nothing yet.</li>'}</ul></section>`;
}
function miniTable() {
  const d = W.teams[W.user].div; const t = table(W, `D${d}`);
  return `<table style="margin-top:8px"><thead><tr><th>Division ${divName(d)}</th><th>P</th><th>W</th><th>D</th><th>L</th><th>Diff</th><th>Pts</th></tr></thead><tbody>${t.map((r, i) => `<tr class="${r.id === W.user ? 'me' : ''} ${i < 2 && d > 1 ? 'up' : ''} ${downRow(d, i) ? 'down' : ''}"><td>${i + 1}. ${esc(tn(r.id))}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.f - r.a > 0 ? '+' : ''}${r.f - r.a}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table>`;
}

// ---------- squad ----------
function squad() {
  const seg = `<div class="seg wide" role="group" aria-label="Squad view">${[['team', 'Team sheet'], ['players', 'Panel'], ['tactics', 'Tactics']].map(([k, l]) => `<button data-sq="${k}" aria-pressed="${S.squad === k}">${l}</button>`).join('')}</div>`;
  return seg + ({ team: teamSheet, players: panel, tactics: tacticsView })[S.squad]();
}
function slotCell(i) {
  const t = W.teams[W.user]; const pid = t.sheet.xi[i]; const p = W.players[pid]; const line = CONFIG.slots[i];
  const f = p ? fit(p, line) : 0;
  return `<button class="slot ${S.sel === 'x' + i ? 'sel' : ''} ${!p || p.inj ? 'off' : ''}" data-slot="x${i}" aria-label="${esc(CONFIG.slotNames[i])}: ${esc(p?.n || 'empty')}"><b>${esc(p ? p.n.split(' ').slice(-1)[0] : '—')}</b><i>${i + 1} · ${line}${p ? ' · ' + f : ''}</i></button>`;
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
    picker = `<section class="card"><h3>${isX ? esc(CONFIG.slotNames[idx]) : 'Bench place ' + (idx + 1)}: pick a player</h3><ul class="list">${cands.map(({ p, v }) => `<li><button class="prow" data-put="${p.id}" ${p.inj ? 'disabled' : ''}><span class="ln">${p.line}</span><span>${esc(p.n)}<br><span class="sub">${p.inj ? `<span class="bad">Injured ${p.inj} wk</span>` : `${where(p.id) || 'Not selected'} · cond ${Math.round(p.cond)}%`}</span></span><span class="r">${v}</span><span class="sub">${line && p.line !== line ? 'out of line' : ''}</span></button></li>`).join('')}</ul></section>`;
  }
  return `<section class="card wide"><div class="row"><h2 class="grow">Starting fifteen</h2><span class="sub">Rating ${teamRating(W, W.user)}</span><button class="btn alt sm" data-act="autopick">Auto-pick</button></div>
    <p class="sub">Tap a position, then pick who plays there. The number under each name is his rating in that position.</p>${pitch}</section>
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
  <ul class="list">${ps.map(p => `<li><button class="prow" data-player="${p.id}"><span class="ln">${p.line}</span><span>${esc(p.n)}${p.gen ? ' <span class="tag">gen</span>' : ''}<br><span class="sub">${p.age}${p.club ? ` · ${esc(p.club)}` : ''} · ${role(p.id) || 'Squad'}${p.inj ? ` · <span class="bad">injured ${p.inj} wk</span>` : ''}${p.sc.apps ? ` · ${p.sc.apps} apps, ${p.sc.g}-${p.sc.p}` : ''}</span></span><span class="r">${ratingFor(p)}</span><span><span class="bar" title="Condition"><i style="width:${p.cond}%"></i></span></span></button></li>`).join('')}</ul></section>`;
}
function tacticsView() {
  const tac = W.tactics[W.user];
  const seg = (k, title, help) => `<section class="card"><h3>${title}</h3><p class="sub">${help}</p><div class="seg" role="group" aria-label="${title}">${Object.entries(TACTICS[k]).map(([v, l]) => `<button data-tac="${k}:${v}" aria-pressed="${tac[k] === v}">${l}</button>`).join('')}</div></section>`;
  return seg('style', 'Approach', 'Attacking creates more chances and gives more away. Defensive packs bodies behind the ball.')
    + (HURL() ? seg('kickout', 'Puck-outs', 'Short puck-outs are usually kept. Long ones are a contest that favours strong half-forwards and midfielders.')
      + seg('range', 'Shooting', 'Shooting from distance means more shots at the posts, at a lower success rate. Working it in means fewer, better chances.')
      : seg('kickout', 'Kick-outs', 'Short kick-outs are usually kept. Long ones are a contest that favours a strong midfield.')
      + seg('range', 'Shooting', 'Shooting from distance means more two-pointers tried from outside the arc, at a lower success rate.'))
    + `<section class="card"><h3>Substitutions</h3><label class="row"><input type="checkbox" data-act="auto" ${W.auto ? 'checked' : ''}> <span>Let my assistant make changes in the second half</span></label></section>`;
}

// ---------- fixtures ----------
function fixtures() {
  const seg = `<div class="seg wide" role="group" aria-label="Fixtures">${[['mine', 'My games'], ['week', 'This week'], ['all', 'All']].map(([k, l]) => `<button data-fxv="${k}" aria-pressed="${S.fx === k}">${l}</button>`).join('')}</div>`;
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
  const seg = `<div class="seg wide" role="group" aria-label="Competition">${[['league', 'League'], ['prov', 'Provincial'], ['sfc', HURL() ? 'MacCarthy' : 'Sam Maguire'], ['tc', HURL() ? 'McDonagh' : 'Tailteann'], ['hon', 'Honours']].map(([k, l]) => `<button data-tbl="${k}" aria-pressed="${S.tbl === k}">${l}</button>`).join('')}</div>`;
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
  return `<section class="card"><h2>Save</h2><p class="sub">The game saves itself in this browser after every week and match.</p><div class="row wrap"><button class="btn sm" data-act="save">Save now</button><button class="btn alt sm" data-act="export">Export save code</button></div><div id="exp"></div>
    <details style="margin-top:8px"><summary>Load a save code</summary><textarea id="imp" aria-label="Save code"></textarea><button class="btn alt sm" data-act="import" style="margin-top:6px">Load</button></details></section>
  <section class="card"><h2>Display</h2><div class="seg" role="group" aria-label="Theme">${[['', 'Auto'], ['light', 'Light'], ['dark', 'Dark']].map(([k, l]) => `<button data-theme="${k}" aria-pressed="${(document.documentElement.dataset.theme || '') === k}">${l}</button>`).join('')}</div></section>
  <section class="card"><h2>About</h2><p class="sub">${HURL()
    ? `Hurling. Divisions 1A to 3, the Munster and Leinster round robins, the All-Ireland series and the Joe McDonagh Cup follow the ${CONFIG.startYear} set-up as known in December 2026 (goal 3, point 1; no two-pointer in hurling). The Christy Ring Cup and lower tiers are not modelled, so the counties in them play the league only. Panels start from the real players named in each county's 2026 team lists; counties with no list found have generated panels.`
    : `Divisions, provinces, competition formats and scoring rules follow the real ${CONFIG.startYear} set-up as published by December 2026 (goal 3, point 1, two points from outside the 40m arc). Panels start from the real players named in each county's 2026 championship team lists (players who have since retired are left out).`} Players marked "gen" are generated. Clubs are shown where a source gave them. Ages, ratings and attributes are game estimates, not official figures. Seed: ${esc(W.seed)}.</p></section>
  <section class="card"><h2>New game</h2><p class="sub">Starts again with a new county. Your current career is replaced.</p><button class="btn alt sm" data-act="newgame">Start a new game</button></section>`;
}

// ---------- sheets ----------
function renderSheet() {
  const el = $('#sheet');
  if (!O) { el.innerHTML = ''; document.body.style.overflow = ''; return; }
  document.body.style.overflow = 'hidden';
  const k = O.kind;
  const body = ({ prematch: prematchSheet, live: liveSheet, player: playerSheet, fx: fxSheet, ahead: aheadSheet, review: reviewSheet })[k]();
  const fresh = !O.shown; O.shown = true; // animate only when the sheet first opens, not on every live update
  const keepScroll = el.firstElementChild?.scrollTop || 0;
  el.innerHTML = `<div class="sheet ${k === 'live' ? 'match' : ''} ${fresh ? 'in' : ''}" role="dialog" aria-modal="true" aria-label="${esc(O.title || '')}"><div class="sbar">${k === 'live' && !LM?.m.done ? `<b class="grow">${esc(O.title)}</b>` : `<button data-act="close">‹ Back</button><b class="grow">${esc(O.title || '')}</b>`}</div><div class="sbody">${body}</div></div>`;
  if (!fresh) el.firstElementChild.scrollTop = keepScroll;
}
function open(kind, extra = {}) { O = { kind, ...extra }; renderSheet(); }
function close() { O = null; render(); }

function prematchSheet() {
  const f = O.f; const opp = f.h === W.user ? f.a : f.h;
  const issues = sheetIssues(W, W.user);
  const tac = W.tactics[W.user];
  return `<section class="hero"><p class="eyebrow">${esc(compLabel(f))}</p><h1>${esc(tn(f.h))} v ${esc(tn(f.a))}</h1><p class="meta">${esc(venue(f))} · ${weekLabel(W, f.wk)}<br>Team rating ${teamRating(W, W.user)} v ${teamRating(W, opp)}${f.ko ? ' · Knockout: extra time and penalties if level' : ''}</p>
    <div class="row wrap"><button class="btn" data-act="live">Play live</button><button class="btn alt" data-act="quick">Quick result</button></div></section>
    ${issues.length ? `<section class="card"><p class="warn">${issues.map(esc).join('. ')}.</p><button class="btn sm" data-act="repair">Fix it for me</button></section>` : ''}
    <section class="card"><h3>Tactics</h3><p class="sub">${TACTICS.style[tac.style]} · ${TACTICS.kickout[tac.kickout]} ${HURL() ? 'puck-outs' : 'kick-outs'} · ${TACTICS.range[tac.range]}. You can change these during the match.</p><button class="btn alt sm" data-act="totactics">Change tactics or team</button></section>
    <section class="card"><h3>${esc(tn(opp))}: form</h3>${teamFixtures(W, opp).filter(x => x.res).slice(-4).reverse().map(x => fxLine(x)).join('') || '<p class="empty">No games yet.</p>'}</section>`;
}

// ---------- live match ----------
const EV = {
  goal: e => `GOAL! ${e.name} finds the net.`, point: e => `Point, ${e.name}.`, two: e => `Two-pointer! ${e.name} from outside the arc.`,
  free: e => `${e.name} converts the free.`, free2: e => `${e.name} lands a two-point free from distance.`, freewide: e => `${e.name} misses the free${e.far ? ' from distance' : ''}.`,
  wide: e => `${e.name} ${HURL() ? 'drives' : 'kicks'} wide.`, freefar: e => `${e.name} points a long-range free.`, wide2: e => `${e.name} tries one from outside the arc. Wide.`, save: e => `Great save! ${e.name} denied.`,
  black: e => HURL() ? `Sin bin: ${e.name} goes off for ten minutes for a cynical foul.` : `Black card: ${e.name} goes to the sin bin for ten minutes.`, back: e => `${e.name} is back from the sin bin.`,
  sub: e => `Substitution: ${e.name} on for ${e.outName}.`, ht: () => 'Half-time.', et: () => 'Level at full-time. Extra time.', eth: () => 'Half-time in extra time.',
  ft: () => 'Full-time.', pens: e => `Penalties: ${e.pens[0]}-${e.pens[1]}.`, turnover: () => 'Turnover in the middle.',
};
function startLive(f) {
  const m = L.newMatch(W, f);
  LM = { m, f, speed: 1, paused: false, us: f.h === W.user ? 0 : 1, tab: 'feed' };
  open('live', { title: `${W.teams[f.h].short} v ${W.teams[f.a].short}` });
  tickLive();
}
function tickLive() {
  clearTimeout(LM?.timer);
  if (!LM || LM.m.done || LM.paused) return;
  const m = LM.m; const n = LM.speed >= 99 ? 999 : LM.speed;
  for (let i = 0; i < n && !m.done; i++) {
    const before = m.ev.length; step(m);
    if (m.ev.slice(before).some(e => e.type === 'ht' || e.type === 'et')) { LM.paused = true; break; }
  }
  if (m.done) finishLive(); else renderSheet();
  if (!m.done && !LM.paused) LM.timer = setTimeout(tickLive, LM.speed >= 99 ? 0 : 650);
}
function finishLive() {
  L.applyMatch(W, LM.f, LM.m);
  save(); renderSheet();
}
function liveSheet() {
  const m = LM.m; const [H, A] = m.s;
  const clock = m.done ? 'FT' : `${Math.min(minute(m), m.period >= 3 ? 90 : 70)}'`;
  const per = ['', '1st half', '2nd half', 'Extra time', 'Extra time'][m.period];
  const sb = `<div class="score"><div>${badge(H.id)}<div class="t">${esc(H.short)}</div><div class="g">${scoreStr(H.sc)}</div><div class="tot">(${total(H.sc)})</div></div>
    <div><div class="clock">${clock}</div><div class="sub">${m.done ? (m.pens ? `Pens ${m.pens[0]}-${m.pens[1]}` : m.et ? 'After extra time' : 'Full-time') : per}</div></div>
    <div>${badge(A.id)}<div class="t">${esc(A.short)}</div><div class="g">${scoreStr(A.sc)}</div><div class="tot">(${total(A.sc)})</div></div></div>`;
  const stats = `<div class="statgrid"><span>${H.sc.poss}</span><span>Possessions</span><span>${A.sc.poss}</span><span>${H.sc.sh}</span><span>Shots</span><span>${A.sc.sh}</span>${HURL() ? '' : `<span>${H.sc.two}</span><span>Two-pointers</span><span>${A.sc.two}</span>`}<span>${H.sc.w}</span><span>Wides</span><span>${A.sc.w}</span><span>${H.subs}</span><span>Subs used</span><span>${A.subs}</span></div>`;
  const evs = m.ev.slice().reverse().filter(e => EV[e.type]).map(e => {
    const big = ['goal', 'two', 'free2', 'ht', 'ft', 'et', 'pens', 'black'].includes(e.type);
    const who = e.side >= 0 ? `<b>${esc(m.s[e.side].short)}</b> ` : '';
    return `<li class="${big ? 'big' : ''} ${e.type === 'goal' ? 'goal' : ''}"><b class="m">${e.min}'</b><span>${who}${esc(EV[e.type](e))}</span></li>`;
  }).join('');
  const us = m.s[LM.us];
  let ctl;
  if (m.done) ctl = `<button class="btn" data-act="livedone">Done</button>`;
  else ctl = `<button class="btn" data-act="pause">${LM.paused ? 'Resume' : 'Pause'}</button>
    <div class="seg grow" role="group" aria-label="Speed">${[[1, 'Normal'], [4, 'Fast'], [99, 'Finish']].map(([v, l]) => `<button data-speed="${v}" aria-pressed="${LM.speed === v}">${l}</button>`).join('')}</div>`;
  const tac = us.tac;
  const feed = `<section class="card pn p-feed"><h3>Commentary</h3><ul class="feed">${evs}</ul></section>`;
  if (m.done) return `<div class="side">${sb}<div class="row">${ctl}</div><section class="card">${stats}</section></div><div>${playerLines(m)}${feed}</div>`;
  const tabs = [['feed', 'Commentary'], ['stats', 'Stats'], ['tac', 'Tactics'], ['subs', `Subs ${us.subs}/${m.subsMax + (m.et ? 2 : 0)}`]];
  const panels = `<section class="card pn p-stats">${stats}</section>
    <section class="card pn p-tac">${Object.keys(TACTICS).map(k => `<div class="seg" role="group" aria-label="${k}" style="margin-bottom:6px">${Object.entries(TACTICS[k]).map(([v, l]) => `<button data-ltac="${k}:${v}" aria-pressed="${tac[k] === v}">${l}</button>`).join('')}</div>`).join('')}
    <label class="row"><input type="checkbox" data-act="lauto" ${us.auto ? 'checked' : ''}> <span class="sub">Assistant makes changes</span></label></section>
    <section class="card pn p-subs">${LM.subOut ? subIn(us) : subOut(us)}</section>`;
  return `<div class="lv" data-tab="${LM.tab}" style="display:contents"><div class="side">${sb}<div class="row">${ctl}</div>
    <div class="seg" role="group" aria-label="Match panels">${tabs.map(([k, l]) => `<button class="t-${k}" data-ltab="${k}" aria-pressed="${LM.tab === k}">${l}</button>`).join('')}</div>${panels}</div><div>${feed}</div></div>`;
}
function subOut(us) {
  const m = LM.m;
  if (us.subs >= m.subsMax + (m.et ? 2 : 0)) return '<p class="empty">All substitutions used.</p>';
  return `<p class="sub">Who comes off?</p><ul class="list">${us.on.map(o => `<li><button class="prow" data-subout="${o.p.id}"><span class="ln">${o.line}</span><span>${esc(o.p.n)}</span><span class="r">${fit(o.p, o.line)}</span><span class="sub">${Math.round((m.t - o.from) / 60)}'</span></button></li>`).join('')}</ul>`;
}
function subIn(us) {
  const o = us.on.find(x => x.p.id === LM.subOut);
  if (!o) { LM.subOut = null; return subOut(us); }
  return `<p class="sub">Replacing ${esc(o.p.n)} (${o.line}). <button class="btn alt sm" data-act="subcancel">Cancel</button></p><ul class="list">${us.bench.map(p => ({ p, v: fit(p, o.line) })).sort((a, b) => b.v - a.v).map(({ p, v }) => `<li><button class="prow" data-subin="${p.id}"><span class="ln">${p.line}</span><span>${esc(p.n)}</span><span class="r">${v}</span><span></span></button></li>`).join('')}</ul>`;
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
    <p class="sub">${esc(tn(p.cty))}${p.club ? ` · ${esc(p.club)}` : ''} · age ${p.age} · condition ${Math.round(p.cond)}%${p.inj ? ` · <span class="bad">injured, ${p.inj} week${p.inj > 1 ? 's' : ''}</span>` : ''}</p>
    <p class="sub">This season: ${p.sc.apps} appearances, ${p.sc.g}-${p.sc.p}${p.sc.t ? ` (${p.sc.t} two-pointers)` : ''}</p></section>
    <section class="card"><h3>Rating by position</h3><div class="chips">${byLine}</div></section>
    <section class="card"><h3>Attributes</h3><div class="attrs">${attrs}</div><p class="sub" style="margin-top:8px">${p.gen ? 'Generated player to fill out the panel.' : `Real player, named in ${esc(curPanels()[p.cty]?.src || '2026 team lists')}. ${PANEL_CHECK(p)}`} Age, ratings and attributes are game estimates.</p></section>`;
}
function fxSheet() {
  const f = fxById(W, O.id);
  if (!f.res) return `<section class="card"><p class="sub">${esc(compLabel(f))} · ${weekLabel(W, f.wk)} · ${esc(venue(f))}</p>${fxLine(f)}</section>`;
  const r = f.res;
  const sc = (pid, st) => `<li><span class="grow">${esc(W.players[pid]?.n || 'Retired player')}</span><span class="num">${st.g}-${st.p}</span></li>`;
  const lines = r.ps ? ['h', 'a'].map(s => { const id = f[s]; const rows = Object.entries(r.ps).filter(([pid, st]) => W.players[pid]?.cty === id && (st.g || st.p)).sort((a, b) => (b[1].g * 3 + b[1].p) - (a[1].g * 3 + a[1].p)); return `<h3>${esc(tn(id))}</h3><ul class="list">${rows.map(([pid, st]) => sc(pid, st)).join('') || '<li class="empty">No scorers</li>'}</ul>`; }).join('') : '';
  return `<section class="card"><p class="sub">${esc(compLabel(f))} · ${weekLabel(W, f.wk)} · ${esc(venue(f))}</p>${fxLine(f)}
    <div class="statgrid" style="margin-top:10px"><span>${total(r.h)}</span><span>Total</span><span>${total(r.a)}</span>${HURL() ? '' : `<span>${r.h.two}</span><span>Two-pointers</span><span>${r.a.two}</span>`}<span>${r.h.sh}</span><span>Shots</span><span>${r.a.sh}</span><span>${r.h.w}</span><span>Wides</span><span>${r.a.w}</span></div></section>
    ${lines ? `<section class="card">${lines}</section>` : ''}`;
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
  return `<section class="hero"><p class="eyebrow">${W.year} season review</p><h1>${esc(t.name)}</h1><p class="meta">Played ${mine.length}, won ${w}, drew ${d}, lost ${mine.length - w - d}.${pos ? ` Finished ${ord(pos)} in Division ${divName(t.div)}.` : ''}</p><button class="btn" data-act="nextseason">Start ${W.year + 1}</button></section>
    <section class="card"><h3>Honours</h3><ul class="list"><li><span class="grow">${COMP.SFC}</span><b>${esc(tn(c.SFC.champ))}</b></li><li><span class="grow">${COMP.TC}</span><b>${esc(tn(c.TC.champ))}</b></li>${PROVINCES.map(p => `<li><span class="grow">${p}</span><b>${esc(tn(c.PROV[p].champ))}</b></li>`).join('')}</ul></section>
    <section class="card"><h3>Top scorers</h3><ul class="list">${top.map(p => `<li><span class="grow">${esc(p.n)}</span><span class="num">${p.sc.g}-${p.sc.p} (${p.sc.g * 3 + p.sc.p})</span></li>`).join('')}</ul><p class="sub">Next season: the top two in each division go up and the bottom two go down. Players age a year, older players may retire and new players join the panel.</p></section>`;
}

// ---------- actions ----------
function go() {
  if (L.isSeasonOver(W)) return open('review', { title: 'Season review' });
  const uf = L.userFixture(W);
  if (uf && !uf.res) return open('prematch', { f: uf, title: 'Match day' });
  L.week(W); save();
  const nu = L.userFixture(W);
  if (nu && !nu.res) toast(`Match day: ${tn(nu.h)} v ${tn(nu.a)}`);
  render();
}
function simTo(target, quick) {
  let guard = 0;
  const stopAtMine = () => { const uf = L.userFixture(W); return uf && !uf.res && !quick; };
  while (guard++ < 60 && !L.isSeasonOver(W)) {
    if (stopAtMine()) break;
    if (target === 'draw' && nextFixture(W, W.user)) { if (nextFixture(W, W.user).wk === W.wk) break; }
    if (typeof target === 'number' && W.wk >= target) break;
    L.week(W);
  }
  save(); O = null; render();
  const uf = L.userFixture(W);
  if (uf && !uf.res) open('prematch', { f: uf, title: 'Match day' });
  else if (L.isSeasonOver(W)) open('review', { title: 'Season review' });
}

document.addEventListener('click', async e => {
  const b = e.target.closest('button,input[type=checkbox]'); if (!b) return;
  const d = b.dataset;
  if (d.sport) { S.sport = d.sport; S.seed = $('#seed')?.value || S.seed; return render(); }
  if (d.pick) return startGame(d.pick);
  if (d.tab) { S.tab = d.tab; O = null; S.sel = null; render(); window.scrollTo(0, 0); return; }
  if (d.sq) { S.squad = d.sq; S.sel = null; return render(); }
  if (d.sort) { S.sort = d.sort; return render(); }
  if (d.fxv) { S.fx = d.fxv; return render(); }
  if (d.tbl) { S.tbl = d.tbl; return render(); }
  if (d.div) { S.div = +d.div; return render(); }
  if (d.prov) { S.prov = d.prov; return render(); }
  if (d.theme !== undefined) { if (d.theme) document.documentElement.dataset.theme = d.theme; else delete document.documentElement.dataset.theme; try { localStorage.setItem('gaam.theme', d.theme); } catch {} return render(); }
  if (d.player) return open('player', { pid: +d.player, title: 'Player' });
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
  if (d.tac) { const [k, v] = d.tac.split(':'); W.tactics[W.user][k] = v; save(); return render(); }
  if (d.simto) { const v = d.simto; const q = $('#qk')?.checked; return simTo(v === 'end' ? 999 : v === 'draw' ? 'draw' : +v, q); }
  if (d.speed) { LM.speed = +d.speed; if (LM.paused && LM.speed === 99) LM.paused = false; renderSheet(); return tickLive(); }
  if (d.ltac) { const [k, v] = d.ltac.split(':'); LM.m.inputs.push({ tick: LM.m.tick, side: LM.us, kind: 'tac', tac: { [k]: v } }); LM.m.s[LM.us].tac[k] = v; return renderSheet(); }
  if (d.ltab) { LM.tab = d.ltab; return renderSheet(); }
  if (d.subout) { LM.subOut = +d.subout; return renderSheet(); }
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
    case 'close': if (LM) { clearTimeout(LM.timer); LM = null; } return close();
    case 'repair': repairSheet(W, W.user); save(); return O ? renderSheet() : render();
    case 'autopick': autoPick(W, W.user); S.sel = null; save(); return render();
    case 'auto': W.auto = b.checked; save(); return;
    case 'totactics': O = null; S.tab = 'squad'; S.squad = 'tactics'; return render();
    case 'live': return startLive(O.f);
    case 'quick': { const f = O.f; L.playFixture(W, f); save(); O = null; render(); return open('fx', { id: f.id, title: 'Result' }); }
    case 'pause': LM.paused = !LM.paused; renderSheet(); return tickLive();
    case 'lauto': LM.m.s[LM.us].auto = b.checked; LM.m.inputs.push({ tick: LM.m.tick, side: LM.us, kind: 'auto', on: b.checked }); return;
    case 'subcancel': LM.subOut = null; return renderSheet();
    case 'livedone': LM = null; O = null; render(); return;
    case 'nextseason': advanceYear(W); L.note(W, `The ${W.year} season begins. League round 1 is on the weekend of ${weekLabel(W, 1)}.`); save(); O = null; S.tab = 'home'; return render();
    case 'save': save(); return toast('Saved');
    case 'export': { const code = await SV.exportCode(W); $('#exp').innerHTML = `<textarea readonly aria-label="Save code">${esc(code)}</textarea><p class="sub">Copy this code and keep it somewhere safe.</p>`; try { await navigator.clipboard.writeText(code); toast('Copied'); } catch {} return; }
    case 'import': { try { W = await SV.importCode($('#imp').value); save(); document.body.classList.remove('onboard'); O = null; render(); toast('Loaded'); } catch (err) { toast('That code did not load'); } return; }
    case 'newgame': if (confirmNew()) { SV.clearLocal(); W = null; O = null; render(); } return;
  }
});
let newArm = 0;
function confirmNew() { if (Date.now() - newArm < 4000) return true; newArm = Date.now(); toast('Tap again to replace your career'); return false; }
document.addEventListener('keydown', e => { if (e.key === 'Escape' && O && !(O.kind === 'live' && LM && !LM.m.done)) { if (LM) { clearTimeout(LM.timer); LM = null; } close(); } });

// ---------- boot ----------
try { const t = localStorage.getItem('gaam.theme'); if (t) document.documentElement.dataset.theme = t; } catch {}
W = SV.loadLocal();
render();
