// "Roz wali" setting (30m DEMA 5/13/50, 3A, SL 2 ATR + trail 2 ATR, 4h filter) ki mazbooti: padosi EMA, padosi SL/trail, $100 khaata.
// node research/ema-daily/neighbour.mjs → neighbour.json
import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
import { COST, CUT, trainData, loadM1, run, stats, plain, MA, signals, htfSide } from './bt.mjs'; import { resample, atr, MIN, DAY } from '../grid-30/engine.mjs';
const here = dirname(fileURLToPath(import.meta.url)), out = {}, r2 = x => Math.round(x * 100) / 100;
const go = (B, C, { tf = 30, set = [5, 13, 50], type = 'DEMA', rule = '3A', E = { sl: 2, tr: 2 }, htf = 240, from = -Infinity, spread } = {}) => { const H = plain(resample(B, tf)), A = atr(H, 14), S = signals({ a: MA[type](H.c, set[0]), b: MA[type](H.c, set[1]), d: MA[type](H.c, set[2]), c: H.c, n: H.n }, rule); return run(H, S, A, htf ? htfSide(H, tf * MIN, B, htf) : null, E, C, { ms: tf * MIN, from, spread: spread ?? C.spread }); };
for (const sym of Object.keys(COST)) {
  const C = COST[sym], B1 = trainData[sym](), B2 = loadM1(sym), a0 = B1.t[0], a1 = B1.t[B1.n - 1], b1 = B2.t[B2.n - 1];
  const both = q => { const x = stats(go(B1, C, q), a0, a1, C.days), y = stats(go(B2, C, { ...q, from: CUT }), CUT, b1, C.days); return { p: x, s: y }; }, base = both({});
  let n = 0, p = 0, s = 0, b = 0; for (const f of [4, 5, 6, 7]) for (const m of [11, 13, 15, 17]) for (const l of [40, 50, 60]) { const r = both({ set: [f, m, l] }); n++; if (r.p.net > 0) p++; if (r.s.net > 0) s++; if (r.p.net > 0 && r.s.net > 0) b++; }
  let n2 = 0, b2 = 0; for (const sl of [1.5, 2, 2.5]) for (const tr of [1.5, 2, 2.5]) { const r = both({ E: { sl, tr } }); n2++; if (r.p.net > 0 && r.s.net > 0) b2++; }
  const T = [...go(B1, C), ...go(B2, C, { from: CUT })].sort((x, y) => x.t0 - y.t0), years = {}; for (const x of T) { const y = new Date(x.t0).getUTCFullYear(); years[y] = r2((years[y] || 0) + x.pnl); }
  const acc = {}; for (const bal of [100, 200, 300]) { let k = 0, z = 0, m = []; for (let d = new Date(a0); +d + 91 * DAY < b1; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) { k++; let e = bal, dead = false; for (const x of T) if (x.t0 >= +d && x.t0 < +d + 91 * DAY) { e += x.pnl; if (e <= 0) { dead = true; break; } } if (dead) z++; m.push(e - bal); } acc[bal] = { shuru: k, khatam3mahine: z }; }
  const mo = []; for (let d = new Date(a0); +d + 30 * DAY < b1; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) mo.push(T.filter(x => x.t0 >= +d && x.t0 < +d + 30 * DAY).reduce((a, x) => a + x.pnl, 0)); mo.sort((x, y) => x - y);
  out[sym] = { base: { pehle: base.p, six: base.s, dbl: { pehle: stats(go(B1, C, { spread: C.spread * 2 }), a0, a1, C.days).net, six: stats(go(B2, C, { spread: C.spread * 2, from: CUT }), CUT, b1, C.days).net } }, padosiEMA: { n, pehlePlus: p, sixPlus: s, donoPlus: b }, padosiSL: { n: n2, donoPlus: b2 }, years, khaata: acc, mahina: { n: mo.length, plus: mo.filter(x => x > 0).length, bura10: r2(mo[Math.floor(mo.length * .1)]), aam: r2(mo[Math.floor(mo.length / 2)]), achha10: r2(mo[Math.floor(mo.length * .9)]), sabseBura: r2(mo[0]) } };
  console.log(sym, JSON.stringify(out[sym]));
}
writeFileSync(join(here, 'neighbour.json'), JSON.stringify(out, null, 1));
