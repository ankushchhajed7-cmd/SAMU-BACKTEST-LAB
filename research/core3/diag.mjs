// diagnostic: spread 0 par edge hai ya nahi (kharcha hata kar), aur raat ka aam spread
import { loadM1, legT, legM, legG, stats, byYear } from './lib.mjs';
const Y = [2021, 2022, 2023, 2024, 2025, 2026];
for (const [sym, f] of [['EURUSD', 'T'], ['GBPUSD', 'T'], ['EURGBP', 'M'], ['AUDCAD', 'M'], ['XAUUSD', 'G']]) {
  const m = loadM1(sym, Y);
  let sp = 0, n = 0, spN = 0, nN = 0;
  for (let i = 0; i < m.n; i++) { const s = m.ao[i] - m.o[i], h = Math.floor((m.t[i] % 86400) / 3600); sp += s; n++; if (h === 23 || h < 6) { spN += s; nN++; } }
  const z = { ...m, ao: m.o, ah: m.h, al: m.l, ac: m.c };
  const run = mm => f === 'T' ? legT(mm, sym, {}) : f === 'M' ? legM(mm, sym, {}) : legG(mm, { trend: true, k: 2 });
  const a = run(m), b = run(z);
  console.log(sym, f, 'avgSpread', (sp / n).toFixed(5), 'night', (spN / nN).toFixed(5), '| real', JSON.stringify(stats(a)), '| spread0', JSON.stringify(stats(b)));
  console.log('   spread0 by year', JSON.stringify(Object.fromEntries(Object.entries(byYear(b)).map(([y, s]) => [y, s.avgR]))));
}
