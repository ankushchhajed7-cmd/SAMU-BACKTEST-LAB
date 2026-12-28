// Plan wali setting ka trade-vaar hisaab: SL ka $ size, jeet / haar ausat, lagaatar haar, trade kitni der, mahine me kitne.
// Chalaana: node research/ema-9-21-50/plan.mjs → plan.json
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { run, prep, stats, datasets, COST } from './bt.mjs';
import { resample, ema, MIN, DAY } from '../grid-30/engine.mjs';
const here = dirname(fileURLToPath(import.meta.url)), r2 = x => Math.round(x * 100) / 100;
const plain = R => ({ n: R.n, t: Float64Array.from(R.t), o: Float64Array.from(R.o), h: Float64Array.from(R.h), l: Float64Array.from(R.l), c: Float64Array.from(R.c) });
const side4h = (H, B1) => { const G = resample(B1, 1440), e = ema(Float64Array.from(G.c), 50), s = new Int8Array(H.n); let j = -1; for (let i = 0; i < H.n; i++) { const ct = H.t[i] + 240 * MIN; while (j + 1 < G.n && G.t[j + 1] + 1440 * MIN <= ct) j++; s[i] = j >= 0 && !isNaN(e[j]) ? Math.sign(G.c[j] - e[j]) : 0; } return s; };
const PLAN = [['OIL-13Y', 'E3A', 'TPSL', 'none'], ['OIL-2Y', 'E3A', 'TPSL', 'none'], ['GOLD', 'E3B', 'TPSL', 'htf'], ['BTC', 'E3A', 'XSL', 'none']];
const DS = Object.fromEntries(datasets().map(d => [d.id, d])), out = [];
for (const [id, rule, exit, filter] of PLAN) {
  const D = DS[id], C = COST[D.inst], H = plain(resample(D.B, 240)), pre = prep(H), side = side4h(H, D.B);
  const res = run(H, pre, side, { rule, exit, filter, uv: C.uv, triple: C.triple, tfMs: 240 * MIN, ...C.main, seed: 0 }), T = res.trades;
  const st = stats(res, H.t[0], H.t[H.n - 1]), w = T.filter(x => x.pnl > 0), L = T.filter(x => x.pnl <= 0);
  let run0 = 0, maxRun = 0; for (const x of T) { run0 = x.pnl <= 0 ? run0 + 1 : 0; maxRun = Math.max(maxRun, run0); }
  const last2 = H.t[H.n - 1] - 730 * DAY, at = []; for (let i = 0; i < H.n; i++) if (H.t[i] >= last2 && !isNaN(pre.atr[i])) at.push(pre.atr[i] * C.uv); at.sort((a, b) => a - b);
  const row = { id, rule, exit, filter, n: st.n, net: st.net, dd: st.dd, win: st.win, perMonth: r2(st.n / ((H.t[H.n - 1] - H.t[0]) / DAY / 30.44)),
    avgWin: r2(w.reduce((a, x) => a + x.pnl, 0) / w.length), avgLoss: r2(L.reduce((a, x) => a + x.pnl, 0) / L.length), worst: r2(Math.min(...T.map(x => x.pnl))),
    maxLossRun: maxRun, holdH: r2(T.reduce((a, x) => a + (x.t1 - x.t0), 0) / T.length / 3600000), atrUsdMedian2y: r2(at[Math.floor(at.length / 2)]), slUsdMedian2y: r2(at[Math.floor(at.length / 2)] * (exit === 'TPSL' ? 1.5 : 2)), years: st.years };
  out.push(row); console.log(JSON.stringify(row));
}
writeFileSync(join(here, 'plan.json'), JSON.stringify(out, null, 1));
