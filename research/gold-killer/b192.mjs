// Lab test 22 (Idea Bank 30 Dec 2026 17:13): B192 / B51 CSCV PBO — B165 D1 pathaar (9 cell) + v1.13 ki imaandari,
// saath me B193 zetaStar + SRline, B71 uwDays + uwShufP, B191 foldQ. KOI NAYA TRADING NIYAM NAHI (sirf naap).
// Sawaal: test 20 me D1 ke 9 padosi cell me se 6 saal par 8 / 9 behtar dikhe. Kya ye "pathaar" sach hai, ya saare cell ek hi
// achhe daur ko pakad rahe (Fonseca 2026: sapaat pathaar par bhi PBO 0.93)? Aur kya D1 ka fayda "kam poonch bechna" hai?
// Niyam TEST SE PEHLE tay (IDEAS B192 / B51 / B193 / B71 + PLAN-STATUS "Agla kadam" 29 Dec 17:13 → 30 Dec 11:13; data dekhe bina):
//  STRATEGY N = 10: v1.13 baseline + D1 'now' ke 9 cell (dmax {12,15,18}% x cut {0.6,0.7,0.8}, eps 1.5%) — test 20 jaise, engine same.
//  DIN-WISE P/L: MTM — engine ka `eqDay` naap (har UTC din ke aakhri ghante ka cum P/L incl. khula float), din ka farak = din ka P/L.
//    (Pehla run realized basket-close P/L se tha: Exness par float DD chhup gaya (uwDays 0) — isliye 6 saal dekhe BINA MTM par badla.)
//    6 saal Dukascopy (har saal $10k alag run, test 19–21 jaisa) ke din jod ke ek T x 10 matrix; apna spread aur $0.26 ALAG matrix.
//    Exness 101 din alag matrix (chhota — sirf jaankari).
//  CSCV (Bailey-Borwein-López de Prado-Zhu): T din ko S = 16 lagaatar barabar block me; saare C(16,8) = 12,870 IS/OOS jode.
//    Metric (mukhya) = din-wise Sharpe (ausat / std, din jinme koi P/L nahi wo 0). Doosra metric = net (sum) — sirf jaankari.
//    Har jode me IS ka best n* → OOS me rank r (1 = sabse bura .. N = sabse achha), w = r / (N + 1), logit = ln(w / (1 - w));
//    PBO = P(logit <= 0). Saath me: P(OOS me n* ka Sharpe < v1.13 ka OOS Sharpe) aur IS-best kaun kitni baar chuna gaya.
//  PADHAAI (pehle se tay): PBO < 0.2 (dono spread) = pathaar ka chunaav imaandar → B165 ⭐⭐⭐⭐ ki ek shart theek (baaki: test 20 Exness
//    pathaar 3 / 9 — wo ab bhi FAIL, isliye ⭐⭐⭐⭐ abhi nahi). PBO > 0.5 = "achha daur", pathaar par bharosa nahi.
//    ZAROORI DHYAN: 9 cell bahut milte-julte (ek hi niyam) → PBO cell ke beech ka chunaav naapta; v1.13 vs D1 ka sawaal alag column
//    "P(OOS n* < v1.13)" se. Isme > 0.5 = D1 parivaar ka OOS fayda saabit nahi.
//  B193 zetaStar (ranked amplitude skew): x = (r - ausat) / RMS; |x| ke bade se chhote kram me jod S_k = sum_{j<=k} x_(j);
//    raw = (1 / n^2) sum_k S_k; scale c tay kiya halki-skew simulation se taaki zeta* ≈ 1.273 x skew (paper ka halki non-normal roop)
//    → sign / tulna mazboot, absolute number andaaza. Din-wise (sirf P/L wale din nahi, saare din) aur basket-wise dono.
//    SRline = saalana SR (din-wise x sqrt 252) - (1/3 - zeta*/4). Padhaai: variant SRline > v1.13 AUR zeta* kam manfi = poonch ke
//    hisaab se behtar; sirf net zyada par zeta* aur manfi = zyada poonch bechi. Bootstrap band: 1,000 din-resample (seed 1931), P5–P95.
//  B71: uwDays = din-wise cum P/L ka sabse lamba "peak ke neeche" daur (din); uwShufP = basket P/L kram 2,000 baar shuffle (seed 1711),
//    kitne shuffle ka max DD >= asli max DD (basket-kram, $). Chhota p (< 0.05) = asli DD kram ki wajah se (daur / clustering) bada.
//  B191 foldQ: UTC quarter-wise basket P/L jod, variant > v1.13 (barabar chhodo).
// Usage: node b192.mjs  (~6-10 min)
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const CELLS = []; for (const dmax of [0.12, 0.15, 0.18]) for (const cut of [0.6, 0.7, 0.8]) CELLS.push([`D1 dm${Math.round(dmax * 100)} c${cut}`, { dm: { dmax, eps: 0.015, cut, mode: 'now', waitD: 7 } }]);
const STRATS = [['v1.13 baseline', {}], ...CELLS].map(([n, v]) => [n, { ...v, eqDay: true }]);
const CENTER = 'D1 dm15 c0.7';
const NAMES = STRATS.map(s => s[0]);

const daysOf = M => { const s = new Set(); for (let i = 0; i < M.n; i++) s.add(Math.floor(M.t[i] / 86400)); return [...s].sort((a, b) => a - b); };
// din-wise matrix: rows = din, cols = strategy
function dayRowsMTM(M, runs) { const days = daysOf(M), X = days.map(() => new Float64Array(runs.length));
  runs.forEach((r, j) => { let prev = 0, cur = 0; days.forEach((d, k) => { if (r.EQD.has(d)) cur = r.EQD.get(d); X[k][j] = cur - prev; prev = cur; }); });
  return X; }
function dayRows(M, baskList) { const days = daysOf(M), idx = new Map(days.map((d, k) => [d, k])), X = days.map(() => new Float64Array(baskList.length));
  baskList.forEach((bks, j) => { for (const b of bks) { const k = idx.get(Math.floor(b.t / 86400)); if (k !== undefined) X[k][j] += b.pl; else X[X.length - 1][j] += b.pl; } });
  return X; }

const mean = a => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)); };
const sharpe = a => { const s = sd(a); return s > 0 ? mean(a) / s : 0; };

// ---- CSCV
function combos(n, k) { const out = []; const c = []; (function rec(s) { if (c.length === k) { out.push([...c]); return; } for (let i = s; i < n; i++) { c.push(i); rec(i + 1); c.pop(); } })(0); return out; }
function cscv(X, S = 16, metric = 'sharpe') {
  const T = X.length, N = X[0].length, L = Math.floor(T / S), blocks = [];
  for (let s = 0; s < S; s++) blocks.push([s * L, s === S - 1 ? T : (s + 1) * L]);
  const perf = rows => { const out = new Float64Array(N); for (let j = 0; j < N; j++) { const a = rows.map(r => r[j]); out[j] = metric === 'sharpe' ? sharpe(a) : a.reduce((x, y) => x + y, 0); } return out; };
  const rowsOf = bs => { const r = []; for (const b of bs) for (let t = blocks[b][0]; t < blocks[b][1]; t++) r.push(X[t]); return r; };
  // block-wise sufficient stats se tez: har block ke liye sum aur sumsq
  const bs = blocks.map(([a, b]) => { const s1 = new Float64Array(N), s2 = new Float64Array(N); for (let t = a; t < b; t++) for (let j = 0; j < N; j++) { s1[j] += X[t][j]; s2[j] += X[t][j] ** 2; } return { s1, s2, n: b - a }; });
  const fast = sel => { const s1 = new Float64Array(N), s2 = new Float64Array(N); let n = 0; for (const b of sel) { n += bs[b].n; for (let j = 0; j < N; j++) { s1[j] += bs[b].s1[j]; s2[j] += bs[b].s2[j]; } }
    const out = new Float64Array(N); for (let j = 0; j < N; j++) { if (metric !== 'sharpe') { out[j] = s1[j]; continue; } const m = s1[j] / n, v = (s2[j] - n * m * m) / Math.max(1, n - 1); out[j] = v > 0 ? m / Math.sqrt(v) : 0; } return out; };
  void perf; void rowsOf;
  const all = combos(S, S / 2); let below = 0, loseBase = 0; const pickN = new Array(N).fill(0), logits = [], deg = [];
  for (const c of all) { const set = new Set(c), oos = []; for (let s = 0; s < S; s++) if (!set.has(s)) oos.push(s);
    const pi = fast(c), po = fast(oos); let best = 0; for (let j = 1; j < N; j++) if (pi[j] > pi[best]) best = j; pickN[best]++;
    let r = 1; for (let j = 0; j < N; j++) if (j !== best) { if (po[j] < po[best]) r++; else if (po[j] === po[best]) r += 0.5; }   // 1 = sabse bura, barabar = aadha (mid-rank)
    const w = r / (N + 1), lg = Math.log(w / (1 - w)); logits.push(lg); if (lg <= 0) below++;
    if (best !== 0 && po[best] < po[0]) loseBase++; if (best === 0) { /* v1.13 hi IS-best: base se haar nahi */ }
    deg.push([pi[best], po[best]]); }
  const sl = (() => { const xs = deg.map(d => d[0]), ys = deg.map(d => d[1]), mx = mean(xs), my = mean(ys); let a = 0, b = 0; for (let i = 0; i < xs.length; i++) { a += (xs[i] - mx) * (ys[i] - my); b += (xs[i] - mx) ** 2; } return b > 0 ? a / b : 0; })();
  return { T, S, L, combos: all.length, PBO: +(below / all.length).toFixed(3), pLoseVsV113: +(loseBase / all.length).toFixed(3), medianLogit: +[...logits].sort((a, b) => a - b)[Math.floor(logits.length / 2)].toFixed(2),
    degSlope: +sl.toFixed(2), isBestOOSmean: +mean(deg.map(d => d[1])).toFixed(4), picked: Object.fromEntries(NAMES.map((n, j) => [n, pickN[j]]).filter(x => x[1] > 0)) };
}

// ---- B193 zeta*
function zetaRaw(r) { const n = r.length; if (n < 3) return 0; const m = mean(r), rms = Math.sqrt(r.reduce((x, y) => x + (y - m) ** 2, 0) / n); if (!(rms > 0)) return 0;
  const x = r.map(v => (v - m) / rms).sort((a, b) => Math.abs(b) - Math.abs(a)); let S = 0, A = 0; for (const v of x) { S += v; A += S; } return A / (n * n); }
const skewOf = r => { const n = r.length, m = mean(r), s2 = r.reduce((x, y) => x + (y - m) ** 2, 0) / n; return r.reduce((x, y) => x + (y - m) ** 3, 0) / n / Math.pow(s2, 1.5); };
const ZC = (() => { // calibration: x = z + a (z^2 - 1), a chhota → halki skew; c = 1.273 * skew / raw
  const r = rng(1930), g = () => { let u = 0, v = 0; while (u === 0) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const cs = []; for (const a of [-0.06, -0.04, 0.04, 0.06]) { const xs = []; for (let i = 0; i < 200000; i++) { const z = g(); xs.push(z + a * (z * z - 1)); } cs.push(1.273 * skewOf(xs) / zetaRaw(xs)); }
  return mean(cs); })();
const zeta = r => ZC * zetaRaw(r);
function zetaCard(days, bks) { const z = zeta(days), sr = sharpe(days) * Math.sqrt(252), line = 1 / 3 - z / 4;
  const r = rng(1931), zs = [], srl = []; for (let k = 0; k < 1000; k++) { const s = []; for (let i = 0; i < days.length; i++) s.push(days[Math.floor(r() * days.length)]); const zz = zeta(s); zs.push(zz); srl.push(sharpe(s) * Math.sqrt(252) - (1 / 3 - zz / 4)); }
  const q = (a, p) => [...a].sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
  return { zetaDay: +z.toFixed(2), zetaDayP5P95: [+q(zs, 0.05).toFixed(2), +q(zs, 0.95).toFixed(2)], skewDay: +skewOf(days).toFixed(2), SRann: +sr.toFixed(2), SRline: +(sr - line).toFixed(2), SRlineP5P95: [+q(srl, 0.05).toFixed(2), +q(srl, 0.95).toFixed(2)], zetaBasket: +zeta(bks.map(b => b.pl)).toFixed(2) }; }

// ---- B71
function uwDays(days) { let c = 0, pk = 0, run = 0, best = 0; for (const v of days) { c += v; if (c >= pk) { pk = c; run = 0; } else { run++; if (run > best) best = run; } } return best; }
const ddOf = pls => { let c = 0, pk = 0, dd = 0; for (const v of pls) { c += v; if (c > pk) pk = c; if (pk - c > dd) dd = pk - c; } return dd; };
function uwShuf(pls, n = 2000, seed = 1711) { const r = rng(seed), act = ddOf(pls); let ge = 0; const p = [...pls];
  for (let k = 0; k < n; k++) { for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } if (ddOf(p) >= act) ge++; }
  return { ddSeq: Math.round(act), uwShufP: +(ge / n).toFixed(3) }; }

// ---- B191
const qKey = t => { const d = new Date(t * 1000); return d.getUTCFullYear() + 'Q' + (1 + Math.floor(d.getUTCMonth() / 3)); };
const qSums = bks => { const m = new Map(); for (const b of bks) m.set(qKey(b.t), (m.get(qKey(b.t)) || 0) + b.pl); return m; };
function foldRate(base, v) { const A = qSums(base), B = qSums(v), ks = new Set([...A.keys(), ...B.keys()]); let w = 0, n = 0;
  for (const k of ks) { const a = A.get(k) || 0, b = B.get(k) || 0; if (Math.abs(a - b) < 0.5) continue; n++; if (b > a) w++; } return { won: w, of: n }; }

function report(tag, X, bk) {
  const cols = NAMES.map((_, j) => X.map(r => r[j]));
  console.log(`--- ${tag}: din ${X.length}`);
  NAMES.forEach((n, j) => console.log(tag, n.padEnd(16), 'net', Math.round(cols[j].reduce((a, b) => a + b, 0)), 'dinSR', sharpe(cols[j]).toFixed(4),
    '| B193', JSON.stringify(zetaCard(cols[j], bk[j])), '| B71 uwDays', uwDays(cols[j]), JSON.stringify(uwShuf(bk[j].map(b => b.pl))), '| foldQ', JSON.stringify(foldRate(bk[0], bk[j]))));
  for (const S of [16, 8]) for (const m of ['sharpe', 'net']) console.log(tag, `CSCV S${S} ${m}`, JSON.stringify(cscv(X, S, m)));
  // sirf 9 D1 cell ke beech (v1.13 bahar)
  const X9 = X.map(r => r.slice(1)); const c9 = cscv(X9, 16, 'sharpe'); delete c9.picked; delete c9.pLoseVsV113; console.log(tag, 'CSCV S16 sharpe (sirf 9 D1 cell)', JSON.stringify(c9));
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const t0 = Date.now();
  console.log('zeta* scale c =', ZC.toFixed(3));
  { // self-check: normal par zeta ~0, manfi skew par manfi
    const r = rng(5), g = () => { let u = 0; while (u === 0) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
    const nz = [], ng = []; for (let i = 0; i < 50000; i++) { const z = g(); nz.push(z); ng.push((r() < 0.05 ? -5 : 0.25) + 0.1 * z); }
    console.log('selftest zeta normal', zeta(nz).toFixed(3), '| short-vol jaisa (95% +0.25, 5% -5)', zeta(ng).toFixed(2), 'skew', skewOf(ng).toFixed(2)); }
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname);
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]));
  { const rs = STRATS.map(([, v]) => runShield(E, v)); rs.forEach((r, j) => { const f = fmt(r); console.log('EX', NAMES[j].padEnd(16), 'net', f.net, 'maxDD', f.maxDD); });
    report('EX', dayRowsMTM(E, rs), rs.map(r => r.baskets)); }
  const ys = [2021, 2022, 2023, 2024, 2025, 2026], X = { own: [], '0.26': [] }, BK = { own: STRATS.map(() => []), '0.26': STRATS.map(() => []) }, tot = { own: STRATS.map(() => 0), '0.26': STRATS.map(() => 0) };
  for (const y of ys) {
    const K = loadDk([y]), K26 = { ...K, s: K.s.map(() => 0.26) };
    console.log('DUKASCOPY', y, K.n, 'bars', iso(K.t[0]), '->', iso(K.t[K.n - 1]), `(${Math.round((Date.now() - t0) / 1000)}s)`);
    for (const [sp, KK] of [['own', K], ['0.26', K26]]) { const rs = STRATS.map(([, v]) => runShield(KK, v));
      rs.forEach((r, j) => { BK[sp][j].push(...r.baskets); tot[sp][j] += fmt(r).net; }); X[sp].push(...dayRowsMTM(KK, rs)); }
  }
  for (const sp of ['own', '0.26']) { console.log(`=== 6 SAAL ${sp}: kul net`, JSON.stringify(Object.fromEntries(NAMES.map((n, j) => [n, Math.round(tot[sp][j])])))); report('6Y-' + sp, X[sp], BK[sp]); }
  console.log('done', Math.round((Date.now() - t0) / 1000), 's');
}
