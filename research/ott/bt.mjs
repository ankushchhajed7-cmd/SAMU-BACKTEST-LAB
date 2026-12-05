// OTT (Optimized Trend Tracker, Anil Ozeksi) backtest — Exness M1 (INVESTOR-ID data/m1).
// Usage: node bt.mjs [dataDir] [SYMBOLS comma]
//   env TFS=5,15,30,60  PCTS=0.2,0.4,0.6,1,1.4  LEN=7  OUT=results.json
//   node bt.mjs --selftest   (OTT math check, synthetic data)
// Rules (TradingView OTT ke same):
//   MAvg = VAR(close, LEN)  [VIDYA: alpha=2/(LEN+1) × |CMO(9)|]
//   longStop/shortStop = MAvg ∓ MAvg×pct%, trend ki taraf hi chalte hain
//   OTT = MT × (200 ± pct)/200 ; signal = MAvg cross OTT[2] (2 bar shift, original jaisa)
//   BUY cross → SELL band + BUY khulo; SELL cross → ulta (hamesha market me, stop-and-reverse)
//   Signal TF candle band hone par, trade agli candle ke open par (pehle M1 bar ka spread)
//   0.01 lot, $10,000, koi SL/TP nahi (OTT ka ulta cross hi exit). Swap/slippage nahi.
import fs from 'fs'; import path from 'path'; import zlib from 'zlib';

export function ott(close, len, pct) {
  const n = close.length, a = 2 / (len + 1);
  const mav = new Float64Array(n), out = new Float64Array(n);
  const ud = new Float64Array(n), dd = new Float64Array(n);
  let ls = 0, ss = 0, lsP = 0, ssP = 0, dir = 1, sUD = 0, sDD = 0;
  for (let i = 0; i < n; i++) {
    const s = close[i];
    ud[i] = i > 0 && s > close[i - 1] ? s - close[i - 1] : 0;
    dd[i] = i > 0 && s < close[i - 1] ? close[i - 1] - s : 0;
    sUD += ud[i]; sDD += dd[i];
    if (i >= 9) { sUD -= ud[i - 9]; sDD -= dd[i - 9]; }
    const cmo = sUD + sDD > 0 ? (sUD - sDD) / (sUD + sDD) : 0;
    const k = a * Math.abs(cmo);
    mav[i] = i === 0 ? s : k * s + (1 - k) * mav[i - 1];   // Pine: VAR[1]=0 se shuru; yahan close se (warmup baad same)
    const m = mav[i], f = m * pct * 0.01;
    lsP = i === 0 ? m - f : ls; ssP = i === 0 ? m + f : ss;
    ls = m - f; if (m > lsP) ls = Math.max(ls, lsP);
    ss = m + f; if (m < ssP) ss = Math.min(ss, ssP);
    if (dir === -1 && m > ssP) dir = 1; else if (dir === 1 && m < lsP) dir = -1;
    const mt = dir === 1 ? ls : ss;
    out[i] = m > mt ? mt * (200 + pct) / 200 : mt * (200 - pct) / 200;
  }
  return { mav, ott: out };
}

export function load(dir, sym) {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, sym + 'm_M1.json'), 'utf8'));
  const L = zlib.gunzipSync(fs.readFileSync(path.join(dir, sym + 'm_M1.csv.gz'))).toString().split(/\r?\n/);
  const t = [], o = [], h = [], l = [], c = [], s = [];
  for (let i = 1; i < L.length; i++) { const p = L[i].split('\t'); if (p.length < 6) continue; const d = p[0].split('.'), tm = p[1].split(':');
    t.push(Date.UTC(+d[0], d[1] - 1, +d[2], +tm[0], +tm[1]) / 1000); o.push(+p[2]); h.push(+p[3]); l.push(+p[4]); c.push(+p[5]); s.push(+(p[8] || 0)); }
  return { meta, t, o, h, l, c, s };
}

// M1 → TF candles (server time blocks)
export function resample(d, tfMin) {
  const B = [], step = tfMin * 60;
  for (let i = 0; i < d.t.length; i++) {
    const k = Math.floor(d.t[i] / step) * step, b = B[B.length - 1];
    if (!b || b.t !== k) B.push({ t: k, o: d.o[i], h: d.h[i], l: d.l[i], c: d.c[i], s: d.s[i] });
    else { b.h = Math.max(b.h, d.h[i]); b.l = Math.min(b.l, d.l[i]); b.c = d.c[i]; }
  }
  return B;
}

function backtest(B, meta, len, pct, opt = {}) {
  const lot = 0.01, bal0 = 10000, warm = opt.warm ?? 200, pt = meta.point, cs = meta.contract;
  const baseUsd = meta.symbol.startsWith('USD');
  const close = B.map(b => b.c), { mav, ott: O } = ott(close, len, pct);
  const usd = (dir, op, cl) => dir * (cl - op) * lot * cs / (baseUsd ? cl : 1);
  let pos = null, bal = bal0, peak = bal0, maxDD = 0; const tr = [];
  const closePos = (i, why) => {
    const b = B[i], sp = b.s * pt, px = pos.dir > 0 ? b.o : b.o + sp;      // BUY bid pe band, SELL ask pe
    const pl = usd(pos.dir, pos.px, px); bal += pl;
    tr.push({ dir: pos.dir, t0: pos.t, t1: b.t, pl, hold: (b.t - pos.t) / 3600, why });
    pos = null;
  };
  for (let i = Math.max(warm, 3); i < B.length; i++) {
    // signal candle i-1 band hui → candle i ke open pe action
    const j = i - 1;
    const up = mav[j] > O[j - 2] && mav[j - 1] <= O[j - 3];
    const dn = mav[j] < O[j - 2] && mav[j - 1] >= O[j - 3];
    const want = up ? 1 : dn ? -1 : 0;
    if (want && (!pos || pos.dir !== want)) {
      if (pos) closePos(i, 'REV');
      const b = B[i], sp = b.s * pt;
      pos = { dir: want, px: want > 0 ? b.o + sp : b.o, t: b.t };
    }
    // floating DD (candle ka sabse bura point)
    let eq = bal;
    if (pos) { const sp = B[i].s * pt; const worst = pos.dir > 0 ? B[i].l : B[i].h + sp; eq += usd(pos.dir, pos.px, worst); }
    if (bal > peak) peak = bal;
    maxDD = Math.max(maxDD, peak - eq);
  }
  if (pos) closePos(B.length - 1, 'END');
  return { trades: tr, net: bal - bal0, maxDD };
}

function stats(r, days) {
  const T = r.trades, w = T.filter(x => x.pl > 0), lo = T.filter(x => x.pl <= 0);
  const gw = w.reduce((a, x) => a + x.pl, 0), gl = -lo.reduce((a, x) => a + x.pl, 0);
  const months = {}; for (const x of T) { const m = new Date(x.t1 * 1000).toISOString().slice(0, 7); months[m] = (months[m] || 0) + x.pl; }
  let st = 0, maxLs = 0; for (const x of T) { st = x.pl <= 0 ? st + 1 : 0; maxLs = Math.max(maxLs, st); }
  const side = d => +T.filter(x => x.dir === d).reduce((a, x) => a + x.pl, 0).toFixed(2);
  return { trades: T.length, buyNet: side(1), sellNet: side(-1), lossStreak: maxLs, perDay: +(T.length / days).toFixed(2), win: +(100 * w.length / (T.length || 1)).toFixed(1),
    net: +r.net.toFixed(2), pf: +(gl ? gw / gl : 0).toFixed(2), maxDD: +r.maxDD.toFixed(2),
    avgWin: +(gw / (w.length || 1)).toFixed(2), avgLoss: +(-gl / (lo.length || 1)).toFixed(2),
    bigWin: +Math.max(0, ...T.map(x => x.pl)).toFixed(2), bigLoss: +Math.min(0, ...T.map(x => x.pl)).toFixed(2),
    holdH: +(T.reduce((a, x) => a + x.hold, 0) / (T.length || 1)).toFixed(1), maxHoldH: +Math.max(0, ...T.map(x => x.hold)).toFixed(1),
    months: Object.entries(months).map(([m, v]) => m.slice(5) + ':' + v.toFixed(0)).join(' ') };
}

function must(c, m) { if (!c) throw new Error("selftest FAIL: " + m); }
function selftest() {
  // 1) seedha upar jaata price → aakhir me BUY trend (MAvg > OTT)
  const up = Array.from({ length: 300 }, (_, i) => 100 + i * 0.5 + Math.sin(i) * 0.3);
  const a = ott(up, 7, 1.4); const n = up.length - 1;
  must(a.mav[n] > a.ott[n], 'uptrend: MAvg > OTT');
  // 2) neeche → SELL trend
  const dn = up.map(x => 400 - x); const b = ott(dn, 7, 1.4);
  must(b.mav[n] < b.ott[n], 'downtrend: MAvg < OTT');
  // 3) longStop kabhi neeche nahi aata jab tak trend up hai: OTT uptrend me non-decreasing
  let ok = true; for (let i = 150; i < n; i++) if (a.ott[i] < a.ott[i - 1] - 1e-9) ok = false;
  must(ok, 'uptrend OTT ratchet');
  // 4) flat price → CMO 0 → MAvg nahi hilta
  const fl = ott(Array(50).fill(10), 7, 1.4); must(Math.abs(fl.mav[49] - 10) < 1e-12, 'flat');
  console.log('selftest OK');
}

if (process.argv[1].endsWith('bt.mjs') && process.argv[2] === '--selftest') { selftest(); }
else if (process.argv[1].endsWith('bt.mjs')) {
  const DIR = process.argv[2] || '/home/claude/ankushchhajed7-cmd/investor-id/data/m1';
  const SYMS = (process.argv[3] || 'XAUUSD,EURUSD,GBPUSD,AUDUSD,NZDUSD,USDJPY,USDCHF,USDCAD').split(',');
  const TFS = (process.env.TFS || '5,15,30,60').split(',').map(Number);
  const PCTS = (process.env.PCTS || '0.2,0.4,0.6,1,1.4').split(',').map(Number);
  const LEN = +(process.env.LEN || 7);
  const out = [];
  for (const sym of SYMS) {
    const d = load(DIR, sym);
    for (const tf of TFS) {
      const B = resample(d, tf), cut = Math.floor(B.length * 0.6);
      for (const pct of PCTS) {
        const days = (B[B.length - 1].t - B[200].t) / 86400;
        const all = stats(backtest(B, d.meta, LEN, pct), days);
        // walk-forward: pehle 60% / baad 40% (dono me warmup alag)
        const a = backtest(B.slice(0, cut), d.meta, LEN, pct), b = backtest(B.slice(cut - 200), d.meta, LEN, pct);
        const row = { sym, tf: 'M' + tf, len: LEN, pct, ...all, wf1: +a.net.toFixed(2), wf2: +b.net.toFixed(2),
          from: new Date(B[200].t * 1000).toISOString().slice(0, 10), to: new Date(B[B.length - 1].t * 1000).toISOString().slice(0, 10) };
        out.push(row); console.log(JSON.stringify(row));
      }
    }
  }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out, null, 1));
}
