// node research/btc-ea-v119/run.mjs  -> results.json + RESULTS.md (repo ki jad se ya is folder se)
import { loadBTC, loadGold, slice, run } from './engine.mjs';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const T = (s) => Date.parse(s + 'T00:00:00Z') / 1000;

const COMMON = { depth: 5, lookback: 300, ageH: 72, expiryH: 72, maxPos: 4, maxPendSide: 2, adxThr: 20, be: true };
const BTC_A = { ...COMMON, K: 0.01, slMax: 1.5, tpMax: 6, beTrig: 0.55, bePlus: 0.05, trail: true, trailStart: 0.55, trailDist: 0.5,
  dayLoss: 3, atrThr: 0.001, bufPrice: 5, minDist: 100, postSL: 0, lockStart: 0, lockPct: 50 };
const GOLD_A = { ...COMMON, K: 1, slMax: 5, tpMax: 20, beTrig: 1.8, bePlus: 0.2, trail: true, trailStart: 1.8, trailDist: 1.6,
  dayLoss: 10, atrThr: 0.0008, bufPrice: 0.5, minDist: 3, postSL: 0, lockStart: 0, lockPct: 50 };

function variants(A, postSL, lockStart) {
  const B1 = { ...A, postSL };
  const B2 = { ...A, lockStart, trail: false };   // TP max rehta hai (bina TP ek trade saalon chal sakta hai)
  const B = { ...A, postSL, lockStart, trail: false };
  return {
    'A  v1.18 jaisa': A,
    'B1 A + fill ke baad SL': B1,
    'B2 A + profit lock (trailing ki jagah)': B2,
    'B  A + dono (Rk exit)': B,
    'C1 B + RSI filter': { ...B, rsiF: true },
    'C2 B + BOS filter': { ...B, bosF: true },
    'C  B + RSI + BOS': { ...B, rsiF: true, bosF: true },
  };
}

const out = { made: new Date().toISOString(), btc: {}, gold: {} };
const row = (r) => ({ n: r.n, net: r.net, win: r.win, pf: r.pf, dd: r.dd, worst: r.worst, avgWin: r.avgWin, avgLoss: r.avgLoss, buy: r.buy, sell: r.sell });

// ---- BTC ----
const btcFile = path.join(HERE, 'data/BTCUSDT_M1_2026-04_2026-12.csv.gz');
for (const sp of [18, 25]) {
  const D = loadBTC(btcFile, sp);
  const periods = { 'poora (1 Apr–3 Dec)': [T('2026-04-01'), T('2026-12-04')], 'IS (Apr–Jul)': [T('2026-04-01'), T('2026-08-01')], 'OOS (Aug–Dec)': [T('2026-08-01'), T('2026-12-04')] };
  const V = variants(BTC_A, 1.0, 1.0);
  for (const [pn, [a, b]] of Object.entries(periods)) {
    const S = slice(D, a, b);
    for (const [vn, cfg] of Object.entries(V)) {
      const r = run(S, cfg);
      (out.btc[`spread $${sp}`] ??= {})[pn] ??= {};
      out.btc[`spread $${sp}`][pn][vn] = row(r);
      console.log('BTC', sp, pn, vn, JSON.stringify(row(r)));
    }
  }
}

// ---- GOLD ----
const gdir = path.join(ROOT, 'data/dukascopy');
const gfiles = [2021, 2022, 2023, 2024, 2025, 2026].map(y => path.join(gdir, `XAUUSD_M1_${y}.csv.gz`));
const G = loadGold(gfiles);
const gperiods = { '1 Apr–4 Dec 2026': [T('2026-04-01'), T('2026-12-05')], 'IS 2021–23': [T('2021-01-01'), T('2024-01-01')], 'OOS 2024–26': [T('2024-01-01'), T('2026-12-05')] };
for (const sl of [2.5, 3.3, 5]) {
  const V = variants(GOLD_A, sl, 3.0);
  for (const [pn, [a, b]] of Object.entries(gperiods)) {
    const S = slice(G, a, b);
    for (const [vn, cfg] of Object.entries(V)) {
      if (sl !== 3.3 && (vn.startsWith('A ') || vn.startsWith('B2'))) continue; // in par SL ka asar nahi
      const r = run(S, cfg);
      (out.gold[`fill SL $${sl}`] ??= {})[pn] ??= {};
      out.gold[`fill SL $${sl}`][pn][vn] = row(r);
      console.log('GOLD', sl, pn, vn, JSON.stringify(row(r)));
    }
  }
}
// ---- GOLD, Exness jaisa spread $0.26 (Dukascopy ~$0.40 se kam) ----
const G26 = loadGold(gfiles, 0.26);
{
  const V = variants(GOLD_A, 3.3, 3.0);
  for (const [pn, [a, b]] of Object.entries(gperiods)) {
    const S = slice(G26, a, b);
    for (const [vn, cfg] of Object.entries(V)) {
      const r = run(S, cfg);
      (out.gold['spread $0.26, fill SL $3.3'] ??= {})[pn] ??= {};
      out.gold['spread $0.26, fill SL $3.3'][pn][vn] = row(r);
      console.log('GOLD26', pn, vn, JSON.stringify(row(r)));
    }
  }
}
fs.writeFileSync(path.join(HERE, 'results.json'), JSON.stringify(out, null, 1));
