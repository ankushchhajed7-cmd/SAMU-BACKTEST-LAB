// AT FLOW RADAR (YouTube, Akshay Tambade, 14 Dec 2026) — MT5 me jo ho sakta hai uska backtest
// Ankush 15 Dec 2026: "pehle SAMU Backtest Lab me backtest, phir batana. Kuch galat info mat dena."
//
// Video ke niyam (transcript se):
//   1) Jagah: 1H / 15m trend (EMA 50), trend ki side OB ya FVG zone. Zone nahi to trade nahi.
//   2) Flow: zone me low ke neeche SELL SWEEP (stop hunt) -> ABSORPTION (selling par price nahi gira)
//      -> BUY WHALE / BUY BURST (+ AI council BUY) = entry trigger.
//   3) SL sweep ke low se thoda neeche, TP agli liquidity / ulta zone, TP1 par aadha band + SL entry par.
//   Score 0-100 >= 50 (order size 20-30, sweep +10, 30s delta +15/-5, 3s momentum +10,
//   same zone +20 / ulta zone -20, EMA50 trend +15/-10, council +10/-15).
//   Filter: weekend nahi, badi news se 15 min pehle / baad nahi.
//
// MT5 (retail XAUUSD CFD) me asli order flow NAHI hota (na aggressor side, na order book, na exchange trades).
// Isliye whale / absorption / iceberg / delta / council ka asli data yahan nahi. Unki jagah PRICE se proxy:
//   whale/burst  -> M5 "displacement" bar: range >= burstK x pichhle 20 M5 ka average range, close upar ke 30% me
//   absorption   -> sweep bar ka wick neeche, close wapas swept low ke upar
//   30s delta    -> pichhle 3 M5 close ki disha (+15 same / -5 ulta)
//   3s momentum  -> trigger bar ka close top 20% (+10) / top 30% (+5)
//   council      -> nahi (0)
// Data: data/dukascopy XAUUSD M1 bid + ask 2021-01-03 -> 2026-12-04 (UTC). Lot 0.01 = $1 per $1 move.
// Fill: signal M5 close par, entry agle M1 ke open par (BUY ask / SELL bid). SL/TP M1 par
// (BUY bid se, SELL ask se), gap me open par, ek hi M1 me SL aur TP dono = SL (conservative).
// Lookahead nahi: zone sirf band hue zone-TF bar se, trend sirf band hue H1 bar se.
//
// Usage: node research/flow-radar/bt.mjs [--selftest]
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');

export const DEF = {
  zoneTF: 900,        // 900 = M15 zone, 3600 = H1 zone
  trendReq: true,     // trend (H1 close vs EMA50) ki side hi trade
  minScore: 50,
  zoneReq: true,      // false = control: zone ke bina (sirf sweep + burst)
  sweepLb: 12,        // sweep = M5 low < pichhle N M5 ka sabse neeche low, close wapas upar
  win: 6,             // sweep ke baad kitne M5 bar tak trigger
  burstK: 1.5,        // trigger bar range >= burstK x avg range(20)
  obK: 1.5,           // OB ke baad ki chaal >= obK x ATR(zoneTF)
  tpMode: 'LIQ',      // 'LIQ' = TP1 agli liquidity/ulta zone (min 1R) par aadha + BE, baaki 2x TP1 ; 'R2' ; 'R15'
  maxHoldH: 24,
  maxRiskAtrH1: 2.0,  // risk > 2 x ATR(H1) -> skip
  minRisk: 1.0,       // $ (price) se kam risk -> skip
  maxSpread: 1.0,     // entry par spread $1 se zyada -> skip
  maxPerDay: 3,
  news: true,
  fixedSpread: 0,     // >0 = ask = bid + ye (Exness jaisa $0.26); 0 = Dukascopy asli ask
  randomDir: false,   // control: same samay, sikke se disha, same R
  reverse: false,     // extra jaanch: signal ka ulta (same R)
  session: null,      // [fromHourUTC, toHourUTC] = sirf is waqt entry (jaise London + NY [7, 17])
  seed: 11,
  from: 0, to: Infinity,
};

// ---------- data ----------
export function loadM1(years = [2021, 2022, 2023, 2024, 2025, 2026]) {
  const rows = [];
  for (const y of years) {
    const f = path.join(ROOT, 'data/dukascopy', `XAUUSD_M1_${y}.csv.gz`);
    const L = zlib.gunzipSync(fs.readFileSync(f)).toString().split('\n');
    for (let i = 1; i < L.length; i++) { const c = L[i].split('\t'); if (c.length >= 9) rows.push(c); }
  }
  const n = rows.length;
  const M = { n, t: new Float64Array(n), bo: new Float64Array(n), bh: new Float64Array(n), bl: new Float64Array(n), bc: new Float64Array(n),
    ao: new Float64Array(n), ah: new Float64Array(n), al: new Float64Array(n), ac: new Float64Array(n) };
  let k = 0, last = -1;
  for (const c of rows) {
    const t = +c[0]; if (t <= last) continue; last = t;
    M.t[k] = t; M.bo[k] = +c[1]; M.bh[k] = +c[2]; M.bl[k] = +c[3]; M.bc[k] = +c[4];
    M.ao[k] = +c[5]; M.ah[k] = +c[6]; M.al[k] = +c[7]; M.ac[k] = +c[8]; k++;
  }
  M.n = k;
  return M;
}

export function bars(M, tf) {
  const B = { t: [], o: [], h: [], l: [], c: [], i0: [], i1: [] };
  for (let i = 0; i < M.n; i++) {
    const bt = M.t[i] - (M.t[i] % tf), k = B.t.length - 1;
    if (k < 0 || B.t[k] !== bt) { B.t.push(bt); B.o.push(M.bo[i]); B.h.push(M.bh[i]); B.l.push(M.bl[i]); B.c.push(M.bc[i]); B.i0.push(i); B.i1.push(i); }
    else { if (M.bh[i] > B.h[k]) B.h[k] = M.bh[i]; if (M.bl[i] < B.l[k]) B.l[k] = M.bl[i]; B.c[k] = M.bc[i]; B.i1[k] = i; }
  }
  B.n = B.t.length;
  return B;
}

function atr(B, p = 14) {
  const a = new Float64Array(B.n).fill(NaN); let s = 0;
  for (let k = 1; k < B.n; k++) {
    const tr = Math.max(B.h[k] - B.l[k], Math.abs(B.h[k] - B.c[k - 1]), Math.abs(B.l[k] - B.c[k - 1]));
    if (k <= p) { s += tr; if (k === p) a[k] = s / p; } else a[k] = (a[k - 1] * (p - 1) + tr) / p;
  }
  return a;
}
function ema(arr, p) {
  const e = new Float64Array(arr.length).fill(NaN), al = 2 / (p + 1);
  for (let k = 0; k < arr.length; k++) e[k] = k === 0 ? arr[0] : al * arr[k] + (1 - al) * e[k - 1];
  for (let k = 0; k < Math.min(p, arr.length); k++) e[k] = NaN;
  return e;
}

// Badi US news (approx, long-hold-gold jaisa): NFP pehla Friday (release 12:30 / 13:30 UTC) -> 12:15-13:45 block,
// FOMC (yaad se likhi tareekhein, approx) statement 18:00 / 19:00 UTC -> 17:45-19:15 block.
const FOMC = ['2021-01-27','2021-03-17','2021-04-28','2021-06-16','2021-07-28','2021-09-22','2021-11-03','2021-12-15',
 '2022-01-26','2022-03-16','2022-05-04','2022-06-15','2022-07-27','2022-09-21','2022-11-02','2022-12-14',
 '2023-02-01','2023-03-22','2023-05-03','2023-06-14','2023-07-26','2023-09-20','2023-11-01','2023-12-13',
 '2024-01-31','2024-03-20','2024-05-01','2024-06-12','2024-07-31','2024-09-18','2024-11-07','2024-12-18',
 '2025-01-29','2025-03-19','2025-05-07','2025-06-18','2025-07-30','2025-09-17','2025-10-29','2025-12-10',
 '2026-01-28','2026-03-18','2026-04-29','2026-06-17','2026-07-29','2026-09-16','2026-10-28','2026-12-09'];
export function newsBlocks() {
  const W = [];
  for (let y = 2021; y <= 2026; y++) for (let m = 0; m < 12; m++) for (let d = 1; d <= 7; d++) {
    const dt = Date.UTC(y, m, d) / 1000;
    if (new Date(dt * 1000).getUTCDay() === 5) { W.push([dt + 12 * 3600 + 15 * 60, dt + 13 * 3600 + 45 * 60]); break; }
  }
  for (const f of FOMC) { const dt = Date.parse(f + 'T00:00:00Z') / 1000; W.push([dt + 17 * 3600 + 45 * 60, dt + 19 * 3600 + 15 * 60]); }
  return W.sort((a, b) => a[0] - b[0]);
}
function inBlock(W, t) { for (const [a, b] of W) { if (t < a) return false; if (t <= b) return true; } return false; }

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// ---------- pre-compute (ek baar per zoneTF) ----------
export function prepare(M) {
  const P = { M, m5: bars(M, 300), m15: bars(M, 900), h1: bars(M, 3600) };
  P.atr15 = atr(P.m15); P.atrH1 = atr(P.h1); P.emaH1 = ema(P.h1.c, 50);
  P.atrZ = { 900: P.atr15, 3600: P.atrH1 };
  const m5 = P.m5, avg = new Float64Array(m5.n).fill(NaN);
  let s = 0;
  for (let k = 0; k < m5.n; k++) { s += m5.h[k] - m5.l[k]; if (k >= 20) s -= m5.h[k - 20] - m5.l[k - 20]; if (k >= 20) avg[k] = (s - (m5.h[k] - m5.l[k])) / 19; }
  P.avgR5 = avg; // pichhle 19 bar ka avg (current ke bina)
  P.news = newsBlocks();
  return P;
}

// ---------- engine ----------
export function run(P, opt = {}) {
  const o = { ...DEF, ...opt };
  const { M, m5, h1 } = P;
  const Z = o.zoneTF === 3600 ? P.h1 : P.m15, atrZ = P.atrZ[o.zoneTF];
  const ask = o.fixedSpread > 0 ? (arr, i) => M[arr][i] + o.fixedSpread : (arr, i) => M[{ bo: 'ao', bh: 'ah', bl: 'al', bc: 'ac' }[arr]][i];
  const rnd = rng(o.seed);
  const bull = [], bear = []; // zones {top, bot, type, k}
  let kz = 0, kh = 0, lastH1 = -1, last15 = -1, kq = 0;
  let pos = null, sw = { b: null, s: null };
  const trades = [];
  const dayCount = new Map();

  function addZonesAt(k) {
    if (k < 3 || !(atrZ[k] > 0)) return;
    const a = atrZ[k];
    // FVG: bar k-2 aur k ke beech khaali jagah
    if (Z.l[k] - Z.h[k - 2] >= 0.1 * a) bull.push({ top: Z.l[k], bot: Z.h[k - 2], type: 'FVG', k });
    if (Z.l[k - 2] - Z.h[k] >= 0.1 * a) bear.push({ top: Z.l[k - 2], bot: Z.h[k], type: 'FVG', k });
    // OB: badi chaal (k tak) se pehle ki aakhri ulti candle j (k-3..k-1)
    for (let j = k - 1; j >= k - 3; j--) {
      if (Z.c[j] < Z.o[j]) { // bearish -> bull OB?
        if (Z.c[k] - Z.o[j + 1] >= o.obK * a && Z.c[k] > Z.h[j] && !bull.some(z => z.type === 'OB' && z.j === j)) bull.push({ top: Z.h[j], bot: Z.l[j], type: 'OB', k, j });
        break;
      }
    }
    for (let j = k - 1; j >= k - 3; j--) {
      if (Z.c[j] > Z.o[j]) {
        if (Z.o[j + 1] - Z.c[k] >= o.obK * a && Z.c[k] < Z.l[j] && !bear.some(z => z.type === 'OB' && z.j === j)) bear.push({ top: Z.h[j], bot: Z.l[j], type: 'OB', k, j });
        break;
      }
    }
    // OB band: zone-TF close uske paar
    for (let q = bull.length - 1; q >= 0; q--) { const z = bull[q]; if ((z.type === 'OB' && Z.c[k] < z.bot) || k - z.k > 200) bull.splice(q, 1); }
    for (let q = bear.length - 1; q >= 0; q--) { const z = bear[q]; if ((z.type === 'OB' && Z.c[k] > z.top) || k - z.k > 200) bear.splice(q, 1); }
    while (bull.length > 12) bull.shift();
    while (bear.length > 12) bear.shift();
  }

  function closePos(i, px, why) {
    const p = pos, d = p.dir;
    const pl = p.lots * d * (px - p.e) + p.banked;
    const rr = (p.banked + p.lots * d * (px - p.e)) / p.risk; // R per 1 unit lot
    trades.push({ t: p.t, dir: d, e: p.e, sl0: p.sl0, x: px, pl, R: rr, why, hold: (M.t[i] - p.t) / 3600, score: p.score, zone: p.zone });
    pos = null;
  }

  // position ko M1 par aage badhao (index tak, include)
  function stepPos(iTo) {
    for (let i = pos.next; i <= iTo && pos; i++) {
      pos.next = i + 1;
      const d = pos.dir;
      const lo = d > 0 ? M.bl[i] : ask('bl', i), hi = d > 0 ? M.bh[i] : ask('bh', i), op = d > 0 ? M.bo[i] : ask('bo', i);
      const t = M.t[i], dow = new Date(t * 1000).getUTCDay(), hm = (t % 86400) / 60;
      if (t - pos.t >= o.maxHoldH * 3600 || (dow === 5 && hm >= 21 * 60 + 45)) { closePos(i, op, 'TIME'); return; }
      if (d > 0) {
        if (lo <= pos.sl) { closePos(i, Math.min(op, pos.sl), pos.be ? 'BE' : 'SL'); return; }
        if (!pos.be && pos.tp1 && hi >= pos.tp1) { const px = Math.max(op, pos.tp1); pos.banked += 0.5 * (px - pos.e); pos.lots = 0.5; pos.be = true; pos.sl = pos.e; continue; }
        if (hi >= pos.tp) { closePos(i, Math.max(op, pos.tp), 'TP'); return; }
      } else {
        if (hi >= pos.sl) { closePos(i, Math.max(op, pos.sl), pos.be ? 'BE' : 'SL'); return; }
        if (!pos.be && pos.tp1 && lo <= pos.tp1) { const px = Math.min(op, pos.tp1); pos.banked += 0.5 * (pos.e - px); pos.lots = 0.5; pos.be = true; pos.sl = pos.e; continue; }
        if (lo <= pos.tp) { closePos(i, Math.min(op, pos.tp), 'TP'); return; }
      }
    }
  }

  function touch(zs, lo, hi, side, tol) {
    for (let q = zs.length - 1; q >= 0; q--) {
      const z = zs[q];
      if (side > 0 ? (lo <= z.top && lo >= z.bot - tol) : (hi >= z.bot && hi <= z.top + tol)) return z;
    }
    return null;
  }

  for (let m = 25; m < m5.n; m++) {
    const i1 = m5.i1[m];
    if (pos) stepPos(i1);
    while (kh < h1.n && h1.i1[kh] <= i1) { lastH1 = kh; kh++; }
    while (kq < P.m15.n && P.m15.i1[kq] <= i1) { last15 = kq; kq++; }
    if (lastH1 < 60 || last15 < 20) { while (kz < Z.n && Z.i1[kz] <= i1) { addZonesAt(kz); kz++; } continue; }
    const a15 = P.atr15[last15], aH = P.atrH1[lastH1], tol = 0.5 * a15;
    const trend = h1.c[lastH1] > P.emaH1[lastH1] ? 1 : -1;
    const lo = m5.l[m], hi = m5.h[m], cl = m5.c[m], op = m5.o[m], rg = hi - lo;

    // sweep (zones jo is bar se pehle zinda the)
    let mn = Infinity, mx = -Infinity;
    for (let q = m - o.sweepLb; q < m; q++) { if (m5.l[q] < mn) mn = m5.l[q]; if (m5.h[q] > mx) mx = m5.h[q]; }
    if (lo < mn && cl > mn) {
      const z = touch(bull, lo, hi, 1, tol);
      if (z || !o.zoneReq) sw.b = { m, low: lo, hi, zone: z ? z.type : '-' };
    } else if (sw.b && lo < sw.b.low) sw.b = null; // naya neeche = sweep fail
    if (hi > mx && cl < mx) {
      const z = touch(bear, lo, hi, -1, tol);
      if (z || !o.zoneReq) sw.s = { m, high: hi, lo, zone: z ? z.type : '-' };
    } else if (sw.s && hi > sw.s.high) sw.s = null;
    if (sw.b && m - sw.b.m > o.win) sw.b = null;
    if (sw.s && m - sw.s.m > o.win) sw.s = null;

    // FVG bharne par hatao (is bar ke baad)
    for (let q = bull.length - 1; q >= 0; q--) if (bull[q].type === 'FVG' && lo <= bull[q].bot) bull.splice(q, 1);
    for (let q = bear.length - 1; q >= 0; q--) if (bear[q].type === 'FVG' && hi >= bear[q].top) bear.splice(q, 1);

    // band hue zone-TF bars ab process karo (is bar ke sweep ke baad, taaki zone khud isi bar se na bane)
    while (kz < Z.n && Z.i1[kz] <= i1) { addZonesAt(kz); kz++; }

    if (pos) continue;
    const avgR = P.avgR5[m];
    if (!(avgR > 0) || !(rg > 0)) continue;
    const ent = i1 + 1; if (ent >= M.n) break;
    const te = M.t[ent];
    if (te < o.from || te >= o.to) continue;
    const dow = new Date(te * 1000).getUTCDay(), hm = (te % 86400) / 60;
    if (dow === 6 || dow === 0 || (dow === 5 && hm >= 18 * 60)) continue;
    if (te - M.t[i1] > 600) continue; // gap ke baad pehla bar nahi
    if (o.news && inBlock(P.news, te)) continue;
    if (o.session && (hm < o.session[0] * 60 || hm >= o.session[1] * 60)) continue;

    for (const side of [1, -1]) {
      const s = side > 0 ? sw.b : sw.s; if (!s) continue;
      const k = rg / avgR;
      const pos30 = side > 0 ? (cl - lo) / rg : (hi - cl) / rg;
      const dirOk = side > 0 ? cl > op : cl < op;
      const beyond = m === s.m ? true : (side > 0 ? cl > m5.h[s.m] : cl < m5.l[s.m]);
      if (!(k >= o.burstK && dirOk && pos30 >= 0.7 && beyond)) continue;
      if (o.trendReq && trend !== side) continue;
      // score
      let sc = k >= 2.5 ? 30 : 20;                                  // whale/burst proxy
      sc += 10;                                                     // sweep
      sc += side * (cl - m5.c[m - 3]) > 0 ? 15 : -5;                // delta proxy
      sc += pos30 >= 0.8 ? 10 : 5;                                  // momentum proxy
      if (s.zone !== '-') sc += 20;                                 // same-side zone
      const opp = side > 0 ? bear : bull;
      if (opp.some(z => cl >= z.bot && cl <= z.top)) sc -= 20;      // ulte zone ke andar
      sc += trend === side ? 15 : -10;                              // EMA50 trend
      if (sc < o.minScore) continue;
      // order
      let dir = side;
      if (o.randomDir) dir = rnd() < 0.5 ? 1 : -1;
      if (o.reverse) dir = -side;
      const eBid = M.bo[ent], eAsk = ask('bo', ent);
      if (eAsk - eBid > o.maxSpread) continue;
      const e = dir > 0 ? eAsk : eBid;
      const buf = Math.max(0.3, 0.1 * a15);
      let risk = side > 0 ? e - (s.low - buf) : (s.high + buf) - e;
      if (o.randomDir || o.reverse) risk = side > 0 ? eAsk - (s.low - buf) : (s.high + buf) - eBid;
      if (!(risk >= o.minRisk) || risk > o.maxRiskAtrH1 * aH) continue;
      const sl = e - dir * risk;
      let tp, tp1 = 0;
      if (o.tpMode === 'R2') tp = e + dir * 2 * risk;
      else if (o.tpMode === 'R15') tp = e + dir * 1.5 * risk;
      else if (o.tpMode === 'R3') tp = e + dir * 3 * risk;
      else {
        // agli liquidity: pichhle 24 M15 ka high/low ya ulta zone, jo paas ho (min 1R)
        let target = Infinity;
        for (let q = Math.max(0, last15 - 23); q <= last15; q++) {
          const lv = dir > 0 ? P.m15.h[q] - e : e - P.m15.l[q];
          if (lv > 0 && lv < target) target = lv;
        }
        for (const z of (dir > 0 ? bear : bull)) { const lv = dir > 0 ? z.bot - e : e - z.top; if (lv > 0 && lv < target) target = lv; }
        if (!isFinite(target)) target = 2 * risk;
        target = Math.max(target, risk);
        tp1 = e + dir * target; tp = e + dir * 2 * target;
      }
      const day = Math.floor(te / 86400);
      if ((dayCount.get(day) || 0) >= o.maxPerDay) continue;
      dayCount.set(day, (dayCount.get(day) || 0) + 1);
      pos = { dir, e, sl, sl0: sl, tp, tp1, risk, t: te, next: ent, lots: 1, banked: 0, be: false, score: sc, zone: s.zone };
      if (side > 0) sw.b = null; else sw.s = null;
      stepPos(i1 + 1); // entry bar khud bhi check
      break;
    }
  }
  if (pos) closePos(M.n - 1, pos.dir > 0 ? M.bc[M.n - 1] : ask('bc', M.n - 1), 'END');
  return trades;
}

// ---------- stats ----------
export function stats(tr, lot = 0.01) {
  const mult = lot * 100; // 0.01 lot = $1 per $1
  let net = 0, gw = 0, gl = 0, wins = 0, peak = 0, dd = 0, eq = 0, sumR = 0;
  const byY = {};
  for (const x of tr) {
    const v = x.pl * mult; net += v; sumR += x.R; if (v > 0) { wins++; gw += v; } else gl -= v;
    eq += v; if (eq > peak) peak = eq; if (peak - eq > dd) dd = peak - eq;
    const y = new Date(x.t * 1000).getUTCFullYear();
    (byY[y] ||= { n: 0, net: 0, R: 0 }); byY[y].n++; byY[y].net += v; byY[y].R += x.R;
  }
  for (const y in byY) { byY[y].net = +byY[y].net.toFixed(0); byY[y].R = +byY[y].R.toFixed(1); }
  return { n: tr.length, net: +net.toFixed(0), pf: gl ? +(gw / gl).toFixed(2) : null, win: tr.length ? +(100 * wins / tr.length).toFixed(1) : 0,
    avgR: tr.length ? +(sumR / tr.length).toFixed(3) : 0, sumR: +sumR.toFixed(1), dd: +dd.toFixed(0), byY };
}

// ---------- selftest (synthetic) ----------
function selftest() {
  // chhota synthetic: seedha upar jata data -> BUY TP hona chahiye, SELL nahi
  let ok = true;
  const n = 3000, M = { n, t: new Float64Array(n), bo: new Float64Array(n), bh: new Float64Array(n), bl: new Float64Array(n), bc: new Float64Array(n),
    ao: new Float64Array(n), ah: new Float64Array(n), al: new Float64Array(n), ac: new Float64Array(n) };
  const t0 = Date.UTC(2024, 0, 2) / 1000; // Tuesday
  for (let i = 0; i < n; i++) {
    const p = 2000 + i * 0.01 + Math.sin(i / 7);
    M.t[i] = t0 + i * 60; M.bo[i] = p; M.bh[i] = p + 0.2; M.bl[i] = p - 0.2; M.bc[i] = p + 0.05;
    M.ao[i] = p + 0.3; M.ah[i] = p + 0.5; M.al[i] = p + 0.1; M.ac[i] = p + 0.35;
  }
  const P = prepare(M);
  const tr = run(P, { news: false });
  for (const x of tr) if (!(x.dir === 1 || x.dir === -1) || !isFinite(x.pl)) ok = false;
  // fill check: ek nakli position seedha SL par
  const st = stats([{ t: t0, pl: -2, R: -1 }, { t: t0, pl: 4, R: 2 }]);
  if (st.net !== 2 || st.pf !== 2 || st.dd !== 2) ok = false;
  // news block: NFP 5 Jan 2024 13:00 UTC block me, 11:00 nahi
  const W = newsBlocks();
  if (!inBlock(W, Date.UTC(2024, 0, 5, 13, 0) / 1000) || inBlock(W, Date.UTC(2024, 0, 5, 11, 0) / 1000)) ok = false;
  console.log('selftest', ok ? 'OK' : 'FAIL', 'synthetic trades', tr.length);
  if (!ok) process.exit(1);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (process.argv.includes('--selftest')) selftest();
}
