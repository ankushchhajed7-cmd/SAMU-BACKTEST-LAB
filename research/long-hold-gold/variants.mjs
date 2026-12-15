// LONG-HOLD GOLD — Ankush ke 2 aur idea (15 Dec 2026): HEDGE (ulta 0.01) aur BOTH (BUY + SELL saath)
// Usage: node research/long-hold-gold/variants.mjs > research/long-hold-gold/variants-result.txt
import { loadM1, dailyFromM1, run, line, loadDailyClose, closeToBars } from './bt.mjs';
const M = loadM1(), D = dailyFromM1(M), S = closeToBars(loadDailyClose());
const H = [null, { at: 200, tp: 100, sl: 100 }, { at: 100, tp: 50, sl: 50 }, { at: 300, tp: 100, sl: 100 }, { at: 500, tp: 100, sl: 100 }];
console.log('==== HEDGE — Dukascopy M1 2021 -> 4 Dec 2026, swap $0.5/din ====');
for (const tp of [100, 50]) for (const b of [{ mode: 'MR', k: 1.5, a: 0.5 }, { mode: 'TR', a: 0 }, { mode: 'TR', a: 0, flipExit: true }]) for (const h of H)
  console.log(line(run(M, D, { ...b, tp, swap: 0.5, hedge: h })));
console.log('\n==== HEDGE — STRESS daily close 2012-2026, swap $0.3/din ====');
for (const b of [{ mode: 'MR', k: 1.5, a: 0.5 }, { mode: 'TR', a: 0 }, { mode: 'TR', a: 0, flipExit: true }]) for (const h of H)
  console.log(line(run(S.M, S.D, { ...b, tp: 100, swap: 0.3, hedge: h })));
console.log('\n==== BOTH (BUY + SELL saath, jo TP pe pahunche band, doosra apne TP ka wait) ====');
for (const tp of [100, 50]) for (const v of [{}, { flipExit: true }, { hedge: { at: 300, tp: 100, sl: 100 } }])
  console.log('M1', line(run(M, D, { mode: 'BOTH', tp, swap: 0.5, ...v })));
for (const tp of [100, 50]) for (const v of [{}, { flipExit: true }])
  console.log('D1', line(run(S.M, S.D, { mode: 'BOTH', tp, swap: 0.3, ...v })));
