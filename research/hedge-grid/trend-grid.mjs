// HEDGE GRID Part 2 — naye niyam ke aas-paas 216 setting (DK + $0.26, har ek 108): koi IS (2021–23) aur OOS (2024–26) dono plus? bade move ka DD?
// Usage: node research/hedge-grid/trend-grid.mjs > research/hedge-grid/trend-grid.txt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadM1, prep, run } from './bt.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const M = loadM1(), P = prep(M);
const rows = [];
for (const sp of [null, 0.26]) for (const trendBlock of [20, 25, 30]) for (const ddUsd of [150, 300, 500]) for (const lots of ['lock', 'cap3'])
  for (const gap of ['ladder', 'atr', 'atr234']) for (const dist of [5, 20]) {
    const cfg = { spread: sp, trendBlock, ddUsd, cooldownH: 24, acctDD: 750, dist,
      ...(lots === 'lock' ? { lock: true } : { lotMax: 3 }),
      ...(gap === 'ladder' ? { gapMode: 'ladder' } : gap === 'atr' ? { gapMode: 'atr' } : { gapMode: 'atr', mults: [2, 3, 4], maxL: 3 }) };
    const r = run(M, P, cfg); const y = r.byYear;
    const is = (y[2021] || 0) + (y[2022] || 0) + (y[2023] || 0), oos = (y[2024] || 0) + (y[2025] || 0) + (y[2026] || 0);
    rows.push({ sp: sp ?? 'DK', trendBlock, ddUsd, lots, gap, dist, net: Math.round(r.net), dd: Math.round(r.maxDD), worstChain: Math.round(r.worstChain), is: Math.round(is), oos: Math.round(oos), plusYears: Object.values(y).filter((v) => v > 0).length, legs: r.opened, blown: r.blown });
  }
for (const sp of ['DK', 0.26]) {
  const R = rows.filter((r) => r.sp === sp).sort((a, b) => b.net - a.net);
  console.log(`\nspread ${sp} | ${R.length} setting | net plus ${R.filter((r) => r.net > 0).length} | IS + OOS dono plus ${R.filter((r) => r.is > 0 && r.oos > 0).length} | 6/6 saal plus ${R.filter((r) => r.plusYears === 6).length} | maxDD <= $1,500: ${R.filter((r) => r.dd <= 1500).length}`);
  for (const r of R.slice(0, 10)) console.log(JSON.stringify(r));
}
fs.writeFileSync(path.join(HERE, 'trend-grid.json'), JSON.stringify(rows));
