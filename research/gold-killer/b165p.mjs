// Lab test 20 (Idea Bank 28 Dec 2026 17:13): B165 D1 ko pakka karna — pathaar map + 10-seed random control + D1 + W1 (B153) jod
// + B176 skew-ruin card + B179 run-on / ES-aage card (dono sirf basket list se, koi naya trading niyam nahi).
// Niyam TEST SE PEHLE tay (PLAN-STATUS "Agla kadam" 27 Dec 17:13 → 28 Dec 11:13; data dekhe bina, koi optimize nahi):
//  (1) PATHAAR: D1 'now' (restart turant), eps 1.5% same; dmax {12, 15, 18}% x cut {0.6, 0.7, 0.8} = 9 cell. Beech wala (15% / 0.7) = test 19 ka D1.
//      Cell PASS = Exness (max DD < v1.13 AUR net >= v1.13) + 6 saal apna spread (sabse bura saal-DD < v1.13 AUR kul net >= v1.13)
//      + 6 saal $0.26 (saal-DD < v1.13 AUR net >= v1.13). Pathaar MAZBOOT = 9 me se >= 7 PASS.
//  (2) RANDOM 10 seed (1661..1670): beech wale D1 ke basket-scalar (shuru + L5+) shuffle karke random basket ko (test 19 jaisa, 3 → 10 seed).
//      RANDOM PASS = dono spread me D1 kul net > random ausat AUR D1 saal-DD <= random median, aur apne spread me D1 net >= 8 / 10 seed se zyada.
//  (3) B165 ⭐⭐⭐⭐ = pathaar mazboot + random pass + Exness WF-1 / WF-2 dono me net zyada + DD kam (test 19 me haan) + 2024–26 aadha dono spread me v1.13 se behtar.
//  (4) D1 + W1 (B153: Shukravaar 20:00 UTC par L >= 6 side band) — B153 ⭐⭐⭐ = combo v1.13 ke khilaaf (1) wali teeno shart paas
//      AUR combo D1 se bura nahi (dono spread: net >= D1, saal-DD <= D1).
//  (5) B176 card: 6 saal saari basket (apna / $0.26 alag) → p = jeet basket %, W = ausat jeet, K = ausat haar ÷ W, mu = ausat P/L ÷ W;
//      do-nateeja Markov ruin (+1 ya −K stake, stake = W): $10k se pehle −40% ($6k) ya pehle +100% ($20k); bootstrap ruin (asli basket P/L i.i.d., 4000 raaste).
//  (6) B179 card: basket ka aakhri level lv se — run-on(Lk) = P(lv >= k+3 | lv >= k), k = 5 / 8; ES-aage = Lk tak pahunchi basket ke MAE ka sabse bura 5% ausat ($).
//      (Dhyan: MAE poori basket ka sabse bura float — Lk ke baad ka alag naap engine me nahi; mota roop.)
// Usage: node b165p.mjs  (~6-8 min)
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function shuffled(arr, seed) { const r = rng(seed), p = [...arr]; for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; }
const daysOf = M => { const s = new Set(); for (let i = 0; i < M.n; i++) s.add(Math.floor(M.t[i] / 86400)); return [...s].sort((a, b) => a - b); };
const friMap = days => { const m = new Map(); for (const d of days) if (new Date(d * 86400000).getUTCDay() === 5) m.set(d, 1200); return m; };

const CELLS = []; for (const dmax of [0.12, 0.15, 0.18]) for (const cut of [0.6, 0.7, 0.8]) CELLS.push([`D1 dm${Math.round(dmax * 100)} c${cut}`, { dm: { dmax, eps: 0.015, cut, mode: 'now', waitD: 7 } }]);
const CENTER = 'D1 dm15 c0.7';
const SEEDS = Array.from({ length: 10 }, (_, i) => 1661 + i);
const pick = f => ({ net: f.net, maxDD: f.maxDD, hard: f.hard, blown: f.blown, maxLv: f.maxLv, worstBasket: f.worstBasket, baskets: f.baskets, dmRestart: f.dmRestart, wxCut: f.wxCut });

function runSet(M, from, to) {
  const res = [['v1.13 baseline', runShield(M, {}, from, to)]]; let d1 = null;
  for (const [name, v] of CELLS) { const r = runShield(M, v, from, to); if (name === CENTER) d1 = r; res.push([name, r]); }
  res.push(['D1 + W1 (Fri20 L6+)', runShield(M, { ...CELLS.find(c => c[0] === CENTER)[1], wx: { map: friMap(daysOf(M)), from: 6 } }, from, to)]);
  for (const s of SEEDS) { const idx = shuffled(d1.dmSeq.map((_, j) => j), s), g = (A, k) => (k < idx.length ? A[idx[k]] : 1);
    res.push([`RAND s${s}`, runShield(M, { lsf: k => g(d1.dmSeq, k), lsf5: k => g(d1.dmSeq5, k) }, from, to)]); }
  return res;
}

// ---- B176: do-nateeja Markov ruin (stake units) + bootstrap
function markovRuin(p, K, n, T) {   // state 0..T, +1 w.p. p, -K w.p. 1-p; P(0 pehle) — value iteration (Gauss-Seidel)
  const v = new Float64Array(T + 1); v[0] = 1; v[T] = 0; for (let i = 1; i < T; i++) v[i] = 0.5;
  for (let it = 0; it < 20000; it++) { let ch = 0;
    for (let i = 1; i < T; i++) { const up = Math.min(T, i + 1), dn = Math.max(0, i - K), nv = p * v[up] + (1 - p) * v[dn]; ch = Math.max(ch, Math.abs(nv - v[i])); v[i] = nv; }
    if (ch < 1e-10) break; }
  return v[n];
}
function card176(pls) {
  const win = pls.filter(x => x > 0), loss = pls.filter(x => x <= 0);
  const p = win.length / pls.length, W = win.reduce((a, b) => a + b, 0) / Math.max(1, win.length), Lo = -loss.reduce((a, b) => a + b, 0) / Math.max(1, loss.length);
  const K = Lo / W, mu = pls.reduce((a, b) => a + b, 0) / pls.length / W;
  const n = Math.round(4000 / W), T = Math.round(14000 / W), Kr = Math.max(1, Math.round(K));
  const ruinMarkov = markovRuin(p, Kr, n, T);
  const r = rng(1761); let ruin = 0, done = 0;
  for (let k = 0; k < 4000; k++) { let e = 10000, steps = 0;
    while (e > 6000 && e < 20000 && steps < 200000) { e += pls[Math.floor(r() * pls.length)]; steps++; }
    if (steps < 200000) { done++; if (e <= 6000) ruin++; } }
  return { n: pls.length, p: +p.toFixed(3), W: Math.round(W), K: +K.toFixed(1), mu: +mu.toFixed(3), kelly: +(mu / K).toFixed(4), ruinMarkovPct: +(100 * ruinMarkov).toFixed(1), ruinBootPct: +(100 * ruin / Math.max(1, done)).toFixed(1), worst: Math.round(Math.min(...pls)) };
}
// ---- B179: run-on + ES-aage
const es5 = xs => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), k = Math.max(1, Math.ceil(s.length * 0.05)); return Math.round(s.slice(0, k).reduce((a, b) => a + b, 0) / k); };
function card179(bks) {
  const o = {}; for (const k of [5, 8]) { const at = bks.filter(b => b.lv >= k), on = at.filter(b => b.lv >= k + 3);
    o['L' + k] = { n: at.length, runOnPct: at.length ? +(100 * on.length / at.length).toFixed(1) : null, esAage: es5(at.map(b => b.mae)), hardPct: at.length ? +(100 * at.filter(b => b.why === 'HARD' || b.why === 'BLOWN').length / at.length).toFixed(1) : null }; }
  return o;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const t0 = Date.now();
  // ---- Exness 101 din
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10));
  const all = runSet(E, 0, E.n), w1 = runSet(E, 0, cut), w2 = runSet(E, cut, E.n);
  all.forEach(([name, r], j) => { const a = fmt(w1[j][1]), b = fmt(w2[j][1]);
    console.log('EX', name.padEnd(22), JSON.stringify(pick(fmt(r))), '| WF-1', a.net, a.maxDD, '| WF-2', b.net, b.maxDD); });

  // ---- 6 saal
  const ys = [2021, 2022, 2023, 2024, 2025, 2026], tot = {}, pool = {};
  for (const y of ys) {
    const K = loadDk([y]), K26 = { ...K, s: K.s.map(() => 0.26) };
    console.log('DUKASCOPY', y, K.n, 'bars', iso(K.t[0]), '->', iso(K.t[K.n - 1]), `(${Math.round((Date.now() - t0) / 1000)}s)`);
    for (const [sp, KK] of [['own', K], ['0.26', K26]]) {
      for (const [name, r] of runSet(KK, 0, KK.n)) {
        const f = fmt(r), key = sp + '|' + name;
        const T = tot[key] = tot[key] || { net: 0, worstYearDD: 0, hard: 0, blown: 0, maxLv: 0, rs: 0, h1: 0, h2: 0, yrs: {} };
        T.net += f.net; T.worstYearDD = Math.max(T.worstYearDD, f.maxDD); T.hard += f.hard; T.blown += f.blown; T.maxLv = Math.max(T.maxLv, f.maxLv); T.rs += f.dmRestart || 0;
        if (y <= 2023) T.h1 += f.net; else T.h2 += f.net; T.yrs[y] = f.net;
        if (!name.startsWith('RAND')) (pool[key] = pool[key] || []).push(...r.baskets);
        if (!name.startsWith('RAND')) console.log(sp.padEnd(5), name.padEnd(22), JSON.stringify(pick(f)));
      }
    }
  }
  console.log('=== 6 SAAL KUL ===');
  for (const [k, T] of Object.entries(tot)) console.log(k.padEnd(30), JSON.stringify(T));
  console.log('=== B176 skew-ruin + B179 run-on card (6 saal saari basket) ===');
  for (const sp of ['own', '0.26']) for (const name of ['v1.13 baseline', CENTER, 'D1 + W1 (Fri20 L6+)']) {
    const B = pool[sp + '|' + name]; console.log(sp.padEnd(5), name.padEnd(22), 'B176', JSON.stringify(card176(B.map(b => b.pl))), '| B179', JSON.stringify(card179(B)));
  }
  console.log('done', Math.round((Date.now() - t0) / 1000), 's');
}
