// EMA DAILY — niyam README.md me (6 mahine ka data kholne se pehle likhe).
// node research/ema-daily/bt.mjs --selftest | --train | --exam     (train.json → exam.json)
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadBars, resample, ema, atr, isFake, MIN, DAY } from '../grid-30/engine.mjs';
import { rollovers, datasets, run as run1, prep as prep1 } from '../ema-9-21-50/bt.mjs';

const here = dirname(fileURLToPath(import.meta.url)), ROOT = join(here, '../..'), U = s => Date.parse(s + 'T00:00:00Z');
const r2 = x => Math.round(x * 100) / 100, F64 = a => Float64Array.from(a);
export const CUT = U('2026-07-01'); // isse pehle = seekhna, iske baad = pareeksha
export const plain = R => ({ n: R.n, t: F64(R.t), o: F64(R.o), h: F64(R.h), l: F64(R.l), c: F64(R.c) });
export const COST = {
  USOIL: { uv: 10, spread: 0.014, swL: 0, swS: -0.449, triple: 5, days: 5 }, XAUUSD: { uv: 1, spread: 0.20, swL: 0, swS: 0, triple: 3, days: 5 },
  BTCUSD: { uv: 0.01, spread: 18, swL: 0, swS: 0, triple: 5, days: 7 },
  EURUSD: { uv: 1000, spread: 0.00012, swL: 0, swS: 0, triple: 3, days: 5 }, GBPUSD: { uv: 1000, spread: 0.00015, swL: 0, swS: 0, triple: 3, days: 5 },
};
export function loadM1(sym) { // data/dukascopy-m1: sec,o,h,l,c
  const T = [], O = [], H = [], L = [], C = []; let prev = NaN;
  for (const s of gunzipSync(readFileSync(join(ROOT, `data/dukascopy-m1/${sym}_M1.csv.gz`))).toString().split('\n')) {
    const p = s.split(','); if (p.length < 5 || !Number.isFinite(+p[0]) || p[0] === '') continue;
    const [t, o, h, l, c] = [+p[0] * 1000, +p[1], +p[2], +p[3], +p[4]]; if (h === l && o === c && c === prev) continue;
    T.push(t); O.push(o); H.push(h); L.push(l); C.push(c); prev = c;
  }
  return clean(T, O, H, L, C);
}
export function clean(T, O, H, L, C) { let w = 0; for (let i = 0; i < T.length; i++) { if (i + 1 < T.length && isFake(T[i], H[i], L[i], T[i + 1])) continue; T[w] = T[i]; O[w] = O[i]; H[w] = H[i]; L[w] = L[i]; C[w] = C[i]; w++; } return { n: w, t: F64(T.slice(0, w)), o: F64(O.slice(0, w)), h: F64(H.slice(0, w)), l: F64(L.slice(0, w)), c: F64(C.slice(0, w)) }; }
const before = (B, t) => { let n = B.n; while (n > 0 && B.t[n - 1] >= t) n--; return { n, t: B.t.slice(0, n), o: B.o.slice(0, n), h: B.h.slice(0, n), l: B.l.slice(0, n), c: B.c.slice(0, n) }; };
export const trainData = { USOIL: () => before(loadBars('USOIL'), CUT), XAUUSD: () => before(loadBars('XAUUSD'), CUT), BTCUSD: () => before(datasets().find(d => d.id === 'BTC').B, CUT), EURUSD: () => before(loadM1('EURUSD'), CUT), GBPUSD: () => before(loadM1('GBPUSD'), CUT) };

// ---------- line ke prakaar ----------
export const MA = {
  EMA: (c, n) => ema(c, n),
  DEMA: (c, n) => { const a = ema(c, n), b = rawEma(rawEma(c, n), n), e = rawEma(c, n); return F64(c.map((_, i) => isNaN(a[i]) ? NaN : 2 * e[i] - b[i])); },
  ZLEMA: (c, n) => { const g = Math.floor((n - 1) / 2), x = F64(c.map((v, i) => i >= g ? 2 * v - c[i - g] : v)); return ema(x, n); },
};
function rawEma(v, n) { const r = new Float64Array(v.length), k = 2 / (n + 1); let e = NaN; for (let i = 0; i < v.length; i++) { e = isNaN(e) ? v[i] : e + k * (v[i] - e); r[i] = e; } return r; }
export function htfSide(H, ms, B, mins) { const G = resample(B, mins), e = ema(F64(G.c), 50), s = new Int8Array(H.n), gms = mins * MIN; let j = -1; for (let i = 0; i < H.n; i++) { const ct = H.t[i] + ms; while (j + 1 < G.n && G.t[j + 1] + gms <= ct) j++; s[i] = j >= 0 && !isNaN(e[j]) ? Math.sign(G.c[j] - e[j]) : 0; } return s; }

export const SETS = [[9, 11, 21], [5, 8, 13], [5, 13, 50], [8, 13, 21], [8, 21, 50], [9, 21, 50], [9, 21, 200], [12, 26, 50], [13, 34, 89], [20, 50, 200]];
export const TFS = [5, 15, 30, 60], HTF = { 5: 60, 15: 240, 30: 240, 60: 1440, 240: 1440 }, RULES = ['2', '3A', '3B'], TYPES = ['EMA', 'DEMA', 'ZLEMA'];
export const EXITS = [{ id: 'TP1:1', sl: 1.5, tp: 1.5 }, { id: 'TP1:1.5', sl: 1.5, tp: 2.25 }, { id: 'TP1:2', sl: 1.5, tp: 3 }, { id: 'CROSS', sl: 2, x: true }, { id: 'TRAIL', sl: 2, tr: 2 }];

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function signals({ a, b, d, c, n }, rule) { // +1 / −1 candle band par; x = 9/21 jaisa ulta cross
  const sig = new Int8Array(n), x = new Int8Array(n);
  for (let i = 1; i < n; i++) {
    if (isNaN(d[i - 1]) || isNaN(b[i - 1])) continue;
    const up = a[i] > b[i] && !(a[i - 1] > b[i - 1]), dn = a[i] < b[i] && !(a[i - 1] < b[i - 1]); x[i] = up ? 1 : dn ? -1 : 0;
    if (rule === '2') sig[i] = x[i];
    else if (rule === '3A') sig[i] = up && c[i] > d[i] ? 1 : dn && c[i] < d[i] ? -1 : 0;
    else { const bu = k => a[k] > b[k] && b[k] > d[k], be = k => a[k] < b[k] && b[k] < d[k]; sig[i] = bu(i) && !bu(i - 1) ? 1 : be(i) && !be(i - 1) ? -1 : 0; }
  }
  return { sig, x };
}
// engine: bt.mjs (28 Dec) jaisa, sirf SL / TP / trail ka guna khula. bhaav = bid, ek candle me SL + TP = SL, gap par open bhaav.
export function run(H, S, A, side, E, C, { spread = C.spread, seed = 0, ms, from = -Infinity } = {}) {
  const s = spread, uv = C.uv, R = seed ? rng(seed) : null, T = []; let p = null; const half = ms / 2;
  const shut = (px, t, why) => { const sw = C.swL || C.swS ? rollovers(p.t0, t, C.triple) * (p.dir === 1 ? C.swL : C.swS) : 0; T.push({ dir: p.dir, t0: p.t0, t1: t, e: p.e, x: px, sl: p.sl0, tp: p.tp, pnl: (p.dir === 1 ? px - p.e : p.e - px) * uv + sw, why, i: p.i }); p = null; };
  for (let i = 1; i < H.n; i++) {
    const o = H.o[i], h = H.h[i], l = H.l[i];
    if (p) {
      if (p.dir === 1) { if (o <= p.sl) shut(o, H.t[i], 'SL'); else if (l <= p.sl) shut(p.sl, H.t[i] + half, 'SL'); else if (p.tp != null && h >= p.tp) shut(Math.max(o, p.tp), H.t[i] + half, 'TP'); }
      else { if (o + s >= p.sl) shut(o + s, H.t[i], 'SL'); else if (h + s >= p.sl) shut(p.sl, H.t[i] + half, 'SL'); else if (p.tp != null && l + s <= p.tp) shut(Math.min(o + s, p.tp), H.t[i] + half, 'TP'); }
    }
    if (i + 1 >= H.n || isNaN(A[i])) continue;
    if (p && E.tr) { if (p.dir === 1) { p.best = Math.max(p.best, h); p.sl = Math.max(p.sl, p.best - E.tr * A[i]); } else { p.best = Math.min(p.best, l + s); p.sl = Math.min(p.sl, p.best + E.tr * A[i]); } }
    const no = H.o[i + 1], t1 = H.t[i + 1];
    if (p && E.x && S.x[i]) shut(p.dir === 1 ? no : no + s, t1, 'X');
    if (!p && S.sig[i] && t1 >= from && (!side || side[i] === S.sig[i])) {
      const dir = R ? (R() < 0.5 ? 1 : -1) : S.sig[i], e = dir === 1 ? no + s : no;
      p = { dir, e, t0: t1, i, sl: e - dir * E.sl * A[i], tp: E.tp ? e + dir * E.tp * A[i] : null, best: dir === 1 ? no : no + s }; p.sl0 = p.sl;
    }
  }
  if (p) shut(p.dir === 1 ? H.c[H.n - 1] : H.c[H.n - 1] + s, H.t[H.n - 1], 'END');
  return T;
}
export function stats(T, t0, t1, days = 5) {
  let eq = 0, pk = 0, dd = 0, gp = 0, gl = 0, w = 0; const P = [0, 0, 0], third = (t1 - t0) / 3;
  for (const x of T) { eq += x.pnl; if (eq > pk) pk = eq; if (pk - eq > dd) dd = pk - eq; if (x.pnl > 0) { gp += x.pnl; w++; } else gl -= x.pnl; P[Math.min(2, Math.floor((x.t0 - t0) / third))] += x.pnl; }
  return { n: T.length, perDay: r2(T.length / ((t1 - t0) / DAY * days / 7)), win: T.length ? r2(100 * w / T.length) : 0, net: r2(eq), dd: r2(dd), pf: gl ? r2(gp / gl) : null, parts: P.map(r2) };
}
export function delay(H, S, T, A, s) { // pichhle ulte cross ke baad ke sabse achhe bhaav se entry tak
  const m = [], a = [];
  for (const x of T) { let j = x.i, best = x.dir === 1 ? Infinity : -Infinity, at = x.i, seen = false; for (; j >= 0; j--) { if (x.dir === 1 ? H.l[j] < best : H.h[j] > best) { best = x.dir === 1 ? H.l[j] : H.h[j]; at = j; } if (j < x.i && S.x[j] === -x.dir) { seen = true; break; } if (x.i - j > 500) break; } if (!seen) continue; m.push((x.t0 - H.t[at]) / MIN); a.push(Math.abs((x.dir === 1 ? x.e - s : x.e) - best) / A[x.i]); }
  const q = v => { v.sort((x, y) => x - y); return v.length ? r2(v[Math.floor(v.length / 2)]) : null; }; return { min: q(m), atr: q(a) };
}
export function* cells(B, C) {
  for (const tf of TFS) {
    const H = plain(resample(B, tf)), A = atr(H, 14), side = htfSide(H, tf * MIN, B, HTF[tf]);
    for (const type of TYPES) { const memo = {}, m = n => memo[n] || (memo[n] = MA[type](H.c, n));
      for (const set of SETS) for (const rule of RULES) { const S = signals({ a: m(set[0]), b: m(set[1]), d: m(set[2]), c: H.c, n: H.n }, rule);
        for (const E of EXITS) for (const f of ['none', 'htf']) yield { id: `${tf}m ${type} ${set.join('/')} ${rule} ${E.id} ${f}`, tf, type, set, rule, E, f, H, A, S, side: f === 'htf' ? side : null }; } }
  }
}
export const N = TFS.length * TYPES.length * SETS.length * RULES.length * EXITS.length * 2;

function judge(c, C, o, t0, t1, seeds = 20) { const go = q => stats(run(c.H, c.S, c.A, c.side, c.E, C, { ms: c.tf * MIN, ...o, ...q }), t0, t1, C.days); return { dbl: go({ spread: C.spread * 2 }), beat: (net => { let b = 0; for (let k = 1; k <= seeds; k++) if (net > go({ seed: 7000 + k }).net) b++; return b; })(go({}).net) }; }

if (process.argv.includes('--train')) {
  const out = { made: new Date().toISOString(), cut: '2026-07-01', settings: N, syms: {} };
  for (const sym of Object.keys(COST)) {
    const C = COST[sym], B = trainData[sym](), t0 = B.t[0], t1 = B.t[B.n - 1]; let inFreq = 0, plus = 0; const good = [], freq = [];
    for (const c of cells(B, C)) {
      const m = stats(run(c.H, c.S, c.A, c.side, c.E, C, { ms: c.tf * MIN }), t0, t1, C.days); if (m.perDay < 1 || m.perDay > 2.5) continue;
      inFreq++; if (m.net > 0) plus++; const row = { id: c.id, ...m, ratio: r2(m.net / Math.max(m.dd, 1)) };
      if (m.net > 0 && m.parts.every(x => x > 0)) { const j = judge(c, C, {}, t0, t1); row.dbl = j.dbl.net; row.beat = j.beat; row.ok = j.dbl.net > 0 && j.beat >= 18; if (row.ok) good.push(row); }
      freq.push(row);
    }
    good.sort((a, b) => b.ratio - a.ratio); freq.sort((a, b) => b.ratio - a.ratio);
    out.syms[sym] = { from: new Date(t0).toISOString().slice(0, 10), to: new Date(t1).toISOString().slice(0, 10), inFreq, plus, good: good.length, pick: good[0] || null, bestOnlyInfo: good[0] ? null : freq[0], top: (good.length ? good : freq).slice(0, 12), goodIds: good.map(g => g.id), freqIds: freq.map(g => [g.id, g.net]) };
    console.log(sym, out.syms[sym].from, out.syms[sym].to, { inFreq, plus, good: good.length }); console.table(out.syms[sym].top.slice(0, 6).map(({ parts, ...x }) => x));
  }
  writeFileSync(join(here, 'train.json'), JSON.stringify(out, null, 1));
}
if (process.argv.includes('--exam')) {
  const tr = JSON.parse(readFileSync(join(here, 'train.json'))), out = { made: new Date().toISOString(), syms: {} };
  for (const sym of Object.keys(COST)) {
    const C = COST[sym], B = loadM1(sym), t1 = B.t[B.n - 1], K = tr.syms[sym], goodSet = new Set(K.goodIds), trainNet = new Map(K.freqIds); let pick = null; const freq = [];
    const want = (K.pick || K.bestOnlyInfo).id; let gN = 0, gPlus = 0, fN = 0, fPlus = 0, tp = 0, tpPlus = 0;
    for (const c of cells(B, C)) {
      const T = run(c.H, c.S, c.A, c.side, c.E, C, { ms: c.tf * MIN, from: CUT }), m = stats(T, CUT, t1, C.days);
      if (c.id === want) { const j = judge(c, C, { from: CUT }, CUT, t1); pick = { id: c.id, passedTrain: !!K.pick, ...m, dbl: j.dbl.net, beat: j.beat, delay: delay(c.H, c.S, T, c.A, C.spread) }; pick.verdict = m.net > 0 && j.dbl.net > 0 && m.pf >= 1.15 && j.beat >= 18 ? 'PASS' : m.net > 0 && j.dbl.net > 0 ? 'WATCH' : 'FAIL'; }
      if (goodSet.has(c.id)) { gN++; if (m.net > 0) gPlus++; }
      if (trainNet.has(c.id)) { fN++; if (m.net > 0) fPlus++; if (trainNet.get(c.id) > 0) { tp++; if (m.net > 0) tpPlus++; } }
      if (m.perDay >= 1 && m.perDay <= 2.5) freq.push({ id: c.id, ...m, ratio: r2(m.net / Math.max(m.dd, 1)), trainNet: trainNet.get(c.id) ?? null, delay: null, _c: c, _T: T });
    }
    freq.sort((a, b) => b.net - a.net); const byWin = freq.filter(x => x.net > 0).sort((a, b) => b.win - a.win)[0];
    for (const x of freq.slice(0, 8)) { x.delay = delay(x._c.H, x._c.S, x._T, x._c.A, C.spread); const j = judge(x._c, C, { from: CUT }, CUT, t1); x.dbl = j.dbl.net; x.beat = j.beat; }
    const strip = x => { if (!x) return null; const { _c, _T, ...k } = x; return k; };
    out.syms[sym] = { from: '2026-07-01', to: new Date(t1).toISOString().slice(0, 10), pick, trainGood: { n: gN, plus: gPlus }, trainPlusInFreq: { n: tp, plus: tpPlus }, allFreqFromTrain: { n: fN, plus: fPlus }, in1to2: freq.length, in1to2Plus: freq.filter(x => x.net > 0).length, hindsight: freq.slice(0, 8).map(strip), hindsightWin: strip(byWin) };
    console.log('\n' + sym, out.syms[sym].to, JSON.stringify({ ...out.syms[sym], hindsight: undefined, hindsightWin: undefined })); console.table(out.syms[sym].hindsight.map(({ parts, delay: d, ...x }) => ({ ...x, dMin: d.min, dAtr: d.atr })));
  }
  writeFileSync(join(here, 'exam.json'), JSON.stringify(out, null, 1));
}
if (process.argv.includes('--selftest')) {
  let bad = 0; const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) bad++; };
  // 1) 28 Dec wale engine se milaan: US OIL 4h 9/21/50 3A TP1:2
  const D = datasets().find(d => d.id === 'OIL-13Y'), H = plain(resample(D.B, 240)), A = atr(H, 14), C = COST.USOIL;
  const T = run(H, signals({ a: ema(H.c, 9), b: ema(H.c, 21), d: ema(H.c, 50), c: H.c, n: H.n }, '3A'), A, null, EXITS[2], C, { ms: 240 * MIN }), net = r2(T.reduce((a, x) => a + x.pnl, 0));
  ok(T.length === 549 && Math.abs(net - 1182.44) < 0.02, `4h US OIL 549 trade +1182.44 (mila ${T.length}, ${net})`);
  for (const [r1, rr, ex, E] of [['E2', '2', 'XSL', EXITS[3]], ['E3B', '3B', 'TRAIL', EXITS[4]], ['E3A', '3A', 'XSL', EXITS[3]]]) { const o = run1(H, prep1(H), new Int8Array(H.n), { rule: r1, exit: ex, filter: 'none', uv: 10, triple: 5, tfMs: 240 * MIN, spread: 0.014, swL: 0, swS: -0.449, seed: 0 }).trades, q = run(H, signals({ a: ema(H.c, 9), b: ema(H.c, 21), d: ema(H.c, 50), c: H.c, n: H.n }, rr), A, null, E, C, { ms: 240 * MIN }), s = v => r2(v.reduce((a, x) => a + x.pnl, 0)); ok(o.length === q.length && s(o) === s(q), `${r1} ${ex}: purana ${o.length} ${s(o)} = naya ${q.length} ${s(q)}`); }
  // 2) lookahead: aage ka data kaato, purane signal same
  for (const type of TYPES) { const n = 3000, c1 = H.c.slice(0, n), c2 = H.c.slice(0, n - 400), f = c => signals({ a: MA[type](c, 9), b: MA[type](c, 11), d: MA[type](c, 21), c, n: c.length }, '3A').sig, a = f(c1), b = f(c2); ok(b.every((v, i) => v === a[i]), `${type}: aage ka data kaatne par signal same`); }
  // 3) kam delay: ek-disha chaal me DEMA / ZLEMA line bhaav ke paas
  const up = F64(Array.from({ length: 300 }, (_, i) => 100 + i)), gap = k => up[299] - MA[k](up, 21)[299]; ok(Math.abs(gap('EMA') - 10) < 0.1 && Math.abs(gap('DEMA')) < 0.1 && Math.abs(gap('ZLEMA')) < 0.1, `seedhi chaal me peechhe: EMA ${r2(gap('EMA'))}, DEMA ${r2(gap('DEMA'))}, ZLEMA ${r2(gap('ZLEMA'))}`);
  ok(before(loadM1('XAUUSD'), CUT).t.at(-1) < CUT, 'train me 1 Jul 2026 ke baad kuch nahi'); console.log('settings', N, bad ? 'KUCH FAIL' : 'Sab PASS'); process.exit(bad ? 1 : 0);
}
