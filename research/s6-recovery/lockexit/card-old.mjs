// Ankush (23 Dec 8:47 PM): 46 sahi trade SAMU FX PRIME ke PURANE 5m card se liye (4/4 ek disha + confidence > 75%).
// Wahi card (ideas20/engine.mjs me app ka pressure5 copy) teesre trade ki entry ke roop me. Order flow purane data me nahi.
// node research/s6-recovery/lockexit/card-old.mjs
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { load, indicators } from '../ideas20/engine.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const D = load(path.join(HERE, '..', 'data'), '2025-01-01_2026-12-22'); const I = indicators(D); const n = D.n;
const W12 = Date.UTC(2026, 8, 28);
function touch(i, d, s, tp, sl) { const c = D.c[i], e = d > 0 ? c + s : c;
  for (let q = i + 1; q < Math.min(n, i + 7200); q++) { if (!D.mv[q]) continue; const h = D.h[q], l = D.l[q];
    const adv = d > 0 ? l - e : e - (h + s), fav = d > 0 ? h - e : e - (l + s); if (adv <= -sl) return -1; if (fav >= tp) return 1; } return 0; }
function locks(dir, s) { const out = []; let i = 0;
  while (i < n) { if (D.t[i] % 36e5 !== 0 || !D.mv[i]) { i++; continue; }
    const e = dir > 0 ? D.o[i] + s : D.o[i]; let peak = 0, done = false;
    for (let q = i; q < n; q++) { if (!D.mv[q]) continue; const h = D.h[q], l = D.l[q];
      const adv = dir > 0 ? (l - e) * 10 : (e - (h + s)) * 10, fav = dir > 0 ? (h - e) * 10 : (e - (l + s)) * 10;
      const stp = peak >= 0.35 ? 0.25 + Math.floor((peak - 0.35) / 0.1 + 1e-9) * 0.1 : null;
      if (stp !== null && adv <= stp) { i = q + 1; done = true; break; }
      if (adv <= -2) { out.push(q); i = q + 360; done = true; break; }
      peak = Math.max(peak, fav); }
    if (!done) break; }
  return out; }
const RULES = {
  'C1 purana card: 4/4 + confidence >= 75': i => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) if (D.mv[q] && I.agree[q] && I.conf[q] >= 75) return { i: q, d: I.agree[q] }; return null; },
  'C2 purana card + RSI 5m 50-70 (BUY) / 30-50 (SELL)': i => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) { if (!D.mv[q] || !I.agree[q] || I.conf[q] < 75) continue; const r = I.r5[I.k5[q]], d = I.agree[q]; if (d > 0 ? r >= 50 && r <= 70 : r >= 30 && r <= 50) return { i: q, d }; } return null; },
  'C3 purana card: 4/4 + confidence >= 85': i => { for (let q = i + 1; q < Math.min(n, i + 1440); q++) if (D.mv[q] && I.agree[q] && I.conf[q] >= 85) return { i: q, d: I.agree[q] }; return null; },
};
const PLANS = [[0.010, 1, 0.10], [0.010, 2, 0.10], [0.020, 1, 0.20], [0.020, 2, 0.20], [0.025, 1, 0.25], [0.025, 2, 0.25], [0.314, 2, 3.14], [0.314, 3, 3.14]];
const res = [];
for (const s of [0.014, 0.03]) { const L = [...locks(1, s).map(q => q), ...locks(-1, s).map(q => q)];
  for (const [name, fn] of Object.entries(RULES)) for (const [tp, sl$, win$] of PLANS) {
    let N = 0, W = 0, Lo = 0, n12 = 0, w12 = 0, l12 = 0;
    for (const q of L) { const en = fn(q); if (!en) continue; const o = touch(en.i, en.d, s, tp, sl$ / 10); N++; if (o > 0) W++; else if (o < 0) Lo++; if (D.t[q] >= W12) { n12++; if (o > 0) w12++; else if (o < 0) l12++; } }
    res.push({ s, rule: name, tp$: win$, sl$, N, winPct: +(100 * W / N).toFixed(1), needPct: +(100 * sl$ / (sl$ + win$)).toFixed(1), ev: +((W * win$ - Lo * sl$) / N).toFixed(2), w12Pct: n12 ? +(100 * w12 / n12).toFixed(1) : 0, ev12: n12 ? +((w12 * win$ - l12 * sl$) / n12).toFixed(2) : 0, n12 });
  } }
fs.writeFileSync(path.join(HERE, 'card-old.json'), JSON.stringify(res, null, 1));
for (const x of res) console.log([x.s, x.rule.padEnd(50), 'TP$' + x.tp$, 'SL$' + x.sl$, 'N' + x.N, 'sahi ' + x.winPct + '%', 'chahiye ' + x.needPct + '%', 'har trade $' + x.ev, '| 12w ' + x.w12Pct + '% $' + x.ev12].join(' '));
