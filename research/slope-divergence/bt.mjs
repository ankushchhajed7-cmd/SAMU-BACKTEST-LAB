// SLOPE DIVERGENCE (TradingView "Slope Divergence Dynamics" / QN SDD, © QuantNomad, MPL 2.0) ki jaanch — Ankush 24 Dec 2026: "Yes" (±25 / ±50 ke baad gold sach me palatta hai?)
// This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not distributed with this file,
// You can obtain one at https://mozilla.org/MPL/2.0/.   (lineFit / sddSeries ka formula us indicator se: Pine → JS)
// node bt.mjs [XAUUSD|USOIL]  → results-<SYM>.json + saar      node bt.mjs --selftest
//
// NIYAM — test chalane se PEHLE likhe (nateeja dekhkar nahi badle):
//  Signal   : indicator ke default RSI 14, slope 20. Candle BAND hone par SDD neeche se ±25 / ±50 par pahunche (indicator ke alert jaisa). +SDD = BUY, −SDD = SELL.
//  Bhaag A  : signal ke baad 5 / 10 / 20 / 40 candle me chaal (ATR14 me, signal ki taraf +). Mukhya = 20 candle. Tulna: usi saal ki SAARI candle ki ausat chaal (gold ki tezi hatane ko)
//             aur CONTROL = price ki dhalaan wahi (|corr| ≥ level) par RSI ulta NAHI. 95% had: hafte-block bootstrap (2000 baar, fixed seed).
//  Bhaag B  : agli M1 candle ke open par 0.01 lot, ek samay ek trade. SL 1.5 ATR; TP 1.5 ATR (1:1) ya 3 ATR (1:2); 40 candle me band. Mode: sab signal / sirf EMA200 (usi TF) ki taraf.
//             5 TF × 2 level × 2 TP × 2 mode = 40 setup. Faisla GRID 30 wali 6 jaanch (judge). Padosi: RSI, slope, SL, TP ±25%.
//             "ulta" = signal ke khilaaf trade, sirf control (faisle me nahi).
//  Data     : Dukascopy M1, nakli 00:00 UTC candle hata kar. LOCK (gold 1 Jul 2026+, oil 1 Oct 2026+) NAHI khola.
import { loadBars, simulate, metrics, resample, ema, atr, rsi, SYMS, MIN, DAY } from '../grid-30/engine.mjs';
import { writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url)), argv = process.argv.slice(2);
export const TFS = [['M5', 5], ['M15', 15], ['M30', 30], ['H1', 60], ['H4', 240]], LV = [25, 50], HZ = [5, 10, 20, 40];

// ---------- indicator ----------
export function lineFit(x, n) { // Pearson r (candle number ke saath), Pine line_fit jaisa: n lagatar maan zaroori, sab barabar → 0
  const r = new Float64Array(x.length).fill(NaN), mid = (n - 1) / 2, sxx = n * (n * n - 1) / 12; let run = 0;
  for (let i = 0; i < x.length; i++) {
    run = isNaN(x[i]) ? 0 : run + 1; if (run < n) continue;
    const x0 = x[i - n + 1]; let big = 0, sum = 0; for (let j = 0; j < n; j++) { const y = x[i - j] - x0, a = Math.abs(y); if (a > big) big = a; sum += y; }
    if (!(big > 0)) { r[i] = 0; continue; }
    const mean = sum / big / n; let sxy = 0, syy = 0; for (let j = 0; j < n; j++) { const d = (x[i - j] - x0) / big - mean; sxy += (mid - j) * d; syy += d * d; }
    r[i] = Math.max(-1, Math.min(1, sxy / Math.sqrt(sxx * syy)));
  } return r;
}
export function sddSeries(c, rl = 14, n = 20) { const rp = lineFit(c, n), rm = lineFit(rsi(c, rl), n), s = new Float64Array(c.length); for (let i = 0; i < s.length; i++) { const w = Math.min(Math.abs(rp[i]), Math.abs(rm[i])); s[i] = isNaN(rp[i]) || isNaN(rm[i]) ? NaN : rp[i] < 0 && rm[i] > 0 ? 100 * w : rp[i] > 0 && rm[i] < 0 ? -100 * w : 0; } return { rp, rm, s }; }
const entered = (s, i, lv) => i > 0 && !isNaN(s[i]) && !isNaN(s[i - 1]) && s[i - 1] < lv && s[i] >= lv;
export const signals = (s, lv) => { const o = new Int8Array(s.length), m = s.map((v) => -v); for (let i = 1; i < s.length; i++) o[i] = entered(s, i, lv) ? 1 : entered(m, i, lv) ? -1 : 0; return o; };

export function clean(sym) { // check-data.mjs wala saaf data
  const B = loadBars(sym), keep = []; for (let i = 0; i < B.n; i++) if (!(i + 1 < B.n && B.t[i + 1] - B.t[i] > 6 * 36e5 && B.h[i] === B.l[i] && new Date(B.t[i]).getUTCHours() === 0)) keep.push(i);
  const p = (a) => Float64Array.from(keep, (i) => a[i]); return { sym, n: keep.length, t: p(B.t), o: p(B.o), h: p(B.h), l: p(B.l), c: p(B.c), removed: B.n - keep.length };
}

// ---------- Bhaag A ----------
let seed = 7; const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function boot(list) { // hafte ke block
  const w = new Map(); for (const [t, v] of list) { const k = Math.floor((t / DAY + 3) / 7), g = w.get(k) || [0, 0]; g[0] += v; g[1]++; w.set(k, g); } const G = [...w.values()], r = []; if (G.length < 5) return [NaN, NaN];
  for (let b = 0; b < 2000; b++) { let s = 0, n = 0; for (let i = 0; i < G.length; i++) { const g = G[Math.floor(rnd() * G.length)]; s += g[0]; n += g[1]; } r.push(s / n); } r.sort((a, b) => a - b); return [r[50], r[1949]];
}
const R3 = (v) => +(+v).toFixed(3), R1 = (v) => +(+v).toFixed(1);
export function eventStudy(H, A, S, split) {
  const { rp, s } = S, n = H.n, yr = (i) => new Date(H.t[i]).getUTCFullYear(), out = {};
  const mv = (i, k) => (H.c[i + k] - H.o[i + 1]) / A[i], base = {}; // base[k][saal] = [ausat BUY chaal, BUY plus %]
  for (const k of HZ) { const m = {}; for (let i = 40; i + k < n; i++) { if (!(A[i] > 0)) continue; const g = m[yr(i)] || (m[yr(i)] = [0, 0, 0, 0]), v = mv(i, k); g[0] += v; g[1]++; if (v > 0) g[2]++; if (v < 0) g[3]++; } base[k] = m; }
  const stat = (ev, k) => { const L = []; let win = 0, bw = 0, is = [0, 0], oos = [0, 0], raw = 0; for (const [i, d] of ev) { if (i + k >= n || !(A[i] > 0)) continue; const g = base[k][yr(i)], v = d * mv(i, k), e = v - d * g[0] / g[1]; L.push([H.t[i], e]); raw += v; if (v > 0) win++; bw += (d > 0 ? g[2] : g[3]) / g[1]; const q = H.t[i] < split ? is : oos; q[0] += e; q[1]++; }
    const N = L.length; if (!N) return null; const ci = boot(L); return { n: N, palta: R1(100 * win / N), aam: R1(100 * bw / N), chaal: R3(raw / N), extra: R3(L.reduce((a, b) => a + b[1], 0) / N), lo: R3(ci[0]), hi: R3(ci[1]), is: is[1] ? R3(is[0] / is[1]) : null, oos: oos[1] ? R3(oos[0] / oos[1]) : null }; };
  for (const lv of LV) {
    const sg = signals(s, lv), ev = [], ctl = []; for (let i = 1; i < n; i++) { if (sg[i]) ev.push([i, sg[i]]); }
    // control: price corr ne level paar kiya, par SDD us taraf 0 (RSI ulta nahi)
    for (let i = 1; i < n; i++) { const a = rp[i] * 100, b = rp[i - 1] * 100; if (isNaN(a) || isNaN(b) || isNaN(s[i])) continue; if (b > -lv && a <= -lv && !(s[i] > 0)) ctl.push([i, 1]); else if (b < lv && a >= lv && !(s[i] < 0)) ctl.push([i, -1]); }
    const o = out[lv] = { hz: {} }; for (const k of HZ) o.hz[k] = stat(ev, k);
    o.buy = stat(ev.filter((e) => e[1] > 0), 20); o.sell = stat(ev.filter((e) => e[1] < 0), 20); o.control = stat(ctl, 20);
  } return out;
}

// ---------- Bhaag B ----------
export function strat(H, A, E, sg, { sl, tp, mode, hold = 40 }) { let last = -1, q = null, until = 0; // until = kis candle ke band hone par samay khatam
  return { onBar(x) { const h = H.last(x.t); if (h < 0 || h === last) return; last = h;
    if (x.nPos && h >= until) x.closeAll('samay'); if (x.nPos) return; let d = sg[h]; if (!d || !(A[h] > 0)) return;
    if (mode === 'trend') { if (isNaN(E[h]) || (H.c[h] > E[h] ? 1 : -1) !== d) return; } if (mode === 'ulta') d = -d;
    const e = d > 0 ? x.ask : x.bid; until = h + hold; x.market(d, 1, { sl: e - d * sl * A[h], tp: e + d * tp * A[h] }); } }; }
const mk = (B, tf) => { const H = resample(B, tf); return { H, A: atr(H, 14), E: ema(H.c, 200) }; };
const reset = (B, tf, K) => { K.H = resample(B, tf); return K.H; }; // last() ka pointer aage hi badhta hai, har simulate ko naya H chahiye

if (argv.includes('--selftest')) {
  const ok = (n, v) => { console.log((v ? 'PASS ' : 'FAIL ') + n); if (!v) process.exitCode = 1; };
  const up = Array.from({ length: 30 }, (_, i) => 100 + i), flat = Array(30).fill(5); ok('seedhi chadhai r = 1', Math.abs(lineFit(up, 20)[29] - 1) < 1e-12); ok('sab barabar r = 0', lineFit(flat, 20)[29] === 0);
  const y = [1, 3, 2, 5, 4], mx = 2, my = 3; let a = 0, b = 0, c = 0; y.forEach((v, i) => { a += (i - mx) * (v - my); b += (i - mx) ** 2; c += (v - my) ** 2; }); ok('Pearson haath se', Math.abs(lineFit(y, 5)[4] - a / Math.sqrt(b * c)) < 1e-12);
  const w = Array.from({ length: 400 }, (_, i) => 2000 + 30 * Math.sin(i / 9) + 7 * Math.sin(i * 1.7)), S = sddSeries(w), S2 = sddSeries(w.slice(0, 300)); ok('pehla maan 34vi candle', isNaN(S.s[32]) && !isNaN(S.s[33]));
  let same = true; for (let i = 33; i < 300; i++) if (S.s[i] !== S2.s[i]) same = false; ok('lookahead nahi', same);
  let sg = true; for (let i = 33; i < 400; i++) { if (S.s[i] > 0 && !(S.rp[i] < 0 && S.rm[i] > 0)) sg = false; if (S.s[i] < 0 && !(S.rp[i] > 0 && S.rm[i] < 0)) sg = false; } ok('nishaan sahi', sg);
  const z = signals(Float64Array.from([0, 25, 30, 10, 60, -60, NaN, 40]), 25); ok('entered: 25 par 1, dobara 60 par 1, −60 par −1, NaN ke baad 0', z.join() === '0,1,0,0,1,-1,0,0');
} else if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const { judge } = await import('../grid-30/run.mjs'), sym = argv.find((a) => SYMS[a]) || 'XAUUSD', S = SYMS[sym], B = clean(sym), t0 = Date.now(), out = { sym, from: new Date(B.t[0]).toISOString().slice(0, 10), to: new Date(B.t[B.n - 1]).toISOString().slice(0, 10), m1: B.n, nakli: B.removed, spread: S.spread, stress: S.stress, split: new Date(S.split).toISOString().slice(0, 10), A: {}, B: [] };
  console.log(`${sym} ${out.from} → ${out.to} · M1 ${B.n} (nakli ${B.removed} hatayi)`);
  for (const [name, tf] of TFS) {
    const K = mk(B, tf), cache = new Map(), sig = (rl, n, lv) => { const k = rl + '/' + n; if (!cache.has(k)) cache.set(k, sddSeries(K.H.c, rl, n)); const q = k + '/' + lv; if (!cache.has(q)) cache.set(q, signals(cache.get(k).s, lv)); return cache.get(q); };
    sig(14, 20, 25); out.A[name] = eventStudy(K.H, K.A, cache.get('14/20'), S.split); out.A[name].candles = K.H.n;
    for (const lv of LV) { const a = out.A[name][lv], q = a.hz[20]; console.log(`A ${name} ±${lv}: n ${q.n} · palta ${q.palta}% (aam ${q.aam}%) · extra ${q.extra} ATR [${q.lo}, ${q.hi}] · 2 hisse ${q.is} / ${q.oos} · BUY ${a.buy.extra} SELL ${a.sell.extra} · control ${a.control.extra} [${a.control.lo}, ${a.control.hi}] n ${a.control.n}`); }
    for (const lv of LV) for (const tp of [1.5, 3]) for (const mode of ['sab', 'trend', 'ulta']) {
      const go = (P, o) => metrics(simulate(B, S, strat(resample(B, tf), K.A, K.E, sig(Math.round(P.rl), Math.round(P.n), lv), { sl: P.sl, tp: P.tp, mode }), o), S), P0 = { rl: 14, n: 20, sl: 1.5, tp }, m = go(P0), { months, ...M } = m, rec = { tf: name, lv, tp, mode, main: M };
      if (mode !== 'ulta') { const st = go(P0, { spread: S.stress }), z = go(P0, { spread: 0 }), nb = []; for (const k of ['rl', 'n', 'sl', 'tp']) for (const f of [0.75, 1.25]) nb.push({ k, v: P0[k] * f, net: go({ ...P0, [k]: P0[k] * f }).net }); const plus = Math.round(100 * nb.filter((q) => q.net > 0).length / nb.length), J = judge(m, st, { plus }); Object.assign(rec, { stress: st.net, spread0: z.net, nb, plus, score: J.score, grade: J.grade, checks: J.checks.map((c) => c[1]) }); }
      out.B.push(rec); console.log(`B ${name} ±${lv} TP${tp} ${mode.padEnd(5)}: net $${m.net} (${m.is} / ${m.oos}) DD $${m.maxDD} PF ${m.pf} · ${m.trades} trade win ${m.winPct}%` + (rec.grade ? ` · ×2 spread ${rec.stress} · spread0 ${rec.spread0} · padosi ${rec.plus}% · ${rec.grade} ${rec.score}/6` : ' (control)'));
    }
  }
  writeFileSync(join(here, `results-${sym}.json`), JSON.stringify(out, null, 1)); console.log(((Date.now() - t0) / 1000).toFixed(0) + 's');
}
