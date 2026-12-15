// LONG-HOLD GOLD — saare variants chalao (Dukascopy M1 2021 -> 4 Dec 2026 + Alpha Vantage D1 close 2012 -> 2026)
// Usage: node research/long-hold-gold/run.mjs > research/long-hold-gold/result.txt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadM1, dailyFromM1, run, line, loadDailyClose, closeToBars } from './bt.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const M = loadM1();
const D = dailyFromM1(M);
console.log(`DATA Dukascopy M1: ${M.n} bar, ${new Date(M.t[0] * 1000).toISOString()} -> ${new Date(M.t[M.n - 1] * 1000).toISOString()}, D1 ${D.length}`);

const grid = [];
for (const tp of [100, 50]) {
  for (const mode of ['MR', 'MRT']) for (const k of [1, 1.5, 2]) for (const a of [0, 0.5, 1]) grid.push({ mode, k, a, tp });
  for (const a of [0, 0.5, 1]) grid.push({ mode: 'TR', a, tp });
  grid.push({ mode: 'RND', tp });
}
const out = [];
for (const swap of [0, 0.5]) {
  console.log(`\n==== swap $${swap}/din (0.01 lot), step $500, pool 100% ====`);
  for (const g of grid) {
    const r = run(M, D, { ...g, swap });
    console.log(line(r));
    out.push({ ...g, swap, trades: r.trades, tp_hits: r.tp, rec: r.rec, perMonth: +r.perMonth.toFixed(2), net: Math.round(r.net),
      realized: Math.round(r.realized), endFloat: Math.round(r.endFloat), swapPaid: Math.round(r.swapPaid), medDays: +r.medDays.toFixed(1),
      maxDays: +r.maxDaysAll.toFixed(0), worstFloat: Math.round(r.minFloat), minEq2k: Math.round(r.minEq2), minEq5k: Math.round(r.minEq5),
      blown2k: !!r.blown2, blown5k: !!r.blown5, hit25: +r.hit25.toFixed(3), hit50: +r.hit50.toFixed(3), mae300: +r.mae300.toFixed(3),
      mae500: +r.mae500.toFixed(3), maeMax: Math.round(r.maeMax), weeksAll4: r.weeksAll4, weeks: r.weeks, byYear: r.byYear,
      endOpen: r.endOpen.map(p => ({ side: p.side, e: +p.e.toFixed(2), from: new Date(p.t0 * 1000).toISOString().slice(0, 10), float: Math.round(p.float) })) });
  }
}

// EXITS: news se pehle profit me band, trend palatne par band, door ka SL (swap $0.5)
const BASES = [{ mode: 'TR', a: 0 }, { mode: 'TR', a: 0.5 }, { mode: 'MRT', k: 1, a: 0.5 }, { mode: 'MRT', k: 1.5, a: 0 }, { mode: 'MR', k: 1.5, a: 0.5 }];
const EXITS = [{}, { newsClose: 10 }, { flipExit: true }, { sl: 500 }, { sl: 1000 }, { newsClose: 10, flipExit: true }];
const outX = [];
console.log('\n==== EXITS (swap $0.5/din, step $500) ====');
for (const tp of [100, 50]) for (const b of BASES) for (const x of EXITS) {
  const r = run(M, D, { ...b, ...x, tp, swap: 0.5 });
  console.log(line(r));
  outX.push({ ...b, ...x, tp, net: Math.round(r.net), endFloat: Math.round(r.endFloat), worstFloat: Math.round(r.minFloat), minEq2k: Math.round(r.minEq2), minEq5k: Math.round(r.minEq5),
    lossBooked: r.lossBooked, lossSum: Math.round(r.lossSum), trades: r.trades, perMonth: +r.perMonth.toFixed(2), maxDays: Math.round(r.maxDaysAll), byYear: r.byYear });
}

// START saal badal ke (kab shuru kiya us se kitna fark)
console.log('\n==== START saal (swap $0.5) — sirf is tareekh ke baad naye trade ====');
const CAND = [{ mode: 'TR', a: 0, tp: 100 }, { mode: 'TR', a: 0, tp: 50 }, { mode: 'TR', a: 0, tp: 100, flipExit: true }, { mode: 'TR', a: 0, tp: 50, flipExit: true },
  { mode: 'TR', a: 0, tp: 100, flipExit: true, newsClose: 10 }, { mode: 'TR', a: 0, tp: 50, flipExit: true, newsClose: 10 }];
for (const c of CAND) for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) {
  const r = run(M, D, { ...c, swap: 0.5, start: Date.UTC(y, 0, 1) / 1000 });
  console.log(`start ${y}`, line(r));
}

// ---- Stress: 2012 -> 2026 daily close (2011–15 ki 45% girawat isi me) ----
const R = loadDailyClose();
const { M: M2, D: D2 } = closeToBars(R);
console.log(`\n==== STRESS daily close 2012-2026 (Alpha Vantage, sirf close; TP sirf din ke close par = kada test), ${R.length} din ====`);
const out2 = [];
for (const tp of [100, 50]) for (const g of [{ mode: 'MR', k: 1.5, a: 0 }, { mode: 'MRT', k: 1.5, a: 0 }, { mode: 'TR', a: 0 }, { mode: 'TR', a: 0, flipExit: true }, { mode: 'TR', a: 0, sl: 1000 }, { mode: 'RND' }]) {
  for (const swap of [0, 0.3]) {
    const r = run(M2, D2, { ...g, tp, swap });
    console.log(line(r));
    if (g.mode === 'TR' && swap === 0.3) for (const p of r.endOpen) console.log(`   khula: ${p.side === 1 ? 'BUY' : 'SELL'} ${new Date(p.t0 * 1000).toISOString().slice(0, 10)} @${p.e.toFixed(0)} float $${p.float.toFixed(0)} din ${p.days.toFixed(0)}`);
    out2.push({ ...g, tp, swap, trades: r.trades, tp_hits: r.tp, net: Math.round(r.net), maxDays: +r.maxDaysAll.toFixed(0), worstFloat: Math.round(r.minFloat),
      minEq2k: Math.round(r.minEq2), minEq5k: Math.round(r.minEq5), blown2k: !!r.blown2, blown5k: !!r.blown5,
      endOpen: r.endOpen.map(p => ({ side: p.side, e: +p.e.toFixed(2), from: new Date(p.t0 * 1000).toISOString().slice(0, 10), float: Math.round(p.float) })) });
  }
}
fs.writeFileSync(path.join(HERE, 'results.json'), JSON.stringify({ m1: out, exits: outX, stress: out2 }, null, 1));
