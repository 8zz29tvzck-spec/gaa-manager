// County colours on the page, always dark or light enough to read.
export const hexRgb = h => { h = String(h).replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
export const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
export const toHex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
export const readable = (col, bg) => { const to = lum(bg) > 0.4 ? [0, 0, 0] : [255, 255, 255]; let c = col; for (let t = 0.05; t <= 1 && contrast(c, bg) < 4.5; t += 0.05) c = mix(col, to, t); return toHex(c); };
export function theme(t) {
  const st = document.documentElement.style;
  let a = hexRgb(t.colours[0]), b = hexRgb(t.colours[1]);
  if (lum(a) > 0.7 || lum(a) < 0.01) [a, b] = [b, a];
  st.setProperty('--club', toHex(a)); st.setProperty('--club2', toHex(b));
  st.setProperty('--club-on', contrast(a, [255, 255, 255]) >= contrast(a, [21, 24, 20]) ? '#ffffff' : '#151814');
  st.setProperty('--accent-l', readable(a, [241, 239, 234])); st.setProperty('--accent-d', readable(a, [17, 20, 18]));
}
