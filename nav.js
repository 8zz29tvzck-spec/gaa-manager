// The phone's own back gesture or button steps back inside the game instead of leaving it.
// can(): is there somewhere to go back to? go(): take that step and redraw. One history entry stands for "somewhere inside".
let can = null;
const inside = () => { try { return !!history.state?.gaam; } catch { return true; } };
export function initBack(canGo, go) {
  can = canGo;
  try { history.scrollRestoration = 'manual'; } catch {} // the game puts the page back where it was itself
  addEventListener('popstate', e => { if (e.state?.gaam) return; if (can()) { go(); syncBack(); } });
}
// Call after every redraw.
export function syncBack() { try { if (can?.() && !inside()) history.pushState({ gaam: 1 }, ''); } catch {} }
