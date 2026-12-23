// GRID AI backtest runner — node research/grid-ai/run.mjs [--selftest] [--h1]
import { simulate, loadCsvGz, aggregate, supertrendDir, emaDir, adxDir, atrSeries, makeLookup } from './engine.mjs';
import { writeFileSync } from 'node:fs';
import { newsTimes } from '../long-hold-gold/bt.mjs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));
const M1 = join(here, '../s6-recovery/data/oil-2025-01-01_2026-12-23-bid.csv.gz');
const H1F = join(here, '../ma-cross/data/oil-h1-2014-01-01_2026-12-22-bid.csv.gz');
const MIN15 = 15 * 60000, H = 3600000;

function trendMakers(bars, base) {
  const T = {};
  const H15 = base === 'm1' ? aggregate(bars, MIN15) : null;
  const HH = base === 'm1' ? aggregate(bars, H) : aggregate(bars, H);
  const mk = (Hs, vals, tf) => () => makeLookup(Hs, vals, tf);
  if (H15) {
    T.st_m15 = mk(H15, supertrendDir(H15, 10, 3), MIN15);
    T.atr_m15 = mk(H15, atrSeries(H15, 14), MIN15);
  }
  T.st_h1 = mk(HH, supertrendDir(HH, 10, 3), H);
  T.ema50_h1 = mk(HH, emaDir(HH, 50), H);
  T.ema200_h1 = mk(HH, emaDir(HH, 200), H);
  T.adx_h1 = mk(HH, adxDir(HH, 14, 20), H);
  T.atr_h1 = mk(HH, atrSeries(HH, 14), H);
  return T;
}

function run(bars, T, c) {
  const trend = T[c.trend]();
  let gapFn = null;
  if (c.gap && c.gap.atr) { const a = T[c.gap.atr](), m = c.gap.mult; gapFn = (t) => { const v = a(t); return v ? Math.max(v * m, 0.05) : undefined; }; }
  return simulate(bars, { spread: c.spread, gapUsd: 5, tpUsd: 3, basketUsd: 3, variant: c.variant, swap: c.swap, trend, gapFn, from: c.from,
    hedgeRatio: c.hedgeRatio, maxLevels: c.maxLevels, lossCap: c.lossCap, stepTP: c.stepTP, bNewTP: c.bNewTP, news: c.news ? NEWS : null });
}

// Badi news (approx, purana calendar nahi): NFP pehla Friday 12:00–14:30 UTC, FOMC 17:00–19:30 UTC,
// EIA crude stock har Wednesday 14:00–16:00 UTC. Is dauraan naya grid trade nahi.
const NEWS = (() => {
  const w = [];
  for (const s of newsTimes(2014, 2026)) { const t = s * 1000; const h = new Date(t).getUTCHours(); w.push([t, t + (h === 12 ? 2.5 : 2.5) * 3600000]); }
  for (let t = Date.UTC(2014, 0, 1, 14); t < Date.UTC(2027, 0, 1); t += 86400000) if (new Date(t).getUTCDay() === 3) w.push([t, t + 2 * 3600000]);
  return w.sort((a, b) => a[0] - b[0]);
})();
const d = (t) => t ? new Date(t).toISOString().slice(0, 10) : '-';
function row(name, r) {
  const y = Object.entries(r.yearly).map(([k, v]) => `${k}:${(v.endEq - v.startEq).toFixed(0)}/${v.dd.toFixed(0)}`).join(' ');
  return `${name.padEnd(34)} cap ${r.capped}/${r.capLoss.toFixed(0)} net ${r.net.toFixed(0).padStart(7)} (khula ${r.openFloat.toFixed(0)}) DD ${r.maxDD.toFixed(0).padStart(6)} @${d(r.ddAt)} under ${r.longestUnderDays.toFixed(0)}d cyc ${r.cycles} hedge ${r.hedgeCycles} maxLot ${r.maxLot.toFixed(2)} side ${r.maxSideLot.toFixed(2)} trades ${r.maxTrades} blk ${r.maxBlocks} worst ${r.worst ? r.worst.minFloat.toFixed(0) + '@' + d(r.worst.minAt) + (r.worst.open ? '(khula)' : '') : '-'} longCyc ${r.longestCycleDays.toFixed(1)}d | ${y}`;
}

async function selftest() {
  // chhota banaya hua data: BUY shuru 80.00, 4 level niche, hedge, fir upar basket
  const bars = []; let t = Date.UTC(2026, 0, 5, 10);
  const path = [80, 79.5, 79, 78.5, 78.4, 78.6, 79.4, 79.8];
  for (const p of path) { bars.push({ t, o: p, h: p, l: p, c: p }); t += 60000; }
  const r = simulate(bars, { spread: 0, gapUsd: 5, tpUsd: 3, basketUsd: 3, variant: 'A', swap: false, trend: () => 1 });
  // 4 BUY 80/79.5/79/78.5 + SELL 0.02 @78.5. Basket = 10*(4p - 317) + 20*(78.5 - p) = 20p - 1600 >= 3 -> p >= 80.15?
  // jaanch: cycle 79.8 tak band nahi
  if (r.cycles !== 0 || r.maxLot !== 0.06) throw new Error('selftest 1 ' + JSON.stringify([r.cycles, r.maxLot]));
  bars.push({ t, o: 80.2, h: 80.2, l: 80.2, c: 80.2 });
  const r2 = simulate(bars, { spread: 0, gapUsd: 5, tpUsd: 3, basketUsd: 3, variant: 'A', swap: false, trend: () => 1 });
  if (r2.cycles !== 1 || Math.abs(r2.realized - 4) > 1e-6) throw new Error('selftest 2 ' + r2.realized);
  // TP + dobara khulna: 80 -> 79.5 -> 79.8 (TP +3) -> 79.5 (fir khula) -> 80.3 gap (TP open par +8, pehla +3) = 14
  const b3 = []; t = Date.UTC(2026, 0, 5, 10);
  for (const p of [80, 79.5, 79.8, 79.5, 80.3]) { b3.push({ t, o: p, h: p, l: p, c: p }); t += 60000; }
  const r3 = simulate(b3, { spread: 0, gapUsd: 5, tpUsd: 3, basketUsd: 3, variant: 'A', swap: false, trend: () => 1 });
  if (r3.cycles !== 1 || Math.abs(r3.realized - 14) > 1e-6) throw new Error('selftest 3 ' + r3.realized);
  console.log('selftest ok');
}

async function main() {
  if (process.argv.includes('--selftest')) return selftest();
  const out = {};
  const bars = await loadCsvGz(M1);
  const T = trendMakers(bars, 'm1');
  const base = { trend: 'st_m15', spread: 0.014, swap: true };
  const list = [];
  for (const v of ['A', 'B']) {
    for (const sp of [0.014, 0.03, 0.05]) list.push([`${v} st_m15 s${sp}`, { ...base, variant: v, spread: sp }]);
    list.push([`${v} st_m15 s0.014 noswap`, { ...base, variant: v, swap: false }]);
    for (const tr of ['st_h1', 'ema50_h1', 'ema200_h1', 'adx_h1']) list.push([`${v} ${tr} s0.014`, { ...base, variant: v, trend: tr }]);
    for (const [ga, m] of [['atr_m15', 1], ['atr_m15', 2], ['atr_h1', 1], ['atr_h1', 1.5]]) list.push([`${v} st_m15 gap ${ga}x${m}`, { ...base, variant: v, gap: { atr: ga, mult: m } }]);
    // sudhaar (Ankush 23 Dec: "aur perfect banane ke liye sujhaav")
    list.push([`${v} hedge75`, { ...base, variant: v, hedgeRatio: 0.75 }]);
    list.push([`${v} hedge100`, { ...base, variant: v, hedgeRatio: 1.0 }]);
    for (const n of [12, 16]) list.push([`${v} maxLevels${n}`, { ...base, variant: v, maxLevels: n }]);
    for (const c of [200, 500, 1000]) list.push([`${v} lossCap${c}`, { ...base, variant: v, lossCap: c }]);
    list.push([`${v} news`, { ...base, variant: v, news: true }]);
    list.push([`${v} stepTP 8:$1 12:$0`, { ...base, variant: v, stepTP: [[12, 0], [8, 1]] }]);
  }
  list.push(['B purana-padhna (naye block alag TP)', { ...base, variant: 'B', bNewTP: true }]);
  list.push(['A combo h1atr + max16 + step', { ...base, variant: 'A', gap: { atr: 'atr_h1', mult: 1 }, maxLevels: 16, stepTP: [[12, 0], [8, 1]] }]);
  list.push(['A combo h1atr + cap500', { ...base, variant: 'A', gap: { atr: 'atr_h1', mult: 1 }, lossCap: 500 }]);
  list.push(['A combo h1atr + cap1000', { ...base, variant: 'A', gap: { atr: 'atr_h1', mult: 1 }, lossCap: 1000 }]);
  list.push(['A combo h1atr + hedge100', { ...base, variant: 'A', gap: { atr: 'atr_h1', mult: 1 }, hedgeRatio: 1.0 }]);
  for (const [n, c] of list) { const r = run(bars, T, c); out[n] = { cfg: c, ...r }; console.log(row(n, r)); }
  writeFileSync(join(here, 'results-m1.json'), JSON.stringify(out, null, 1));
  if (process.argv.includes('--h1')) {
    const hb = await loadCsvGz(H1F);
    const TH = trendMakers(hb, 'h1');
    const o2 = {};
    for (const v of ['A', 'B']) for (const sp of [0.014, 0.05]) {
      const n = `H1-13y ${v} st_h1 s${sp}`; const r = run(hb, TH, { trend: 'st_h1', spread: sp, swap: true, variant: v });
      o2[n] = r; console.log(row(n, r));
    }
    writeFileSync(join(here, 'results-h1.json'), JSON.stringify(o2, null, 1));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
