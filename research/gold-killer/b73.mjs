// B73 vol targeting — Lab test 8 (Idea Bank 13 Dec 2026 17:13). Niyam: vt.mjs ke upar (test se pehle tay).
//  B73a (mukhya): $ sigma (M5 EWMA, half-life 20 din), s = min(1, ref / sigma_kal); s < 0.5 -> START mana; lot x s.
//  B73b: same, par log-return sigma (% chaal, Harvey jaisa).
//  PLACEBO: B73a ke din-wise s har saal ke andar shuffle (same average lot, galat din).
// Usage: node b73.mjs   (Exness 101 din ALL + WF 60/40, phir Dukascopy 2021-2026 saal-dar-saal, apna spread + $0.26)
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';
import { dailySigma, scalarMap, shuffleByYear, stats, SMIN } from './vt.mjs';

const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
const ys = [2021, 2022, 2023, 2024, 2025, 2026];
const ALLDK = loadDk(ys);
const A = scalarMap(dailySigma(ALLDK, 'usd')), B = scalarMap(dailySigma(ALLDK, 'log')), P = shuffleByYear(A.map, 73);
console.log('DUKASCOPY all', ALLDK.n, 'bars', iso(ALLDK.t[0]), '->', iso(ALLDK.t[ALLDK.n - 1]));
console.log('sigma_ref (M5, median) usd', A.ref.toFixed(4), '| log', B.ref.toExponential(3), '| SMIN', SMIN);
const V = [['v1.13 baseline', {}], ['B73a $ sigma', { vt: { map: A.map, min: SMIN } }], ['B73b log sigma', { vt: { map: B.map, min: SMIN } }], ['B73 PLACEBO', { vt: { map: P, min: SMIN } }]];

const M = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(M.n * 0.6);
console.log('EXNESS', M.n, 'bars', iso(M.t[0]), '->', iso(M.t[M.n - 1]), '| WF cut', iso(M.t[cut]).slice(0, 10));
console.log('EXNESS scalar', 'A', JSON.stringify(stats(A.map, M.t[0], M.t[M.n - 1])), '| B', JSON.stringify(stats(B.map, M.t[0], M.t[M.n - 1])));
for (const [name, v] of V) {
  console.log(name.padEnd(16), 'ALL', JSON.stringify(fmt(runShield(M, v))));
  console.log(''.padEnd(16), 'WF-1', JSON.stringify(fmt(runShield(M, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(M, v, cut, M.n))));
}
for (const y of ys) {
  const t0 = Date.UTC(y, 0, 1) / 1000, t1 = Date.UTC(y + 1, 0, 1) / 1000;
  const Kd = loadDk([y]), K26 = { ...Kd, s: Kd.s.map(() => 0.26) };
  console.log('DUKASCOPY', y, Kd.n, 'bars | scalar A', JSON.stringify(stats(A.map, t0, t1)), '| B', JSON.stringify(stats(B.map, t0, t1)), '| P', JSON.stringify(stats(P, t0, t1)));
  for (const [name, v] of V) console.log(name.padEnd(16), JSON.stringify(fmt(runShield(Kd, v))));
  for (const [name, v] of V) console.log((name + ' sp0.26').padEnd(16), JSON.stringify(fmt(runShield(K26, v))));
}
