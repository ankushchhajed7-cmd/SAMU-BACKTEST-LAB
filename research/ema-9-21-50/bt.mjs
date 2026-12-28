// SAMU Backtest Lab — EMA 9/21 (2 EMA) aur EMA 9/21/50 (3 EMA) cross (Ankush, 28 Dec 2026:
// "EMA 921 2AMA और एक 92150 3AMA तीनों का बैक टेस्ट करके मुझे बताना किस तरह से आप इस पे ट्रेड कर सकते हैं")
//
// Entry niyam (candle BAND hone par signal, agli candle ke open par entry, BUY + SELL, ek samay me 1 trade, 0.01 lot):
//   E2  = EMA 9 ne EMA 21 ko kaata (upar = BUY, neeche = SELL)
//   E3A = wahi 9/21 cross, par sirf EMA 50 ki taraf: BUY tab jab close > EMA 50, SELL tab jab close < EMA 50
//   E3B = teeno ek line me bane: 9 > 21 > 50 pehli baar = BUY, 9 < 21 < 50 pehli baar = SELL
// Exit:
//   X     = agla (ulta) 9/21 cross, agli candle ke open par (E2 + X = hamesha bazaar me, palat ke)
//   XSL   = X + suraksha SL 2 × ATR(14)
//   E50   = close EMA 50 ke ulti taraf band ho
//   TPSL  = SL 1.5 × ATR, TP 3 × ATR (1:2), aur kuch nahi
//   TRAIL = SL 2 × ATR, phir har candle band par 2 × ATR peechhe (TP nahi)
// Filter: none / htf (bade chart ka close vs uska EMA 50: 5m→1h, 15m→4h, 1h→4h, 4h→1D; 1D par khud ka EMA 200)
// Kharcha: bhaav = bid; BUY ask (bid + spread) par khule, bid par band; SELL ulta. Swap 22:00 UTC rollover.
// Ek candle me SL aur TP dono = SL (bura maana). Gap par SL / stop open bhaav par.
// Random control: wahi entry samay, wahi exit niyam, sirf disha sikka (20 seed) → "disha ka fayda hai ya nahi".
//
// Chalaana: node research/ema-9-21-50/bt.mjs [--out research/ema-9-21-50] | --selftest
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadBars, resample, ema, atr, SYMS, MIN, HOUR, DAY } from '../grid-30/engine.mjs';

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '../..');

// ---------- data ----------
function slice(B, t0, t1) { // t0 <= t < t1
  const idx = []; for (let i = 0; i < B.n; i++) if (B.t[i] >= t0 && B.t[i] < t1) idx.push(i);
  const pick = a => Float64Array.from(idx.map(i => a[i]));
  return { n: idx.length, t: pick(B.t), o: pick(B.o), h: pick(B.h), l: pick(B.l), c: pick(B.c) };
}
function concat(A, B) {
  const cat = (x, y) => { const r = new Float64Array(x.length + y.length); r.set(x); r.set(y, x.length); return r; };
  return { n: A.n + B.n, t: cat(A.t, B.t), o: cat(A.o, B.o), h: cat(A.h, B.h), l: cat(A.l, B.l), c: cat(A.c, B.c) };
}
const plain = R => ({ n: R.n, t: Float64Array.from(R.t), o: Float64Array.from(R.o), h: Float64Array.from(R.h), l: Float64Array.from(R.l), c: Float64Array.from(R.c) });
function loadBTC() { // Binance BTCUSDT 5m (setup-12 data), unix sec
  const a = gunzipSync(readFileSync(join(ROOT, 'research/setup-12/data/btc-m5-2021-01_2026-11.csv.gz'))).toString().split('\n');
  const T = [], O = [], H = [], L = [], C = [];
  for (const s of a) { const p = s.split(','); if (p.length < 5 || !Number.isFinite(+p[0])) continue; T.push(+p[0] * 1000); O.push(+p[1]); H.push(+p[2]); L.push(+p[3]); C.push(+p[4]); }
  return { n: T.length, t: Float64Array.from(T), o: Float64Array.from(O), h: Float64Array.from(H), l: Float64Array.from(L), c: Float64Array.from(C) };
}

// kharcha: uv = $ per 1.0 bhaav chaal (0.01 lot); sw = $ / raat (0.01 lot); triple = jis din ka rollover 3 guna (0 Sun … 5 Fri)
export const COST = {
  OIL: { uv: 10, main: { spread: 0.014, swL: 0, swS: -0.449 }, stress: { spread: 0.03, swL: 0, swS: -0.449 }, triple: 5 },
  GOLD: { uv: 1, main: { spread: 0.20, swL: 0, swS: 0 }, stress: { spread: 0.40, swL: -0.30, swS: -0.30 }, triple: 3 },
  BTC: { uv: 0.01, main: { spread: 18, swL: 0, swS: 0 }, stress: { spread: 36, swL: 0, swS: 0 }, triple: 5 },
};

// ---------- indicator (sirf BAND candle tak) ----------
function htfSide(H, tfMin, htfMin, B1) { // B1 = sabse chhota data (resample ke liye)
  const side = new Int8Array(H.n);
  if (tfMin >= 1440) { const e = ema(H.c, 200); for (let i = 0; i < H.n; i++) side[i] = isNaN(e[i]) ? 0 : H.c[i] > e[i] ? 1 : H.c[i] < e[i] ? -1 : 0; return side; }
  const G = resample(B1, htfMin), e = ema(Float64Array.from(G.c), 50), gms = htfMin * MIN, ms = tfMin * MIN;
  let j = -1;
  for (let i = 0; i < H.n; i++) {
    const closeT = H.t[i] + ms;
    while (j + 1 < G.n && G.t[j + 1] + gms <= closeT) j++;
    side[i] = j >= 0 && !isNaN(e[j]) ? (G.c[j] > e[j] ? 1 : G.c[j] < e[j] ? -1 : 0) : 0;
  }
  return side;
}
export function prep(H, f = 9, s = 21, m = 50) { return { e9: ema(H.c, f), e21: ema(H.c, s), e50: ema(H.c, m), atr: atr(H, 14) }; }

// ---------- rng ----------
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function rollovers(E, X, triple) { // E < r < X, r = 22:00 UTC; Sat/Sun 0
  let n = 0;
  for (let r = Math.floor(E / DAY) * DAY + 22 * HOUR; r < X; r += DAY) {
    if (r <= E) continue; const wd = new Date(r).getUTCDay();
    n += wd === triple ? 3 : (wd === 0 || wd === 6) ? 0 : 1;
  }
  return n;
}

// ---------- engine ----------
// P: { rule, exit, filter, spread, swL, swS, uv, triple, tfMs, seed(0 = asli disha) }
export function run(H, pre, side, P) {
  const { e9, e21, e50, atr: A } = pre, s = P.spread, uv = P.uv, R = P.seed ? rng(P.seed) : null;
  const trades = []; let pos = null, eq = 0, peak = 0, dd = 0;
  const closeAt = (px, T, why) => { // px = bid (BUY) / ask (SELL) par band
    const nights = rollovers(pos.T, T, P.triple), sw = nights * (pos.dir === 1 ? P.swL : P.swS);
    const pnl = (pos.dir === 1 ? px - pos.e : pos.e - px) * uv + sw;
    trades.push({ dir: pos.dir, t0: pos.T, t1: T, e: pos.e, x: px, pnl, sw, why }); eq += pnl; pos = null;
  };
  const half = P.tfMs / 2;
  for (let i = 1; i < H.n; i++) {
    const o = H.o[i], h = H.h[i], l = H.l[i];
    // 1) candle ke andar: SL / TP / trail (pos is candle ke open ya pehle khula)
    if (pos && pos.sl != null) {
      if (pos.dir === 1) {
        if (o <= pos.sl) closeAt(o, H.t[i], 'SL');
        else if (l <= pos.sl) closeAt(pos.sl, H.t[i] + half, 'SL');
        else if (pos.tp != null && h >= pos.tp) closeAt(o >= pos.tp ? o : pos.tp, H.t[i] + half, 'TP');
      } else {
        if (o + s >= pos.sl) closeAt(o + s, H.t[i], 'SL');
        else if (h + s >= pos.sl) closeAt(pos.sl, H.t[i] + half, 'SL');
        else if (pos.tp != null && l + s <= pos.tp) closeAt(o + s <= pos.tp ? o + s : pos.tp, H.t[i] + half, 'TP');
      }
    }
    if (i + 1 >= H.n || isNaN(e50[i - 1]) || isNaN(A[i])) { // DD naap aur aage
      if (pos) { const fl = (pos.dir === 1 ? H.c[i] - pos.e : pos.e - H.c[i] - s) * uv; if (eq + fl > peak) peak = eq + fl; if (peak - eq - fl > dd) dd = peak - eq - fl; }
      continue;
    }
    // 2) candle band: trail update
    if (pos && P.exit === 'TRAIL') {
      if (pos.dir === 1) { pos.best = Math.max(pos.best, h); pos.sl = Math.max(pos.sl, pos.best - 2 * A[i]); }
      else { pos.best = Math.min(pos.best, l + s); pos.sl = Math.min(pos.sl, pos.best + 2 * A[i]); }
    }
    const up = e9[i] > e21[i] && !(e9[i - 1] > e21[i - 1]), dn = e9[i] < e21[i] && !(e9[i - 1] < e21[i - 1]);
    const no = H.o[i + 1], T1 = H.t[i + 1], c = H.c[i];
    // 3) exit niyam (agli candle open)
    if (pos) {
      let out = false;
      if ((P.exit === 'X' || P.exit === 'XSL') && (up || dn)) out = true; // asli trade ke liye agla cross hamesha ulta hai
      if (P.exit === 'E50' && (pos.dir === 1 ? c < e50[i] : c > e50[i])) out = true;
      if (out) closeAt(pos.dir === 1 ? no : no + s, T1, 'X');
    }
    // 4) entry
    if (!pos) {
      let sig = 0;
      if (P.rule === 'E2') sig = up ? 1 : dn ? -1 : 0;
      else if (P.rule === 'E3A') sig = up && c > e50[i] ? 1 : dn && c < e50[i] ? -1 : 0;
      else { const bu = x => e9[x] > e21[x] && e21[x] > e50[x], be = x => e9[x] < e21[x] && e21[x] < e50[x]; sig = bu(i) && !bu(i - 1) ? 1 : be(i) && !be(i - 1) ? -1 : 0; }
      if (sig && P.filter === 'htf' && side[i] !== sig) sig = 0;
      if (sig) {
        const dir = R ? (R() < 0.5 ? 1 : -1) : sig, E = dir === 1 ? no + s : no;
        pos = { dir, e: E, T: T1, sl: null, tp: null, best: dir === 1 ? no : no + s };
        if (P.exit === 'TPSL') { pos.sl = E - dir * 1.5 * A[i]; pos.tp = E + dir * 3 * A[i]; }
        else if (P.exit === 'TRAIL' || P.exit === 'XSL') pos.sl = E - dir * 2 * A[i];
      }
    }
    // 5) equity DD (band bhaav par, khula trade samet)
    const fl = pos && pos.T <= H.t[i] ? (pos.dir === 1 ? c - pos.e : pos.e - c - s) * uv : 0;
    if (eq + fl > peak) peak = eq + fl; if (peak - eq - fl > dd) dd = peak - eq - fl;
  }
  if (pos) closeAt(pos.dir === 1 ? H.c[H.n - 1] : H.c[H.n - 1] + s, H.t[H.n - 1], 'END');
  return { trades, dd };
}

const r2 = x => Math.round(x * 100) / 100;
export function stats(res, t0, t1) {
  const T = res.trades, n = T.length, w = T.filter(x => x.pnl > 0);
  const gp = w.reduce((a, x) => a + x.pnl, 0), gl = -T.filter(x => x.pnl <= 0).reduce((a, x) => a + x.pnl, 0);
  const net = gp - gl, third = (t1 - t0) / 3, parts = [0, 0, 0], years = {};
  for (const x of T) { parts[Math.min(2, Math.floor((x.t0 - t0) / third))] += x.pnl; const y = new Date(x.t0).getUTCFullYear(); years[y] = (years[y] || 0) + x.pnl; }
  const days = (t1 - t0) / DAY;
  return { n, perDay: r2(n / days), win: n ? r2(100 * w.length / n) : 0, net: r2(net), dd: r2(res.dd), pf: gl ? r2(gp / gl) : null, avg: n ? r2(net / n) : 0,
    swap: r2(T.reduce((a, x) => a + x.sw, 0)), parts: parts.map(r2), yrsPlus: Object.values(years).filter(v => v > 0).length, yrs: Object.keys(years).length,
    years: Object.fromEntries(Object.entries(years).map(([k, v]) => [k, r2(v)])) };
}

// ---------- datasets ----------
const U = s => Date.parse(s + 'T00:00:00Z');
export function datasets() {
  const oilM1 = loadBars('USOIL'); // LOCK maana: 1 Oct 2026 se aage nahi (GRID 30 README)
  const oilH1old = plain(resample(loadBars('USOIL_H1', { final: true }), 60)), oilOld = slice(oilH1old, U('2014-01-01'), U('2025-01-01'));
  const oilNewH1 = plain(resample(oilM1, 60));
  const gold = loadBars('XAUUSD'); // LOCK: 1 Jul 2026 se aage nahi
  const btc = loadBTC();
  return [
    { id: 'OIL-2Y', inst: 'OIL', label: 'US OIL M1 1 Jan 2025 → 30 Sep 2026', B: oilM1, tfs: [5, 15, 60, 240] },
    { id: 'OIL-13Y', inst: 'OIL', label: 'US OIL H1 2014 → 30 Sep 2026', B: concat(oilOld, oilNewH1), tfs: [60, 240, 1440], base: 60 },
    { id: 'GOLD', inst: 'GOLD', label: 'GOLD M1 2021 → 30 Jun 2026', B: gold, tfs: [5, 15, 60, 240, 1440] },
    { id: 'BTC', inst: 'BTC', label: 'BTC 5m 2021 → Nov 2026', B: btc, tfs: [5, 15, 60, 240, 1440], base: 5 },
  ];
}
const HTF = { 5: 60, 15: 240, 60: 240, 240: 1440, 1440: 1440 };
export const RULES = ['E2', 'E3A', 'E3B'], EXITS = ['X', 'XSL', 'E50', 'TPSL', 'TRAIL'], FILTERS = ['none', 'htf'];
const TFN = { 5: '5m', 15: '15m', 60: '1h', 240: '4h', 1440: '1D' };


function main(outDir, seeds = 20) {
  const DS = datasets(), rows = [];
  for (const D of DS) {
    const C = COST[D.inst];
    for (const tf of D.tfs) {
      const H = (D.base && tf === D.base) ? D.B : plain(resample(D.B, tf));
      const pre = prep(H), side = htfSide(H, tf, HTF[tf], D.B), t0 = H.t[0], t1 = H.t[H.n - 1];
      for (const rule of RULES) for (const exit of EXITS) for (const filter of FILTERS) {
        const base = { rule, exit, filter, uv: C.uv, triple: C.triple, tfMs: tf * MIN };
        const m = stats(run(H, pre, side, { ...base, ...C.main, seed: 0 }), t0, t1);
        const st = stats(run(H, pre, side, { ...base, ...C.stress, seed: 0 }), t0, t1);
        const rnd = []; for (let k = 1; k <= seeds; k++) rnd.push(stats(run(H, pre, side, { ...base, ...C.main, seed: 1000 + k }), t0, t1).net);
        rnd.sort((a, b) => a - b);
        const rMean = r2(rnd.reduce((a, x) => a + x, 0) / seeds), beat = rnd.filter(x => m.net > x).length;
        const ok = m.net > 0 && st.net > 0 && m.parts.every(x => x > 0) && beat >= 18;
        rows.push({ ds: D.id, tf: TFN[tf], rule, exit, filter, main: m, stress: st, rMean, rMed: rnd[Math.floor(seeds / 2)], rMax: rnd[seeds - 1], beat, ok });
      }
      console.error(`${D.id} ${TFN[tf]} bars ${H.n} done`);
    }
  }
  writeFileSync(join(outDir, 'results.json'), JSON.stringify({ made: new Date().toISOString(), data: DS.map(d => ({ id: d.id, label: d.label })), cost: COST, rows }, null, 1));
  return rows;
}

// ---------- selftest ----------
function selftest() {
  let bad = 0; const ok = (name, got, want, tol = 1e-6) => { const p = Math.abs(got - want) <= tol; if (!p) bad++; console.log((p ? 'PASS ' : 'FAIL ') + name + ' got ' + got + ' want ' + want); };
  const mk = (rows, tf = 60) => { const t0 = U('2024-01-02'); return { n: rows.length, t: Float64Array.from(rows.map((_, i) => t0 + i * tf * MIN)), o: Float64Array.from(rows.map(r => r[0])), h: Float64Array.from(rows.map(r => r[1])), l: Float64Array.from(rows.map(r => r[2])), c: Float64Array.from(rows.map(r => r[3])) }; };
  // nakli indicator: haath se e9/e21/e50/atr
  const fake = (n, e9, e21, e50) => ({ e9: Float64Array.from(e9), e21: Float64Array.from(e21), e50: Float64Array.from(e50), atr: new Float64Array(n).fill(1) });
  const H = mk([[100, 100, 100, 100], [100, 101, 99, 100], [100, 101, 99, 100], [102, 103, 101, 102], [104, 105, 103, 104], [103, 104, 102, 103], [101, 102, 100, 101]]);
  // 9/21: bar 1 neeche, bar 2 upar (UP cross) → entry bar 3 open 102; bar 4 neeche (DN) → exit bar 5 open 103, palat SELL 103; END bar 6 close 101
  const pre = fake(7, [0, 1, 3, 3, 1, 1, 1], [2, 2, 2, 2, 2, 2, 2], [0, 0, 0, 0, 0, 0, 0]);
  const P = { rule: 'E2', exit: 'X', filter: 'none', spread: 0.1, swL: 0, swS: 0, uv: 10, triple: 5, tfMs: 60 * MIN, seed: 0 };
  let r = run(H, pre, new Int8Array(7), P);
  ok('E2 X: 2 trade', r.trades.length, 2); ok('BUY ask 102.1 → bid 103 = +$9', r.trades[0].pnl, 9); ok('SELL bid 103 → ask 101.1 = +$19', r.trades[1].pnl, 19);
  // E3A: SELL sirf jab close < e50; e50 = 0 → SELL nahi
  r = run(H, pre, new Int8Array(7), { ...P, rule: 'E3A' }); ok('E3A: sirf BUY (close > e50)', r.trades.length, 1);
  // filter htf: side −1 → BUY roka
  r = run(H, pre, new Int8Array(7).fill(-1), { ...P, filter: 'htf' }); ok('htf filter BUY roka, SELL liya', r.trades.length === 1 && r.trades[0].dir === -1 ? 1 : 0, 1);
  // TPSL: BUY 102.1, SL 100.6, TP 105.1; bar 4 low 103 high 105 → kuch nahi; bar 5 low 102 > SL; bar6 low 100 → SL 100.6
  r = run(H, pre, new Int8Array(7), { ...P, exit: 'TPSL' }); ok('TPSL: SL par −$15', r.trades[0].pnl, -15); ok('TPSL why SL', r.trades[0].why === 'SL' ? 1 : 0, 1);
  // ek candle me dono → SL
  const H2 = mk([[100, 100, 100, 100], [100, 101, 99, 100], [100, 101, 99, 100], [102, 103, 101, 102], [102, 110, 90, 100], [100, 100, 100, 100]]);
  r = run(H2, fake(6, [0, 1, 3, 3, 3, 3], [2, 2, 2, 2, 2, 2], [0, 0, 0, 0, 0, 0]), new Int8Array(6), { ...P, exit: 'TPSL' });
  ok('ek candle me TP + SL = SL', r.trades[0].why === 'SL' ? 1 : 0, 1);
  // swap: Thu 21:00 → Mon 01:00 = Thu 1 + Fri 3 = 4 raat
  ok('rollover Thu→Mon = 4', rollovers(U('2024-01-04') + 21 * HOUR, U('2024-01-08') + HOUR, 5), 4);
  ok('rollover Mon 23:00 → Tue 21:00 = 0', rollovers(U('2024-01-08') + 23 * HOUR, U('2024-01-09') + 21 * HOUR, 5), 0);
  // asli data: lookahead nahi (data kaatne par pichhle trade same) + random control disha ke alawa same samay
  const G = plain(resample(loadBars('XAUUSD'), 60)); const cut = k => ({ n: k, t: G.t.slice(0, k), o: G.o.slice(0, k), h: G.h.slice(0, k), l: G.l.slice(0, k), c: G.c.slice(0, k) });
  const PP = { rule: 'E3A', exit: 'TRAIL', filter: 'none', ...COST.GOLD.main, uv: 1, triple: 3, tfMs: 60 * MIN, seed: 0 };
  const A1 = cut(20000), A2 = cut(15000), ra = run(A1, prep(A1), new Int8Array(A1.n), PP), rb = run(A2, prep(A2), new Int8Array(A2.n), PP), m = rb.trades.length - 1;
  ok('lookahead nahi (' + m + ' trade same)', ra.trades.slice(0, m).every((q, i) => q.pnl === rb.trades[i].pnl && q.t0 === rb.trades[i].t0) ? 1 : 0, 1);
  const rx = run(A1, prep(A1), new Int8Array(A1.n), { ...PP, exit: 'X', rule: 'E2' }), ry = run(A1, prep(A1), new Int8Array(A1.n), { ...PP, exit: 'X', rule: 'E2', seed: 7 });
  ok('E2+X random: entry samay same', rx.trades.length === ry.trades.length && rx.trades.every((q, i) => q.t0 === ry.trades[i].t0) ? 1 : 0, 1);
  ok('spread 0 par BUY + SELL ulte = 0 (E2 X)', (() => { const z = { ...PP, exit: 'X', rule: 'E2', spread: 0 }; const a = run(A1, prep(A1), new Int8Array(A1.n), z).trades; let s = 0; for (const q of a) s += (q.x - q.e) * q.dir; return Math.abs(s - a.reduce((u, q) => u + q.pnl, 0)) < 1e-6 ? 1 : 0; })(), 1);
  console.log(bad ? `\n${bad} FAIL` : '\nSab PASS'); process.exit(bad ? 1 : 0);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const a = process.argv.slice(2);
  if (a.includes('--selftest')) selftest();
  else { const i = a.indexOf('--out'); main(i >= 0 ? a[i + 1] : here); }
}
