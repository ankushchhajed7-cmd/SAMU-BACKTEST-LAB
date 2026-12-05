// SAMU AUTO LAB FX — multi-strategy leaderboard backtest (video "Market Lab" idea, forex version)
// Data: INVESTOR-ID data/m1 (Exness M1, CSV spread). M1 -> M15 candles; signals on closed M15 bar,
// entry next M15 open (BUY = ask, SELL = bid), SL / TP checked on every M1 bar (same bar dono = SL).
// Leaderboard: strategy x symbol ko PEHLE hisse (IS) par chuno, phir DOOSRE hisse (OOS) par dekho
// (OOS data chunte waqt dekha hi nahi gaya = imaandaar number).
// Usage: node research/auto-lab-fx/bt.mjs [dataDir]   env: SPLIT=2026-10-20 RR=2.0 SLATR=1.5
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';

const DIR = process.argv[2] || '/home/claude/ankushchhajed7-cmd/investor-id/data/m1';
const SYMS = (process.env.SYMS || 'EURUSD,GBPUSD,USDJPY,AUDUSD,USDCAD,USDCHF,NZDUSD,XAUUSD').split(',');
const SPLIT = Date.parse((process.env.SPLIT || '2026-10-20') + 'T00:00:00Z') / 1000;
const SL_ATR = +(process.env.SLATR || 1.5), TP_ATR = +(process.env.TPATR || 2.0);
const MAX_HOLD_H = +(process.env.HOLD || 12);
const LOT = 0.01;
// Leaderboard pass rule (IS par): trades >= MIN_T, profit factor >= MIN_PF, net > 0
const MIN_T = +(process.env.MIN_T || 12), MIN_PF = +(process.env.MIN_PF || 1.2);
export const STRATS = ['TREND_PULLBACK', 'BREAKOUT_20', 'RSI_TREND', 'SWEEP_REVERSAL', 'EMA_CROSS'];

function load(sym) {
  const meta = JSON.parse(fs.readFileSync(path.join(DIR, sym + 'm_M1.json'), 'utf8'));
  const L = zlib.gunzipSync(fs.readFileSync(path.join(DIR, sym + 'm_M1.csv.gz'))).toString().split(/\r?\n/);
  const t = [], o = [], h = [], l = [], c = [], s = [];
  for (let i = 1; i < L.length; i++) {
    const p = L[i].split('\t'); if (p.length < 6) continue;
    const d = p[0].split('.'), tm = p[1].split(':');
    t.push(Date.UTC(+d[0], d[1] - 1, +d[2], +tm[0], +tm[1]) / 1000);
    o.push(+p[2]); h.push(+p[3]); l.push(+p[4]); c.push(+p[5]); s.push(+(p[8] || 0) * meta.point);
  }
  return { meta, m1: { t, o, h, l, c, s } };
}

function toM15(m1) {
  const B = { t: [], o: [], h: [], l: [], c: [], s: [], i0: [] };
  for (let i = 0; i < m1.t.length; i++) {
    const bt = m1.t[i] - (m1.t[i] % 900), k = B.t.length - 1;
    if (k < 0 || B.t[k] !== bt) { B.t.push(bt); B.o.push(m1.o[i]); B.h.push(m1.h[i]); B.l.push(m1.l[i]); B.c.push(m1.c[i]); B.s.push(m1.s[i]); B.i0.push(i); }
    else { B.h[k] = Math.max(B.h[k], m1.h[i]); B.l[k] = Math.min(B.l[k], m1.l[i]); B.c[k] = m1.c[i]; }
  }
  return B;
}

export function ema(a, n) { const r = new Array(a.length); const k = 2 / (n + 1); r[0] = a[0]; for (let i = 1; i < a.length; i++) r[i] = a[i] * k + r[i - 1] * (1 - k); return r; }
export function rsi(c, n = 14) {
  const r = new Array(c.length).fill(50); let g = 0, d = 0;
  for (let i = 1; i < c.length; i++) {
    const ch = c[i] - c[i - 1], up = Math.max(ch, 0), dn = Math.max(-ch, 0);
    if (i <= n) { g += up / n; d += dn / n; } else { g = (g * (n - 1) + up) / n; d = (d * (n - 1) + dn) / n; }
    if (i >= n) r[i] = d === 0 ? 100 : 100 - 100 / (1 + g / d);
  }
  return r;
}
export function atr(h, l, c, n = 14) {
  const r = new Array(c.length).fill(0); let a = 0;
  for (let i = 1; i < c.length; i++) {
    const tr = Math.max(h[i] - l[i], Math.abs(h[i] - c[i - 1]), Math.abs(l[i] - c[i - 1]));
    a = i <= n ? a + tr / n : (a * (n - 1) + tr) / n; r[i] = a;
  }
  return r;
}

// signal on closed bar i: +1 BUY, -1 SELL, 0 none  (EA me same code: Signal())
export function signal(st, B, I, i) {
  if (i < 210) return 0;
  const up = I.e50[i] > I.e200[i], dn = I.e50[i] < I.e200[i];
  const c = B.c[i], o = B.o[i];
  switch (st) {
    case 'TREND_PULLBACK':   // trend me EMA20 tak wapas aaya, candle ne wapas trend side close kiya
      if (up && B.l[i] <= I.e20[i] && c > I.e20[i] && c > o) return 1;
      if (dn && B.h[i] >= I.e20[i] && c < I.e20[i] && c < o) return -1;
      return 0;
    case 'BREAKOUT_20': {    // pichhle 20 candle ka high / low toota, trend ki side
      let hh = -1e9, ll = 1e9; for (let k = i - 20; k < i; k++) { hh = Math.max(hh, B.h[k]); ll = Math.min(ll, B.l[k]); }
      if (up && c > hh) return 1;
      if (dn && c < ll) return -1;
      return 0;
    }
    case 'RSI_TREND':        // trend me RSI 40 ke upar wapas (buy) / 60 ke neeche (sell)
      if (up && I.rsi[i - 1] < 40 && I.rsi[i] >= 40) return 1;
      if (dn && I.rsi[i - 1] > 60 && I.rsi[i] <= 60) return -1;
      return 0;
    case 'SWEEP_REVERSAL': { // 20 candle ka low tod ke wapas upar close (stop hunt) — trend nahi dekhta
      let hh = -1e9, ll = 1e9; for (let k = i - 20; k < i; k++) { hh = Math.max(hh, B.h[k]); ll = Math.min(ll, B.l[k]); }
      if (B.l[i] < ll && c > ll && c > o) return 1;
      if (B.h[i] > hh && c < hh && c < o) return -1;
      return 0;
    }
    case 'EMA_CROSS':        // EMA9 / EMA21 cross, trend ki side
      if (up && I.e9[i - 1] <= I.e21[i - 1] && I.e9[i] > I.e21[i]) return 1;
      if (dn && I.e9[i - 1] >= I.e21[i - 1] && I.e9[i] < I.e21[i]) return -1;
      return 0;
  }
  return 0;
}

function usd(sym, meta, diff, px) {   // 0.01 lot P/L in $
  const v = diff * meta.contract * LOT;
  return sym.startsWith('USD') ? v / px : v;
}

function runOne(sym, meta, m1, B, I, st, medSpread) {
  const trades = [];
  let busyUntil = -1;   // ek strategy-symbol par ek hi trade
  for (let i = 210; i < B.t.length - 1; i++) {
    if (i <= busyUntil) continue;
    const sig = signal(st, B, I, i); if (!sig) continue;
    const j = i + 1, t0 = B.t[j];
    const wd = new Date(t0 * 1000).getUTCDay(), hr = new Date(t0 * 1000).getUTCHours();
    if (wd === 6 || wd === 0 || (wd === 5 && hr >= 19) || (wd === 1 && hr < 1)) continue;   // Friday 19:00 ke baad / weekend / Monday open nahi
    const sp = B.s[j]; if (sp > 3 * medSpread) continue;                                    // spread spike skip
    const a = I.atr[i]; if (!(a > 0)) continue;
    const entry = sig > 0 ? B.o[j] + sp : B.o[j];
    const sl = entry - sig * SL_ATR * a, tp = entry + sig * TP_ATR * a;
    let exit = null, why = '', k = B.i0[j];
    const tEnd = t0 + MAX_HOLD_H * 3600;
    for (; k < m1.t.length; k++) {
      const s1 = m1.s[k];
      const lo = sig > 0 ? m1.l[k] : m1.l[k] + s1, hi = sig > 0 ? m1.h[k] : m1.h[k] + s1;   // BUY bid par band, SELL ask par
      const hitSL = sig > 0 ? lo <= sl : hi >= sl, hitTP = sig > 0 ? hi >= tp : lo <= tp;
      if (hitSL) { exit = sl; why = 'SL'; break; }
      if (hitTP) { exit = tp; why = 'TP'; break; }
      const wdk = new Date(m1.t[k] * 1000).getUTCDay(), hk = new Date(m1.t[k] * 1000).getUTCHours();
      if (m1.t[k] >= tEnd || (wdk === 5 && hk >= 21)) { exit = sig > 0 ? m1.c[k] : m1.c[k] + s1; why = 'TIME'; break; }
    }
    if (exit === null) break;
    const pl = usd(sym, meta, sig * (exit - entry), exit);
    trades.push({ sym, st, side: sig, t: t0, tOut: m1.t[k], entry, exit, why, pl });
    while (busyUntil + 1 < B.t.length && B.t[busyUntil + 1] <= m1.t[k]) busyUntil++;
    if (busyUntil < i) busyUntil = i;
  }
  return trades;
}

export function stats(tr) {
  let net = 0, gw = 0, gl = 0, w = 0, peak = 0, eq = 0, dd = 0;
  for (const x of [...tr].sort((a, b) => a.tOut - b.tOut)) {
    net += x.pl; if (x.pl > 0) { gw += x.pl; w++; } else gl -= x.pl;
    eq += x.pl; peak = Math.max(peak, eq); dd = Math.max(dd, peak - eq);
  }
  return { n: tr.length, net: +net.toFixed(2), win: tr.length ? +(100 * w / tr.length).toFixed(1) : 0, pf: gl > 0 ? +(gw / gl).toFixed(2) : (gw > 0 ? 99 : 0), dd: +dd.toFixed(2) };
}

const all = [];
const board = [];
for (const sym of SYMS) {
  const { meta, m1 } = load(sym);
  const B = toM15(m1);
  const I = { e9: ema(B.c, 9), e20: ema(B.c, 20), e21: ema(B.c, 21), e50: ema(B.c, 50), e200: ema(B.c, 200), rsi: rsi(B.c), atr: atr(B.h, B.l, B.c) };
  const ss = [...B.s].sort((a, b) => a - b), med = ss[ss.length >> 1];
  for (const st of STRATS) {
    const tr = runOne(sym, meta, m1, B, I, st, med);
    all.push(...tr);
    const is = stats(tr.filter(x => x.t < SPLIT)), oos = stats(tr.filter(x => x.t >= SPLIT));
    const pass = is.n >= MIN_T && is.pf >= MIN_PF && is.net > 0;
    board.push({ sym, st, is, oos, pass });
  }
}

const sel = board.filter(b => b.pass);
const selKey = new Set(sel.map(b => b.sym + '|' + b.st));
const selOOS = all.filter(x => x.t >= SPLIT && selKey.has(x.sym + '|' + x.st));
const allOOS = all.filter(x => x.t >= SPLIT), allIS = all.filter(x => x.t < SPLIT);
const res = {
  data: { from: new Date(Math.min(...all.map(x => x.t)) * 1000).toISOString().slice(0, 10), split: new Date(SPLIT * 1000).toISOString().slice(0, 10), to: new Date(Math.max(...all.map(x => x.tOut)) * 1000).toISOString().slice(0, 10) },
  rules: { SL_ATR, TP_ATR, MAX_HOLD_H, LOT, MIN_T, MIN_PF },
  allIS: stats(allIS), allOOS: stats(allOOS),
  selected: sel.map(b => b.sym + ' ' + b.st), selectedIS: stats(all.filter(x => x.t < SPLIT && selKey.has(x.sym + '|' + x.st))), selectedOOS: stats(selOOS),
  first25: stats([...selOOS].sort((a, b) => a.t - b.t).slice(0, 25)),
  board,
};
// OOS hafte-wise (selected)
const wk = {};
for (const x of selOOS) { const d = new Date(x.t * 1000); const m = new Date(d); m.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); const k = m.toISOString().slice(0, 10); (wk[k] = wk[k] || []).push(x); }
res.weeksOOS = Object.entries(wk).sort().map(([k, v]) => ({ week: k, ...stats(v) }));
fs.writeFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), process.env.OUT || 'results.json'), JSON.stringify(res, null, 1));
console.log(JSON.stringify({ data: res.data, rules: res.rules, allIS: res.allIS, allOOS: res.allOOS, selected: res.selected, selectedIS: res.selectedIS, selectedOOS: res.selectedOOS, first25: res.first25, weeksOOS: res.weeksOOS }, null, 1));
for (const b of board) console.log(b.pass ? 'PASS' : '    ', b.sym.padEnd(7), b.st.padEnd(15), 'IS', JSON.stringify(b.is), 'OOS', JSON.stringify(b.oos));
