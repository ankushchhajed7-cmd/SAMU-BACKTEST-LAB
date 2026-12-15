// Part 2 extra: breakeven door rakhne par (BE $40 / $50 / $60) chuni H1 settings par
import { loadM1 } from './bt.mjs';
import { prep, run, line } from './h1.mjs';
const M = loadM1(), P = prep(M);
for (const dir of ['H4', 'D1']) for (const tp of [100, 50]) for (const be of [0, 20, 25, 40, 50, 60]) {
  if (tp === 50 && be >= 50) continue;
  console.log(line(run(M, P, { dir, entry: 'rsi', tp, be, sl: 500, flip: true })));
}
const r = run(M, P, { dir: 'H4', entry: 'rsi', tp: 100, be: 0, sl: 500, flip: true });
console.log('H4 rsi TP100 SL500 FLIP saal-wise', JSON.stringify(r.byYear));
const r2 = run(M, P, { dir: 'H4', entry: 'rsi', tp: 50, be: 0, sl: 500, flip: true });
console.log('H4 rsi TP50 SL500 FLIP saal-wise', JSON.stringify(r2.byYear));
