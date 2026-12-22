// Careers (stage 1): every storyline choice runs, promises and offers work, seasons roll on, and old saves still load.
import fs from 'node:fs'; import zlib from 'node:zlib';
import { buildWorld, advanceYear, squadOf } from '../world.js';
import { week, isSeasonOver, newMatch } from '../loop.js';
import { pack, unpack } from '../save.js';
import * as UNI from '../universe.js'; import * as VO from '../voices.js'; import * as ST from '../stories.js';
const ok = (c, m) => { if (!c) throw new Error(m); };
const hit = {}, themes = new Set(), briefs = new Set(); let sacked = 0, moved = 0, kept = 0, n = 0, stories = 0;
const pasts = Object.keys(UNI.PASTS), modes = Object.keys(UNI.MODES), ids = ['KER', 'MAY', 'WIC', 'DUB', 'LEI', 'TIP', 'CAV', 'LDN'];
for (let i = 0; i < 12; i++) {
  let W = buildWorld('c' + i, ids[i % 8]); UNI.initUniverse(W, modes[i % 3]); VO.begin(W, { n: 'Test', past: pasts[i % 6] }); VO.takeDeal(W, VO.dealOptions(W)[i % 3]); briefs.add(W.uni.brief);
  for (let y = 0; y < 3; y++) {
    themes.add(W.uni.sea.theme); let g = 0;
    while (!isSeasonOver(W) && g++ < 60) {
      week(W);
      for (const { s, d } of ST.pending(W)) { ok(d.t && d.x && d.ch.length > 1, 'bad step ' + s.k); if ((i + W.wk) % 7 === 0) continue; const c = (i + y + s.id) % d.ch.length; hit[s.k + s.step + c] = 1; const say = ST.choose(W, s.id, c); ok(say && !/undefined|NaN|\[object/.test(say + d.t + d.x), `text ${s.k}: ${say} ${d.t}`); stories++; }
      if (W.wk === 9) W = unpack(pack(W));
    }
    const e = VO.endSeason(W); ok(e && VO.endSeason(W) === e, 'season closes once'); n++; if (e.sacked) sacked++; if (e.news.some(x => x.startsWith('You kept'))) kept++;
    const real = squadOf(W, W.user).filter(p => p.real).map(p => p.id + p.n);
    if (e.offers.length && (e.sacked || y === 1)) { VO.moveCounty(W, e.offers[0]); moved++; ok(!W.uni.mgr[W.user], 'no rival in your own seat'); }
    W = unpack(pack(W)); W.pid = 5; W = unpack(pack(W)); // a stale id counter must repair itself
    advanceYear(W); for (const p of real) { const q = W.players[parseInt(p)]; ok(!q || p === q.id + q.n, 'player overwritten ' + p); }
    ST.winter(W); if (!W.uni.deal) VO.takeDeal(W, VO.dealOptions(W)[0]);
    ok(!/undefined|NaN/.test(JSON.stringify([W.uni.log, W.news, W.uni.voices])), 'bad text');
  }
}
const all = Object.keys(ST.ARCS); const missing = all.filter(k => !Object.keys(hit).some(h => h.startsWith(k)));
console.log(`${n} seasons, ${stories} choices, arc choices seen ${Object.keys(hit).length}, not seen: ${missing.join(' ') || 'none'}; sacked ${sacked}, moved ${moved}, promises kept ${kept}; briefs ${briefs.size}, themes ${themes.size}`);
ok(!missing.length, 'some storylines never run');
for (const s of ['football', 'hurling']) {
  const W = unpack(zlib.gunzipSync(fs.readFileSync(new URL(`./fixtures/v3-${s}.json.gz`, import.meta.url))).toString());
  ok(W.sport === s && !!W.uni === (s === 'football'), 'migration ' + s); let g = 0; while (!isSeasonOver(W) && g++ < 60) week(W); ok(isSeasonOver(W), 'old save finishes'); VO.endSeason(W); advanceYear(W); week(W);
}
console.log('careers OK, version 3 saves load and play on');
