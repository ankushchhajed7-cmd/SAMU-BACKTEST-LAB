// XAUUSD TREND_PULLBACK — poora jaanch (owner: "perfect backtest, koi drawback mat chhodo")
// Data: Dukascopy M1 bid + ask 2021-2026 (data/dukascopy, dk-merge.mjs) + Exness M1 (INVESTOR-ID) overlap check.
// Niyam: engine.mjs (wahi jo bt.mjs aur EA). Koi parameter yahan chuna NAHI jaata — sirf default ka jaanch.
// Usage: node research/auto-lab-fx/gold.mjs [dukascopyDir] [exnessDir]
import fs from 'fs'; import path from 'path';
import { loadDukascopy, loadExness, withMinSpread, withFixedSpread, toM15, indicators, runOne, stats } from './engine.mjs';

const DK = process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '../../data/dukascopy');
const EX = process.argv[3] || '/home/claude/ankushchhajed7-cmd/investor-id/data/m1';
const YEARS = (process.env.YEARS || '2021,2022,2023,2024,2025,2026').split(',').map(Number);
const EXNESS_SPREAD = 0.24;   // Exness XAUUSDm M1 export ka median spread (240 pts × 0.001), 13 Aug–19 Nov 2026
const DEF = { slAtr: 1.5, tpAtr: 2.0, holdH: 12, lot: 0.01, slip: 0 };
const ST = 'TREND_PULLBACK';
const out = {};
const log = (k, v) => { out[k] = v; console.log(k, JSON.stringify(v)); };
const yearOf = t => new Date(t * 1000).getUTCFullYear();
const byYear = tr => Object.fromEntries(YEARS.map(y => [y, stats(tr.filter(x => yearOf(x.t) === y))]));

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function pct(a, p) { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))]; }
function maxLoseStreak(tr) { let m = 0, c = 0; for (const x of [...tr].sort((a, b) => a.t - b.t)) { c = x.pl <= 0 ? c + 1 : 0; m = Math.max(m, c); } return m; }
function mcDD(tr, runs = 2000) {          // trade order shuffle -> max DD distribution
  const r = rng(7), pl = tr.map(x => x.pl), dds = [];
  for (let k = 0; k < runs; k++) {
    const a = [...pl]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    let eq = 0, pk = 0, dd = 0; for (const v of a) { eq += v; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); } dds.push(dd);
  }
  return { p50: +pct(dds, 0.5).toFixed(2), p95: +pct(dds, 0.95).toFixed(2), p99: +pct(dds, 0.99).toFixed(2) };
}

// ---------- A. data ----------
const summary = JSON.parse(fs.readFileSync(path.join(DK, 'summary.json'), 'utf8'));
log('A_dukascopy_summary', summary);
const dk = loadDukascopy(DK, YEARS);
const dkB = toM15(dk.m1);
log('A_dukascopy_bars', { m1: dk.m1.t.length, m15: dkB.t.length, from: new Date(dk.m1.t[0] * 1000).toISOString(), to: new Date(dk.m1.t[dk.m1.t.length - 1] * 1000).toISOString() });

// ---------- A2. Exness vs Dukascopy overlap (same niyam, same samay) ----------
{
  const ex = loadExness(EX, 'XAUUSD');
  const t0 = ex.m1.t[0], t1 = ex.m1.t[ex.m1.t.length - 1];
  // indicators ko pura warm-up mile: dono me overlap se 10 din pehle se M15 (Exness me 13 Aug se pehle data nahi, isliye trade sirf 20 Aug ke baad gine)
  const from = t0 + 7 * 86400;
  const exB = toM15(ex.m1), exI = indicators(exB);
  const exT = runOne('XAUUSD', ex.meta, ex.m1, exB, exI, ST, DEF).filter(x => x.t >= from && x.tOut <= t1);
  const dkI = indicators(dkB);
  const dkT = runOne('XAUUSD', dk.meta, withMinSpread(dk.m1, EXNESS_SPREAD), dkB, dkI, ST, DEF).filter(x => x.t >= from && x.tOut <= t1);
  // M15 close ka farak
  const mapEx = new Map(exB.t.map((t, i) => [t, exB.c[i]]));
  let n = 0, s = 0, mx = 0;
  for (let i = 0; i < dkB.t.length; i++) { const v = mapEx.get(dkB.t[i]); if (v === undefined || dkB.t[i] < from || dkB.t[i] > t1) continue; const d = Math.abs(v - dkB.c[i]); n++; s += d; mx = Math.max(mx, d); }
  const exSet = new Set(exT.map(x => x.t + '|' + x.side)), common = dkT.filter(x => exSet.has(x.t + '|' + x.side)).length;
  log('A2_overlap', { from: new Date(from * 1000).toISOString().slice(0, 10), to: new Date(t1 * 1000).toISOString().slice(0, 10), m15Compared: n, avgCloseDiff: +(s / n).toFixed(3), maxCloseDiff: +mx.toFixed(3),
    exness: stats(exT), dukascopy: stats(dkT), sameEntries: common, sameEntriesPctOfExness: +(100 * common / Math.max(1, exT.length)).toFixed(1) });
}

// ---------- B. main (Dukascopy ka asli bid / ask, aur spread kabhi Exness ke $0.24 se kam nahi) ----------
const m1x = withMinSpread(dk.m1, EXNESS_SPREAD);
const I0 = indicators(dkB);
const main = runOne('XAUUSD', dk.meta, m1x, dkB, I0, ST, DEF);
const exits = {}; for (const x of main) { exits[x.why] = exits[x.why] || { n: 0, pl: 0 }; exits[x.why].n++; exits[x.why].pl = +(exits[x.why].pl + x.pl).toFixed(2); }
log('B_main_total', stats(main));
log('B_main_byYear', byYear(main));
log('B_buy_vs_sell', { buy: stats(main.filter(x => x.side > 0)), sell: stats(main.filter(x => x.side < 0)), buyByYear: byYear(main.filter(x => x.side > 0)), sellByYear: byYear(main.filter(x => x.side < 0)) });
log('B_exits', exits);
log('B_checks', { sameMinuteSLandTP_countedAsSL: main.filter(x => x.same).length, crossRollover22UTC: main.filter(x => x.swap).length, avgHoldMin: +(main.reduce((a, x) => a + (x.tOut - x.t), 0) / main.length / 60).toFixed(1), maxLoseStreak: maxLoseStreak(main) });
log('B_montecarlo_DD_0.01lot', mcDD(main));
{ // quarter-wise
  const q = {}; for (const x of main) { const d = new Date(x.t * 1000); const k = d.getUTCFullYear() + 'Q' + (Math.floor(d.getUTCMonth() / 3) + 1); (q[k] = q[k] || []).push(x); }
  const qs = Object.entries(q).sort().map(([k, v]) => ({ q: k, ...stats(v) }));
  log('B_quarters', qs);
  log('B_quarters_positive', `${qs.filter(x => x.net > 0).length} / ${qs.length}`);
}
{ // equity month-wise (0.01 lot)
  const m = {}; for (const x of main) { const k = new Date(x.tOut * 1000).toISOString().slice(0, 7); m[k] = (m[k] || 0) + x.pl; }
  const ks = Object.keys(m).sort(); let eq = 0; out.B_equity_monthly = ks.map(k => { eq += m[k]; return [k, +m[k].toFixed(2), +eq.toFixed(2)]; });
  log('B_months_positive', `${ks.filter(k => m[k] > 0).length} / ${ks.length}`);
}

// ---------- C. cost stress ----------
const cost = {};
cost['Exness jaisa fixed $0.24'] = stats(runOne('XAUUSD', dk.meta, withFixedSpread(dk.m1, EXNESS_SPREAD), dkB, I0, ST, DEF));
cost['Dukascopy asli spread'] = stats(runOne('XAUUSD', dk.meta, dk.m1, dkB, I0, ST, DEF));
cost['MAIN: Dukascopy asli, min $0.24'] = stats(main);
cost['min $0.24 + slip $0.05/side'] = stats(runOne('XAUUSD', dk.meta, m1x, dkB, I0, ST, { ...DEF, slip: 0.05 }));
cost['min $0.24 + slip $0.10/side'] = stats(runOne('XAUUSD', dk.meta, m1x, dkB, I0, ST, { ...DEF, slip: 0.10 }));
cost['min $0.40'] = stats(runOne('XAUUSD', dk.meta, withMinSpread(dk.m1, 0.40), dkB, I0, ST, DEF));
log('C_cost', cost);

// ---------- D. null model: trend ki side random entry (same SL / TP / hold / filters) ----------
{
  const randRun = (seed, p) => { const r = rng(seed), rnd = new Uint8Array(dkB.t.length); for (let i = 0; i < rnd.length; i++) rnd[i] = r() < p ? 1 : 0; return runOne('XAUUSD', dk.meta, m1x, dkB, { ...I0, rnd }, 'TREND_RANDOM', DEF); };
  // p ko calibrate karo taaki random trades ki ginti strategy jitni ho (khule trade ke dauraan signal skip hote hain)
  let p = main.length / (dkB.t.length - 211);
  for (let it = 0; it < 6; it++) { let c = 0; for (let s = 1; s <= 5; s++) c += randRun(90 + s, p).length; p *= main.length / (c / 5); }
  const nets = [], counts = [], byY = Object.fromEntries(YEARS.map(y => [y, []]));
  for (let s = 1; s <= 200; s++) {
    const tr = randRun(1000 + s, p);
    const st = stats(tr); nets.push(st.net); counts.push(st.n);
    const yy = byYear(tr); for (const y of YEARS) byY[y].push(yy[y].net);
  }
  const better = nets.filter(v => v >= stats(main).net).length;
  const yearRank = Object.fromEntries(YEARS.map(y => [y, { strategy: byYear(main)[y].net, randomMedian: +pct(byY[y], 0.5).toFixed(2), randomP90: +pct(byY[y], 0.9).toFixed(2) }]));
  log('D_null_random_trend', { runs: 200, avgTrades: Math.round(counts.reduce((a, b) => a + b, 0) / counts.length), strategyTrades: main.length, strategyNet: stats(main).net,
    randomNet_p10: +pct(nets, 0.1).toFixed(2), randomNet_p50: +pct(nets, 0.5).toFixed(2), randomNet_p90: +pct(nets, 0.9).toFixed(2), randomRunsAtLeastAsGood: better, p_value: +(better / 200).toFixed(3), byYear: yearRank });
}

// ---------- E. parameter neighbourhood (chunne ke liye NAHI — sirf dekhna ki default akela lucky to nahi) ----------
{
  const rows = [];
  for (const pbEma of [10, 20, 30, 50]) {
    const I = indicators(dkB, { pbEma });
    for (const slAtr of [1.0, 1.5, 2.0]) for (const tpAtr of [1.0, 1.5, 2.0, 3.0]) for (const holdH of [6, 12, 24]) {
      const tr = runOne('XAUUSD', dk.meta, m1x, dkB, I, ST, { ...DEF, slAtr, tpAtr, holdH });
      const s = stats(tr), yy = byYear(tr);
      rows.push({ pbEma, slAtr, tpAtr, holdH, ...s, yearsPositive: YEARS.filter(y => yy[y].net > 0).length });
    }
  }
  out.E_grid = rows;
  const pos = rows.filter(r => r.net > 0).length, all6 = rows.filter(r => r.yearsPositive === 6).length;
  log('E_grid_summary', { combos: rows.length, netPositive: pos, allYearsPositive: all6, pfMedian: pct(rows.map(r => r.pf), 0.5), pfP10: pct(rows.map(r => r.pf), 0.1), pfP90: pct(rows.map(r => r.pf), 0.9), default: rows.find(r => r.pbEma === 20 && r.slAtr === 1.5 && r.tpAtr === 2.0 && r.holdH === 12) });
}

// ---------- F. sabse sasta kharcha (Exness jaisa fixed $0.24, slip 0) — kya tab bhi plus kahin hai? ----------
{
  const fx = withFixedSpread(dk.m1, EXNESS_SPREAD);
  const sp = {}; for (const y of YEARS) { const a = []; for (let i = 0; i < dk.m1.t.length; i++) if (yearOf(dk.m1.t[i]) === y) a.push(dk.m1.ao[i] - dk.m1.o[i]); sp[y] = { median: +pct(a, 0.5).toFixed(3), p90: +pct(a, 0.9).toFixed(3) }; }
  log('F_dukascopy_spread_by_year', sp);
  const tr = runOne('XAUUSD', dk.meta, fx, dkB, I0, ST, DEF);
  log('F_fixed024_total', stats(tr));
  log('F_fixed024_byYear', byYear(tr));
  const rows = [];
  for (const pbEma of [10, 20, 30, 50]) {
    const I = indicators(dkB, { pbEma });
    for (const slAtr of [1.0, 1.5, 2.0]) for (const tpAtr of [1.0, 1.5, 2.0, 3.0]) for (const holdH of [6, 12, 24]) {
      const t = runOne('XAUUSD', dk.meta, fx, dkB, I, ST, { ...DEF, slAtr, tpAtr, holdH }); const s1 = stats(t), yy = byYear(t);
      rows.push({ pbEma, slAtr, tpAtr, holdH, ...s1, yearsPositive: YEARS.filter(y => yy[y].net > 0).length });
    }
  }
  out.F_grid = rows;
  const best = [...rows].sort((a, b) => b.net - a.net)[0];
  log('F_grid_summary', { combos: rows.length, netPositive: rows.filter(r => r.net > 0).length, atLeast5YearsPositive: rows.filter(r => r.yearsPositive >= 5).length, allYearsPositive: rows.filter(r => r.yearsPositive === 6).length, pfMedian: pct(rows.map(r => r.pf), 0.5), pfMax: Math.max(...rows.map(r => r.pf)), bestByNet_onlyForInfo: best });
}

fs.writeFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'gold-results.json'), JSON.stringify(out, null, 1));
