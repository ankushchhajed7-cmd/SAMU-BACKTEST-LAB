// CORE 3 SHIELD — shared rules (Lab backtest). EA "SAMU Core3 Shield" me bhi yahi niyam.
// Data: Dukascopy M1 bid + ask, time = unix sec UTC (Exness server bhi GMT+0).
// Teen leg (har ek alag, har trade par SL):
//   G = XAUUSD Asian range breakout (London/NY)       T = EURUSD/GBPUSD H1 trend pullback
//   M = EURGBP/AUDCAD Asian session mean reversion (M15 Bollinger + RSI)
// Phir portfolio: risk budget (DD hadd ke andar), din / hafta loss rok, Friday band.
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');

// ---------- data ----------
export function loadM1(sym, years) {
  const dir = sym === 'XAUUSD' ? path.join(ROOT, 'data/dukascopy') : path.join(ROOT, 'data/dukascopy-fx');
  const parts = [];
  for (const y of years) {
    const f = path.join(dir, `${sym}_M1_${y}.csv.gz`);
    if (!fs.existsSync(f)) continue;
    parts.push(zlib.gunzipSync(fs.readFileSync(f)).toString());
  }
  let n = 0; for (const s of parts) n += s.length / 40 | 0;
  const cap = n + 1000;
  const m = { t: new Float64Array(cap), o: new Float64Array(cap), h: new Float64Array(cap), l: new Float64Array(cap), c: new Float64Array(cap), ao: new Float64Array(cap), ah: new Float64Array(cap), al: new Float64Array(cap), ac: new Float64Array(cap), n: 0 };
  let k = 0;
  for (const s of parts) {
    let p = s.indexOf('\n') + 1;
    while (p > 0 && p < s.length) {
      const e = s.indexOf('\n', p), ln = s.slice(p, e < 0 ? s.length : e); p = e < 0 ? -1 : e + 1;
      const q = ln.split('\t'); if (q.length < 9) continue;
      const t = +q[0]; if (k && t <= m.t[k - 1]) continue;
      if (k >= cap) break;
      m.t[k] = t; m.o[k] = +q[1]; m.h[k] = +q[2]; m.l[k] = +q[3]; m.c[k] = +q[4];
      m.ao[k] = +q[5]; m.ah[k] = +q[6]; m.al[k] = +q[7]; m.ac[k] = +q[8]; k++;
    }
  }
  m.n = k;
  return m;
}

// bars from M1 (bid). sec = 900 (M15), 3600 (H1), 86400 (D1 = UTC din)
export function bars(m, sec) {
  const B = { t: [], o: [], h: [], l: [], c: [], i0: [], i1: [] };
  for (let i = 0; i < m.n; i++) {
    const bt = m.t[i] - (m.t[i] % sec), k = B.t.length - 1;
    if (k < 0 || B.t[k] !== bt) { B.t.push(bt); B.o.push(m.o[i]); B.h.push(m.h[i]); B.l.push(m.l[i]); B.c.push(m.c[i]); B.i0.push(i); B.i1.push(i); }
    else { if (m.h[i] > B.h[k]) B.h[k] = m.h[i]; if (m.l[i] < B.l[k]) B.l[k] = m.l[i]; B.c[k] = m.c[i]; B.i1[k] = i; }
  }
  return B;
}

// ---------- indicators (EA me same formula, MT5 handle nahi) ----------
export function ema(x, n) { const r = new Array(x.length).fill(NaN), a = 2 / (n + 1); let v = NaN; for (let i = 0; i < x.length; i++) { if (i === n - 1) { let s = 0; for (let j = 0; j < n; j++) s += x[j]; v = s / n; } else if (i >= n) v = a * x[i] + (1 - a) * v; r[i] = v; } return r; }
export function sma(x, n) { const r = new Array(x.length).fill(NaN); let s = 0; for (let i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; if (i >= n - 1) r[i] = s / n; } return r; }
export function trs(B) { const r = []; for (let i = 0; i < B.c.length; i++) r.push(i ? Math.max(B.h[i], B.c[i - 1]) - Math.min(B.l[i], B.c[i - 1]) : B.h[i] - B.l[i]); return r; }
export function atr(B, n) { return sma(trs(B), n); } // MT5 iATR = SMA(TR)
export function rsi(x, n) { // Wilder
  const r = new Array(x.length).fill(NaN); let g = 0, l = 0;
  for (let i = 1; i < x.length; i++) {
    const d = x[i] - x[i - 1], up = d > 0 ? d : 0, dn = d < 0 ? -d : 0;
    if (i <= n) { g += up; l += dn; if (i === n) { g /= n; l /= n; r[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); } }
    else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; r[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
  }
  return r;
}
export function bands(x, n, k) { const mid = sma(x, n), up = [], lo = []; for (let i = 0; i < x.length; i++) { if (i < n - 1) { up.push(NaN); lo.push(NaN); continue; } let s = 0; for (let j = i - n + 1; j <= i; j++) s += (x[j] - mid[i]) ** 2; const sd = Math.sqrt(s / n); up.push(mid[i] + k * sd); lo.push(mid[i] - k * sd); } return { mid, up, lo }; }
export function adx(B, n) { // Wilder ADX
  const L = B.c.length, r = new Array(L).fill(NaN); let tr = 0, pd = 0, md = 0, ad = NaN, dxs = [];
  for (let i = 1; i < L; i++) {
    const up = B.h[i] - B.h[i - 1], dn = B.l[i - 1] - B.l[i];
    const p = up > dn && up > 0 ? up : 0, m = dn > up && dn > 0 ? dn : 0;
    const t = Math.max(B.h[i], B.c[i - 1]) - Math.min(B.l[i], B.c[i - 1]);
    if (i <= n) { tr += t; pd += p; md += m; if (i < n) continue; } else { tr = tr - tr / n + t; pd = pd - pd / n + p; md = md - md / n + m; }
    const pdi = tr ? 100 * pd / tr : 0, mdi = tr ? 100 * md / tr : 0, dx = pdi + mdi ? 100 * Math.abs(pdi - mdi) / (pdi + mdi) : 0;
    if (isNaN(ad)) { dxs.push(dx); if (dxs.length === n) { ad = dxs.reduce((a, b) => a + b, 0) / n; r[i] = ad; } }
    else { ad = (ad * (n - 1) + dx) / n; r[i] = ad; }
  }
  return r;
}

// ---------- time helpers (UTC) ----------
export const dow = t => new Date(t * 1000).getUTCDay();
export const hourOf = t => Math.floor((t % 86400) / 3600);
export const minOfDay = t => Math.floor((t % 86400) / 60);
export const dayKey = t => new Date(t * 1000).toISOString().slice(0, 10);
export const yearOf = t => new Date(t * 1000).getUTCFullYear();
// Friday 20:00 UTC = hafta band. Friday 18:00 UTC ke baad nayi entry nahi.
export const isFriClose = t => dow(t) === 5 && minOfDay(t) >= 20 * 60;
export const noNewEntry = t => (dow(t) === 5 && minOfDay(t) >= 18 * 60) || dow(t) === 6 || dow(t) === 0;
// NFP: mahine ka pehla Friday 12:30 UTC (approx, DST me 12:30/13:30) -> 12:00-14:30 UTC nayi entry nahi
export function newsBlock(t) {
  if (dow(t) !== 5) return false; const d = new Date(t * 1000).getUTCDate(); if (d > 7) return false;
  const mm = minOfDay(t); return mm >= 12 * 60 && mm < 14 * 60 + 30;
}

// ---------- trade path on M1 (bid/ask, SL pehle agar ek hi bar me dono) ----------
// dir +1 buy / -1 sell. entry already filled at index i0 price ep. Walk from i0 (same bar after fill: only checks from next bar for SL/TP unless sameBar)
// exitAt(i) -> true = time exit at open of bar i. extra = extra cost per side (price units, added to spread)
export function walk(m, i0, dir, ep, sl, tp, exitAt, extra, be) {
  let slv = sl, beDone = false;
  const risk = Math.abs(ep - sl);
  for (let i = i0 + 1; i < m.n; i++) {
    if (exitAt(m.t[i]) || isFriClose(m.t[i])) {
      const xp = dir > 0 ? m.o[i] - extra : m.ao[i] + extra; return { i, xp, why: isFriClose(m.t[i]) ? 'FRI' : 'TIME' };
    }
    if (dir > 0) {
      if (m.l[i] <= slv) return { i, xp: Math.min(slv, m.o[i]) - extra, why: beDone ? 'BE' : 'SL' };
      if (tp && m.h[i] >= tp) return { i, xp: Math.max(tp, m.o[i]) - extra, why: 'TP' };
      if (be && !beDone && m.h[i] - ep >= be * risk) { slv = ep + 0.1 * risk; beDone = true; }
    } else {
      if (m.ah[i] >= slv) return { i, xp: Math.max(slv, m.ao[i]) + extra, why: beDone ? 'BE' : 'SL' };
      if (tp && m.al[i] <= tp) return { i, xp: Math.min(tp, m.ao[i]) + extra, why: 'TP' };
      if (be && !beDone && ep - m.al[i] >= be * risk) { slv = ep - 0.1 * risk; beDone = true; }
    }
  }
  return null;
}
function mk(sym, leg, dir, m, ie, ep, sl, r) {
  const risk = Math.abs(ep - sl);
  return { sym, leg, dir, te: m.t[ie], tx: m.t[r.i], ep, xp: r.xp, risk, R: dir * (r.xp - ep) / risk, why: r.why };
}

// ---------- LEG G: XAUUSD Asian range breakout ----------
// range 00:00-06:59 UTC; valid jab 0.25 <= W/ATR(D1,14) <= rmax; window 07:00-12:59 UTC buy stop hi+buf / sell stop lo-buf (pehla jo lage);
// SL = range ka doosra sira (-buf); TP = k x SL doori; 20:00 UTC time exit. trend: D1 close vs EMA50 (pichhle din tak) disha filter.
export function legG(m, o = {}) {
  const P = { rmin: 0.25, rmax: 1.0, bufA: 0.02, k: 1.5, trend: false, exitH: 20, extra: 0, be: 0, ...o };
  const D = bars(m, 86400), A = atr(D, 14), E = ema(D.c, 50), out = [];
  for (let d = 15; d < D.t.length; d++) {
    const t0 = D.t[d]; if (dow(t0) === 0 || dow(t0) === 6) continue;
    const ad = A[d - 1]; if (!(ad > 0)) continue;
    let hi = -Infinity, lo = Infinity, i = D.i0[d];
    for (; i <= D.i1[d] && m.t[i] < t0 + 7 * 3600; i++) { if (m.h[i] > hi) hi = m.h[i]; if (m.l[i] < lo) lo = m.l[i]; }
    const W = hi - lo; if (!(W >= P.rmin * ad && W <= P.rmax * ad)) continue;
    const buf = P.bufA * ad, bs = hi + buf, ss = lo - buf;
    const tdir = P.trend ? (D.c[d - 1] > E[d - 1] ? 1 : D.c[d - 1] < E[d - 1] ? -1 : 0) : 0;
    for (; i <= D.i1[d] && m.t[i] < t0 + 13 * 3600; i++) {
      if (noNewEntry(m.t[i]) || newsBlock(m.t[i])) continue;
      const upHit = m.ah[i] >= bs && tdir >= 0, dnHit = m.l[i] <= ss && tdir <= 0;
      if (!upHit && !dnHit) continue;
      let dir = upHit && !dnHit ? 1 : !upHit && dnHit ? -1 : (Math.abs(m.o[i] - hi) < Math.abs(m.o[i] - lo) ? 1 : -1);
      const ep = dir > 0 ? Math.max(bs, m.ao[i]) + P.extra : Math.min(ss, m.o[i]) - P.extra;
      const sl = dir > 0 ? ss : bs, tp = ep + dir * P.k * Math.abs(ep - sl);
      const ex = t => m.t[i] < t && minOfDay(t) >= P.exitH * 60;
      // same-bar SL check (entry bar): agar isi bar ne SL bhi chhua to loss maano
      if ((dir > 0 && m.l[i] <= sl) || (dir < 0 && m.ah[i] >= sl)) { out.push(mk('XAUUSD', 'G', dir, m, i, ep, sl, { i, xp: sl, why: 'SL' })); break; }
      const r = walk(m, i, dir, ep, sl, tp, ex, P.extra, P.be);
      if (r) out.push(mk('XAUUSD', 'G', dir, m, i, ep, sl, r));
      break;
    }
  }
  return out;
}

// ---------- LEG T: H1 trend pullback (EURUSD, GBPUSD) ----------
// H1 bar close par: EMA50 > EMA200, ADX(14) >= adxMin, close EMA20 ke upar wapas (pichhla close EMA20 ke neeche ya barabar) -> BUY (ulta SELL)
// SL = slA x ATR(H1,14), TP = tpR x SL; max 72 ghante; ek symbol par ek trade.
export function legT(m, sym, o = {}) {
  const P = { adxMin: 22, slA: 1.5, tpR: 2, maxH: 72, extra: 0, be: 0, ...o };
  const H = bars(m, 3600), e20 = ema(H.c, 20), e50 = ema(H.c, 50), e200 = ema(H.c, 200), A = atr(H, 14), X = adx(H, 14), out = [];
  let busyUntil = 0;
  for (let k = 201; k < H.t.length - 1; k++) {
    const ie = H.i0[k + 1], te = m.t[ie]; if (te < busyUntil || noNewEntry(te) || newsBlock(te)) continue;
    if (!(X[k] >= P.adxMin)) continue;
    let dir = 0;
    if (e50[k] > e200[k] && H.c[k] > e20[k] && H.c[k - 1] <= e20[k - 1]) dir = 1;
    else if (e50[k] < e200[k] && H.c[k] < e20[k] && H.c[k - 1] >= e20[k - 1]) dir = -1;
    if (!dir) continue;
    const ep = dir > 0 ? m.ao[ie] + P.extra : m.o[ie] - P.extra, sd = P.slA * A[k];
    const sl = ep - dir * sd, tp = ep + dir * P.tpR * sd, tEnd = te + P.maxH * 3600;
    const r = walk(m, ie, dir, ep, sl, tp, t => t >= tEnd, P.extra, P.be);
    if (!r) continue;
    out.push(mk(sym, 'T', dir, m, ie, ep, sl, r)); busyUntil = m.t[r.i] + 60;
  }
  return out;
}

// ---------- LEG M: Asian session mean reversion (EURGBP, AUDCAD) ----------
// M15 bar (shuru 23:00-05:45 UTC) close par: close < BB(20,dev) lower aur RSI(14) < rsiLo -> BUY; ulta SELL.
// TP = signal ke waqt BB middle; SL = slA x ATR(M15,14); 07:00 UTC time exit; ek raat me ek symbol ek trade.
export function legM(m, sym, o = {}) {
  const P = { dev: 2.0, rsiLo: 30, slA: 2.0, exitH: 7, extra: 0, be: 0, ...o };
  const Q = bars(m, 900), b = bands(Q.c, 20, P.dev), R = rsi(Q.c, 14), A = atr(Q, 14), out = [];
  let lastNight = '', busyUntil = 0;
  for (let k = 30; k < Q.t.length - 1; k++) {
    const h = hourOf(Q.t[k]); if (!(h === 23 || h < 6)) continue;
    const ie = Q.i0[k + 1], te = m.t[ie]; if (te < busyUntil || noNewEntry(te) || newsBlock(te)) continue;
    const night = dayKey(Q.t[k] + 3600); if (night === lastNight) continue; // 23:00 wali raat agle din me gini
    let dir = 0;
    if (Q.c[k] < b.lo[k] && R[k] < P.rsiLo) dir = 1; else if (Q.c[k] > b.up[k] && R[k] > 100 - P.rsiLo) dir = -1;
    if (!dir) continue;
    const ep = dir > 0 ? m.ao[ie] + P.extra : m.o[ie] - P.extra, tp = b.mid[k];
    if (dir * (tp - ep) <= 0) continue;
    const sl = ep - dir * P.slA * A[k];
    const tEnd = (() => { const d0 = te - (te % 86400); const x = d0 + P.exitH * 3600; return x > te ? x : x + 86400; })();
    const r = walk(m, ie, dir, ep, sl, tp, t => t >= tEnd, P.extra, P.be);
    if (!r) continue;
    out.push(mk(sym, 'M', dir, m, ie, ep, sl, r)); lastNight = night; busyUntil = m.t[r.i] + 60;
  }
  return out;
}

// ---------- stats ----------
export function stats(tr) {
  const n = tr.length; if (!n) return { n: 0, win: 0, avgR: 0, sumR: 0, pf: 0 };
  let w = 0, s = 0, gp = 0, gl = 0; for (const x of tr) { if (x.R > 0) { w++; gp += x.R; } else gl -= x.R; s += x.R; }
  return { n, win: +(100 * w / n).toFixed(1), avgR: +(s / n).toFixed(3), sumR: +s.toFixed(1), pf: +(gl ? gp / gl : 99).toFixed(2) };
}
export function byYear(tr) { const g = {}; for (const x of tr) (g[yearOf(x.te)] ||= []).push(x); const r = {}; for (const y of Object.keys(g).sort()) r[y] = stats(g[y]); return r; }

// ---------- portfolio: risk budget ----------
// har entry par: budget = capPct - (peak balance se DD) - (khule trades ka risk). risk = min(basePct, budget); risk < minPct -> skip.
// din me realized loss >= dayPct -> us din nayi entry nahi; hafte (Mon UTC) me >= weekPct -> hafta band.
// equity DD (balance peak se) kabhi capPct se upar nahi ja sakta (gap/slippage chhod kar), kyunki har khula trade apne SL par hi band hota hai.
export function portfolio(trades, o = {}) {
  // resetMonth: hadd lagne (budget khatam + koi trade khula nahi) ke baad agle mahine peak = balance (EA me RESET GUARD jaisa). stops = kitni baar hadd lagi
  const P = { start: 100, basePct: 0.25, capPct: 4, minPct: 0.05, dayPct: 1, weekPct: 2.5, maxOpen: 3, resetMonth: true, ...o };
  const ev = [];
  trades.forEach((x, id) => { ev.push({ t: x.te, k: 1, id }); ev.push({ t: x.tx > x.te ? x.tx : x.te + 0.5, k: 0, id }); }); // same-bar SL: exit entry ke baad
  ev.sort((a, b) => a.t - b.t || a.k - b.k);
  let bal = P.start, peak = P.start, maxDD = 0, maxDDeq = 0; const open = new Map(); const taken = [];
  let day = '', dayStart = bal, week = '', weekStart = bal; const monthly = {}; let skipped = 0, stops = 0, stopped = '', worstFromStart = 0; const stopList = [];
  const wk = t => { const d = new Date(t * 1000); const k = (d.getUTCDay() + 6) % 7; return dayKey(t - k * 86400 - (t % 86400)); };
  for (const e of ev) {
    const x = trades[e.id];
    const dk = dayKey(e.t); if (dk !== day) { day = dk; dayStart = bal; }
    const w = wk(e.t); if (w !== week) { week = w; weekStart = bal; }
    if (stopped && P.resetMonth && dk.slice(0, 7) !== stopped && open.size === 0) { peak = bal; stopped = ''; }
    if (e.k === 1) {
      if (stopped) { skipped++; continue; }
      if (open.size >= P.maxOpen) { skipped++; continue; }
      if ([...open.values()].some(v => trades[v.id].sym === x.sym)) { skipped++; continue; }
      if ((dayStart - bal) / dayStart * 100 >= P.dayPct || (weekStart - bal) / weekStart * 100 >= P.weekPct) { skipped++; continue; }
      const ddPct = (peak - bal) / peak * 100, openPct = [...open.values()].reduce((a, v) => a + v.riskUsd, 0) / peak * 100;
      const pct = Math.min(P.basePct, P.capPct - ddPct - openPct);
      if (pct < P.minPct) { skipped++; if (open.size === 0 && P.capPct - ddPct < P.minPct + 1e-9) { stops++; stopped = dk.slice(0, 7); stopList.push(dk); } continue; }
      const riskUsd = pct / 100 * bal;
      open.set(e.id, { id: e.id, riskUsd });
      const worst = (peak - bal + [...open.values()].reduce((a, v) => a + v.riskUsd, 0)) / peak * 100; if (worst > maxDDeq) maxDDeq = worst;
    } else {
      const v = open.get(e.id); if (!v) continue; open.delete(e.id);
      const pnl = x.R * v.riskUsd; bal += pnl; taken.push({ ...x, riskUsd: v.riskUsd, pnl });
      const mk2 = dayKey(e.t).slice(0, 7); monthly[mk2] = (monthly[mk2] || 0) + pnl;
      if (bal > peak) peak = bal; const dd = (peak - bal) / peak * 100; if (dd > maxDD) maxDD = dd;
      if (bal < P.start) worstFromStart = Math.max(worstFromStart, (P.start - bal) / P.start * 100);
      if (!stopped && open.size === 0 && P.capPct - dd < P.minPct + 1e-9) { stops++; stopped = dk.slice(0, 7); stopList.push(dk); }
    }
  }
  const t0 = trades.length ? Math.min(...trades.map(x => x.te)) : 0, t1 = trades.length ? Math.max(...trades.map(x => x.tx)) : 0;
  const yrs = (t1 - t0) / (365.25 * 86400) || 1, cagr = (Math.pow(bal / P.start, 1 / yrs) - 1) * 100;
  const months = Object.keys(monthly).sort(); let negM = 0; for (const k of months) if (monthly[k] < 0) negM++;
  return { final: +bal.toFixed(2), netPct: +((bal / P.start - 1) * 100).toFixed(1), cagr: +cagr.toFixed(1), perMonth: +((Math.pow(1 + cagr / 100, 1 / 12) - 1) * 100).toFixed(2), perDay: +((Math.pow(1 + cagr / 100, 1 / 252) - 1) * 100).toFixed(3), maxDD: +maxDD.toFixed(2), maxDDworst: +maxDDeq.toFixed(2), stops, stopList, worstFromStart: +worstFromStart.toFixed(2), trades: taken.length, skipped, months: months.length, negMonths: negM, taken };
}
