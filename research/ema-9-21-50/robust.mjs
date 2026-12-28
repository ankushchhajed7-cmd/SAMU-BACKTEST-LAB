// Pakki jaanch: chune hue setting ke (1) BUY / SELL alag, (2) padosi EMA (fast 7–11, slow 18–26, trend 40–60), (3) dono oil data.
// Chalaana: node research/ema-9-21-50/robust.mjs  → robust.json
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { run, prep, stats, datasets, COST } from './bt.mjs';
import { resample, ema, MIN } from '../grid-30/engine.mjs';
const here = dirname(fileURLToPath(import.meta.url));
const plain = R => ({ n: R.n, t: Float64Array.from(R.t), o: Float64Array.from(R.o), h: Float64Array.from(R.h), l: Float64Array.from(R.l), c: Float64Array.from(R.c) });
const HTF = { 5: 60, 15: 240, 60: 240, 240: 1440, 1440: 1440 };
function htfSide(H, tf, B1) {
  const htf = HTF[tf], side = new Int8Array(H.n);
  if (tf >= 1440) { const e = ema(H.c, 200); for (let i = 0; i < H.n; i++) side[i] = isNaN(e[i]) ? 0 : Math.sign(H.c[i] - e[i]); return side; }
  const G = resample(B1, htf), e = ema(Float64Array.from(G.c), 50); let j = -1;
  for (let i = 0; i < H.n; i++) { const ct = H.t[i] + tf * MIN; while (j + 1 < G.n && G.t[j + 1] + htf * MIN <= ct) j++; side[i] = j >= 0 && !isNaN(e[j]) ? Math.sign(G.c[j] - e[j]) : 0; }
  return side;
}
// [data, tf, rule, exit, filter]
const PICK = [
  ['OIL-13Y', 240, 'E3A', 'TPSL', 'none'], ['OIL-2Y', 240, 'E3A', 'TPSL', 'none'],
  ['OIL-13Y', 240, 'E3A', 'X', 'htf'], ['OIL-2Y', 240, 'E3A', 'X', 'htf'],
  ['OIL-13Y', 60, 'E3A', 'X', 'htf'], ['OIL-2Y', 60, 'E3A', 'X', 'htf'],
  ['OIL-13Y', 60, 'E3A', 'TRAIL', 'htf'], ['OIL-2Y', 60, 'E3A', 'TRAIL', 'htf'],
  ['OIL-2Y', 60, 'E3A', 'X', 'none'], ['OIL-13Y', 60, 'E3A', 'X', 'none'],
  ['GOLD', 240, 'E2', 'X', 'none'], ['GOLD', 240, 'E3A', 'X', 'htf'], ['GOLD', 240, 'E3B', 'TPSL', 'htf'], ['GOLD', 240, 'E3B', 'TRAIL', 'htf'], ['GOLD', 60, 'E3B', 'XSL', 'htf'],
  ['BTC', 240, 'E3A', 'XSL', 'none'], ['BTC', 240, 'E3A', 'X', 'none'], ['BTC', 1440, 'E2', 'XSL', 'none'], ['BTC', 1440, 'E2', 'TRAIL', 'none'],
];
const DS = Object.fromEntries(datasets().map(d => [d.id, d])), cacheH = new Map(), out = [];
const r2 = x => Math.round(x * 100) / 100;
for (const [ds, tf, rule, exit, filter] of PICK) {
  const D = DS[ds], C = COST[D.inst], key = ds + tf;
  if (!cacheH.has(key)) { const H = (D.base && tf === D.base) ? D.B : plain(resample(D.B, tf)); cacheH.set(key, { H, side: htfSide(H, tf, D.B) }); }
  const { H, side } = cacheH.get(key), t0 = H.t[0], t1 = H.t[H.n - 1];
  const P = { rule, exit, filter, uv: C.uv, triple: C.triple, tfMs: tf * MIN, ...C.main, seed: 0 };
  const base = run(H, prep(H), side, P), st = stats(base, t0, t1);
  const buy = base.trades.filter(x => x.dir === 1), sell = base.trades.filter(x => x.dir === -1);
  const sum = a => r2(a.reduce((s, x) => s + x.pnl, 0));
  const nb = [];
  for (const f of [7, 8, 9, 10, 11]) for (const s of [18, 21, 24, 26]) for (const m of (rule === 'E2' ? [50] : [40, 50, 60])) {
    if (f === 9 && s === 21 && m === 50) continue;
    const r = stats(run(H, prep(H, f, s, m), side, P), t0, t1); nb.push({ f, s, m, net: r.net, parts: r.parts });
  }
  const plus = nb.filter(x => x.net > 0).length, allParts = nb.filter(x => x.parts.every(p => p > 0)).length;
  const row = { ds, tf, rule, exit, filter, net: st.net, n: st.n, dd: st.dd, win: st.win, parts: st.parts, years: st.years, buy: { n: buy.length, net: sum(buy) }, sell: { n: sell.length, net: sum(sell) },
    nb: { total: nb.length, plus, allParts, min: Math.min(...nb.map(x => x.net)), median: nb.map(x => x.net).sort((a, b) => a - b)[Math.floor(nb.length / 2)] } };
  out.push(row);
  console.log(`${ds} ${tf} ${rule} ${exit} ${filter}: net ${st.net} n ${st.n} dd ${st.dd} | BUY ${row.buy.n} ${row.buy.net} SELL ${row.sell.n} ${row.sell.net} | padosi plus ${plus}/${nb.length}, teeno hisse plus ${allParts}, min ${row.nb.min} med ${row.nb.median} | yrs ${JSON.stringify(st.years)}`);
}
writeFileSync(join(here, 'robust.json'), JSON.stringify(out, null, 1));
