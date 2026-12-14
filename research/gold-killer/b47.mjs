// B47 ghante-wise gap — Lab test 9 (Idea Bank 14 Dec 2026 17:13). Niyam diurnal.mjs ke upar (test se pehle tay).
//  B47a (mukhya): L2+ gap = $0.80 x f (us 15-min slot ka pichhle 20 din ka range factor, clamp 0.7-1.5).
//  B47b: B47a + pehle STOP ki doori D bhi x f.
//  PLACEBO: B47a, par har din f slot me shuffle (same f, galat samay).
//  CONTROL: gap = $0.80 x (B47a ka average f) har samay (sirf "average gap bada" ka asar alag karne ke liye).
// Usage: node b47.mjs   (Exness 101 din ALL + WF 60/40, phir Dukascopy 2021-2026 saal-dar-saal, apna spread + $0.26)
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';
import { diurnalF, slotTable, spearman, topSlots } from './diurnal.mjs';

const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
const ys = [2021, 2022, 2023, 2024, 2025, 2026];
const variants = (M) => {
  const A = diurnalF(M), P = diurnalF(M, { shuffle: 47 }), K = new Float64Array(M.n).fill(A.mean);
  return { A, V: [['v1.13 baseline', {}], ['B47a gap x f', { dg: { F: A.F } }], ['B47b gap+D x f', { dg: { F: A.F, d: true } }],
    ['B47 PLACEBO', { dg: { F: P.F } }], ['CONTROL gap x avg', { dg: { F: K } }]] };
};

// Sthirta (B89): saal-wise slot table
const ALL = loadDk(ys), tabs = {};
console.log('DUKASCOPY all', ALL.n, 'bars', iso(ALL.t[0]), '->', iso(ALL.t[ALL.n - 1]));
for (const y of ys) tabs[y] = slotTable(ALL, Date.UTC(y, 0, 1) / 1000, Date.UTC(y + 1, 0, 1) / 1000);
console.log('STHIRTA spearman (pichhla saal):', ys.slice(1).map(y => `${y - 1}->${y} ${spearman(tabs[y - 1], tabs[y])}`).join(' | '));
const h1 = slotTable(ALL, Date.UTC(2021, 0, 1) / 1000, Date.UTC(2024, 0, 1) / 1000), h2 = slotTable(ALL, Date.UTC(2024, 0, 1) / 1000, Date.UTC(2027, 0, 1) / 1000);
console.log('STHIRTA 2021-23 vs 2024-26:', spearman(h1, h2), '| top/low slot 2021-23', JSON.stringify(topSlots(h1)), '| 2024-26', JSON.stringify(topSlots(h2)));

const M = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(M.n * 0.6);
console.log('EXNESS', M.n, 'bars', iso(M.t[0]), '->', iso(M.t[M.n - 1]), '| WF cut', iso(M.t[cut]).slice(0, 10));
const ex = slotTable(M); console.log('EXNESS slot table vs Dukascopy 2024-26 spearman', spearman(ex, h2), JSON.stringify(topSlots(ex)));
{ const { A, V } = variants(M);
  console.log('EXNESS f: avg', A.mean.toFixed(3), '| din f ke saath', A.daysWithF, '/', A.days);
  for (const [name, v] of V) {
    console.log(name.padEnd(18), 'ALL', JSON.stringify(fmt(runShield(M, v))));
    console.log(''.padEnd(18), 'WF-1', JSON.stringify(fmt(runShield(M, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(M, v, cut, M.n))));
  } }
for (const y of ys) {
  const Kd = loadDk([y]), K26 = { ...Kd, s: Kd.s.map(() => 0.26) }, { A, V } = variants(Kd);
  console.log('DUKASCOPY', y, Kd.n, 'bars | f avg', A.mean.toFixed(3), '| din f ke saath', A.daysWithF, '/', A.days);
  for (const [name, v] of V) console.log(name.padEnd(18), JSON.stringify(fmt(runShield(Kd, v))));
  for (const [name, v] of V) console.log((name + ' sp0.26').padEnd(18), JSON.stringify(fmt(runShield(K26, v))));
}
