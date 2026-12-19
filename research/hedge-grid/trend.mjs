// HEDGE GRID Part 2 (Ankush, 19 Dec 2026): "gold ek taraf bade move kare to GRIDHEDGEEA bada DD leta hai —
// DD ki pakki hadd chahiye, profit kam chalega; ulta trap kab khule, kya naya niyam?"
// 1) 2021–26 ke sabse bade ek-tarfa 5-din move dhoondo (UTC din, % me), 2) v3.1 aur naye niyam ka DD un dino me + poore 6 saal.
// Usage: node research/hedge-grid/trend.mjs > research/hedge-grid/trend-result.txt
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadM1, prep, run } from './bt.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SPLIT = Date.UTC(2024, 0, 1) / 1000;
const M = loadM1(), P = prep(M);

// --- 1) bade ek-tarfa move: 5 trading din, |close - open| % ---
const D = []; { let cur = null; for (let i = 0; i < M.n; i++) { const k = Math.floor(M.t[i] / 86400); if (!cur || cur.k !== k) { cur = { k, o: M.o[i], h: M.h[i], l: M.l[i], c: M.c[i], i0: i, i1: i }; D.push(cur); } else { cur.h = Math.max(cur.h, M.h[i]); cur.l = Math.min(cur.l, M.l[i]); cur.c = M.c[i]; cur.i1 = i; } } }
const W = 5, cands = [];
for (let d = 0; d + W - 1 < D.length; d++) { const a = D[d], b = D[d + W - 1]; let hi = -1e9, lo = 1e9; for (let q = d; q < d + W; q++) { hi = Math.max(hi, D[q].h); lo = Math.min(lo, D[q].l); } cands.push({ d, pct: 100 * (b.c - a.o) / a.o, usd: b.c - a.o, range: hi - lo }); }
cands.sort((x, y) => Math.abs(y.pct) - Math.abs(x.pct));
const EP = []; for (const c of cands) { if (EP.every((e) => Math.abs(e.d - c.d) >= W)) EP.push(c); if (EP.length === 10) break; }
EP.sort((x, y) => x.d - y.d);
const day = (k) => new Date(k * 86400000).toISOString().slice(0, 10);

export const V = [
  ['B  GRIDHEDGEEA v3.1 (gap 5+2, lot 1.5x, avgTP $5, max 12, DD $1000)', { gapMode: 'ladder' }],
  ['T1 B + ulta trap band jab trend tez (ST H1 ulta + ADX >= 25)', { gapMode: 'ladder', trendBlock: 25 }],
  ['T2 B + lot hadd 0.05', { gapMode: 'ladder', lotMax: 5 }],
  ['T3 B + chain stop $300 + 24 ghante ruko', { gapMode: 'ladder', ddUsd: 300, cooldownH: 24 }],
  ['T4 B + tez market (ATR H1 >= 1.8x ausat) par naya chain nahi, ghaate wala chain band', { gapMode: 'ladder', volBreak: 1.8, volClose: true }],
  ['T5 B + din ka nuksan $200 par us din band', { gapMode: 'ladder', dayLoss: 200 }],
  ['T6 B + khata peak se $750 (15%) neeche = sab band + 7 din ruko', { gapMode: 'ladder', acctDD: 750, pauseDays: 7 }],
  ['T7 B + ATR(H1) gap x1/x1.5/x2', { gapMode: 'atr' }],
  ['C1 T1 + T2 + T3', { gapMode: 'ladder', trendBlock: 25, lotMax: 5, ddUsd: 300, cooldownH: 24 }],
  ['C2 C1 + T6', { gapMode: 'ladder', trendBlock: 25, lotMax: 5, ddUsd: 300, cooldownH: 24, acctDD: 750 }],
  ['C3 1:1 lock + ATR gap + T1 + chain stop $300/24h + T6', { gapMode: 'atr', lock: true, trendBlock: 25, ddUsd: 300, cooldownH: 24, acctDD: 750 }],
  ['C4 C3 + ATR x2/x3/x4, TP $20, max 3 leg', { gapMode: 'atr', mults: [2, 3, 4], dist: 20, maxL: 3, lock: true, trendBlock: 25, ddUsd: 300, cooldownH: 24, acctDD: 750 }],
  ['R  C4 par chain stop $150 (trend-grid.mjs ka best)', { gapMode: 'atr', mults: [2, 3, 4], dist: 20, maxL: 3, lock: true, trendBlock: 25, ddUsd: 150, cooldownH: 24, acctDD: 750 }],
  ['P  Part 3: sirf 1 trend trade (hedge nahi), ADX >= 22, 7–17 UTC, ATR trailing 1.5 / 0.5, stop $150 (profit-grid.mjs ka best)', { gapMode: 'atr', lock: true, trendBlock: 25, ddUsd: 150, cooldownH: 24, acctDD: 750, atrUnits: true, noTP: true, entryAdx: 22, maxL: 1, trailStart: 1.5, trailGap: 0.5, sess: [7, 17] }],
  ['P3 Part 3: max 3 leg hedge + trailing (ADX >= 30, 7–17 UTC, ATR x2/3/4, trailing 1.5 / 0.5)', { gapMode: 'atr', mults: [2, 3, 4], lock: true, trendBlock: 25, ddUsd: 150, cooldownH: 24, acctDD: 750, atrUnits: true, noTP: true, entryAdx: 30, maxL: 3, trailStart: 1.5, trailGap: 0.5, sess: [7, 17] }],
];
if (process.argv.includes('--only')) { const k = process.argv[process.argv.indexOf('--only') + 1]; V.splice(0, V.length, ...V.filter(([n]) => n.split(' ')[0] === k)); }

function epDD(curve, ep) {
  const i0 = D[ep.d].i0, i1 = D[ep.d + W - 1].i1; let pk = curve[i0], dd = 0;
  for (let i = i0; i <= i1; i++) { if (curve[i] > pk) pk = curve[i]; if (pk - curve[i] > dd) dd = pk - curve[i]; }
  return { dd, chg: curve[i1] - curve[i0] };
}
const R = (x) => Math.round(x).toLocaleString('en-US');
const out = { episodes: EP.map((e) => ({ from: day(D[e.d].k), to: day(D[e.d + W - 1].k), pct: +e.pct.toFixed(1), usd: Math.round(e.usd) })), runs: {} };
console.log(`HEDGE GRID Part 2 — bade ek-tarfa move. Dukascopy XAUUSD M1 ${day(D[0].k)} -> ${day(D[D.length - 1].k)}, khata $5,000, swap $0.3`);
console.log('\nSabse bade 10 ek-tarfa 5-din move:');
out.episodes.forEach((e, j) => console.log(`  E${j + 1} ${e.from} -> ${e.to}: ${e.pct > 0 ? '+' : ''}${e.pct}% (${e.usd > 0 ? '+' : ''}$${e.usd})`));
for (const [sp, lab] of [[null, 'Dukascopy asli spread'], [0.26, 'fixed $0.26']]) {
  console.log(`\n=== ${lab} ===`);
  for (const [name, c] of V) {
    const r = run(M, P, { ...c, spread: sp, curve: true });
    const y = r.byYear, is = (y[2021] || 0) + (y[2022] || 0) + (y[2023] || 0), oos = (y[2024] || 0) + (y[2025] || 0) + (y[2026] || 0);
    const eps = EP.map((e) => epDD(r.curve, e));
    const key = `${sp ?? 'DK'}|${name.split(' ')[0]}`;
    out.runs[key] = { net: Math.round(r.net), dd: Math.round(r.maxDD), worstChain: Math.round(r.worstChain), worstYear: Math.round(Math.min(...Object.values(y))), is: Math.round(is), oos: Math.round(oos), legs: r.opened, chains: r.chains, tp: r.tpHits, stops: r.ddHits + r.eqHits, acct: r.acctStops, blown: r.blown, years: Object.fromEntries(Object.entries(y).map(([k, v]) => [k, Math.round(v)])), epDD: eps.map((e) => Math.round(e.dd)), epChg: eps.map((e) => Math.round(e.chg)) };
    const o = out.runs[key];
    console.log(`${name}\n   net ${R(o.net)} | maxDD ${R(o.dd)} | sabse bura chain ${R(o.worstChain)} | bura saal ${R(o.worstYear)} | IS ${R(o.is)} / OOS ${R(o.oos)} | legs ${o.legs} chains ${o.chains} TP ${o.tp} stop ${o.stops} khata-stop ${o.acct} blown ${o.blown}\n   ${Object.entries(o.years).map(([k, v]) => `${k.slice(2)}:${R(v)}`).join(' ')}\n   bade move me DD: ${o.epDD.map((v, j) => `E${j + 1} ${R(v)}`).join(' · ')} | sabse bura ${R(Math.max(...o.epDD))}`);
  }
}
if (!process.argv.includes('--only')) fs.writeFileSync(path.join(HERE, 'trend-results.json'), JSON.stringify(out, null, 1));
