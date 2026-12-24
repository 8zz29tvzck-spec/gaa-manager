// The sideline on the match screen: markup only. The rules are in bench.js, the taps in app.js.
import { SHOUTS, facts, hands, shoutBlock, callBlock, shoutName } from './bench.js?v=20261224170757';
import { PLAYS, FAMILY, LEARN } from './playbook.js?v=20261224170757';
import { CONFIG } from './config.js?v=20261224170757';

const B = CONFIG.bench, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pips = (n, of) => `<span class="pips" aria-hidden="true">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
// Two buttons under the score. While something is running, its button says what, and for how long.
export function row(m, us) {
  const b = m.s[us].box, s = b.sh, a = s ? `<button class="bx on" data-box="shout"><b>${esc(shoutName(m, us, s))}</b><span>${Math.max(1, Math.ceil((s.until - m.t) / 60))} min left</span></button>`
    : `<button class="bx" data-box="shout" ${b.left ? '' : 'disabled'} aria-label="Shout, ${b.left} left this half"><b>Shout</b>${pips(b.left, B.shouts)}</button>`;
  return `<div class="bxrow">${a}${b.nx ? `<button class="bx on" data-callplay="" aria-label="Cancel ${esc(m.s[us].book[b.nx].n)}"><b>${esc(m.s[us].book[b.nx].n)} next</b><span>Cancel</span></button>`
    : `<button class="bx" data-box="play" ${b.plays ? '' : 'disabled'} aria-label="Call a play, ${b.plays} left this half"><b>Call a play</b>${pips(b.plays, B.plays)}</button>`}</div>`;
}
const head = (h, t, back) => `<div class="bxh"><div><h2>${h}</h2><p class="sub">${t}</p></div><button class="btn alt sm" data-box="${back || ''}">${back ? 'Back' : 'Close'}</button></div>`;
const cell = (attr, n, f, d, off) => `<button ${attr} ${off ? 'disabled' : ''}><b>${esc(n)}</b>${f ? `<i>${esc(f)}</i>` : ''}<span>${esc(d)}</span></button>`;
const WHEN = { 'press/push': 'they push up on kick-outs', 'press/drop': 'they drop off', 'press/mixed': 'they mix up their press', 'kickout/long': 'they kick it long', 'kickout/short': 'they go short', 'style/att': 'they come at you', 'style/def': 'they sit deep', 'range/high': 'they shoot from distance', 'range/low': 'they work it in' };
export function tray(m, us, which) {
  const sd = m.s[us], b = sd.box;
  if (which === 'feed') return head('Give it to who?', `He sees far more of it for ${B.mins + (sd.voice || 0)} minutes.`, 'shout') + `<div class="bxgrid">${hands(m, us).map(o => { const s = m.ps[o.p.id]; return cell(`data-shout="feed" data-id="${o.p.id}"`, o.p.n, `${s.g}-${String(s.p).padStart(2, '0')} today`, `${s.w} ${s.w === 1 ? 'miss' : 'misses'}, finishing ${o.p.a.kick}`); }).join('')}</div>`;
  if (which === 'shout') { const no = shoutBlock(b), used = new Set(b.log.map(q => q.k));
    return head('Shout', no || `${b.left} left this half. Each lasts ${B.mins + (sd.voice || 0)} minutes, and a repeat loses its punch.`) + `<div class="bxgrid">${Object.entries(SHOUTS).map(([k, s]) => cell(k === 'feed' ? 'data-box="feed"' : `data-shout="${k}"`, s.n, facts(m, us, k) + (used.has(k) ? ', used before' : ''), s.d, no)).join('')}</div>`; }
  const no = callBlock(b), mine = Object.values(sd.tac.plays || {});
  return head('Call a play', no || `${b.plays} left this half. It is used at the next chance that suits it.`) + Object.entries(FAMILY).map(([f, [t]]) => `<h3 class="bxf">${t}</h3><div class="bxgrid rows">${Object.entries(sd.book).filter(([, p]) => p.f === f).sort((x, y) => mine.includes(y[0]) - mine.includes(x[0])).map(([k, p]) => cell(`data-callplay="${k}"`, `${p.n}`, `${Math.round((sd.pb?.k?.[k] ?? LEARN.start) * 100)}% learned`, `Good when ${WHEN[p.beats.join('/')]}.`, no)).join('')}</div>`).join('');
}
// After the match: each shout, and what happened while it was on.
export function report(log) {
  const L = (log || []).filter(q => q.txt); if (!L.length) return '';
  return `<section class="card"><h3>Your shouts</h3><p class="sub">The arrow is how well each one suited the moment, not how the ball ran.</p><ul class="list news">${L.map(q => `<li><b class="${q.s >= 1 ? 'good' : q.s < 0.55 ? 'bad' : 'sub'}">${q.s >= 1 ? '▲' : q.s < 0.55 ? '▼' : '•'}</b><span><b>${Math.floor(q.t / 60) + 1}' ${esc(q.name)}.</b> ${q.s >= 1.05 ? 'Well timed. ' : q.s < 0 ? 'It backfired. ' : q.s < 0.55 ? 'It did little. ' : ''}${esc(q.txt)}</span></li>`).join('')}</ul></section>`;
}
