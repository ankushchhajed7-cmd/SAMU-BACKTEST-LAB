// SAMU SIGNAL LAB — apna BUY/SELL indicator dhoondhna (owner, 11 Dec 2026):
// "achha indicator banao, buy/sell signal dikhe, sirf TP1 rakhenge". Market ke mashhoor niyam (UT Bot, UT Bot + LinReg
// candles (YouTube wala), Supertrend, EMA cross + EMA200, LinReg slope, Hull MA) + random baseline.
// Trade: signal candle (M5) band → agle minute ke open par entry (spread sahit), SL = k × ATR(14) M5, ek hi TP = t × SL doori.
// Ek samay ek trade. mode 'ignore' = trade chalte naye signal chhodo · 'rev' = ulta signal aaye to band + palat.
// Fill M1 bid/ask; ek minute me SL + TP → pehle SL. 24 ghante baad market par band.
// Chunav 2021–2024 (IS) par, jaanch 2025–2026 (OOS) par — OOS par koi setting nahi chuni jaati.
// Usage: node research/signal-lab/bt.mjs [--sym XAUUSD|USDJPY]
import fs from 'fs'; import path from 'path';
import { loadDukascopy, ema, rsi } from '../auto-lab-fx/engine.mjs';
import { loadFx } from '../millionaire-nexus/check.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);

export function toM5(m) {
  const B = { t: [], o: [], h: [], l: [], c: [], i1: [] };
  for (let i = 0; i < m.t.length; i++) {
    const bt = m.t[i] - (m.t[i] % 300), k = B.t.length - 1;
    if (k < 0 || B.t[k] !== bt) { B.t.push(bt); B.o.push(m.o[i]); B.h.push(m.h[i]); B.l.push(m.l[i]); B.c.push(m.c[i]); B.i1.push(i); }
    else { if (m.h[i] > B.h[k]) B.h[k] = m.h[i]; if (m.l[i] < B.l[k]) B.l[k] = m.l[i]; B.c[k] = m.c[i]; B.i1[k] = i; }
  }
  return B;
}
export function atr(B, n) {
  const N = B.c.length, a = new Float64Array(N);
  for (let i = 1; i < N; i++) { const tr = Math.max(B.h[i] - B.l[i], Math.abs(B.h[i] - B.c[i - 1]), Math.abs(B.l[i] - B.c[i - 1])); a[i] = i <= n ? (a[i - 1] * (i - 1) + tr) / i : (a[i - 1] * (n - 1) + tr) / n; }
  return a;
}
export function linreg(src, n) {            // TradingView ta.linreg(src, n, 0)
  const N = src.length, r = new Float64Array(N); const sx = n * (n - 1) / 2, sxx = (n - 1) * n * (2 * n - 1) / 6, d = n * sxx - sx * sx;
  for (let i = n - 1; i < N; i++) { let sy = 0, sxy = 0; for (let k = 0; k < n; k++) { const y = src[i - n + 1 + k]; sy += y; sxy += k * y; } const b = (n * sxy - sx * sy) / d, a0 = (sy - b * sx) / n; r[i] = a0 + b * (n - 1); }
  return r;
}
const sma = (a, n) => { const r = new Float64Array(a.length); let s = 0; for (let i = 0; i < a.length; i++) { s += a[i]; if (i >= n) s -= a[i - n]; r[i] = s / Math.min(i + 1, n); } return r; };
const wma = (a, n) => { const r = new Float64Array(a.length); const w = n * (n + 1) / 2; for (let i = n - 1; i < a.length; i++) { let s = 0; for (let k = 0; k < n; k++) s += a[i - k] * (n - k); r[i] = s / w; } return r; };

// UT Bot Alerts (QuantNomad): ATR trailing stop, key a, ATR c; flip = signal
export function utbot(B, a, c) {
  const at = atr(B, c), N = B.c.length, ts = new Float64Array(N), pos = new Int8Array(N), sig = [];
  ts[0] = B.c[0];
  for (let i = 1; i < N; i++) {
    const s = B.c[i], p = B.c[i - 1], nl = a * at[i], pt = ts[i - 1];
    ts[i] = s > pt && p > pt ? Math.max(pt, s - nl) : s < pt && p < pt ? Math.min(pt, s + nl) : s > pt ? s - nl : s + nl;
    if (p < pt && s > ts[i]) sig.push({ i, side: 1 }); else if (p > pt && s < ts[i]) sig.push({ i, side: -1 });
  }
  return sig;
}
export function supertrend(B, p, mu) {
  const at = atr(B, p), N = B.c.length, sig = []; let up = 0, dn = 0, dir = 1;
  for (let i = 1; i < N; i++) {
    const hl = (B.h[i] + B.l[i]) / 2; let u = hl - mu * at[i], d = hl + mu * at[i];
    u = B.c[i - 1] > up ? Math.max(u, up) : u; d = B.c[i - 1] < dn ? Math.min(d, dn) : d;
    const pd = dir; if (B.c[i] > dn) dir = 1; else if (B.c[i] < up) dir = -1; up = u; dn = d;
    if (i > p && dir !== pd) sig.push({ i, side: dir });
  }
  return sig;
}
const flips = (dirArr, from) => { const sig = []; let last = 0; for (let i = from; i < dirArr.length; i++) { const d = dirArr[i]; if (d && d !== last) { if (last) sig.push({ i, side: d }); last = d; } } return sig; };

export function signalSets(B) {
  const S = {}, N = B.c.length;
  for (const [a, c] of [[1, 10], [2, 10], [3, 10], [2, 1], [1, 1]]) S[`UT a${a} c${c}`] = utbot(B, a, c);
  // YouTube combo: UT Bot + LinReg candles (len 11) — signal tabhi jab LinReg close, uski SMA(7) signal line ki sahi side ho
  const lrc = linreg(B.c, 11), lrs = sma(lrc, 7);
  for (const [a, c] of [[1, 10], [2, 10], [2, 1]]) S[`UT a${a} c${c} + LinReg`] = utbot(B, a, c).filter(x => x.side > 0 ? lrc[x.i] > lrs[x.i] : lrc[x.i] < lrs[x.i]);
  for (const [p, m] of [[10, 3], [10, 2], [14, 4]]) S[`Supertrend ${p}/${m}`] = supertrend(B, p, m);
  { const f = ema(B.c, 9), s = ema(B.c, 21), t = ema(B.c, 200), sg = []; for (let i = 201; i < N; i++) { if (f[i - 1] <= s[i - 1] && f[i] > s[i] && B.c[i] > t[i]) sg.push({ i, side: 1 }); if (f[i - 1] >= s[i - 1] && f[i] < s[i] && B.c[i] < t[i]) sg.push({ i, side: -1 }); } S['EMA 9x21 + EMA200'] = sg; }
  for (const n of [20, 50]) { const lr = linreg(B.c, n), d = new Int8Array(N); for (let i = n + 1; i < N; i++) d[i] = lr[i] > lr[i - 1] ? 1 : lr[i] < lr[i - 1] ? -1 : d[i - 1]; S[`LinReg ${n} slope`] = flips(d, n + 1); }
  { const n = 55, h = Math.round(Math.sqrt(n)); const w1 = wma(B.c, Math.round(n / 2)), w2 = wma(B.c, n), raw = new Float64Array(N); for (let i = 0; i < N; i++) raw[i] = 2 * w1[i] - w2[i]; const hull = wma(raw, h), d = new Int8Array(N); for (let i = n + h + 1; i < N; i++) d[i] = hull[i] > hull[i - 1] ? 1 : hull[i] < hull[i - 1] ? -1 : d[i - 1]; S['Hull 55'] = flips(d, n + h + 1); }
  { // random baseline: UT a2 c10 jitne hi signal, random jagah, random disha (seed fixed)
    let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
    const k = S['UT a2 c10'].length, idx = new Set(); while (idx.size < k) idx.add(250 + Math.floor(rnd() * (N - 260)));
    S['RANDOM (tulna)'] = [...idx].sort((a, b) => a - b).map(i => ({ i, side: rnd() < 0.5 ? 1 : -1 }));
  }
  return S;
}

// trade simulation
export function sim(m, B, at, sig, { slK = 1.5, tpR = 1, mode = 'ignore', maxH = 24 } = {}) {
  const tr = []; let busy = -1;
  const N1 = m.t.length;
  for (let q = 0; q < sig.length; q++) {
    const { i, side } = sig[q]; let j0 = B.i1[i] + 1;
    if (j0 >= N1 || j0 <= busy) continue;
    if (m.t[j0] - B.t[i] > 1800) continue;                        // weekend / gap ke baad purana signal nahi
    const e = side > 0 ? m.ao[j0] : m.o[j0], d = slK * at[i];
    if (!(d > 0)) continue;
    const sl = e - side * d, tp = e + side * tpR * d, tEnd = m.t[j0] + maxH * 3600;
    const jRev = mode === 'rev' ? (() => { for (let r = q + 1; r < sig.length; r++) if (sig[r].side !== side) return B.i1[sig[r].i] + 1; return Infinity; })() : Infinity;
    let pl = null, j = j0, why = '';
    for (; j < N1; j++) {
      const xo = side > 0 ? m.o[j] : m.ao[j], xh = side > 0 ? m.h[j] : m.ah[j], xl = side > 0 ? m.l[j] : m.al[j];
      if (j >= jRev || m.t[j] >= tEnd) { pl = side * (xo - e); why = j >= jRev ? 'REV' : 'TIME'; break; }
      if (side > 0 ? xl <= sl : xh >= sl) { const px = j === j0 ? sl : (side > 0 ? Math.min(sl, xo) : Math.max(sl, xo)); pl = side * (px - e); why = 'SL'; break; }
      if (j > j0 && (side > 0 ? xh >= tp : xl <= tp)) { const px = side > 0 ? Math.max(tp, xo) : Math.min(tp, xo); pl = side * (px - e); why = 'TP'; break; }
    }
    if (pl === null) break;
    tr.push({ t: m.t[j0], side, d, pl, r: pl / d, why });
    busy = mode === 'rev' && why === 'REV' ? j - 1 : j;
  }
  return tr;
}
export function stats(tr) {
  const n = tr.length; if (!n) return { n: 0, R: 0, avgR: 0 };
  let R = 0, w = 0, gw = 0, gl = 0, eq = 0, pk = 0, dd = 0, ls = 0, mls = 0, pl = 0;
  for (const x of tr) { R += x.r; pl += x.pl; if (x.r > 0) { w++; gw += x.r; ls = 0; } else { gl -= x.r; mls = Math.max(mls, ++ls); } eq += x.r; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); }
  return { n, win: +(100 * w / n).toFixed(1), R: +R.toFixed(1), avgR: +(R / n).toFixed(3), pf: gl ? +(gw / gl).toFixed(2) : null, ddR: +dd.toFixed(1), loseRun: mls, pl: +pl.toFixed(0) };
}

if (process.argv[1] && process.argv[1].endsWith('bt.mjs')) {
  const sym = (process.argv.includes('--sym') ? process.argv[process.argv.indexOf('--sym') + 1] : 'XAUUSD').toUpperCase();
  const m = sym === 'XAUUSD' ? loadDukascopy(path.join(HERE, '../../data/dukascopy'), [2021, 2022, 2023, 2024, 2025, 2026]).m1
    : loadFx(path.join(HERE, `../../data/dukascopy-fx/${sym}_M1_2024-01-01_2026-12-12.csv.gz`));
  const B = toM5(m), at = atr(B, 14), S = signalSets(B);
  const yr = t => new Date(t * 1000).getUTCFullYear();
  const isCut = sym === 'XAUUSD' ? 2025 : 2026;           // XAU: IS 2021–24 / OOS 2025–26 · USDJPY: IS 2024–25 / OOS 2026
  const years = [...new Set(m.t.filter((_, i) => i % 100000 === 0).map(yr)), yr(m.t[m.t.length - 1])].filter((v, i, a) => a.indexOf(v) === i);
  console.log(sym, 'M1', m.t.length, 'M5', B.t.length, 'IS <', isCut);
  const rows = [];
  for (const [name, sig] of Object.entries(S)) for (const slK of (process.env.SLK || "1,1.5,2,3").split(",").map(Number)) for (const tpR of [0.5, 1, 1.5, 2]) for (const mode of ['ignore', 'rev']) {
    const tr = sim(m, B, at, sig, { slK, tpR, mode });
    const is = stats(tr.filter(x => yr(x.t) < isCut)), oos = stats(tr.filter(x => yr(x.t) >= isCut));
    const by = Object.fromEntries(years.map(y => [y, stats(tr.filter(x => yr(x.t) === y)).R]));
    rows.push({ name, slK, tpR, mode, all: stats(tr), is, oos, by });
  }
  const pos = rows.filter(r => r.is.avgR > 0 && r.oos.avgR > 0 && r.is.n >= 300);
  console.log(`\n${rows.length} combo · IS aur OOS dono plus (IS ≥300 trade): ${pos.length}`);
  rows.sort((a, b) => b.is.avgR - a.is.avgR);
  console.log('\nIS (chunav) ke top 15 → OOS (jaanch):');
  for (const r of rows.filter(r => r.is.n >= 300).slice(0, 15)) console.log(`${r.name.padEnd(24)} SL ${r.slK}×ATR TP ${r.tpR}R ${r.mode.padEnd(6)} | IS n${r.is.n} win ${r.is.win}% ${r.is.avgR}R/tr | OOS n${r.oos.n} win ${r.oos.win}% ${r.oos.avgR}R/tr R ${r.oos.R} | saal ${Object.values(r.by).join(' ')}`);
  console.log('\nHar niyam ka sabse achha IS combo (OOS ke saath):');
  for (const name of Object.keys(S)) { const b = rows.filter(r => r.name === name && r.is.n >= 100).sort((a, b) => b.is.avgR - a.is.avgR)[0]; if (b) console.log(`${name.padEnd(24)} SL ${b.slK} TP ${b.tpR}R ${b.mode.padEnd(6)} | IS ${b.is.avgR}R/tr (n${b.is.n}) | OOS ${b.oos.avgR}R/tr (n${b.oos.n}, win ${b.oos.win}%)`); }
  fs.writeFileSync(path.join(HERE, `results-${sym}.json`), JSON.stringify(rows));
}
