// Player development each year: growth towards potential when young, decline after thirty.
import { ATTRS, ratingFor } from './gen.js?v=20261224140132';

export function developPlayer(r, p, k23 = 1) {
  const now = ratingFor(p);
  let delta;
  if (p.age <= 23) delta = Math.max(0, (p.pot - now) * r.next() * 0.45) * k23 + r.normal(0.5, 1);
  else if (p.age <= 29) delta = Math.max(-1, (p.pot - now) * 0.25) + r.normal(0, 1.2);
  else delta = -r.next() * (p.age - 28) * 0.9 + r.normal(0, 1);
  for (const k of ATTRS) {
    let d = delta * (0.6 + r.next() * 0.8);
    if (p.age > 29 && (k === 'pace' || k === 'stamina')) d -= r.next() * 1.5;
    p.a[k] = Math.max(1, Math.min(99, Math.round(p.a[k] + d)));
  }
}
