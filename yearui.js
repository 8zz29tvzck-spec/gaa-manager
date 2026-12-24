// Screens for targets, your growth as a manager, the All-Stars, the season in review and the record book. Markup only; app.js owns the taps.
import * as TG from './targets.js?v=20261224173726';
import * as CO from './coach.js?v=20261224173726';
import * as YB from './yearbook.js?v=20261224173726';
import * as AW from './awards.js?v=20261224173726';
import * as BK from './records.js?v=20261224173726';
import { ord } from './season.js?v=20261224173726';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bar = (v, l) => `<span class="bar" role="img" aria-label="${esc(l)}"><i style="width:${Math.round(v * 100)}%"></i></span>`;

// ---------- targets ----------
const run = (W, o, big) => `<li><span class="grow"><b>${esc(o.text)}</b><small>${esc(TG.progress(W, o))}. ${esc(TG.stake(o, big))}</small>${['few', 'pos'].includes(o.k) ? '' : bar(TG.bar(W, o), 'Progress')}</span></li>`;
const choose = (L, attr, big) => `<div class="tgts">${L.map((x, i) => `<button data-${attr}="${i}"><span class="tier t${x.t}">${TG.TIERS[x.t]}<i>${TG.odds(x)}</i></span><b>${esc(x.text)}</b><small>${esc(TG.stake(x, big))}</small></button>`).join('')}</div>`;
export function targetCard(W, over) {
  const D = TG.done(W), o = TG.running(W), L = TG.choices(W), b = TG.bigRunning(W), BL = TG.bigChoices(W), T = TG.tally(W); if (!D.length && (over || !(o || L || b || BL))) return '';
  return `<section class="card aim"><div class="row"><h2 class="grow" style="margin:0">Targets</h2>${T[1] ? `<span class="sub">${T[0]} of ${T[1]} met this year</span>` : ''}</div>
    ${D.map(d => `<p class="tdone ${d.ok ? 'good' : 'bad'}"><b>${d.ok ? 'Met' : 'Missed'}: ${esc(d.text)}.</b> Board ${d.d > 0 ? '+' : '−'}${Math.abs(d.d)}${d.xp ? `, ${d.xp} experience` : ''}.</p>`).join('')}
    ${over ? '' : `${b || o ? `<ul class="list">${b ? run(W, b, 1) : ''}${o ? run(W, o) : ''}</ul>` : ''}${BL ? `<h3>${BL[0].k === 'cw' ? 'For the championship' : 'For the league'}</h3>${choose(BL, 'aimbig', 1)}` : ''}${L ? `<h3>For the next few games</h3>${choose(L, 'aim')}` : ''}${L || BL ? '<p class="sub" style="margin:6px 0 0">Leave it and the first one runs.</p>' : ''}`}</section>`;
}
export const ahead = W => { const L = YB.comingUp(W); return L.length ? `<section class="card"><h2>Coming up</h2><ul class="list news">${L.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''; };
export const tag = (W, f) => { const t = YB.tag(W, f); return t ? `<span class="tagline"><b>${t.t}</b> ${esc(t.x)}</span>` : ''; };

// ---------- you as a manager ----------
const lvl = W => { const co = CO.state(W), n = CO.need(co.lv), full = co.lv >= CO.top; return `<div class="lvl"><b>${co.lv}</b><span class="grow"><b>Your level</b>${full ? '<small>You have learned everything there is.</small>' : `${bar(co.xp / n, `${co.xp} of ${n} experience`)}<small>${co.xp} of ${n} experience to level ${co.lv + 1}</small>`}</span></div>`; };
export const skillNote = W => (CO.due(W) > 0 ? `<section class="card attn"><div class="row"><span class="grow"><b>You have reached level ${CO.state(W).own.length + 1}</b><br><span class="sub">Pick a skill to keep for good.</span></span><button class="btn sm" data-act="skill">Choose</button></div></section>` : '');
export function skillSheet(W) {
  if (CO.due(W) < 1) return `<section class="card"><h2>${CO.state(W).own.length ? 'Learned' : 'Nothing to choose yet'}</h2><p>You get a skill at each new level.</p>${lvl(W)}<button class="btn" style="margin-top:12px" data-act="close">Done</button></section>`;
  return `<section class="card"><p class="eyebrow">Level ${CO.state(W).own.length + 1}</p><h2>What have you learned?</h2><p class="sub">One of these is yours for good, in any county.</p><div class="tgts">${CO.offer(W).map(k => `<button data-skill="${k}"><span class="tier">${CO.GROUPS[CO.SKILLS[k][0]]}</span><b>${esc(CO.SKILLS[k][1])}</b><small>${esc(CO.text(k))}</small></button>`).join('')}</div></section>`;
}
export function youSheet(W) {
  const co = CO.state(W), n = CO.due(W), T = TG.tally(W);
  return `<section class="card">${lvl(W)}${n > 0 ? '<button class="btn" style="margin-top:12px" data-act="skill">Choose a skill</button>' : ''}</section>
    ${co.own.length ? `<section class="card"><h2>What you have learned</h2><ul class="list">${co.own.map(k => `<li><span class="grow"><b>${esc(CO.SKILLS[k][1])}</b><small>${esc(CO.text(k))}</small></span></li>`).join('')}</ul></section>` : ''}
    <section class="card"><h2>What you are chasing</h2><ul class="list">${YB.legacy(W).map(x => `<li><span class="grow">${esc(x.t)}</span><b class="${x.done ? 'good' : 'sub'}">${x.done ? 'Done' : x.prog || 'Not yet'}</b></li>`).join('')}</ul></section>
    <section class="card"><h2>What earns experience</h2><p class="sub" style="margin:0">Every game, and more for a win, an upset or a knockout win. Targets pay best when you are bold${T[1] ? `: ${T[0]} of ${T[1]} met this year` : ''}. Titles pay at the end of the season.</p></section>`;
}

// ---------- All-Stars ----------
const cty = (W, id) => W.teams[id]?.short || id;
export function raceSheet(W) {
  const L = AW.race(W, 10), H = AW.hopes(W).slice(0, 8), hist = W.aw?.hist || [], open = W.aw?.y === W.year;
  return `${open && W.aw.seen ? `<section class="card"><h2>All-Stars ${W.year}</h2>${team(W, W.aw, 6)}</section>` : ''}
    <section class="card"><h2>Footballer of the Year race</h2>${L.length ? `<ol class="race">${L.map(([p, v], i) => `<li class="${p.cty === W.user ? 'me' : ''}"><b>${i + 1}</b><span class="grow">${esc(p.n)} <small>${esc(cty(W, p.cty))}, ${p.sc.g}-${p.sc.p}</small>${bar(v / L[0][1], `${v} points`)}</span><span class="num">${AW.avg(p).toFixed(1)}</span></li>`).join('')}</ol>` : '<p class="empty">Nobody has kicked a ball yet.</p>'}<p class="sub" style="margin:8px 0 0">The number is his average mark out of ten. Championship games count about three times a Division 1 league game, and an All-Ireland final six times. Lower divisions count for less. The players vote on the top three.</p></section>
    ${H.length ? `<section class="card"><h2>Your men in the reckoning</h2><ul class="list">${H.map(x => `<li><span class="ln">${x.p.line}</span><span class="grow">${esc(x.p.n)}</span><b class="${x.in ? 'good' : 'sub'}">${x.in ? 'In the team' : `${ord(x.at)} in his line`}</b></li>`).join('')}</ul></section>` : ''}
    ${hist.length ? `<section class="card"><h2>Past winners</h2><ul class="list">${hist.map(h => `<li><span class="sub">${h.y}</span><span class="grow">${esc(h.n)} <span class="sub">${esc(cty(W, h.c))}</span></span><span class="sub">${h.mine ? `${h.mine} All-Star${h.mine > 1 ? 's' : ''} for you` : ''}</span></li>`).join('')}</ul></section>` : ''}`;
}
const ORDER = ['GK', 'FB', 'HB', 'MF', 'HF', 'FF'], NAME = { GK: 'Goalkeeper', FB: 'Full-backs', HB: 'Half-backs', MF: 'Midfield', HF: 'Half-forwards', FF: 'Full-forwards' };
function team(W, N, n) { return `<div class="stars15">${ORDER.slice(0, n).map((l, i) => `<div class="${i === n - 1 ? 'new' : ''}"><small>${NAME[l]}</small><p>${N.xv.filter(x => x[3] === l).map(([, nm, c, , k]) => `<span class="${c === W.user ? 'me' : ''}">${esc(nm)}<i>${esc(cty(W, c))}${k > 1 ? `, ${k} in all` : ''}</i></span>`).join('')}</p></div>`).join('')}</div>`; }
const ballot = (W, L) => `<ul class="list">${L.map(([, n, c, v], i) => `<li><span class="grow"><b>${esc(n)}</b> <span class="sub">${esc(cty(W, c))}</span>${bar(v / 100, `${v}% of the vote`)}</span><b class="${i ? 'sub' : 'good'}">${v}%</b></li>`).join('')}</ul>`;
// st: 1 to 6 reads out a line, 7 is the shortlist, 8 the winners.
export function nightSheet(W, st) {
  const N = W.aw, mine = N.xv.filter(x => x[2] === W.user && ORDER.indexOf(x[3]) < Math.min(st, 6)).length, w = N.short[0], alpha = N.short.slice().sort((a, b) => (a[1] < b[1] ? -1 : 1));
  const top = st >= 8 ? `<p class="eyebrow">Footballer of the Year ${N.y}</p><h1>${esc(w[1])}</h1><p class="meta">${esc(W.teams[w[2]].name)}, with ${w[3]}% of the players' vote${N.times > 1 ? `. That is number ${N.times} for him` : ''}.</p>` : st === 7 ? `<p class="eyebrow">Footballer of the Year ${N.y}</p><h1>The last three</h1><p class="meta">${alpha.map(x => `${esc(x[1])} (${esc(cty(W, x[2]))})`).join(', ')}.</p>` : `<p class="eyebrow">All-Stars night ${N.y}</p><h1>${st ? NAME[ORDER[st - 1]] : 'The envelopes are in'}</h1><p class="meta">${st ? (mine ? `${mine} of yours so far.` : 'None of yours yet.') : 'Fifteen names, read out one line at a time. Then the players\' choice.'}</p>`;
  return `<section class="hero night">${top}<div class="row wrap">${st < 8 ? `<button class="btn" data-act="nightnext">${st === 0 ? 'Read the first' : st < 6 ? 'Next line' : st === 6 ? 'The big one' : 'And the winner is'}</button>${st < 7 ? '<button class="btn alt" data-act="nightend">Skip to the end</button>' : ''}` : '<button class="btn" data-act="go">Season review</button>'}</div></section>
    ${st >= 8 ? `<section class="card"><h3>How the players voted</h3>${ballot(W, N.short)}${N.young.length ? `<h3 style="margin-top:12px">Young Footballer of the Year</h3>${ballot(W, N.young)}` : ''}</section>` : ''}${st ? `<section class="card">${team(W, N, Math.min(st, 6))}</section>` : ''}`;
}

// ---------- the season in review ----------
function path(B) {
  const L = B.path, w = 340, h = 104, n = B.of, x = i => 30 + i / Math.max(1, L.length - 1) * (w - 96), y = p => 12 + (p - 1) / (n - 1) * (h - 24); if (L.length < 3) return '';
  const cut = (v, t) => `<line x1="30" x2="${w - 62}" y1="${y(v)}" y2="${y(v)}"/><text x="${w - 56}" y="${y(v) + 4}">${t}</text>`;
  return `<svg class="lpath" viewBox="0 0 ${w} ${h}" role="img" aria-label="Place in the division after each round, from ${ord(L[0])} to ${ord(L.at(-1))}">${cut(2.5, B.div > 1 ? 'Promotion' : 'Final')}${B.div < 4 ? cut(6.5, 'Drop') : ''}<text x="0" y="16">1st</text><text x="0" y="${h - 8}">${ord(n)}</text><polyline points="${L.map((p, i) => `${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(' ')}"/>${L.map((p, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p).toFixed(1)}" r="${i === L.length - 1 ? 5 : 3}"/>`).join('')}</svg>`;
}
export function review(W) {
  const B = YB.book(W), N = W.aw?.y === W.year ? W.aw : null, mine = N?.xv.filter(x => x[2] === W.user) || [];
  return `<section class="card"><div class="facts"><div><b>${B.w}-${B.d}-${B.l}</b><span>Won, drew, lost</span></div><div><b>${B.n ? (B.f / B.n).toFixed(1) : 0}</b><span>Scored a game</span></div><div><b>${B.n ? (B.a / B.n).toFixed(1) : 0}</b><span>Conceded</span></div><div><b>${B.tally[0]} of ${B.tally[1]}</b><span>Targets met</span></div></div>${B.path.length > 2 ? `<h3>The league, round by round</h3>${path(B)}` : ''}</section>
    <section class="card"><h2>How it went</h2><ol class="beats">${B.moments.map(m => `<li class="${m.k}"><small>${esc(m.at)}</small>${esc(m.t)}</li>`).join('') || '<li>Not much happened.</li>'}</ol></section>
    ${B.people.length ? `<section class="card"><h2>The people</h2><ul class="list">${B.people.map(p => `<li><span class="grow">${p.l}<small>${esc(p.t)}</small></span><b>${esc(p.n)}</b></li>`).join('')}${N ? `<li><span class="grow">All-Stars<small>${mine.length ? esc(mine.map(x => x[1]).join(', ')) : 'Nobody this year'}</small></span><b>${mine.length}</b></li><li><span class="grow">Footballer of the Year<small>${esc(W.teams[N.short[0][2]].name)}</small></span><b>${esc(N.short[0][1])}</b></li>` : ''}</ul></section>` : ''}
    ${B.next.length ? `<section class="card"><h2>Next year</h2><ul class="list news">${B.next.map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>` : ''}`;
}

// ---------- champions ----------
const CUP = '<svg class="cup" viewBox="0 0 120 130" aria-hidden="true"><path class="h" d="M30 24H12c0 26 9 38 25 40M90 24h18c0 26-9 38-25 40"/><path class="b" d="M28 12h64c0 40-8 66-32 66S28 52 28 12z"/><path class="s" d="M40 20c1 26 5 42 12 49"/><path class="b" d="M54 76h12v18H54zM38 94h44v10H38zM32 104h56v14H32z"/></svg>';
const paper = c => `<div class="confetti" aria-hidden="true">${Array.from({ length: 32 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${[c[0], c[1], '#e8b62c', '#fff'][i % 4]};animation-delay:${((i * 53) % 40) / 10}s;animation-duration:${3.4 + ((i * 29) % 25) / 10}s"></i>`).join('')}</div>`;
export function cupSheet(W, f, comp) {
  const us = f.h === W.user ? 'h' : 'a', t = W.teams[W.user], opp = W.teams[us === 'h' ? f.a : f.h], S = f.res, sc = x => `${x.g}-${String(x.p).padStart(2, '0')}`, L = Object.entries(S.ps || {}).filter(([id, s]) => W.players[id]?.cty === W.user && s.min > 0.5);
  return `<section class="hero cupday">${paper(t.colours)}<p class="eyebrow">${W.year} ${esc(comp)}</p>${CUP}<h1>Champions</h1><p class="meta">${esc(t.name)} ${sc(S[us])}, ${esc(opp.name)} ${sc(S[us === 'h' ? 'a' : 'h'])}${S.pens ? ', after penalties' : S.et ? ', after extra time' : ''}</p><button class="btn" data-act="close">Lift it</button></section>
    <section class="card"><h2>The men who won it</h2><ul class="cupnames">${L.map(([id, s]) => `<li>${esc(W.players[id].n)}${s.g || s.p ? ` <small>${s.g}-${s.p}</small>` : ''}</li>`).join('')}</ul></section>`;
}

// ---------- the record book ----------
export function bookSheet(W) {
  const P = BK.page(W), M = BK.marks(W), real = (m, k) => m === BK.REAL[k], li = (l, v, s) => `<li><span class="grow">${l}<small>${esc(s)}</small></span><b>${esc(v)}</b></li>`, top = (k, t, f) => { const L = BK.allTime(W, k); return L.length ? `<section class="card"><h2>${t}</h2><ul class="list">${L.map(x => `<li><span class="grow">${esc(x.n)}${x.here ? '' : ` <span class="sub">to ${x.y}</span>`}</span><b>${f(x)}</b></li>`).join('')}</ul></section>` : ''; };
  return `<section class="card"><h2>${esc(W.teams[W.user].name)} under you</h2><ul class="list">${[P.high && li('Highest score', P.high[1], `Against ${P.high[2]}, ${P.high[3]}`), P.win && li('Biggest win', `${P.win[0]} points`, `${P.win[1]} against ${P.win[2]}, ${P.win[3]}`), P.day && li('Best day by one man', P.day[1], `${P.day[2]} against ${P.day[3]}, ${P.day[4]}`), P.best && li('Best season by one man', `${P.best[1]} (${P.best[0]})`, `${P.best[2]}, ${P.best[3]}`)].filter(Boolean).join('') || '<li class="empty">Nothing written yet.</li>'}</ul></section>
    ${top('g', 'Most games for you', x => x.g)}${top('t', 'Top scorers for you', x => `${x.gl}-${x.pt} (${x.t})`)}
    <section class="card"><h2>Championship marks to beat</h2><ul class="list">${li('Most in one championship', `${M.sum[0]} points`, `${M.sum[2]}, ${W.teams[M.sum[3]]?.name || ''}, ${M.sum[4]}`)}${li('Most in one game', `${M.day[0]} points`, `${M.day[2]}, ${W.teams[M.day[3]]?.name || ''}, ${M.day[4]}`)}</ul>${real(M.sum, 'sum') || real(M.day, 'day') ? '<p class="sub" style="margin:8px 0 0">These start from real life: the leading scorer of the last two championships, and the record for one championship game.</p>' : ''}</section>`;
}
