// Saving W: two copies in this browser, plus a backup file or code that opens anywhere.
import { CONFIG, applySport } from './config.js?v=20261224170757';
import { PANELS } from './data/panels.js?v=20261224170757';
import { ensureUniverse } from './universe.js?v=20261224170757';
import { resetIds } from './gen.js?v=20261224170757';

const KEY = 'gaam.save';

export function pack(W) { return JSON.stringify(W); }
export function unpack(s) {
  const W = JSON.parse(s);
  if (!W || !W.teams || !W.players) throw new Error('Not a GAA Manager save');
  migrate(W);
  // The id counter must sit above every player in the save, or the next youngsters would overwrite real players.
  W.pid = Math.max(W.pid || 1, ...Object.keys(W.players).map(k => +k + 1).filter(n => n < 900000)); // the ids above belong to a player career (procore.js)
  resetIds(W.pid);
  return W;
}
// Older saves are brought up to date here, keyed by the e version field.
function migrate(W) {
  W.e = W.e || 1;
  if (W.auto === undefined) W.auto = true;
  // Stage a saves have only generated players.
  if (W.e < 2) for (const id in W.players) if (!W.players[id].real) W.players[id].gen = true;
  // Stage b saves are football; give their real players the clubs found in the stage c check.
  if (W.e < 3) {
    W.sport = 'football';
    for (const id in W.players) { const p = W.players[id]; const c = p.real && PANELS[p.cty]?.clubs?.[p.n]; if (c) p.club = c; }
  }
  applySport(W.sport);
  // Version 4: football careers get rival managers, a chair, a journalist and a story. Hurling careers play on as they were.
  if (W.sport !== 'hurling') ensureUniverse(W);
  W.e = CONFIG.version;
}

export const PRO_KEY = 'gaam.pro'; // the player career has its own save
// ---------- this browser ----------
// Two copies: localStorage is small but writes at once, even as the page closes; the browser's database has plenty of room.
// Either one is enough. The newest one that opens wins on load.
let idb = null;
function openDb() {
  if (!idb) idb = new Promise((yes, no) => {
    const q = indexedDB.open('gaam', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('saves');
    q.onsuccess = () => { q.result.onclose = q.result.onversionchange = () => { q.result.close(); idb = null; }; yes(q.result); };
    q.onerror = () => no(q.error); q.onblocked = () => no(new Error('blocked'));
  }).catch(e => { idb = null; throw e; });
  return idb;
}
async function dbDo(mode, fn) {
  const db = await openDb();
  return new Promise((yes, no) => { const t = db.transaction('saves', mode), q = fn(t.objectStore('saves')); t.oncomplete = () => yes(q.result); t.onerror = t.onabort = () => no(t.error); });
}
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('storage timed out')), ms))]);
let queue = Promise.resolve(true);
const put = (key, txt) => (queue = queue.then(() => within(dbDo('readwrite', o => o.put(txt, key)), 8000)).then(() => true, () => false));
// What the last save did, for the warning on every page. at: when it worked. two: both copies were written.
export const state = { bad: false, at: 0, two: false };
let turn = 0;
// Resolves true when at least one copy was written. The localStorage copy is written before this returns.
export function saveLocal(W, key = KEY) {
  const txt = JSON.stringify({ ...W, savedAt: Date.now() }), n = ++turn; let quick = false;
  try { localStorage.setItem(key, txt); quick = true; } catch {}
  return put(key, txt).then(ok => {
    if (n === turn) Object.assign(state, { bad: !ok && !quick, two: ok && quick }, ok || quick ? { at: Date.now() } : {});
    return ok || quick;
  });
}
const opens = t => { try { return t ? unpack(t) : null; } catch { return null; } };
export async function loadLocal(key = KEY) {
  let a = null, b = null;
  try { a = localStorage.getItem(key); } catch {}
  try { b = await within(dbDo('readonly', o => o.get(key)), a ? 2000 : 5000); } catch {}
  const at = t => +(/"savedAt":(\d+)}$/.exec(t || '')?.[1] || 0), [x, y] = at(b) > at(a) ? [b, a] : [a, b];
  const W = opens(x) || (y !== x ? opens(y) : null);
  if (W) { state.at = W.savedAt || 0; delete W.savedAt; }
  else if (x || y) throw new Error('A saved career was found, but it could not be opened.');
  return W;
}
// Starting again replaces your career, so the old one is put aside first. It can be brought back until the next one is.
export const OLD = '.old';
export async function clearLocal(key = KEY, was = null) {
  let t = was; try { t = t || localStorage.getItem(key); localStorage.removeItem(key); } catch {}
  if (t) put(key + OLD, t);
  queue = queue.then(() => within(dbDo('readwrite', o => o.delete(key)), 8000)).then(() => true, () => false);
  return queue;
}
export async function lastCareer(key = KEY) { try { return (await within(dbDo('readonly', o => o.get(key + OLD)), 3000)) || null; } catch { return null; } }
export const peek = t => { try { const W = JSON.parse(t); return { year: W.year, name: W.pro ? W.players[900001]?.n : W.teams[W.user]?.name }; } catch { return null; } };
// Ask the browser not to clear the career when space runs low. It decides; true means it agreed.
export async function keepSafe() {
  try { const s = navigator.storage; if (!s?.persist) return false; return (await s.persisted()) || (await s.persist()); } catch { return false; }
}
// A backup file you keep yourself. True once it has left the game: shared to Files or a message, or downloaded.
// text: from exportCode, made ready beforehand, because a phone only opens its share sheet straight after a tap.
export async function backupFile(text, name) {
  const file = new File([text], name, { type: 'text/plain' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
// Phone browsers keep a Home Screen copy of a game apart from the one in the browser, and clear unused browser pages sooner.
export const onPhone = () => /iPhone|iPad|Android/.test(navigator.userAgent), installed = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

// Gzip export string where the browser supports it ("gz:" prefix), plain base64 otherwise.
export async function exportCode(W) {
  const data = new TextEncoder().encode(pack(W));
  if (typeof CompressionStream !== 'undefined') {
    const out = await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    return 'gz:' + b64(new Uint8Array(out));
  }
  return 'js:' + b64(data);
}
export async function importCode(code) {
  code = code.trim();
  if (code.startsWith('gz:')) {
    const buf = await new Response(new Blob([unb64(code.slice(3))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return unpack(new TextDecoder().decode(buf));
  }
  if (code.startsWith('js:')) return unpack(new TextDecoder().decode(unb64(code.slice(3))));
  return unpack(code);
}
