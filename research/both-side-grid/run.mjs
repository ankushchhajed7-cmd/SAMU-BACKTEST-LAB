// node research/both-side-grid/run.mjs  — gold + US OIL, sab roop, results.json
import { simulate } from './engine.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const here = dirname(fileURLToPath(import.meta.url));

function loadGold() { // Dukascopy XAUUSD M1 bid, 2021-01-03 → 2026-12-04; nakli 00:00 UTC sapaat candle (GRID 30 Day 2) hatayi
  const raw = [];
  for (let y = 2021; y <= 2026; y++) {
    const lines = gunzipSync(readFileSync(join(here, `../../data/dukascopy/XAUUSD_M1_${y}.csv.gz`))).toString().split('\n');
    for (let i = 1; i < lines.length; i++) { const a = lines[i].split('\t'); if (a.length < 5) continue; raw.push({ t: +a[0] * 1000, o: +a[1], h: +a[2], l: +a[3], c: +a[4] }); }
  }
  return raw.filter((b, i) => !(i + 1 < raw.length && raw[i + 1].t - b.t > 6 * 36e5 && b.h === b.l && new Date(b.t).getUTCHours() === 0));
}
function loadOil() { // Dukascopy LIGHTCMDUSD M1 bid 1 Jan 2025 → 23 Dec 2026 (s6-recovery data)
  const lines = gunzipSync(readFileSync(join(here, '../s6-recovery/data/oil-2025-01-01_2026-12-23-bid.csv.gz'))).toString().split('\n');
  const out = [];
  for (let i = 1; i < lines.length; i++) { const a = lines[i].split(','); if (a.length < 5) continue; out.push({ t: +a[0], o: +a[1], h: +a[2], l: +a[3], c: +a[4] }); }
  return out;
}
const d = (t) => t ? new Date(t).toISOString().slice(0, 10) : '-';
const out = { meta: { made: new Date().toISOString() }, gold: {}, oil: {} };
function line(name, r) {
  const Y = Object.entries(r.yearly).map(([k, v]) => `${k}:${(v.endEq - v.startEq).toFixed(0)}`).join(' ');
  const w = r.worst;
  console.log(`${name.padEnd(30)} net ${r.net.toFixed(0).padStart(8)} (khula ${r.openFloat.toFixed(0)}) DD ${r.maxDD.toFixed(0).padStart(7)} [${d(r.ddPeakT)}→${d(r.ddTroughT)}] band ${r.closed} jeet ${r.winPct.toFixed(1)}% cap ${r.capCount}/${r.capLoss.toFixed(0)} maxTr ${r.maxTrades} (B${r.maxBuys}/S${r.maxSells} net ${r.maxNetLot.toFixed(2)}) lambi ${r.longestCycleDays.toFixed(1)}d @${d(r.longestStart)} >7d ${r.stuck7} >30d ${r.stuck30} kamEq ${r.worstEq.toFixed(0)} worst ${w ? w.minFloat.toFixed(0) + '@' + d(w.minAt) + (w.open ? '(khula)' : '') : '-'} | ${Y}`);
}
function slim(r) { const { yearly, ...rest } = r; return { ...rest, yearly: Object.fromEntries(Object.entries(yearly).map(([k, v]) => [k, { pl: +(v.endEq - v.startEq).toFixed(2), dd: +v.dd.toFixed(2) }])) }; }

const only = process.argv[2];
if (!only || only === 'gold') {
  const G = loadGold();
  console.log(`GOLD ${G.length} candle ${d(G[0].t)} → ${d(G[G.length - 1].t)}`);
  const g = { unit: 1, step: 1, spread: 0.20, tripleDay: 3 };
  const L2 = Date.UTC(2024, 11, 4);
  const list = [
    ['A 6 saal', { ...g, variant: 'A' }],
    ['A 2 saal (Dec24→Dec26)', { ...g, variant: 'A', from: L2 }],
    ['B 6 saal', { ...g, variant: 'B' }],
    ['B 2 saal', { ...g, variant: 'B', from: L2 }],
    ['A spread 0.40', { ...g, variant: 'A', spread: 0.40 }],
    ['A swap -0.30/raat', { ...g, variant: 'A', swapLong: -0.30, swapShort: -0.30 }],
    ['A max 10 trade', { ...g, variant: 'A', maxTrades: 10 }],
    ['A max 20 trade', { ...g, variant: 'A', maxTrades: 20 }],
    ['A cap $10', { ...g, variant: 'A', lossCap: 10 }],
    ['A cap $25', { ...g, variant: 'A', lossCap: 25 }],
    ['A cap $50', { ...g, variant: 'A', lossCap: 50 }],
    ['A cap $100', { ...g, variant: 'A', lossCap: 100 }],
    ['A max 10 + cap $25', { ...g, variant: 'A', maxTrades: 10, lossCap: 25 }],
    ['B cap $25', { ...g, variant: 'B', lossCap: 25 }],
    ['A ulta candle kram (jaanch)', { ...g, variant: 'A', path: 'rev' }],
    ['A seedha TP 0.25 (jaanch)', { ...g, variant: 'A', lockUsd: 0.25, tpUsd: 0.25 }],
  ];
  for (const [n, c] of list) { const r = simulate(G, c); line('GOLD ' + n, r); out.gold[n] = { cfg: c, ...slim(r) }; }
}
if (!only || only === 'oil') {
  const O = loadOil();
  console.log(`US OIL ${O.length} candle ${d(O[0].t)} → ${d(O[O.length - 1].t)}`);
  const o = { unit: 10, spread: 0.014, swapLong: 0, swapShort: -0.449, tripleDay: 5 };
  const list = [
    ['A $1 = 0.10 bhaav', { ...o, step: 0.10, variant: 'A' }],
    ['A $1 = 1.00 bhaav', { ...o, step: 1.00, variant: 'A' }],
    ['B $1 = 0.10 bhaav', { ...o, step: 0.10, variant: 'B' }],
    ['B $1 = 1.00 bhaav', { ...o, step: 1.00, variant: 'B' }],
    ['A 0.10 bina swap', { ...o, step: 0.10, variant: 'A', swapShort: 0 }],
    ['A 0.10 spread 0.03', { ...o, step: 0.10, variant: 'A', spread: 0.03 }],
    ['A 0.10 max 10 trade', { ...o, step: 0.10, variant: 'A', maxTrades: 10 }],
    ['A 0.10 max 20 trade', { ...o, step: 0.10, variant: 'A', maxTrades: 20 }],
    ['A 0.10 cap $10', { ...o, step: 0.10, variant: 'A', lossCap: 10 }],
    ['A 0.10 cap $25', { ...o, step: 0.10, variant: 'A', lossCap: 25 }],
    ['A 0.10 cap $50', { ...o, step: 0.10, variant: 'A', lossCap: 50 }],
    ['A 0.10 cap $100', { ...o, step: 0.10, variant: 'A', lossCap: 100 }],
    ['A 0.10 max 10 + cap $25', { ...o, step: 0.10, variant: 'A', maxTrades: 10, lossCap: 25 }],
    ['A 1.00 cap $25', { ...o, step: 1.00, variant: 'A', lossCap: 25 }],
    ['A 1.00 cap $100', { ...o, step: 1.00, variant: 'A', lossCap: 100 }],
  ];
  for (const [n, c] of list) { const r = simulate(O, c); line('OIL ' + n, r); out.oil[n] = { cfg: c, ...slim(r) }; }
}
if (!only) writeFileSync(join(here, 'results.json'), JSON.stringify(out, null, 1));
