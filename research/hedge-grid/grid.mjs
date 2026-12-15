// HEDGE GRID — G (sab mila) ke aas-paas 432 setting: koi bhi IS (2021–23) aur OOS (2024–26) dono plus?
// Usage: node research/hedge-grid/grid.mjs DK|0.26 > research/hedge-grid/grid-<sp>.txt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadM1, prep, run } from './bt.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const sp = process.argv[2] === 'DK' ? null : +process.argv[2];
const M = loadM1(), P = prep(M);
const rows = [];
const MULTS = { '1/1.5/2': [1, 1.5, 2], '1.5/2/2.5': [1.5, 2, 2.5], '2/3/4': [2, 3, 4] };
for (const maxHours of [24, 72, 120, 0]) for (const dist of [5, 10, 20]) for (const mk of Object.keys(MULTS)) for (const maxL of [2, 3, 4])
  for (const chop of [0, 20]) for (const eqStop of [0.1, 0.25]) {
    const cfg = { gapMode: 'atr', atrTf: 'H1', mults: MULTS[mk], lock: true, maxL, ddUsd: 0, eqStop, chop, dist, maxHours, spread: sp };
    const r = run(M, P, cfg);
    const y = r.byYear, is = (y[2021] || 0) + (y[2022] || 0) + (y[2023] || 0), oos = (y[2024] || 0) + (y[2025] || 0) + (y[2026] || 0);
    rows.push({ maxHours, dist, mults: mk, maxL, chop, eqStop, net: Math.round(r.net), dd: Math.round(r.maxDD), is: Math.round(is), oos: Math.round(oos),
      worstYear: Math.round(Math.min(...Object.values(y))), plusYears: Object.values(y).filter((v) => v > 0).length, legs: r.opened, blown: r.blown });
  }
rows.sort((a, b) => b.net - a.net);
const both = rows.filter((r) => r.is > 0 && r.oos > 0);
console.log(`spread ${sp ?? 'Dukascopy'} | ${rows.length} setting | net plus ${rows.filter((r) => r.net > 0).length} | IS + OOS dono plus ${both.length} | 6/6 saal plus ${rows.filter((r) => r.plusYears === 6).length}`);
console.log('TOP 15 (net):');
for (const r of rows.slice(0, 15)) console.log(JSON.stringify(r));
console.log('IS + OOS dono plus:');
for (const r of both) console.log(JSON.stringify(r));
fs.writeFileSync(path.join(HERE, `grid-${sp ?? 'DK'}.json`), JSON.stringify(rows));
