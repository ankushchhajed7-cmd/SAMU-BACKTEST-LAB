// SAMU Backtest Lab — US OIL: EMA cross + fixed $5 TP, "दिन में कम से कम 1–2 trade" (Ankush, 22 Dec 2026)
// "कोई भी एक अच्छा सा आप EMA फाइंड आउट करो जिससे हमें कम से कम दिन में 1 या 2 ट्रेड मिले ... $5 का प्रॉफिट"
// Niyam (tarika B): candle EMA ke paar BAND → agli candle ke open par entry (BUY + SELL); TP $5 (bhaav 0.50);
//   TP na lage to ulte cross par exit. Filter roop: bada chart (15m→1h, 30m→4h, 1h→4h) ka close vs SMA50 usi taraf.
// Swap: Exness USOILm (long 0, short −$0.449 / raat 0.01 lot, Fri ×3). Spread 0.014 / 0.03 / 0.05.
// Chalaana: node research/ma-cross/ema-tp5.mjs --m1 <bid M1 .csv.gz> [--m1 ...] --h1 <bid H1 .csv.gz> [--out dir] | --selftest
import fs from 'node:fs';
import path from 'node:path';
import { readCsv, toBars, backtest, stats, ema, SWAP_EXNESS } from './run.mjs';
import { htfTrend } from './htf.mjs';

export const PERIODS = [21, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200];

const tradingDays = bars => new Set(bars.map(b => Math.floor(b.t / 86400000))).size;

export function sweep(bars, h1, tf, htf, opts = {}) {
  const SPREADS = opts.spreads || [0.014, 0.03, 0.05];
  const t0 = bars[0].t, t1 = bars[bars.length - 1].t, mid = t0 + (t1 - t0) / 2;
  const parts = { all: bars, p1: bars.filter(b => b.t < mid), p2: bars.filter(b => b.t >= mid) };
  if (opts.last2) parts.last2 = bars.filter(b => b.t >= Date.UTC(2025, 0, 1));
  const days = {}; for (const [k, bs] of Object.entries(parts)) days[k] = tradingDays(bs);
  const flt = {}; for (const [k, bs] of Object.entries(parts)) flt[k] = { htf: htfTrend(h1, bs, tf, htf) };
  const rows = [];
  for (const n of PERIODS) {
    const pre = {}; for (const [k, bs] of Object.entries(parts)) pre[k] = { ma: ema(bs.map(b => b.c), n), flt: flt[k] };
    for (const filter of ['none', 'htf']) for (const spread of SPREADS) {
      const cfg = { ma: n, type: 'EMA', spread, exit: 'tp5', filter, tfMs: tf * 60000, swap: SWAP_EXNESS };
      const r = { tf, ma: n, filter, spread };
      for (const [k, bs] of Object.entries(parts)) {
        const x = backtest(bs, cfg, pre[k]), s = stats(x.trades, x.maxDD);
        s.perDay = Math.round(100 * s.trades / days[k]) / 100;
        s.tpPct = s.trades ? Math.round(1000 * s.tp / s.trades) / 10 : 0;
        if (k === 'all') { const m = {}; for (const t of x.trades) { const d = new Date(t.t1); const key = d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); m[key] = Math.round(100 * ((m[key] || 0) + t.pnl)) / 100; } s.byMonth = m; s.plusMonths = Object.values(m).filter(v => v > 0).length; s.months = Object.keys(m).length; }
        r[k] = s;
      }
      rows.push(r);
    }
  }
  return { tf, from: new Date(t0).toISOString(), to: new Date(t1).toISOString(), mid: new Date(mid).toISOString(), days: days.all, rows };
}

function selftest() {
  const ok = (c, m) => { if (!c) { console.error('FAIL', m); process.exit(1); } console.log('ok', m); };
  const m1 = []; const t0 = Date.UTC(2026, 0, 5, 1);
  const p = []; for (let i = 0; i < 300; i++) p.push(70 + 0.6 * Math.sin(i / 15)); // dheemi lehar
  p.forEach((c, i) => { for (let k = 0; k < 15; k++) m1.push({ t: t0 + (i * 15 + k) * 60000, o: c, h: c + 0.01, l: c - 0.01, c }); });
  const bars = toBars(m1, 15), h1 = toBars(m1, 60);
  const res = sweep(bars, h1, 15, 60, { spreads: [0] });
  const r = res.rows.find(x => x.ma === 21 && x.filter === 'none');
  ok(r.all.trades > 0 && r.all.tp > 0, 'lehar par EMA21 cross se trade aur TP ' + r.all.trades + '/' + r.all.tp);
  ok(res.rows.length === PERIODS.length * 2, 'har EMA × 2 filter');
  console.log('selftest pass');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const a = process.argv.slice(2);
  if (a.includes('--selftest')) selftest();
  else {
    const m1f = [], out = { v: null }; let h1f = null;
    for (let i = 0; i < a.length; i++) { if (a[i] === '--m1') m1f.push(a[++i]); if (a[i] === '--h1') h1f = a[++i]; if (a[i] === '--out') out.v = a[++i]; }
    const seen = new Set(), m1 = [];
    for (const f of m1f) for (const b of readCsv(f)) if (!seen.has(b.t)) { seen.add(b.t); m1.push(b); }
    m1.sort((x, y) => x.t - y.t);
    const h1m = toBars(m1, 60); // 2 saal wale 15m / 30m ke filter ke liye
    const h1long = readCsv(h1f).filter(b => b.h > b.l);
    const res = {
      m15: sweep(toBars(m1, 15), h1m, 15, 60),
      m30: sweep(toBars(m1, 30), h1m, 30, 240),
      h1: sweep(h1long, h1long, 60, 240, { last2: true }),
    };
    if (out.v) { fs.mkdirSync(out.v, { recursive: true }); fs.writeFileSync(path.join(out.v, 'ema-tp5-results.json'), JSON.stringify(res)); }
    for (const [k, v] of Object.entries(res)) console.log(k, v.from, '→', v.to, 'days', v.days, 'rows', v.rows.length);
  }
}
