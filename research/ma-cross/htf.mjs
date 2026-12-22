// SAMU Backtest Lab — US OIL MA cross, BADE chart: 1h / 4h / 1 din (Ankush, 22 Dec 2026: "5 मिनट में चलाना ही नहीं है")
// Wahi niyam jo run.mjs me: candle MA ke paar BAND → agli candle ke open par entry, BUY + SELL.
//   A = ulte cross par exit · B = TP $5 (bhaav 0.50), na lage to ulte cross par exit
// Roop: filter = agle bade chart ka trend (1h→4h, 4h→1 din, 1 din→hafta; us chart ka close vs SMA 50) · jaldi exit = MA20 cross / ATR(14)×2 trailing
// Swap: har row do baar — swap false (bina) aur true (Exness USOILm: long 0, short −$0.449 / raat 0.01 lot, Fri ×3, rollover 22:00 UTC).
// Chalaana: node research/ma-cross/htf.mjs --h1 <oil-h1-bid.csv.gz> [--out dir]   |   --selftest
import fs from 'node:fs';
import path from 'node:path';
import { readCsv, backtest, stats, sma, ema, atr, SWAP_EXNESS, rollovers } from './run.mjs';

const HOUR = 3600000, DAY = 24 * HOUR;
export const TF = { h1: 60, h4: 240, d1: 1440, w1: 10080 };

// H1 → bada chart. Din = UTC din (Exness server GMT+0); Sunday ke ghante Monday me jodo. Hafta = Monday se.
export function resample(h1, tf) {
  if (tf === 60) return h1.slice();
  const key = t => {
    if (tf === 240) return Math.floor(t / (4 * HOUR)) * 4 * HOUR;
    let d = Math.floor(t / DAY) * DAY; const wd = new Date(d).getUTCDay();
    if (wd === 0) d += DAY; else if (wd === 6) d += 2 * DAY; // Sun/Sat → Monday
    if (tf === 1440) return d;
    const wd2 = new Date(d).getUTCDay(); return d - ((wd2 + 6) % 7) * DAY; // hafte ka Monday
  };
  const map = new Map();
  for (const b of h1) {
    const k = key(b.t), x = map.get(k);
    if (!x) map.set(k, { t: k, o: b.o, h: b.h, l: b.l, c: b.c });
    else { x.h = Math.max(x.h, b.h); x.l = Math.min(x.l, b.l); x.c = b.c; }
  }
  return [...map.values()].sort((a, b) => a.t - b.t);
}
const span = tf => tf * 60000;

// har bar (band hone par) ke liye aakhri POORI bani bade chart ki candle: close > SMA50 → +1, < → −1
export function htfTrend(h1, bars, tf, htf, n = 50) {
  const big = resample(h1, htf), ma = sma(big.map(b => b.c), n), out = new Array(bars.length).fill(0);
  let j = -1;
  for (let i = 0; i < bars.length; i++) {
    const closeT = bars[i].t + span(tf);
    while (j + 1 < big.length && big[j + 1].t + span(htf) <= closeT) j++;
    if (j >= 0 && Number.isFinite(ma[j])) out[i] = big[j].c > ma[j] ? 1 : big[j].c < ma[j] ? -1 : 0;
  }
  return out;
}

// swap raatein: har UTC aadhi-raat paar = 1, Friday wali = 3, Sat/Sun = 0
export function nights(t0, t1) {
  let n = 0;
  for (let d = Math.floor(t0 / DAY) * DAY + DAY; d <= t1; d += DAY) {
    const left = new Date(d - DAY).getUTCDay(); // jo din khatam hua
    n += left === 5 ? 3 : (left === 0 || left === 6) ? 0 : 1;
  }
  return n;
}

export function runHTF(h1, opts = {}) {
  const TFS = opts.tfs || ['h1', 'h4', 'd1'], NEXT = { h1: 'h4', h4: 'd1', d1: 'w1' };
  const MAS = [20, 50, 100, 200], TYPES = opts.types || ['SMA', 'EMA'], SPREADS = opts.spreads || [0.014, 0.03, 0.05];
  const EXITS = ['cross', 'ma20', 'trail', 'tp5'];
  const t0 = h1[0].t, t1 = h1[h1.length - 1].t, mid = t0 + (t1 - t0) / 2;
  const rows = [];
  for (const tfName of TFS) {
    const tf = TF[tfName], all = resample(h1, tf);
    const parts = { all, p1: all.filter(b => b.t < mid), p2: all.filter(b => b.t >= mid), last2: all.filter(b => b.t >= Date.UTC(2025, 0, 1)) };
    // filter har hisse ke apne bars par (bade chart ka trend poore H1 se — sirf peechhe ka data dekhta hai)
    const fltBy = {}; for (const [k, bs] of Object.entries(parts)) fltBy[k] = { htf: htfTrend(h1, bs, tf, TF[NEXT[tfName]]) };
    for (const type of TYPES) for (const n of MAS) {
      const pre = {};
      for (const [k, bs] of Object.entries(parts)) {
        const c = bs.map(b => b.c), f = type === 'EMA' ? ema : sma;
        pre[k] = { ma: f(c, n), ma20: f(c, 20), atr: atr(bs, 14), flt: fltBy[k] };
      }
      for (const exit of EXITS) {
        if (exit === 'ma20' && n === 20) continue;
        for (const filter of ['none', 'htf']) for (const spread of SPREADS) for (const swap of (opts.swaps || [false, true])) {
          const cfg = { ma: n, type, spread, exit, filter, tfMs: tf * 60000, swap: swap ? SWAP_EXNESS : null };
          const r = { tf: tfName, way: exit === 'tp5' ? 'B' : 'A', ma: n, type, spread, exit, filter, swap: !!swap };
          for (const [k, bs] of Object.entries(parts)) {
            if (bs.length < n + 5) { r[k] = null; continue; }
            const x = backtest(bs, cfg, pre[k]);
            const s = stats(x.trades, x.maxDD);
            s.nights = x.trades.reduce((a, t) => a + rollovers(t.t0, t.t1), 0);
            s.swapUsd = Math.round(100 * x.trades.reduce((a, t) => a + (t.swap || 0), 0)) / 100;
            s.sellShare = x.trades.length ? Math.round(100 * x.trades.filter(t => t.dir === -1).length / x.trades.length) : 0;
            s.avgHoldH = x.trades.length ? Math.round(x.trades.reduce((a, t) => a + (t.t1 - t.t0), 0) / x.trades.length / HOUR) : 0;
            s.breakEvenSwap = s.nights ? Math.round(100 * s.net / s.nights) / 100 : null; // $/raat jitna swap profit ko 0 kar de
            if (k === 'all') { // saal-wise
              const y = {}; for (const t of x.trades) { const yr = new Date(t.t1).getUTCFullYear(); y[yr] = Math.round(100 * ((y[yr] || 0) + t.pnl)) / 100; }
              s.byYear = y;
            }
            r[k] = s;
          }
          rows.push(r);
        }
      }
    }
  }
  return { from: new Date(t0).toISOString(), to: new Date(t1 + HOUR).toISOString(), mid: new Date(mid).toISOString(), h1Bars: h1.length, rows };
}

function selftest() {
  const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } console.log('ok', m); };
  // Fri 20:00 UTC → Tue 02:00 UTC: Fri raat 3 + Mon raat 1 = 4
  ok(nights(Date.UTC(2026, 0, 2, 20), Date.UTC(2026, 0, 6, 2)) === 4, 'raatein Fri→Tue = 4');
  ok(nights(Date.UTC(2026, 0, 5, 10), Date.UTC(2026, 0, 5, 20)) === 0, 'ek hi din = 0');
  ok(rollovers(Date.UTC(2026, 0, 2, 20), Date.UTC(2026, 0, 6, 2)) === 4, 'rollover Fri 20:00 → Tue 02:00 = Fri 3 + Mon 1');
  ok(rollovers(Date.UTC(2026, 0, 5, 23), Date.UTC(2026, 0, 6, 21)) === 0, 'rollover 22:00 ke baad khula, agle 22:00 se pehle band = 0');
  // Sunday 22:00 + Monday ghante → ek Monday candle
  const h1 = [];
  for (let h = 22; h < 24; h++) h1.push({ t: Date.UTC(2026, 0, 4, h), o: 70, h: 70.2, l: 69.9, c: 70.1 });
  for (let h = 0; h < 24; h++) h1.push({ t: Date.UTC(2026, 0, 5, h), o: 70 + h * 0.01, h: 70.3 + h * 0.01, l: 69.8, c: 70.05 + h * 0.01 });
  const d = resample(h1, 1440);
  ok(d.length === 1 && d[0].t === Date.UTC(2026, 0, 5) && d[0].o === 70 && Math.abs(d[0].c - 70.28) < 1e-9, 'Sunday Monday me juda');
  ok(resample(h1, 240).length === 7, '4h candle 7 (Sun 20:00 bucket + Mon 6)');
  const w = resample(h1, 10080); ok(w.length === 1 && w[0].t === Date.UTC(2026, 0, 5), 'hafta Monday se');
  console.log('selftest pass');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const a = process.argv.slice(2);
  if (a.includes('--selftest')) selftest();
  else {
    let file = null, out = null;
    for (let i = 0; i < a.length; i++) { if (a[i] === '--h1') file = a[++i]; if (a[i] === '--out') out = a[++i]; }
    const h1 = readCsv(file).filter(b => b.h > b.l);
    const res = runHTF(h1);
    if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'htf-results.json'), JSON.stringify(res)); }
    console.log(res.from, '→', res.to, 'H1 bars', res.h1Bars, 'rows', res.rows.length);
  }
}
