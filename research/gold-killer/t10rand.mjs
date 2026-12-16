// Test 10 control (16 Dec 2026): POSTHOC dono-side gate (|k20| >= 2 ATR din START band) vs RANDOM din (same saal me utne hi din, 3 seed).
// Sawaal: fayda trend ki jaankari se hai ya sirf "kam din trade" se? Usage: node t10rand.mjs
import { runShield, fmt, loadDk } from './shield.mjs';
import { daily, gateMap } from './hardstart.mjs';
const ys = [2021, 2022, 2023, 2024, 2025, 2026];
const DA = daily(loadDk(ys)), G = gateMap(DA, { kind: '20', th: 2, both: true });
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const tot = {};
for (const y of ys) {
  const M = loadDk([y]), M26 = { ...M, s: M.s.map(() => 0.26) };
  const y0 = Date.UTC(y, 0, 1) / 86400000, y1 = Date.UTC(y + 1, 0, 1) / 86400000;
  const days = DA.day.filter(d => d >= y0 && d < y1), nG = [...G.keys()].filter(d => d >= y0 && d < y1).length;
  const V = [['v1.13', new Map()], ['POSTHOC k20 dono', G]];
  for (const s0 of [11, 22, 33]) { seed = s0 * 7919; const pick = [...days].sort(() => rnd() - 0.5).slice(0, nG); V.push(['RANDOM seed' + s0, new Map(pick.map(d => [d, { both: true }]))]); }
  const out = [];
  for (const [nm, map] of V) for (const [sp, K] of [['own', M], ['0.26', M26]]) {
    const r = fmt(runShield(K, { tg: { map } })); const k = nm + ' ' + sp; tot[k] = tot[k] || { net: 0, dd: 0, hard: 0, blown: 0 };
    tot[k].net += r.net; tot[k].dd = Math.max(tot[k].dd, r.maxDD); tot[k].hard += r.hard; tot[k].blown += r.blown; out.push(`${k} ${r.net}/${r.maxDD}/h${r.hard}`);
  }
  console.log(y, 'gate din', nG, '/', days.length, '|', out.join(' | '));
}
for (const [k, v] of Object.entries(tot)) console.log('KUL', k.padEnd(24), JSON.stringify(v));
