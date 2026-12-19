// Lab test 13 (Idea Bank 19 Dec 2026 17:13): B126 "equity ka moving-average farsh" — Consistent Performance Strategy
// (Chen & Tian, Journal of Investment Strategies 8(3) 2019): risk ~ gaddi = equity - MA(equity). GK me sirf START lot scalar (kabhi 1 se upar nahi).
// Sawaal: jab GK ki apni equity apne EMA se neeche ho (bura daur), nayi basket ka lot chhota karne se sabse bura saal-DD / hard / blown kam hota hai —
// bina net giraaye? Aur kya ye random din ½ lot (same ginti) se behtar hai (equity ki jaankari kaam karti hai ya sirf "kam lot")?
// Niyam (shield.mjs ef, TEST SE PEHLE tay):
//   - har UTC din: kal ke aakhri bar ki equity (balance + floating) -> EMA_N; bin: equity < EMA -> s = 0.5 warna 1; cps: s = clip((eq - EMA) / $1,000, 0.5, 1).
//   - nayi basket ka har level lot = max(0.01, round2(lot x s)), deep lot = round2(0.20 x s), s basket shuru par lock. TP $30 / hard $4,000 / NET same.
//   Menu: N in {20, 60} x mode in {bin, cps} (4 variant). Chunaav SIRF 2021-23 (apna spread) kul net se; 2024-26 + $0.26 + Exness 101 din = bahar.
//   CONTROL RANDOM: chune variant ke utne hi din (s < 1 wale) har saal random chun ke s = 0.5 (3 seed) -> equity ki jaankari vs sirf kam lot.
//   CONTROL ALL-½: har din s = 0.5 (sasta "poora lot aadha").
//   B125 scorecard: har saal equity DD + "naya record" (pichhle har saal se gehra) + record jump.
// Score niyam (Idea Bank README): DD kam + net kam nahi (6 saal kul + Exness) -> ⭐⭐⭐; WF-2 bhi -> ⭐⭐⭐⭐.
// Usage: node b126.mjs
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const ys = [2021, 2022, 2023, 2024, 2025, 2026];
const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
const MENU = [];
for (const N of [20, 60]) for (const mode of ['bin', 'cps']) MENU.push([`N${N} ${mode}`, { N, mode, C0: 1000 }]);
const daysOf = M => { const s = new Set(); for (let i = 0; i < M.n; i++) s.add(Math.floor(M.t[i] / 86400)); return [...s]; };
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const record = (dds) => { let mx = 0; const out = []; dds.forEach((d, k) => { out.push(k > 0 && d > mx ? `NAYA(${(d / mx).toFixed(2)}x)` : '-'); mx = Math.max(mx, d); }); return out; };

if (import.meta.url === 'file://' + process.argv[1]) {
  const Ms = {}; for (const y of ys) Ms[y] = loadDk([y]);
  const res = {};
  for (const y of ys) { const M = Ms[y]; res[y] = { base: fmt(runShield(M, {})) };
    for (const [nm, ef] of MENU) res[y][nm] = fmt(runShield(M, { ef }));
    console.log('MENU', y, 'base', res[y].base.net, res[y].base.maxDD, 'h' + res[y].base.hard, '|', MENU.map(([nm]) => `${nm} ${res[y][nm].net}/${res[y][nm].maxDD}/h${res[y][nm].hard}/low${res[y][nm].efLowDays}`).join(' | ')); }
  const sum = (nm, Y) => Y.reduce((s, y) => s + res[y][nm].net, 0);
  const IS = [2021, 2022, 2023], OOS = [2024, 2025, 2026];
  console.log('IS 2021-23 kul: base', sum('base', IS), '|', MENU.map(([nm]) => nm + ' ' + sum(nm, IS)).join(' | '));
  console.log('OOS 2024-26 kul (sirf dekhne ko): base', sum('base', OOS), '|', MENU.map(([nm]) => nm + ' ' + sum(nm, OOS)).join(' | '));
  const best = MENU.reduce((b, m) => sum(m[0], IS) > sum(b[0], IS) ? m : b);
  console.log('CHUNA (sirf IS se):', best[0]);
  const ef = best[1], tot = {}, yDD = {};
  const add = (k, r) => { tot[k] = tot[k] || { net: 0, worstYearDD: 0, hard: 0, blown: 0, worstBasket: 0, maxLv: 0, lowDays: 0 };
    const o = tot[k]; o.net += r.net; o.worstYearDD = Math.max(o.worstYearDD, r.maxDD); o.hard += r.hard; o.blown += r.blown; o.worstBasket = Math.min(o.worstBasket, r.worstBasket); o.maxLv = Math.max(o.maxLv, r.maxLv); o.lowDays += r.efLowDays || 0;
    (yDD[k] = yDD[k] || []).push(r.maxDD); };
  for (const y of ys) { const M = Ms[y], M26 = { ...M, s: M.s.map(() => 0.26) }, D = daysOf(M);
    const rc = runShield(M, { ef }), nLow = rc.efHalf;
    const V = [['v1.13', {}], ['CHUNA ' + best[0], { ef }], ['ALL-½', { vt: { map: new Map(D.map(d => [d, 0.5])), min: 0 } }]];
    for (const s0 of [11, 22, 33]) { seed = s0 * 7919 + y; const pick = [...D].sort(() => rnd() - 0.5).slice(0, nLow); V.push(['RANDOM s' + s0, { vt: { map: new Map(pick.map(d => [d, 0.5])), min: 0 } }]); }
    console.log('FINAL', y, 'low din', nLow, '/', D.length);
    for (const [nm, v] of V) for (const [sp, K] of [['own', M], ['0.26', M26]]) { const r = fmt(runShield(K, v)); add(nm + ' ' + sp, r); console.log('  ' + (nm + ' ' + sp).padEnd(22), JSON.stringify(r)); }
  }
  for (const [k, v] of Object.entries(tot)) console.log('KUL', k.padEnd(22), JSON.stringify(v));
  for (const [k, v] of Object.entries(yDD)) console.log('B125 saal-DD', k.padEnd(22), v.join(' / '), '|', record(v).join(' '));
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10));
  const rE = runShield(E, { ef }), DE = daysOf(E), VE = [['v1.13', {}], ['CHUNA ' + best[0], { ef }], ['ALL-½', { vt: { map: new Map(DE.map(d => [d, 0.5])), min: 0 } }]];
  for (const s0 of [11, 22, 33]) { seed = s0 * 7919; const pick = [...DE].sort(() => rnd() - 0.5).slice(0, rE.efHalf); VE.push(['RANDOM s' + s0, { vt: { map: new Map(pick.map(d => [d, 0.5])), min: 0 } }]); }
  for (const [nm, p] of MENU.filter(m => m[0] !== best[0])) VE.push(['menu ' + nm, { ef: p }]);
  console.log('  Exness low din', rE.efHalf, '/', DE.length);
  for (const [nm, v] of VE) {
    console.log('  ' + nm.padEnd(18), 'ALL', JSON.stringify(fmt(runShield(E, v))));
    console.log('  '.padEnd(20), 'WF-1', JSON.stringify(fmt(runShield(E, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(E, v, cut, E.n))));
  }
}
