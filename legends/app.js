// GAA Legends XV: draft fifteen players from random county/decade spins, then simulate a season.
import football from './data/football.js';
import hurling from './data/hurling.js';
import camogie from './data/camogie.js';
import { rng, hash } from './rng.js';
import { SLOTS, GROUP_NAME, GROUP_SHORT, LINES, SEASONS, fit, teamStrength, simulateSeason } from './rules.js';
import { COLOURS } from './counties.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MIN_POOL = 4;
const KEY = 'gaa-legends-v1';

// ---------- data ----------
function load(rows) {
  const players = rows.map((r, i) => ({ i, name: r[0], county: r[1], groups: r[2].split(' '), decades: r[3].split(' ').map(Number), rating: r[4], years: r[5], honours: r[6], wiki: r[7] }));
  const pools = new Map();
  for (const p of players) for (const d of p.decades) {
    const k = `${p.county}|${d}`;
    if (!pools.has(k)) pools.set(k, []);
    pools.get(k).push(p);
  }
  for (const [k, v] of pools) if (v.length < MIN_POOL) pools.delete(k);
  return { players, pools };
}
const DATA = { football: load(football), hurling: load(hurling), camogie: load(camogie) };
const CODE = { football: 'Football', hurling: 'Hurling', camogie: 'Camogie' };

// ---------- state ----------
let S = null; // { code, mode, picks: {slotKey: {pi, pen, spin}}, spin: {county, decade, n}, respin: {county, decade}, sel, day, result }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(S));
    // Remember a finished daily so it is played once a day.
    if (S?.mode === 'daily' && S.result) localStorage.setItem(`${KEY}-daily-${S.code}-${S.day}`, JSON.stringify(S));
  } catch (e) { }
}
function restore() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
const D = () => DATA[S.code];
const P = i => D().players[i];
const team = () => Object.fromEntries(Object.entries(S.picks).map(([k, v]) => [k, { player: P(v.pi), pen: v.pen, spin: v.spin }]));
const openSlots = () => SLOTS.filter(s => !S.picks[s.k]);

// ---------- spins ----------
function poolFor(spin) { return D().pools.get(`${spin.county}|${spin.decade}`) || []; }
function poolValid(pool) {
  const open = openSlots();
  return pool.some(p => open.some(s => p.groups.includes(s.g)));
}
function candidates(filter) {
  const out = [];
  for (const [k, pool] of D().pools) {
    const [county, d] = k.split('|');
    const spin = { county, decade: +d };
    if (filter && !filter(spin)) continue;
    if (poolValid(pool)) out.push(spin);
  }
  return out.sort((a, b) => (a.county + a.decade).localeCompare(b.county + b.decade));
}
function spinRng(tag) {
  if (S.mode === 'daily') return rng(`daily|${S.day}|${S.code}|${Object.keys(S.picks).length}|${tag}`);
  return rng(Math.floor(Math.random() * 2 ** 32));
}
function newSpin(filter, tag = 'spin') {
  let c = candidates(filter);
  if (!c.length) c = candidates();
  const r = spinRng(tag);
  const s = r.pick(c);
  S.spin = { ...s, n: (S.spin?.n || 0) + 1 };
  S.sel = null;
}

// ---------- rendering ----------
const light = hex => { const n = parseInt(hex.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 170; };
const jersey = county => { const [a, b] = COLOURS[county] || ['#888888', '#ffffff']; return `--a:${a};--b:${b};--t:${light(a) ? '#111' : '#fff'};--sh:${light(a) ? 'none' : '0 1px 2px rgba(0,0,0,.7)'}`; };
function chip(county) {
  const [a, b] = COLOURS[county] || ['#888', '#fff'];
  return `<i class="chip" style="--a:${a};--b:${b}"></i>`;
}
const showRatings = () => S.mode !== 'blind' || S.result;
function surname(n) { const p = n.split(' '); return p.length > 1 ? p.slice(1).join(' ') : n; }

function renderStatus() {
  if (!S) { $('status').textContent = ''; return; }
  const n = Object.keys(S.picks).length;
  $('status').textContent = `${CODE[S.code]} · ${S.mode === 'daily' ? 'Daily ' + S.day : S.mode === 'blind' ? 'Blind' : 'Classic'} · ${n}/15`;
}

function renderSpin(animate) {
  const sp = S.spin, el = $('spin');
  const rs = S.mode === 'daily' ? '' : `
    <div class="respins">
      <button id="rsCounty" ${S.respin.county ? '' : 'disabled'}>New county <b>${S.respin.county}</b></button>
      <button id="rsDecade" ${S.respin.decade ? '' : 'disabled'}>New decade <b>${S.respin.decade}</b></button>
    </div>`;
  const choose = S.mode === 'daily' ? '' : `<button id="chooseBtn" class="choose">${S.choosing ? 'Close team picker' : 'Choose a team instead'}</button><div id="chooser"></div>`;
  el.setAttribute('style', jersey(sp.county));
  el.innerHTML = `
    <div class="card ${animate ? 'roll' : ''}">
      <span class="pickno">Pick ${Object.keys(S.picks).length + 1} of 15</span>
      <strong id="spinCounty">${esc(sp.county)}</strong>
      <span id="spinDecade">${sp.decade}s</span>
    </div>${rs}${choose}`;
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const names = Object.keys(COLOURS), c = $('spinCounty'), d = $('spinDecade');
    let t = 0;
    const iv = setInterval(() => {
      c.textContent = names[Math.floor(Math.random() * names.length)];
      d.textContent = (1900 + 10 * Math.floor(Math.random() * 13)) + 's';
      if (++t > 9) { clearInterval(iv); c.textContent = sp.county; d.textContent = sp.decade + 's'; }
    }, 55);
  }
  $('chooseBtn')?.addEventListener('click', () => { S.choosing = S.choosing ? null : { county: null }; render(false); });
  $('rsCounty')?.addEventListener('click', () => { S.respin.county--; newSpin(s => s.decade === S.spin.decade && s.county !== S.spin.county, 'county'); save(); render(true); });
  $('rsDecade')?.addEventListener('click', () => { S.respin.decade--; newSpin(s => s.county === S.spin.county && s.decade !== S.spin.decade, 'decade'); save(); render(true); });
}

// Team picker: choose a county, then a decade with a valid pool. Costs no re-spin.
function renderChooser() {
  const box = $('chooser'); if (!box) return;
  if (!S.choosing) { box.innerHTML = ''; return; }
  const open = openSlots();
  const pools = [...D().pools.keys()].map(k => k.split('|')).map(([c, d]) => ({ c, d: +d, pool: D().pools.get(`${c}|${d}`) }))
    .filter(x => x.pool.some(p => open.some(s => p.groups.includes(s.g))));
  const counties = [...new Set(pools.map(x => x.c))].sort();
  const cc = S.choosing.county;
  if (!cc) {
    const n = c => pools.filter(x => x.c === c).length;
    box.innerHTML = `<p class="chq">Pick a county <small>(number of decades still playable)</small></p><div class="grid">${counties.map(c => `<button class="tc" data-c="${esc(c)}" style="${jersey(c)}"><i class="chip"></i>${esc(c)}<span class="ct">${n(c)}</span></button>`).join('')}</div>`;
    box.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { S.choosing = { county: b.dataset.c }; renderChooser(); }));
  } else {
    const decs = pools.filter(x => x.c === cc).map(x => x.d).sort((a, b) => a - b);
    box.innerHTML = `<p class="chq"><button class="back" id="chBack">← Counties</button> ${esc(cc)}: pick a decade</p><div class="grid">${decs.map(d => `<button class="tc dec" data-d="${d}" style="${jersey(cc)}">${d}s</button>`).join('')}</div>`;
    $('chBack').addEventListener('click', () => { S.choosing = { county: null }; renderChooser(); });
    box.querySelectorAll('[data-d]').forEach(b => b.addEventListener('click', () => {
      S.spin = { county: cc, decade: +b.dataset.d, n: (S.spin?.n || 0) + 1 };
      S.choosing = null; S.sel = null; save(); render(false);
    }));
  }
}

function slotTargets() {
  if (S.sel == null) return {};
  const p = P(S.sel), t = {};
  for (const s of openSlots()) { const f = fit(p, s); if (f.ok) t[s.k] = f.pen; }
  return t;
}

function renderPitch() {
  const tg = slotTargets();
  const rows = [['GK'], ['RCB', 'FB', 'LCB'], ['RWB', 'CHB', 'LWB'], ['MF1', 'MF2'], ['RWF', 'CHF', 'LWF'], ['RCF', 'FF', 'LCF']];
  const cell = k => {
    const s = SLOTS.find(x => x.k === k), pk = S.picks[k];
    if (pk) {
      const p = P(pk.pi);
      const r = showRatings() ? `<em>${p.rating - pk.pen}${pk.pen ? '*' : ''}</em>` : '';
      return `<div class="slot full" style="${jersey(p.county)}" title="${esc(p.name)}, ${esc(s.label)}"><span class="num">${s.n}</span><b>${esc(surname(p.name))}</b>${r}</div>`;
    }
    const on = k in tg;
    return `<button class="slot ${on ? (tg[k] ? 'target adj' : 'target') : ''}" data-slot="${k}" ${on ? '' : 'disabled'} aria-label="${esc(s.label)}"><span class="num">${s.n}</span><b>${GROUP_SHORT[s.g]}</b>${on && tg[k] ? `<em>−${tg[k]}</em>` : ''}</button>`;
  };
  $('pitch').innerHTML = rows.map(r => `<div class="row r${r.length}">${r.map(cell).join('')}</div>`).join('');
  $('pitch').querySelectorAll('[data-slot]').forEach(b => b.addEventListener('click', () => place(b.dataset.slot)));
}

function renderPool() {
  const pool = [...poolFor(S.spin)];
  const open = openSlots();
  const fits = p => open.some(s => fit(p, s).ok);
  if (showRatings()) pool.sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name));
  else pool.sort((a, b) => a.name.localeCompare(b.name));
  pool.sort((a, b) => fits(b) - fits(a));
  $('poolHead').innerHTML = `${chip(S.spin.county)} ${esc(S.spin.county)}, ${S.spin.decade}s <small>${pool.length} players · tap one, then tap a glowing position</small>`;
  $('pool').innerHTML = pool.map(p => {
    const ok = fits(p);
    return `<li><button class="pl ${S.sel === p.i ? 'sel' : ''}" data-i="${p.i}" ${ok ? '' : 'disabled'}>
      ${showRatings() ? `<span class="rt" title="Rating from honours: ${esc(p.honours || 'none listed')}">${p.rating}</span>` : ''}
      <span class="nm"><b>${esc(p.name)}</b><small>${p.groups.map(g => GROUP_NAME[g]).join(' / ')} · ${esc(p.years)}</small>${p.honours ? `<small class="hon">${esc(p.honours)}</small>` : ''}</span>
      ${ok ? '' : '<span class="nofit">No open position</span>'}
    </button></li>`;
  }).join('');
  $('pool').querySelectorAll('.pl').forEach(b => b.addEventListener('click', () => select(+b.dataset.i)));
}

function select(i) {
  S.sel = S.sel === i ? null : i;
  const tg = slotTargets(), ks = Object.keys(tg);
  if (ks.length === 1) return place(ks[0]);
  renderPitch(); renderPool();
  if (S.sel != null) $('pitch').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' });
}

function place(k) {
  if (S.sel == null) return;
  const s = SLOTS.find(x => x.k === k), f = fit(P(S.sel), s);
  if (!f.ok) return;
  S.picks[k] = { pi: S.sel, pen: f.pen, spin: `${S.spin.county}|${S.spin.decade}` };
  toast(`${P(S.sel).name} → ${s.label}${f.pen ? ` (out of position, −${f.pen})` : ''}`);
  S.sel = null;
  if (openSlots().length) { newSpin(); save(); render(true); $('spin').scrollIntoView({ block: 'nearest' }); }
  else { finish(); }
}

function finish() {
  const seed = S.mode === 'daily' ? `season|${S.day}|${S.code}|${JSON.stringify(S.picks)}` : `season|${Math.random()}`;
  S.result = simulateSeason(team(), S.code, hash(seed));
  save(); render();
  window.scrollTo(0, 0);
}

function renderResult() {
  const R = S.result, season = SEASONS[S.code], st = teamStrength(team());
  const perfect = R.w === season.target;
  const head = perfect ? `${R.w}-0. Perfect season.` : R.exit ? `${R.w}-${R.l}, out in the ${R.exit.replace('All-Ireland ', 'All-Ireland ')}` : `${R.w}-${R.l}`;
  const lines = Object.entries(st.lineAvg).map(([k, v]) => `<div class="bar"><span>${LINES[k].name}</span><i style="width:${Math.max(4, (v - 50) * 2)}%"></i><b>${v.toFixed(1)}</b></div>`).join('');
  const games = R.games.map(g => g.skipped ? `<li class="skip"><span>${esc(g.stage)}</span><span>Not played</span></li>` :
    `<li class="${g.win ? 'w' : 'l'}"><span>${esc(g.stage)}<small>v ${esc(g.opp)}</small></span><span class="sc">${g.us.g}-${g.us.p} v ${g.them.g}-${g.them.p}</span><b>${g.win ? 'W' : 'L'}</b></li>`).join('');
  const xv = SLOTS.map(s => { const t = S.picks[s.k], p = P(t.pi); return `<li><span class="num">${s.n}</span>${chip(p.county)}<b>${esc(p.name)}</b><small>${esc(p.county)} ${S.picks[s.k].spin.split('|')[1]}s · ${p.rating - t.pen}${t.pen ? ' (out of position)' : ''}</small></li>`; }).join('');
  $('result').innerHTML = `
    <section class="hero ${perfect ? 'gold' : ''}">
      <p class="kicker">${CODE[S.code]} season · can you go ${season.target}-0?</p>
      <h1>${esc(head)}</h1>
      <p>${R.cups.length ? 'Won: ' + R.cups.join(', ') + '.' : 'No silverware this year.'} Team rating ${R.strength.toFixed(1)}${st.chem ? `, including +${st.chem.toFixed(2)} for ${st.mates} team-mate link${st.mates > 1 ? 's' : ''}` : ''}${st.gap ? `, less ${(st.gap * 0.5).toFixed(1)} for a weak ${weakName(st)}` : ''}.</p>
      <div class="act"><button id="again" class="cta">Play again</button><button id="share">Copy result</button><button id="card">Make share card</button></div>
      <div id="cardOut"></div>
    </section>
    <section class="cols">
      <div><h2>Season</h2><ol class="games">${games}</ol></div>
      <div><h2>Lines</h2>${lines}<h2>Your fifteen</h2><ol class="xv">${xv}</ol></div>
    </section>`;
  $('again').addEventListener('click', () => newGame(S.code, S.mode === 'daily' ? 'classic' : S.mode));
  $('card').addEventListener('click', () => shareCard(R));
  $('share').addEventListener('click', () => {
    const txt = `Legends XV ${S.code} ${S.mode === 'daily' ? S.day : S.mode}: ${R.w}-${R.l}\n${R.games.map(g => g.skipped ? '⬜' : g.win ? '🟩' : '🟥').join('')}\n${R.cups.join(', ') || 'No silverware'}`;
    navigator.clipboard?.writeText(txt).then(() => toast('Result copied'), () => toast('Copy not allowed here'));
  });
}
// Share card: drawn to a canvas and shown; on a phone, press and hold to save.
function shareCard(R) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1080;
  const g = c.getContext('2d'), tc = CODE[S.code];
  const perfect = R.w === SEASONS[S.code].target;
  g.fillStyle = perfect ? '#7a5b00' : '#1d6b3a'; g.fillRect(0, 0, 1080, 1080);
  g.fillStyle = '#f2b705'; g.font = '700 48px Barlow Condensed, Arial'; g.fillText(`LEGENDS XV · ${tc.toUpperCase()}`, 70, 110);
  g.fillStyle = '#ffffff'; g.font = '800 200px Barlow Condensed, Arial'; g.fillText(`${R.w}-${R.l}`, 70, 330);
  g.font = '500 44px Barlow, Arial'; g.fillText(perfect ? 'Perfect season' : R.exit ? `Out in the ${R.exit}` : 'Season complete', 70, 400);
  g.font = '600 40px Barlow, Arial'; g.fillText(R.cups.join(' · ') || 'No silverware', 70, 460);
  const pl = SLOTS.map(s => ({ s, t: S.picks[s.k], p: P(S.picks[s.k].pi) }));
  g.font = '500 30px Barlow, Arial';
  pl.forEach((x, i) => {
    const col = i % 3, row = Math.floor(i / 3), x0 = 70 + col * 330, y0 = 540 + row * 150;
    const [a, b] = COLOURS[x.p.county] || ['#888', '#fff'];
    g.fillStyle = a; g.fillRect(x0, y0, 300, 120); g.fillStyle = b; g.fillRect(x0, y0 + 100, 300, 20);
    g.fillStyle = light(a) ? '#111' : '#fff'; g.font = '700 30px Barlow, Arial'; g.fillText(surname(x.p.name).slice(0, 14), x0 + 14, y0 + 50);
    g.font = '500 24px Barlow, Arial'; g.fillText(`${x.p.county} ${x.t.spin.split('|')[1]}s`, x0 + 14, y0 + 84);
  });
  g.fillStyle = '#ffffff'; g.font = '500 28px Barlow, Arial'; g.fillText('Can you go unbeaten? Play Legends XV', 70, 1040);
  $('cardOut').innerHTML = `<p class="meta">Press and hold the image to save it.</p><img alt="Your season share card" class="card-img" src="${c.toDataURL('image/png')}">`;
}
function weakName(st) { const k = Object.entries(st.lineAvg).sort((a, b) => a[1] - b[1])[0][0]; return LINES[k].name.toLowerCase(); }

function render(animate) {
  const v = !S ? 'start' : S.result ? 'result' : 'draft';
  for (const id of ['start', 'draft', 'result']) $(id).hidden = id !== v;
  renderStatus();
  if (v === 'draft') { renderSpin(animate); renderChooser(); renderPitch(); renderPool(); }
  if (v === 'result') renderResult();
}

let tt;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 2200); }

function newGame(code, mode) {
  S = { code, mode, picks: {}, spin: null, respin: mode === 'daily' ? { county: 0, decade: 0 } : { county: 1, decade: 1 }, sel: null, day: today(), result: null };
  if (mode === 'daily') {
    try {
      const done = JSON.parse(localStorage.getItem(`${KEY}-daily-${code}-${S.day}`) || 'null');
      if (done) { S = done; render(); toast('You have played today\'s daily. Here is your result.'); return; }
    } catch (e) { }
  }
  newSpin(); save(); render(true);
}

// ---------- boot ----------
$('go').addEventListener('click', () => newGame(document.querySelector('[name=code]:checked').value, document.querySelector('[name=mode]:checked').value));
$('home').addEventListener('click', () => { S = null; try { localStorage.removeItem(KEY); } catch (e) { } render(); });
$('dataMeta').textContent = `${DATA.football.players.length.toLocaleString()} footballers, ${DATA.hurling.players.length.toLocaleString()} hurlers and ${DATA.camogie.players.length} camogie players, across ${DATA.football.pools.size + DATA.hurling.pools.size + DATA.camogie.pools.size} county-decade teams.`;
function start(d) {
  const saved = d?.S || restore();
  if (saved && DATA[saved.code] && saved.spin) S = saved;
  render();
}
window.claude?.hot?.snapshot?.(() => ({ S }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
