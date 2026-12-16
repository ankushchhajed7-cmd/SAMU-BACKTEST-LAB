// Sirf Leg G (gold breakout + D1 EMA50 trend, k 2, rmax 1): kaun-sa spread, kitna risk -> saal ka nateeja
import { loadM1, legG, stats, byYear, portfolio, yearOf } from './lib.mjs';
const m = loadM1('XAUUSD', [2021, 2022, 2023, 2024, 2025, 2026]);
const ex = { ...m, ao: m.o.map(v => v + 0.26), ah: m.h.map(v => v + 0.26), al: m.l.map(v => v + 0.26), ac: m.c.map(v => v + 0.26) };
for (const [name, mm] of [['Dukascopy spread', m], ['Exness jaisa $0.26', ex]]) {
  const tr = legG(mm, { trend: true, k: 2, rmax: 1 });
  console.log(name, JSON.stringify(stats(tr)), JSON.stringify(Object.fromEntries(Object.entries(byYear(tr)).map(([y, s]) => [y, s.avgR + ' (' + s.n + ')']))));
  for (const base of [0.25, 0.5, 1.0]) {
    const p = portfolio(tr, { capPct: 4, basePct: base });
    const yrs = {}; for (const x of p.taken) { const y = yearOf(x.tx); yrs[y] = +((yrs[y] || 0) + x.pnl).toFixed(2); }
    console.log(`  risk ${base}%: net ${p.netPct}%  CAGR ${p.cagr}%  /mahina ${p.perMonth}%  /din ${p.perDay}%  maxDD ${p.maxDD}%  stops ${p.stops}  minus mahine ${p.negMonths}/${p.months}`, JSON.stringify(yrs));
  }
}
