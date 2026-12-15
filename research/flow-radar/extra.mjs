// AT FLOW RADAR — Part 2: "kuch achha dhundo" wali extra koshish (Ankush 15 Dec)
// Base = Part 1 ka IS-best (H1/M15 zone, trend, sweep lookback 24). Naye knob: session (London+NY / sirf NY),
// TP 3R, burst 2.5x, aur ULTA signal (kyunki ZERO kharche par video wali disha random se bhi kharab thi).
// Wahi IS (2021-2023) par chuno, OOS (2024 -> 4 Dec 2026) par jaancho.
// Usage: node --max-old-space-size=6000 research/flow-radar/extra.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadM1, prepare, run, stats } from './bt.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OOS = Date.UTC(2024, 0, 1) / 1000;
const COST = { DK: {}, FX: { fixedSpread: 0.26 } };
const M = loadM1();
const P = prepare(M);
const lines = [];
const log = s => { console.log(s); lines.push(s); };
const fmt = s => `n ${s.n}, net $${s.net}, PF ${s.pf}, jeet ${s.win}%, avg ${s.avgR}R, kul ${s.sumR}R, DD $${s.dd}`;
const years = s => Object.entries(s.byY).map(([y, v]) => `${y}: ${v.net >= 0 ? '+' : ''}$${v.net} (${v.R}R, ${v.n})`).join(' | ');

const grid = [];
for (const zoneTF of [900, 3600]) for (const session of [null, [7, 17], [12, 17]]) for (const tpMode of ['R2', 'R3', 'LIQ'])
  for (const reverse of [false, true]) for (const burstK of [2, 2.5])
    grid.push({ zoneTF, session, tpMode, reverse, burstK, sweepLb: 24, trendReq: true });
const key = g => `${g.zoneTF === 900 ? 'M15' : 'H1'}|${g.session ? g.session.join('-') + 'UTC' : 'allday'}|${g.tpMode}|${g.reverse ? 'ULTA' : 'video'}|k${g.burstK}`;
const out = {};
for (const [cn, c] of Object.entries(COST)) {
  const rows = grid.map(g => {
    const all = run(P, { ...g, ...c });
    return { g: key(g), all: stats(all), is: stats(all.filter(x => x.t < OOS)), oos: stats(all.filter(x => x.t >= OOS)) };
  });
  out[cn] = rows;
  log(`\n=== Part 2 grid ${grid.length} combo, kharcha ${cn} ===`);
  log(`6 saal plus: ${rows.filter(r => r.all.net > 0).length} · IS plus: ${rows.filter(r => r.is.net > 0).length} · IS aur OOS dono plus: ${rows.filter(r => r.is.net > 0 && r.oos.net > 0).length}`);
  const top = rows.filter(r => r.is.n >= 100).sort((a, b) => b.is.sumR - a.is.sumR).slice(0, 5);
  log('IS ke top 5 -> OOS:');
  for (const r of top) log(`  ${r.g.padEnd(34)} IS ${r.is.sumR}R ($${r.is.net}, PF ${r.is.pf}, n ${r.is.n}) -> OOS ${r.oos.sumR}R ($${r.oos.net}, PF ${r.oos.pf}, n ${r.oos.n})`);
  for (const r of rows.filter(r => r.is.net > 0 && r.oos.net > 0)) { log(`  DONO PLUS: ${r.g}`); log(`    6 saal ${fmt(r.all)}`); log(`    saal: ${years(r.all)}`); }
  const v = rows.filter(r => !r.g.includes('ULTA')), u = rows.filter(r => r.g.includes('ULTA'));
  const avg = a => (a.reduce((s, r) => s + r.all.avgR, 0) / a.length).toFixed(3);
  log(`video disha avg ${avg(v)}R/trade · ulta disha avg ${avg(u)}R/trade (36 combo har ek)`);
}
fs.writeFileSync(path.join(HERE, 'extra-results.json'), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(HERE, 'extra-result.txt'), lines.join('\n') + '\n');
