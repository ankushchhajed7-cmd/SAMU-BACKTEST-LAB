// Lab test 19 (Idea Bank 27 Dec 2026 17:13): B165 drawdown modulation + restart (Hsieh arXiv 2303.02613; Yuhara MQL5 786190)
// + count-matched random lot-cut control + B173 ES-5% scorecard column (sabse bure 5% basket / hafte ka ausat P/L).
// Niyam TEST SE PEHLE tay (IDEAS B165 "GOLD KILLER me" line, 26 Dec 11:13; data dekhe bina, koi optimize nahi):
//  d = equity ka DD (peak se), dmax 15%, eps 1.5% -> trigger jab d > 13.5%.
//  Lot scalar s = base x (dmax - d) / (1 - d) / dmax (d = 0 par 1, d = 13.5% par ~0.12). Nayi basket par lock; L5+ / deep par min(lock, abhi ka s).
//  D0 'none'  (B14 floor, restart nahi): trigger par naya START band jab tak d had ke neeche na aaye.
//  D1 'now'   (mukhya, Hsieh): trigger par peak = abhi ki equity, base x 0.7; asli equity high paar -> base 1.
//  D2 'wait'  (Yuhara samay-wapsi): trigger par 7 din naya START nahi, phir restart (base x 0.7).
//  RANDOM control (B126 / B104 jaisa): D1 ne jo scalar har basket shuru par diye (dmSeq) + har basket ke L5+ par laga sabse chhota scalar (dmSeq5),
//    jode me shuffle karke random basket ko (seed 1651/1652/1653) — same cut ki ginti / maap, par samay DD se juda nahi -> "DD par lot ghataana" me jaankari hai ya bas "kuch basket chhota lot" jaisa?
//  B173 ES-5%: band basket ke P/L ka sabse bura 5% ausat, aur hafte (UTC Somvaar) ka realized P/L ka sabse bura 5% ausat.
//  Score (README): ⭐⭐⭐ = Exness max DD kam + net kam nahi AUR 6 saal sabse bura saal-DD kam + net kam nahi AUR random se saaf behtar
//  (~$10k shor had, test 9); ⭐⭐⭐⭐ = Exness WF-1 / WF-2 bhi.
// Usage: node b165.mjs
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function shuffled(arr, seed) { const r = rng(seed), p = [...arr]; for (let i = p.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; } return p; }
const es5 = xs => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b), k = Math.max(1, Math.ceil(s.length * 0.05)); return Math.round(s.slice(0, k).reduce((a, b) => a + b, 0) / k); };
function esCols(r) {
  const wk = new Map(); for (const b of r.baskets) { const w = Math.floor((b.t / 86400 + 3) / 7); wk.set(w, (wk.get(w) || 0) + b.pl); }
  return { es5Basket: es5(r.baskets.map(b => b.pl)), es5Week: es5([...wk.values()]) };
}
const DM = { dmax: 0.15, eps: 0.015, cut: 0.7, waitD: 7 };
const MAIN = [['v1.13 baseline', {}], ['D0 floor (no restart)', { dm: { ...DM, mode: 'none' } }],
  ['D1 restart now', { dm: { ...DM, mode: 'now' } }], ['D2 restart +7d', { dm: { ...DM, mode: 'wait' } }]];
const SEEDS = [1651, 1652, 1653];
const pick = f => ({ net: f.net, maxDD: f.maxDD, maxDDpct: f.maxDDpct, hard: f.hard, blown: f.blown, maxLv: f.maxLv, worstBasket: f.worstBasket, baskets: f.baskets, UI: f.UI, dmTrig: f.dmTrig, dmRestart: f.dmRestart, dmAvgS: f.dmAvgS, dmLow: f.dmLow });

function runSet(M, from, to, out, tag) {   // MAIN + 3 random (D1 ke seq se)
  let d1 = null; const res = [];
  for (const [name, v] of MAIN) { const r = runShield(M, v, from, to); if (name.startsWith('D1')) d1 = r; res.push([name, r]); }
  SEEDS.forEach((s, i) => { const idx = shuffled(d1.dmSeq.map((_, j) => j), s), g = (A, k) => (k < idx.length ? A[idx[k]] : 1);
    res.push([`RAND${i + 1} lot-cut`, runShield(M, { lsf: k => g(d1.dmSeq, k), lsf5: k => g(d1.dmSeq5, k) }, from, to)]); });
  return res;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  // ---- Exness 101 din
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10));
  const all = runSet(E, 0, E.n), w1 = runSet(E, 0, cut), w2 = runSet(E, cut, E.n);
  all.forEach(([name, r], j) => {
    console.log(name.padEnd(24), 'ALL', JSON.stringify({ ...pick(fmt(r)), ...esCols(r) }));
    const a = fmt(w1[j][1]), b = fmt(w2[j][1]);
    console.log(''.padEnd(24), 'WF-1', JSON.stringify({ net: a.net, maxDD: a.maxDD, hard: a.hard }), '| WF-2', JSON.stringify({ net: b.net, maxDD: b.maxDD, hard: b.hard }));
  });

  // ---- 6 saal, saal-dar-saal ($10k har saal alag), apna spread + $0.26
  const ys = [2021, 2022, 2023, 2024, 2025, 2026], tot = {};
  for (const y of ys) {
    const K = loadDk([y]), K26 = { ...K, s: K.s.map(() => 0.26) };
    console.log('DUKASCOPY', y, K.n, 'bars', iso(K.t[0]), '->', iso(K.t[K.n - 1]));
    for (const [sp, KK] of [['own', K], ['0.26', K26]]) {
      for (const [name, r] of runSet(KK, 0, KK.n)) {
        const f = fmt(r), e = esCols(r), key = sp + '|' + name;
        const T = tot[key] = tot[key] || { net: 0, worstYearDD: 0, hard: 0, blown: 0, maxLv: 0, trig: 0, rs: 0, es5BasketMin: 0, es5WeekMin: 0, yrs: {}, dd: {} };
        T.net += f.net; T.worstYearDD = Math.max(T.worstYearDD, f.maxDD); T.hard += f.hard; T.blown += f.blown; T.maxLv = Math.max(T.maxLv, f.maxLv);
        T.trig += f.dmTrig || 0; T.rs += f.dmRestart || 0; T.es5BasketMin = Math.min(T.es5BasketMin, e.es5Basket); T.es5WeekMin = Math.min(T.es5WeekMin, e.es5Week); T.yrs[y] = f.net; T.dd[y] = f.maxDD;
        console.log(sp.padEnd(5), name.padEnd(24), JSON.stringify({ ...pick(f), ...e }));
      }
    }
  }
  console.log('=== 6 SAAL KUL ===');
  for (const [k, T] of Object.entries(tot)) console.log(k.padEnd(32), JSON.stringify(T));
}
