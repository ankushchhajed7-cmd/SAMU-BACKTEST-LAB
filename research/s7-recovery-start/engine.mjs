// S7 RECOVERY START (Ankush 29 Dec 2026) — PERSONAL FX v11.32 Strategy 7 ka niyam, sirf "recovery kab shuru ho" badalta hai.
// S7 (code se pakka, S7Manage v11.32):
//  - pehla trade aapka (BUY ya SELL 0.01). Ulti taraf $3 (0.01 lot) par LOCK, phir usi taraf har $1 par naya trade.
//  - naya trade sirf sabse door wale BUY se $1 upar / sabse door wale SELL se $1 neeche; beech me kuch nahi; har level ek baar.
//  - lot = max(0.01, doosri taraf ka kul − is taraf ka kul) → palatne ka pehla trade dono taraf barabar karta hai.
//  - SAB trade ka kul (floating + swap) +$0.25 → lock, trail peak − $0.10 (sirf girte kul par), +$0.50 → sab band (S7_TPCapOn true).
//  - SL nahi, alag-alag trade band nahi hote; poori cycle ek saath band.
// Naya: LOCK khulne ke baad (dono taraf trade) grid ruka rehta hai jab tak "start" niyam haan na kahe.
//  start mode 'fresh' : levels = purane sabse door wale level aur start ka bhaav (jo zyada door) → wahan se har $1.
//  start mode 'keep'  : purane levels hi; start par jo level beech me paar ho chuke wo usi bhaav par ek saath (EA MaxLevelsPerTick).
//  start mode 'dir'   : start par signal ki disha me turant ek trade (balance lot), phir 'fresh' jaisa.
// Bhaav = bid. BUY ask (bid + spread) par khulta, SELL bid par. M1 candle andar O→L→H→C (hari) / O→H→L→C (laal).
// Kul bhaav ka seedha (linear) function hai jab tak naya trade na khule → TP / lock / trail ka sahi bhaav nikalta hai.

export const DAY = 86400, HOUR = 3600;

// cfg: u = bhaav per $1 (0.01 lot) [oil 0.10, BTC 100], spread (bhaav), lockGap 3, grid 1, lockUsd .25, tpUsd .5, trailUsd .1,
//      capOn true, swapShort / swapLong ($ per 0.01 per raat, minus = kharcha), tripleDay (5 = Fri), rollHourUTC 21/22, horizonSec
// bars: {t: Int32 sec, o,h,l,c: Float64}; start index i0; firstDir ±1
// startAt(state) → called after each M1 bar close while waiting: returns 0 (ruko) ya {dir} (shuru). waitFn optional (null = turant).
export function runCycle(bars, i0, firstDir, cfg, waitFn) {
  const u = cfg.u, s = cfg.spread, g = cfg.grid ?? 1, lockGap = cfg.lockGap ?? 3;
  const LOCK = cfg.lockUsd ?? 0.25, TP = cfg.tpUsd ?? 0.5, TR = cfg.trailUsd ?? 0.1, capOn = cfg.capOn ?? true;
  const mode = cfg.mode || 'fresh', horizon = cfg.horizonSec ?? 14 * DAY;
  const gP = g * u, EPS = 1e-9;
  // basket = (K*p + C)/u  (K = net lot 0.01 ikaai, BUY +, SELL −; C me open bhaav + spread + swap*u)
  let K = 0, C = 0, nB = 0, nS = 0, nT = 0;
  let hi, lo, armed = false, peak = -Infinity, waiting = false, started = false, lockT = 0, startT = 0;
  let minFl = 0, maxLot = 0, prevB = -Infinity;
  const bk = (p) => (K * p + C) / u;
  const t0 = bars.t[i0], p0 = bars.o[i0];
  const out = { t0, dir: firstDir, locked: false, lockT: 0, startT: 0, wait: 0, end: 0, pl: 0, why: '', minFl: 0, maxLot: 0, trades: 0, startDir: 0 };

  function open(side, fill, units) {
    if (side > 0) { K += units; C -= units * (fill + s); nB += units; }
    else { K -= units; C += units * (fill - s); nS += units; }
    nT++; if (nB + nS > maxLot) maxLot = nB + nS;
  }
  function balLot(side) { return Math.max(1, side > 0 ? nS - nB : nB - nS); }
  function lockedNow() { return nB > 0 && nS > 0; }

  // pehla trade
  open(firstDir, p0, 1);
  if (firstDir > 0) { hi = p0; lo = p0 - lockGap * gP + gP; } else { lo = p0; hi = p0 + lockGap * gP - gP; }
  let lastP = p0;

  function close(p, why, val) { out.end = curT; out.pl = val ?? bk(p); out.why = why; return true; }
  let curT = t0;

  // ek seedhe hisse (a → b) ko chalao; true = cycle band
  function seg(a, b, jump) {
    if (jump) {
      // gap: sab level isi bhaav par
      return atPrice(b, true);
    }
    let p = a;
    const dm = b > a ? 1 : b < a ? -1 : 0;
    if (dm === 0) return atPrice(b, false);
    for (let guard = 0; guard < 100000; guard++) {
      // agla event
      let ev = b, kind = 'end';
      const gridOn = !waiting;
      if (gridOn) {
        if (dm > 0) { const up = hi + gP; if (up <= b + EPS && up >= p - EPS && up < ev + EPS) { ev = up; kind = 'grid'; } }
        else { const dn = lo - gP; if (dn >= b - EPS && dn <= p + EPS && dn > ev - EPS) { ev = dn; kind = 'grid'; } }
      }
      const slope = K * dm; // basket badhta (>0) / ghatta (<0)
      if (K !== 0) {
        const bAt = (x) => (K * x + C) / u;
        const pAt = (val) => (val * u - C) / K;
        if (slope > 0) {
          if (capOn) { const x = pAt(TP); if ((x - p) * dm >= -EPS && (ev - x) * dm >= -EPS && bAt(p) < TP - EPS) { ev = x; kind = 'tp'; } }
          if (!armed) { const x = pAt(LOCK); if ((x - p) * dm >= -EPS && (ev - x) * dm > EPS && bAt(p) < LOCK - EPS) { ev = x; kind = 'arm'; } }
        } else if (slope < 0 && armed) {
          const fl = Math.max(LOCK, peak - TR);
          const x = pAt(fl);
          if (bAt(p) > fl + EPS) { if ((x - p) * dm >= -EPS && (ev - x) * dm >= -EPS) { ev = x; kind = 'trail'; } }
          else { return close(p, 'trail'); }
        }
      }
      // ev tak chalo
      if (slope > 0) { const v = bk(ev); if (v > peak) peak = v; }
      { const v = bk(ev); if (v < minFl) minFl = v; }
      p = ev;
      if (kind === 'end') break;
      if (kind === 'tp') return close(p, 'tp', TP);
      if (kind === 'trail') return close(p, 'trail');
      if (kind === 'arm') { armed = true; if (bk(p) > peak) peak = bk(p); continue; }
      if (kind === 'grid') {
        const side = dm;
        const wasLocked = lockedNow();
        open(side, p, balLot(side));
        if (side > 0) hi = p; else lo = p;
        if (!wasLocked && lockedNow()) onLock(p);
        continue;
      }
    }
    return atPrice(b, false);
  }
  // ek bhaav par sab jaanch (gap ya ruki hui jagah)
  function atPrice(p, jump) {
    let v = bk(p);
    if (v < minFl) minFl = v;
    if (capOn && v >= TP - EPS) return close(p, 'tp');
    if (v > peak) peak = v;
    if (!armed && v >= LOCK - EPS) armed = true;
    if (armed && jump && v <= Math.max(LOCK, peak - TR) + EPS && v < prevB - EPS) return close(p, 'trail');
    if (!waiting) {
      for (let k = 0; k < 10; k++) {
        if (p >= hi + gP - EPS) { const L = hi + gP; const wl = lockedNow(); open(1, p, balLot(1)); hi = L; if (!wl && lockedNow()) onLock(p); }
        else if (p <= lo - gP + EPS) { const L = lo - gP; const wl = lockedNow(); open(-1, p, balLot(-1)); lo = L; if (!wl && lockedNow()) onLock(p); }
        else break;
      }
    }
    return false;
  }
  function onLock(p) {
    out.locked = true; out.lockT = curT; lockT = curT;
    if (waitFn) waiting = true;
  }
  function doStart(p, sig) {
    waiting = false; started = true; startT = curT; out.startT = curT; out.wait = curT - lockT; out.startDir = sig.dir || 0;
    if (mode === 'keep') return atPrice(p, false);
    hi = Math.max(hi, p); lo = Math.min(lo, p);
    if (mode === 'dir' && sig.dir) {
      open(sig.dir, p, balLot(sig.dir));
      if (sig.dir > 0) hi = p; else lo = p;
    }
    return atPrice(p, false);
  }

  // swap
  const rollH = cfg.rollHourUTC ?? 21, triple = cfg.tripleDay ?? 5;
  const swS = cfg.swapShort || 0, swL = cfg.swapLong || 0;
  let nextRoll = Math.floor(t0 / DAY) * DAY + rollH * HOUR; if (nextRoll <= t0) nextRoll += DAY;

  const N = bars.t.length;
  for (let i = i0; i < N; i++) {
    const t = bars.t[i]; curT = t;
    if (t - t0 > horizon) { out.end = t; out.pl = bk(lastP); out.why = 'open'; break; }
    // swap rollover
    while ((swS || swL) && nextRoll <= t) {
      const wd = new Date(nextRoll * 1000).getUTCDay();
      const m = wd === triple ? 3 : (wd === 0 || wd === 6) ? 0 : 1;
      if (m) C += (nS * swS + nB * swL) * m * u;
      nextRoll += DAY;
    }
    const o = bars.o[i], h = bars.h[i], l = bars.l[i], c = bars.c[i];
    const jump = i > i0 && Math.abs(o - lastP) > gP * 0.5;
    let done = false;
    if (i > i0) done = seg(lastP, o, jump); else done = atPrice(o, false);
    if (!done) {
      const pts = c >= o ? [l, h, c] : [h, l, c];
      let a = o;
      for (const x of pts) { if (seg(a, x, false)) { done = true; break; } a = x; prevB = bk(a); }
    }
    lastP = c; prevB = bk(c);
    if (done) break;
    if (waiting) {
      const sig = waitFn(i, { lockT, t, p: c, K, nB, nS });
      if (sig) { curT = t + 60; if (doStart(c, sig)) break; lastP = c; prevB = bk(c); }
    }
    if (i === N - 1) { out.end = t; out.pl = bk(c); out.why = 'dataend'; }
  }
  out.minFl = minFl; out.maxLot = maxLot / 100; out.trades = nT;
  return out;
}
