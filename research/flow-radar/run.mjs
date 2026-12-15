// AT FLOW RADAR — poora test: video default, controls, variants grid, in-sample / out-of-sample
// IS = 2021-01-03 -> 2023-12-31 (chunne ke liye), OOS = 2024-01-01 -> 2026-12-04 (sirf jaanch, dekh kar nahi chuna)
// Kharcha 3 tarah: DK = Dukascopy asli spread (avg ~$0.41), FX = fixed $0.26 (Exness jaisa), ZERO = spread 0 (sirf jaanch: koi kachcha edge hai?)
// Usage: node --max-old-space-size=6000 research/flow-radar/run.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadM1, prepare, run, stats } from './bt.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OOS = Date.UTC(2024, 0, 1) / 1000;
const COST = { DK: {}, FX: { fixedSpread: 0.26 }, ZERO: { fixedSpread: 1e-9 } };

const M = loadM1();
const P = prepare(M);
const out = { data: { bars: M.n, from: new Date(M.t[0] * 1000).toISOString(), to: new Date(M.t[M.n - 1] * 1000).toISOString() }, runs: {} };
const lines = [];
const log = s => { console.log(s); lines.push(s); };
const fmt = s => `n ${s.n}, net $${s.net}, PF ${s.pf}, jeet ${s.win}%, avg ${s.avgR}R, kul ${s.sumR}R, DD $${s.dd}`;
const years = s => Object.entries(s.byY).map(([y, v]) => `${y}: ${v.net >= 0 ? '+' : ''}$${v.net} (${v.R}R, ${v.n})`).join(' | ');

function split(opt) {
  const all = run(P, opt);
  const is = all.filter(x => x.t < OOS), oos = all.filter(x => x.t >= OOS);
  return { all: stats(all), is: stats(is), oos: stats(oos), why: all.reduce((a, x) => (a[x.why] = (a[x.why] || 0) + 1, a), {}) };
}

log(`Data: Dukascopy XAUUSD M1 ${out.data.from} -> ${out.data.to} (${out.data.bars} bar)`);

// 1) video default + controls, teeno kharche
const named = {
  VIDEO_DEFAULT: {},                                  // M15 zone, trend, score 50, LIQ + aadha + BE
  H1_ZONE: { zoneTF: 3600 },
  NO_ZONE_CONTROL: { zoneReq: false },               // zone ke bina: zone kuch jodta hai?
  RANDOM_DIR_CONTROL: { randomDir: true },           // same samay, sikke se disha
  NO_TREND: { trendReq: false },
};
for (const [cn, c] of Object.entries(COST)) {
  log(`\n=== Kharcha ${cn} ===`);
  for (const [nm, o] of Object.entries(named)) {
    const r = split({ ...o, ...c });
    out.runs[`${nm}|${cn}`] = r;
    log(`${nm.padEnd(19)} 6 saal: ${fmt(r.all)}`);
    log(`${''.padEnd(19)} IS: ${fmt(r.is)}`);
    log(`${''.padEnd(19)} OOS: ${fmt(r.oos)}`);
    log(`${''.padEnd(19)} saal: ${years(r.all)}  exits ${JSON.stringify(r.why)}`);
  }
}

// 2) grid: IS par chuno, OOS par jaancho
const grid = [];
for (const zoneTF of [900, 3600]) for (const trendReq of [true, false]) for (const minScore of [50, 70])
  for (const tpMode of ['LIQ', 'R2', 'R15']) for (const sweepLb of [12, 24]) for (const burstK of [1.5, 2.0])
    grid.push({ zoneTF, trendReq, minScore, tpMode, sweepLb, burstK });
const key = g => `${g.zoneTF === 900 ? 'M15' : 'H1'}|${g.trendReq ? 'trend' : 'noTrend'}|s${g.minScore}|${g.tpMode}|lb${g.sweepLb}|k${g.burstK}`;
out.grid = {};
for (const [cn, c] of Object.entries(COST)) {
  const rows = grid.map(g => ({ g: key(g), ...split({ ...g, ...c }) }));
  out.grid[cn] = rows.map(r => ({ g: r.g, all: r.all, is: r.is, oos: r.oos }));
  const okIS = rows.filter(r => r.is.n >= 150);
  const bothPlus = rows.filter(r => r.is.net > 0 && r.oos.net > 0);
  const isPlus = rows.filter(r => r.is.net > 0);
  const allPlus = rows.filter(r => r.all.net > 0);
  log(`\n=== Grid ${grid.length} combo, kharcha ${cn} ===`);
  log(`6 saal plus: ${allPlus.length}/${rows.length} · IS plus: ${isPlus.length} · IS aur OOS dono plus: ${bothPlus.length}`);
  const top = okIS.sort((a, b) => b.is.sumR - a.is.sumR).slice(0, 5);
  log('IS ke top 5 (kul R se) -> unka OOS:');
  for (const r of top) log(`  ${r.g.padEnd(32)} IS ${r.is.sumR}R ($${r.is.net}, PF ${r.is.pf}, n ${r.is.n}) -> OOS ${r.oos.sumR}R ($${r.oos.net}, PF ${r.oos.pf}, n ${r.oos.n})`);
  const best = [...rows].sort((a, b) => b.all.sumR - a.all.sumR)[0];
  log(`6 saal ka sabse achha (peeche dekh kar, OOS nahi): ${best.g} ${fmt(best.all)}`);
  log(`  saal: ${years(best.all)}`);
  if (bothPlus.length) for (const r of bothPlus) log(`  dono plus: ${r.g} IS ${fmt(r.is)} | OOS ${fmt(r.oos)}`);
}

fs.writeFileSync(path.join(HERE, 'results.json'), JSON.stringify(out, null, 1));
fs.writeFileSync(path.join(HERE, 'result.txt'), lines.join('\n') + '\n');
