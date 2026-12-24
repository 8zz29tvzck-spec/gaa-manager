// Find: one box for any player, county or page. PAGES also builds the More page, so a new page only needs adding here.
import { squadOf, teamRating } from './world.js?v=20261224170757';
import { ratingFor } from './gen.js?v=20261224170757';
import { CONFIG } from './config.js?v=20261224170757';
import { table, teamFixtures, ord } from './season.js?v=20261224170757';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const more = m => ({ tab: 'more', more: m }), sq = (squad, tv) => ({ tab: 'squad', squad, sel: null, ...(tv ? { tv } : {}) });
// key: [name, group, other words people might type, where it is (a page), or the sheet it opens]
export const PAGES = {
  you: ['You as a manager', 'career', 'skills level experience learn perks', 'you'],
  story: ['Your story', 'career', 'timeline background history career', 'story'],
  staff: ['Backroom team', 'career', 'selectors coaches physio duties delegate who decides hire helper', 'staff'],
  race: ['All-Stars race', 'career', 'awards footballer of the year foty player votes top scorers', 'race'],
  book: ['Record book', 'career', 'records most games scores all time greats marks', 'book'],
  county: ['Every county', 'career', 'counties opponents panels rivals teams browse', 'counties'],
  settings: ['Settings', 'game', 'dark light theme display swipe sound crowd highlights 2d 3d hints options', more('settings')],
  saves: ['Save and backup', 'game', 'backup back up export import load save file restore code new game restart', more('saves')],
  help: ['Help and tour', 'game', 'tutorial hints how to guide', more('help')],
  rules: ['Rules and what is real', 'game', 'trial rules two-pointer mark 45 kick-out black card about seed sources', more('rules')],
  ahead: ['Sim ahead', '', 'skip forward weeks simulate jump end of season', 'ahead'],
  team: ['Team sheet', '', 'lineup starting fifteen pick side selection bench subs', sq('team')],
  players: ['Panel', '', 'squad players ratings injuries condition', sq('players')],
  talks: ['Talks', '', 'player leaving joining declare transfer call up morale', sq('talks')],
  lead: ['Captain and leaders', '', 'leadership group captain meeting dressing room', sq('lead')],
  tactics: ['Tactics', '', 'shape approach kick-outs press shooting style', sq('tactics', 'base')],
  plays: ['Playbook', '', 'set plays practise moves design draw create your own play designer', sq('tactics', 'plays')],
  plan: ['Match plan', '', 'mark danger man leading chasing late substitutions', sq('tactics', 'late')],
  plans: ['Saved game plans', '', 'saved plan a b c', sq('tactics', 'saved')],
  train: ['Training this week', '', 'fitness condition legs rest', { tab: 'home', to: '.traincard' }],
  inbox: ['Inbox', '', 'decisions messages news waiting dismissed', { tab: 'inbox' }],
  mine: ['Your fixtures and results', '', 'games schedule calendar', { tab: 'fixtures', fx: 'mine' }],
  week: ['This week\'s games', '', 'round fixtures results scores', { tab: 'fixtures', fx: 'week' }],
  league: ['League tables', '', 'division standings promotion relegation', { tab: 'tables', tbl: 'league' }],
  prov: ['Provincial championship', '', 'ulster munster leinster connacht draw', { tab: 'tables', tbl: 'prov' }],
  sfc: ['Sam Maguire', '', 'all-ireland championship knockout draw', { tab: 'tables', tbl: 'sfc' }],
  tc: ['Tailteann Cup', '', 'second tier championship draw', { tab: 'tables', tbl: 'tc' }],
  hon: ['Roll of honour', '', 'past winners champions', { tab: 'tables', tbl: 'hon' }],
};
const has = (W, k) => W.sport !== 'hurling' || ['settings', 'saves', 'county', 'ahead', 'team', 'players', 'tactics', 'mine', 'week', 'league', 'prov', 'sfc', 'tc', 'hon'].includes(k);
const tile = k => `<button data-page="${k}">${esc(PAGES[k][0])}</button>`;
export const tiles = (W, group) => `<div class="tiles">${Object.keys(PAGES).filter(k => PAGES[k][1] === group && has(W, k)).map(tile).join('')}</div>`;

const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f'’.-]/g, '').toLowerCase();
export const playerRow = (W, p) => `<li><button class="prow" data-player="${p.id}"><span class="ln">${p.line}</span><span>${esc(p.n)}<br><span class="sub">${esc(W.teams[p.cty]?.name || '')} · ${p.age}${p.club ? ` · ${esc(p.club)}` : ''}</span></span><span class="r">${ratingFor(p)}</span><span aria-hidden="true" class="sub" style="text-align:right">›</span></button></li>`;
const countyRow = (W, t, badge) => `<li><button class="rowbtn" data-county="${t.id}">${badge(t.id, 'sm')}<span class="grow"><b>${esc(t.name)}</b><br><span class="sub">${t.div ? `Division ${t.div} · ` : ''}${esc(t.prov || '')}</span></span><b class="num">${teamRating(W, t.id)}</b><span aria-hidden="true">›</span></button></li>`;

export function results(W, q, recent, badge) {
  const words = plain(q).trim().split(/\s+/).filter(Boolean), hit = s => words.every(w => s.includes(w)), keys = Object.keys(PAGES).filter(k => has(W, k));
  if (!words.length) {
    const ps = recent.map(id => W.players[id]).filter(Boolean);
    return `${ps.length ? `<h3>Looked at lately</h3><ul class="list">${ps.map(p => playerRow(W, p)).join('')}</ul>` : ''}<h3>Go to</h3>${tiles(W, '')}<h3>Your career</h3>${tiles(W, 'career')}<h3>The game</h3>${tiles(W, 'game')}`;
  }
  const one = words.join(' ').length < 2, pages = keys.filter(k => hit(plain(PAGES[k][0] + ' ' + PAGES[k][2]))).sort((a, b) => hit(plain(PAGES[b][0])) - hit(plain(PAGES[a][0])));
  const starts = p => plain(p.n).split(' ').some(x => x.startsWith(words[0])), counties = Object.values(W.teams).filter(t => hit(plain(t.name))).slice(0, 4);
  const all = one ? [] : Object.values(W.players).filter(p => W.teams[p.cty] && hit(plain(p.n))).map(p => [p, (p.cty === W.user ? 40 : 0) + (starts(p) ? 60 : 0) + ratingFor(p)]).sort((a, b) => b[1] - a[1]);
  if (!pages.length && !counties.length && !all.length) return `<p class="empty">${one ? 'Keep typing.' : 'Nothing found. Try a surname, a county, or a word like training or draw.'}</p>`;
  return `${counties.length ? `<h3>Counties</h3><ul class="list">${counties.map(t => countyRow(W, t, badge)).join('')}</ul>` : ''}
  ${pages.length ? `<h3>Pages</h3><div class="tiles">${pages.slice(0, 6).map(tile).join('')}</div>` : ''}
  ${all.length ? `<h3>Players</h3><ul class="list">${all.slice(0, 20).map(x => playerRow(W, x[0])).join('')}</ul>${all.length > 20 ? `<p class="sub">Showing 20 of ${all.length}. Type more of the name to narrow it down.</p>` : ''}` : ''}`;
}
export const sheet = (W, O, recent, badge) => `<section class="card findpc"><input id="findq" type="search" value="${esc(O.q || '')}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="Find a player, county or page" placeholder="Player, county or page"><div id="findres">${results(W, O.q || '', recent, badge)}</div></section>`;

export const counties = (W, badge) => `<section class="card"><ul class="list">${Object.values(W.teams).sort((a, b) => teamRating(W, b.id) - teamRating(W, a.id)).map(t => countyRow(W, t, badge)).join('')}</ul></section>`;
// One county: how they are going, and everyone on their panel.
export function countySheet(W, id, badge, fxLine) {
  const t = W.teams[id], ps = squadOf(W, id).sort((a, b) => CONFIG.lines.indexOf(a.line) - CONFIG.lines.indexOf(b.line) || ratingFor(b) - ratingFor(a)), fx = teamFixtures(W, id), done = fx.filter(f => f.res), next = fx.find(f => !f.res);
  const w = done.filter(f => f.res.win === id).length, d = done.filter(f => !f.res.win).length, at = t.div ? table(W, `D${t.div}`).findIndex(r => r.id === id) + 1 : 0, rk = Object.keys(W.teams).filter(x => teamRating(W, x) > teamRating(W, id)).length + 1, boss = W.uni?.mgr?.[id];
  return `<section class="card"><div class="row">${badge(id)}<div class="grow"><h2 style="margin:0">${esc(t.name)}</h2><span class="sub">${esc([t.prov, t.div && `Division ${t.div}`, at && done.length && `${ord(at)} in the table`].filter(Boolean).join(' · '))}</span></div><span class="r">${teamRating(W, id)}</span></div>
    <p style="margin:8px 0 0">Rated ${ord(rk)} in the country. ${done.length ? `Played ${done.length}, won ${w}, drew ${d}, lost ${done.length - w - d} this year.` : 'No games played yet this year.'}${boss?.n ? ` Manager: ${esc(boss.n)}.` : ''}</p></section>
  ${done.length || next ? `<section class="card"><h3>Results</h3><ul class="list">${[...done.slice(-5).reverse(), ...(next ? [next] : [])].map(f => `<li><button class="rowbtn" data-fx="${f.id}"><span class="grow">${fxLine(f)}</span></button></li>`).join('')}</ul></section>` : ''}
  <section class="card wide"><h3>Panel (${ps.length})</h3><ul class="list">${ps.map(p => playerRow(W, p)).join('')}</ul></section>`;
}
