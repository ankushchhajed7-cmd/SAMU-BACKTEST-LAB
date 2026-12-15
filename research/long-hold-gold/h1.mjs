// LONG-HOLD GOLD Part 2 (Ankush, 15 Dec 2026 call): bade chart se trend (D1 ya H4), H1 par entry/exit,
// $20–25 profit par SL entry par (breakeven), TP $100 ya $50, 0.01 lot, $2,000 khata, ek waqt ek trade.
// Data: Dukascopy XAUUSD M1 bid + ask 2021 -> 4 Dec 2026 (asli spread). IS = 2021–2023, OOS = 2024–2026.
// Niyam:
//  - Disha: D1 = SMA20 > SMA100 (pichhla band din, din UTC+2) · H4 = EMA50 > EMA200 (pichhla band H4) · RND = sikka (control).
//  - H1 entry (band H1 candle par, agle minute ke open par bhare): 'rsi' = uptrend me RSI14 40 ke neeche se upar (BUY),
//    downtrend me 60 ke upar se neeche (SELL) · 'ema' = uptrend me close EMA20 ke neeche se upar (BUY), ulta SELL.
//  - Exit (M1 par): TP $tp · hard SL $sl (0 = nahi) · breakeven: profit >= $be hote hi SL = entry + $beLock ·
//    FLIP: H1 band par bada trend ulta = band · NEWS: NFP / FOMC se pehle profit >= $10 = band.
//  - Kharcha: asli bid/ask spread + `slip` $ per trade + swap $ per din.
// Usage: node research/long-hold-gold/h1.mjs > research/long-hold-gold/h1-result.txt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadM1, dailyFromM1, newsTimes, run as runWeekly } from './bt.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SPLIT = Date.UTC(2024, 0, 1) / 1000;

export function bars(M, sec, shift = 0) {
  const B = [];
  let cur = null;
  for (let i = 0; i < M.n; i++) {
    const k = Math.floor((M.t[i] + shift) / sec);
    if (!cur || cur.k !== k) { cur = { k, o: M.bo[i], h: M.bh[i], l: M.bl[i], c: M.bc[i], i0: i, i1: i }; B.push(cur); }
    else { if (M.bh[i] > cur.h) cur.h = M.bh[i]; if (M.bl[i] < cur.l) cur.l = M.bl[i]; cur.c = M.bc[i]; cur.i1 = i; }
  }
  return B;
}
const ema = (B, n) => { const a = new Float64Array(B.length); const k = 2 / (n + 1); B.forEach((b, j) => { a[j] = j ? a[j - 1] + k * (b.c - a[j - 1]) : b.c; }); return a; };
const sma = (B, n) => { const a = new Float64Array(B.length).fill(NaN); let s = 0; B.forEach((b, j) => { s += b.c; if (j >= n) s -= B[j - n].c; if (j >= n - 1) a[j] = s / n; }); return a; };
function rsi(B, n = 14) {
  const r = new Float64Array(B.length).fill(NaN); let g = 0, l = 0;
  for (let j = 1; j < B.length; j++) {
    const d = B[j].c - B[j - 1].c, up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (j <= n) { g += up / n; l += dn / n; if (j === n) r[j] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
    else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; r[j] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
  }
  return r;
}

export function prep(M) {
  const H1 = bars(M, 3600), H4 = bars(M, 14400), D = dailyFromM1(M);
  const I = { rsi: rsi(H1), e20: ema(H1, 20), h4f: ema(H4, 50), h4s: ema(H4, 200), d20: sma(D, 20), d100: sma(D, 100) };
  // har H1 band par: bada trend (D1, H4) — sirf us samay tak band hue bars se
  const dirD1 = new Int8Array(H1.length), dirH4 = new Int8Array(H1.length);
  let dj = -1, hj = -1;
  for (let j = 0; j < H1.length; j++) {
    const tEnd = M.t[H1[j].i1] + 60;
    while (dj + 1 < D.length && M.t[D[dj + 1].i0] < tEnd) dj++;
    while (hj + 1 < H4.length && M.t[H4[hj + 1].i0] < tEnd) hj++;
    const dClosed = dj - 1, hClosed = hj - 1; // chal raha din / H4 nahi, sirf band (thoda der = safe)
    dirD1[j] = dClosed >= 99 && I.d20[dClosed] > 0 && I.d100[dClosed] > 0 ? (I.d20[dClosed] > I.d100[dClosed] ? 1 : -1) : 0;
    dirH4[j] = hClosed >= 199 ? (I.h4f[hClosed] > I.h4s[hClosed] ? 1 : -1) : 0;
  }
  return { H1, H4, D, I, dirD1, dirH4 };
}

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export const DEF = { dir: 'D1', entry: 'rsi', tp: 100, sl: 0, be: 20, beLock: 0.5, flip: true, news: 0, slip: 0.3, swap: 0.5, lot: 0.01, bal: 2000, seed: 11 };

export function run(M, P, cfg = {}) {
  const C = { ...DEF, ...cfg };
  const k = C.lot * 100, { H1, I } = P;
  const dirArr = C.dir === 'H4' ? P.dirH4 : P.dirD1;
  const r = rng(C.seed);
  const NEWS = C.news ? newsTimes() : []; let ni = 0;
  let pos = null, realized = 0, peakEq = C.bal, maxDD = 0, minEq = C.bal, worstFloat = 0, swapPaid = 0;
  const closed = [];
  let pendSide = 0, lastDay = -1;
  // signal map: H1 j band -> agle bar (H1[j+1].i0) par entry
  const sigAt = new Map(), flipAt = new Map();
  for (let j = 1; j < H1.length - 1; j++) {
    const d = C.dir === 'RND' ? 0 : dirArr[j];
    let s = 0;
    if (C.dir === 'RND') { if (I.rsi[j - 1] < 40 && I.rsi[j] >= 40) s = 1; else if (I.rsi[j - 1] > 60 && I.rsi[j] <= 60) s = -1; if (s) s = r() < 0.5 ? 1 : -1; }
    else if (d === 1) s = C.entry === 'rsi' ? (I.rsi[j - 1] < 40 && I.rsi[j] >= 40 ? 1 : 0) : (H1[j - 1].c < I.e20[j - 1] && H1[j].c > I.e20[j] ? 1 : 0);
    else if (d === -1) s = C.entry === 'rsi' ? (I.rsi[j - 1] > 60 && I.rsi[j] <= 60 ? -1 : 0) : (H1[j - 1].c > I.e20[j - 1] && H1[j].c < I.e20[j] ? -1 : 0);
    if (s) sigAt.set(H1[j + 1].i0, s);
    if (d) flipAt.set(H1[j + 1].i0, d);
  }
  const close = (x, t, how) => {
    const pl = (pos.side === 1 ? x - pos.e : pos.e - x) * k - C.slip * k * 100 / 100;
    realized += pl;
    closed.push({ side: pos.side, e: pos.e, x, t0: pos.t0, t1: t, pl, how, swap: pos.swap });
    pos = null;
  };
  for (let i = 0; i < M.n; i++) {
    const t = M.t[i];
    const day = Math.floor(t / 86400);
    if (day !== lastDay) { if (pos && lastDay >= 0) { const s = C.swap * (day - lastDay); realized -= s; pos.swap += s; swapPaid += s; } lastDay = day; }
    // H1 boundary events
    if (pos && C.flip && flipAt.has(i) && flipAt.get(i) === -pos.side) close(pos.side === 1 ? M.bo[i] : M.ao[i], t, 'FLIP');
    if (!pos && sigAt.has(i)) { const s = sigAt.get(i); pos = { side: s, e: s === 1 ? M.ao[i] : M.bo[i], t0: t, i0: i, sl: C.sl ? (s === 1 ? -C.sl : -C.sl) : null, be: false, swap: 0 }; }
    if (pos && C.news) {
      while (ni < NEWS.length && NEWS[ni] < t - 60) ni++;
      if (ni < NEWS.length && NEWS[ni] <= t) { const f = pos.side === 1 ? M.bo[i] - pos.e : pos.e - M.ao[i]; if (f * k >= C.news) close(pos.side === 1 ? M.bo[i] : M.ao[i], t, 'NEWS'); ni++; }
    }
    if (pos && pos.i0 !== i) {
      const p = pos, buy = p.side === 1;
      const fav = buy ? M.bh[i] - p.e : p.e - M.al[i];
      const adv = buy ? p.e - M.bl[i] : M.ah[i] - p.e;
      // pehle SL (bura maano), phir TP, phir breakeven chalu
      const slDist = p.be ? -C.beLock : (C.sl ? C.sl : null); // entry se kitna ulta par band
      if (slDist !== null && adv >= slDist) {
        const lvl = buy ? p.e - slDist : p.e + slDist;
        close(buy ? Math.min(lvl, M.bo[i]) : Math.max(lvl, M.ao[i]), t, p.be ? 'BE' : 'SL');
      } else if (fav >= C.tp) {
        const lvl = buy ? p.e + C.tp : p.e - C.tp;
        close(buy ? Math.max(lvl, M.bo[i]) : Math.min(lvl, M.ao[i]), t, 'TP');
      } else if (C.be && !p.be && fav * k >= C.be) p.be = true;
    }
    let fl = 0;
    if (pos) fl = (pos.side === 1 ? M.bl[i] - pos.e : pos.e - M.ah[i]) * k;
    if (fl < worstFloat) worstFloat = fl;
    const eq = C.bal + realized + fl;
    if (eq > peakEq) peakEq = eq;
    if (peakEq - eq > maxDD) maxDD = peakEq - eq;
    if (eq < minEq) minEq = eq;
  }
  const last = M.n - 1;
  const endFloat = pos ? (pos.side === 1 ? M.bc[last] - pos.e : pos.e - M.ac[last]) * k : 0;
  const net = realized + endFloat;
  const is = closed.filter(c => c.t1 < SPLIT).reduce((s, c) => s + c.pl - c.swap, 0);
  const oos = closed.filter(c => c.t1 >= SPLIT).reduce((s, c) => s + c.pl - c.swap, 0) + endFloat;
  const byYear = {}; for (const c of closed) { const y = new Date(c.t1 * 1000).getUTCFullYear(); byYear[y] = Math.round((byYear[y] || 0) + c.pl - c.swap); }
  const cnt = h => closed.filter(c => c.how === h).length;
  const losses = closed.filter(c => c.pl - c.swap < 0);
  const held = closed.map(c => (c.t1 - c.t0) / 86400).sort((a, b) => a - b);
  const months = (M.t[last] - M.t[0]) / 86400 / 30.44;
  return { cfg: C, trades: closed.length, tp: cnt('TP'), be: cnt('BE'), sl: cnt('SL'), flip: cnt('FLIP'), news: cnt('NEWS'),
    perMonth: closed.length / months, net, is, oos, maxDD, minEq, worstFloat, swapPaid, endFloat,
    lossN: losses.length, lossSum: losses.reduce((s, c) => s + c.pl - c.swap, 0), worstLoss: losses.length ? Math.min(...losses.map(c => c.pl - c.swap)) : 0,
    medDays: held.length ? held[held.length >> 1] : 0, maxDays: held.length ? held[held.length - 1] : 0, byYear, closed };
}

export function line(r) {
  const c = r.cfg;
  return `${c.dir} ${c.entry} TP$${c.tp} BE$${c.be || 0} SL$${c.sl || 0}${c.flip ? ' FLIP' : ''}${c.news ? ' NEWS' : ''} | trade ${r.trades} (${r.perMonth.toFixed(1)}/mah) TP ${r.tp} BE ${r.be} SL ${r.sl} flip ${r.flip}` +
    ` | net $${r.net.toFixed(0)} IS $${r.is.toFixed(0)} OOS $${r.oos.toFixed(0)} | DD $${r.maxDD.toFixed(0)} minEq $${r.minEq.toFixed(0)} float $${r.worstFloat.toFixed(0)}` +
    ` | loss ${r.lossN} ($${r.lossSum.toFixed(0)}, bura $${r.worstLoss.toFixed(0)}) swap $${r.swapPaid.toFixed(0)} din med ${r.medDays.toFixed(1)} max ${r.maxDays.toFixed(0)}`;
}

if (process.argv[1] && process.argv[1].endsWith('h1.mjs')) {
  const M = loadM1();
  const P = prep(M);
  console.log(`DATA M1 ${M.n} bar, H1 ${P.H1.length}, H4 ${P.H4.length}, D1 ${P.D.length}; IS = 2021–2023, OOS = 2024 -> 4 Dec 2026; spread asli + slip $0.30/trade, swap $0.5/din, $2,000, 0.01 lot`);
  // purana weekly plan (milaan)
  const D = dailyFromM1(M);
  const wk = runWeekly(M, D, { mode: 'TR', a: 0, tp: 100, flipExit: true, swap: 0.5 });
  console.log(`MILAAN weekly TR + FLIP TP $100 (Part 1): net $${wk.net.toFixed(0)}, worst float $${wk.minFloat.toFixed(0)}, min equity 2k $${wk.minEq2.toFixed(0)}, trade ${wk.trades}`);
  const rows = [];
  console.log('\n==== GRID ====');
  for (const dir of ['D1', 'H4']) for (const entry of ['rsi', 'ema']) for (const tp of [100, 50]) for (const be of [0, 20, 25]) for (const sl of [0, 300, 500]) for (const flip of [true, false]) {
    const r = run(M, P, { dir, entry, tp, be, sl, flip });
    console.log(line(r));
    rows.push({ dir, entry, tp, be, sl, flip, trades: r.trades, perMonth: +r.perMonth.toFixed(2), tpN: r.tp, beN: r.be, slN: r.sl, flipN: r.flip,
      net: Math.round(r.net), is: Math.round(r.is), oos: Math.round(r.oos), maxDD: Math.round(r.maxDD), minEq: Math.round(r.minEq), worstFloat: Math.round(r.worstFloat),
      lossN: r.lossN, lossSum: Math.round(r.lossSum), worstLoss: Math.round(r.worstLoss), maxDays: Math.round(r.maxDays), byYear: r.byYear });
  }
  console.log('\n==== CONTROL: random disha (wahi RSI timing, wahi exits) ====');
  for (const tp of [100, 50]) for (const be of [0, 20]) for (const seed of [1, 2, 3]) console.log(`seed ${seed}`, line(run(M, P, { dir: 'RND', tp, be, sl: 500, flip: false, seed })));
  // IS par chuno (net, shart: minEq > $1,000), OOS dekho
  const okIS = rows.filter(x => x.minEq > 1000).sort((a, b) => b.is - a.is);
  console.log('\n==== IS (2021–23) par top 10 -> OOS (2024–26) ====');
  for (const x of okIS.slice(0, 10)) console.log(JSON.stringify({ dir: x.dir, entry: x.entry, tp: x.tp, be: x.be, sl: x.sl, flip: x.flip, IS: x.is, OOS: x.oos, net: x.net, DD: x.maxDD, minEq: x.minEq, trades: x.trades }));
  const plusBoth = rows.filter(x => x.is > 0 && x.oos > 0);
  console.log(`\nIS aur OOS dono plus: ${plusBoth.length} / ${rows.length}`);
  // extra checks on chosen
  const best = okIS[0];
  if (best) {
    console.log('\n==== chuni setting: slip / swap / news ====');
    for (const v of [{ slip: 0 }, { slip: 1 }, { swap: 0 }, { swap: 1 }, { news: 10 }, { beLock: 2 }]) console.log(JSON.stringify(v), line(run(M, P, { dir: best.dir, entry: best.entry, tp: best.tp, be: best.be, sl: best.sl, flip: best.flip, ...v })));
    const rb = run(M, P, { dir: best.dir, entry: best.entry, tp: best.tp, be: best.be, sl: best.sl, flip: best.flip });
    console.log('saal-wise', JSON.stringify(rb.byYear));
  }
  fs.writeFileSync(path.join(HERE, 'h1-results.json'), JSON.stringify(rows, null, 1));
}
