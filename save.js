// Saving W: local storage, plus an export code that can be pasted into another browser.
import { CONFIG, applySport } from './config.js?v=20261224125137';
import { PANELS } from './data/panels.js?v=20261224125137';
import { ensureUniverse } from './universe.js?v=20261224125137';
import { resetIds } from './gen.js?v=20261224125137';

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
export function saveLocal(W, key = KEY) { try { localStorage.setItem(key, pack(W)); return true; } catch { return false; } }
export function loadLocal(key = KEY) { try { const s = localStorage.getItem(key); return s ? unpack(s) : null; } catch { return null; } }
export function clearLocal() { try { localStorage.removeItem(KEY); } catch {} }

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
