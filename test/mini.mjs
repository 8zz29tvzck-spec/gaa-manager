// Mini games: the rules are pure, so check that good swipes score, bad ones don't, and neither game is trivial.
import { strike, shot, frees } from '../mini.js'; import { rng } from '../rng.js';
const ok = (c, m) => { if (!c) throw new Error(m); }, r = rng('mini'), w = () => r.next() * 2 - 1;
const play = (skill) => { let f = 0, s = 0; const N = 300; for (let n = 0; n < N; n++) { frees(n).forEach(k => { const need = (0.85 * k.d * k.d / (0.85 * k.d - 3.4) - 18) / 82; f += strike(k, -k.wind * (k.d / 45) ** 2 * 0.9 * skill + r.normal(0, 3 * (1 - skill)), Math.min(1, need + 0.05 + r.normal(0, 0.1 * (1 - skill))), w()).pts; }); for (let i = 0; i < 10; i++) s += shot(i, (r.chance(0.5) ? 1 : -1) * (0.8 * skill + r.normal(0, 0.35 * (1 - skill))), 0.45, 0.8, w(), r.next()).pts; } return [f / N, s / N]; };
const good = play(0.95), mid = play(0.6), poor = play(0.1); console.log('frees/10, goals/30: good', good, 'middling', mid, 'poor', poor);
ok(good[0] > 7.5 && poor[0] < 5.5 && good[1] > 17 && poor[1] < 12, 'difficulty out of range'); ok(strike({ d: 60, wind: 0 }, 0, 0.2).hit === 'short', 'short'); console.log('mini OK');
