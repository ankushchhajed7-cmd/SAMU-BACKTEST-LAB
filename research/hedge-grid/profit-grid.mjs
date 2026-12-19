// HEDGE GRID Part 3 (Ankush, 19 Dec 2026): "DD bhi kam rahe aur kamai bhi ho". R (Part 2) ke upar trend wale
// chain ko ATR trailing se daudana, fixed TP hatana, kam par achhe chain. 432 setting x 2 spread, IS 2021–23 / OOS 2024–26.
// Usage: node research/hedge-grid/profit-grid.mjs <part 0..3> <of 4>   (4 hisse saath chalaane ke liye)
//        node research/hedge-grid/profit-grid.mjs report > research/hedge-grid/profit-grid.txt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
export const BASE = { gapMode: 'atr', lock: true, trendBlock: 25, ddUsd: 150, cooldownH: 24, acctDD: 750, atrUnits: true, noTP: true };
export function combos() {
  const out = [];
  for (const spread of [null, 0.26]) for (const entryAdx of [22, 25, 30]) for (const maxL of [1, 2, 3]) for (const trailStart of [0.5, 1, 1.5])
    for (const trailGap of [0.5, 1, 1.5, 2]) for (const mk of ['1/1.5/2', '2/3/4']) for (const sess of [null, [7, 17]])
      out.push({ spread, entryAdx, maxL, trailStart, trailGap, mults: mk === '2/3/4' ? [2, 3, 4] : [1, 1.5, 2], mk, sess });
  return out;
}
const arg = process.argv[2];
if (arg === 'report') {
  const rows = []; for (let p = 0; p < 4; p++) rows.push(...JSON.parse(fs.readFileSync(path.join(HERE, `profit-grid-${p}.json`))));
  fs.writeFileSync(path.join(HERE, 'profit-grid.json'), JSON.stringify(rows));
  for (let p = 0; p < 4; p++) fs.unlinkSync(path.join(HERE, `profit-grid-${p}.json`));
  const key = (r) => [r.entryAdx, r.maxL, r.trailStart, r.trailGap, r.mk, r.sess ? 's' : '-'].join('|');
  for (const sp of ['DK', 0.26]) {
    const R = rows.filter((r) => r.sp === sp);
    const both = R.filter((r) => r.is > 0 && r.oos > 0).sort((a, b) => b.net - a.net);
    console.log(`\nspread ${sp} | ${R.length} setting | net plus ${R.filter((r) => r.net > 0).length} | IS + OOS dono plus ${both.length} | 6/6 saal plus ${R.filter((r) => r.plusYears === 6).length} | 5+/6 saal plus ${R.filter((r) => r.plusYears >= 5).length}`);
    const top = R.slice().sort((a, b) => b.net - a.net).slice(0, 12);
    console.log('TOP 12 net:'); for (const r of top) console.log(JSON.stringify(r));
    console.log('IS + OOS dono plus (sab):'); for (const r of both) console.log(JSON.stringify(r));
  }
  // dono spread par dono hisse plus
  const map = new Map(); for (const r of rows) { const k = key(r); if (!map.has(k)) map.set(k, {}); map.get(k)[r.sp] = r; }
  const robust = [...map.entries()].filter(([, v]) => v.DK && v[0.26] && v.DK.is > 0 && v.DK.oos > 0 && v[0.26].is > 0 && v[0.26].oos > 0);
  console.log(`\nDK aur $0.26 dono par, dono hisse plus: ${robust.length}`); for (const [k, v] of robust) console.log(k, JSON.stringify(v.DK), JSON.stringify(v[0.26]));
} else {
  const { loadM1, prep, run } = await import('./bt.mjs');
  const part = +arg, of = +process.argv[3];
  const M = loadM1(), P = prep(M);
  const rows = [];
  combos().forEach((c, j) => {
    if (j % of !== part) return;
    const r = run(M, P, { ...BASE, ...c }); const y = r.byYear;
    const is = (y[2021] || 0) + (y[2022] || 0) + (y[2023] || 0), oos = (y[2024] || 0) + (y[2025] || 0) + (y[2026] || 0);
    rows.push({ sp: c.spread ?? 'DK', entryAdx: c.entryAdx, maxL: c.maxL, trailStart: c.trailStart, trailGap: c.trailGap, mk: c.mk, sess: !!c.sess, net: Math.round(r.net), dd: Math.round(r.maxDD), worstChain: Math.round(r.worstChain), is: Math.round(is), oos: Math.round(oos), years: Object.values(y).map(Math.round), plusYears: Object.values(y).filter((v) => v > 0).length, legs: r.opened, blown: r.blown });
  });
  fs.writeFileSync(path.join(HERE, `profit-grid-${part}.json`), JSON.stringify(rows));
}
