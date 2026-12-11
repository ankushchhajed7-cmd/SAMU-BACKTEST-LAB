// AVS MAGIC (RSI Divergence) — clone ka backtest (owner, 11 Dec 2026: "pehle iska backtest kar sakte hain?")
// Indicator jaisa video/screenshots me dikha ("AVS Volume + RSI Divergence 14 5 5 20"):
//   RSI(14) par pivot (left 5 / right 5), regular divergence (TradingView "Divergence Indicator" jaisa, range 5–60 bar)
//   BUY: price ka lower low + RSI ka higher low · SELL: price ka higher high + RSI ka lower high
//   Signal pivot ke 5 bar baad pakka hota hai (lookahead nahi).
//   SL  = pivot se signal tak ka low (BUY) / high (SELL)
//   ENTRY: STOP = pivot se signal tak ka high (BUY) / low (SELL) toote tab  ("READY" → "CONSUMED")
//          MKT  = signal ke turant baad market
//   R = |entry − SL| · T1..T5 = 1R..5R (screenshots me har target ठीक 1R aage)
//   Exit: T1 / T2 / T3 (poora) ya SCALE (1/3 T1, 1/3 T2, 1/3 T3, T1 ke baad SL = entry)
// Fill M1 bid/ask par: ek hi minute me SL aur TP dono → pehle SL. Fill wale minute me TP nahi, SL haan.
// Usage: node research/avs-magic/bt.mjs            (Dukascopy 2021–2026 + Exness 101 din)
//        node research/avs-magic/bt.mjs --selftest
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';
import { loadDukascopy, rsi } from '../auto-lab-fx/engine.mjs';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const DK = path.join(HERE, '../../data/dukascopy');
const EXF = path.join(HERE, '../gold-killer/data/XAUUSDm_M1.csv.gz');
const YEARS = [2021, 2022, 2023, 2024, 2025, 2026];

export const DEF = {
  tf: 5, rsiLen: 14, lbL: 5, lbR: 5, rMin: 5, rMax: 60,
  entry: 'STOP', exit: 'T3', expBars: 12,   // STOP order kitne bar tak READY rahe
  minR: 1.0,                                // $ — isse chhota SL skip (gold)
  maxHoldH: 24,                             // 24 ghante baad market par band
  volFilter: false, volLen: 20,             // pivot bar volume > SMA(20) (sirf Exness tick volume)
  placebo: false,                           // divergence shart hatao: har RSI pivot = signal
};

// Exness INVESTOR-ID export: DATE TIME O H L C TICKVOL VOL SPREAD(points, 0.001)
export function loadExnessGold(f) {
  const L = zlib.gunzipSync(fs.readFileSync(f)).toString().split(/\r?\n/);
  const m = { t: [], o: [], h: [], l: [], c: [], ao: [], ah: [], al: [], ac: [], v: [] };
  for (let i = 1; i < L.length; i++) {
    const p = L[i].split('\t'); if (p.length < 9) continue;
    const d = p[0].split('.'), tm = p[1].split(':'), sp = +p[8] * 0.001;
    const o = +p[2], h = +p[3], l = +p[4], c = +p[5];
    m.t.push(Date.UTC(+d[0], d[1] - 1, +d[2], +tm[0], +tm[1]) / 1000);
    m.o.push(o); m.h.push(h); m.l.push(l); m.c.push(c);
    m.ao.push(o + sp); m.ah.push(h + sp); m.al.push(l + sp); m.ac.push(c + sp); m.v.push(+p[6]);
  }
  return m;
}

export function toTF(m1, min) {
  const s = min * 60, B = { t: [], o: [], h: [], l: [], c: [], v: [], i0: [], i1: [] };
  for (let i = 0; i < m1.t.length; i++) {
    const bt = m1.t[i] - (m1.t[i] % s), k = B.t.length - 1, v = m1.v ? m1.v[i] : 0;
    if (k < 0 || B.t[k] !== bt) { B.t.push(bt); B.o.push(m1.o[i]); B.h.push(m1.h[i]); B.l.push(m1.l[i]); B.c.push(m1.c[i]); B.v.push(v); B.i0.push(i); B.i1.push(i); }
    else { B.h[k] = Math.max(B.h[k], m1.h[i]); B.l[k] = Math.min(B.l[k], m1.l[i]); B.c[k] = m1.c[i]; B.v[k] += v; B.i1[k] = i; }
  }
  return B;
}

// TradingView ta.pivotlow/high on oscillator: p ke left lbL se strictly chhota/bada, right lbR se <= / >=
function isPivot(a, p, L, R, low) {
  if (p - L < 0 || p + R >= a.length) return false;
  for (let k = 1; k <= L; k++) if (low ? !(a[p] < a[p - k]) : !(a[p] > a[p - k])) return false;
  for (let k = 1; k <= R; k++) if (low ? !(a[p] <= a[p + k]) : !(a[p] >= a[p + k])) return false;
  return true;
}

export function signals(B, o) {
  const R = rsi(B.c, o.rsiLen), out = [];
  let vs = null;
  if (o.volFilter) { vs = new Array(B.v.length).fill(0); let s = 0; for (let i = 0; i < B.v.length; i++) { s += B.v[i]; if (i >= o.volLen) s -= B.v[i - o.volLen]; vs[i] = s / Math.min(i + 1, o.volLen); } }
  let lastLo = -1, lastHi = -1;
  for (let i = o.lbL + o.lbR + o.rsiLen; i < B.t.length; i++) {
    const p = i - o.lbR;
    for (const low of [true, false]) {
      if (!isPivot(R, p, o.lbL, o.lbR, low)) continue;
      const prev = low ? lastLo : lastHi;
      if (low) lastLo = p; else lastHi = p;
      let ok;
      if (o.placebo) ok = true;
      else {
        if (prev < 0) continue;
        const gap = p - prev; if (gap < o.rMin || gap > o.rMax) continue;
        ok = low ? (R[p] > R[prev] && B.l[p] < B.l[prev]) : (R[p] < R[prev] && B.h[p] > B.h[prev]);
      }
      if (!ok) continue;
      if (o.volFilter && !(B.v[p] > vs[p - 1])) continue;
      let hi = -Infinity, lo = Infinity;
      for (let k = p; k <= i; k++) { hi = Math.max(hi, B.h[k]); lo = Math.min(lo, B.l[k]); }
      out.push({ i, p, side: low ? 1 : -1, sl: low ? lo : hi, stop: low ? hi : lo });
    }
  }
  return out;
}

const TPK = { T1: [1], T2: [2], T3: [3], SCALE: [1, 2, 3] };

// ek trade ek samay; naya signal tab hi jab pichhla khatam (pending ho to naya purane ko badal deta hai)
export function run(m1, B, o, sig = signals(B, o)) {
  const tr = [];
  let busyUntil = -1;  // M1 index jab tak position khuli
  for (let s = 0; s < sig.length; s++) {
    const S = sig[s], j0 = B.i1[S.i] + 1;
    if (j0 >= m1.t.length || j0 <= busyUntil) continue;
    const buy = S.side === 1;
    const nextSig = s + 1 < sig.length ? B.i1[sig[s + 1].i] + 1 : Infinity;  // pending tabhi tak
    let entry, fillJ = -1;
    if (o.entry === 'MKT') { entry = buy ? m1.ao[j0] : m1.o[j0]; fillJ = j0; }
    else {
      entry = S.stop;
      const jEnd = Math.min(B.i1[Math.min(S.i + o.expBars, B.t.length - 1)], m1.t.length - 1);
      for (let j = j0; j <= jEnd && j < nextSig; j++) {
        if (buy ? m1.l[j] <= S.sl : m1.ah[j] >= S.sl) break;                       // SL pehle → CANCEL
        if (buy ? m1.ah[j] >= entry : m1.l[j] <= entry) { fillJ = j; entry = buy ? Math.max(entry, m1.ao[j]) : Math.min(entry, m1.o[j]); break; }
      }
      if (fillJ < 0) continue;
    }
    const risk = buy ? entry - S.sl : S.sl - entry;
    if (!(risk >= o.minR)) continue;
    const ks = TPK[o.exit], legs = ks.map(k => ({ tp: buy ? entry + k * risk : entry - k * risk, pl: null }));
    let sl = S.sl, jx = fillJ, open = legs.length;
    const tEnd = m1.t[fillJ] + o.maxHoldH * 3600;
    for (let j = fillJ; j < m1.t.length && open > 0; j++) {
      jx = j;
      if (m1.t[j] >= tEnd) { const px = buy ? m1.o[j] : m1.ao[j]; for (const L of legs) if (L.pl === null) { L.pl = buy ? px - entry : entry - px; L.why = 'TIME'; open--; } break; }
      const bo = buy ? m1.o[j] : m1.ao[j];  // band karne ka open
      if (buy ? m1.l[j] <= sl : m1.ah[j] >= sl) {
        const px = j === fillJ ? sl : (buy ? Math.min(sl, bo) : Math.max(sl, bo));
        for (const L of legs) if (L.pl === null) { L.pl = buy ? px - entry : entry - px; L.why = sl === S.sl ? 'SL' : 'BE'; open--; }
        break;
      }
      if (j === fillJ) continue;
      for (let q = 0; q < legs.length; q++) {
        const L = legs[q]; if (L.pl !== null) continue;
        if (buy ? m1.h[j] >= L.tp : m1.al[j] <= L.tp) {
          const px = buy ? Math.max(L.tp, bo) : Math.min(L.tp, bo);
          L.pl = buy ? px - entry : entry - px; L.why = 'TP' + ks[q]; open--;
          if (o.exit === 'SCALE' && q === 0) sl = entry;
        }
      }
    }
    if (open > 0) continue;  // data khatam
    const pl = legs.reduce((a, L) => a + L.pl, 0) / legs.length;   // $ per 0.01 lot (legs ka ausat)
    tr.push({ t: m1.t[fillJ], side: S.side, entry, sl: S.sl, risk, pl, r: pl / risk, why: legs.map(L => L.why).join('/'), hold: (m1.t[jx] - m1.t[fillJ]) / 3600 });
    busyUntil = jx;
  }
  return tr;
}

export function stats(tr) {
  const n = tr.length; if (!n) return { n: 0 };
  let net = 0, nr = 0, gw = 0, gl = 0, w = 0, eq = 0, pk = 0, dd = 0, eqr = 0, pkr = 0, ddr = 0, ls = 0, mls = 0;
  for (const x of tr) {
    net += x.pl; nr += x.r; if (x.pl > 0) { w++; gw += x.pl; ls = 0; } else { gl -= x.pl; ls++; mls = Math.max(mls, ls); }
    eq += x.pl; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq);
    eqr += x.r; pkr = Math.max(pkr, eqr); ddr = Math.max(ddr, pkr - eqr);
  }
  const b = tr.filter(x => x.side === 1), s = tr.filter(x => x.side === -1);
  return {
    n, win: +(100 * w / n).toFixed(1), net: +net.toFixed(0), R: +nr.toFixed(1), avgR: +(nr / n).toFixed(3),
    pf: gl ? +(gw / gl).toFixed(2) : null, dd: +dd.toFixed(0), ddR: +ddr.toFixed(1), loseStreak: mls,
    avgRisk: +(tr.reduce((a, x) => a + x.risk, 0) / n).toFixed(2),
    buyR: +b.reduce((a, x) => a + x.r, 0).toFixed(1), sellR: +s.reduce((a, x) => a + x.r, 0).toFixed(1),
  };
}

function selftest() {
  // V-shape: price lower low par RSI higher low banana mushkil; isliye sirf mechanics jaanch
  const m = { t: [], o: [], h: [], l: [], c: [], ao: [], ah: [], al: [], ac: [], v: [] };
  let px = 100, t = 0; const push = (o, h, l, c) => { m.t.push(t); t += 60; m.o.push(o); m.h.push(h); m.l.push(l); m.c.push(c); m.ao.push(o + .1); m.ah.push(h + .1); m.al.push(l + .1); m.ac.push(c + .1); m.v.push(10); };
  // seedha: 1 BUY STOP: entry 110, SL 100, R 10 → T1 120
  const B0 = { t: [0, 60, 120, 180], i0: [0, 1, 2, 3], i1: [0, 1, 2, 3] };
  push(100, 101, 99.5, 100);    // j0 → kuch nahi
  push(100, 110.2, 100.5, 110); // ask high 110.3 ≥ 110 → fill 110 (ask open 100.1 < 110)
  push(110, 119, 109, 118);     // TP 120 nahi
  push(118, 121, 117, 120);     // TP1 120 hit
  let ok = 0, bad = 0; const eq = (a, b, msg) => { if (Math.abs(a - b) < 1e-9) ok++; else { bad++; console.log('FAIL', msg, a, b); } };
  const fake = (o) => run(m, B0, o, [{ i: 0, p: 0, side: 1, sl: 100, stop: 110 }]);
  const tr = fake({ ...DEF, exit: 'T1' });
  eq(tr.length, 1, 'trade count'); eq(tr[0].pl, 10, 'T1 pl'); eq(tr[0].r, 1, 'T1 R');
  const tr2 = fake({ ...DEF, exit: 'SCALE' });   // T1 +10, phir data khatam → trade gina nahi
  eq(tr2.length, 0, 'scale open at end skipped');
  // SL same minute as fill → SL
  const m2 = JSON.parse(JSON.stringify(m)); m2.h[1] = 110.2; m2.l[1] = 99; m2.al[1] = 99.1;
  const t3 = run(m2, B0, { ...DEF, exit: 'T1' }, [{ i: 0, p: 0, side: 1, sl: 100, stop: 110 }]);
  // minute 1 me pehle SL check (l 99 ≤ 100) → pending CANCEL
  eq(t3.length, 0, 'SL before fill cancels');
  console.log(`selftest ok ${ok} / fail ${bad}`); process.exit(bad ? 1 : 0);
}
// ---------------- main ----------------
if (process.argv[1] && process.argv[1].endsWith('bt.mjs')) {
  if (process.argv.includes('--selftest')) selftest();
  const res = { made: new Date().toISOString(), def: DEF, dk: {}, ex: {} };
  const yearOf = t => new Date(t * 1000).getUTCFullYear();
  const combos = [];
  for (const tf of [5, 3, 15]) for (const entry of ['STOP', 'MKT']) for (const exit of ['T1', 'T2', 'T3', 'SCALE']) for (const placebo of [false, true]) combos.push({ ...DEF, tf, entry, exit, placebo });

  const dk = loadDukascopy(DK, YEARS).m1;
  console.log('Dukascopy M1', dk.t.length);
  const BB = {}; for (const tf of [5, 3, 15]) BB[tf] = toTF(dk, tf);
  for (const o of combos) {
    const tr = run(dk, BB[o.tf], o), key = `M${o.tf}·${o.entry}·${o.exit}${o.placebo ? '·PLACEBO' : ''}`;
    const by = {}; for (const y of YEARS) by[y] = stats(tr.filter(x => yearOf(x.t) === y));
    res.dk[key] = { all: stats(tr), by };
    console.log('DK', key, JSON.stringify(res.dk[key].all), YEARS.map(y => by[y].R).join(' '));
  }

  const ex = loadExnessGold(EXF);
  console.log('Exness M1', ex.t.length);
  const EB = {}; for (const tf of [5, 3, 15]) EB[tf] = toTF(ex, tf);
  for (const o of combos) for (const volFilter of [false, true]) {
    if (o.placebo && volFilter) continue;
    const oo = { ...o, volFilter }, tr = run(ex, EB[o.tf], oo), key = `M${o.tf}·${o.entry}·${o.exit}${o.placebo ? '·PLACEBO' : ''}${volFilter ? '·VOL' : ''}`;
    res.ex[key] = stats(tr);
    console.log('EX', key, JSON.stringify(res.ex[key]));
  }
  fs.writeFileSync(path.join(HERE, 'results.json'), JSON.stringify(res, null, 1));
}
