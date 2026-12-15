// HEDGE GRID — swap ka asar: G aur grid ka best (ATR x2/3/4, TP $20, max 3) swap $0.3 vs 0 (swap-free khata).
import { loadM1, prep } from './bt.mjs';
import { summarize, line } from './run.mjs';
const M = loadM1(), P = prep(M);
const G = { gapMode: 'atr', atrTf: 'H1', chop: 20, lock: true, maxL: 4, ddUsd: 0, eqStop: 0.25 };
const BEST = { gapMode: 'atr', atrTf: 'H1', mults: [2, 3, 4], lock: true, maxL: 3, ddUsd: 0, eqStop: 0.25, dist: 20 };
const B = { gapMode: 'ladder' };
for (const sp of [null, 0.26]) for (const [n, c] of [['B GRIDHEDGEEA', B], ['G sab', G], ['BEST grid', BEST]]) for (const swap of [0.3, 0])
  console.log(line(`${n} | spread ${sp ?? 'DK'} | swap ${swap}`, summarize(M, P, { ...c, spread: sp, swap })));
