// ABC LEVEL — alag code (Node, GRID 30 ka saaf data loader) se MAIN setting dobara; bt.py ki trades-*.csv se milaan
// Chalana: node research/abc-level/check.mjs
import { readFileSync } from 'node:fs';
import { loadBars } from '../grid-30/engine.mjs';
const dir = new URL('.', import.meta.url).pathname, MIN = 60000;
function run(sym, spread, swS, triple, usd, k = 3, tfMin = 15, minRR = 1.5) {
  const B = loadBars(sym), ms = tfMin * MIN, f = [];
  for (let i = 0; i < B.n; i++) { const s = Math.floor(B.t[i] / ms) * ms, q = f[f.length - 1]; if (!q || q.t !== s) f.push({ t: s, o: B.o[i], h: B.h[i], l: B.l[i], c: B.c[i] }); else { q.h = Math.max(q.h, B.h[i]); q.l = Math.min(q.l, B.l[i]); q.c = B.c[i]; } }
  let a = 0; f.forEach((x, i) => { const p = i ? f[i - 1].c : x.c, tr = Math.max(x.h - x.l, Math.abs(x.h - p), Math.abs(x.l - p)); if (i < 14) { a += tr / 14; x.atr = i === 13 ? a : NaN; } else { a = (a * 13 + tr) / 14; x.atr = a; } });
  const piv = [], out = []; let from = 13, dir = 0, busy = -1, m1 = 0;
  for (let i = 14; i < f.length; i++) { // chhor har baar khidki se dobara dhoondha (bt.py ka chalta-hisaab nahi)
    let H = -Infinity, L = Infinity, hi = -1, li = -1; for (let j = from; j <= i; j++) { if (f[j].h > H) { H = f[j].h; hi = j; } if (f[j].l < L) { L = f[j].l; li = j; } }
    const th = k * f[i].atr; let P = null;
    if (dir >= 0 && H - f[i].c >= th) P = { i: hi, p: H, d: 1 }; else if (dir <= 0 && f[i].c - L >= th) P = { i: li, p: L, d: -1 };
    if (!P) continue; piv.push(P); dir = -P.d; from = P.i < i ? P.i + 1 : i;
    if (piv.length < 3) continue; const [A, Bb, C] = piv.slice(-3).map((x) => x.p), dr = P.d === -1 ? 1 : -1; if ((C - A) * dr <= 0) continue;
    const tc = f[i].t + ms; if (tc < busy) continue; while (m1 < B.n && B.t[m1] < tc) m1++; if (m1 >= B.n) break;
    const D = Bb * C / A, ask = dr === 1 ? spread : 0, ep = B.o[m1] + ask, sl = C - dr * 0.1 * f[i].atr, risk = (ep - sl) * dr, gain = (D - ep) * dr; if (!(risk > 0 && gain > 0) || gain / risk < minRR) continue;
    const end = tc + 480 * ms; let j = m1, ex = null, why = 'TIME'; const add = dr === -1 ? spread : 0;
    for (; j < B.n && B.t[j] <= end; j++) { const o = B.o[j] + add, worst = (dr === 1 ? B.l[j] : B.h[j]) + add, best = (dr === 1 ? B.h[j] : B.l[j]) + add; if ((worst - sl) * dr <= 0) { ex = j > m1 && (o - sl) * dr < 0 ? o : sl; why = 'SL'; break; } if ((best - D) * dr >= 0) { ex = D; why = 'TP'; break; } }
    if (ex === null) { j--; ex = B.c[j] + add; }
    const tx = B.t[j] + MIN; let sw = 0; if (dr === -1 && swS) for (let r = Math.floor(B.t[m1] / 864e5) * 864e5 + 22 * 36e5; r <= tx; r += 864e5) { if (r <= B.t[m1]) continue; const wd = new Date(r).getUTCDay(); sw += wd === 0 || wd === 6 ? 0 : wd === triple ? 3 : 1; }
    out.push({ t: B.t[m1], dr, D, ep, sl, ex, why, usd: ((ex - ep) * dr + sw * swS) * usd, R: ((ex - ep) * dr + sw * swS) / risk }); busy = tx;
  }
  return out;
}
let bad = 0;
for (const [sym, name, ...a] of [['XAUUSD', 'GOLD', 0.25, 0, 3, 1], ['USOIL', 'OIL', 0.014, -0.0449, 5, 10]]) {
  const T = run(sym, ...a), csv = readFileSync(`${dir}trades-${name}.csv`, 'utf8').trim().split('\n').slice(1).map((x) => x.split(','));
  let diff = 0; for (let i = 0; i < Math.max(T.length, csv.length); i++) { const x = T[i], y = csv[i]; if (!x || !y || new Date(x.t).toISOString().slice(0, 19).replace('T', ' ') !== y[0] || (x.dr === 1 ? 'BUY' : 'SELL') !== y[2] || x.why !== y[11] || Math.abs(x.usd - +y[13]) > 0.011) { if (diff++ < 3) console.log('FARK', i, x && new Date(x.t).toISOString(), x, y); } }
  bad += diff; console.log(`${name}: Node ${T.length} trade $${T.reduce((s, x) => s + x.usd, 0).toFixed(2)} avgR ${(T.reduce((s, x) => s + x.R, 0) / T.length).toFixed(3)} · Python ${csv.length} trade $${csv.reduce((s, y) => s + +y[13], 0).toFixed(2)} · fark ${diff} -> ${diff ? 'FAIL' : 'PASS'}`);
}
process.exit(bad ? 1 : 0);
