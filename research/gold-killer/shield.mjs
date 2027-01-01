// SAMU GOLD KILLER v1.13 baseline vs "Shield" ideas — Idea Bank Lab test (4 Dec 2026).
// v1.13 rules (ea-storage 1-MERE-EA/SAMU-GOLD-KILLER/code/SAMU GOLD KILLER v1.13.mq5, tester mode):
//  - START khud har session ke shuru par (09:00 + 22:30 IST), window 60 min, max 2 TP (TP / DEEP TP gine jaate).
//  - START ke dauraan shaant check nahi (StartOverride = true). News filter simulate NAHI (purana calendar nahi).
//  - SAFE EXIT (START chalu ho tab): START ke baad ke 5 min range >= $8 / 15 min ek disha >= $12 / kisi side ka level >= 6 -> START band.
//  - START band ke baad: nayi basket nahi; khuli basket level jodti rehti; side TP $30 (deep: $15) / hard $4000 chalu;
//    BUY + SELL ka KUL profit >= $5 -> sab band (loss me kabhi nahi).
//  - Grid: STOP $0.80 door, trail $0.05, gap $0.80, lot 0.01 x 1.3^(k-1), max 22. Deep bounce L8: 0.20 lot, $2 door, $2 gap, max 2.
// Ideas (option se ON):
//  - B22 Alpha Engine: ae = {from1, g1, l1, from2, g2, l2}: level >= from1 -> gap x g1, lot = L(from1-1) x l1; level >= from2 -> gap x g2, lot = L(from1-1) x l2.
//  - B24 MAE: har basket ka sabse bura floating $ + max level + minute (TP-wali vs baaki) -> maeTable().
//  - B26 Ulcer Index + Martin ratio: equity har ghante (peak se % neeche) -> UI = sqrt(mean(R^2)), Martin = return% / UI.
//  - B37 basket stop (5 Dec 2026): bstop = k (jaise 0.04) -> kisi side ka floating (deep trades samet) <= -k x balance -> poori side band ('BSTOP').
//    Measuring run: balance $1M (stop-out kabhi nahi) -> sabse buri basket ka $ (MAE) -> capital ka andaaza.
//  - B38 gol number cascade freeze (6 Dec 2026): rf = {step, off, k, min}: M1 CLOSE gol number R (= off + n x step, jaise $x00/$x50)
//    se k x ATR(M15,14) paar (pichhla close abhi had ke andar, aur pichhle 60 min me price R ko chhua tha) -> ULTI side (upar paar = SELL,
//    neeche paar = BUY) me agle 'min' minute koi naya order nahi (GK level + deep bounce). TP / hard / NET chalu. Agle bar se lagta (lookahead nahi).
//    Placebo: same niyam, off = $13 / $37 (gol nahi) -> agar placebo bhi utna hi achha to "gol number" wajah nahi.
//    crossStudy(): cross ke 15 / 60 / 120 min baad ki chaal (ATR me) gol vs placebo level.
// Walk-forward: data ko pehle 60% / baaki 40% me baant kar dono par alag (B22 ke number paper se fixed hain, data se chune nahi).
//  - B53 soft martingale (9 Dec 2026): lin = {from, inc}: level k >= from -> lot = lot0 x [mult^(from-1) + (k-from+1) x inc] (seedhi line, guna nahi).
//    (a) poori linear: from 1, inc 4/9 (Cheevirot 2026: linspace(1,5,10) -> L10 = 5x); (b) L1-6 1.3x, L7+ +4/9 x lot0 har level; (c) (a) + B22a gap (L7+ 2x, L11+ 4x).
//    Lot 0.01 par round (MT5 jaisa). Deep bounce (L8, 0.20 lot) same. Scorecard me balance DD + equity DD / balance DD (paper ka "DD dichotomy").
//  - B55 swing-gated deep bounce (10 Dec 2026): sw = {n, k}: deep bounce order sirf tab jab basket shuru ke baad ka pakka M15 fractal swing
//    (n-n; BUY basket = swing Low, SELL = swing High) ho aur price swing se k x ATR(M15) se zyada paar na gayi ho. n = 0 = placebo (pichhla M15 bar).
//    swingStudy(): swing par wapas aane ke baad +1 ATR palat vs 1 ATR paar ka base rate (placebo ke saath). Usage: --b55 / --dk --b55.
//  - B58 BSADF explosive gate (11 Dec 2026): ex = { map, mode } (bsadf.mjs gate()) -> zone ke din ulti side (counter) / dono (both) nayi basket nahi. Driver: b58.mjs.
//  - B50 jump freeze (12 Dec 2026): jf = { ev: [{t, d}], f1, f2, start } (jump.mjs jumps()) -> jump ke khilaaf wali side f1 min (freeze me doosra jump: f2 min)
//    koi naya order nahi (level / deep / nayi basket); start = true -> dono side ki nayi basket bhi f1 min nahi. Driver: b50.mjs.
//  - B73 vol targeting (13 Dec 2026): vt = { map: Map(UTC din -> s), min: 0.5 } (vt.mjs scalarMap()) -> s < min us din nayi basket nahi;
//    basket ka lot = max(0.01, round2(lot x s)), deep lot = round2(0.20 x s), s basket shuru par lock. Driver: b73.mjs.
//  - B47 ghante-wise gap (14 Dec 2026): dg = { F: Float64Array (diurnal.mjs diurnalF(), M1 bar ka slot factor 0.7-1.5), d: false }
//    -> normal level (L2+) ka gap = gap x F[i] (order rakhte samay us bar ka factor); d = true -> pehle STOP ki doori D bhi x F[i].
//    Deep bounce / hard / TP same. Gap badla to pending order hat ke naye gap se. Driver: b47.mjs.
//  - Test 10 kai-din trend gate (16 Dec 2026): tg = { map: Map(UTC din -> { dir, both }) } (hardstart.mjs gateMap()) -> us din trend (dir) ke KHILAAF
//    wali side (dir -1 = girawat -> BUY) ki NAYI basket nahi; both = dono side. Khuli basket same. Driver: hardstart.mjs.
//  - Test 11 basket ke BEECH freeze (17 Dec 2026): mf = { from: 5, block: (d, i, t) => bool } (accel.mjs) -> side ka level >= from ho aur block() true
//    to us side ka naya level / deep bounce order nahi (TP / hard / NET same). Basket record me t5 = L5 bharne ka samay. Driver: accel.mjs.
//  - Test 12 A1 Profit Bank / Unwind (18 Dec 2026): pb = { from: 6, share: 0.5, keep: 3, free: false } (a1.mjs) -> side S ki basket khuli ho tab
//    DOOSRI side jo bhi basket profit (pl > 0) me band kare uska share x pl S ke "bank" me (sirf hisaab — paisa balance me pehle se). S ka level >= from ho to
//    S ki sabse KHARAB normal trade (deep bounce nahi, naye 'keep' live trade chhod ke) ka loss <= bank ho to wo trade band (loss balance me, bank se ghata).
//    Kati trade lot 0 ki "ghost" ban ke rehti -> level ginti / agla lot / gap same (ladder nahi badalta). Basket ka pl = band ka floating + kaate gaye loss.
//    bank S ki basket band hone par 0. free = true -> CONTROL: bank ki shart nahi (L>=from par purani trade seedhe kaato). Driver: a1.mjs.
//  - Test 13 B126 equity-MA farsh lot scalar (19 Dec 2026): ef = { N: 20, mode: 'bin' | 'cps', C0: 1000 } (b126.mjs) -> har naye UTC din par
//    kal ke din-ant ki equity (balance + floating) se EMA_N update; bin: equity < EMA -> s = 0.5, warna 1; cps: s = clip((equity - EMA) / C0, 0.5, 1)
//    (Chen-Tian CPS: risk ~ gaddi). Nayi basket ka har level lot = max(0.01, round2(lot x s)), deep lot = round2(0.20 x s), s basket shuru par lock
//    (B73 vt jaisa, scalar kabhi 1 se upar nahi). EMA shuru = balance; blown -> EMA = balance. Driver: b126.mjs.
//  - Test 15 B121 monkey test (23 Dec 2026): sf = (t, m) => bool (b121.mjs) -> START samay C.starts (09:00 / 22:30 IST) ki jagah ye function tay karta
//    (har din random minute). Baaki grid / SAFE EXIT / TP / hard same. Driver: b121.mjs.
//  - Test 16 B140 side-wise downside semivariance lot (24 Dec 2026): sv = { map: Map(UTC din -> [sBUY, sSELL]) } (b140.mjs) -> NAYI basket ka
//    lot scalar us side ka s (din ka, kal ke data se), basket shuru par lock; har level lot = max(0.01, round2(lot x s)), deep lot = round2(0.20 x s).
//    START mana nahi (sirf lot), scalar kabhi 1 se upar nahi. Driver: b140.mjs.
//  - Test 17 B154 khilaaf-streak gap (25 Dec 2026): sg = { map: Map(UTC din -> { dir, len }), from: 5, g: 2, min: 3 } (b154.mjs) -> us din
//    streak (kal tak ke pakke D1 close) basket ke KHILAAF (dir -1 = lagaatar neeche = BUY ke khilaaf) aur len >= min ho to us side ke normal level
//    k >= from ka gap x g (deep bounce / STOP doori / TP / hard same). Pending order naye gap se dobara. Driver: b154.mjs.
//  - Test 18 B153 weekend-khidki exit (26 Dec 2026): wx = { map: Map(UTC din -> minute-of-day), from: 6 } (b153.mjs) -> us UTC din pehli baar
//    bar ka minute >= diya minute ho to (din me ek baar) jis side ka normal level S.lv >= from ho wo poori side (deep samet) bar ke OPEN par band ('WEXIT').
//    Baaki sab same (nayi basket / START / TP / hard). Driver: b153.mjs. Return me R (har ghante equity DD %) bhi (B165 naap).
//  - Test 19 B165 drawdown modulation + restart (27 Dec 2026): dm = { dmax: 0.15, eps: 0.015, cut: 0.7, mode: 'none' | 'now' | 'wait', waitD: 7 } (b165.mjs)
//    -> d = equity ka DD (DM peak se, har price point par); scalar s = base x max(0, (dmax - d) / (1 - d)) / dmax  (Hsieh M, gain 1/dmax -> d = 0 par s = 1).
//    Nayi basket ka lot = max(0.01, round2(lot x s)) basket shuru par lock (S.vs); L5+ level (aur deep) par min(S.vs, abhi ka s).
//    d + eps > dmax: 'none' = naya START nahi jab tak d wapas had ke neeche (B14 floor, restart nahi); 'now' = DM peak = abhi ki equity (d = 0),
//    base x cut; 'wait' = waitD din tak naya START nahi, phir peak = us pal ki equity, base x cut. Khuli basket ka TP / hard / NET chalu.
//    Asli high-water-mark (hwm) paar -> base wapas 1. Blown -> DM reset. Return: dmTrig, dmRestart, dmSeq (har basket shuru ka s).
//    lsf = k => s (random control): k-vi nayi basket ka lot scalar (shuffle kiya dmSeq); lsf5 = k => s5: us basket ke L5+ / deep level par min(s, s5)
//    (dmSeq5 = D1 me har basket ka L5+ par laga sabse chhota scalar, 1 = koi cut nahi) -> same cut, random samay (DD se juda nahi).
//  - Test 24 B205 mahine ka reset-farsh (1 Jan 2027): mr = { c: 0.06, mode: 'lot' | 'band' } (b205.mjs)
//    -> har UTC mahine ke pehle bar ke OPEN par F = equity x (1 - c) (peak ki yaad nahi). equity <= F (kisi bhi price point par) -> us mahine ke ant tak
//    naya START (nayi basket) band; khuli basket ka TP / hard / NET / naye level chalu. 'lot' (M1): s = clamp((1 - F / equity) / c, 0, 1) — nayi basket
//    par lock, L5+ / deep par min(lock, abhi ka s) (B165 jaisa hook, DM object hi); 'band' (M2): s = 1, sirf band. Blown -> agle bar F dobara.
//    Return: dmTrig = kitne mahine farsh chhua, mrEp = [{t, end}] band khidkiyaan (random control ke liye), dmSeq / dmSeq5 (M1).
//  --dk : Dukascopy XAUUSD M1 2021-2026 (Lab data/dukascopy, bid + ask, UTC) par lamba check — baseline vs B38 mukhya, saal-dar-saal; --dk --b53 = baseline vs B53 a/b/c.
// Usage: node shield.mjs [XAUUSDm_M1.csv.gz]       (default: ./data/XAUUSDm_M1.csv.gz = Exness XAUUSDm M1, INVESTOR-ID data/m1 ki copy, 4 Dec 2026)
//        node shield.mjs --selftest                 (synthetic data par sirf code check — score ke liye NAHI)
import { loadM1 } from './sim.mjs';
import fs from 'node:fs';
import zlib from 'node:zlib';

export const BASE = {
  D: 0.80, gap: 0.80, step: 0.05, lot0: 0.01, mult: 1.3, tp: 30, maxLv: 22, balance: 10000, path: 'auto',
  starts: [540, 1350], win: 60, maxTP: 2, safe5: 8, safe15: 12, safeLv: 6, netClose: 5,
  deep: { fromLv: 8, lot: 0.2, D: 2, gap: 2, max: 2, tp: 15, hard: 4000 },
  ae: null, bstop: 0, rf: null, lin: null, sw: null, ex: null, jf: null, vt: null, dg: null, tg: null, mf: null, pb: null, ef: null, sf: null, sv: null, sg: null, wx: null, dm: null, mr: null, lsf: null, lsf5: null, restart: true
};

// B55 (10 Dec 2026): M15 fractal swing (n-n). Har M1 bar i par: sabse naya PAKKA swing Low / High (n M15 bar baad band hone par pakka)
// aur uska M15 bar shuru-samay. n = 0 -> placebo: pichhla band M15 bar ka Low / High (swing nahi). Lookahead nahi. Cache M par.
export function swings(M, n = 2) {
  const key = '_sw' + n; if (M[key]) return M[key];
  const bt = [], bh = [], bl = [], bi = []; let cur = -1;
  for (let i = 0; i < M.n; i++) { const b = Math.floor(M.t[i] / 900);
    if (b !== cur) { bt.push(b * 900); bh.push(M.h[i]); bl.push(M.l[i]); bi.push(i); cur = b; }
    else { const k = bh.length - 1; if (M.h[i] > bh[k]) bh[k] = M.h[i]; if (M.l[i] < bl[k]) bl[k] = M.l[i]; } }
  const K = bt.length, conf = new Array(K).fill(null);   // conf[j] = M15 bar j ke shuru par jo swing pakke hue
  for (let k = n; k < K - n; k++) {
    let lo = true, hi = true;
    for (let d = 1; d <= n; d++) { if (!(bl[k] < bl[k - d] && bl[k] <= bl[k + d])) lo = false; if (!(bh[k] > bh[k - d] && bh[k] >= bh[k + d])) hi = false; }
    if (n === 0) { lo = hi = true; }
    const j = k + n + 1; if (j < K) { conf[j] = conf[j] || {}; if (lo) conf[j].lo = [bl[k], bt[k]]; if (hi) conf[j].hi = [bh[k], bt[k]]; }
  }
  const L = new Float64Array(M.n).fill(NaN), Lt = new Float64Array(M.n).fill(-1), H = new Float64Array(M.n).fill(NaN), Ht = new Float64Array(M.n).fill(-1);
  let l = NaN, lt = -1, h = NaN, ht = -1, j = 0;
  for (let i = 0; i < M.n; i++) {
    while (j < K && bi[j] <= i) { const c = conf[j]; if (c) { if (c.lo) [l, lt] = c.lo; if (c.hi) [h, ht] = c.hi; } j++; }
    L[i] = l; Lt[i] = lt; H[i] = h; Ht[i] = ht;
  }
  return (M[key] = { L, Lt, H, Ht, bt, bh, bl, bi });
}

// B55 base rate: pakka swing Low (High) ke baad price 24 ghante me wapas swing ke 0.3 ATR andar aaye -> wahan se pehle +1 ATR palat ya
// swing se 1 ATR paar? Placebo = swing nahi, aam M15 bar Low / High (n = 0), same geometry.
export function swingStudy(M, n = 2, k = 0.3, from = 0, to = M.n) {
  const A = atr15(M), S = swings(M, n), out = { lo: { ev: 0, reb: 0, brk: 0 }, hi: { ev: 0, reb: 0, brk: 0 } };
  const seen = new Set();
  for (let i = from; i < to; i++) {
    for (const [side, P, Pt] of [['lo', S.L, S.Lt], ['hi', S.H, S.Ht]]) {
      const t0 = Pt[i]; if (t0 < 0 || seen.has(side + t0)) continue;
      if (n === 0 && (Math.floor(t0 / 900) % 7)) { seen.add(side + t0); continue; }   // placebo: har 7wa bar (ginti kam rakho)
      seen.add(side + t0);
      const lv = P[i], a = A[i]; if (!(a > 0)) continue; const dir = side === 'lo' ? 1 : -1;
      let touch = -1;
      for (let j = i; j < Math.min(to, i + 1440); j++) { const px = dir > 0 ? M.l[j] : M.h[j]; if (dir > 0 ? px <= lv + k * a : px >= lv - k * a) { touch = j; break; } }
      if (touch < 0) continue;
      const p0 = dir > 0 ? Math.min(M.c[touch], lv + k * a) : Math.max(M.c[touch], lv - k * a), up = p0 + dir * a, dn = lv - dir * a;
      let res = 0;
      for (let j = touch + 1; j < Math.min(to, touch + 2880); j++) {
        const good = dir > 0 ? M.h[j] >= up : M.l[j] <= up, bad = dir > 0 ? M.l[j] <= dn : M.h[j] >= dn;
        if (bad) { res = -1; break; } if (good) { res = 1; break; } }
      if (!res) continue; out[side].ev++; if (res > 0) out[side].reb++; else out[side].brk++;
    }
  }
  const f = o => ({ events: o.ev, rebound: +(100 * o.reb / Math.max(1, o.ev)).toFixed(1) });
  return { swingLow: f(out.lo), swingHigh: f(out.hi) };
}

// ATR(14) of completed M15 bars, har M1 bar i par (sirf band M15 bars — lookahead nahi). Cache M par.
export function atr15(M) {
  if (M._atr15) return M._atr15;
  const A = new Float64Array(M.n); const tr = []; let cur = -1, ho = 0, hh = 0, hl = 0, hc = 0, pc = null, last = 0;
  for (let i = 0; i < M.n; i++) {
    const b = Math.floor(M.t[i] / 900);
    if (b !== cur) {
      if (cur >= 0) { tr.push(pc === null ? hh - hl : Math.max(hh, pc) - Math.min(hl, pc)); pc = hc; if (tr.length > 14) tr.shift(); last = tr.length === 14 ? tr.reduce((x, y) => x + y, 0) / 14 : 0; }
      cur = b; ho = M.o[i]; hh = M.h[i]; hl = M.l[i];
    }
    hh = Math.max(hh, M.h[i]); hl = Math.min(hl, M.l[i]); hc = M.c[i];
    A[i] = last;
  }
  return (M._atr15 = A);
}

// B38: bar i ke CLOSE par gol number cross? -> +1 (upar paar) / -1 (neeche paar) / 0
export function roundCross(M, i, rf, A) {
  const a = A[i]; if (!(a > 0) || i < 1) return 0;
  const c = M.c[i], p = M.c[i - 1], th = rf.k * a, lb = Math.max(0, i - 60);
  const Ru = Math.floor((c - th - rf.off) / rf.step) * rf.step + rf.off;
  if (c >= Ru + th && p < Ru + th) { for (let j = lb; j <= i; j++) if (M.l[j] <= Ru) return 1; }
  const Rd = Math.ceil((c + th - rf.off) / rf.step) * rf.step + rf.off;
  if (c <= Rd - th && p > Rd - th) { for (let j = lb; j <= i; j++) if (M.h[j] >= Rd) return -1; }
  return 0;
}

export function crossStudy(M, rf, from = 0, to = M.n) {
  const A = atr15(M), H = [15, 60, 120], out = { n: 0 };
  for (const h of H) out[h] = { sum: 0, pos: 0, n: 0 };
  for (let i = from + 1; i < to; i++) {
    const d = roundCross(M, i, rf, A); if (!d) continue; out.n++;
    for (const h of H) { if (i + h >= to) continue; const mv = (M.c[i + h] - M.c[i]) * d / A[i]; out[h].sum += mv; out[h].n++; if (mv > 0) out[h].pos++; }
  }
  const r = { events: out.n };
  for (const h of H) r[h + 'm'] = { avgATR: +(out[h].sum / Math.max(1, out[h].n)).toFixed(3), contPct: +(100 * out[h].pos / Math.max(1, out[h].n)).toFixed(1) };
  return r;
}

// Test 23 B202 (31 Dec 2026): M1 bar ke andar bhaav ka raasta. 'auto' = purana (close ki disha: bull O-L-H-C, bear O-H-L-C) — default, purane number same.
//  'ohlc' hamesha O-H-L-C; 'olhc' hamesha O-L-H-C; 'mc' MultiCharts (Open High ke paas -> O-H-L-C, warna O-L-H-C);
//  'adv' khuli basket ke khilaaf extreme pehle (bar ke OPEN par jis side ka |floating| bada: BUY -> Low pehle, SELL -> High pehle; koi khuli nahi -> auto);
//  'bb' random kram, seed C.seed: P(High pehle) = L-pehle raaste ki lambai / dono lambai ka jod (chhota raasta zyada sambhav — Brownian-bridge jaisa sasta roop).
export function barPath(P, o, h, l, c, side, prof, sp, PR) {
  const up = [o, l, h, c], dn = [o, h, l, c];
  if (!P || P === 'auto') return c >= o ? up : dn;
  if (P === 'ohlc') return dn;
  if (P === 'olhc') return up;
  if (P === 'mc') return (h - o) <= (o - l) ? dn : up;
  if (P === 'adv') { const B = side[0], S = side[1], pb = B.pos.length ? Math.abs(prof(B, o, o + sp)) : -1, ps = S.pos.length ? Math.abs(prof(S, o, o + sp)) : -1;
    if (pb < 0 && ps < 0) return c >= o ? up : dn; return pb >= ps ? up : dn; }
  if (P === 'bb') { const lenH = (h - o) + (h - l) + (c - l), lenL = (o - l) + (h - l) + (h - c), tot = lenH + lenL;
    return PR() < (tot > 0 ? lenL / tot : 0.5) ? dn : up; }
  throw new Error('path? ' + P);
}

export function runShield(M, cfg, from = 0, to = M.n) {
  const C = Object.assign({}, BASE, cfg);
  const r2 = x => Math.round(x * 100) / 100;
  const lotRaw = k => Math.max(0.01, r2(C.lot0 * Math.pow(C.mult, k - 1)));
  const lotAt = k => {
    if (C.lin && k >= C.lin.from) return Math.max(0.01, r2(C.lot0 * (Math.pow(C.mult, C.lin.from - 1) + (k - C.lin.from + 1) * C.lin.inc - (C.lin.from === 1 ? C.lin.inc : 0))));
    if (C.ae && k >= C.ae.from1) { const base = lotRaw(C.ae.from1 - 1); return Math.max(0.01, r2(base * (k >= C.ae.from2 ? C.ae.l2 : C.ae.l1))); }
    return lotRaw(k);
  };
  const gapAt = (k, i) => (C.dg ? C.dg.F[i] : 1) * (C.ae ? C.gap * (k >= C.ae.from2 ? C.ae.g2 : k >= C.ae.from1 ? C.ae.g1 : 1) : C.gap);
  const val = (p, b, a) => p.s > 0 ? (b - p.e) * p.lot * 100 : (p.e - a) * p.lot * 100;
  const prof = (S, b, a) => S.pos.reduce((x, p) => x + val(p, b, a), 0);
  const side = [1, -1].map(d => ({ d, pos: [], pend: null, nb: 0, mae: 0, t0: 0, lv: 0, cut: 0, bank: 0 }));
  let prS = C.seed || 2021; const PR = () => (prS = (prS * 16807) % 2147483647) / 2147483647; for (let w = 0; w < 5; w++) PR();
  let curWide = false, wideBars = 0, evN = 0, evWide = 0;   // B202: kitni ghatna (fill / close) aise bar me jahan H - L >= gap
  let pbN = 0, pbSum = 0, pbBank = 0;
  const ist = t => (Math.floor((t + 19800) / 60) % 1440 + 1440) % 1440;
  let bal = C.balance, peak = C.balance, maxDD = 0, maxDDpct = 0, pnl = 0, worstFloat = 0, bPeak = C.balance, balDD = 0;
  const baskets = [], blows = [], R = [], EQD = new Map();
  let armed = false, armEnd = 0, armT0 = 0, armPx = 0, armTP = 0, lastArm = -1, safeN = 0, starts = 0;
  const A15 = (C.rf || C.sw) ? atr15(M) : null, frz = { '1': 0, '-1': 0 }; let rfN = 0, rfBlock = 0;
  const SW = C.sw ? swings(M, C.sw.n) : null; let swBlock = 0, swAllow = 0;
  const swOk = (S, b, i) => { const t0 = Math.floor(S.t0 / 900) * 900, a = A15[i] || 0;
    return S.d > 0 ? (SW.Lt[i] >= t0 && b >= SW.L[i] - C.sw.k * a) : (SW.Ht[i] >= t0 && b <= SW.H[i] + C.sw.k * a); };
  const closeSide = (S, b, a, t, why) => {
    evN++; if (curWide) evWide++;
    const fpl = prof(S, b, a); bal += fpl; if (bal > bPeak) bPeak = bal; if (bPeak - bal > balDD) balDD = bPeak - bal;
    const pl = fpl + S.cut;
    if (C.pb && pl > 0) for (const O of side) if (O !== S && O.pos.length) { O.bank += C.pb.share * pl; pbBank += C.pb.share * pl; }
    baskets.push({ d: S.d, lv: S.lv, deep: S.nb, pl, mae: Math.min(S.mae + S.cut, pl), min: Math.round((t - S.t0) / 60), why, t, t0: S.t0, t5: S.t5 || 0, cut: S.cut });
    S.pos = []; S.pend = null; S.nb = 0; S.mae = 0; S.lv = 0; S.t5 = 0; S.cut = 0; S.bank = 0;
  };
  const sgAgainst = (d, t) => { const g = C.sg.map.get(Math.floor(t / 86400)); return !!g && g.len >= (C.sg.min ?? 3) && d === -g.dir; };
  const countTP = () => { if (!armed) return; armTP++; if (armTP >= C.maxTP) armed = false; };
  let exBlock = 0, exDays = new Set();
  const jfz = { '1': 0, '-1': 0 }; let jfStart = 0, jfP = 0, jfN = 0, jfBlock = 0;
  let vtBlock = 0; const vtOff = new Set();
  let tgBlock = 0, mfElig = 0, mfOn = 0, mfBlock = 0, wxDay = -1, wxN = 0, wxCut = 0;
  const DM = C.dm ? { peak: C.balance, hwm: C.balance, base: 1, s: 1, block: false, wait: 0, trig: 0, rs: 0, seq: [], seq5: [] }
    : C.mr ? { s: 1, block: false, trig: 0, rs: 0, seq: [], seq5: [], mon: -1, F: 0, end: 0, ep: [] } : null; let nStart = 0;
  let mrDay = -1;
  const mrUpd = (eq, t) => {   // B205: farsh chhua -> mahine ke ant tak naya START band (lookahead nahi)
    if (!DM.block && eq <= DM.F) { DM.block = true; DM.trig++; DM.ep.push({ t, end: DM.end }); }
    DM.s = C.mr.mode === 'lot' ? (DM.block ? 0 : Math.min(1, Math.max(0, (1 - DM.F / eq) / C.mr.c))) : 1;
  };
  const dmUpd = (eq, t) => {   // har price point par (lookahead nahi: isi pal ki equity)
    if (eq > DM.hwm) { DM.hwm = eq; DM.base = 1; }
    if (DM.wait) { if (t < DM.wait) { DM.block = true; return; } DM.wait = 0; DM.peak = eq; DM.base *= C.dm.cut; DM.rs++; }
    if (eq > DM.peak) DM.peak = eq;
    let d = Math.max(0, (DM.peak - eq) / DM.peak);
    if (d + C.dm.eps > C.dm.dmax) {
      if (!DM.block || C.dm.mode !== 'none') DM.trig++;
      if (C.dm.mode === 'now') { DM.peak = eq; DM.base *= C.dm.cut; DM.rs++; d = 0; DM.block = false; }
      else if (C.dm.mode === 'wait') { DM.wait = t + C.dm.waitD * 86400; DM.block = true; return; }
      else { DM.block = true; }
    } else DM.block = false;
    DM.s = DM.base * Math.max(0, (C.dm.dmax - d) / (1 - d)) / C.dm.dmax;
  };
  const EF = C.ef ? { day: -1, ema: C.balance, s: 1, days: 0, half: 0, sSum: 0 } : null, efA = C.ef ? 2 / (C.ef.N + 1) : 0;
  for (let i = from; i < to; i++) {
    const t = M.t[i], sp = M.s[i] || 0.2, o = M.o[i], h = M.h[i], l = M.l[i], c = M.c[i], m = ist(t);
    curWide = h - l >= C.gap; if (curWide) wideBars++;
    if (C.mr) { const dd = Math.floor(t / 86400);
      if (dd !== mrDay) { mrDay = dd; const D = new Date(t * 1000), mk = D.getUTCFullYear() * 12 + D.getUTCMonth();
        if (mk !== DM.mon) { DM.mon = mk; DM.end = Date.UTC(D.getUTCFullYear(), D.getUTCMonth() + 1, 1) / 1000;
          const eq0 = bal + side.reduce((x, S) => x + prof(S, o, o + sp), 0); DM.F = eq0 * (1 - C.mr.c); DM.block = false; DM.s = 1; mrUpd(eq0, t); } } }
    const exDir = C.ex ? (C.ex.map.get(Math.floor(t / 86400)) || 0) : 0; if (exDir) exDays.add(Math.floor(t / 86400));
    let vs = C.vt ? (C.vt.map.has(Math.floor(t / 86400)) ? C.vt.map.get(Math.floor(t / 86400)) : 1) : 1;
    if (EF) { const dd = Math.floor(t / 86400);
      if (dd !== EF.day) {   // naya UTC din: kal ke aakhri bar ki equity se EMA + scalar (lookahead nahi)
        if (EF.day >= 0 && i > from) { const pc = M.c[i - 1], ps = M.s[i - 1] || 0.2, eqD = bal + side.reduce((x, S) => x + prof(S, pc, pc + ps), 0);
          EF.ema += efA * (eqD - EF.ema); const g = eqD - EF.ema;
          EF.s = C.ef.mode === 'cps' ? Math.min(1, Math.max(0.5, g / C.ef.C0)) : (g < 0 ? 0.5 : 1); }
        EF.day = dd; EF.days++; if (EF.s < 1) EF.half++; EF.sSum += EF.s; }
      vs = EF.s; }
    if (C.wx) { const dd = Math.floor(t / 86400), mm = C.wx.map.get(dd);
      if (mm !== undefined && wxDay !== dd && (t - dd * 86400) / 60 >= mm) { wxDay = dd; wxN++;
        for (const S of side) if (S.pos.length && S.lv >= C.wx.from) { wxCut++; closeSide(S, o, o + sp, t, 'WEXIT'); } } }
    const isStart = C.sf ? C.sf(t, m) : C.starts.includes(m);
    if (C.vt && vs < C.vt.min && isStart) vtOff.add(Math.floor(t / 86400));
    const exStop = d => exDir !== 0 && (C.ex.mode === 'both' || d === -exDir);
    if (C.jf) while (jfP < C.jf.ev.length && C.jf.ev[jfP].t <= t) { const e = C.jf.ev[jfP++]; if (e.t + C.jf.f2 * 60 < t) continue;
      const k = String(-e.d); jfz[k] = e.t + (jfz[k] > e.t ? C.jf.f2 : C.jf.f1) * 60; if (C.jf.start) jfStart = Math.max(jfStart, e.t + C.jf.f1 * 60); if (e.t >= M.t[from]) jfN++; }
    if (!armed && isStart && Math.floor(t / 60) !== lastArm) { armed = true; lastArm = Math.floor(t / 60); armT0 = t; armPx = o; armEnd = t + C.win * 60; armTP = 0; starts++; }
    if (armed && t >= armEnd) armed = false;
    // 5 min range: START ke baad wale pichhle bar
    let hi5 = -1e9, lo5 = 1e9;
    for (let j = Math.max(from, i - 4); j < i; j++) if (M.t[j] + 60 > armT0) { hi5 = Math.max(hi5, M.h[j]); lo5 = Math.min(lo5, M.l[j]); }
    const ref15 = t - armT0 < 900 ? armPx : (i - 15 >= from ? M.o[i - 15] : armPx);
    const path = barPath(C.path, o, h, l, c, side, prof, sp, PR);
    for (const b of path) {
      const a = b + sp;
      if (armed) {   // SAFE EXIT
        hi5 = Math.max(hi5, b); lo5 = Math.min(lo5, b);
        if ((C.safe5 && hi5 - lo5 >= C.safe5) || (C.safe15 && Math.abs(b - ref15) >= C.safe15) || (C.safeLv && side.some(S => S.pos.length >= C.safeLv))) { armed = false; safeN++; }
      }
      for (const S of side) {
        const n = S.pos.length, deep = C.deep && n >= C.deep.fromLv;
        if (n) { const p = prof(S, b, a); if (p < S.mae) S.mae = p; }
        if (n && !deep && prof(S, b, a) >= C.tp) { closeSide(S, b, a, t, 'TP'); countTP(); continue; }
        if (deep && prof(S, b, a) >= C.deep.tp) { closeSide(S, b, a, t, 'DEEP_TP'); countTP(); continue; }
        if (deep && C.deep.hard && prof(S, b, a) <= -C.deep.hard) { closeSide(S, b, a, t, 'HARD'); continue; }
        if (n && C.bstop && prof(S, b, a) <= -C.bstop * bal) { closeSide(S, b, a, t, 'BSTOP'); continue; }
        if (C.pb && n >= C.pb.from) {   // A1: sabse kharab normal trade bank se kaato (ek price point par ek)
          const live = S.pos.filter(p => p.lot > 0 && !p.dp);
          if (live.length > (C.pb.keep ?? 3)) { const cand = live.slice(0, live.length - (C.pb.keep ?? 3));
            let w = cand[0]; for (const p of cand) if (val(p, b, a) < val(w, b, a)) w = p;
            const v = val(w, b, a);
            if (v < 0 && (C.pb.free || S.bank >= -v)) { bal += v; S.cut += v; if (!C.pb.free) S.bank += v; w.lot = 0; pbN++; pbSum += v;
              if (bPeak - bal > balDD) balDD = bPeak - bal; } } }
        if (C.jf && (t < jfz[S.d] || (n === 0 && t < jfStart))) { if (S.pend) jfBlock++; S.pend = null; continue; }
        if (C.mf && n >= C.mf.from) { const on = C.mf.block(S.d, i, t); if (b === path[0]) { mfElig++; if (on) mfOn++; } if (on) { if (S.pend) mfBlock++; S.pend = null; continue; } }
        if (n && C.rf && t < frz[S.d]) { if (S.pend) rfBlock++; S.pend = null; continue; }
        if ((C.maxLv && n >= C.maxLv) || (n === 0 && !armed) || (deep && S.nb >= C.deep.max)) { S.pend = null; continue; }
        if (n === 0 && DM && DM.block) { S.pend = null; continue; }
        if (n === 0 && C.vt && vs < C.vt.min) { if (S.pend) vtBlock++; S.pend = null; continue; }
        if (n === 0 && C.ex && exStop(S.d)) { if (S.pend) exBlock++; S.pend = null; continue; }
        if (n === 0 && C.tg) { const g = C.tg.map.get(Math.floor(t / 86400)); if (g && (g.both || S.d === -g.dir)) { if (S.pend) tgBlock++; S.pend = null; continue; } }
        if (deep && SW) { if (!swOk(S, b, i)) { if (S.pend) swBlock++; S.pend = null; continue; } swAllow++; }
        const k = n + 1;
        const dist = deep ? C.deep.D : C.D * (C.dg && C.dg.d ? C.dg.F[i] : 1), gap = deep ? C.deep.gap : gapAt(k, i) * (C.sg && k >= C.sg.from && sgAgainst(S.d, t) ? C.sg.g : 1), lot0 = deep ? C.deep.lot : lotAt(k);
        const svS = C.sv ? ((C.sv.map.get(Math.floor(t / 86400)) || [1, 1])[S.d > 0 ? 0 : 1]) : 1;
        const scl = !!(C.vt || EF || C.sv || DM || C.lsf);
        const sc = scl ? (n ? (DM && k >= 5 ? Math.min(S.vs, DM.s) : C.lsf5 && k >= 5 ? Math.min(S.vs, S.s5) : S.vs) : (C.lsf ? C.lsf(nStart) : DM ? DM.s : C.sv ? svS : vs)) : 1, lot = scl ? Math.max(0.01, r2(lot0 * sc)) : lot0;
        const want = S.d > 0 ? a + dist : b - dist;
        const ext = n ? (S.d > 0 ? Math.min(...S.pos.map(p => p.e)) : Math.max(...S.pos.map(p => p.e))) : null;
        const gapOk = w => ext === null || (S.d > 0 ? w <= ext - gap + 1e-9 : w >= ext + gap - 1e-9);
        if (S.pend && (S.pend.k !== k || S.pend.lot !== lot || ((C.dg || C.sg) && S.pend.g !== gap + dist))) S.pend = null;
        if (!S.pend) { if (gapOk(want)) S.pend = { px: want, k, lot, g: gap + dist }; }
        else if ((S.d > 0 ? want <= S.pend.px - C.step + 1e-9 : want >= S.pend.px + C.step - 1e-9) && gapOk(want)) S.pend.px = want;
        if (S.pend && (S.d > 0 ? a >= S.pend.px : b <= S.pend.px)) {
          const e = S.d > 0 ? Math.max(a, S.pend.px) : Math.min(b, S.pend.px);
          if (!n) { S.t0 = t; S.vs = sc; S.ki = nStart; S.m5 = 1; if (C.lsf5) S.s5 = C.lsf5(nStart); nStart++; if (DM) { DM.seq.push(sc); DM.seq5.push(1); } }
          if (DM && n && k >= 5 && !deep) { S.m5 = Math.min(S.m5, sc); DM.seq5[S.ki] = S.m5; }
          evN++; if (curWide) evWide++;
          S.pos.push({ s: S.d, e, lot, dp: !!deep }); S.pend = null; if (deep) S.nb++; else { S.lv = k; if (k === 5) S.t5 = t; }
        }
      }
      // START band ke baad: KUL profit >= $5 -> sab band
      if (!armed && C.netClose >= 0) {
        const open = side.filter(S => S.pos.length);
        if (open.length && open.reduce((x, S) => x + prof(S, b, a), 0) >= C.netClose) for (const S of open) closeSide(S, b, a, t, 'NET');
      }
      const fl = side.reduce((x, S) => x + prof(S, b, a), 0);
      if (fl < worstFloat) worstFloat = fl;
      const eq = bal + fl;
      if (DM) (C.mr ? mrUpd : dmUpd)(eq, t);
      if (eq > peak) peak = eq;
      if (peak - eq > maxDD) { maxDD = peak - eq; maxDDpct = maxDD / peak * 100; }
      if (eq <= 0) {
        for (const S of side) if (S.pos.length) closeSide(S, b, a, t, 'BLOWN');
        blows.push(t); if (!C.restart) { i = to; break; }
        pnl += bal - C.balance; bal = C.balance; peak = C.balance; bPeak = C.balance; if (EF) EF.ema = C.balance;
        if (DM && C.mr) { DM.mon = -1; mrDay = -1; DM.s = 1; DM.block = false; }
        else if (DM) { DM.peak = DM.hwm = C.balance; DM.base = 1; DM.s = 1; DM.block = false; DM.wait = 0; }
      }
    }
    if (C.rf) { const d = roundCross(M, i, C.rf, A15); if (d) { rfN++; const k = String(-d); frz[k] = Math.max(frz[k], t + 60 + C.rf.min * 60); } }
    if (m % 60 === 0) { const eq = bal + side.reduce((x, S) => x + prof(S, c, c + sp), 0); R.push(Math.max(0, (peak - eq) / peak * 100));
      if (C.eqDay) EQD.set(Math.floor(t / 86400), pnl + eq - C.balance); }   // test 22: din-wise MTM cum P/L (sirf naap, niyam par asar nahi)
  }
  const L = to - 1, b = M.c[L], a = b + (M.s[L] || 0.2);
  const openPL = side.reduce((x, S) => x + prof(S, b, a), 0);
  pnl += bal - C.balance;
  const net = pnl + openPL;
  const ui = Math.sqrt(R.reduce((x, y) => x + y * y, 0) / Math.max(1, R.length));
  if (C.eqDay) EQD.set(Math.floor(M.t[L] / 86400), net);
  return { wideBars, evN, evWide, EQD, net, openPL, maxDD, maxDDpct, balDD, worstFloat, blows, baskets, starts, safeN, ui, rfN, rfBlock, swBlock, exBlock, exDays: exDays.size, jfN, jfBlock, vtBlock, vtOffDays: vtOff.size, tgBlock, mfElig, mfOn, mfBlock, pbN, pbSum, pbBank, efDays: EF ? EF.days : 0, efHalf: EF ? EF.half : 0, efAvg: EF && EF.days ? EF.sSum / EF.days : 1, wxN, wxCut, dmTrig: DM ? DM.trig : 0, dmRestart: DM ? DM.rs : 0, dmSeq: DM ? DM.seq : null, dmSeq5: DM ? DM.seq5 : null, mrEp: DM && C.mr ? DM.ep : null, R, martin: ui > 0 ? (net / C.balance * 100) / ui : null,
    maxLv: Math.max(0, ...baskets.map(x => x.lv), ...side.map(S => S.lv)), worstBasket: Math.min(0, ...baskets.map(x => x.pl)), days: (M.t[L] - M.t[from]) / 86400 };
}

const q = (arr, p) => { if (!arr.length) return null; const s = [...arr].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
export function maeTable(r) {
  const good = r.baskets.filter(x => x.why === 'TP' || x.why === 'DEEP_TP' || (x.why === 'NET' && x.pl >= 0));
  const bad = r.baskets.filter(x => !good.includes(x));
  const row = (a) => ({ n: a.length, lvP50: q(a.map(x => x.lv), .5), lvP95: q(a.map(x => x.lv), .95), lvMax: q(a.map(x => x.lv), 1),
    maeP50: a.length ? +q(a.map(x => x.mae), .5).toFixed(0) : null, maeP05: a.length ? +q(a.map(x => x.mae), .05).toFixed(0) : null,
    minP95: q(a.map(x => x.min), .95) });
  return { profit_baskets: row(good), loss_baskets: row(bad) };
}
const C_DM = r => r.dmSeq ? { dmTrig: r.dmTrig, dmRestart: r.dmRestart, dmAvgS: r.dmSeq.length ? +(r.dmSeq.reduce((x, y) => x + y, 0) / r.dmSeq.length).toFixed(2) : 1, dmLow: r.dmSeq.filter(x => x < 0.999).length } : {};
export function fmt(r) {
  return { net: Math.round(r.net), maxDD: Math.round(r.maxDD), maxDDpct: +r.maxDDpct.toFixed(1), worstFloat: Math.round(r.worstFloat), blown: r.blows.length,
    maxLv: r.maxLv, worstBasket: Math.round(r.worstBasket), hard: r.baskets.filter(x => x.why === 'HARD').length, baskets: r.baskets.length,
    bstop: r.baskets.filter(x => x.why === 'BSTOP').length, bstopLoss: Math.round(r.baskets.filter(x => x.why === 'BSTOP').reduce((x, y) => x + y.pl, 0)),
    tp: r.baskets.filter(x => x.why === 'TP' || x.why === 'DEEP_TP').length, worstMAE: Math.round(Math.min(0, ...r.baskets.map(x => x.mae))),
    balDD: Math.round(r.balDD), ddRatio: r.balDD > 0 ? +(r.maxDD / r.balDD).toFixed(1) : null,
    ageP95: q(r.baskets.map(x => x.min), .95), worstBasketLv: (r.baskets.find(x => x.pl === r.worstBasket) || {}).lv ?? null,
    deepBounce: r.baskets.reduce((x, y) => x + (y.deep || 0), 0), ...(r.swBlock ? { swCancel: r.swBlock } : {}), ...(r.exDays ? { exDays: r.exDays } : {}), ...(r.jfN ? { jumps: r.jfN, jfCancel: r.jfBlock } : {}), ...(r.vtOffDays ? { vtOffDays: r.vtOffDays } : {}), ...(r.tgBlock ? { tgCancel: r.tgBlock } : {}), ...(r.pbN || r.pbBank ? { a1Cuts: r.pbN, a1CutLoss: Math.round(r.pbSum), a1Banked: Math.round(r.pbBank) } : {}), ...(r.mfElig ? { mfOnPct: +(100 * r.mfOn / r.mfElig).toFixed(1), mfCancel: r.mfBlock } : {}),
    ...(r.wxN ? { wxTrig: r.wxN, wxCut: r.wxCut, wxLoss: Math.round(r.baskets.filter(x => x.why === 'WEXIT').reduce((x, y) => x + y.pl, 0)) } : {}),
    ...(C_DM(r)),
    ...(r.efDays ? { efLowDays: r.efHalf, efDays: r.efDays, efAvgS: +r.efAvg.toFixed(2) } : {}),
    starts: r.starts, safeExit: r.safeN, ...(r.rfN ? { rfCross: r.rfN } : {}), UI: +r.ui.toFixed(2), martin: r.martin === null ? null : +r.martin.toFixed(2) };
}

// B55 (10 Dec 2026, test se pehle tay): deep bounce (L8) ka order sirf tab jab basket shuru hone ke BAAD ka pakka M15 swing (fractal 2-2)
// bana ho aur price us swing se 0.3 ATR(M15) se zyada paar na gayi ho (BUY basket: swing Low, SELL: swing High). Warna deep order hatao.
export const B55V = [
  ['B55a mukhya: deep bounce sirf pakke swing par (fractal 2-2, 0.3 ATR)', { sw: { n: 2, k: 0.3 } }],
  ['B55b: fractal 3-3 (zyada pakka swing), 0.3 ATR', { sw: { n: 3, k: 0.3 } }],
  ['B55 PLACEBO: pichhla M15 bar Low/High (swing nahi), 0.3 ATR', { sw: { n: 0, k: 0.3 } }],
  ['Control deep 0.10: deep bounce lot 0.10 (aadha)', { deep: { ...BASE.deep, lot: 0.1 } }],
  ['Control deep OFF: deep bounce band', { deep: null }],
];
export const VARIANTS = [
  ['v1.13 baseline', {}],
  ['B22a: L7+ gap 2x, lot ruke (deep L8 ON)', { ae: { from1: 7, g1: 2, l1: 1, from2: 11, g2: 4, l2: 0.5 } }],
  ['B22b: deep OFF, L7-10 gap 2x, L11+ gap 4x lot 1/2', { deep: null, ae: { from1: 7, g1: 2, l1: 1, from2: 11, g2: 4, l2: 0.5 } }],
  ['v1.13 deep OFF (B22b ki tulna)', { deep: null }],
  ['B37 measuring run (balance $1M, v1.13 lot)', { balance: 1e6 }],
  ['B37: basket stop 4% balance (mukhya)', { bstop: 0.04 }],
  ['B37: basket stop 3% balance', { bstop: 0.03 }],
  ['B37: basket stop 5% balance', { bstop: 0.05 }],
  ['B38 mukhya: $x00/$x50 paar 0.5 ATR -> ulti side 90 min freeze', { rf: { step: 50, off: 0, k: 0.5, min: 90 } }],
  ['B38: 1.0 ATR / 90 min', { rf: { step: 50, off: 0, k: 1.0, min: 90 } }],
  ['B38: 0.5 ATR / 60 min', { rf: { step: 50, off: 0, k: 0.5, min: 60 } }],
  ['B38: 0.5 ATR / 120 min', { rf: { step: 50, off: 0, k: 0.5, min: 120 } }],
  ['B38: sirf $x00 (step 100) 0.5 ATR / 90', { rf: { step: 100, off: 0, k: 0.5, min: 90 } }],
  ['B38 PLACEBO: $x13/$x63 (gol nahi) 0.5 / 90', { rf: { step: 50, off: 13, k: 0.5, min: 90 } }],
  ['B38 PLACEBO: $x37/$x87 (gol nahi) 0.5 / 90', { rf: { step: 50, off: 37, k: 0.5, min: 90 } }],
  ['B53a mukhya: poori seedhi linear (+4/9 x lot0 har level)', { lin: { from: 1, inc: 4 / 9 } }],
  ['B53b: L1-6 1.3x, L7+ linear (+4/9 x lot0)', { lin: { from: 7, inc: 4 / 9 } }],
  ['B53c: linear + B22a gap (L7+ 2x, L11+ 4x)', { lin: { from: 1, inc: 4 / 9 }, ae: { from1: 7, g1: 2, l1: 1, from2: 11, g2: 4, l2: 0.5 } }],
  ...B55V,
];
export const LOTS = (cfg) => { const C = Object.assign({}, BASE, cfg); const r2 = x => Math.round(x * 100) / 100; const out = [];
  for (let k = 1; k <= 16; k++) out.push(C.lin && k >= C.lin.from ? Math.max(0.01, r2(C.lot0 * (Math.pow(C.mult, C.lin.from - 1) + (k - C.lin.from + 1) * C.lin.inc - (C.lin.from === 1 ? C.lin.inc : 0)))) : Math.max(0.01, r2(C.lot0 * Math.pow(C.mult, k - 1))));
  return out; };

function synth(n = 30000, seed = 7) {   // sirf code check: random walk M1 (gold jaisa $0.25 / min)
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const M = { t: [], o: [], h: [], l: [], c: [], s: [], n };
  let p = 2000, t = Date.UTC(2026, 0, 5) / 1000;
  for (let i = 0; i < n; i++) { const o = p, c = o + (rnd() - 0.5) * 0.9; const h = Math.max(o, c) + rnd() * 0.3, l = Math.min(o, c) - rnd() * 0.3;
    M.t.push(t); M.o.push(o); M.h.push(h); M.l.push(l); M.c.push(c); M.s.push(0.2); p = c; t += 60; }
  return M;
}

export function loadDk(years) {   // Dukascopy (Lab data/dukascopy): time bo bh bl bc ao ah al ac -> bid OHLC + spread (ask close - bid close)
  const M = { t: [], o: [], h: [], l: [], c: [], s: [], n: 0 };
  for (const y of years) {
    const L = zlib.gunzipSync(fs.readFileSync(new URL(`../../data/dukascopy/XAUUSD_M1_${y}.csv.gz`, import.meta.url))).toString().split('\n');
    for (let i = 1; i < L.length; i++) { const p = L[i].split('\t'); if (p.length < 9) continue; const t = +p[0]; if (M.t.length && t <= M.t[M.t.length - 1]) continue;
      M.t.push(t); M.o.push(+p[1]); M.h.push(+p[2]); M.l.push(+p[3]); M.c.push(+p[4]); M.s.push(Math.max(0.01, +p[8] - +p[4])); }
  }
  M.n = M.t.length; return M;
}

if (import.meta.url === 'file://' + process.argv[1] && process.argv[2] === '--dk') {
  const ys = [2021, 2022, 2023, 2024, 2025, 2026];
  // sp: fixed spread (Exness jaisa $0.26) — Dukascopy ka apna spread (~$0.4–0.8) se zyada hai, isliye dono dikhate hain
  const only53 = process.argv.includes('--b53'), only55 = process.argv.includes('--b55');
  const V = only55 ? [['v1.13 baseline', {}], ...B55V.map(([n, v]) => [n.split(':')[0], v]), ['v1.13 sp $0.26', {}, 0.26], ['B55a sp $0.26', B55V[0][1], 0.26], ['B55b sp $0.26', B55V[1][1], 0.26], ['PLACEBO sp $0.26', B55V[2][1], 0.26], ['deep 0.10 sp $0.26', B55V[3][1], 0.26], ['deep OFF sp $0.26', { deep: null }, 0.26]]
    : only53 ? [['v1.13 baseline', {}], ['B53a linear', { lin: { from: 1, inc: 4 / 9 } }], ['B53b L7+ linear', { lin: { from: 7, inc: 4 / 9 } }], ['B53c lin+gap', { lin: { from: 1, inc: 4 / 9 }, ae: { from1: 7, g1: 2, l1: 1, from2: 11, g2: 4, l2: 0.5 } }],
      ['v1.13 sp $0.26', {}, 0.26], ['B53a sp $0.26', { lin: { from: 1, inc: 4 / 9 } }, 0.26], ['B53b sp $0.26', { lin: { from: 7, inc: 4 / 9 } }, 0.26]]
    : [['v1.13 baseline', {}], ['v1.13 spread $0.26', {}, 0.26], ['B38 mukhya', { rf: { step: 50, off: 0, k: 0.5, min: 90 } }], ['B38 PLACEBO $x13', { rf: { step: 50, off: 13, k: 0.5, min: 90 } }]];
  for (const y of ys) {
    const M = loadDk([y]);
    console.log('DUKASCOPY', y, M.n, 'bars', new Date(M.t[0] * 1000).toISOString().slice(0, 10), '->', new Date(M.t[M.n - 1] * 1000).toISOString().slice(0, 10));
    if (only55) console.log(''.padEnd(20), 'swing base rate 2-2', JSON.stringify(swingStudy(M, 2)), '| 3-3', JSON.stringify(swingStudy(M, 3)), '| placebo', JSON.stringify(swingStudy(M, 0)));
    if (!only53 && !only55) console.log(''.padEnd(20), 'cross gol', JSON.stringify(crossStudy(M, V[2][1].rf)), '| placebo', JSON.stringify(crossStudy(M, V[3][1].rf)));
    for (const [name, v, sp] of V) console.log(name.padEnd(20), JSON.stringify(fmt(runShield(sp ? { ...M, s: M.s.map(() => sp) } : M, v))));
  }
} else if (import.meta.url === 'file://' + process.argv[1]) {
  const self = process.argv[2] === '--selftest';
  const M = self ? synth() : loadM1((process.argv[2] && !process.argv[2].startsWith('--')) ? process.argv[2] : new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname);
  const cut = Math.floor(M.n * 0.6);
  console.log(self ? 'SELFTEST (synthetic, score ke liye NAHI)' : 'DATA', M.n, 'bars', new Date(M.t[0] * 1000).toISOString().slice(0, 10), '->', new Date(M.t[M.n - 1] * 1000).toISOString().slice(0, 10), '| WF cut', new Date(M.t[cut] * 1000).toISOString().slice(0, 10));
  if (!self) console.log('B55 swing base rate (palat 1 ATR %):', '2-2', JSON.stringify(swingStudy(M, 2)), '| 3-3', JSON.stringify(swingStudy(M, 3)), '| placebo', JSON.stringify(swingStudy(M, 0)));
  const onlyNew = process.argv.includes('--b55');
  for (const [name, v] of (onlyNew ? [VARIANTS[0], ...B55V] : VARIANTS)) {
    for (const path of ['auto']) {
      const all = runShield(M, { ...v, path }), A = runShield(M, { ...v, path }, 0, cut), B = runShield(M, { ...v, path }, cut, M.n);
      console.log(name.padEnd(50), 'ALL', JSON.stringify(fmt(all)));
      console.log(''.padEnd(50), 'WF-1 (60%)', JSON.stringify(fmt(A)), '| WF-2 (40%)', JSON.stringify(fmt(B)));
      if (name === 'v1.13 baseline') console.log(''.padEnd(50), 'MAE (B24)', JSON.stringify(maeTable(all)));
      if (name === 'v1.13 baseline' && !self) for (const [nm, rf] of [['gol $x00/$x50', { step: 50, off: 0, k: 0.5 }], ['gol $x00', { step: 100, off: 0, k: 0.5 }], ['placebo $x13', { step: 50, off: 13, k: 0.5 }], ['placebo $x37', { step: 50, off: 37, k: 0.5 }]])
        console.log(''.padEnd(50), 'B38 cross study', nm.padEnd(14), JSON.stringify(crossStudy(M, rf)));
    }
  }
}
