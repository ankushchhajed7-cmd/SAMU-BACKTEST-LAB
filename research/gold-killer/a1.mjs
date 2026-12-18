// Lab test 12 (Idea Bank 18 Dec 2026 17:13): A1 Profit Bank / Unwind — basket ke BEECH ka niyam.
// Sawaal: jab ek side gehri (L >= from) ho, DOOSRI side ke band hue profit ka hissa "bank" karke gehri side ki sabse kharab (purani)
// trade kaatne se kya sabse bura DD / hard stop / saal-DD kam hota hai — bina net giraaye?
// Niyam (shield.mjs pb, TEST SE PEHLE tay):
//   - bank: side S khuli ho tab doosri side ki har profit basket (pl > 0) ka share x pl S ke bank me; S band -> bank 0.
//   - kaat: S ka level >= from -> S ki normal (deep bounce nahi) live trade, naye 3 chhod ke, sabse kharab; loss <= bank -> band (lot 0 ghost,
//     ladder / gap / level ginti same). TP / hard $4,000 / NET same. Basket pl me kaate loss jude.
//   Menu: from in {4, 6} x share in {0.5, 1.0} (4 variant). Chunaav SIRF 2021-23 (apna spread) kul net se; 2024-26 + $0.26 + Exness 101 din = bahar.
//   CONTROL "free": chune 'from' par bank ki shart hata do (purani trade seedhe kaato) -> bank ka niyam kuch karta hai ya sirf purani trade kaatna.
//   CONTROL "bank-but-no-cut": baseline (bank sirf hisaab hai, bina kaat ke v1.13 hi hai).
// Score niyam (Idea Bank README): DD kam + net kam nahi (6 saal kul + Exness) -> ⭐⭐⭐; WF-2 bhi -> ⭐⭐⭐⭐. Sirf band-trade jeet % nahi.
// Usage: node a1.mjs
import { runShield, fmt, loadDk } from './shield.mjs';
import { loadM1 } from './sim.mjs';

const ys = [2021, 2022, 2023, 2024, 2025, 2026];
const iso = t => new Date(t * 1000).toISOString().slice(0, 16);
const MENU = [];
for (const from of [4, 6]) for (const share of [0.5, 1.0]) MENU.push([`L${from} s${share}`, { from, share, keep: 3 }]);

if (import.meta.url === 'file://' + process.argv[1]) {
  const Ms = {}; for (const y of ys) Ms[y] = loadDk([y]);
  const res = {};
  for (const y of ys) { const M = Ms[y]; res[y] = { base: fmt(runShield(M, {})) };
    for (const [nm, pb] of MENU) res[y][nm] = fmt(runShield(M, { pb }));
    console.log('MENU', y, 'base', res[y].base.net, res[y].base.maxDD, 'h' + res[y].base.hard, '|', MENU.map(([nm]) => `${nm} ${res[y][nm].net}/${res[y][nm].maxDD}/h${res[y][nm].hard}/cut${res[y][nm].a1Cuts ?? 0}`).join(' | ')); }
  const sum = (nm, Y) => Y.reduce((s, y) => s + res[y][nm].net, 0);
  const IS = [2021, 2022, 2023], OOS = [2024, 2025, 2026];
  console.log('IS 2021-23 kul: base', sum('base', IS), '|', MENU.map(([nm]) => nm + ' ' + sum(nm, IS)).join(' | '));
  console.log('OOS 2024-26 kul (sirf dekhne ko): base', sum('base', OOS), '|', MENU.map(([nm]) => nm + ' ' + sum(nm, OOS)).join(' | '));
  const best = MENU.reduce((b, m) => sum(m[0], IS) > sum(b[0], IS) ? m : b);
  console.log('CHUNA (sirf IS se):', best[0]);
  const pb = best[1], tot = {};
  const add = (k, r) => { tot[k] = tot[k] || { net: 0, worstYearDD: 0, hard: 0, blown: 0, worstBasket: 0, maxLv: 0, cuts: 0, cutLoss: 0 };
    const o = tot[k]; o.net += r.net; o.worstYearDD = Math.max(o.worstYearDD, r.maxDD); o.hard += r.hard; o.blown += r.blown; o.worstBasket = Math.min(o.worstBasket, r.worstBasket); o.maxLv = Math.max(o.maxLv, r.maxLv); o.cuts += r.a1Cuts || 0; o.cutLoss += r.a1CutLoss || 0; };
  const V = [['v1.13', {}], ['CHUNA ' + best[0], { pb }], ['FREE (bank nahi)', { pb: { ...pb, free: true } }]];
  for (const y of ys) { const M = Ms[y], M26 = { ...M, s: M.s.map(() => 0.26) };
    console.log('FINAL', y);
    for (const [nm, v] of V) for (const [sp, K] of [['own', M], ['0.26', M26]]) { const r = fmt(runShield(K, v)); add(nm + ' ' + sp, r); console.log('  ' + (nm + ' ' + sp).padEnd(26), JSON.stringify(r)); }
  }
  for (const [k, v] of Object.entries(tot)) console.log('KUL', k.padEnd(26), JSON.stringify(v));
  const E = loadM1(new URL('./data/XAUUSDm_M1.csv.gz', import.meta.url).pathname), cut = Math.floor(E.n * 0.6);
  console.log('EXNESS', E.n, 'bars', iso(E.t[0]), '->', iso(E.t[E.n - 1]), '| WF cut', iso(E.t[cut]).slice(0, 10));
  for (const [nm, v] of [...V, ...MENU.filter(m => m[0] !== best[0]).map(([nm, p]) => ['menu ' + nm, { pb: p }])]) {
    console.log('  ' + nm.padEnd(18), 'ALL', JSON.stringify(fmt(runShield(E, v))));
    console.log('  '.padEnd(20), 'WF-1', JSON.stringify(fmt(runShield(E, v, 0, cut))), '| WF-2', JSON.stringify(fmt(runShield(E, v, cut, E.n))));
  }
}
