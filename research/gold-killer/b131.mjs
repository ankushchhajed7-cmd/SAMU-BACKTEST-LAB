// Lab test 14 (Idea Bank 20 Dec 2026 17:13): B131 "pathaar" (plateau) chunaav — v1.13 ki setting choti (peak) par hai ya pathaar par?
// Source: Idea Bank B131 (padosi-smoothed chunaav + random-parameter bootstrap; arXiv / crypto paper: random EMA 8-14% baar behtar).
// Sawaal: (1) v1.13 ke gap $0.80 / lot guna 1.3x / side TP $30 ke aas-paas 3x3x3 = 27 setting me v1.13 ka net / saal-DD kahan hai —
//   padosi bhi utne hi achhe (pathaar = setting bharosemand) ya v1.13 akela uncha (peak = overfit / kismat)?
// (2) Pehle se tay chunaav niyam se koi padosi setting v1.13 se DD kam + net kam nahi de sakti — bahar ke data (2024-26, $0.26, Exness) par bhi?
// Niyam (TEST SE PEHLE tay):
//   Grid: gap in {0.64, 0.80, 0.96} (+-20%) x mult in {1.2, 1.3, 1.4} x tp in {24, 30, 36} (+-20%). Baaki sab v1.13 (D $0.80, deep L8, hard $4,000, START, SAFE EXIT).
//   Chunaav SIRF 2021-23 (Dukascopy, apna spread): har cell ka IS kul net; "smoothed" = cell + uske face-padosi (grid ke andar, 4-7 cell) ka ausat;
//   sabse uncha smoothed = CHUNA. (Ek cell ka akela uncha net nahi — B131.)
//   Bahar: 2024-26 apna spread, saare 6 saal $0.26 spread, Exness 101 din + WF 60/40.
//   Random-parameter control: 26 gair-v1.13 cell me se kitne % bahar (2024-26) v1.13 se net / saal-DD me behtar -> CHUNA ka faayda chunaav se hai ya "koi bhi padosi".
// Score niyam (Idea Bank README): DD kam + net kam nahi (6 saal kul + Exness) -> ⭐⭐⭐; WF-2 bhi -> ⭐⭐⭐⭐.
// Usage: node b131.mjs
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const ys = [2021, 2022, 2023, 2024, 2025, 2026], IS = [2021, 2022, 2023], OOS = [2024, 2025, 2026];
const G = [0.64, 0.80, 0.96], MU = [1.2, 1.3, 1.4], TP = [24, 30, 36];
const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
const cells = [];
for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) cells.push({ a, b, c, nm: `g${G[a]} m${MU[b]} tp${TP[c]}`, cfg: { gap: G[a], mult: MU[b], tp: TP[c] } });
const V113 = cells.find(x => x.a === 1 && x.b === 1 && x.c === 1);

if (import.meta.url === 'file://' + process.argv[1]) {
  const res = {};   // res[nm][sp][y] = fmt
  for (const y of ys) {
    const M = loadDk([y]), M26 = { ...M, s: M.s.map(() => 0.26) };
    for (const x of cells) for (const [sp, K] of [['own', M], ['0.26', M26]]) {
      const r = fmt(runShield(K, x.cfg)); ((res[x.nm] = res[x.nm] || {})[sp] = res[x.nm][sp] || {})[y] = r;
    }
    console.log('YEAR', y, 'v1.13 own', JSON.stringify(res[V113.nm].own[y]));
  }
  const S = (nm, sp, Y) => Y.reduce((s, y) => s + res[nm][sp][y].net, 0);
  const W = (nm, sp, Y) => Math.max(...Y.map(y => res[nm][sp][y].maxDD));
  const H = (nm, sp, Y) => Y.reduce((s, y) => s + res[nm][sp][y].hard, 0);
  const B = (nm, sp, Y) => Y.reduce((s, y) => s + res[nm][sp][y].blown, 0);
  const WB = (nm, sp, Y) => Math.min(...Y.map(y => res[nm][sp][y].worstBasket));
  const nb = x => cells.filter(o => Math.abs(o.a - x.a) + Math.abs(o.b - x.b) + Math.abs(o.c - x.c) <= 1);
  for (const x of cells) { x.is = S(x.nm, 'own', IS); }
  for (const x of cells) { const N = nb(x); x.sm = Math.round(N.reduce((s, o) => s + o.is, 0) / N.length); x.nN = N.length; }
  console.log('\nMAP (cell | IS net own | smoothed | OOS net own | 6y net own | 6y net 0.26 | worst saal-DD own / 0.26 | hard own | blown own)');
  for (const x of cells) console.log('CELL', x.nm.padEnd(18), x.is, x.sm, S(x.nm, 'own', OOS), S(x.nm, 'own', ys), S(x.nm, '0.26', ys), W(x.nm, 'own', ys), '/', W(x.nm, '0.26', ys), 'h' + H(x.nm, 'own', ys), 'b' + B(x.nm, 'own', ys));
  const rk = [...cells].sort((p, q) => q.is - p.is).findIndex(x => x === V113) + 1;
  const rks = [...cells].sort((p, q) => q.sm - p.sm).findIndex(x => x === V113) + 1;
  console.log('v1.13 IS rank (raw / smoothed):', rk, '/', rks, 'of 27 | v1.13 IS', V113.is, '| padosi IS:', nb(V113).filter(o => o !== V113).map(o => o.nm + ' ' + o.is).join(', '));
  const best = cells.reduce((p, q) => q.sm > p.sm ? q : p);
  console.log('CHUNA (sirf IS smoothed se):', best.nm, 'smoothed', best.sm, 'raw IS', best.is);
  const others = cells.filter(x => x !== V113);
  const bOOS = others.filter(x => S(x.nm, 'own', OOS) > S(V113.nm, 'own', OOS)).length;
  const bDD = others.filter(x => W(x.nm, 'own', OOS) < W(V113.nm, 'own', OOS)).length;
  const bBoth = others.filter(x => S(x.nm, 'own', OOS) >= S(V113.nm, 'own', OOS) && W(x.nm, 'own', OOS) < W(V113.nm, 'own', OOS)).length;
  console.log(`RANDOM-PARAM control (26 cell, OOS 2024-26 own): net behtar ${bOOS}/26, saal-DD kam ${bDD}/26, dono ${bBoth}/26`);
  for (const nm of [V113.nm, best.nm]) for (const sp of ['own', '0.26'])
    console.log('KUL', (nm + ' ' + sp).padEnd(26), JSON.stringify({ net: S(nm, sp, ys), IS: S(nm, sp, IS), OOS: S(nm, sp, OOS), worstYearDD: W(nm, sp, ys), hard: H(nm, sp, ys), blown: B(nm, sp, ys), worstBasket: WB(nm, sp, ys), yearNetDD: ys.map(y => res[nm][sp][y].net + '/' + res[nm][sp][y].maxDD).join(' ') }));
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10));
  for (const x of [V113, best, ...cells.filter(o => o !== V113 && o !== best)]) {
    const a = fmt(runShield(E, x.cfg)), w1 = fmt(runShield(E, x.cfg, 0, cut)), w2 = fmt(runShield(E, x.cfg, cut, E.n));
    console.log('  EX', x.nm.padEnd(18), 'ALL', a.net, a.maxDD, 'L' + a.maxLv, 'wb' + a.worstBasket, 'h' + a.hard, '| WF-1', w1.net, w1.maxDD, '| WF-2', w2.net, w2.maxDD, x === V113 ? '<- v1.13' : x === best ? '<- CHUNA' : '');
  }
}
