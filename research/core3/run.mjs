// CORE 3 SHIELD backtest: node --max-old-space-size=6000 research/core3/run.mjs
// 1) har leg ka default + chhota grid (pehle se tay), chunaav sirf IS 2021-2023 par, OOS 2024-2026 par jaanch
// 2) leg pass = IS avgR > 0 aur OOS avgR > 0 aur OOS trades >= 40 (Dukascopy spread + extra kharcha dono par)
// 3) portfolio (risk budget) default legs, chune legs, aur sirf pass legs
import fs from 'fs'; import path from 'path';
import { loadM1, legG, legT, legM, stats, byYear, portfolio, yearOf } from './lib.mjs';
const YRS = [2021, 2022, 2023, 2024, 2025, 2026];
const isIS = x => yearOf(x.te) <= 2023;
const EXTRA = { XAUUSD: 0.10, EURUSD: 0.00005, GBPUSD: 0.00005, EURGBP: 0.00005, AUDCAD: 0.00005 }; // stress: per side
const grids = {
  G: (() => { const a = []; for (const trend of [false, true]) for (const k of [1.5, 2]) for (const rmax of [0.6, 1.0]) a.push({ trend, k, rmax }); return a; })(),
  T: (() => { const a = []; for (const adxMin of [20, 25]) for (const tpR of [1.5, 2, 3]) for (const slA of [1.5, 2]) a.push({ adxMin, tpR, slA }); return a; })(),
  M: (() => { const a = []; for (const dev of [2, 2.5]) for (const slA of [1.5, 2.5]) for (const rsiLo of [25, 30]) a.push({ dev, slA, rsiLo }); return a; })(),
};
const DEF = { G: {}, T: {}, M: {} };
const SYMS = { G: ['XAUUSD'], T: ['EURUSD', 'GBPUSD'], M: ['EURGBP', 'AUDCAD'] };
const fn = { G: (m, s, o) => legG(m, o), T: legT, M: legM };
const key = o => JSON.stringify(o);

const res = { G: {}, T: {}, M: {} }; // leg -> cfgKey -> {base:[], stress:[]}
const dataInfo = {};
for (const leg of ['G', 'T', 'M']) {
  for (const sym of SYMS[leg]) {
    const m = loadM1(sym, YRS);
    dataInfo[sym] = m.n ? { bars: m.n, from: new Date(m.t[0] * 1000).toISOString().slice(0, 10), to: new Date(m.t[m.n - 1] * 1000).toISOString().slice(0, 10) } : { bars: 0 };
    console.log(sym, JSON.stringify(dataInfo[sym]));
    if (!m.n) continue;
    const cfgs = [DEF[leg], ...grids[leg]];
    for (const c of cfgs) {
      const k = key(c); res[leg][k] ||= { base: [], stress: [] };
      res[leg][k].base.push(...fn[leg](m, sym, c));
      res[leg][k].stress.push(...fn[leg](m, sym, { ...c, extra: EXTRA[sym] }));
    }
  }
}
const sum = tr => { const IS = tr.filter(isIS), OOS = tr.filter(x => !isIS(x)); return { all: stats(tr), IS: stats(IS), OOS: stats(OOS), years: byYear(tr) }; };
const out = { dataInfo, legs: {}, portfolios: {} };
const chosen = {}, pass = {};
for (const leg of ['G', 'T', 'M']) {
  const rows = [];
  for (const [k, v] of Object.entries(res[leg])) rows.push({ cfg: JSON.parse(k), base: sum(v.base), stress: sum(v.stress) });
  if (!rows.length) continue;
  const def = rows.find(r => key(r.cfg) === key(DEF[leg]));
  const cand = rows.filter(r => r.base.IS.n >= 60).sort((a, b) => b.base.IS.avgR - a.base.IS.avgR);
  const best = cand[0] || def;
  chosen[leg] = best.cfg;
  const ok = r => r.base.IS.avgR > 0 && r.base.OOS.avgR > 0 && r.base.OOS.n >= 40 && r.stress.IS.avgR > 0 && r.stress.OOS.avgR > 0;
  pass[leg] = ok(best);
  const neighbours = rows.filter(r => r !== def).length, nPlusBoth = rows.filter(ok).length;
  out.legs[leg] = { default: def, chosen: best, pass: pass[leg], gridSize: rows.length, plusBothCount: nPlusBoth, rows };
  console.log(`\n== LEG ${leg} == default IS ${def.base.IS.avgR} OOS ${def.base.OOS.avgR} (n ${def.base.all.n}) | chosen ${key(best.cfg)} IS ${best.base.IS.avgR} OOS ${best.base.OOS.avgR} stress OOS ${best.stress.OOS.avgR} | pass ${pass[leg]} | IS+OOS plus ${nPlusBoth}/${rows.length}`);
  for (const r of rows) console.log('  ', key(r.cfg), 'IS', r.base.IS.avgR, r.base.IS.n, 'OOS', r.base.OOS.avgR, r.base.OOS.n, 'PF', r.base.all.pf, 'stress', r.stress.IS.avgR, r.stress.OOS.avgR);
}
const pick = (which, cost) => { const tr = []; for (const leg of ['G', 'T', 'M']) { const c = which === 'default' ? DEF[leg] : chosen[leg]; if (which === 'pass' && !pass[leg]) continue; const v = res[leg][key(c)]; if (v) tr.push(...v[cost]); } return tr; };
for (const which of ['default', 'chosen', 'pass']) for (const cost of ['base', 'stress']) {
  const tr = pick(which, cost); if (!tr.length) { out.portfolios[which + '_' + cost] = null; continue; }
  for (const cap of [2, 5, 7]) {
    const p = portfolio(tr, { capPct: cap - (cap === 2 ? 0.5 : 1), basePct: cap === 2 ? 0.1 : 0.25 });
    const { taken, ...rest } = p; const yrs = {}; for (const x of taken) { const y = yearOf(x.tx); yrs[y] = (yrs[y] || 0) + x.pnl; }
    rest.yearsPnl = Object.fromEntries(Object.entries(yrs).map(([y, v]) => [y, +v.toFixed(2)]));
    out.portfolios[`${which}_${cost}_cap${cap}`] = rest;
    console.log(which, cost, 'cap', cap, JSON.stringify(rest));
  }
}
fs.writeFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'results.json'), JSON.stringify(out, (k, v) => k === 'rows' ? v.map(r => ({ cfg: r.cfg, base: { IS: r.base.IS, OOS: r.base.OOS, all: r.base.all }, stress: { IS: r.stress.IS, OOS: r.stress.OOS } })) : v, 1));
console.log('\nchosen', JSON.stringify(chosen), 'pass', JSON.stringify(pass));
