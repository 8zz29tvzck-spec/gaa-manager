// Seeded RNG. Same seed => same world, same match.
export function hash(...parts) {
  let h = 2166136261 >>> 0;
  for (const c of parts.join('|')) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}
export function rng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hash(seed);
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: arr => arr[Math.floor(next() * arr.length)],
    chance: p => next() < p,
    normal: (mean = 0, sd = 1) => {
      const u = 1 - next(), v = next();
      return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },
    weighted: pairs => { // [[item, weight], ...]
      const tot = pairs.reduce((s, p) => s + p[1], 0);
      let x = next() * tot;
      for (const [it, w] of pairs) if ((x -= w) < 0) return it;
      return pairs[pairs.length - 1][0];
    },
    fork: label => rng(hash(a, label)),
  };
  return r;
}
