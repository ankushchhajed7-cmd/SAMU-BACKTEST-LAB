// $100 ka khaata EMA 4h plan jhelega ya nahi? (Ankush, 29 Dec 2026: "$100 का अकाउंट बनाना और उस पर टेस्ट करना ... 1 महीना")
// Niyam wahi jo plan.mjs me (koi setting nahi badli), 0.01 lot, LOCK maana (datasets()).
// Har mahine ki 1 taarikh se naya khaata shuru: (a) 30 din baad kitna, (b) 12 mahine me khaata khatam hua ya nahi.
// Khaata khatam = balance + khula nuksaan <= 0 (trade ke andar ka sabse bura bhaav, SL tak seemit). Margin / stop-out is se PEHLE lagta hai, yaani asli haalat thodi aur buri.
// Chalaana: node research/ema-9-21-50/account100.mjs → account100.json
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { run, prep, datasets, COST } from './bt.mjs';
import { resample, ema, MIN, DAY } from '../grid-30/engine.mjs';
const here = dirname(fileURLToPath(import.meta.url)), r2 = x => Math.round(x * 100) / 100;
const plain = R => ({ n: R.n, t: Float64Array.from(R.t), o: Float64Array.from(R.o), h: Float64Array.from(R.h), l: Float64Array.from(R.l), c: Float64Array.from(R.c) });
const side4h = (H, B1) => { const G = resample(B1, 1440), e = ema(Float64Array.from(G.c), 50), s = new Int8Array(H.n); let j = -1; for (let i = 0; i < H.n; i++) { const ct = H.t[i] + 240 * MIN; while (j + 1 < G.n && G.t[j + 1] + 1440 * MIN <= ct) j++; s[i] = j >= 0 && !isNaN(e[j]) ? Math.sign(G.c[j] - e[j]) : 0; } return s; };
const PLAN = [['OIL-13Y', 'E3A', 'TPSL', 'none'], ['OIL-2Y', 'E3A', 'TPSL', 'none'], ['GOLD', 'E3B', 'TPSL', 'htf'], ['BTC', 'E3A', 'XSL', 'none']];
const DS = Object.fromEntries(datasets().map(d => [d.id, d])), pct = (a, p) => a[Math.min(a.length - 1, Math.floor(a.length * p))];

// trade ke dauraan sabse bura khula nuksaan ($), band hone ke pnl se kam nahi
function worstOpen(H, T, uv, spread) {
  let k = 0;
  return T.map(x => {
    while (k < H.n && H.t[k] < x.t0) k++;
    let w = Math.min(0, x.pnl);
    for (let i = k; i < H.n && H.t[i] + 240 * MIN <= x.t1; i++) { const f = (x.dir === 1 ? H.l[i] - x.e : x.e - H.h[i] - spread) * uv; if (f < w) w = f; }
    return w;
  });
}
const out = [];
for (const [id, rule, exit, filter] of PLAN) {
  const D = DS[id], C = COST[D.inst], H = plain(resample(D.B, 240)), pre = prep(H), side = side4h(H, D.B);
  const T = run(H, pre, side, { rule, exit, filter, uv: C.uv, triple: C.triple, tfMs: 240 * MIN, ...C.main, seed: 0 }).trades;
  const W = worstOpen(H, T, C.uv, C.main.spread), end = H.t[H.n - 1];
  const starts = []; for (let d = new Date(H.t[200]); +d < end; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) if (+d > H.t[200]) starts.push(+d);
  const m1 = [], cnt = []; let bust = {}, full = 0;
  for (const s of starts) if (s + 30 * DAY <= end) { const q = T.filter(x => x.t0 >= s && x.t0 < s + 30 * DAY); m1.push(q.reduce((a, x) => a + x.pnl, 0)); cnt.push(q.length); }
  for (const bal of [100, 200, 300, 500]) {
    let b = 0, n = 0;
    for (const s of starts) if (s + 365 * DAY <= end) { n++; let e = bal; for (let i = 0; i < T.length; i++) { if (T[i].t0 < s || T[i].t0 >= s + 365 * DAY) continue; if (e + W[i] <= 0) { b++; break; } e += T[i].pnl; } }
    bust[bal] = { khatam: b, kul: n, pct: r2(100 * b / n) }; full = n;
  }
  m1.sort((a, b) => a - b); cnt.sort((a, b) => a - b);
  const row = { id, trades: T.length, mahine: m1.length, mahinaPlus: r2(100 * m1.filter(x => x > 0).length / m1.length), m30: { min: r2(m1[0]), p10: r2(pct(m1, .1)), median: r2(pct(m1, .5)), p90: r2(pct(m1, .9)), max: r2(m1[m1.length - 1]) },
    tradePerMahina: { min: cnt[0], median: pct(cnt, .5), max: cnt[cnt.length - 1] }, ekSaalMeKhatam: bust };
  out.push(row); console.log(JSON.stringify(row));
}
writeFileSync(join(here, 'account100.json'), JSON.stringify(out, null, 1));
