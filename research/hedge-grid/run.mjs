// HEDGE GRID — mukhya tulna (A..G), Dukascopy asli spread aur fixed $0.26, IS 2021–23 / OOS 2024–26.
// Usage: node research/hedge-grid/run.mjs > research/hedge-grid/result.txt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadM1, prep, run } from './bt.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SPLIT = Date.UTC(2024, 0, 1) / 1000;

export const VARIANTS = [
  ['A  plain: fixed $5 gap, lot 1.5x, avgTP $5, max 12, DD $1000', { gapMode: 'fixed', gap: 5 }],
  ['B  GRIDHEDGEEA v3.1: gap 5+2/level, lot 1.5x, DD $1000', { gapMode: 'ladder' }],
  ['C  A + ATR(14 H1) gap x1 / x1.5 / x2', { gapMode: 'atr', atrTf: 'H1' }],
  ['C2 A + ATR(14 M15) gap x1 / x1.5 / x2', { gapMode: 'atr', atrTf: 'M15' }],
  ['D  A + ADX<20 par naya hedge nahi', { chop: 20 }],
  ['E  A + 1:1 lock (sab 0.01) + pair close', { lock: true }],
  ['F  A + max 4 level + equity stop 25%', { maxL: 4, ddUsd: 0, eqStop: 0.25 }],
  ['F2 A + max 4 level + equity stop 30%', { maxL: 4, ddUsd: 0, eqStop: 0.30 }],
  ['G  SAB: ATR H1 + ADX 20 + 1:1 lock + max 4 + eq 25%', { gapMode: 'atr', atrTf: 'H1', chop: 20, lock: true, maxL: 4, ddUsd: 0, eqStop: 0.25 }],
  ['G2 SAB par lot 1.5x (lock nahi)', { gapMode: 'atr', atrTf: 'H1', chop: 20, maxL: 4, ddUsd: 0, eqStop: 0.25 }],
  ['G3 SAB bina ADX filter', { gapMode: 'atr', atrTf: 'H1', lock: true, maxL: 4, ddUsd: 0, eqStop: 0.25 }],
  ['B+ GRIDHEDGEEA + max 4 + eq 25%', { gapMode: 'ladder', maxL: 4, ddUsd: 0, eqStop: 0.25 }],
];

export function summarize(M, P, cfg) {
  const r = run(M, P, cfg);
  const is = run(M, P, { ...cfg, to: SPLIT }), oos = run(M, P, { ...cfg, from: SPLIT });
  const yrs = Object.values(r.byYear);
  return { net: r.net, dd: r.maxDD, minEq: r.minEq, worstYear: Math.min(...yrs), years: r.byYear, opened: r.opened, chains: r.chains,
    tp: r.tpHits, stops: r.ddHits + r.eqHits, time: r.timeHits, pair: r.pairCloses, swap: r.swapPaid, blown: r.blown, is: is.net, oos: oos.net, wf: r.worstFloat };
}
const R = (x) => Math.round(x).toLocaleString('en-US');
export function line(name, s) {
  const y = Object.entries(s.years).map(([k, v]) => `${k.slice(2)}:${R(v)}`).join(' ');
  return `${name}\n   net ${R(s.net)} | maxDD ${R(s.dd)} | bura saal ${R(s.worstYear)} | IS ${R(s.is)} / OOS ${R(s.oos)} | legs ${s.opened} chains ${s.chains} | TP ${s.tp} stop ${s.stops} time ${s.time} pair ${s.pair} | swap ${R(s.swap)} | blown ${s.blown}\n   ${y}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const M = loadM1(), P = prep(M);
  const out = {};
  console.log(`HEDGE GRID backtest — Dukascopy XAUUSD M1 ${new Date(M.t[0] * 1000).toISOString().slice(0, 10)} -> ${new Date(M.t[M.n - 1] * 1000).toISOString().slice(0, 10)}, khata $5,000 (har blown par $5,000 naya), swap $0.3 / 0.01 / raat`);
  for (const [sp, spLabel] of [[null, 'Dukascopy asli spread (2025–26 avg ~$0.8–0.96)'], [0.26, 'fixed spread $0.26']]) {
    console.log(`\n=== ${spLabel} ===`);
    for (const [name, c] of VARIANTS) {
      const s = summarize(M, P, { ...c, spread: sp });
      out[`${sp ?? 'DK'}|${name.split(' ')[0]}`] = s;
      console.log(line(name, s));
    }
  }
  fs.writeFileSync(path.join(HERE, 'results.json'), JSON.stringify(out, null, 1));
}
