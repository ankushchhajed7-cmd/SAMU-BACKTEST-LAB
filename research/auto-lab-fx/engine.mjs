// SAMU AUTO LAB FX — shared engine (bt.mjs + gold.mjs dono yahi use karte hain; EA me bhi yahi niyam)
// M1 data object: { t[], o[],h[],l[],c[] (BID), ao[],ah[],al[],ac[] (ASK) }  (unix sec, UTC / Exness server GMT+0)
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';

export const STRATS = ['TREND_PULLBACK', 'BREAKOUT_20', 'RSI_TREND', 'SWEEP_REVERSAL', 'EMA_CROSS'];

// Exness MT5 export (bid OHLC + spread points at bar) -> ask = bid + spread
export function loadExness(dir, sym) {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, sym + 'm_M1.json'), 'utf8'));
  const L = zlib.gunzipSync(fs.readFileSync(path.join(dir, sym + 'm_M1.csv.gz'))).toString().split(/\r?\n/);
  const m = { t: [], o: [], h: [], l: [], c: [], ao: [], ah: [], al: [], ac: [] };
  for (let i = 1; i < L.length; i++) {
    const p = L[i].split('\t'); if (p.length < 6) continue;
    const d = p[0].split('.'), tm = p[1].split(':');
    const sp = +(p[8] || 0) * meta.point, o = +p[2], h = +p[3], l = +p[4], c = +p[5];
    m.t.push(Date.UTC(+d[0], d[1] - 1, +d[2], +tm[0], +tm[1]) / 1000);
    m.o.push(o); m.h.push(h); m.l.push(l); m.c.push(c);
    m.ao.push(o + sp); m.ah.push(h + sp); m.al.push(l + sp); m.ac.push(c + sp);
  }
  return { meta, m1: m };
}

// Dukascopy (dk-merge.mjs output): time bo bh bl bc ao ah al ac
export function loadDukascopy(dir, years) {
  const m = { t: [], o: [], h: [], l: [], c: [], ao: [], ah: [], al: [], ac: [] };
  for (const y of years) {
    const f = path.join(dir, `XAUUSD_M1_${y}.csv.gz`);
    const L = zlib.gunzipSync(fs.readFileSync(f)).toString().split('\n');
    for (let i = 1; i < L.length; i++) {
      const p = L[i].split('\t'); if (p.length < 9) continue;
      const t = +p[0]; if (m.t.length && t <= m.t[m.t.length - 1]) continue;
      m.t.push(t); m.o.push(+p[1]); m.h.push(+p[2]); m.l.push(+p[3]); m.c.push(+p[4]);
      m.ao.push(+p[5]); m.ah.push(+p[6]); m.al.push(+p[7]); m.ac.push(+p[8]);
    }
  }
  return { meta: { symbol: 'XAUUSD', contract: 100, point: 0.001 }, m1: m };
}

// minimum spread lagao (jaise Exness gold ~$0.24): ask = max(ask, bid + minSpread)
export function withMinSpread(m1, minSp) {
  if (!(minSp > 0)) return m1;
  const r = { ...m1, ao: [], ah: [], al: [], ac: [] };
  for (let i = 0; i < m1.t.length; i++) {
    r.ao.push(Math.max(m1.ao[i], m1.o[i] + minSp)); r.ah.push(Math.max(m1.ah[i], m1.h[i] + minSp));
    r.al.push(Math.max(m1.al[i], m1.l[i] + minSp)); r.ac.push(Math.max(m1.ac[i], m1.c[i] + minSp));
  }
  return r;
}

// fixed spread (jaise Exness ka aam $0.24): ask = bid + sp
export function withFixedSpread(m1, sp) {
  return { ...m1, ao: m1.o.map(v => v + sp), ah: m1.h.map(v => v + sp), al: m1.l.map(v => v + sp), ac: m1.c.map(v => v + sp) };
}

export function toM15(m1) {
  const B = { t: [], o: [], h: [], l: [], c: [], sp: [], i0: [] };
  for (let i = 0; i < m1.t.length; i++) {
    const bt = m1.t[i] - (m1.t[i] % 900), k = B.t.length - 1;
    if (k < 0 || B.t[k] !== bt) { B.t.push(bt); B.o.push(m1.o[i]); B.h.push(m1.h[i]); B.l.push(m1.l[i]); B.c.push(m1.c[i]); B.sp.push(m1.ao[i] - m1.o[i]); B.i0.push(i); }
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

export function indicators(B, p = {}) {
  return { pb: ema(B.c, p.pbEma || 20), e9: ema(B.c, 9), e21: ema(B.c, 21), e50: ema(B.c, p.fast || 50), e200: ema(B.c, p.slow || 200), rsi: rsi(B.c), atr: atr(B.h, B.l, B.c) };
}

// signal on CLOSED bar i: +1 BUY, -1 SELL, 0 none
export function signal(st, B, I, i) {
  if (i < 210) return 0;
  const up = I.e50[i] > I.e200[i], dn = I.e50[i] < I.e200[i];
  const c = B.c[i], o = B.o[i];
  switch (st) {
    case 'TREND_PULLBACK':   // trend me EMA20 tak wapas aaya, candle wapas trend side close
      if (up && B.l[i] <= I.pb[i] && c > I.pb[i] && c > o) return 1;
      if (dn && B.h[i] >= I.pb[i] && c < I.pb[i] && c < o) return -1;
      return 0;
    case 'BREAKOUT_20': {
      let hh = -1e9, ll = 1e9; for (let k = i - 20; k < i; k++) { hh = Math.max(hh, B.h[k]); ll = Math.min(ll, B.l[k]); }
      if (up && c > hh) return 1;
      if (dn && c < ll) return -1;
      return 0;
    }
    case 'RSI_TREND':
      if (up && I.rsi[i - 1] < 40 && I.rsi[i] >= 40) return 1;
      if (dn && I.rsi[i - 1] > 60 && I.rsi[i] <= 60) return -1;
      return 0;
    case 'SWEEP_REVERSAL': {
      let hh = -1e9, ll = 1e9; for (let k = i - 20; k < i; k++) { hh = Math.max(hh, B.h[k]); ll = Math.min(ll, B.l[k]); }
      if (B.l[i] < ll && c > ll && c > o) return 1;
      if (B.h[i] > hh && c < hh && c < o) return -1;
      return 0;
    }
    case 'EMA_CROSS':
      if (up && I.e9[i - 1] <= I.e21[i - 1] && I.e9[i] > I.e21[i]) return 1;
      if (dn && I.e9[i - 1] >= I.e21[i - 1] && I.e9[i] < I.e21[i]) return -1;
      return 0;
    case 'TREND_RANDOM':     // null model: trend ki side, random candle (I.rnd[i] = true)
      if (!I.rnd || !I.rnd[i]) return 0;
      return up ? 1 : dn ? -1 : 0;
  }
  return 0;
}

export function usd(sym, meta, diff, px, lot) {
  const v = diff * meta.contract * lot;
  return sym.startsWith('USD') ? v / px : v;
}

// Ek strategy, ek symbol. Ek waqt me ek hi trade. o = { slAtr, tpAtr, holdH, lot, slip, spreadMult, buyOnly, sellOnly }
export function runOne(sym, meta, m1, B, I, st, o) {
  const SL_ATR = o.slAtr ?? 1.5, TP_ATR = o.tpAtr ?? 2.0, HOLD = (o.holdH ?? 12) * 3600, LOT = o.lot ?? 0.01, SLIP = o.slip ?? 0;
  const spSorted = [...B.sp].sort((a, b) => a - b), medSp = spSorted[spSorted.length >> 1];
  const trades = [];
  let free = 0;   // agla signal is bar index se pehle nahi (khula trade)
  for (let i = 210; i < B.t.length - 1; i++) {
    if (i < free) continue;
    const sig = signal(st, B, I, i); if (!sig) continue;
    if (o.buyOnly && sig < 0) continue;
    if (o.sellOnly && sig > 0) continue;
    const j = i + 1, t0 = B.t[j];
    if (t0 - B.t[i] > 3600) continue;                                   // gap (weekend / data hole) ke baad pehla bar nahi
    const d0 = new Date(t0 * 1000), wd = d0.getUTCDay(), hr = d0.getUTCHours();
    if (wd === 6 || wd === 0 || (wd === 5 && hr >= 19) || (wd === 1 && hr < 1)) continue;
    const k0 = B.i0[j], sp = m1.ao[k0] - m1.o[k0];
    if (sp > (o.spreadMult ?? 3) * medSp) continue;                      // spread spike
    const a = I.atr[i]; if (!(a > 0)) continue;
    const entry = sig > 0 ? m1.ao[k0] + SLIP : m1.o[k0] - SLIP;
    const sl = entry - sig * SL_ATR * a, tp = entry + sig * TP_ATR * a;
    let exit = null, why = '', k = k0, same = false;
    const tEnd = t0 + HOLD;
    for (; k < m1.t.length; k++) {
      if (k > k0) {                                                       // time / Friday close (is minute ke open par)
        const dk = new Date(m1.t[k] * 1000), wdk = dk.getUTCDay(), hk = dk.getUTCHours();
        if (m1.t[k] >= tEnd || (wdk === 5 && hk >= 21) || wdk === 6 || wdk === 0) { exit = (sig > 0 ? m1.o[k] : m1.ao[k]) - sig * SLIP; why = 'TIME'; break; }
      }
      // BUY bid par band, SELL ask par band
      const op = sig > 0 ? m1.o[k] : m1.ao[k], lo = sig > 0 ? m1.l[k] : m1.al[k], hi = sig > 0 ? m1.h[k] : m1.ah[k];
      if (k > k0) {                                                       // gap: minute ka open hi SL / TP ke paar
        if (sig > 0 ? op <= sl : op >= sl) { exit = op - sig * SLIP; why = 'SL'; break; }
        if (sig > 0 ? op >= tp : op <= tp) { exit = op - sig * SLIP; why = 'TP'; break; }
      }
      const hitSL = sig > 0 ? lo <= sl : hi >= sl, hitTP = sig > 0 ? hi >= tp : lo <= tp;
      if (hitSL) { exit = sl - sig * SLIP; why = 'SL'; same = hitTP; break; }
      if (hitTP) { exit = tp - sig * SLIP; why = 'TP'; break; }
    }
    if (exit === null) break;                                             // data khatam, trade khula = gina nahi
    const pl = usd(sym, meta, sig * (exit - entry), exit, LOT);
    trades.push({ sym, st, side: sig, t: t0, tOut: m1.t[k], entry, exit, why, pl, same, swap: crossesRollover(t0, m1.t[k]) });
    free = j;
    while (free < B.t.length && B.t[free] + 900 <= m1.t[k]) free++;     // jis M15 me band hua, uske baad wala band bar se signal
  }
  return trades;
}

function crossesRollover(a, b) {   // 22:00 UTC (rollover) paar kiya?
  const day = 86400, r = 22 * 3600;
  const first = Math.floor((a - r) / day) * day + r + day;
  return first <= b;
}

export function stats(tr) {
  let net = 0, gw = 0, gl = 0, w = 0, peak = 0, eq = 0, dd = 0;
  for (const x of [...tr].sort((a, b) => a.tOut - b.tOut)) {
    net += x.pl; if (x.pl > 0) { gw += x.pl; w++; } else gl -= x.pl;
    eq += x.pl; peak = Math.max(peak, eq); dd = Math.max(dd, peak - eq);
  }
  return { n: tr.length, net: +net.toFixed(2), win: tr.length ? +(100 * w / tr.length).toFixed(1) : 0, pf: gl > 0 ? +(gw / gl).toFixed(2) : (gw > 0 ? 99 : 0), dd: +dd.toFixed(2), avg: tr.length ? +(net / tr.length).toFixed(3) : 0 };
}
