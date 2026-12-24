// Finding things, saving safely, and the sounds and hints that must never get in the way.
import assert from 'node:assert';
import { buildWorld } from '../world.js'; import * as UNI from '../universe.js'; import * as VO from '../voices.js';
import * as F from '../find.js'; import * as SV from '../save.js'; import * as SND from '../sound.js'; import * as GD from '../guide.js';

// A small stand-in for the browser's storage. full: writes fail. db: the second copy, or null when there is none.
const disk = new Map(); let full = false, db = new Map();
globalThis.localStorage = { getItem: k => disk.get(k) ?? null, setItem(k, v) { if (full) throw new Error('full'); disk.set(k, String(v)); }, removeItem: k => disk.delete(k) };
globalThis.indexedDB = { open() { const q = {}; queueMicrotask(() => { if (!db) { q.error = new Error('no'); return q.onerror(); } q.result = { close() {}, transaction() { const t = {}; t.objectStore = () => ({ put(v, k) { db.set(k, v); return {}; }, get: k => ({ result: db.get(k) }), delete(k) { db.delete(k); return {}; } }); queueMicrotask(() => t.oncomplete?.()); return t; } }; q.onsuccess(); }); return q; } };

globalThis.window = {}; globalThis.document = { querySelector: () => null }; const W = buildWorld('ease', 'KER'); UNI.initUniverse(W, 'open'); VO.begin(W, { n: 'Test', past: 'club' });
const badge = () => '', ids = h => [...h.matchAll(/data-player="(\d+)"/g)].map(m => +m[1]), pages = h => [...h.matchAll(/data-page="(\w+)"/g)].map(m => m[1]);

// Every page can be found by its own name, and by each other word listed for it.
for (const [k, [name, , words]] of Object.entries(F.PAGES)) {
  assert(pages(F.results(W, name, [], badge)).includes(k), `find page ${name}`);
  for (const w of words.split(' ')) assert(F.results(W, w, [], badge).includes('data-page'), `find word ${w}`);
}
assert.equal(new Set(pages(F.results(W, '', [], badge))).size, Object.keys(F.PAGES).length, 'an empty search lists every page');
// Players: accents and apostrophes do not matter, and your own come first.
const first = q => W.players[ids(F.results(W, q, [], badge))[0]];
assert.equal(first('clifford').cty, 'KER'); assert(/O'Shea/.test(first('oshea').n)); assert(/Seán/.test(first('sean').n));
assert(F.results(W, 'zzzz', [], badge).includes('Nothing found')); assert(F.results(W, '<b>', [], badge).includes('empty'));
assert(F.results(W, 'mayo', [], badge).includes('data-county="MAY"'));
for (const id of Object.keys(W.teams)) { const h = F.countySheet(W, id, badge, () => ''); assert.equal(ids(h).length, W.teams[id].players.length, id); assert(!/undefined|NaN/.test(h), id); }

// Saving: two copies, the newest wins, and a failure is reported rather than hidden.
assert.equal(await SV.saveLocal(W), true); assert(SV.state.two && !SV.state.bad);
const wk = W.wk; disk.clear(); assert.equal((await SV.loadLocal()).wk, wk, 'the second copy is enough');
await SV.saveLocal(W); db.clear(); assert.equal((await SV.loadLocal()).user, 'KER', 'so is the first');
full = true; W.wk = 5; assert.equal(await SV.saveLocal(W), true, 'one copy is still a save'); assert(!SV.state.two && !SV.state.bad); full = false;
assert.equal((await SV.loadLocal()).wk, 5, 'the newer copy wins');
const kept = db; db = null; full = true; assert.equal(await SV.saveLocal(W), false, 'no copy at all is a failure'); assert(SV.state.bad); db = kept; full = false;
assert.equal(await SV.saveLocal(W), true); assert(!SV.state.bad);
disk.set('gaam.save', '{"cut off'); assert.equal((await SV.loadLocal()).wk, 5, 'a damaged copy falls back to the other');
db.clear(); await assert.rejects(SV.loadLocal(), /could not be opened/); disk.clear(); assert.equal(await SV.loadLocal(), null);
// Starting again puts the old career aside.
await SV.saveLocal(W); await SV.clearLocal(undefined, JSON.stringify(W)); assert.equal(await SV.loadLocal(), null);
const old = await SV.lastCareer(); assert.deepEqual(SV.peek(old), { year: W.year, name: 'Kerry' }); assert.equal((await SV.importCode(old)).user, 'KER');
assert.equal((await SV.importCode(await SV.exportCode(W))).wk, 5);

// Sound never throws where there is none, whatever the clip or line.
for (const kind of ['strike', 'score', 'wide', 'save', 'turn', 'card', 'say']) for (const side of [0, 1]) SND.clipSound({ kind, kind2: 'goal' }, side);
for (const type of ['ht', 'ft', 'goal', 'two', 'point', 'wide', 'save', 'red', 'sub']) SND.lineSound({ type, side: 1 });
SND.level(0.3); SND.setSound(false); assert.equal(SND.soundOn(), false); SND.setSound(true); assert.equal(disk.get('gaam.sound'), undefined);

// Hints: each thing worth knowing moves from "not tried" to "used" when you use it.
const n = GD.untried(W).length; GD.tapped({ train: 'legs' }); GD.tapped({ act: 'find' }); assert.equal(GD.untried(W).length, n - 2);
assert(!/undefined/.test(GD.helpPage(W))); assert(GD.offer(W) === ''); GD.freshCareer(); W.wk = 1; assert(/tour/.test(GD.offer(W))); GD.setHints(false); assert.equal(GD.hintsOn(), false);
console.log('ok ease: every page, player and county can be found; saves keep two copies and say when they fail');
