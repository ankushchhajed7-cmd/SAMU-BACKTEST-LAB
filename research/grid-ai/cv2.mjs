// GRID AI roop C (Ankush 23 Dec: 4 trade par 100% hedge, group TP, trend ulta to dugne lot ka grid) aur v2 (shaant bazaar grid)
// node research/grid-ai/cv2.mjs oil|gold
import { simulate, loadCsvGz, aggregate, supertrendDir, atrSeries, adxSeries, makeLookup } from './engine.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const MIN15 = 15 * 60000, H = 3600000;
const pair = process.argv[2] || 'oil';

async function load() {
  if (pair === 'oil') return loadCsvGz(join(here, '../s6-recovery/data/oil-2025-01-01_2026-12-23-bid.csv.gz'));
  const bars = [];
  for (let y = 2021; y <= 2026; y++) {
    const lines = gunzipSync(readFileSync(join(here, `../../data/dukascopy/XAUUSD_M1_${y}.csv.gz`))).toString().split('\n');
    for (let i = 1; i < lines.length; i++) { const a = lines[i].split('\t'); if (a.length < 5) continue; bars.push({ t: +a[0] * 1000, o: +a[1], h: +a[2], l: +a[3], c: +a[4] }); }
  }
  return bars;
}
const bars = await load();
const H15 = aggregate(bars, MIN15), HH = aggregate(bars, H);
const stM15 = supertrendDir(H15, 10, 3), stH1 = supertrendDir(HH, 10, 3), atrH1 = atrSeries(HH, 14), adxH1 = adxSeries(HH, 14);
const L = (Hs, v, tf) => makeLookup(Hs, v, tf);
const P = pair === 'oil'
  ? { unitMult: 10, spread: 0.014, swapShort: -0.449, swapLong: 0, minGap: 0.05 }
  : { unitMult: 1, spread: 0.20, swapShort: 0, swapLong: 0, minGap: 0.5 };

function run(c) {
  const cfg = { ...P, gapUsd: 5, tpUsd: 3, basketUsd: 3, trend: L(H15, stM15, MIN15), variant: c.variant || 'A', hedgeRatio: c.hedgeRatio,
    maxLevels: c.maxLevels, lossCap: c.lossCap, basketFrom2: c.basketFrom2, hedgeEvery: c.hedgeEvery };
  if (c.noSwap) { cfg.swapShort = 0; cfg.swapLong = 0; }
  if (c.atrGap) { const a = L(HH, atrH1, H); cfg.gapFn = (t) => { const v = a(t); return v ? Math.max(v * c.atrGap, P.minGap) : undefined; }; }
  if (c.v2) {
    const s1 = L(HH, adxH1, H), s2 = L(HH, adxH1, H), f = L(HH, stH1, H);
    cfg.startOk = (t) => { const v = s1(t); return v > 0 && v < 20; };
    cfg.addOk = (t) => { const v = s2(t); return !(v > 25); };
    cfg.flipStop = (t) => f(t);
  }
  return simulate(bars, cfg);
}
const d = (t) => t ? new Date(t).toISOString().slice(0, 10) : '-';
const V2 = { v2: true, atrGap: 1, maxLevels: 6, basketFrom2: true, hedgeEvery: 1e9 };
const list = [
  ['A (asli, 50% hedge)', {}],
  ['C ($5 gap, 100% hedge)', { variant: 'C', hedgeRatio: 1 }],
  ['C + ATR H1 gap', { variant: 'C', hedgeRatio: 1, atrGap: 1 }],
  ['C + cap $1000', { variant: 'C', hedgeRatio: 1, lossCap: 1000 }],
  ['C bina swap', { variant: 'C', hedgeRatio: 1, noSwap: true }],
  ['v2 (cap nahi)', { ...V2 }],
  ['v2 + cap $300', { ...V2, lossCap: 300 }],
  ['v2 + cap $1000', { ...V2, lossCap: 1000 }],
  ['v2 $5 gap + cap $300', { ...V2, atrGap: 0, lossCap: 300 }],
];
const out = {};
for (const [n, c] of list) {
  const r = run(c); out[n] = { cfg: c, ...r };
  const Y = r.yearly;
  console.log(`${pair} ${n.padEnd(24)} net ${r.net.toFixed(0).padStart(8)} (khula ${r.openFloat.toFixed(0)}) DD ${r.maxDD.toFixed(0).padStart(7)} @${d(r.ddAt)} under ${r.longestUnderDays.toFixed(0)}d cyc ${r.cycles} cap ${r.capped}/${r.capLoss.toFixed(0)} flip ${r.flipped}/${r.flipLoss.toFixed(0)} maxLot ${r.maxLot.toFixed(2)} blockLot ${r.maxBlockLot.toFixed(2)} trades ${r.maxTrades} blk ${r.maxBlocks} worst ${r.worst ? r.worst.minFloat.toFixed(0) + '@' + d(r.worst.minAt) + (r.worst.open ? '(khula)' : '') : '-'} longCyc ${r.longestCycleDays.toFixed(0)}d | ${Object.entries(Y).map(([k, v]) => k + ':' + (v.endEq - v.startEq).toFixed(0)).join(' ')}`);
}
writeFileSync(join(here, `results-cv2-${pair}.json`), JSON.stringify(out, null, 1));
