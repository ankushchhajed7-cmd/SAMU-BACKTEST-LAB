// LONG-HOLD GOLD (Ankush, 15 Dec 2026) — "ek trade lagao, bhool jao, hafte me ek baar dekho"
// Ankush ke niyam:
//  - Khata $2,000 (ya $5,000), 4 hisse. Har trade 0.01 lot, TP $100 (ya $50), SL nahi.
//  - Badi tezi ke baad SELL, badi girawat ke baad BUY (market ke hisaab se).
//  - Ek trade atak jaaye (jaise $500 ulta), tab hi agla hissa naya trade leta hai.
//  - Baaki trades ke profit se atka trade band (bina kul nuksan).
//  - Hafte me ek baar dekhna: Monday ko Buy Limit / Sell Limit + TP rakho, agle Monday tak.
// Backtest model:
//  - Har Monday (pehla bar, UTC+2 = Sun 22:00 UTC) "check": (1) recovery close, (2) pichhla pending hatao,
//    (3) signal ho aur hissa khaali ho to naya pending (limit) + TP.
//  - Pending broker par: BUY LIMIT fill jab ask low <= L (gap me open par), SELL LIMIT fill jab bid high >= L.
//  - TP broker par: BUY TP bid >= e+TP, SELL TP ask <= e-TP (gap me open par). SL nahi.
//  - Swap: har khule trade par har calendar din `swap` $ (0.01 lot), dono side (conservative).
//  - Signal (D1 from M1, din = UTC+2): SMA20 close, ATR20, SMA100.
//      MR  (Ankush ka idea): open > SMA20 + k*ATR -> SELL LIMIT open + a*ATR ; open < SMA20 - k*ATR -> BUY LIMIT open - a*ATR
//      TR  (trend pullback): SMA20 > SMA100 -> BUY LIMIT open - a*ATR ; else SELL LIMIT open + a*ATR
//      RND (control): har hafte sikka (seeded) -> market order
//  - Hisse: open < parts, aur (koi khula nahi YA har khula trade <= -step) tabhi naya.
//  - Recovery (pool): kisi trade ke khulne ke baad doosre trades ke TP ka `poolPct` hissa us atke trade ke pool me.
//    Monday check par pool + floating(atka) >= 0 -> atka band, pool se loss kata (kul nuksan 0).
// Usage: node research/long-hold-gold/bt.mjs [--selftest]
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const SHIFT = 2 * 3600; // din/hafta UTC+2 (Sun 22:00 UTC = Monday shuru)

export const DEF = {
  mode: 'MR', k: 1.5, a: 0.5, tp: 100, parts: 4, step: 500,
  poolPct: 1, swap: 0, lot: 0.01, seed: 7, recovery: true,
  sl: 0,          // >0 = door ka SL $ (price), 0 = SL nahi
  flipExit: false, // Monday check: trend (SMA20 vs SMA100) trade ke khilaaf ho gaya -> band (profit ho ya loss)
  newsClose: 0,   // >0 = NFP / FOMC se pehle, trade +$X ya zyada profit me ho to band (loss me kabhi nahi)
  start: 0,       // unix sec: is tareekh se pehle naya trade nahi
  hedge: null,    // Ankush 15 Dec: { at, tp, sl } -> main trade -$at par ulta 0.01 hedge (stop order), hedge TP +$tp (pool me),
                  // hedge SL -$sl (market wapas palta = hedge hatao). Hedge band hone ke baad agle Monday phir taiyaar.
};

export function loadM1(years = [2021, 2022, 2023, 2024, 2025, 2026]) {
  const parts = [];
  let n = 0;
  for (const y of years) {
    const f = path.join(ROOT, 'data/dukascopy', `XAUUSD_M1_${y}.csv.gz`);
    const lines = zlib.gunzipSync(fs.readFileSync(f)).toString().split('\n');
    const arr = [];
    for (let i = 1; i < lines.length; i++) {
      const c = lines[i].split('\t');
      if (c.length < 9) continue;
      arr.push(c.map(Number));
    }
    parts.push(arr); n += arr.length;
  }
  const M = { t: new Float64Array(n), bo: new Float64Array(n), bh: new Float64Array(n), bl: new Float64Array(n), bc: new Float64Array(n),
    ao: new Float64Array(n), ah: new Float64Array(n), al: new Float64Array(n), ac: new Float64Array(n), n };
  let i = 0;
  for (const arr of parts) for (const c of arr) {
    M.t[i] = c[0]; M.bo[i] = c[1]; M.bh[i] = c[2]; M.bl[i] = c[3]; M.bc[i] = c[4];
    M.ao[i] = c[5]; M.ah[i] = c[6]; M.al[i] = c[7]; M.ac[i] = c[8]; i++;
  }
  return M;
}

// D1 bars (bid) from M1, din = UTC+2
export function dailyFromM1(M) {
  const D = [];
  let cur = null;
  for (let i = 0; i < M.n; i++) {
    const d = Math.floor((M.t[i] + SHIFT) / 86400);
    if (!cur || cur.d !== d) { cur = { d, o: M.bo[i], h: M.bh[i], l: M.bl[i], c: M.bc[i], i0: i }; D.push(cur); }
    else { if (M.bh[i] > cur.h) cur.h = M.bh[i]; if (M.bl[i] < cur.l) cur.l = M.bl[i]; cur.c = M.bc[i]; }
  }
  return D;
}

function indicators(D) {
  const n = D.length, sma20 = new Float64Array(n).fill(NaN), sma100 = new Float64Array(n).fill(NaN), atr = new Float64Array(n).fill(NaN);
  for (let j = 0; j < n; j++) {
    if (j >= 19) { let s = 0; for (let q = j - 19; q <= j; q++) s += D[q].c; sma20[j] = s / 20; }
    if (j >= 99) { let s = 0; for (let q = j - 99; q <= j; q++) s += D[q].c; sma100[j] = s / 100; }
    if (j >= 20) {
      let s = 0;
      for (let q = j - 19; q <= j; q++) {
        const pc = D[q - 1].c, b = D[q];
        s += Math.max(b.h - b.l, Math.abs(b.h - pc), Math.abs(b.l - pc));
      }
      atr[j] = s / 20;
    }
  }
  return { sma20, sma100, atr };
}

// Badi US news (approx): NFP = har mahine pehla Friday 12:00 UTC (release 12:30/13:30 UTC se pehle),
// FOMC faisla = din 17:00 UTC (yaad se likhi tareekhein, 2021-2026; approx).
const FOMC = ['2021-01-27','2021-03-17','2021-04-28','2021-06-16','2021-07-28','2021-09-22','2021-11-03','2021-12-15',
 '2022-01-26','2022-03-16','2022-05-04','2022-06-15','2022-07-27','2022-09-21','2022-11-02','2022-12-14',
 '2023-02-01','2023-03-22','2023-05-03','2023-06-14','2023-07-26','2023-09-20','2023-11-01','2023-12-13',
 '2024-01-31','2024-03-20','2024-05-01','2024-06-12','2024-07-31','2024-09-18','2024-11-07','2024-12-18',
 '2025-01-29','2025-03-19','2025-05-07','2025-06-18','2025-07-30','2025-09-17','2025-10-29','2025-12-10',
 '2026-01-28','2026-03-18','2026-04-29','2026-06-17','2026-07-29','2026-09-16','2026-10-28','2026-12-09'];
export function newsTimes(y0 = 2012, y1 = 2026) {
  const T = [];
  for (let y = y0; y <= y1; y++) for (let m = 0; m < 12; m++) {
    for (let d = 1; d <= 7; d++) { const dt = new Date(Date.UTC(y, m, d, 12, 0)); if (dt.getUTCDay() === 5) { T.push(dt.getTime() / 1000); break; } }
  }
  for (const f of FOMC) T.push(Date.parse(f + 'T17:00:00Z') / 1000);
  return T.sort((a, b) => a - b);
}

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

// Weekly signal (sirf pichhle band din ke data se; lookahead nahi)
export function signal(C, D, I, j, open, r) {
  // j = pichhla band din ka index
  const s20 = I.sma20[j], s100 = I.sma100[j], atr = I.atr[j];
  if (C.mode === 'RND') return { side: r() < 0.5 ? 1 : -1, price: null };
  if (C.mode === 'BOTH') return { both: true }; // Ankush 15 Dec: BUY + SELL saath, jo TP pe pahunche band, doosra apne TP ka wait
  if (!(atr > 0) || !(s20 > 0)) return null;
  if (C.mode === 'MR') {
    if (open > s20 + C.k * atr) return { side: -1, price: open + C.a * atr };
    if (open < s20 - C.k * atr) return { side: 1, price: open - C.a * atr };
    return null;
  }
  if (C.mode === 'TR') {
    if (!(s100 > 0)) return null;
    return s20 > s100 ? { side: 1, price: open - C.a * atr } : { side: -1, price: open + C.a * atr };
  }
  if (C.mode === 'MRT') { // MR sirf trend ke saath (tezi me sirf BUY dip, mandi me sirf SELL rally)
    if (!(s100 > 0)) return null;
    if (s20 > s100 && open < s20 - C.k * atr) return { side: 1, price: open - C.a * atr };
    if (s20 < s100 && open > s20 + C.k * atr) return { side: -1, price: open + C.a * atr };
    return null;
  }
  return null;
}

export function run(M, D, cfg = {}) {
  const C = { ...DEF, ...cfg };
  const I = indicators(D);
  const k = C.lot * 100; // $ per $1 move
  const r = rng(C.seed);
  const dayIdx = new Map(); D.forEach((b, j) => dayIdx.set(b.d, j));
  let realized = 0, swapPaid = 0;
  const open = [];     // {side,e,t0,i0,pool,swap}
  const closed = [];   // {side,e,x,t0,t1,pl,swap,how}
  let pend = null;     // {side,L,tp}
  let minFloat = 0, minFloatT = 0, maxOpen = 0, weeksAll4 = 0, weeks = 0, recoveries = 0, lossCloses = 0;
  let minEq2 = Infinity, minEq5 = Infinity, blown2 = null, blown5 = null;
  let lastWeek = -1, lastSwapDay = -1, newsClosed = 0, flipClosed = 0, slClosed = 0;
  let hedges = 0, hedgeTP = 0, hedgeSL = 0, hedgePL = 0, hedgeSwap = 0;
  const NEWS = C.newsClose ? newsTimes() : []; let ni = 0;

  const fl = (p, b, a) => p.side === 1 ? (b - p.e) * k : (p.e - a) * k;

  function closeTrade(p, x, t, how) {
    if (p.hg) closeHedge(p, p.hg.side === 1 ? M.bc[curI] : M.ac[curI], 'MAIN');
    const pl = (p.side === 1 ? x - p.e : p.e - x) * k;
    realized += pl;
    closed.push({ side: p.side, e: p.e, x, t0: p.t0, t1: t, pl, swap: p.swap, how, mae: p.mae, h25: p.h25, h50: p.h50 });
    open.splice(open.indexOf(p), 1);
    if (how === 'TP') {
      // profit ka poolPct hissa sabse purane atke trade ke pool me (jo is trade se pehle khula)
      const share = pl * C.poolPct;
      const stuck = open.filter(q => q.t0 < p.t0).sort((u, v) => u.t0 - v.t0)[0];
      if (stuck && share > 0) stuck.pool += share;
    }
  }

  function closeHedge(p, x, how) {
    const h = p.hg; if (!h) return;
    const pl = (h.side === 1 ? x - h.e : h.e - x) * k;
    realized += pl; hedgePL += pl; p.pool += pl;
    if (how === 'TP') hedgeTP++; else if (how === 'SL') hedgeSL++;
    p.hg = null;
  }

  let curI = 0;
  for (let i = 0; i < M.n; i++) {
    const t = M.t[i]; curI = i;
    const day = Math.floor((t + SHIFT) / 86400);
    // swap: har naye calendar din par khule trades
    if (day !== lastSwapDay) {
      if (lastSwapDay >= 0 && C.swap) {
        const nd = day - lastSwapDay;
        for (const p of open) { p.swap += C.swap * nd; realized -= C.swap * nd; swapPaid += C.swap * nd; if (p.hg) { realized -= C.swap * nd; swapPaid += C.swap * nd; hedgeSwap += C.swap * nd; } }
      }
      lastSwapDay = day;
    }
    const wk = Math.floor((day - 4) / 7); // 1970-01-05 Monday -> week boundary on Monday
    if (wk !== lastWeek) {
      lastWeek = wk; weeks++;
      if (open.length >= C.parts) weeksAll4++;
      const b = M.bo[i], a = M.ao[i];
      // (1) recovery: purane se naye, pool + floating >= 0
      if (C.recovery) {
        for (const p of [...open].sort((u, v) => u.t0 - v.t0)) {
          const fh = p.hg ? (p.hg.side === 1 ? b - p.hg.e : p.hg.e - a) * k : 0;
          const f = fl(p, b, a) + fh;
          if (fl(p, b, a) < 0 && p.pool + f >= 0) {
            const x = p.side === 1 ? b : a;
            const pl = (p.side === 1 ? x - p.e : p.e - x) * k;
            p.pool += pl; // pool se loss kata
            realized += 0; // pl niche closeTrade me judega
            recoveries++; lossCloses++;
            closeTrade(p, x, t, 'REC');
          }
        }
      }
      for (const p of open) p.armed = true;
      const jPrev = (dayIdx.get(day) ?? D.length) - 1;
      if (C.flipExit && jPrev >= 0) {
        const s20 = I.sma20[jPrev], s100 = I.sma100[jPrev];
        if (s20 > 0 && s100 > 0) for (const p of [...open]) {
          if ((p.side === 1 && s20 < s100) || (p.side === -1 && s20 > s100)) { flipClosed++; closeTrade(p, p.side === 1 ? b : a, t, 'FLIP'); }
        }
      }
      // (2) purana pending hatao, (3) naya
      pend = null;
      const can = open.length < C.parts && open.every(p => fl(p, b, a) <= -C.step);
      if (can && jPrev >= 120 && t >= C.start) {
        const s = signal(C, D, I, jPrev, b, r);
        if (s) {
          if (s.both) {
            open.push({ side: 1, e: a, t0: t, i0: i, pool: 0, swap: 0, mae: 0, h25: null, h50: null, hg: null, armed: true });
            open.push({ side: -1, e: b, t0: t, i0: i, pool: 0, swap: 0, mae: 0, h25: null, h50: null, hg: null, armed: true });
          } else if (s.price == null) { // market
            const e = s.side === 1 ? a : b;
            open.push({ side: s.side, e, t0: t, i0: i, pool: 0, swap: 0, mae: 0, h25: null, h50: null, hg: null, armed: true });
          } else pend = { side: s.side, L: s.price };
        }
      }
    }
    // pending fill
    if (pend) {
      if (pend.side === 1 && M.al[i] <= pend.L) {
        const e = Math.min(pend.L, M.ao[i]);
        open.push({ side: 1, e, t0: t, i0: i, pool: 0, swap: 0, mae: 0, h25: null, h50: null, hg: null, armed: true }); pend = null;
      } else if (pend.side === -1 && M.bh[i] >= pend.L) {
        const e = Math.max(pend.L, M.bo[i]);
        open.push({ side: -1, e, t0: t, i0: i, pool: 0, swap: 0, mae: 0, h25: null, h50: null, hg: null, armed: true }); pend = null;
      }
    }
    for (const p of open) {
      const fav = p.side === 1 ? M.bh[i] - p.e : p.e - M.al[i];
      const adv = p.side === 1 ? p.e - M.bl[i] : M.ah[i] - p.e;
      if (adv * k > p.mae) p.mae = adv * k;
      // +$25 / +$50 pehle mila ya -$100 pehle? (ek hi bar me dono = ulta maana)
      if (p.h25 === null) { if (adv * k >= 100) p.h25 = false; else if (fav * k >= 25) p.h25 = true; }
      if (p.h50 === null) { if (adv * k >= 100) p.h50 = false; else if (fav * k >= 50) p.h50 = true; }
    }
    // news se pehle profit me band
    if (C.newsClose) {
      while (ni < NEWS.length && NEWS[ni] < t - 60) ni++;
      if (ni < NEWS.length && NEWS[ni] <= t) {
        for (const p of [...open]) if (p.i0 !== i && fl(p, M.bo[i], M.ao[i]) >= C.newsClose) { newsClosed++; closeTrade(p, p.side === 1 ? M.bo[i] : M.ao[i], t, 'NEWS'); }
        ni++;
      }
    }
    if (C.sl) for (const p of [...open]) {
      if (p.i0 === i) continue;
      if (p.side === 1 && M.bl[i] <= p.e - C.sl) { slClosed++; closeTrade(p, Math.min(p.e - C.sl, M.bo[i]), t, 'SL'); }
      else if (p.side === -1 && M.ah[i] >= p.e + C.sl) { slClosed++; closeTrade(p, Math.max(p.e + C.sl, M.ao[i]), t, 'SL'); }
    }
    if (C.hedge) for (const p of open) {
      if (p.i0 === i) continue;
      const H = C.hedge;
      if (p.hg) {
        const h = p.hg;
        if (h.i0 === i) continue;
        if (h.side === 1) {
          if (M.bh[i] >= h.e + H.tp) closeHedge(p, Math.max(h.e + H.tp, M.bo[i]), 'TP');
          else if (M.bl[i] <= h.e - H.sl) closeHedge(p, Math.min(h.e - H.sl, M.bo[i]), 'SL');
        } else {
          if (M.al[i] <= h.e - H.tp) closeHedge(p, Math.min(h.e - H.tp, M.ao[i]), 'TP');
          else if (M.ah[i] >= h.e + H.sl) closeHedge(p, Math.max(h.e + H.sl, M.ao[i]), 'SL');
        }
      } else if (p.armed) {
        // stop order: main BUY -> SELL STOP at e - at ; main SELL -> BUY STOP at e + at
        if (p.side === 1 && M.bl[i] <= p.e - H.at) { const e = Math.min(p.e - H.at, M.bo[i]); p.hg = { side: -1, e, i0: i }; p.armed = false; hedges++; }
        else if (p.side === -1 && M.ah[i] >= p.e + H.at) { const e = Math.max(p.e + H.at, M.ao[i]); p.hg = { side: 1, e, i0: i }; p.armed = false; hedges++; }
      }
    }
    // TP (fill wale bar par nahi)
    for (const p of [...open]) {
      if (p.i0 === i) continue;
      if (p.side === 1) {
        const L = p.e + C.tp;
        if (M.bh[i] >= L) closeTrade(p, Math.max(L, M.bo[i]), t, 'TP');
      } else {
        const L = p.e - C.tp;
        if (M.al[i] <= L) closeTrade(p, Math.min(L, M.ao[i]), t, 'TP');
      }
    }
    if (open.length > maxOpen) maxOpen = open.length;
    // floating (worst point of bar)
    let fw = 0;
    for (const p of open) {
      if (p.hg) { // main + hedge ulte: bar ke close par jodo (dono ek saath worst nahi ho sakte)
        fw += (p.side === 1 ? M.bc[i] - p.e : p.e - M.ac[i]) * k + (p.hg.side === 1 ? M.bc[i] - p.hg.e : p.hg.e - M.ac[i]) * k;
      } else fw += p.side === 1 ? (M.bl[i] - p.e) * k : (p.e - M.ah[i]) * k;
    }
    if (fw < minFloat) { minFloat = fw; minFloatT = t; }
    const eq2 = 2000 + realized + fw, eq5 = 5000 + realized + fw;
    if (eq2 < minEq2) minEq2 = eq2;
    if (eq5 < minEq5) minEq5 = eq5;
    if (eq2 <= 0 && !blown2) blown2 = t;
    if (eq5 <= 0 && !blown5) blown5 = t;
  }
  const last = M.n - 1;
  const endOpen = open.map(p => ({ side: p.side, e: p.e, t0: p.t0, mae: p.mae, h25: p.h25, h50: p.h50, float: fl(p, M.bc[last], M.ac[last]) + (p.hg ? (p.hg.side === 1 ? M.bc[last] - p.hg.e : p.hg.e - M.ac[last]) * k : 0), days: (M.t[last] - p.t0) / 86400, pool: p.pool }));
  const endFloat = endOpen.reduce((s, p) => s + p.float, 0);
  const tps = closed.filter(c => c.how === 'TP');
  const held = closed.map(c => (c.t1 - c.t0) / 86400).sort((u, v) => u - v);
  const allHeld = [...held, ...endOpen.map(p => p.days)].sort((u, v) => u - v);
  const months = (M.t[last] - M.t[0]) / 86400 / 30.44;
  const byYear = {};
  for (const c of closed) { const y = new Date(c.t1 * 1000).getUTCFullYear(); byYear[y] = (byYear[y] || 0) + c.pl - c.swap; }
  const all = [...closed, ...endOpen];
  const pctT = f => all.length ? all.filter(f).length / all.length : 0;
  const maeS = all.map(x => x.mae).sort((u, v) => u - v);
  return {
    hit25: pctT(x => x.h25 === true), hit50: pctT(x => x.h50 === true),
    mae100: pctT(x => x.mae >= 100), mae300: pctT(x => x.mae >= 300), mae500: pctT(x => x.mae >= 500),
    maeMed: maeS.length ? maeS[Math.floor(maeS.length / 2)] : 0, maeMax: maeS.length ? maeS[maeS.length - 1] : 0,
    hedges, hedgeTP, hedgeSL, hedgePL, hedgeSwap,
    newsClosed, flipClosed, slClosed, lossBooked: closed.filter(c => c.pl < 0).length, lossSum: closed.filter(c => c.pl < 0).reduce((u, c) => u + c.pl, 0),
    cfg: C, trades: closed.length + endOpen.length, tp: tps.length, rec: recoveries, perMonth: tps.length / months,
    realized, swapPaid, endFloat, net: realized + endFloat,
    medDays: held.length ? held[Math.floor(held.length / 2)] : 0, maxDaysClosed: held.length ? held[held.length - 1] : 0,
    maxDaysAll: allHeld.length ? allHeld[allHeld.length - 1] : 0,
    minFloat, minFloatT, minEq2, minEq5, blown2, blown5, maxOpen, weeksAll4, weeks, endOpen, byYear, closed,
  };
}

// ---- Daily close stress test (2012 -> 2026, Alpha Vantage close only) ----
export function loadDailyClose() {
  const L = fs.readFileSync(path.join(HERE, 'data/XAU_D1_close_AV_2012_2026.csv'), 'utf8').trim().split('\n').slice(1);
  const rows = L.map(s => { const [d, p] = s.split(','); return { t: Date.parse(d + 'T21:00:00Z') / 1000, c: +p }; })
    .filter(r => r.c > 0).sort((u, v) => u.t - v.t);
  // weekend/duplicate hatao
  const out = [];
  for (const r of rows) { const wd = new Date(r.t * 1000).getUTCDay(); if (wd === 0 || wd === 6) continue; if (out.length && out[out.length - 1].c === r.c) continue; out.push(r); }
  return out;
}
// close-only D1 -> "M1-jaisa" struct: har din ek bar o=h=l=c=close, spread 0 (TP sirf close par = kada test)
export function closeToBars(R) {
  const n = R.length;
  const M = { t: new Float64Array(n), bo: new Float64Array(n), bh: new Float64Array(n), bl: new Float64Array(n), bc: new Float64Array(n),
    ao: new Float64Array(n), ah: new Float64Array(n), al: new Float64Array(n), ac: new Float64Array(n), n };
  R.forEach((r, i) => { M.t[i] = r.t; for (const key of ['bo', 'bh', 'bl', 'bc', 'ao', 'ah', 'al', 'ac']) M[key][i] = r.c; });
  // ATR close-only = |close change| avg; D bars with h=l=c
  const D = R.map(r => ({ d: Math.floor((r.t + SHIFT) / 86400), o: r.c, h: r.c, l: r.c, c: r.c }));
  return { M, D };
}

function selftest() {
  // synthetic: price 2000 flat 150 din, phir +300 rally, phir wapas
  const R = [];
  let t = Date.parse('2020-01-06T21:00:00Z') / 1000, p = 2000;
  for (let i = 0; i < 400; i++) {
    const wd = new Date(t * 1000).getUTCDay();
    if (wd !== 0 && wd !== 6) {
      if (i < 150) p = 2000 + 10 * Math.sin(i / 3);
      else if (i < 200) p += 6; else p -= 3;
      R.push({ t, c: p });
    }
    t += 86400;
  }
  const { M, D } = closeToBars(R);
  const res = run(M, D, { mode: 'MR', k: 1.5, a: 0, tp: 50 });
  const ok1 = res.trades > 0 && res.closed.every(c => c.how !== 'TP' || Math.abs(c.pl - 50) < 15);
  const sells = res.closed.filter(c => c.side === -1).length + res.endOpen.filter(p => p.side === -1).length;
  console.log('selftest trades', res.trades, 'tp', res.tp, 'sells', sells, 'net', res.net.toFixed(2));
  if (!ok1 || sells === 0) { console.log('SELFTEST FAIL'); process.exit(1); }
  console.log('SELFTEST OK');
}

const fmtT = t => t ? new Date(t * 1000).toISOString().slice(0, 10) : '-';
export function line(res) {
  const c = res.cfg;
  return `${c.mode}${c.mode === 'MR' || c.mode === 'MRT' ? ' k' + c.k : ''} a${c.a} TP$${c.tp}${c.sl ? ' SL$' + c.sl : ''}${c.flipExit ? ' FLIP' : ''}${c.newsClose ? ' NEWS$' + c.newsClose : ''}${c.hedge ? ` HEDGE@${c.hedge.at} tp${c.hedge.tp} sl${c.hedge.sl}` : ''} step$${c.step} swap$${c.swap}${c.poolPct !== 1 ? ' pool' + c.poolPct : ''}${c.recovery ? '' : ' noREC'}` +
    (res.hedges ? ` | hedge ${res.hedges} (TP ${res.hedgeTP} SL ${res.hedgeSL}, $${res.hedgePL.toFixed(0)})` : '') +
    ` | band-loss ${res.lossBooked} ($${res.lossSum.toFixed(0)}) news ${res.newsClosed} flip ${res.flipClosed} sl ${res.slClosed}` +
    ` | trade ${res.trades} TP ${res.tp} rec ${res.rec} (${res.perMonth.toFixed(2)}/mahina)` +
    ` | net $${res.net.toFixed(0)} (band $${res.realized.toFixed(0)}, khula $${res.endFloat.toFixed(0)}, swap $${res.swapPaid.toFixed(0)})` +
    ` | din median ${res.medDays.toFixed(0)} max ${res.maxDaysAll.toFixed(0)}` +
    ` | worst float $${res.minFloat.toFixed(0)} (${fmtT(res.minFloatT)}) | min equity 2k $${res.minEq2.toFixed(0)} 5k $${res.minEq5.toFixed(0)}` +
    ` | +$25 pehle ${(res.hit25 * 100).toFixed(0)}% +$50 pehle ${(res.hit50 * 100).toFixed(0)}% | ulta>=$300 ${(res.mae300 * 100).toFixed(0)}% >=$500 ${(res.mae500 * 100).toFixed(0)}% max ulta $${res.maeMax.toFixed(0)}` +
    ` | 4 hisse khule ${res.weeksAll4}/${res.weeks} hafte | blown 2k ${fmtT(res.blown2)} 5k ${fmtT(res.blown5)}`;
}

if (process.argv[1] && process.argv[1].endsWith('bt.mjs')) {
  if (process.argv.includes('--selftest')) selftest();
}
