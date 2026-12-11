// AVS MAGIC — video (11 Dec 2026) me dikhe ASLI trades ka jaanch, asli gold data par.
// Levels video ke labels se padhe (OANDA XAUUSD M5, chart time = IST). Signal bar = jiska close ≈ ENTRY.
// Price: Dukascopy M1 bid + OFF (OANDA ≈ bid + ~0.2; A ka 16:30 close 3767.42 vs ENTRY 3767.435).
// Target T_k = ENTRY ± k·R (R = |ENTRY − SL|), touch par hit. Ek M1 me SL aur T dono → pehle SL.
// Usage: node research/avs-magic/video-trades.mjs
import path from 'path';
import { loadDukascopy } from '../auto-lab-fx/engine.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const OFF = +(process.env.OFF || 0.2);
export const TRADES = [   // [naam, side, signal bar (IST), SL, ENTRY]  — K ka nateeja video me nahi (video khatam)
  ['A', -1, '2026-11-18T16:30', 3774.770, 3767.435],
  ['B', -1, '2026-11-18T18:05', 3767.430, 3756.530],
  ['C', 1, '2026-11-18T19:00', 3769.830, 3778.745],
  ['D', -1, '2026-11-18T20:30', 3770.310, 3761.595],
  ['E', -1, '2026-11-18T23:15', 3743.640, 3736.320],
  ['F', 1, '2026-11-19T04:45', 3730.205, 3735.830],
  ['G', -1, '2026-11-19T07:00', 3750.785, 3740.515],
  ['H', -1, '2026-11-19T08:00', 3749.345, 3742.900],
  ['I', 1, '2026-11-19T10:35', 3720.545, 3733.155],
  ['J', -1, '2026-11-19T12:15', 3734.380, 3731.530],
];

export function score(m, OFF = 0.2) {
  const idx = t => { let lo = 0, hi = m.t.length - 1; while (lo < hi) { const md = (lo + hi) >> 1; if (m.t[md] < t) lo = md + 1; else hi = md; } return lo; };
  return TRADES.map(([n, s, tm, sl, en]) => {
    const R = Math.abs(en - sl), t0 = Date.parse(tm + 'Z') / 1000 - 19800 + 300;
    let best = 0, end = 'OPEN';
    for (let j = idx(t0); j < m.t.length && m.t[j] < t0 + 24 * 3600; j++) {
      const h = m.h[j] + OFF, l = m.l[j] + OFF;
      if (s < 0 ? h >= sl : l <= sl) { end = 'SL'; break; }
      best = Math.max(best, s < 0 ? (en - l) / R : (h - en) / R);
      if (best >= 5) { end = 'T5'; break; }
    }
    const k = Math.min(5, Math.floor(best));
    // exit plan: T1 / T2 / T3 poora, SCALE = ⅓ T1 + ⅓ T2 + ⅓ T3, T1 ke baad SL = entry
    const fix = x => (k >= x ? x : -1);
    const scale = k === 0 ? -1 : ([1, 2, 3].reduce((a, x) => a + (k >= x ? x : 0), 0)) / 3;
    return { n, side: s > 0 ? 'BUY' : 'SELL', tm, en, sl, R: +R.toFixed(2), maxR: +best.toFixed(2), hitT: k, end, T1: fix(1), T2: fix(2), T3: fix(3), SCALE: +scale.toFixed(2) };
  });
}

if (process.argv[1] && process.argv[1].endsWith('video-trades.mjs')) {
  const m = loadDukascopy(path.join(HERE, '../../data/dukascopy'), [2026]).m1;
  const rows = score(m, OFF);
  for (const r of rows) console.log(`${r.n} ${r.side.padEnd(4)} ${r.tm.slice(5).replace('T', ' ')} E ${r.en} SL ${r.sl} R ${r.R} | SL se pehle max ${r.maxR}R (T${r.hitT}) | ${r.end}`);
  const sum = k => rows.reduce((a, r) => a + r[k], 0).toFixed(2);
  console.log(`T1 touch: ${rows.filter(r => r.hitT >= 1).length}/${rows.length} · net R: T1 ${sum('T1')} · T2 ${sum('T2')} · T3 ${sum('T3')} · SCALE ${sum('SCALE')}`);
}
