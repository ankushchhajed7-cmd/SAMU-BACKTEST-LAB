// HEDGE GRID (Ankush, 15 Dec 2026): "1 BUY / 1 SELL ulta-pulta hedge, choppy market me DD bahut badhta hai —
// ATR gap, ADX filter, 1:1 lock, pakki hadd se kam hoga kya?"
// Base = GRIDHEDGEEA v3.1 jaisa: Supertrend(H1 10,3) disha + ADX(14) >= 22 par pehla trade (market), uske baad
// har trade ke ulte side ka STOP order `gap` duri par (BUY @P -> SELL STOP P-gap; SELL @P -> BUY STOP P+gap).
// Lot 1.5x (0.01, 0.02, 0.03, 0.05, 0.08, 0.12, 0.18, 0.27, 0.41, 0.50 max) ya 1:1 (sab 0.01).
// Exit: average TP (net disha me breakeven + $dist => basket P/L >= dist x net lot), DD $ hadd, equity stop %,
// 120 ghante time stop. Weekend: Friday 08:30 UTC -> Monday 01:30 UTC naya chain nahi (purana chalta rehta).
// Options (har ek alag jaanchne ke liye):
//   gapMode 'fixed' (gap $) | 'ladder' (gap + inc x level, GRIDHEDGEEA v1.3) | 'atr' (ATR(14) x mults[level], H1 ya M15)
//   chop: ADX(14 H1) < chopAdx ho to naya hedge (pending) nahi bharta — "ruko". ADX wapas upar aaye aur price paar ho
//         to market par bharta.
//   lock: true = sab leg 0.01 (martingale nahi) + pair close: jeetne wale legs + sabse bura harne wala leg milkar
//         >= +$pairMin ho to un sab ko band (jeet ke paise se haar ka hissa kaatna). Bache legs se chain chalti rehti.
//   maxL: zyada se zyada khule leg · eqStop: chain floating <= -eqStop x balance => sab band · ddUsd: chain floating <= -$ => sab band
// Data: Dukascopy XAUUSD M1 bid + ask (UTC) 2021-01-03 -> 2026-12-04. Kharcha: asli bid/ask (ya fixed spread), swap/din.
// Har M1 bar me raasta: O -> (pehle paas wala sira) -> doosra sira -> C; har tukde me level paar = usi level par bhare
// (bar open pehle se paar ho to open par = slippage). TP / stop ka price linear hal se exact.
// Usage: node research/hedge-grid/bt.mjs --selftest
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');

export function loadM1(years = [2021, 2022, 2023, 2024, 2025, 2026]) {
  const rows = [];
  for (const y of years) {
    const lines = zlib.gunzipSync(fs.readFileSync(path.join(ROOT, 'data/dukascopy', `XAUUSD_M1_${y}.csv.gz`))).toString().split('\n');
    for (let i = 1; i < lines.length; i++) { const c = lines[i].split('\t'); if (c.length >= 9) rows.push(c); }
  }
  const n = rows.length;
  const M = { n, t: new Float64Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n), s: new Float64Array(n) };
  rows.forEach((c, i) => { M.t[i] = +c[0]; M.o[i] = +c[1]; M.h[i] = +c[2]; M.l[i] = +c[3]; M.c[i] = +c[4]; M.s[i] = Math.max(0, +c[5] - +c[1]); });
  return M;
}

function bars(M, sec) {
  const B = []; let cur = null;
  for (let i = 0; i < M.n; i++) {
    const k = Math.floor(M.t[i] / sec);
    if (!cur || cur.k !== k) { cur = { k, o: M.o[i], h: M.h[i], l: M.l[i], c: M.c[i], i0: i, i1: i }; B.push(cur); }
    else { if (M.h[i] > cur.h) cur.h = M.h[i]; if (M.l[i] < cur.l) cur.l = M.l[i]; cur.c = M.c[i]; cur.i1 = i; }
  }
  return B;
}
function wilderATR(B, n) {
  const a = new Float64Array(B.length).fill(NaN); let s = 0;
  for (let j = 1; j < B.length; j++) {
    const tr = Math.max(B[j].h - B[j].l, Math.abs(B[j].h - B[j - 1].c), Math.abs(B[j].l - B[j - 1].c));
    if (j <= n) { s += tr; if (j === n) a[j] = s / n; } else a[j] = (a[j - 1] * (n - 1) + tr) / n;
  }
  return a;
}
function adx(B, n = 14) {
  const out = new Float64Array(B.length).fill(NaN);
  let tr = 0, pd = 0, md = 0, dxs = 0, cnt = 0, ad = NaN;
  for (let j = 1; j < B.length; j++) {
    const up = B[j].h - B[j - 1].h, dn = B[j - 1].l - B[j].l;
    const p = up > dn && up > 0 ? up : 0, m = dn > up && dn > 0 ? dn : 0;
    const t = Math.max(B[j].h - B[j].l, Math.abs(B[j].h - B[j - 1].c), Math.abs(B[j].l - B[j - 1].c));
    if (j <= n) { tr += t; pd += p; md += m; if (j < n) continue; }
    else { tr = tr - tr / n + t; pd = pd - pd / n + p; md = md - md / n + m; }
    const pdi = tr ? 100 * pd / tr : 0, mdi = tr ? 100 * md / tr : 0;
    const dx = pdi + mdi ? 100 * Math.abs(pdi - mdi) / (pdi + mdi) : 0;
    if (isNaN(ad)) { dxs += dx; cnt++; if (cnt === n) { ad = dxs / n; out[j] = ad; } }
    else { ad = (ad * (n - 1) + dx) / n; out[j] = ad; }
  }
  return out;
}
function supertrend(B, n = 10, mult = 3) {
  const atr = wilderATR(B, n), dir = new Int8Array(B.length);
  let fu = NaN, fl = NaN, d = 1;
  for (let j = 0; j < B.length; j++) {
    if (isNaN(atr[j])) continue;
    const mid = (B[j].h + B[j].l) / 2, bu = mid + mult * atr[j], bl = mid - mult * atr[j];
    const pc = B[j - 1].c;
    fu = isNaN(fu) || bu < fu || pc > fu ? bu : fu;
    fl = isNaN(fl) || bl > fl || pc < fl ? bl : fl;
    if (d === 1 && B[j].c < fl) d = -1; else if (d === -1 && B[j].c > fu) d = 1;
    dir[j] = d;
  }
  return dir;
}

// har M1 bar ke liye "pichhla band H1 / M15" ke indicator
export function prep(M) {
  const H1 = bars(M, 3600), M15 = bars(M, 900);
  const st = supertrend(H1), ad = adx(H1), a1 = wilderATR(H1, 14), a15 = wilderATR(M15, 14);
  const n = M.n, stDir = new Int8Array(n), adxA = new Float32Array(n).fill(NaN), atrH1 = new Float32Array(n).fill(NaN), atrM15 = new Float32Array(n).fill(NaN), volR = new Float32Array(n).fill(NaN);
  // ATR(H1) / pichhle 480 H1 (≈20 din) ka ausat ATR — "aaj kitna tez"
  const vr = new Float64Array(H1.length).fill(NaN); { let sum = 0, cnt = 0; for (let j = 0; j < H1.length; j++) { if (!isNaN(a1[j])) { sum += a1[j]; cnt++; } if (j >= 480 && !isNaN(a1[j - 480])) { sum -= a1[j - 480]; cnt--; } if (cnt >= 240) vr[j] = a1[j] / (sum / cnt); } }
  const fill = (B, f) => { for (let j = 1; j < B.length; j++) for (let i = B[j].i0; i <= B[j].i1; i++) f(i, j - 1); };
  fill(H1, (i, j) => { stDir[i] = st[j]; adxA[i] = ad[j]; atrH1[i] = a1[j]; volR[i] = vr[j]; });
  fill(M15, (i, j) => { atrM15[i] = a15[j]; });
  return { stDir, adx: adxA, atrH1, atrM15, volR };
}

export const DEF = {
  bal: 5000, spread: null, swap: 0.3,   // spread null = Dukascopy asli; number = fixed $; swap $ per 0.01 lot per raat (Wed x3)
  entryAdx: 22,
  gapMode: 'fixed', gap: 5, inc: 2, atrTf: 'H1', mults: [1, 1.5, 2], minGap: 1,
  lotMode: 'mult', mult: 1.5, lotMax: 50,  // lot units: 1 = 0.01
  dist: 5,                                // avg TP: breakeven se $dist (basket >= dist x net units)
  maxL: 12, ddUsd: 1000, eqStop: 0, maxHours: 120,
  chop: 0,                                // >0 = ADX < chop ho to naya hedge nahi bharta
  lock: false, pairMin: 0.5,
  // 19 Dec (bade ek-tarfa move ke liye):
  cooldownH: 0,      // stop (DD / eq / time) ke baad itne ghante naya chain nahi
  trendBlock: 0,     // >0: naya leg trend ke khilaaf (ST H1 ulta) aur ADX >= trendBlock ho to nahi bharta (ruko)
  volBreak: 0,       // >0: ATR(H1) / 20 din ausat >= volBreak ho to naya chain nahi
  volClose: false,   // volBreak par chalta chain bhi band (agar floating < 0)
  dayLoss: 0,        // >0: din (UTC) ka pakka nuksan <= -dayLoss ho to us din naya chain nahi
  acctDD: 0,         // >0: khata peak se $acctDD neeche => sab band + pauseDays din ruko (pakki hadd)
  pauseDays: 7,
  curve: false,      // true: har M1 bar ka equity (Float32Array)
  // 19 Dec Part 3 (kamai): trend wale chain ko daudne do
  trailStart: 0,     // >0: basket net disha me +trailStart (price $) aage jaaye to trailing chalu
  trailGap: 0,       // trailing: sabse achhe price se itna (price $) wapas aaye to sab band
  atrUnits: false,   // true: dist, trailStart, trailGap = ATR(H1, chain shuru par) ke guna
  noTP: false,       // true: fixed avg TP nahi (sirf trailing / stop)
  sess: null,        // [fromH, toH] UTC: naya chain sirf is samay (jaise [7, 17] London + NY)
  from: 0, to: Infinity,
};

const lotSeq = (C) => { const a = [1]; while (a.length < 40) a.push(Math.min(C.lotMax, Math.floor(a[a.length - 1] * C.mult + 0.5))); return a; };

export function run(M, P, cfg = {}) {
  const C = { ...DEF, ...cfg };
  const LOTS = lotSeq(C);
  const lotFor = (n) => (C.lock || C.lotMode === 'fixed') ? 1 : LOTS[Math.min(n, LOTS.length - 1)];
  const atrA = C.atrTf === 'M15' ? P.atrM15 : P.atrH1;
  let legs = [];            // {d, k, p, t}
  let pend = null;          // {d, L}
  let realized = 0, chainStart = 0, chainReal = 0, chainMaxL = 0;
  let peak = C.bal, maxDD = 0, minEq = C.bal, worstFloat = 0;
  let opened = 0, chains = 0, tpHits = 0, ddHits = 0, eqHits = 0, timeHits = 0, pairCloses = 0, swapPaid = 0, blown = 0;
  const byYear = {}, deepest = new Array(41).fill(0);
  const yearOf = (t) => new Date(t * 1000).getUTCFullYear();
  const addY = (t, v) => { const y = yearOf(t); byYear[y] = (byYear[y] || 0) + v; };
  let s = 0, cur = 0, i = 0;
  let chainAtr = 0, tPeak = -Infinity, gPeak = C.bal, blockUntil = 0, dayKey = -1, dayReal = 0, worstChain = 0, acctStops = 0, volCloses = 0, trendWaits = 0;
  const curve = C.curve ? new Float32Array(M.n) : null;

  const gapFor = (n, idx) => {
    if (C.gapMode === 'fixed') return C.gap;
    if (C.gapMode === 'ladder') return C.gap + C.inc * (n - 1);
    const a = atrA[idx]; const m = C.mults[Math.min(n - 1, C.mults.length - 1)];
    return Math.max(C.minGap, (isNaN(a) ? C.gap : a) * m);
  };
  const setPend = (idx) => {
    if (!legs.length || legs.length >= C.maxL) { pend = null; return; }
    const last = legs[legs.length - 1], g = gapFor(legs.length, idx);
    pend = { d: -last.d, L: last.d === 1 ? last.p - g : last.p + g };
  };
  // basket P/L at bid b (spread s): buy legs close at bid, sell legs close at ask = b + s
  const pl = (b) => { let v = 0; for (const x of legs) v += x.d === 1 ? x.k * (b - x.p) : x.k * (x.p - b - s); return v; };
  const lin = () => { let N = 0, c = 0; for (const x of legs) { if (x.d === 1) { N += x.k; c -= x.k * x.p; } else { N -= x.k; c += x.k * (x.p - s); } } return { N, c }; };
  const closeAll = (b, why) => {
    const v = pl(b); realized += v; chainReal += v; addY(cur, v);
    if (why === 'tp' || why === 'trail') tpHits++; else if (why === 'dd') ddHits++; else if (why === 'eq') eqHits++; else if (why === 'time') timeHits++;
    deepest[Math.min(chainMaxL, 40)]++;
    dayReal += v;
    if (chainReal < worstChain) worstChain = chainReal;
    if (C.cooldownH && (why === 'dd' || why === 'eq' || why === 'time' || why === 'vol')) blockUntil = Math.max(blockUntil, cur + C.cooldownH * 3600);
    legs = []; pend = null;
  };
  const open = (d, price, idx) => { tPeak = -Infinity; legs.push({ d, k: lotFor(legs.length), p: price, t: cur }); opened++; if (legs.length > chainMaxL) chainMaxL = legs.length; setPend(idx); };
  const pairClose = (b) => {
    // jeetne wale legs + sabse bura harne wala: milkar >= pairMin => band
    let win = 0, worst = null, wv = 0;
    const vals = legs.map((x) => x.d === 1 ? x.k * (b - x.p) : x.k * (x.p - b - s));
    vals.forEach((v, j) => { if (v > 0) win += v; else if (v < wv) { wv = v; worst = j; } });
    if (worst === null || win + wv < C.pairMin) return false;
    const keep = [], take = [];
    vals.forEach((v, j) => (v > 0 || j === worst ? take : keep).push(j));
    if (!keep.length) return false; // sab band = normal TP se hoga
    const v = win + wv; realized += v; chainReal += v; addY(cur, v); pairCloses++;
    legs = keep.map((j) => legs[j]);
    return true;
  };

  const weekend = (t) => { const d = new Date(t * 1000), wd = d.getUTCDay(), m = d.getUTCHours() * 60 + d.getUTCMinutes(); return (wd === 5 && m >= 510) || wd === 6 || (wd === 0) || (wd === 1 && m < 90); };
  let lastRoll = -1;

  for (i = 0; i < M.n; i++) {
    cur = M.t[i];
    if (cur < C.from || cur >= C.to) continue;
    s = C.spread == null ? M.s[i] : C.spread;
    // swap: 21:00 UTC rollover
    const day = Math.floor((cur - 21 * 3600) / 86400);
    if (lastRoll >= 0 && day !== lastRoll && legs.length) {
      let k = 0; for (const x of legs) k += x.k;
      const wd = new Date((day * 86400 + 21 * 3600) * 1000).getUTCDay();
      const cost = C.swap * k * (wd === 3 ? 3 : 1); realized -= cost; chainReal -= cost; swapPaid += cost; addY(cur, -cost);
    }
    lastRoll = day;

    const dk = Math.floor(cur / 86400); if (dk !== dayKey) { dayKey = dk; dayReal = 0; }
    if (C.volBreak && C.volClose && legs.length && P.volR[i] >= C.volBreak && pl(M.o[i]) < 0) { closeAll(M.o[i], 'vol'); volCloses++; }
    // naya chain: bar open par
    if (!legs.length && !weekend(cur) && P.stDir[i] !== 0 && P.adx[i] >= C.entryAdx && cur >= blockUntil
        && !(C.volBreak && P.volR[i] >= C.volBreak) && !(C.dayLoss && dayReal <= -C.dayLoss)
        && !(C.sess && (((cur % 86400) / 3600) < C.sess[0] || ((cur % 86400) / 3600) >= C.sess[1]))) {
      const d = P.stDir[i]; chains++; chainStart = cur; chainReal = 0; chainMaxL = 0; tPeak = -Infinity;
      chainAtr = isNaN(P.atrH1[i]) ? 5 : P.atrH1[i];
      open(d, d === 1 ? M.o[i] + s : M.o[i], i);
    }
    if (legs.length && C.maxHours && cur - chainStart >= C.maxHours * 3600) closeAll(M.o[i], 'time');

    // raasta
    const up = M.c[i] >= M.o[i];
    const pts = up ? [M.o[i], M.l[i], M.h[i], M.c[i]] : [M.o[i], M.h[i], M.l[i], M.c[i]];
    let hedgeOk = !C.chop || P.adx[i] >= C.chop;
    if (hedgeOk && C.trendBlock && pend && P.stDir[i] === -pend.d && P.adx[i] >= C.trendBlock) { hedgeOk = false; trendWaits++; }
    for (let q = 0; q < 4 && legs.length; q++) {
      let a = q === 0 ? pts[0] : pts[q - 1], b = pts[q];
      // a -> b par events; q==0: sirf "open par pehle se paar" jaanch (a == b)
      let guard = 0;
      while (legs.length && guard++ < 50) {
        const dir = b >= a ? 1 : -1;
        const ev = [];
        // pending (bid ke hisaab se trigger)
        if (pend && hedgeOk) {
          const trig = pend.d === 1 ? pend.L - s : pend.L; // BUY STOP: ask >= L
          if (pend.d === 1 ? (a >= trig || (dir === 1 && b >= trig)) : (a <= trig || (dir === -1 && b <= trig)))
            ev.push({ kind: 'fill', at: (pend.d === 1 ? a >= trig : a <= trig) ? a : trig });
        }
        const { N, c } = lin();
        if (N !== 0) {
          const U = C.atrUnits ? chainAtr : 1;
          const tpB = (C.dist * U * Math.abs(N) - c) / N; // pl = N*b + c
          if (!C.noTP && (N > 0 ? (a >= tpB || (dir === 1 && b >= tpB)) : (a <= tpB || (dir === -1 && b <= tpB)))) ev.push({ kind: 'tp', at: (N > 0 ? a >= tpB : a <= tpB) ? a : tpB });
          if (C.trailGap > 0) {
            // trailing: basket P/L ka peak (per net unit = price), chalu jab peak >= trailStart
            const pa = (N * a + c) / Math.abs(N); if (pa > tPeak) tPeak = pa;
            if (tPeak >= C.trailStart * U) {
              const tgt = (tPeak - C.trailGap * U) * Math.abs(N), trB = (tgt - c) / N;
              if (N > 0 ? (a <= trB || (dir === -1 && b <= trB)) : (a >= trB || (dir === 1 && b >= trB))) ev.push({ kind: 'trail', at: (N > 0 ? a <= trB : a >= trB) ? a : trB });
            }
          }
          const cand = [['dd', C.ddUsd || Infinity], ['eq', C.eqStop ? C.eqStop * C.bal : Infinity], ['acct', C.acctDD ? Math.max(0, C.bal + realized - (gPeak - C.acctDD)) : Infinity]];
          cand.sort((x, y) => x[1] - y[1]);
          const [kind, lim] = cand[0];
          if (lim < Infinity) {
            const stB = (-lim - c) / N;
            if (N > 0 ? (a <= stB || (dir === -1 && b <= stB)) : (a >= stB || (dir === 1 && b >= stB)))
              ev.push({ kind, at: (N > 0 ? a <= stB : a >= stB) ? a : stB });
          }
        }
        if (!ev.length) { if (C.trailGap > 0 && legs.length) { const l2 = lin(); if (l2.N) { const pb = (l2.N * b + l2.c) / Math.abs(l2.N); if (pb > tPeak) tPeak = pb; } } break; }
        ev.sort((x, y) => dir * (x.at - y.at));
        const e = ev[0];
        if (e.kind === 'fill') { const d = pend.d; pend = null; open(d, d === 1 ? e.at + s : e.at, i); }
        else { closeAll(e.at, e.kind); if (e.kind === 'acct') { acctStops++; blockUntil = Math.max(blockUntil, cur + C.pauseDays * 86400); gPeak = C.bal + realized; } }
        a = e.at;
      }
    }
    if (legs.length && C.lock && pairClose(M.c[i])) { tPeak = -Infinity; setPend(i); }
    if (legs.length && pend === null && legs.length < C.maxL) setPend(i);

    // equity
    const fl = legs.length ? pl(M.c[i]) : 0;
    const eq = C.bal + realized + fl;
    if (fl < worstFloat) worstFloat = fl;
    if (eq > peak) peak = eq;
    if (peak - eq > maxDD) maxDD = peak - eq;
    if (eq < minEq) minEq = eq;
    if (eq > gPeak) gPeak = eq;
    if (C.acctDD && !legs.length && gPeak - eq >= C.acctDD) { // swap se gira (chain khula nahi) — pause
      acctStops++; blockUntil = Math.max(blockUntil, cur + C.pauseDays * 86400); gPeak = eq;
    }
    if (curve) curve[i] = C.bal + realized + (legs.length ? pl(M.c[i]) : 0);
    if (eq <= 0) { blown++; if (legs.length) closeAll(M.c[i], 'blown'); realized += C.bal; peak = gPeak = C.bal + realized; }
  }
  if (legs.length) closeAll(M.c[M.n - 1], 'end');
  return { net: realized - blown * C.bal, worstChain, acctStops, volCloses, trendWaits, curve, maxDD, minEq, worstFloat, opened, chains, tpHits, ddHits, eqHits, timeHits, pairCloses, swapPaid, blown, byYear, deepest };
}

if (process.argv.includes('--selftest')) {
  // chhota nakli data: 1 din flat 2000, phir upar
  const n = 3000, M = { n, t: new Float64Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n), s: new Float64Array(n) };
  const t0 = Date.UTC(2024, 0, 2) / 1000; // Tuesday
  for (let i = 0; i < n; i++) { const p = i < 100 ? 2000 : i < 200 ? 2000 - (i - 100) * 0.1 : 1990 + (i - 200) * 0.05; M.t[i] = t0 + i * 60; M.o[i] = M.c[i] = M.h[i] = M.l[i] = p; }
  const P = { stDir: new Int8Array(n).fill(1), adx: new Float32Array(n).fill(30), atrH1: new Float32Array(n).fill(5), atrM15: new Float32Array(n).fill(2) };
  const r = run(M, P, { spread: 0, swap: 0, maxHours: 0 });
  // BUY 2000 -> SELL STOP 1995 (0.02) bhara -> BUY STOP 2000 (0.03) -> net +0.02 ... TP aana chahiye
  console.log('selftest', JSON.stringify({ net: +r.net.toFixed(2), opened: r.opened, tp: r.tpHits, chains: r.chains }));
  if (!(r.tpHits >= 1 && r.opened >= 3)) { console.error('FAIL'); process.exit(1); }
  const r2 = run(M, P, { spread: 0, swap: 0, maxHours: 0, lock: true });
  console.log('selftest lock', JSON.stringify({ net: +r2.net.toFixed(2), opened: r2.opened, tp: r2.tpHits, pair: r2.pairCloses }));
  console.log('OK');
}
