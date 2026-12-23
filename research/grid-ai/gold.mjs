// GRID AI on GOLD (XAUUSD) — node research/grid-ai/gold.mjs
// Data: Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (data/dukascopy, bid columns). 0.01 lot = 1 oz → $5 gap = $5 bhaav.
import { simulate, aggregate, supertrendDir, emaDir, atrSeries, makeLookup } from './engine.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const MIN15 = 15 * 60000, H = 3600000;

function load() {
  const bars = [];
  for (let y = 2021; y <= 2026; y++) {
    const lines = gunzipSync(readFileSync(join(here, `../../data/dukascopy/XAUUSD_M1_${y}.csv.gz`))).toString().split('\n');
    for (let i = 1; i < lines.length; i++) {
      const a = lines[i].split('\t'); if (a.length < 5) continue;
      bars.push({ t: +a[0] * 1000, o: +a[1], h: +a[2], l: +a[3], c: +a[4] });
    }
  }
  return bars;
}

const bars = load();
const H15 = aggregate(bars, MIN15), HH = aggregate(bars, H);
const T = {
  st_m15: () => makeLookup(H15, supertrendDir(H15, 10, 3), MIN15),
  st_h1: () => makeLookup(HH, supertrendDir(HH, 10, 3), H),
  ema200_h1: () => makeLookup(HH, emaDir(HH, 200), H),
  atr_h1: () => makeLookup(HH, atrSeries(HH, 14), H),
  atr_m15: () => makeLookup(H15, atrSeries(H15, 14), MIN15),
};
function run(c) {
  let gapFn = null;
  if (c.gap) { const a = T[c.gap.atr](), m = c.gap.mult; gapFn = (t) => { const v = a(t); return v ? Math.max(v * m, 0.5) : undefined; }; }
  return simulate(bars, { unitMult: 1, spread: c.spread, gapUsd: 5, tpUsd: 3, basketUsd: 3, variant: c.variant, trend: T[c.trend || 'st_m15'](),
    gapFn, swapLong: c.swap || 0, swapShort: c.swap || 0, maxLevels: c.maxLevels, lossCap: c.lossCap });
}
const d = (t) => t ? new Date(t).toISOString().slice(0, 10) : '-';
const out = {};
const list = [];
for (const v of ['A', 'B']) {
  list.push([`${v} gold s0.20`, { variant: v, spread: 0.20 }]);
  list.push([`${v} gold s0.40`, { variant: v, spread: 0.40 }]);
  list.push([`${v} gold s0.20 swap-0.5`, { variant: v, spread: 0.20, swap: -0.5 }]);
  list.push([`${v} gold st_h1`, { variant: v, spread: 0.20, trend: 'st_h1' }]);
  list.push([`${v} gold ema200_h1`, { variant: v, spread: 0.20, trend: 'ema200_h1' }]);
  list.push([`${v} gold gap atr_h1x1`, { variant: v, spread: 0.20, gap: { atr: 'atr_h1', mult: 1 } }]);
  list.push([`${v} gold gap atr_h1x1.5`, { variant: v, spread: 0.20, gap: { atr: 'atr_h1', mult: 1.5 } }]);
  list.push([`${v} gold gap atr_m15x2`, { variant: v, spread: 0.20, gap: { atr: 'atr_m15', mult: 2 } }]);
  list.push([`${v} gold max12`, { variant: v, spread: 0.20, maxLevels: 12 }]);
  list.push([`${v} gold cap1000`, { variant: v, spread: 0.20, lossCap: 1000 }]);
  list.push([`${v} gold atr_h1 + cap1000`, { variant: v, spread: 0.20, gap: { atr: 'atr_h1', mult: 1 }, lossCap: 1000 }]);
  list.push([`${v} gold atr_h1 + max12`, { variant: v, spread: 0.20, gap: { atr: 'atr_h1', mult: 1 }, maxLevels: 12 }]);
}
for (const [n, c] of list) {
  const r = run(c); out[n] = { cfg: c, ...r };
  const Y = r.yearly, seg = (a, b) => { let p = 0; for (let y = a; y <= b; y++) if (Y[y]) p += Y[y].endEq - Y[y].startEq; return p; };
  console.log(`${n.padEnd(28)} net ${r.net.toFixed(0).padStart(8)} (khula ${r.openFloat.toFixed(0)}) DD ${r.maxDD.toFixed(0).padStart(7)} @${d(r.ddAt)} under ${r.longestUnderDays.toFixed(0)}d cyc ${r.cycles} cap ${r.capped}/${r.capLoss.toFixed(0)} maxLot ${r.maxLot.toFixed(2)} trades ${r.maxTrades} blk ${r.maxBlocks} worst ${r.worst ? r.worst.minFloat.toFixed(0) + '@' + d(r.worst.minAt) + (r.worst.open ? '(khula)' : '') : '-'} longCyc ${r.longestCycleDays.toFixed(0)}d | 21-23 ${seg(2021, 2023).toFixed(0)} 24-26 ${seg(2024, 2026).toFixed(0)} | ${Object.entries(Y).map(([k, v]) => k + ':' + (v.endEq - v.startEq).toFixed(0)).join(' ')}`);
}
writeFileSync(join(here, 'results-gold.json'), JSON.stringify(out, null, 1));
