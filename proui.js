// Be a player: every screen, as plain markup. Taps carry data-p="action:value" and are handled in proapp.js. Nothing here changes the game.
import { COMP, STAGE } from './config.js?v=20261224172930';
import { COUNTIES } from './data/counties.js?v=20261224172930';
import { CLUBS } from './data/clubs.js?v=20261224172930';
import { ATTRS, WEIGHTS } from './gen.js?v=20261224172930';
import { table, weekLabel, weekDate, status } from './season.js?v=20261224172930';
import { total, minute } from './engine.js?v=20261224172930';
import { ground } from './pov.js?v=20261224172930';
import * as P from './pro.js?v=20261224172930';
import { hexRgb, contrast } from './theme.js?v=20261224172930';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const btn = (p, l, cls = '', off = false) => `<button class="btn ${cls}" data-p="${p}"${off ? ' disabled' : ''}>${l}</button>`;
const pick = (p, L, cur, label) => `<div class="picks" role="group" aria-label="${label}">${L.map(([v, l]) => `<button data-p="${p}:${v}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
const seg = (p, L, cur, label) => `<div class="seg" role="group" aria-label="${label}">${L.map(([v, l]) => `<button data-p="${p}:${v}" aria-pressed="${v === cur}">${l}</button>`).join('')}</div>`;
const chips = L => `<span class="fxs">${L.map(([t, s]) => `<span class="${s > 0 ? 'good' : s < 0 ? 'bad' : 'sub'}">${esc(t)}</span>`).join('') || '<span class="sub">No change</span>'}</span>`;
const sc = (g, p) => `${g}-${String(p).padStart(2, '0')}`, pc = v => `${Math.round(v * 100)}%`, sg = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 10) / 10)}`;
export function badge(o, sm = '') { const [a, b] = o.col || o.colours, r = hexRgb(a), on = contrast(r, [255, 255, 255]) >= contrast(r, [21, 24, 20]) ? '#fff' : '#151814'; return `<span class="badge ${sm}" style="--c1:${a};--c2:${b};--c3:${on}" aria-hidden="true">${esc(o.short)}</span>`; }
const dates = (w, wk) => (wk < 1 ? 'January' : weekLabel(w, wk));
export const when = w => `${dates(w, w.wk)} ${w.wk < 1 ? w.year : weekDate(w, w.wk).getUTCFullYear()}`;
const cta = (...b) => `<div class="cta">${b.join('')}</div>`;

// ---------- the start ----------
export function start(kept, hall, note, old) {
  return `<section class="hero"><h1>Be a player</h1><p class="meta">One amateur career. Pick your parents, grow up, and see how far your county jersey takes you.</p>${kept ? btn('resume', `Carry on as ${esc(kept)}`) : btn('new', 'Start a career')}</section>
  ${note ? `<section class="card attn"><p class="bad">${esc(note)}</p></section>` : ''}
  ${kept ? `<section class="card"><h2>A new player</h2><p class="sub">This replaces ${esc(kept)}.</p>${btn('new', 'Start again', 'alt')}</section>` : ''}${oldCard(old)}
  ${hall.length ? `<section class="card"><h2>Your retired players</h2><p class="sub">Any of them can turn up as a father next time.</p><ul class="list">${hall.map(h => `<li><span class="grow"><b>${esc(h.name)}</b><br><span class="sub">${esc(h.line)}</span></span></li>`).join('')}</ul></section>` : ''}
  <section class="card"><h2>Rather pick the team?</h2><p class="sub">The manager game has its own save, and nothing here touches it.</p>${btn('manager', 'Go to the manager game', 'alt')}</section>`;
}
const step = (d, t, x) => `<p class="eyebrow">Step ${d.step} of 10</p><h1>${t}</h1>${x ? `<p class="sub">${x}</p>` : ''}`;
const go = (ok, l = 'Next') => cta(btn('back', 'Back', 'alt'), btn('next', l, 'grow', !ok));
export function who(d) {
  return `<section class="card">${step(d, 'Who are you?')}<div class="names"><label>First name<input type="text" id="p-first" value="${esc(d.first)}" autocomplete="off" maxlength="14"></label><label>Surname<input type="text" id="p-last" value="${esc(d.last)}" autocomplete="off" maxlength="16"></label></div>${btn('anyname', 'Any name', 'alt sm')}</section>
  <section class="card"><h2>Where do you play?</h2><div class="opts pair2">${Object.entries(P.LINES).map(([k, l]) => `<button data-p="line:${k}" aria-pressed="${d.line === k}"><b>${l}</b></button>`).join('')}</div></section>${go(d.first.trim() && d.last.trim() && d.line)}`;
}
export function county(d) {
  const L = COUNTIES.filter(c => c.id !== 'NY').sort((a, b) => a.name.localeCompare(b.name)), c = L.find(x => x.id === d.cty), lv = c && P.COUNTY_LEVEL(c.rep);
  return `<section class="card">${step(d, 'Your county')}<p class="${c ? '' : 'sub'}">${c ? `<b>${esc(c.name)}. ${lv[0]}.</b> ${lv[1]}.` : 'A strong county is harder to break into, and goes further.'}</p></section>
  <section class="card"><div class="pickgrid three">${L.map(x => `<button data-p="cty:${x.id}" aria-pressed="${d.cty === x.id}">${badge(x, 'sm')}<span>${esc(x.name)}</span></button>`).join('')}</div></section>${go(!!d.cty)}`;
}
export function club(d) {
  const L = CLUBS[d.cty] || CLUBS.LDN, S = [['A big club', 'Hard to get on the team, and always there in October'], ['A solid club', 'A real chance of a county title, some years'], ['A small club', 'You will start young, and lose more than you win']];
  return `<section class="card">${step(d, 'Your club', 'You are born into it. You will play for it all your life.')}<div class="opts">${d.clubs.map((i, k) => `<button data-p="club:${i}" aria-pressed="${d.club === i}"><b>${esc(L[i])}</b><small>${S[k][0]}. ${S[k][1]}.</small></button>`).join('')}</div><p class="sub">Real clubs. How strong each one is here is a game estimate.</p></section>${go(d.club != null)}`;
}
const upChips = up => chips(Object.entries(up).sort((a, b) => b[1] - a[1]).map(([a, v]) => [`${P.attrName(a)} ${sg(v)}`, v]));
export function archetype(d) {
  return `<section class="card">${step(d, 'What kind of player?', 'This moves how good you can get at each thing, and gives you one ability of your own.')}<div class="opts">${P.archetypes(d.line).map(a => `<button data-p="arch:${a.id}" aria-pressed="${d.arch === a.id}"><b>${esc(a.n)}</b><small>${esc(a.x)}</small>${upChips(a.up)}<small><b>${esc(a.sig.n)}.</b> ${esc(a.sig.x)}</small></button>`).join('')}</div></section>${go(!!d.arch)}`;
}
const fitWord = v => (v >= 2.5 ? ['Made for this position', 1] : v >= 1 ? ['Good for this position', 1] : v >= 0 ? ['A little help here', 0] : ['No help in this position', -1]);
export function parent(d, side) {
  const L = d[side + 's'], other = side === 'mum' ? d.dad : null;
  return `<section class="card">${step(d, side === 'dad' ? 'Your father' : 'Your mother', 'What they are good at raises how good you can get.')}<div class="opts">${L.map((p, i) => { const f = P.parentInfo(p), h = P.homeText(p), v = P.geneFit([p], d.line), w = fitWord(v); return `<button data-p="${side}:${i}" aria-pressed="${d[side] === p}"><b>${esc(p.name)}</b> <span class="sub">${esc(f.job)}</span><small>${esc(f.line)}</small>${chips([...Object.entries(f.up).sort((a, b) => b[1] - a[1]).map(([a, x]) => [`${P.attrName(a)} ${sg(x * P.C.gene)}`, x]), ...(f.body[0] >= 4 ? [['Tall', 0]] : []), ...(f.body[1] >= 5 ? [['Heavy', 0]] : f.body[1] <= -4 ? [['Light', 0]] : [])])}<small><b class="${w[1] > 0 ? 'good' : w[1] < 0 ? 'bad' : ''}">${w[0]}</b> (${sg(v)}). ${esc(h[0])}: ${esc(h[1].toLowerCase())}</small></button>`; }).join('')}</div>${other ? `<p class="sub">Your father gives you ${sg(P.geneFit([other], d.line))} as a ${P.LINE1[d.line]}.</p>` : ''}${btn(`reroll:${side}`, 'Show four others', 'alt sm')}</section>${go(!!d[side])}`;
}
const youthFx = e => [...Object.entries(e.cap || {}).map(([a, v]) => [`${P.attrName(a)} ceiling ${sg(v)}`, v]), ...Object.entries(e.att || {}).map(([a, v]) => [`${P.attrName(a)} now ${sg(v)}`, v]), ...P.chipsOf(e.st || {}), ...(e.body?.[0] ? [[`${sg(e.body[0])} cm`, 0]] : []), ...(e.body?.[1] ? [[`${sg(e.body[1])} kg`, 0]] : [])];
export function youth(d) {
  const i = d.step - 7, y = d.years[i];
  return `<section class="card"><p class="eyebrow">Age ${y[0]}${d.step < 10 ? ` · ${i + 1} of 4` : ''}</p><h1>${esc(y[1])}</h1><p>${esc(y[2])}</p><div class="opts">${y[3].map(([l, e], k) => `<button data-p="youth:${k}" aria-pressed="${d.youth[i] === k}"><b>${esc(l)}</b>${chips(youthFx(e))}</button>`).join('')}</div></section>${i === 3 ? go(d.youth[3] != null, 'Turn sixteen') : cta(btn('back', 'Back', 'alt'))}`;
}
export function ready(w) {
  const X = w.pro, top = Object.entries(X.cap).filter(([a]) => a !== 'keep' || X.line0 === 'GK').sort((a, b) => b[1] - a[1]), pot = Math.round(P.potential(w));
  return `<section class="hero"><p class="eyebrow">January ${w.year}</p><h1>${esc(P.me(w).n)}</h1><p class="meta">Sixteen. ${esc(P.clubName(w))}, ${esc(w.teams[X.cty].name)}.</p><div class="kpis"><div><b>${Math.round(P.rating(w))}</b><span>Rating now</span></div><div><b>${pot}</b><span>How good you could be</span></div><div><b>${Math.round(P.teamLevel(w))}</b><span>County seniors</span></div></div></section>
  <section class="card"><h2>What you were given</h2><p>You could be great at <b>${P.attrName(top[0][0]).toLowerCase()}</b> and <b>${P.attrName(top[1][0]).toLowerCase()}</b>. You will always struggle with <b>${P.attrName(top.at(-1)[0]).toLowerCase()}</b>.</p></section>
  <section class="card"><h2>${esc(X.riv.name)}</h2><p>Same age and same position, from ${esc(w.teams[X.riv.cty].name)}. You will hear that name for the rest of your life.</p></section>
  <section class="card"><h2>How it works</h2><p class="sub">Most weeks are training and one decision. Games stop when the ball comes to you. Nobody is paid: school, work and family pull against football, and you decide which one gives.</p></section>${cta(btn('begin', 'Start the season', 'grow'))}`;
}

// ---------- home ----------
const ROLE = { start: ['You start', 'good'], bench: ['On the bench', 'warn'], out: ['Not playing', 'bad'] };
const stageName = g => (g.f ? (g.f.ko ? STAGE?.[g.f.stage] || g.f.stage : '') : P.STAGES[g.x.st]);
const gameName = (w, g) => (g.f ? `${w.teams[w.pro.cty].name} seniors · ${COMP[g.f.comp]}` : P.compName(w, g.x.c));
const feel = w => `<div class="six">${Object.keys(P.FEEL).map(k => { const v = Math.round(w.pro.st[k]); return `<div><span>${P.feelName(w, k)}</span><b class="${v < 30 && k !== 'name' ? 'bad' : ''}">${v}</b><i class="bar"><i style="width:${v}%${v < 30 && k !== 'name' ? ';background:var(--bad)' : ''}"></i></i></div>`; }).join('')}</div>`;
const spareFx = (w, k) => { const e = P.SPARE[k][1]; return [...P.chipsOf(Object.fromEntries(Object.entries(e).filter(([q]) => q in w.pro.st)), w), ...(e.cond ? [[`Fitness ${sg(e.cond / 2)}%`, e.cond]] : []), ...(e.grow ? [[`Training +${Math.round((e.grow - 1) * 100)}%`, 1]] : [])]; };
export function home(w) {
  const X = w.pro, p = P.me(w), g = P.nextGame(w), sel = g && P.selection(w, g), o = g && P.oppOf(w, g), L = P.lifeOf(w), pt = P.points(w), rv = sel?.rival, S = P.goalNow(w);
  const why = !sel ? '' : sel.role === 'start' ? (rv ? `You are ahead of ${esc(rv.n)} for the jersey.` : 'The jersey is yours.') : sel.role === 'bench' ? `${rv ? `${esc(rv.n)} starts. ` : ''}You will get the last part of the game.` : rv ? `${esc(rv.n)} is ahead of you${sel.gap > -2 ? ', but only just' : ''}.` : esc(sel.why);
  const later = P.ahead(w, 4).filter(a => a.wk > w.wk).slice(0, 3);
  return `<section class="hero slim"><div class="row"><div class="grow"><h1>${esc(p.n)}</h1><p class="meta">${P.LINE1[p.line].replace(/^./, c => c.toUpperCase())}, ${p.age} · ${esc(P.clubName(w))} · ${P.stageOf(w)}${X.f.captain && X.panel ? ' · Captain' : ''}</p></div><div class="big"><b>${Math.round(P.rating(w))}</b><span>rating</span></div></div></section>
  <section class="card next">${g ? `<div class="row">${badge(o)}<span class="grow"><b>${g.f ? (g.f.neutral ? 'v' : g.f.h === X.cty ? 'Home to' : 'Away to') : g.x.neutral ? 'v' : g.x.home ? 'Home to' : 'Away to'} ${esc(o.name)}</b><br><span class="sub">${esc(gameName(w, g))}${stageName(g) ? ` · ${stageName(g)}` : ''}</span></span><b class="${ROLE[sel.role][1]}">${ROLE[sel.role][0]}</b></div><p class="sub">${why}</p>` : `<b>${X.gone ? esc(L.n) : 'No game this week'}</b><p class="sub">${X.gone ? esc(L.x) : p.inj ? `${esc(X.hurt || 'Injury')}. Back in ${p.inj} week${p.inj === 1 ? '' : 's'}.` : 'Training, and whatever else comes up.'}</p>`}${later.length ? `<p class="sub">Then: ${later.map(a => `${esc(P.oppOf(w, a).name)} (${a.f ? 'county' : { club: 'club', clubminor: 'club minor', sig: 'Sigerson', school: 'school', minor: 'minor', aiminor: 'minor', u20: 'under-20', aiu20: 'under-20', pclub: 'club', aiclub: 'club' }[a.x.c]}, ${dates(w, a.wk)})`).join(', ')}</p>` : ''}</section>
  ${placeCard(w)}<section class="card">${feel(w)}<p class="sub">${esc(L.n)}. ${esc(L.x)}</p><p class="sub">Fitness ${Math.round(p.cond)}%. Form ${p.form > 1.5 ? 'good' : p.form < -1.5 ? 'poor' : 'steady'}. County manager: ${esc(X.kn)}.</p></section>
  <section class="card"><h2>Your week</h2><p class="lab">Train</p>${pick('focus', P.focusList(w).map(([k, [l]]) => [k, l]), X.plan.focus, 'Training')}<p class="sub">${P.FOCUS[X.plan.focus][1].map(a => `${P.attrName(a)} ${Math.floor(X.at[a])} of a possible ${Math.floor(X.cap[a])}`).join(', ')}</p><p class="lab">Free evenings</p>${pick('spare', Object.entries(P.SPARE).map(([k, [l]]) => [k, l]), X.plan.spare, 'Free evenings')}${chips([...spareFx(w, X.plan.spare), ['each week', 0]])}
  <div class="row two">${btn('moves', 'Make a move', 'alt')}${btn('abilities', `Abilities${pt > 0 ? ` (${pt} to spend)` : ''}`, pt > 1 ? '' : 'alt')}</div></section>
  ${S ? `<section class="card"><h2>This year's goal</h2><div class="row"><span class="grow">${esc(S.t)}</span><b class="${S.done ? 'good' : ''}">${S.done ? 'Done' : `${S.got} of ${S.n}`}</b></div></section>` : ''}
  ${rivalCard(w)}
  <section class="card"><h2>Lately</h2><ul class="list news">${X.news.slice(0, 7).map(n => `<li><span class="sub when">${dates(w, n.wk)}</span><span class="grow">${esc(n.t)}</span></li>`).join('')}</ul></section>
  ${cta(btn('simmenu', 'Jump ahead', 'alt'), g && sel.role !== 'out' ? btn('play', `Play ${esc(o.name)}`, 'grow') : btn('week', 'Next week', 'grow'))}`;
}
// Where you stand with the county: the same sum the manager uses.
function placeCard(w) {
  const X = w.pro, p = P.me(w), s = P.standing(w), sg = v => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}`; if (p.age < 17 || X.gone || X.away || (X.panel && s.gap > 5)) return '';
  const by = Math.abs(s.gap).toFixed(1), head = X.panel ? (s.gap < 0 ? [`${by} short`, 'bad'] : [`Safe by ${by}`, 'good']) : s.gap >= 0 ? ['Good enough', 'good'] : [`${by} short`, s.gap > -3 ? '' : 'bad'];
  return `<section class="card"><div class="row"><h2 class="grow">${X.panel ? 'Your county place' : 'The county panel'}</h2><b class="${head[1]}">${head[0]}</b></div><div class="bar" style="margin:4px 0 6px"><i style="width:${Math.max(4, Math.min(100, 100 + s.gap * 5)).toFixed(0)}%"></i></div><p class="sub">You count as ${s.score.toFixed(1)}: rating ${s.rating.toFixed(1)}, manager's trust ${sg(s.mgr)}, name ${sg(s.name)}${s.more ? `, other ${sg(s.more)}` : ''}. You need ${s.need.toFixed(1)}${s.old ? '' : ', and to be 18'}. He picks ${X.panel ? 'again in November' : 'in March and November'}.</p></section>`;
}
function rivalCard(w) {
  const c = P.RV.compare(w); if (!c) return ''; const V = c.V;
  return `<section class="card"><h2>You and ${esc(c.name)}</h2>${c.gone ? `<p class="sub">Retired in ${c.gone}.</p>` : `<table class="vs"><thead><tr><th class="l">${w.year}</th><th>You</th><th>${esc(P.surname(c.name))}</th></tr></thead><tbody>${c.rows.map(([l, a, b, , x = +a, y = +b]) => `<tr><td>${l}</td><td class="${x > y ? 'good' : ''}">${a}</td><td class="${y > x ? 'bad' : ''}">${b}</td></tr>`).join('')}</tbody></table>`}<p class="sub">When you meet: ${V.games[0]} won, ${V.games[1]} lost. Better season: you ${V.years[0]}, them ${V.years[1]}.</p></section>`;
}

// ---------- you ----------
export function you(w, span) {
  const X = w.pro, p = P.me(w), G = P.gains(w, span), W0 = WEIGHTS[p.line], A = ATTRS.filter(a => a !== 'keep' || p.line === 'GK').sort((a, b) => (W0[b] || 0) - (W0[a] || 0)), arch = P.archOf(w), info = [['Father', X.dad], ['Mother', X.mum]];
  return `<section class="card"><div class="row"><h2 class="grow">Skills</h2><b class="r">${P.r1(P.rating(w))}</b></div>${seg('span', [['season', 'This season'], ['career', 'Since sixteen']], span, 'Change since')}
  <ul class="skills">${A.map(a => { const v = X.at[a], c = X.cap[a], d = G.d[a]; return `<li><span>${P.attrName(a)}${(W0[a] || 0) >= 0.15 ? ' <i class="tag">key</i>' : ''}</span><i class="bar2"><i class="cap" style="width:${c}%"></i><i style="width:${v}%"></i></i><b>${Math.floor(v)}</b><span class="${d > 0 ? 'good' : d < 0 ? 'bad' : 'sub'}">${d ? sg(d) : '–'}</span></li>`; }).join('')}</ul><p class="sub">The pale bar is as far as each one can go. ${X.lines.length > 1 ? `You can play: ${X.lines.map(l => P.LINES[l].toLowerCase()).join(', ')}.` : ''}${X.learn ? ` Learning ${P.LINES[X.learn.l].toLowerCase()}, ${X.learn.n} weeks to go.` : ''}</p></section>
  <section class="card"><h2>${esc(arch.n)}</h2><p>${esc(arch.x)}</p><p class="sub"><b>${esc(arch.sig.n)}.</b> ${esc(arch.sig.x)}.</p><p class="sub">Working for you: ${X.ab.on.map(i => esc(P.nameOf(i))).join(', ') || 'no abilities yet'}.</p>${btn('abilities', `Abilities${P.points(w) > 0 ? ` (${P.points(w)} to spend)` : ''}`, 'alt')}</section>
  <section class="card"><h2>Home</h2><ul class="list">${info.map(([l, q]) => { const f = P.parentInfo(q), h = P.homeText(q); return `<li><span class="grow"><b>${esc(q.name)}</b> <span class="sub">${l} · ${esc(f.job)}</span><br><span class="sub">${esc(h[0])}. ${esc(h[1])}</span></span></li>`; }).join('')}</ul><p class="sub">You are ${p.h} cm and ${p.kg} kg.</p></section>`;
}

// ---------- career ----------
export function career(w) {
  const X = w.pro, L = P.legacy(w), T = X.tot;
  return `<section class="hero slim"><div class="row"><div class="grow"><p class="eyebrow">Your name will be</p><h1>${esc(L.tier)}</h1></div><div class="big"><b>${L.v}</b><span>legacy</span></div></div>${L.next ? `<p class="meta">${L.next[0] - L.v} more for ${esc(L.next[1].toLowerCase())}.</p>` : ''}</section>
  <section class="card"><div class="kp4"><div><b>${T.g}</b><span>County games</span></div><div><b>${T.cg}</b><span>Club games</span></div><div><b>${sc(T.gl, T.pt)}</b><span>Scored</span></div><div><b>${X.stars}</b><span>All-Stars</span></div></div>${L.parts.length ? `<table class="vs"><tbody>${L.parts.map(([a, v]) => `<tr><td>${a}</td><td>${v}</td></tr>`).join('')}</tbody></table>` : ''}</section>
  ${X.aw.length ? `<section class="card"><h2>Honours</h2><ul class="list">${X.aw.slice().reverse().map(a => `<li><span class="sub when">${a.y}</span><b class="grow">${esc(a.t)}</b></li>`).join('')}</ul></section>` : ''}
  ${X.rows.length ? `<section class="card"><h2>Season by season</h2><table><thead><tr><th>Year</th><th>Age</th><th>County</th><th>Club</th><th>Other</th><th>Scored</th><th>Mark</th><th>Rat.</th></tr></thead><tbody>${X.rows.map(r => `<tr><td>${r.y}</td><td>${r.a}</td><td>${r.g}</td><td>${r.cg}</td><td>${r.ug}</td><td>${sc(r.gl, r.pt)}</td><td>${r.avg ?? '–'}</td><td>${r.rt}</td></tr>`).join('')}</tbody></table></section>` : ''}
  ${rivalCard(w)}<section class="card"><h2>Your story</h2><ul class="list news">${X.log.map(l => `<li><span class="sub when">${l.y}, ${l.a}</span><span class="grow">${esc(l.t)}</span></li>`).join('') || '<li class="sub">It starts now.</li>'}</ul></section>`;
}

// ---------- the season around you ----------
export function season(w) {
  const X = w.pro, d = w.comps.NFL.divs.findIndex(L => L.includes(X.cty)), t = d >= 0 ? table(w, `D${d + 1}`) : [], cups = {}; for (const x of X.cal) (cups[x.c] ||= []).push(x);
  const line = x => { const r = x.res, res = !r ? dates(w, x.wk) : `<b class="${r.win === 'me' ? 'good' : r.win ? 'bad' : 'warn'}">${r.win === 'me' ? 'W' : r.win ? 'L' : 'D'}</b> ${sc(...r.us)} to ${sc(...r.them)}${r.pens ? ' pens' : ''}`; return `<li>${badge(x.opp, 'sm')}<span class="grow">${esc(x.opp.name)}<br><span class="sub">${P.STAGES[x.st]}${r?.off ? ' · you did not play' : ''}</span></span><span>${res}</span></li>`; };
  const mine = w.fx.filter(f => (f.h === X.cty || f.a === X.cty) && (f.res || X.panel)).sort((a, b) => b.wk - a.wk).slice(0, 8);
  return `${Object.entries(cups).reverse().map(([c, L]) => `<section class="card"><h2>${esc(P.compName(w, c))}</h2><ul class="list">${L.map(line).join('')}</ul></section>`).join('')}
  <section class="card"><h2>${esc(w.teams[X.cty].name)} seniors</h2><p class="sub">${esc((status(w, X.cty) || []).map(q => q.text).join('. '))}</p><ul class="list">${mine.map(f => { const h = f.h === X.cty, o = w.teams[h ? f.a : f.h]; if (!f.res) return `<li>${badge(o, 'sm')}<span class="grow">${esc(o.name)}<br><span class="sub">${COMP[f.comp]}</span></span><span>${dates(w, f.wk)}</span></li>`; const r = f.res; return `<li>${badge(o, 'sm')}<span class="grow">${esc(o.name)}<br><span class="sub">${COMP[f.comp]}</span></span><b class="${r.win === X.cty ? 'good' : r.win ? 'bad' : 'warn'}">${r.win === X.cty ? 'W' : r.win ? 'L' : 'D'}</b> <span>${h ? `${sc(r.h.g, r.h.p)} to ${sc(r.a.g, r.a.p)}` : `${sc(r.a.g, r.a.p)} to ${sc(r.h.g, r.h.p)}`}</span></li>`; }).join('') || '<li class="sub">No games yet.</li>'}</ul></section>
  ${t.length ? `<section class="card"><h2>Division ${d + 1}</h2><table><thead><tr><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>Diff</th><th>Pts</th></tr></thead><tbody>${t.map((r, i) => `<tr class="${r.id === X.cty ? 'me' : ''}"><td>${i + 1}. ${esc(w.teams[r.id].name)}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td>${r.f - r.a > 0 ? '+' : ''}${r.f - r.a}</td><td><b>${r.pts}</b></td></tr>`).join('')}</tbody></table></section>` : ''}
  ${X.night ? `<section class="card"><h2>All-Stars ${X.night.y}</h2>${xv(w)}</section>` : ''}`;
}
const xv = w => { const N = w.pro.night, by = {}; for (const [id, n, c, l] of N.xv) (by[l] ||= []).push(`<span class="${id === P.ME ? 'mine' : ''}">${esc(n)} <small>${esc(w.teams[c].short)}</small></span>`); return `<div class="xv">${['GK', 'FB', 'HB', 'MF', 'HF', 'FF'].map(l => `<p>${(by[l] || []).join('')}</p>`).join('')}</div><p><b>Footballer of the Year:</b> ${esc(N.foty[1])}, ${esc(w.teams[N.foty[2]].name)}</p>`; };

export const oldCard = p => (p?.name ? `<section class="card"><div class="row"><span class="grow"><b>Your last career</b><br><span class="sub">${esc(p.name)}, ${p.year}. Kept until you replace the next one.</span></span>${btn('bringback', 'Bring back', 'alt')}</div></section>` : '');
export function more(theme, saved, bad, { snd, old, home } = {}) {
  return `<section class="card ${bad ? 'attn' : ''}"><h2>Save</h2><p class="${bad ? 'bad' : 'sub'}">${esc(saved)} A backup file keeps your career if this browser is ever cleared.</p><div class="row wrap">${btn('export', 'Save a backup file')}<label class="btn alt">Open a backup<input type="file" id="p-file" class="sr" accept=".txt,text/plain"></label></div>${home ? '<p class="sub" style="margin:8px 0 0">Phone browsers can clear a game you have not opened for a week or so. Adding it to your Home Screen makes that less likely. The Home Screen version starts empty, so save a backup here first, then open it there.</p>' : ''}</section>${oldCard(old)}
  <section class="card"><h2>Crowd sound</h2>${seg('snd', [['on', 'On'], ['off', 'Off']], snd ? 'on' : 'off', 'Crowd sound')}<p class="sub" style="margin:6px 0 0">Plays during matches, along with your own music. A phone on silent stays silent.</p></section>
  <section class="card"><h2>Display</h2>${seg('theme', [['', 'Auto'], ['light', 'Light'], ['dark', 'Dark']], theme, 'Theme')}</section>
  <section class="card"><h2>What is real here</h2><p class="sub">Counties, clubs, colleges and county players are real, and their ratings are game estimates. Your rival, managers, club and under-age teammates are invented. Age grades and dates follow the GAA's 2027 fixtures plan: minor is under 17, you must turn 18 before the year starts to play for the county seniors, and under-20 is for 17 to 19 year olds here.</p></section>
  <section class="card"><h2>The manager game</h2><p class="sub">It has its own save.</p>${btn('manager', 'Go to the manager game', 'alt')}</section>
  <section class="card"><h2>Finish up</h2><div class="row two">${btn('askretire', 'Retire', 'alt')}${btn('asknew', 'New career', 'alt')}</div></section>`;
}

// ---------- choices ----------
function effects(w, e) {
  const v = P.preview(w, e); if (v.none) return ''; const n = v.note ? `<small>${esc(v.note)}</small>` : '', real = v.ok.length || !v.note;
  return v.pct == null ? `${real ? chips(v.ok) : ''}${n}` : `${n}<span class="gam"><b class="pct">${v.pct}%</b>${v.skill ? `<span class="sub">${v.skill}</span>` : ''}${chips(v.ok)}</span><span class="gam"><b class="pct">${100 - v.pct}%</b><span class="sub">If not</span>${chips(v.no)}</span>`;
}
export function event(w, x) {
  const e = P.eventOf(x.id, w);
  return `<section class="card"><p class="eyebrow">${when(w)}</p><h1>${esc(P.fill(w, e.t, x.v))}</h1><p class="lead">${esc(P.fill(w, e.x, x.v))}</p><div class="opts">${e.ch.map(([t, f], i) => `<button data-p="choose:${i}"><b>${esc(P.fill(w, t, x.v))}</b>${effects(w, f)}</button>`).join('')}</div></section><section class="card">${feel(w)}</section>`;
}
const deltas = L => `<span class="fxs">${L.map(([k, v, s]) => `<span class="${s === 'n' || v < 0 ? 'bad' : 'good'}">${esc(k)} ${s === 'n' ? v : sg(v)}${s === '%' ? '%' : ''}</span>`).join('') || '<span class="sub">Nothing else changes</span>'}</span>`;
export const outcome = (w, o) => `<section class="card"><p class="eyebrow">${esc(o.pick)}</p><h1>${esc(o.t)}</h1><p class="lead">${esc(o.txt || '')}</p>${deltas(o.ch)}</section>${cta(btn('nextup', 'Carry on', 'grow'))}`;
export function after(w, x) { const [q, L] = P.AFTER[x.id]; return `<section class="card"><p class="eyebrow">After the game</p><h1>${esc(P.fill(w, q))}</h1><div class="opts">${L.map(([t, e], i) => `<button data-p="after:${i}"><b>${esc(P.fill(w, t))}</b>${chips(P.chipsOf(e, w))}</button>`).join('')}</div></section>`; }

// ---------- a match ----------
const MODS = { a: 'With the ball', d: 'Defending', k: 'Kick-outs', x: 'Off the ball', late: 'Late in the game' };
const planFx = (w, e) => [...Object.entries(MODS).filter(([k]) => e[k]).map(([k, l]) => [`${l} ${sg(e[k] * 100)}%`, e[k]]), ...(e.legs ? [[e.legs > 0 ? 'Fresher legs' : 'Tired legs', e.legs]] : []), ...(e.more ? [['One more chance on the ball', 1]] : []), ...P.chipsOf(Object.fromEntries(Object.entries(e).filter(([k]) => k in w.pro.st)), w)];
const EYE = { a: 'We have the ball', d: 'They have the ball', k: 'Kick-out', x: 'Off the ball' };
// Where you are: their goal is at the top of the picture when you attack, yours at the bottom when you defend.
function spot(M, mo) {
  if (!M.pos) return ''; const [d, s] = M.pos, up = mo.on === 'a', q = ground(M.pos, up ? 1 : 0), y = up ? 4 + (140 - q.x) * 1.3 : 96 - q.x * 1.3, x = 80 + (q.y - 43) * 1.53, gl = up ? 4 : 96, arc = up ? 'M 27 4 A 53 53 0 0 0 133 4' : 'M 27 96 A 53 53 0 0 1 133 96';
  return `<svg class="spot" viewBox="0 0 160 100" role="img" aria-label="You are ${d} metres from ${up ? 'their' : 'your own'} goal${Math.abs(s) > 0.5 ? ', out near the sideline' : ', in front of the posts'}"><rect width="160" height="100" class="g"/><path d="M14 4H146V96H14Z M14 ${up ? 30 : 70}H146 M14 ${up ? 62 : 38}H146 M67 ${gl}V${up ? 10 : 90}H93V${gl} ${arc}" class="l"/><path d="M76 ${gl}h8" class="p"/><circle cx="${x}" cy="${Math.max(6, Math.min(94, y))}" r="4.5" class="me"/><text x="${x}" y="${Math.max(18, Math.min(y > 80 ? 84 : 96, y + (y > 80 ? -8 : 13)))}" text-anchor="middle">${d} m</text></svg>`;
}
const res = k => P.RESULT[k] || ['', 0];
function option(w, M, mo, ch, i) {
  if (mo.plan) return `<button data-p="moment:${i}"><b>${esc(ch[0])}</b>${chips(planFx(w, ch[1]))}</button>`;
  const c = P.chance(w, M, mo, ch), up = P.boosts(w, M, mo, ch), x = ch[7] || {}, follow = x.ok || x.okx || x.okL, good = res(ch[3]), bad = res(ch[4]), f = [x.f?.[0], x.f?.[1]].map(q => (q ? P.chipsOf(q, w) : []));
  return `<button data-p="moment:${i}"><span class="row"><b class="grow">${esc(ch[0])}</b><b class="pct ${c >= 0.65 ? 'good' : c < 0.42 ? 'bad' : 'warn'}">${pc(c)}</b></span><span class="fxs"><span class="good">${good[0]}${follow ? ', and another choice' : ''}</span><span class="${bad[1] < 0 ? 'bad' : 'sub'}">If not: ${bad[0].toLowerCase()}</span>${f[0].length || f[1].length ? f[0].map(([t]) => `<span class="good">${t}</span>`).join('') + f[1].map(([t]) => `<span class="bad">${t} if not</span>`).join('') : ''}</span><small>${ch[1].map(a => `${P.attrName(a)} ${Math.floor(w.pro.at[a])}`).join(', ')}${up.length ? ` · ${up.map(([n, v]) => `${esc(n)} ${sg(v * 100)}`).join(', ')}` : ''}</small></button>`;
}
export function board(M) {
  const m = M.m, [H, A] = m.s, col = t => t.col || t.colours; const t = (s, o) => badge({ col: col(o), short: s.short }, 'sm'), us = M.badges;
  return `<div class="pscore"><p>${esc(H.name)} v ${esc(A.name)}</p>${t(H, us[0])}<b>${sc(H.sc.g, H.sc.p)}<small>${total(H.sc)}</small></b><i>${m.done ? 'FT' : m.t < 1 ? 'Throw-in' : m.period === 2 && M.now?.plan ? 'HT' : `${minute(m)}'`}</i><b>${sc(A.sc.g, A.sc.p)}<small>${total(A.sc)}</small></b>${t(A, us[1])}</div>`;
}
const said = (M, e) => {
  const mine = e.pid === P.ME, n = mine ? 'You' : e.name || M.m.s[e.side]?.short || '', v = (a, b) => (mine ? a : b);
  return { goal: `Goal. ${n} ${v('put', 'puts')} it in the net.`, point: `${n} ${v('kick', 'kicks')} a point.`, two: `${n} ${v('kick', 'kicks')} a two-pointer.`, free: `${n} ${v('point', 'points')} the free.`, free2: `${n} ${v('land', 'lands')} a two-point free.`, freewide: `${n} ${v('miss', 'misses')} a free.`, wide: `${n} ${v('kick', 'kicks')} it wide.`, wide2: `${n} ${v('miss', 'misses')} from outside the arc.`, save: `${n} ${v('are', 'is')} denied by the goalkeeper.`, black: `Black card for ${v('you', n)}.`, yellow: `Yellow card for ${v('you', n)}.`, red: `Red card for ${v('you', n)}.`, sub: `${e.in === P.ME ? 'You come' : `${e.name} comes`} on${e.outName ? ` for ${e.out === P.ME ? 'you' : e.outName}` : ''}.`, ht: 'Half-time.', ft: 'Full-time.', et: 'Extra time.', pens: `Penalties: ${e.pens?.join('-')}.`, penalty: 'Penalty.' }[e.type] || '';
};
const feed = (M, n) => `<ul class="feed">${M.m.ev.filter(e => said(M, e)).slice(-n).reverse().map(e => `<li class="${e.type === 'goal' ? 'goal' : ''} ${e.pid === P.ME ? 'big' : ''}"><b class="m">${e.min}'</b><span>${e.side >= 0 && e.type !== 'pens' ? `<b>${esc(M.m.s[e.side].short)}</b> ` : ''}${esc(said(M, e))}</span></li>`).join('')}</ul>`;
const done = (o, small) => `<section class="card res ${o.plan ? '' : o.ok ? 'ok' : 'no'}${small ? ' small' : ''}">${o.plan ? '' : `<p class="eyebrow">${esc(o.pick)}</p>`}<p class="lead">${esc(o.txt)}</p>${o.plan ? '' : `<p class="fxs"><b class="${res(o.kind)[1] > 0 ? 'good' : res(o.kind)[1] < 0 ? 'bad' : ''}">${res(o.kind)[0]}</b>${o.hot >= 2 ? `<span class="good">${o.hot} in a row</span>` : ''}${chips(P.chipsOf(Object.fromEntries(Object.entries(o.feel)), null)).replace('<span class="sub">No change</span>', '')}</p>`}</section>`;
// The same facts, laid out for the view from the pitch (povui.js).
export const povHead = M => { const m = M.m, t = i => badge({ col: M.badges[i].col || M.badges[i].colours, short: m.s[i].short }, 'sm'); return `${t(0)}<b>${sc(m.s[0].sc.g, m.s[0].sc.p)}</b><span>${minute(m)}'</span><b>${sc(m.s[1].sc.g, m.s[1].sc.p)}</b>${t(1)}`; };
export const povPct = (w, M, mo, ch) => Math.round(P.chance(w, M, mo, ch) * 100);
export const povSee = (mo, i) => (mo.see?.[i] ? { t: mo.see[i][0], up: mo.see[i][1] > 0 } : null);
export function povPick(w, M, mo, ch) {
  const up = P.boosts(w, M, mo, ch), x = ch[7] || {}, good = res(ch[3]), bad = res(ch[4]), f = [0, 1].map(j => (x.f?.[j] ? P.chipsOf(x.f[j], w) : [])), tag = (t, k) => `<span class="ptg ${k > 0 ? 'up' : k < 0 ? 'dn' : ''}">${esc(t)}</span>`, on = q => (q ? tag('Then you choose again', 0) : '');
  return `<p class="fxs"><em>Works</em>${tag(...good)}${f[0].map(q => tag(...q)).join('')}${on(x.ok || x.okx)}</p><p class="fxs"><em>Fails</em>${tag(...bad)}${f[1].map(q => tag(...q)).join('')}${on(x.no)}</p>
  <p class="pv-why">Uses ${esc(ch[1].map(a => `${P.attrName(a).toLowerCase()} ${Math.floor(w.pro.at[a])}`).join(', '))}${up.map(([n, v]) => ` <span class="${v > 0 ? 'up' : 'dn'}">${esc(n)} ${v > 0 ? '+' : '−'}${Math.max(1, Math.round(Math.abs(v) * 100))}%</span>`).join('')}</p>`;
}
export const povSig = M => (M.sig > 0 ? `<button class="pv-sig" data-p="sig" aria-pressed="${!!M.armed}">${M.armed ? 'Signature play is on' : `Signature play: +${Math.round(P.C.sig.add * 100)}%`} <span>${M.sig} left</span></button>` : '');
export const povSkip = m => `<div class="pv-skip"><p>Skip ahead, with sensible choices made for you</p><div><button data-p="msim:skip">This one</button>${m.t < m.half * 60 ? '<button data-p="msim:half">2nd half</button>' : ''}${m.t < m.half * 120 - 600 ? '<button data-p="msim:late">Last ten</button>' : ''}<button data-p="simrest">Full-time</button></div></div>`;
export const povDone = o => `<p class="pv-how ${o.ok ? 'ok' : 'miss'}">${o.ok ? 'It comes off' : 'It does not come off'}: ${res(o.kind)[0].toLowerCase()}${o.hot >= 2 ? ` · ${o.hot} in a row` : ''}</p><p class="pv-txt">${esc(o.txt)}</p>`;
export function match(w, O, eyes) {
  const M = O.M, m = M.m, mo = M.now, last = O.last, s = m.ps[P.ME];
  return `${board(M)}<div class="mcol">${last ? done(last) : `${O.prev ? done(O.prev, 1) : ''}${mo ? `<section class="card moment"><p class="eyebrow">${mo.plan ? (mo.plan === 1 ? 'Before the throw-in' : 'Half-time') : M.run ? 'It is still on' : `${mo.late ? 'The game is in the balance' : EYE[mo.on]}`}</p><p class="lead">${esc(mo.t)}</p>${mo.plan ? '' : spot(M, mo)}${!mo.plan && eyes ? '<button class="link pv-open" data-p="pov:on">See it through your eyes</button>' : ''}${!mo.plan && M.sig > 0 ? `<button class="sig" data-p="sig" aria-pressed="${!!M.armed}">${M.armed ? 'Signature play is on. Pick your choice.' : `Signature play: +${Math.round(P.C.sig.add * 100)}% on one choice (${M.sig} left)`}</button>` : ''}<div class="opts">${mo.ch.map((ch, i) => option(w, M, mo, ch, i)).join('')}</div></section>` : ''}`}</div>
  ${mo?.plan === 1 ? '' : `<section class="card"><div class="row"><h3 class="grow">So far</h3><span class="sub">You: ${s ? sc(s.g, s.p) : 'not on yet'}</span></div>${feed(M, 7)}</section>`}
  ${last ? cta(btn('playon', 'Play on', 'grow')) : mo ? `<div class="skip"><span class="sub">Skip, with sensible choices made for you</span><div class="row wrap">${btn('msim:skip', 'This one', 'alt sm')}${m.t < m.half * 60 ? btn('msim:half', '2nd half', 'alt sm') : ''}${m.t < m.half * 120 - 600 ? btn('msim:late', 'Last ten', 'alt sm') : ''}${btn('simrest', 'Full-time', 'alt sm')}</div></div>` : ''}`;
}
export function result(w, s, M) {
  const r = s.s, big = s.win ? 'You win' : s.draw ? 'A draw' : 'You lose', cup = s.moved?.won;
  return `${board(M)}<section class="card center"><p class="eyebrow">${esc(s.team === 'senior' ? COMP[s.comp] : P.compName(w, s.comp))}${s.stage && P.STAGES[s.stage] ? ` · ${P.STAGES[s.stage]}` : ''}</p><h1>${cup ? 'Champions' : big}${s.pens ? ' on penalties' : s.et ? ' after extra time' : ''}</h1>${s.played ? `<p class="mark ${s.mark >= 7 ? 'good' : s.mark < 5.5 ? 'bad' : ''}">${s.mark ?? '–'}</p><p class="sub">Your mark out of ten${s.best ? '. Best on the field' : ''}</p>` : '<p>You did not get on.</p>'}</section>
  ${s.played ? `<section class="card"><div class="kp4"><div><b>${sc(r.g, r.p)}</b><span>Scored</span></div><div><b>${r.two}</b><span>Two-pointers</span></div><div><b>${s.calls.filter(c => c.ok).length}/${s.calls.length}</b><span>Decisions came off</span></div><div><b>+${s.xp}</b><span>Experience</span></div></div>${chips(P.chipsOf(s.st, w))}</section>` : ''}
  ${s.duel ? `<section class="card"><b class="${s.duel.ok ? 'good' : s.duel.ok === 0 ? 'bad' : ''}">${esc(s.duel.name)} got ${s.duel.them}. You got ${s.duel.me}.</b></section>` : ''}${s.inj ? `<section class="card attn"><b class="bad">${esc(s.inj[0])}.</b> Out for ${s.inj[1]} week${s.inj[1] === 1 ? '' : 's'}.</section>` : ''}${s.ban ? `<section class="card attn"><b class="bad">Sent off.</b> ${s.ban === 'straight' ? 'You miss the next game.' : ''}</section>` : ''}
  ${!s.moved ? '' : s.moved.out && !s.moved.still ? `<section class="card">That is the end of it for this year.</section>` : s.moved.through ? '<section class="card">Through to the knockout stages.</section>' : ''}
  ${s.calls.length ? `<section class="card"><h3>Your decisions</h3><ul class="feed">${s.calls.map(c => `<li><b class="m">${c.min}'</b><span>${esc(c.pick)}</span><b class="${res(c.kind)[1] > 0 ? 'good' : res(c.kind)[1] < 0 ? 'bad' : ''}">${res(c.kind)[0]}</b></li>`).join('')}</ul></section>` : ''}<section class="card"><h3>How it went</h3>${feed(M, 60)}</section>${cta(btn('nextup', 'Carry on', 'grow'))}`;
}

// ---------- lists ----------
export function abilityList(w, view) {
  const A = w.pro.ab, cap = P.slots(w), pt = P.points(w), nx = P.nextSlot(w), all = P.abilities(w), mine = view === 'mine', on = id => A.on.includes(id);
  const card = a => { const got = A.own.includes(a.id), why = got ? '' : P.buyBlock(w, a.id), inMix = P.comboWith(w, a.id); return `<li><span class="grow"><b>${esc(a.n)}</b><br><span class="sub">${esc(a.x)}</span>${got && inMix ? `<br><span class="sub">Part of ${esc(inMix.n)}</span>` : why ? `<br><span class="warn sub">${esc(why)}</span>` : ''}</span>${got ? (inMix ? '' : btn(`equip:${a.id}`, on(a.id) ? 'On' : 'Off', on(a.id) ? 'sm' : 'alt sm', !on(a.id) && A.on.length >= cap)) : btn(`buy:${a.id}`, `${a.cost} pt${a.cost > 1 ? 's' : ''}`, 'sm', !!why)}</li>`; };
  const mixes = P.combos(w).map(c => { const got = A.mix.includes(c.id), why = got ? '' : P.mixBlock(w, c.id); return `<li><span class="grow"><b>${esc(c.n)}</b> <span class="sub">${esc(c.a.n)} + ${esc(c.b.n)}</span><br><span class="sub">Both in one slot. ${esc(c.x)}</span>${why ? `<br><span class="sub warn">${esc(why)}</span>` : ''}</span>${got ? btn(`equip:${c.id}`, on(c.id) ? 'On' : 'Off', on(c.id) ? 'sm' : 'alt sm', !on(c.id) && A.on.length >= cap) + btn(`unmix:${c.id}`, 'Split', 'alt sm') : btn(`mix:${c.id}`, `${P.C.combo} pts`, 'sm', !!why)}</li>`; });
  return `<section class="card"><div class="row"><h1 class="grow">Abilities</h1><b>${pt} point${pt === 1 ? '' : 's'}</b></div><p class="sub">${A.on.length} of ${cap} slots in use.${nx ? ` Another opens at ${nx} games (you have ${P.careerGames(w)}).` : ''} Next point: ${100 - Math.floor(w.pro.xp % 100)} experience, from games, titles and goals.</p>${seg('abview', [['mine', 'Yours'], ['learn', 'Learn'], ['mix', 'Combine']], view, 'Abilities')}</section>
  ${mine ? `<section class="card"><ul class="list">${all.filter(a => A.own.includes(a.id)).map(card).join('')}${P.combos(w).filter(c => A.mix.includes(c.id)).map(c => mixes[P.combos(w).indexOf(c)]).join('') || ''}</ul>${A.own.length ? '' : '<p class="sub">None yet. Your first point is waiting to be spent.</p>'}</section>` : view === 'mix' ? `<section class="card"><p class="sub">Two abilities you own become one, and it frees a slot.</p><ul class="list">${mixes.join('')}</ul></section>` : [...new Set(all.map(a => a.g))].map(g => { const L = all.filter(a => a.g === g && !A.own.includes(a.id)); return L.length ? `<section class="card"><h2>${g}</h2><ul class="list">${L.map(card).join('')}</ul></section>` : ''; }).join('')}`;
}
export function moveList(w) { const L = P.moves(w); return `<section class="card"><h1>Make a move</h1><p class="sub">Something you decide to do yourself. One a week.</p></section>${[...new Set(L.map(m => m.g))].map(g => `<section class="card"><h2>${g}</h2><div class="opts">${L.filter(m => m.g === g).map(m => `<button data-p="move:${m.id}"${m.why ? ' disabled' : ''}><b>${esc(P.fill(w, m.n))}</b><small>${esc(P.fill(w, m.d))}</small>${m.why ? `<small class="warn">${esc(m.why)}</small>` : ''}</button>`).join('')}</div></section>`).join('')}`; }
export const simMenu = w => `<section class="card"><h1>Jump ahead</h1><p class="sub">Your games are played for you with sensible choices, and your training carries on as it is set. Ordinary choices are skipped only when you jump further than the next one.</p><div class="opts">${P.simPoints(w).map(([k, n, x]) => `<button data-p="sim:${k}"><b>${n}</b><small>${x}</small></button>`).join('')}</div></section>`;
export const simming = (w, n) => `<section class="card center"><h1 role="status">${when(w)}</h1><p class="sub">${esc(w.pro.news[0]?.t || '')}</p>${btn('simstop', 'Stop here', 'alt')}</section>`;
export const confirm = O => `<section class="card"><h1>${esc(O.t)}</h1><p>${esc(O.x)}</p><div class="row two">${btn('close', 'Go back', 'alt')}${btn(O.yes, O.label)}</div></section>`;

// ---------- ends ----------
export function night(w) {
  const N = w.pro.night, S = N.xv.some(x => x[0] === P.ME), F = N.foty[0] === P.ME;
  return `<section class="hero"><p class="eyebrow">All-Stars night ${N.y}</p><h1>${F ? 'Footballer of the Year' : S ? 'You are an All-Star' : 'Not this year'}</h1><p class="meta">${F ? 'They read out your name last. The whole table stands up.' : S ? 'Your name is on the screen, and your mother is already crying.' : 'You clap in the right places. The dinner is lovely.'}</p></section><section class="card">${xv(w)}</section>${cta(btn('nextq', 'Carry on', 'grow'))}`;
}
export function review(w) {
  const R = w.pro.review, L = R.legacy, a = R.a;
  return `<section class="hero"><p class="eyebrow">${R.y}, aged ${a}</p><h1>${R.hon.length ? esc(R.hon[0]) : R.avg >= 7.2 ? 'Your best form yet' : R.up >= 2 ? 'A year of growing' : R.n ? 'Another year done' : 'A year without football'}</h1><div class="kpis"><div><b>${R.n}</b><span>Games</span></div><div><b>${sc(R.gl, R.pt)}</b><span>Scored</span></div><div><b>${R.avg ?? '–'}</b><span>Average mark</span></div><div><b>${R.rt}</b><span>Rating (${sg(R.up)})</span></div></div></section>
  ${R.hon.length > 1 ? `<section class="card"><h2>Honours</h2><ul class="list">${R.hon.map(t => `<li><b>${esc(t)}</b></li>`).join('')}</ul></section>` : ''}
  <section class="card"><ul class="list">${R.goal ? `<li><span class="grow">Goal: ${esc(R.goal.t.toLowerCase())}<br><span class="sub">${R.goal.done ? `+${R.goal.xp} experience` : `You got to ${R.goal.got}`}</span></span><b class="${R.goal.done ? 'good' : 'bad'}">${R.goal.done ? 'Done' : 'Missed'}</b></li>` : ''}${R.duel ? `<li><span class="grow">Against ${esc(R.duel.name)}<br><span class="sub">You ${R.duel.me ?? '–'}, them ${R.duel.them}${R.duel.ok == null ? '. Too few games to say' : ''}</span></span><b class="${R.duel.ok ? 'good' : R.duel.ok === false ? 'bad' : ''}">${R.duel.ok ? 'Yours' : R.duel.ok === false ? 'Theirs' : '–'}</b></li>` : ''}<li><span class="grow">Decisions that came off</span><b>${R.calls[1]} of ${R.calls[0]}</b></li><li><span class="grow">All-Ireland champions</span><b>${esc(w.teams[R.sfc]?.name || '–')}</b></li></ul></section>
  ${R.top.length ? `<section class="card"><h2>Where you improved</h2>${chips(R.top.map(([k, v]) => [`${P.attrName(k)} ${sg(v)}`, v]))}</section>` : ''}
  <section class="card"><h2>Your name so far</h2><p><b>${esc(L.tier)}</b>, ${L.v} legacy points.${L.next ? ` ${L.next[0] - L.v} more for ${esc(L.next[1].toLowerCase())}.` : ''}</p>${a <= 17 ? `<p class="sub">${a === 16 ? 'Next year you are under-20, and old enough for the club seniors. The Leaving Cert is in June.' : 'Next year you are eighteen, and the county seniors can call.'}</p>` : ''}</section>${cta(a >= 30 ? btn('askretire', 'Retire', 'alt') : '', btn('nextseason', `On to ${w.year + 1}`, 'grow'))}`;
}
export function ending(w) {
  const X = w.pro, E = X.end, T = X.tot;
  return `<section class="hero"><p class="eyebrow">${X.first} ${X.last}, retired at ${E.a}</p><h1>${esc(E.tier)}</h1><p class="meta">${esc(E.why)}</p><div class="kpis"><div><b>${T.g}</b><span>County games</span></div><div><b>${T.cg}</b><span>Club games</span></div><div><b>${sc(T.gl, T.pt)}</b><span>Scored</span></div><div><b>${E.v}</b><span>Legacy</span></div></div></section>
  <section class="card"><h2>What it was made of</h2><table class="vs"><tbody>${E.parts.map(([a, v]) => `<tr><td>${a}</td><td>${v}</td></tr>`).join('')}<tr><td>Best rating</td><td>${E.peak}</td></tr></tbody></table>${E.next ? `<p class="sub">${E.next[0] - E.v} short of ${esc(E.next[1].toLowerCase())}.</p>` : ''}</section>
  ${career(w).replace(/<section class="hero slim">[\s\S]*?<\/section>\s*<section class="card">[\s\S]*?<\/section>/, '')}${cta(btn('new', 'Start another player', 'grow'))}`;
}
