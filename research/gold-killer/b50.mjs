// B50 Lee-Mykland jump freeze — Lab test 7 (Idea Bank 12 Dec 2026 17:13). Niyam: jump.mjs ke upar (test se pehle tay).
//  B50a (mukhya): jump ke khilaaf wali side 180 min naya order nahi (freeze me doosra jump -> 360 min).
//  B50b: B50a + dono side ki nayi basket (START) 180 min nahi.
//  PLACEBO: B50a, har event 7 din aage (same weekday / ghanta, utne hi event, galat samay).
// Usage: node b50.mjs   (Exness 101 din ALL + WF 60/40, phir Dukascopy 2021-2026 saal-dar-saal, apna spread + $0.26)
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';
import { jumps, shiftEv, clusterStudy, F1, F2, K, NOBS } from './jump.mjs';

const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
const variants = J => {
  const ev = J.ev.map(e => ({ t: e.t, d: e.d })), pl = shiftEv(ev);
  return [['v1.13 baseline', {}], ['B50a side freeze', { jf: { ev, f1: F1, f2: F2 } }], ['B50b + START mana', { jf: { ev, f1: F1, f2: F2, start: true } }], ['B50 PLACEBO +7d', { jf: { ev: pl, f1: F1, f2: F2 } }]];
};
// hard / blown basket ke jeevan me uske KHILAAF jump hua tha? (B50 kitne bure basket "dekh" sakta tha)
const hardSeen = (r, ev) => { const bad = r.baskets.filter(b => b.why === 'HARD' || b.why === 'BLOWN');
  const seen = bad.filter(b => ev.some(e => -e.d === b.d && e.t >= b.t - b.min * 60 && e.t <= b.t));
  const early = bad.filter(b => ev.some(e => -e.d === b.d && e.t >= b.t - b.min * 60 && e.t <= b.t - 60 * 60));
  return { bad: bad.length, jumpInLife: seen.length, jump1hBeforeClose: early.length }; };

const M = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname);
const JE = jumps(M), cut = Math.floor(M.n * 0.6);
console.log('LM had |L| >', JE.thr.toFixed(3), '| K', K, 'n', NOBS, '| freeze', F1, '/', F2, 'min');
console.log('EXNESS', M.n, 'bars', iso(M.t[0]), '->', iso(M.t[M.n - 1]), '| WF cut', iso(M.t[cut]).slice(0, 10), '| jumps', JE.ev.length, '(up', JE.ev.filter(e => e.d > 0).length, '/ dn', JE.ev.filter(e => e.d < 0).length + ')');
console.log('EXNESS cluster study', JSON.stringify(clusterStudy(JE)));
for (const [name, v] of variants(JE)) {
  const all = runShield(M, v);
  console.log(name.padEnd(18), 'ALL', JSON.stringify(fmt(all)));
  console.log(''.padEnd(18), 'WF-1', JSON.stringify(fmt(runShield(M, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(M, v, cut, M.n))));
  if (name.startsWith('v1.13')) console.log(''.padEnd(18), 'hard/blown vs jump', JSON.stringify(hardSeen(all, JE.ev)));
}
const ALLDK = loadDk([2021, 2022, 2023, 2024, 2025, 2026]);
const JD = jumps(ALLDK);
console.log('DUKASCOPY all', ALLDK.n, 'bars', iso(ALLDK.t[0]), '->', iso(ALLDK.t[ALLDK.n - 1]), '| jumps', JD.ev.length);
const VD = variants(JD);
for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) {
  const t0 = Date.UTC(y, 0, 1) / 1000, t1 = Date.UTC(y + 1, 0, 1) / 1000;
  const Kd = loadDk([y]), K26 = { ...Kd, s: Kd.s.map(() => 0.26) };
  console.log('DUKASCOPY', y, Kd.n, 'bars | jumps', JD.ev.filter(e => e.t >= t0 && e.t < t1).length, '| cluster', JSON.stringify(clusterStudy(JD, t0, t1)));
  for (const [name, v] of VD) { const r = runShield(Kd, v); console.log(name.padEnd(18), JSON.stringify(fmt(r)));
    if (name.startsWith('v1.13')) console.log(''.padEnd(18), 'hard/blown vs jump', JSON.stringify(hardSeen(r, JD.ev))); }
  for (const [name, v] of VD) console.log((name + ' sp0.26').padEnd(18), JSON.stringify(fmt(runShield(K26, v))));
}
