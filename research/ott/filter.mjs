// OTT 7 + filters backtest (v0.9.15). M1 par SL/TP simulation.
// Usage: node filter.mjs [dataDir] [SYMBOLS]   env TFS=5,15 PCTS=0.4,0.6,1 OUT=filter-results.json
//        node filter.mjs --selftest
// Entry: OTT cross (MAvg vs OTT[2]) signal candle band hone par, agli candle ke open par — tabhi jab filters haan bolein.
// Exit:  ulta cross (candle open par) · SL / TP (M1 high/low par, ek M1 bar me dono → pehle SL) · data END.
// Filters (har combo):
//   trend: none | H1 | H4  → EMA50 vs EMA200 (band HTF candle), sirf trend ki side
//   adx:   0 | 20 | 25     → signal TF ADX(14) ≥ value
//   sl:    0 | 1.5 | 2     → ATR(14, signal TF) × k ; tp: 0 | 2R
//   sess:  all | ist       → entry sirf 12:30–22:30 IST (London + NY)
// Selection: pehle 60% din (IS) par best chuno (≥ 20 trade), baad ke 40% (OOS) par check.
import fs from 'fs'; import { ott, load } from './bt.mjs';

function bars(d, tfMin) {           // TF candles + pehle M1 bar ka index
  const B = [], step = tfMin * 60;
  for (let i = 0; i < d.t.length; i++) {
    const k = Math.floor(d.t[i] / step) * step, b = B[B.length - 1];
    if (!b || b.t !== k) B.push({ t: k, i0: i, i1: i, o: d.o[i], h: d.h[i], l: d.l[i], c: d.c[i] });
    else { b.h = Math.max(b.h, d.h[i]); b.l = Math.min(b.l, d.l[i]); b.c = d.c[i]; b.i1 = i; }
  }
  return B;
}
const ema = (x, p) => { const a = 2 / (p + 1), o = new Float64Array(x.length); o[0] = x[0]; for (let i = 1; i < x.length; i++) o[i] = a * x[i] + (1 - a) * o[i - 1]; return o; };
function atrAdx(B, p = 14) {       // Wilder ATR + ADX
  const n = B.length, atr = new Float64Array(n), adx = new Float64Array(n);
  let tr = 0, pdm = 0, mdm = 0, ax = 0;
  for (let i = 1; i < n; i++) {
    const h = B[i].h, l = B[i].l, pc = B[i - 1].c, up = h - B[i - 1].h, dn = B[i - 1].l - l;
    const t = Math.max(h - l, Math.abs(h - pc), Math.abs(l - pc));
    const pd = up > dn && up > 0 ? up : 0, md = dn > up && dn > 0 ? dn : 0;
    if (i <= p) { tr += t; pdm += pd; mdm += md; } else { tr = tr - tr / p + t; pdm = pdm - pdm / p + pd; mdm = mdm - mdm / p + md; }
    atr[i] = tr / Math.min(i, p);
    const pdi = tr ? 100 * pdm / tr : 0, mdi = tr ? 100 * mdm / tr : 0, dx = pdi + mdi ? 100 * Math.abs(pdi - mdi) / (pdi + mdi) : 0;
    ax = i <= p ? dx : (ax * (p - 1) + dx) / p; adx[i] = ax;
  }
  return { atr, adx };
}
// HTF trend at time T: last HTF candle jo T tak band ho chuki
function htfTrend(d, min) {
  const H = bars(d, min), c = H.map(b => b.c), e50 = ema(c, 50), e200 = ema(c, 200), step = min * 60;
  return T => { let lo = 0, hi = H.length - 1, k = -1;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (H[m].t + step <= T) { k = m; lo = m + 1; } else hi = m - 1; }
    return k < 200 ? 0 : e50[k] > e200[k] ? 1 : e50[k] < e200[k] ? -1 : 0; };
}

export function run(d, meta, B, ind, cfg, from = 0, to = Infinity) {
  const lot = 0.01, pt = meta.point, cs = meta.contract, base = meta.symbol.startsWith('USD');
  const usd = (dir, op, cl) => dir * (cl - op) * lot * cs / (base ? cl : 1);
  const { mav, O, atr, adx, trend } = ind;
  let pos = null, bal = 0, peak = 0, maxDD = 0, last = -1; const T = [];
  const close = (px, t, why) => { const pl = usd(pos.dir, pos.px, px); bal += pl; T.push({ dir: pos.dir, pl, why, t0: pos.t, t1: t }); pos = null; };
  for (let i = 203; i < B.length; i++) {
    const b = B[i]; if (b.t < from) continue; if (b.t >= to) break;
    const j = i - 1, sp0 = d.s[b.i0] * pt;
    const sig = mav[j] > O[j - 2] && mav[j - 1] <= O[j - 3] ? 1 : mav[j] < O[j - 2] && mav[j - 1] >= O[j - 3] ? -1 : 0;
    if (sig && pos && pos.dir !== sig) close(pos.dir > 0 ? b.o : b.o + sp0, b.t, 'REV');
    if (sig && !pos) {
      let ok = true;
      if (cfg.trend && trend[cfg.trend](b.t) !== sig) ok = false;
      if (cfg.adx && adx[j] < cfg.adx) ok = false;
      if (cfg.sess) { const m = ((b.t / 60 + 330) % 1440 + 1440) % 1440; if (m < 750 || m >= 1350) ok = false; }   // 12:30–22:30 IST
      if (ok) {
        const px = sig > 0 ? b.o + sp0 : b.o, slD = cfg.sl ? atr[j] * cfg.sl : 0;
        pos = { dir: sig, px, t: b.t, sl: slD ? px - sig * slD : 0, tp: slD && cfg.tp ? px + sig * slD * cfg.tp : 0 };
      }
    }
    last = b.i1;
    for (let k = b.i0; k <= b.i1; k++) {       // M1 andar SL / TP
      if (!pos) break;
      const sp = d.s[k] * pt, o = d.o[k], h = d.h[k], l = d.l[k];
      if (pos.dir > 0) {                        // BUY: bid par band
        if (pos.sl && l <= pos.sl) { close(Math.min(o, pos.sl), d.t[k], 'SL'); break; }
        if (pos.tp && h >= pos.tp) { close(Math.max(o, pos.tp), d.t[k], 'TP'); break; }
      } else {                                  // SELL: ask par band
        if (pos.sl && h + sp >= pos.sl) { close(Math.max(o + sp, pos.sl), d.t[k], 'SL'); break; }
        if (pos.tp && l + sp <= pos.tp) { close(Math.min(o + sp, pos.tp), d.t[k], 'TP'); break; }
      }
      const eq = bal + usd(pos.dir, pos.px, pos.dir > 0 ? l : h + sp);
      if (bal > peak) peak = bal; maxDD = Math.max(maxDD, peak - eq);
    }
    if (bal > peak) peak = bal; maxDD = Math.max(maxDD, peak - bal);
  }
  if (pos && last >= 0) { const k = last; close(pos.dir > 0 ? d.c[k] : d.c[k] + d.s[k] * pt, d.t[k], 'END'); }
  const w = T.filter(x => x.pl > 0), gw = w.reduce((a, x) => a + x.pl, 0), gl = -T.filter(x => x.pl <= 0).reduce((a, x) => a + x.pl, 0);
  const side = s => +T.filter(x => x.dir === s).reduce((a, x) => a + x.pl, 0).toFixed(2);
  const mon = {}; for (const x of T) { const m = new Date(x.t1 * 1000).toISOString().slice(5, 7); mon[m] = (mon[m] || 0) + x.pl; }
  let st = 0, ls = 0; for (const x of T) { st = x.pl <= 0 ? st + 1 : 0; ls = Math.max(ls, st); }
  return { trades: T.length, net: +bal.toFixed(2), dd: +maxDD.toFixed(2), pf: +(gl ? gw / gl : gw ? 99 : 0).toFixed(2), win: +(100 * w.length / (T.length || 1)).toFixed(1),
    buy: side(1), sell: side(-1), streak: ls, holdH: +(T.reduce((a, x) => a + (x.t1 - x.t0), 0) / 3600 / (T.length || 1)).toFixed(1),
    months: Object.entries(mon).map(([m, v]) => m + ':' + v.toFixed(0)).join(' '),
    exits: ['REV', 'SL', 'TP', 'END'].map(k => k + ' ' + T.filter(x => x.why === k).length).join(', ') };
}

export function indicators(d, B, pct) {
  const { mav, ott: O } = ott(B.map(b => b.c), 7, pct), { atr, adx } = atrAdx(B);
  return { mav, O, atr, adx, trend: { H1: htfTrend(d, 60), H4: htfTrend(d, 240) } };
}

function selftest() {
  const must = (c, m) => { if (!c) throw new Error('selftest FAIL: ' + m); };
  // synthetic: 3 din upar, phir neeche, M1 (point 0.001, contract 100 = gold)
  const N = 6000, d = { t: [], o: [], h: [], l: [], c: [], s: [] };
  for (let i = 0; i < N; i++) { const p = 3000 + (i < 3000 ? i * 0.05 : 150 - (i - 3000) * 0.05) + Math.sin(i / 7) * 0.4;
    d.t.push(1790000000 + i * 60); d.o.push(p); d.h.push(p + 0.3); d.l.push(p - 0.3); d.c.push(p + 0.1); d.s.push(200); }
  const meta = { symbol: 'XAUUSDm', point: 0.001, contract: 100 }, B = bars(d, 15), ind = indicators(d, B, 0.4);
  const r0 = run(d, meta, B, ind, {});
  must(r0.trades >= 1, 'koi trade nahi');
  const r1 = run(d, meta, B, ind, { sl: 0.01 });           // bahut tight SL → SL exits
  must(/SL [1-9]/.test(r1.exits), 'SL kaam nahi kiya');
  const r2 = run(d, meta, B, ind, { adx: 101 });           // ADX > 100 kabhi nahi → 0 trade
  must(r2.trades === 0, 'ADX filter');
  const r3 = run(d, meta, B, ind, { sess: true });
  must(r3.trades <= r0.trades, 'session filter');
  console.log('selftest OK', r0.exits, '|', r1.exits);
}

if (process.argv[2] === '--selftest') selftest();
else if (process.argv[1].endsWith('filter.mjs')) {
  const DIR = process.argv[2] || '/home/claude/ankushchhajed7-cmd/investor-id/data/m1';
  const SYMS = (process.argv[3] || 'XAUUSD').split(',');
  const TFS = (process.env.TFS || '5,15').split(',').map(Number), PCTS = (process.env.PCTS || '0.4,0.6,1').split(',').map(Number);
  const out = [];
  for (const sym of SYMS) {
    const d = load(DIR, sym);
    for (const tf of TFS) {
      const B = bars(d, tf), t0 = B[203].t, t1 = B[B.length - 1].t, cut = t0 + (t1 - t0) * 0.6;
      for (const pct of PCTS) {
        const ind = indicators(d, B, pct);
        for (const trend of ['', 'H1', 'H4']) for (const adx of [0, 20, 25]) for (const sl of [0, 1.5, 2]) for (const tp of sl ? [0, 2] : [0]) for (const sess of [false, true]) {
          const cfg = { trend, adx, sl, tp, sess };
          const all = run(d, d.meta, B, ind, cfg), is = run(d, d.meta, B, ind, cfg, 0, cut), oos = run(d, d.meta, B, ind, cfg, cut);
          out.push({ sym, tf: 'M' + tf, pct, ...cfg, ...all, isNet: is.net, isTr: is.trades, isDD: is.dd, oosNet: oos.net, oosTr: oos.trades, oosDD: oos.dd, oosBuy: oos.buy, oosSell: oos.sell,
            cut: new Date(cut * 1000).toISOString().slice(0, 10) });
        }
      }
    }
  }
  if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(out));
  console.log('rows', out.length);
}
