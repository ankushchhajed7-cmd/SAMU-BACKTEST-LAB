// node research/s7-recovery-start/run.mjs <BTC|OIL> [spread] [startEveryHours] [mode]
// Har 4 ghante par ek nayi S7 cycle (BUY aur SELL dono, alag-alag), 14 din tak. Sirf LOCK wali cycle me "recovery start" niyam ka farak.
import fs from 'fs';
import zlib from 'zlib';
import path from 'path';
import { fileURLToPath } from 'url';
import { runCycle, DAY, HOUR } from './engine.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAB = path.resolve(HERE, '../..');
const SYM = process.argv[2] || 'BTC';
const MODE = process.argv[5] || 'fresh';

function readCsv(f) { return zlib.gunzipSync(fs.readFileSync(f)).toString().trim().split('\n'); }

// ---------- data ----------
// EXN = Exness BTCUSDm (tick history → M1, volume = 5m tick ginti, jo EA ko MT5 me dikhta). EXNB = wahi bhaav, volume Binance ka.
// File branch data-exness-ticks se: EXN_FILE=/path/BTCUSDm_M1.csv.gz
let bars, vol5 = new Map(), tb5 = new Map(), cfg;
if (SYM === 'EXN' || SYM === 'EXNB') {
  const L = readCsv(process.env.EXN_FILE); const n = L.length - 1;
  bars = { t: new Int32Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n) };
  for (let i = 0; i < n; i++) { const a = L[i + 1].split(','); bars.t[i] = +a[0]; bars.o[i] = +a[1]; bars.h[i] = +a[2]; bars.l[i] = +a[3]; bars.c[i] = +a[4]; if (SYM === 'EXN') { const k = bars.t[i] - (bars.t[i] % 300); vol5.set(k, (vol5.get(k) || 0) + +a[5]); } }
  if (SYM === 'EXNB') for (const ln of readCsv(path.join(LAB, 'data/binance-flow/BTCUSDT_5m.csv.gz')).slice(1)) { const a = ln.split(','); vol5.set(+a[0], +a[1]); }
  cfg = { u: 100, spread: +(process.argv[3] || 7), swapShort: 0, swapLong: 0 };
} else
if (SYM === "BTC") {
  const L = readCsv(path.join(LAB, 'data/dukascopy-m1/BTCUSD_M1.csv.gz'));
  const n = L.length - 1;
  bars = { t: new Int32Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n) };
  for (let i = 0; i < n; i++) { const a = L[i + 1].split(','); bars.t[i] = +a[0]; bars.o[i] = +a[1]; bars.h[i] = +a[2]; bars.l[i] = +a[3]; bars.c[i] = +a[4]; }
  for (const ln of readCsv(path.join(LAB, 'data/binance-flow/BTCUSDT_5m.csv.gz')).slice(1)) { const a = ln.split(','); vol5.set(+a[0], +a[1]); tb5.set(+a[0], +a[2]); }
  cfg = { u: 100, spread: +(process.argv[3] || 7), swapShort: 0, swapLong: 0 };
} else {
  const L = readCsv(path.join(LAB, 'research/s6-recovery/data/oil-2025-01-01_2026-12-23-bidvol.csv.gz'));
  const rows = [];
  for (const ln of L.slice(1)) { const a = ln.split(','); rows.push([Math.round(+a[0] / 1000), +a[1], +a[2], +a[3], +a[4], +a[5]]); }
  const n = rows.length;
  bars = { t: new Int32Array(n), o: new Float64Array(n), h: new Float64Array(n), l: new Float64Array(n), c: new Float64Array(n) };
  for (let i = 0; i < n; i++) { const r = rows[i]; bars.t[i] = r[0]; bars.o[i] = r[1]; bars.h[i] = r[2]; bars.l[i] = r[3]; bars.c[i] = r[4]; const k = r[0] - (r[0] % 300); vol5.set(k, (vol5.get(k) || 0) + r[5]); }
  // CLUSDT taker (Apr 2026 se) — sirf tulna ke liye
  for (const ln of readCsv(path.join(LAB, 'data/binance-flow/CLUSDT_5m.csv.gz')).slice(1)) { const a = ln.split(','); tb5.set(+a[0], +a[2] / Math.max(1e-9, +a[1])); }
  cfg = { u: 0.10, spread: +(process.argv[3] || 0.014), swapShort: -0.449, swapLong: 0, tripleDay: 5, rollHourUTC: 21 };
}
const N = bars.t.length;
const HZ = +(process.argv[6] || 14), OFF = +(process.argv[7] || 0) * HOUR;
cfg.horizonSec = HZ * DAY; cfg.mode = MODE;
const SPR = cfg.spread;

// ---------- 5m bars + indicators ----------
const B5 = new Map(); // key -> idx
const f5 = { k: [], o: [], h: [], l: [], c: [], v: [], tb: [] };
for (let i = 0; i < N; i++) {
  const k = bars.t[i] - (bars.t[i] % 300);
  let j = B5.get(k);
  if (j === undefined) { j = f5.k.length; B5.set(k, j); f5.k.push(k); f5.o.push(bars.o[i]); f5.h.push(bars.h[i]); f5.l.push(bars.l[i]); f5.c.push(bars.c[i]); }
  else { if (bars.h[i] > f5.h[j]) f5.h[j] = bars.h[i]; if (bars.l[i] < f5.l[j]) f5.l[j] = bars.l[i]; f5.c[j] = bars.c[i]; }
}
const M5 = f5.k.length;
for (let j = 0; j < M5; j++) {
  const k = f5.k[j];
  f5.v.push(vol5.get(k) ?? NaN);
  if (SYM === 'BTC') { const v = vol5.get(k), t = tb5.get(k); f5.tb.push(v ? t / v : NaN); } else f5.tb.push(tb5.get(k) ?? NaN);
}
// ATR14 5m
const atr = new Float64Array(M5);
for (let j = 0; j < M5; j++) {
  const tr = j ? Math.max(f5.h[j] - f5.l[j], Math.abs(f5.h[j] - f5.c[j - 1]), Math.abs(f5.l[j] - f5.c[j - 1])) : f5.h[j] - f5.l[j];
  atr[j] = j < 14 ? (j ? (atr[j - 1] * j + tr) / (j + 1) : tr) : (atr[j - 1] * 13 + tr) / 14;
}
// higher TF EMA: group by period, EMA on closes, value known at bar end
function tfEma(sec, len) {
  const out = new Float64Array(M5).fill(NaN);
  const a = 2 / (len + 1); let e = NaN, curK = -1, lastC = NaN, cnt = 0;
  for (let j = 0; j < M5; j++) {
    const k = f5.k[j] - (f5.k[j] % sec);
    if (k !== curK) { if (curK >= 0) { e = isNaN(e) ? lastC : e + a * (lastC - e); cnt++; } curK = k; }
    lastC = f5.c[j];
    // agar ye 5m bar is TF bar ka aakhri hai to EMA me shaamil
    const endsTF = ((f5.k[j] + 300) % sec) === 0;
    out[j] = endsTF ? (isNaN(e) ? lastC : e + a * (lastC - e)) : e;
    if (cnt < len) out[j] = NaN;
  }
  return out;
}
const e15_20 = tfEma(900, 20), e15_50 = tfEma(900, 50), e1h_20 = tfEma(3600, 20), e1h_50 = tfEma(3600, 50);
// ADX14 on 15m (known at 15m bar end)
const adx15 = new Float64Array(M5).fill(NaN), diDir = new Int8Array(M5);
{
  let curK = -1, H = 0, Lw = 0, Cl = 0, pH = NaN, pL = NaN, pC = NaN, trS = 0, pS = 0, mS = 0, dxS = 0, n = 0, adx = NaN, lastAdx = NaN, lastDir = 0;
  for (let j = 0; j < M5; j++) {
    const k = f5.k[j] - (f5.k[j] % 900);
    if (k !== curK) { curK = k; H = f5.h[j]; Lw = f5.l[j]; } else { if (f5.h[j] > H) H = f5.h[j]; if (f5.l[j] < Lw) Lw = f5.l[j]; }
    Cl = f5.c[j];
    if (((f5.k[j] + 300) % 900) === 0) {
      if (!isNaN(pC)) {
        const tr = Math.max(H - Lw, Math.abs(H - pC), Math.abs(Lw - pC));
        const up = H - pH, dn = pL - Lw;
        const pdm = up > dn && up > 0 ? up : 0, mdm = dn > up && dn > 0 ? dn : 0;
        n++;
        if (n <= 14) { trS += tr; pS += pdm; mS += mdm; } else { trS = trS - trS / 14 + tr; pS = pS - pS / 14 + pdm; mS = mS - mS / 14 + mdm; }
        if (n >= 14) {
          const pdi = 100 * pS / trS, mdi = 100 * mS / trS, dx = 100 * Math.abs(pdi - mdi) / Math.max(1e-9, pdi + mdi);
          if (n < 28) dxS += dx; else if (n === 28) { dxS += dx; adx = dxS / 14; } else adx = (adx * 13 + dx) / 14;
          lastAdx = adx; lastDir = pdi > mdi ? 1 : -1;
        }
      }
      pH = H; pL = Lw; pC = Cl;
    }
    adx15[j] = lastAdx; diDir[j] = lastDir;
  }
}
// day TWAP (UTC din, 5m close ka ausat) — S6-107 ka "TWAP side"
const twap = new Float64Array(M5);
{ let d = -1, s = 0, n = 0; for (let j = 0; j < M5; j++) { const dd = Math.floor(f5.k[j] / DAY); if (dd !== d) { d = dd; s = 0; n = 0; } s += f5.c[j]; n++; twap[j] = s / n; } }
const volAvg = new Float64Array(M5).fill(NaN);
{ let s = 0, n = 0; const q = []; for (let j = 0; j < M5; j++) { volAvg[j] = n >= 24 ? s / n : NaN; const v = f5.v[j]; if (!isNaN(v)) { q.push(v); s += v; n++; if (q.length > 48) { s -= q.shift(); n--; } } } }

// ---------- signals (5m bar j ke band hone par) ----------
const sig = {};
function mk(name, fn) { const a = new Int8Array(M5); for (let j = 60; j < M5; j++) a[j] = fn(j) || 0; sig[name] = a; }
const hi12 = (j) => { let m = -Infinity; for (let k = j - 12; k < j; k++) if (f5.h[k] > m) m = f5.h[k]; return m; };
const lo12 = (j) => { let m = Infinity; for (let k = j - 12; k < j; k++) if (f5.l[k] < m) m = f5.l[k]; return m; };
const RB = (j) => f5.c[j] > hi12(j) + 2 * SPR ? 1 : f5.c[j] < lo12(j) - 2 * SPR ? -1 : 0;
const T2 = (j) => { if (isNaN(e1h_50[j]) || isNaN(e15_50[j])) return 0; const u = e15_20[j] > e15_50[j] && e1h_20[j] > e1h_50[j] && f5.c[j] > e15_20[j]; const d = e15_20[j] < e15_50[j] && e1h_20[j] < e1h_50[j] && f5.c[j] < e15_20[j]; return u ? 1 : d ? -1 : 0; };
const MOM = (j) => { const g = f5.c[j] > f5.o[j] && f5.c[j - 1] > f5.o[j - 1] && f5.c[j - 2] > f5.o[j - 2]; const r = f5.c[j] < f5.o[j] && f5.c[j - 1] < f5.o[j - 1] && f5.c[j - 2] < f5.o[j - 2]; const mv = f5.c[j] - f5.o[j - 2]; return g && mv >= atr[j] ? 1 : r && -mv >= atr[j] ? -1 : 0; };
const VOL = (j) => { const v = f5.v[j], a = volAvg[j]; if (isNaN(v) || isNaN(a) || v < 2 * a) return 0; const rg = f5.h[j] - f5.l[j], bd = f5.c[j] - f5.o[j]; if (rg <= 0 || Math.abs(bd) < 0.6 * rg) return 0; return bd > 0 ? 1 : -1; };
const FLOW = (j) => { const v = f5.v[j], a = volAvg[j], r = f5.tb[j]; if (isNaN(v) || isNaN(a) || isNaN(r) || v < 1.5 * a) return 0; const bd = f5.c[j] - f5.o[j]; if (r >= 0.6 && bd > 0) return 1; if (r <= 0.4 && bd < 0) return -1; return 0; };
const ADX = (j) => adx15[j] > 25 ? diDir[j] : 0;
const same = (...xs) => { const d = xs[0]; if (!d) return 0; for (const x of xs) if (x !== d) return 0; return d; };
mk('RB 1h range break', RB);
mk('RB + TWAP side (S6-107 jaisa)', (j) => { const d = RB(j); return d && ((d > 0) === (f5.c[j] > twap[j])) ? d : 0; });
mk('T2 EMA trend 15m+1h', T2);
mk('MOM 3 candle + 1 ATR', MOM);
mk('ADX15m > 25', ADX);
mk('VOL 2x volume, ek-tarfa candle', VOL);
if (SYM === 'BTC') mk('FLOW order flow 60/40 + 1.5x vol', FLOW);
mk('T2 + VOL', (j) => same(T2(j), VOL(j)));
if (SYM === 'BTC') mk('T2 + FLOW', (j) => same(T2(j), FLOW(j)));
mk('RB + VOL', (j) => same(RB(j), VOL(j)));
mk('RB + T2', (j) => same(RB(j), T2(j)));
mk('RB + T2 + VOL', (j) => same(RB(j), T2(j), VOL(j)));
mk('ADX + T2 + MOM', (j) => same(ADX(j), T2(j), MOM(j)));
const SIGNAMES = Object.keys(sig);

// ---------- cycles ----------
const EVERY = +(process.argv[4] || 4) * HOUR;
const starts = [];
{ let next = Math.ceil((bars.t[0] + 3 * DAY) / EVERY) * EVERY + OFF; for (let i = 0; i < N; i++) { if (bars.t[i] >= next) { if (bars.t[N - 1] - bars.t[i] > HZ * DAY) starts.push(i); next = Math.ceil((bars.t[i] + 1 - OFF) / EVERY) * EVERY + OFF; } } }

function waiterFromSig(arr) {
  return () => {
    let lastJ = -1;
    return (i, st) => {
      const t = bars.t[i];
      const jDone = Math.floor((t + 60) / 300) * 300 - 300; // aakhri poora 5m bar
      const jj = B5.get(jDone);
      if (jj === undefined || jj <= lastJ) return 0;
      const from = Math.max(lastJ + 1, 0);
      lastJ = jj;
      for (let j = from; j <= jj; j++) { if (f5.k[j] + 300 <= st.lockT) continue; if (arr[j]) return { dir: arr[j] }; }
      return 0;
    };
  };
}
function waiterDelay(sec) { return () => (i, st) => (bars.t[i] + 60 - st.lockT >= sec ? { dir: 0 } : 0); }

function runRule(makeWait, mode = MODE, perCycle) {
  const res = [];
  for (const i0 of starts) for (const d of [1, -1]) {
    const w = makeWait ? (perCycle ? perCycle(i0, d) : makeWait()) : null;
    res.push(runCycle(bars, i0, d, { ...cfg, mode }, w));
  }
  return res;
}
const mid = bars.t[Math.floor(N / 2)];
function stats(name, res) {
  const lk = res.filter((r) => r.locked);
  const tot = res.reduce((a, r) => a + r.pl, 0);
  const lkPl = lk.reduce((a, r) => a + r.pl, 0);
  const plus = lk.filter((r) => r.why === 'tp' || r.why === 'trail').length;
  const open = lk.filter((r) => r.why === 'open' || r.why === 'dataend').length;
  const minF = lk.map((r) => r.minFl).sort((a, b) => a - b);
  const p = (q) => minF.length ? minF[Math.floor(q * (minF.length - 1))] : 0;
  const hrs = lk.filter((r) => r.why === 'tp' || r.why === 'trail').map((r) => (r.end - r.lockT) / 3600).sort((a, b) => a - b);
  const waits = lk.filter((r) => r.startT).map((r) => r.wait / 3600).sort((a, b) => a - b);
  const h1 = lk.filter((r) => r.t0 < mid), h2 = lk.filter((r) => r.t0 >= mid);
  const avg = (xs, f) => xs.length ? xs.reduce((a, r) => a + f(r), 0) / xs.length : 0;
  return {
    name, cycles: res.length, locked: lk.length, total: tot, lockedPl: lkPl, perLock: lk.length ? lkPl / lk.length : 0,
    stuck: open, plusPct: lk.length ? 100 * plus / lk.length : 0, openPct: lk.length ? 100 * open / lk.length : 0,
    avgMinFl: avg(lk, (r) => r.minFl), p5MinFl: p(0.05), worstMinFl: minF[0] ?? 0,
    avgMaxLot: avg(lk, (r) => r.maxLot), maxLot: Math.max(0, ...lk.map((r) => r.maxLot)),
    medHrsToClose: hrs.length ? hrs[Math.floor(hrs.length / 2)] : 0,
    started: waits.length, medWaitHrs: waits.length ? waits[Math.floor(waits.length / 2)] : 0,
    perLockH1: avg(h1, (r) => r.pl), perLockH2: avg(h2, (r) => r.pl), waits,
  };
}

const out = { sym: SYM, spread: SPR, mode: MODE, everyH: EVERY / HOUR, from: new Date(bars.t[0] * 1000).toISOString(), to: new Date(bars.t[N - 1] * 1000).toISOString(), starts: starts.length, rules: [] };
const t1 = Date.now();
const base = stats('TURANT (abhi ka S7)', runRule(null));
out.rules.push(base);
for (const h of [1, 4, 12]) out.rules.push(stats(`sirf ruko ${h} ghanta (bina niyam)`, runRule(waiterDelay(h * HOUR))));
for (const nm of SIGNAMES) out.rules.push(stats(nm, runRule(waiterFromSig(sig[nm]))));
// random control: har niyam ke wait waqt ko ulat-pulat kar (shuffle) dusri cycle ko do
function rng(seed) { let x = seed >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
for (const r of out.rules.slice(4)) {
  const w = r.waits.slice(); if (!w.length) continue;
  const sims = [];
  for (let seed = 1; seed <= 3; seed++) {
    const R = rng(seed * 7919 + r.name.length);
    const res = runRule(true, MODE, () => { const h = w[Math.floor(R() * w.length)]; return waiterDelay(h * HOUR)(); });
    sims.push(stats('x', res));
  }
  r.random = { perLock: sims.reduce((a, s) => a + s.perLock, 0) / 3, plusPct: sims.reduce((a, s) => a + s.plusPct, 0) / 3, avgMinFl: sims.reduce((a, s) => a + s.avgMinFl, 0) / 3, worstMinFl: Math.min(...sims.map((s) => s.worstMinFl)), lockedPl: sims.reduce((a, s) => a + s.lockedPl, 0) / 3 };
}
for (const r of out.rules) delete r.waits;
out.secs = (Date.now() - t1) / 1000;
const fn = path.join(HERE, 'out', `${SYM}-sp${SPR}-${MODE}-h${HZ}-o${OFF / HOUR}.json`); fs.mkdirSync(path.dirname(fn), { recursive: true });
fs.writeFileSync(fn, JSON.stringify(out, null, 1));
const f = (x, d = 2) => (x >= 0 ? '+' : '') + x.toFixed(d);
console.log(`${SYM} spread ${SPR} mode ${MODE} horizon ${HZ}d offset ${OFF / HOUR}h | ${out.from.slice(0, 10)} → ${out.to.slice(0, 10)} | ${out.starts} start x2 | ${out.secs}s`);
console.log('niyam | lock | $/lock | random $/lock | plus% | phansi | ausat sabse neeche | 5% bura | sabse bura | max lot | shuru (median ghanta) | H1 / H2 $/lock');
for (const r of out.rules) console.log(`${r.name} | ${r.locked} | ${f(r.perLock)} | ${r.random ? f(r.random.perLock) : '-'} | ${r.plusPct.toFixed(1)} | ${r.stuck} | ${f(r.avgMinFl)} | ${f(r.p5MinFl)} | ${f(r.worstMinFl)} | ${r.maxLot.toFixed(2)} | ${r.started} (${r.medWaitHrs.toFixed(1)}h) | ${f(r.perLockH1)} / ${f(r.perLockH2)}`);
