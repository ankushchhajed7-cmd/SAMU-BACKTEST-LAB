/* SAMU Backtest Lab — STRONG $10 TP: padosi jaanch (sirf Gold, BTC, US OIL — jahan $10 jaldi aata hai).
   Sawaal: STRICT + 48h ka chhota plus asli hai ya ek sanyog? Padosi niyam (24/48/72h, SL $10/$20, ADX 25/30/35) sab dekhe,
   har ek random disha (usi samay) ke 20 seed se tulna. Chalao: node research/strong-10tp/sens.mjs data/dukascopy-scr */
import fs from 'fs'; import path from 'path';
import {load} from './signals.mjs';
import {trade, makeValue, spreadOf} from './sim.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), DIR = process.argv[2] || 'data/dukascopy-scr';
const PAIRS = ['XAUUSD', 'BTCUSD', 'USOIL'], S = {}, SIG = {}, OPP = {};
for(const p of PAIRS){ S[p] = load(path.join(DIR, p + '_M15.csv.gz')); SIG[p] = JSON.parse(fs.readFileSync(path.join(HERE, 'signals', p + '.json')));
  const o = new Int8Array(S[p].length); for(const x of SIG[p]) o[x.i] = x.d; OPP[p] = o }
const value = makeValue(S);
function rng(seed){ let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
/* hours-stop + SL: trade() ka T48 sirf 48h; yahan chhota apna exit: H ghante / SL */
function tr(p, i, d, H, SL){
  const b = S[p], v = value(p, b[i].t), sp = spreadOf(p), c0 = b[i].c, pnl = q => d > 0 ? (q - c0 - sp) * v : (c0 - q - sp) * v;
  let swap = 0;
  for(let k = i + 1; k < b.length; k++){ const x = b[k];
    if(p === 'USOIL' && d < 0 && Math.floor(x.t / 86400e3) > Math.floor(b[k - 1].t / 86400e3)) swap -= 0.449 * (new Date(x.t).getUTCDay() === 6 ? 3 : 1);
    const w = d > 0 ? pnl(x.l) : pnl(x.h), be = d > 0 ? pnl(x.h) : pnl(x.l);
    if(SL && w <= -SL) return {k, pnl: -SL + swap};
    if(be >= 10) return {k, pnl: 10 + swap};
    if(H && x.t - b[i].t >= H * 3600e3) return {k, pnl: pnl(x.c) + swap} }
  const L = b.length - 1; return {k: L, pnl: pnl(b[L].c) + swap} }
const P1 = Date.UTC(2025, 3, 1), P2 = Date.UTC(2026, 0, 1);
function runPair(p, filt, H, SL, rnd){
  let free = -1, n = 0, net = 0, A = 0, B = 0, C = 0, win = 0; const R = rnd ? rng(rnd * 31 + p.length) : null;
  for(const x of SIG[p]){ if(x.i <= free || !filt(x)) continue; const d = R ? (R() < 0.5 ? 1 : -1) : x.d, r = tr(p, x.i, d, H, SL);
    free = r.k; n++; net += r.pnl; if(r.pnl > 0) win++; const t = S[p][x.i].t; if(t < P1) A += r.pnl; else if(t < P2) B += r.pnl; else C += r.pnl }
  return {n, win: +(100 * win / Math.max(1, n)).toFixed(1), net: +net.toFixed(0), A: +A.toFixed(0), B: +B.toFixed(0), C: +C.toFixed(0)} }
const strictF = adx => x => x.adx >= adx && (x.d > 0 ? x.rsi >= 58 && x.rsi <= 70 : x.rsi >= 30 && x.rsi <= 42) && x.bo === x.d;
const FILTERS = {STRONG: x => true, 'STRICT ADX25': strictF(25), 'STRICT ADX30': strictF(30), 'STRICT ADX35': strictF(35)};
const EXITS = {'24h': [24, 0], '48h': [48, 0], '72h': [72, 0], 'SL $10': [0, 10], 'SL $20': [0, 20], '48h + SL $20': [48, 20]};
const out = {}; const lines = [];
for(const p of PAIRS) for(const [fn, f] of Object.entries(FILTERS)) for(const [en, [H, SL]] of Object.entries(EXITS)){
  const s = runPair(p, f, H, SL, 0), rs = []; for(let k = 1; k <= 20; k++) rs.push(runPair(p, f, H, SL, k).net);
  rs.sort((a, b) => a - b); const beat = rs.filter(x => x < s.net).length;
  const o = {...s, rndMed: rs[10], rndP10: rs[2], rndP90: rs[17], beatRandom: beat + '/20'}; (out[p] = out[p] || {})[fn + ' · ' + en] = o;
  lines.push([p, fn, en, JSON.stringify(o)].join(' | ')) }
fs.writeFileSync(path.join(HERE, 'sens-results.json'), JSON.stringify(out, null, 1));
console.log(lines.join('\n'));
