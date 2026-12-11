// B58 BSADF explosive gate — Lab test 6 (Idea Bank 11 Dec 2026 17:13). Niyam: bsadf.mjs ke upar (test se pehle tay).
//  B58a (mukhya): explosive zone me sirf TREND KE ULTI side ki NAYI basket nahi (upar explosive = SELL basket START nahi). Khuli basket same.
//  B58b: zone me dono side nayi basket nahi (START band).
//  PLACEBO: B58a, par zone ka din-kram 250 trading din khiska ke (zone din utne hi, par galat samay).
// Usage: node b58.mjs   (Exness 101 din ALL + WF 60/40, phir Dukascopy 2021-2026 saal-dar-saal + spread $0.26)
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';
import { dailyDk, critical, gate, W, R0 } from './bsadf.mjs';

const D = dailyDk();
const cv = critical();
const G = gate(D, cv), P = gate(D, cv, 250);
const iso = d => new Date(d * 86400000).toISOString().slice(0, 10);
console.log('D1', D.day.length, 'din', iso(D.day[0]), '->', iso(D.day[D.day.length - 1]), '| W', W, 'r0', R0, '| cv95 (MC 2000)', cv.toFixed(3));
const byYr = {};
for (const [d, v] of G.map) { const y = iso(d).slice(0, 4); byYr[y] = byYr[y] || { up: 0, dn: 0 }; v > 0 ? byYr[y].up++ : byYr[y].dn++; }
console.log('Zone din (gate lagu) saal-wise', JSON.stringify(byYr), '| placebo kul', P.map.size, 'vs asli', G.map.size);
// zone daur (shuru -> ant)
const ep = []; let cur = null;
for (let t = 0; t < D.day.length; t++) { const z = G.z[t]; if (z && !cur) cur = { s: t, d: z }; if (!z && cur) { ep.push([iso(D.day[cur.s]), iso(D.day[t - 1]), cur.d > 0 ? 'UP' : 'DN', t - cur.s]); cur = null; } }
if (cur) ep.push([iso(D.day[cur.s]), iso(D.day[D.day.length - 1]), cur.d > 0 ? 'UP' : 'DN', D.day.length - cur.s]);
console.log('Zone daur:', ep.map(e => e.join(' ')).join(' | '));
const V = [['v1.13 baseline', {}], ['B58a ulti side', { ex: { map: G.map, mode: 'counter' } }], ['B58b dono side', { ex: { map: G.map, mode: 'both' } }], ['B58 PLACEBO', { ex: { map: P.map, mode: 'counter' } }]];

const M = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname);
const cut = Math.floor(M.n * 0.6);
console.log('EXNESS', M.n, 'bars', new Date(M.t[0] * 1000).toISOString().slice(0, 16), '->', new Date(M.t[M.n - 1] * 1000).toISOString().slice(0, 16), '| WF cut', new Date(M.t[cut] * 1000).toISOString().slice(0, 10));
for (const [name, v] of V) {
  console.log(name.padEnd(16), 'ALL', JSON.stringify(fmt(runShield(M, v))));
  console.log(''.padEnd(16), 'WF-1', JSON.stringify(fmt(runShield(M, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(M, v, cut, M.n))));
}
for (const y of [2021, 2022, 2023, 2024, 2025, 2026]) {
  const K = loadDk([y]), K26 = { ...K, s: K.s.map(() => 0.26) };
  console.log('DUKASCOPY', y, K.n, 'bars');
  for (const [name, v] of V) console.log(name.padEnd(16), JSON.stringify(fmt(runShield(K, v))));
  for (const [name, v] of V) console.log((name + ' sp0.26').padEnd(16), JSON.stringify(fmt(runShield(K26, v))));
}
