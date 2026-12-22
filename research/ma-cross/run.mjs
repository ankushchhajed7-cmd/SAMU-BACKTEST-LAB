// SAMU Backtest Lab — US OIL MA cross backtest (Ankush, 22 Dec 2026)
// Ankush ka idea: 5m candle MA ke paar BAND ho → agli candle par entry; ulta paar band ho → exit.
// Do tarike:
//   A = ulte cross par exit (stop-and-reverse, BUY aur SELL dono)
//   B = wahi entry, fixed TP $5 (0.01 lot = 10 bbl → bhaav 0.50); TP na lage to ulte cross par exit
// Roop: filter (koi nahi / 15m MA same side / 1h MA same side), exit (cross / MA20 cross / ATR trailing / TP $5)
// Chalaana: node research/ma-cross/run.mjs --bid <bid.csv[.gz]> [--bid more.csv.gz ...] [--out dir]
//           node research/ma-cross/run.mjs --selftest
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';

export const BBL = 10;          // 0.01 lot = 10 barrel → $0.10 chaal = $1
export const TP_USD = 5;        // tarika B
export const TP_MOVE = TP_USD / BBL; // 0.50

// ---------- data ----------
export function readCsv(file) {
  let txt = fs.readFileSync(file);
  if (file.endsWith('.gz')) txt = zlib.gunzipSync(txt);
  const out = [];
  for (const line of txt.toString().split('\n')) {
    if (!line || line[0] === 't') continue;
    const [t, o, h, l, c] = line.split(',').map(Number);
    if (Number.isFinite(t) && Number.isFinite(c)) out.push({ t, o, h, l, c });
  }
  return out;
}

// M1 → M5 (UTC bucket). Bazaar band samay ki flat M5 (h == l) hata do (Dukascopy flat bar bharta hai).
export function toBars(m1, minutes) {
  const ms = minutes * 60000, map = new Map();
  for (const b of m1) {
    const k = Math.floor(b.t / ms) * ms;
    const x = map.get(k);
    if (!x) map.set(k, { t: k, o: b.o, h: b.h, l: b.l, c: b.c });
    else { x.h = Math.max(x.h, b.h); x.l = Math.min(x.l, b.l); x.c = b.c; }
  }
  return [...map.values()].sort((a, b) => a.t - b.t).filter(b => b.h > b.l);
}

export function sma(vals, n) {
  const out = new Array(vals.length).fill(NaN); let s = 0;
  for (let i = 0; i < vals.length; i++) {
    s += vals[i]; if (i >= n) s -= vals[i - n];
    if (i >= n - 1) out[i] = s / n;
  }
  return out;
}
export function ema(vals, n) {
  const out = new Array(vals.length).fill(NaN), k = 2 / (n + 1); let e = NaN;
  for (let i = 0; i < vals.length; i++) {
    if (i === n - 1) { let s = 0; for (let j = 0; j < n; j++) s += vals[j]; e = s / n; }
    else if (i >= n) e = vals[i] * k + e * (1 - k);
    out[i] = e;
  }
  return out;
}
export function atr(bars, n) {
  const tr = bars.map((b, i) => i ? Math.max(b.h - b.l, Math.abs(b.h - bars[i - 1].c), Math.abs(b.l - bars[i - 1].c)) : b.h - b.l);
  return sma(tr, n);
}

// bade timeframe ka trend: har M5 bar (band hone ke samay) par aakhri POORI bani HTF candle ka close vs uska MA
export function htfSide(m5, minutes, n, type, tf = 5) {
  const htf = toBars(m5.map(b => ({ ...b })), minutes);
  const ma = (type === 'EMA' ? ema : sma)(htf.map(b => b.c), n);
  const ms = minutes * 60000, side = new Array(m5.length).fill(0);
  let j = -1;
  for (let i = 0; i < m5.length; i++) {
    const closeT = m5[i].t + tf * 60000; // is bar ke band hone ka samay
    while (j + 1 < htf.length && htf[j + 1].t + ms <= closeT) j++;
    if (j >= 0 && Number.isFinite(ma[j])) side[i] = htf[j].c > ma[j] ? 1 : htf[j].c < ma[j] ? -1 : 0;
  }
  return side;
}

// ---------- swap ----------
// Exness USOILm (Ankush ki MT5 Specification, 22 Dec 2026): swap "In points", long 0, short -44.9, Mon–Thu ×1, Fri ×3.
// Rollover = 22:00 UTC (server GMT+0, quotes 21:59–23:01 band). 0.01 lot = 10 bbl, point 0.001 → short −$0.449 / raat.
export const SWAP_EXNESS = { long: 0, short: -44.9 * 0.001 * BBL };
const HOUR_MS = 3600000, DAY_MS = 24 * HOUR_MS;
export function rollovers(E, X) { // E < 22:00 < X waale rollover, Fri = 3, Sat/Sun = 0
  let n = 0;
  for (let r = Math.floor(E / DAY_MS) * DAY_MS + 22 * HOUR_MS; r < X; r += DAY_MS) {
    if (r <= E) continue;
    const wd = new Date(r).getUTCDay();
    n += wd === 5 ? 3 : (wd === 0 || wd === 6) ? 0 : 1;
  }
  return n;
}

// ---------- engine ----------
// cfg: { ma, type, spread, exit: 'cross'|'ma20'|'trail'|'tp5', filter: 'none'|'m15'|'h1' }
// Bhaav = bid; ask = bid + spread. BUY ask par khule, bid par band. SELL bid par khule, ask par band.
export function backtest(bars, cfg, pre = {}) {
  const sp = cfg.spread, closes = bars.map(b => b.c);
  const mafn = cfg.type === 'EMA' ? ema : sma;
  const ma = pre.ma || mafn(closes, cfg.ma);
  const ma20 = cfg.exit === 'ma20' ? (pre.ma20 || mafn(closes, 20)) : null;
  const at = cfg.exit === 'trail' ? (pre.atr || atr(bars, 14)) : null;
  const flt = cfg.filter === 'none' ? null : (pre.flt && pre.flt[cfg.filter]) || (cfg.filter === 'm15' ? pre.m15 : cfg.filter === 'h1' ? pre.h1 : null);
  const trades = []; let pos = null; // {dir, entry, i, best, stop}
  let eq = 0, peak = 0, maxDD = 0;
  const sw = cfg.swap, tfMs = cfg.tfMs || 5 * 60000;
  const swapOf = (X) => sw ? rollovers(bars[pos.i].t, X) * (pos.dir === 1 ? sw.long : sw.short) : 0;
  const close = (i, px, why) => {
    const X = (why === 'TP' || why === 'TRAIL') ? bars[i].t + tfMs / 2 : bars[i].t;
    const swap = swapOf(X);
    const pnl = (pos.dir === 1 ? px - pos.entry : pos.entry - px) * BBL + swap;
    trades.push({ dir: pos.dir, t0: bars[pos.i].t, t1: X, entry: pos.entry, exit: px, pnl, swap, why, worst: pos.worst });
    eq += pnl; pos = null;
  };
  const side = i => (closes[i] > ma[i] ? 1 : closes[i] < ma[i] ? -1 : 0);
  for (let i = 1; i < bars.length; i++) {
    const b = bars[i];
    // 1) is bar ke andar: TP / trailing (khula trade)
    if (pos) {
      if (cfg.exit === 'tp5') {
        if (pos.dir === 1 && b.h >= pos.entry + TP_MOVE) close(i, pos.entry + TP_MOVE, 'TP');
        else if (pos.dir === -1 && b.l + sp <= pos.entry - TP_MOVE) close(i, pos.entry - TP_MOVE, 'TP');
      } else if (cfg.exit === 'trail' && pos.stop != null) {
        if (pos.dir === 1 && b.l <= pos.stop) close(i, Math.min(b.o, pos.stop), 'TRAIL');
        else if (pos.dir === -1 && b.h + sp >= pos.stop) close(i, Math.max(b.o + sp, pos.stop), 'TRAIL');
      }
    }
    if (pos) { // floating ghata (sabse bura bhaav is bar me)
      const fl = (pos.dir === 1 ? b.l - pos.entry : pos.entry - (b.h + sp)) * BBL;
      if (fl < pos.worst) pos.worst = fl;
    }
    // 2) bar band → signal; amal agli bar ke open par
    if (i + 1 >= bars.length || !Number.isFinite(ma[i]) || !Number.isFinite(ma[i - 1])) continue;
    const s0 = side(i - 1), s1 = side(i), nxt = bars[i + 1];
    const crossUp = s1 === 1 && s0 !== 1, crossDn = s1 === -1 && s0 !== -1;
    // trailing stop update (bar band par)
    if (pos && cfg.exit === 'trail' && Number.isFinite(at[i])) {
      if (pos.dir === 1) { pos.best = Math.max(pos.best, b.h); const st = pos.best - 2 * at[i]; pos.stop = pos.stop == null ? st : Math.max(pos.stop, st); }
      else { pos.best = Math.min(pos.best, b.l + sp); const st = pos.best + 2 * at[i]; pos.stop = pos.stop == null ? st : Math.min(pos.stop, st); }
    }
    // exit niyam
    if (pos) {
      let out = false;
      if (pos.dir === 1 && crossDn) out = true;
      if (pos.dir === -1 && crossUp) out = true;
      if (cfg.exit === 'ma20' && Number.isFinite(ma20[i])) {
        if (pos.dir === 1 && closes[i] < ma20[i]) out = true;
        if (pos.dir === -1 && closes[i] > ma20[i]) out = true;
      }
      if (out) close(i + 1, pos.dir === 1 ? nxt.o : nxt.o + sp, 'CROSS');
    }
    // entry
    if (!pos && (crossUp || crossDn)) {
      const dir = crossUp ? 1 : -1;
      if (flt && flt[i] !== dir) continue;
      pos = { dir, entry: dir === 1 ? nxt.o + sp : nxt.o, i: i + 1, best: dir === 1 ? nxt.o : nxt.o + sp, stop: null, worst: 0 };
    }
    // equity (floating samet) DD — bar band par
    const fl = pos ? (pos.dir === 1 ? b.c - pos.entry : pos.entry - (b.c + sp)) * BBL : 0;
    const e = eq + (pos && pos.i <= i ? fl + swapOf(bars[i].t + tfMs) : 0);
    if (e > peak) peak = e;
    if (peak - e > maxDD) maxDD = peak - e;
  }
  if (pos) close(bars.length - 1, pos.dir === 1 ? bars[bars.length - 1].c : bars[bars.length - 1].c + sp, 'END');
  return { trades, maxDD };
}

export function stats(trades, maxDD) {
  const n = trades.length, wins = trades.filter(t => t.pnl > 0), losses = trades.filter(t => t.pnl <= 0);
  const net = trades.reduce((s, t) => s + t.pnl, 0);
  const r2 = x => Math.round(x * 100) / 100;
  return {
    trades: n, win: n ? r2(100 * wins.length / n) : 0, net: r2(net), maxDD: r2(maxDD),
    avgWin: wins.length ? r2(wins.reduce((s, t) => s + t.pnl, 0) / wins.length) : 0,
    avgLoss: losses.length ? r2(losses.reduce((s, t) => s + t.pnl, 0) / losses.length) : 0,
    bigLoss: n ? r2(Math.min(...trades.map(t => t.pnl))) : 0,
    bigWin: n ? r2(Math.max(...trades.map(t => t.pnl))) : 0,
    worstFloat: n ? r2(Math.min(...trades.map(t => t.worst))) : 0,
    tp: trades.filter(t => t.why === 'TP').length,
  };
}

// ---------- run ----------
export function runAll(m1, opts = {}) {
  const tf = opts.tf || 5, bars = toBars(m1, tf);
  const MAS = opts.mas || [20, 50, 100, 200], TYPES = opts.types || ['SMA', 'EMA'];
  const SPREADS = opts.spreads || [0.014, 0.03, 0.05];
  const EXITS = opts.exits || ['cross', 'ma20', 'trail', 'tp5'], FILTERS = tf === 5 ? (opts.filters || ['none', 'm15', 'h1']) : ['none'];
  const mid = bars[Math.floor(bars.length / 2)].t;
  const halves = { all: bars, p1: bars.filter(b => b.t < mid), p2: bars.filter(b => b.t >= mid) };
  const rows = [];
  for (const type of TYPES) for (const n of MAS) {
    const preBy = {};
    for (const [k, bs] of Object.entries(halves)) {
      const c = bs.map(b => b.c), f = type === 'EMA' ? ema : sma;
      preBy[k] = { ma: f(c, n), ma20: f(c, 20), atr: atr(bs, 14), m15: tf === 5 ? htfSide(bs, 15, n, type, tf) : null, h1: tf === 5 ? htfSide(bs, 60, n, type, tf) : null };
    }
    for (const exit of EXITS) {
      if (exit === 'ma20' && n === 20) continue;
      for (const filter of FILTERS) for (const spread of SPREADS) {
        const cfg = { ma: n, type, spread, exit, filter };
        const r = {};
        for (const [k, bs] of Object.entries(halves)) { const x = backtest(bs, cfg, preBy[k]); r[k] = stats(x.trades, x.maxDD); }
        rows.push({ ...cfg, tf, way: exit === 'tp5' ? 'B' : 'A', ...r });
      }
    }
  }
  return { bars: bars.length, from: new Date(bars[0].t).toISOString(), to: new Date(bars[bars.length - 1].t + tf * 60000).toISOString(), mid: new Date(mid).toISOString(), rows };
}

function selftest() {
  // 1) banaavati bhaav: 100 se seedha upar 0.01/bar, phir neeche → MA 5 cross
  const m1 = []; let p = 80; const t0 = Date.UTC(2026, 0, 5);
  const path5 = [];
  for (let i = 0; i < 60; i++) path5.push(80 - 0.01 * i);       // neeche
  for (let i = 0; i < 120; i++) path5.push(path5[59] + 0.02 * i); // upar (+2.38)
  for (let i = 0; i < 80; i++) path5.push(path5[179] - 0.02 * i); // neeche
  path5.forEach((c, i) => { for (let k = 0; k < 5; k++) m1.push({ t: t0 + (i * 5 + k) * 60000, o: c, h: c + 0.005, l: c - 0.005, c }); });
  const bars = toBars(m1, 5);
  const ok = (cond, msg) => { if (!cond) { console.error('FAIL', msg); process.exit(1); } console.log('ok', msg); };
  ok(bars.length === path5.length, 'M5 bars ' + bars.length);
  const A = backtest(bars, { ma: 5, type: 'SMA', spread: 0, exit: 'cross', filter: 'none' });
  const buys = A.trades.filter(t => t.dir === 1);
  ok(buys.length === 1 && buys[0].pnl > 15, 'A: ek BUY bade move par plus ' + (buys[0] && buys[0].pnl.toFixed(2)));
  const B = backtest(bars, { ma: 5, type: 'SMA', spread: 0, exit: 'tp5', filter: 'none' });
  const bb = B.trades.filter(t => t.dir === 1);
  ok(bb.length === 1 && Math.abs(bb[0].pnl - 5) < 1e-9 && bb[0].why === 'TP', 'B: BUY ठीक $5 TP par band');
  const As = backtest(bars, { ma: 5, type: 'SMA', spread: 0.05, exit: 'cross', filter: 'none' });
  ok(Math.abs((A.trades.reduce((s, t) => s + t.pnl, 0) - As.trades.reduce((s, t) => s + t.pnl, 0)) - As.trades.length * 0.05 * BBL) < 1e-6, 'spread har trade par 0.05×10 = $0.50 kaatta');
  ok(Math.abs(sma([1, 2, 3, 4], 2)[3] - 3.5) < 1e-12 && Math.abs(ema([1, 1, 1, 4], 3)[3] - 2.5) < 1e-12, 'SMA / EMA hisaab');
  console.log('selftest pass');
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const a = process.argv.slice(2);
  if (a.includes('--selftest')) selftest();
  else {
    const bids = []; let out = null;
    for (let i = 0; i < a.length; i++) { if (a[i] === '--bid') bids.push(a[++i]); if (a[i] === '--out') out = a[++i]; }
    const seen = new Set(), m1 = [];
    for (const f of bids) for (const b of readCsv(f)) if (!seen.has(b.t)) { seen.add(b.t); m1.push(b); }
    m1.sort((x, y) => x.t - y.t);
    const res = runAll(m1);
    // jaanch: bina spread (kya rule me khud dum hai?) aur 15m / 1h chart par wahi niyam
    res.zeroSpread = runAll(m1, { types: ['SMA'], spreads: [0] }).rows;
    res.tf15 = runAll(m1, { tf: 15, types: ['SMA'], spreads: [0.014, 0.03], exits: ['cross', 'tp5'] }).rows;
    res.tf60 = runAll(m1, { tf: 60, types: ['SMA'], spreads: [0.014, 0.03], exits: ['cross', 'tp5'] }).rows;
    const json = JSON.stringify(res);
    if (out) { fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, 'results.json'), json); }
    console.log(res.from, '→', res.to, 'M5 bars', res.bars, 'rows', res.rows.length);
  }
}
