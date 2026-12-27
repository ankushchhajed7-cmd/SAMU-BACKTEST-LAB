/* SAMU Backtest Lab — STRONG $10 TP jaanch (27 Dec 2026, Ankush).
   Ankush: manual 0.01 trade sirf screener ke STRONG BUY / STRONG SELL ki disha me, har pair alag, ek pair par ek trade,
   +$10 par band, 1–2 din ya zyada hold. "दिन में 1 या 2 ही ट्रेड लूँगा जब मुझे परफेक्ट लगेगा".
   Pehle: node research/strong-10tp/signals.mjs data/dukascopy-scr   (signals/ cache, git me nahi)
   Phir:  node research/strong-10tp/sim.mjs data/dukascopy-scr [results.json]   |   --selftest
   Data: Dukascopy M15 bid 1 Jul 2024 → 24/26 Dec 2026, 32 pair (screener jaanch wala hi).
   P/L: 0.01 lot. BUY = ask (bid + spread) par khula, bid par band; SELL ulta. Ek 15m candle me TP aur SL dono = SL (bura maana).
   Swap: sirf US OIL SELL −$0.449 / raat (Exness USOILm, Shukravaar 3x) — baaki pair par swap 0 maana (nights alag gine). */
import fs from 'fs'; import path from 'path';
import {load} from './signals.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname);
const DIR = process.argv[2] || 'data/dukascopy-scr', OUT = process.argv[3] || path.join(HERE, 'results.json');
export const TP = +(process.env.TP || 10), SEEDS = +(process.env.SEEDS || 20);
const SPREAD = {XAUUSD: 0.20, BTCUSD: 6.4, US30: 2.0, USOIL: 0.014};
export const spreadOf = p => SPREAD[p] ?? (/JPY$/.test(p) ? (/^(USD|EUR)/.test(p) ? 0.012 : 0.025) : (/^(EURUSD|GBPUSD|USDCHF|USDCAD|AUDUSD|NZDUSD)$/.test(p) ? 0.00012 : 0.00025));
export const groupOf = p => p === 'XAUUSD' ? 'Gold' : p === 'BTCUSD' ? 'BTC' : p === 'USOIL' ? 'US OIL' : p === 'US30' ? 'US30' : 'Forex';
const P1 = Date.UTC(2025, 3, 1), P2 = Date.UTC(2026, 0, 1);
const per = t => t < P1 ? 'A' : t < P2 ? 'B' : 'C';
const IST = 5.5 * 3600e3, dayOf = t => Math.floor((t + IST) / 86400e3);
/* $ per 1.0 bhaav, 0.01 lot */
export function makeValue(series){
  const close = sym => { const b = series[sym]; return t => { let lo = 0, hi = b.length - 1; if(t <= b[0].t) return b[0].c;
      while(lo < hi){ const m = (lo + hi + 1) >> 1; if(b[m].t <= t) lo = m; else hi = m - 1 } return b[lo].c } };
  const q2usd = {USD: () => 1};
  for(const c of ['EUR', 'GBP', 'AUD', 'NZD']) if(series[c + 'USD']){ const f = close(c + 'USD'); q2usd[c] = t => f(t) }
  for(const c of ['JPY', 'CHF', 'CAD']) if(series['USD' + c]){ const f = close('USD' + c); q2usd[c] = t => 1 / f(t) }
  return (pair, t) => pair === 'XAUUSD' ? 1 : pair === 'BTCUSD' ? 0.01 : pair === 'USOIL' ? 10 : pair === 'US30' ? 0.01 : 1000 * q2usd[pair.slice(3)](t);
}
/* ek trade: b = bars, i = entry candle (close par), d = +1 BUY / −1 SELL, v = $ per bhaav, sp = spread (bhaav), ex = exit niyam
   ex.mode: HOLD | FLIP (ulta STRONG aate hi us candle ke close par band) | SL10 (−$10 par band) | BE (+$6 chhoo kar SL = $0)
            | T48 (48 ghante me TP nahi to us candle ke close par band — "1–2 din hold")
   opp = Int8Array: har candle par screener (+1 BULL / −1 BEAR / 0) — FLIP ke liye */
export function trade(b, i, d, v, sp, ex, opp, swapS = 0){
  const c0 = b[i].c, pnl = p => d > 0 ? (p - c0 - sp) * v : (c0 - p - sp) * v;    /* p = bid */
  let mae = 0, be = false, swap = 0, nights = 0;
  for(let k = i + 1; k < b.length; k++){
    const x = b[k];
    const midnight = Math.floor(x.t / 86400e3) > Math.floor(b[k - 1].t / 86400e3);
    if(midnight){ nights++; const wd = new Date(x.t).getUTCDay(); if(d < 0 && swapS){ swap -= swapS * (wd === 6 || (wd === 1 && new Date(b[k - 1].t).getUTCDay() === 5) ? 3 : 1) } }
    const worst = d > 0 ? pnl(x.l) : pnl(x.h), best = d > 0 ? pnl(x.h) : pnl(x.l);
    const sl = ex.mode === 'SL10' ? -10 : (ex.mode === 'BE' && be) ? 0 : null;
    if(sl != null && worst <= sl){ mae = Math.min(mae, sl); return {k, how: 'SL', pnl: sl + swap, mae, nights, swap, hrs: (x.t - b[i].t) / 3600e3} }
    mae = Math.min(mae, worst);
    if(best >= TP) return {k, how: 'TP', pnl: TP + swap, mae, nights, swap, hrs: (x.t - b[i].t) / 3600e3};
    if(ex.mode === 'BE' && best >= 6) be = true;     /* agli candle se SL $0 */
    if(ex.mode === 'T48' && x.t - b[i].t >= 48 * 3600e3) return {k, how: 'TIME', pnl: pnl(x.c) + swap, mae, nights, swap, hrs: (x.t - b[i].t) / 3600e3};
    if(ex.mode === 'FLIP' && opp[k] === -d) return {k, how: 'FLIP', pnl: pnl(x.c) + swap, mae, nights, swap, hrs: (x.t - b[i].t) / 3600e3};
  }
  const L = b.length - 1;
  return {k: L, how: 'OPEN', pnl: pnl(b[L].c) + swap, mae, nights, swap, hrs: (b[L].t - b[i].t) / 3600e3};
}
function rng(seed){ let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
function agg(L){
  const n = L.length; if(!n) return {n: 0};
  const by = h => L.filter(x => x.how === h), tp = by('TP'), open = by('OPEN');
  const hs = tp.map(x => x.hrs).sort((a, b) => a - b), q = p => hs.length ? +hs[Math.min(hs.length - 1, Math.floor(p * hs.length))].toFixed(1) : null;
  const sum = a => a.reduce((s, x) => s + x, 0);
  const closed = L.filter(x => x.how !== 'OPEN');
  return {n, tpPct: +(100 * tp.length / n).toFixed(1), sl: by('SL').length, flip: by('FLIP').length, time: by('TIME').length, open: open.length,
    openPnl: +sum(open.map(x => x.pnl)).toFixed(0), worstOpen: open.length ? +Math.min(...open.map(x => x.pnl)).toFixed(0) : 0,
    oldestOpenDays: open.length ? +(Math.max(...open.map(x => x.hrs)) / 24).toFixed(0) : 0,
    hrsMed: q(0.5), hrsP90: q(0.9), hrsMax: hs.length ? +hs[hs.length - 1].toFixed(0) : null,
    worstMae: +Math.min(...L.map(x => x.mae)).toFixed(0), maeMed: +[...L.map(x => x.mae)].sort((a, b) => a - b)[Math.floor(n / 2)].toFixed(1),
    maeBeyond50: +(100 * L.filter(x => x.mae <= -50).length / n).toFixed(1),
    closedPnl: +sum(closed.map(x => x.pnl)).toFixed(0), net: +sum(L.map(x => x.pnl)).toFixed(0), perTrade: +(sum(L.map(x => x.pnl)) / n).toFixed(2),
    nightsAvg: +(sum(L.map(x => x.nights)) / n).toFixed(1), swap: +sum(L.map(x => x.swap)).toFixed(0)};
}
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null };
/* random ke 20 seed: har number ka median */
function aggMed(runs){ const keys = Object.keys(runs[0] || {}); const o = {};
  for(const k of keys) o[k] = typeof runs[0][k] === 'number' ? +median(runs.map(r => r[k] ?? 0)).toFixed(2) : runs[0][k];
  o.netP10 = +[...runs.map(r => r.net)].sort((a, b) => a - b)[Math.floor(runs.length * 0.1)].toFixed(0);
  o.netP90 = +[...runs.map(r => r.net)].sort((a, b) => a - b)[Math.floor(runs.length * 0.9)].toFixed(0);
  o.netBest = Math.max(...runs.map(r => r.net)); o.netWorst = Math.min(...runs.map(r => r.net)); return o }

/* ---------- selftest ---------- */
function selftest(){
  let ok = 0, bad = 0; const eq = (a, b, m) => { if(Math.abs(a - b) < 1e-6){ ok++ } else { bad++; console.log('FAIL', m, a, b) } };
  const T = 1767225600000, mk = arr => arr.map((x, j) => ({t: T + j * 900e3, o: x[0], h: x[1], l: x[2], c: x[3]}));
  /* gold: BUY 100 par (ask 100.2), TP ke liye bid 110.2 chahiye */
  const b = mk([[100,100,100,100],[100,105,95,100],[100,110.19,99,110],[110,110.2,109,110]]);
  const z = new Int8Array(b.length);
  let r = trade(b, 0, 1, 1, 0.2, {mode: 'HOLD'}, z); eq(r.k, 3, 'TP candle'); eq(r.pnl, 10, 'TP $10'); eq(r.mae, -5.2, 'MAE 95 - 100.2');
  r = trade(b, 0, -1, 1, 0.2, {mode: 'HOLD'}, z); eq(r.k, 3, 'SELL open end'); eq(r.how === 'OPEN' ? 1 : 0, 1, 'SELL open'); eq(r.pnl, 100 - 110 - 0.2, 'SELL open P/L');
  r = trade(b, 0, -1, 1, 0.2, {mode: 'SL10'}, z); eq(r.k, 2, 'SELL SL candle'); eq(r.pnl, -10, 'SL −$10');
  /* TP aur SL ek candle me = SL */
  const b2 = mk([[100,100,100,100],[100,111,89,100]]);
  r = trade(b2, 0, 1, 1, 0.2, {mode: 'SL10'}, new Int8Array(2)); eq(r.pnl, -10, 'dono = SL');
  /* BE: +6 chhoo kar wapas 100 → $0 */
  const b3 = mk([[100,100,100,100],[100,106.3,100,106],[106,106,99,100]]);
  r = trade(b3, 0, 1, 1, 0.2, {mode: 'BE'}, new Int8Array(3)); eq(r.pnl, 0, 'BE $0'); eq(r.how === 'SL' ? 1 : 0, 1, 'BE how');
  /* FLIP: candle 2 par BEAR → BUY band close par */
  const o = new Int8Array(4); o[2] = -1;
  r = trade(b, 0, 1, 1, 0.2, {mode: 'FLIP'}, o); eq(r.k, 2, 'FLIP k'); eq(r.pnl, 110 - 100.2, 'FLIP close'); /* candle 2 close 110 → +9.8 */
  /* T48: 48 ghante baad band */
  const b5 = mk(Array.from({length: 200}, () => [100, 101, 99, 100]));
  r = trade(b5, 0, 1, 1, 0.2, {mode: 'T48'}, new Int8Array(200)); eq(r.k, 192, 'T48 k'); eq(r.pnl, -0.2, 'T48 pnl');
  /* US OIL: $10 = 1.00 bhaav; v = 10; SELL swap 0.449 raat */
  const b4 = [{t: Date.UTC(2026, 0, 6, 23, 45), o: 60, h: 60, l: 60, c: 60}, {t: Date.UTC(2026, 0, 7, 0, 0), o: 60, h: 60, l: 58.9, c: 59}];
  r = trade(b4, 0, -1, 10, 0.014, {mode: 'HOLD'}, new Int8Array(2), 0.449); eq(r.how === 'TP' ? 1 : 0, 1, 'oil TP'); eq(r.pnl, 10 - 0.449, 'oil swap 1 raat'); eq(r.nights, 1, 'nights');
  /* EURUSD: v = 1000 → $10 = 0.0100 */
  const vv = makeValue({}); eq(vv('XAUUSD', 0), 1, 'gold v'); eq(vv('USOIL', 0), 10, 'oil v'); eq(vv('BTCUSD', 0), 0.01, 'btc v'); eq(vv('EURUSD', 0), 1000, 'eurusd v');
  const v2 = makeValue({USDJPY: [{t: 0, c: 150}]}); eq(v2('USDJPY', 5), 1000 / 150, 'usdjpy v');
  console.log('selftest', ok, 'PASS', bad, 'FAIL'); process.exit(bad ? 1 : 0);
}
if(process.argv.includes('--selftest') && process.argv[1].endsWith('sim.mjs')) selftest();

/* ---------- main ---------- */
if(process.argv[1] && process.argv[1].endsWith('sim.mjs')) main();
function main(){
const files = fs.readdirSync(DIR).filter(f => /_M15\.csv\.gz$/.test(f)).sort();
const S = {}, SIG = {}, OPP = {}, STRICT = {};
for(const f of files){ const p = f.replace('_M15.csv.gz', ''); S[p] = load(path.join(DIR, f)) }
const value = makeValue(S);
const isStrict = x => x.adx >= 30 && (x.d > 0 ? x.rsi >= 58 && x.rsi <= 70 : x.rsi >= 30 && x.rsi <= 42) && x.bo === x.d;
for(const p of Object.keys(S)){
  const rows = JSON.parse(fs.readFileSync(path.join(HERE, 'signals', p + '.json')));
  const o = new Int8Array(S[p].length); for(const x of rows) o[x.i] = x.d; OPP[p] = o;
  SIG[p] = rows; STRICT[p] = rows.filter(isStrict);
}
const PAIRS = Object.keys(S), EXITS = ['HOLD', 'FLIP', 'SL10', 'BE', 'T48'];
const mkT = (p, i, d, ex) => { const r = trade(S[p], i, d, value(p, S[p][i].t), spreadOf(p), {mode: ex}, OPP[p], p === 'USOIL' ? 0.449 : 0);
  return {pair: p, t: S[p][i].t + 900e3, te: S[p][r.k].t + 900e3, d, i, ...r} };
/* Policy ALL: har pair alag, pair khaali + STRONG dikh raha = trade. */
function polAll(ex, list = SIG){ const T = [];
  for(const p of PAIRS){ let free = -1; for(const x of list[p]){ if(x.i <= free) continue; const tr = mkT(p, x.i, x.d, ex); T.push(tr); free = tr.k } }
  return T }
/* Random A: wahi candle (STRONG dikhne ka samay), disha sikka. Random B: koi bhi candle, chance = STRONG candle ka hissa, disha sikka. */
function polAllRandom(ex, seed, sameTime){ const R = rng(seed * 7919 + (sameTime ? 1 : 2)), T = [];
  for(const p of PAIRS){ const b = S[p]; let free = -1;
    if(sameTime){ for(const x of SIG[p]){ if(x.i <= free) continue; const tr = mkT(p, x.i, R() < 0.5 ? 1 : -1, ex); T.push(tr); free = tr.k } }
    else { const q = SIG[p].length / (b.length - 260); const first = SIG[p][0]?.i ?? 260;
      for(let i = first; i < b.length - 1; i++){ if(i <= free || R() >= q) continue; const tr = mkT(p, i, R() < 0.5 ? 1 : -1, ex); T.push(tr); free = tr.k } } }
  return T }
/* Policy DAY(n): sab pair mila ke, din (IST) me max n naye trade; jo STRONG pehle aaye (pair khaali ho to) wahi. */
function polDay(ex, n, list = SIG){
  const ev = []; for(const p of PAIRS) for(const x of list[p]) ev.push([S[p][x.i].t, p, x]);
  ev.sort((a, b) => a[0] - b[0]);
  const T = [], busy = {}, cnt = {};
  for(const [t, p, x] of ev){ const dd = dayOf(t + 900e3); if((cnt[dd] || 0) >= n) continue; if((busy[p] ?? -1) >= x.i) continue;
    const tr = mkT(p, x.i, x.d, ex); T.push(tr); busy[p] = tr.k; cnt[dd] = (cnt[dd] || 0) + 1 }
  return T }
/* Random DAY(n): wahi STRONG ke samay (jis din jitne liye gaye), par pair aur disha sikke se — matlab "usi samay koi bhi pair, koi bhi disha" */
function polDayRandom(ex, n, seed, list = SIG){
  const R = rng(seed * 104729 + n), ev = []; for(const p of PAIRS) for(const x of list[p]) ev.push([S[p][x.i].t, p, x]);
  ev.sort((a, b) => a[0] - b[0]);
  const T = [], busy = {}, cnt = {};
  for(const [t] of ev){ const dd = dayOf(t + 900e3); if((cnt[dd] || 0) >= n) continue;
    for(let tries = 0; tries < 8; tries++){ const p = PAIRS[Math.floor(R() * PAIRS.length)], b = S[p];
      let lo = 0, hi = b.length - 1; while(lo < hi){ const m = (lo + hi + 1) >> 1; if(b[m].t <= t) lo = m; else hi = m - 1 }
      if(Math.abs(b[lo].t - t) > 3600e3 || lo >= b.length - 1 || (busy[p] ?? -1) >= lo) continue;
      const tr = mkT(p, lo, R() < 0.5 ? 1 : -1, ex); T.push(tr); busy[p] = tr.k; cnt[dd] = (cnt[dd] || 0) + 1; break } }
  return T }
/* poore khaate ka hisaab (sab pair ek saath): ek saath kitne khule, sabse bura floating (har ghante, us ghante ka close) */
function account(T){
  if(!T.length) return {};
  const t0 = Math.min(...T.map(x => x.t)), t1 = Math.max(...T.map(x => x.te)), H = Math.ceil((t1 - t0) / 3600e3) + 2;
  const flo = new Float64Array(H), opn = new Int32Array(H), real = new Float64Array(H);
  for(const x of T){ const b = S[x.pair], v = value(x.pair, b[x.i].t), sp = spreadOf(x.pair), c0 = b[x.i].c;
    for(let k = x.i + 1; k <= x.k; k++){ if(k < x.k && Math.floor(b[k].t / 3600e3) === Math.floor(b[k + 1].t / 3600e3)) continue;
      const h = Math.floor((b[k].t - t0) / 3600e3); if(h < 0 || h >= H) continue;
      if(k === x.k && x.how !== 'OPEN') continue;
      flo[h] += x.d > 0 ? (b[k].c - c0 - sp) * v : (c0 - b[k].c - sp) * v; opn[h]++ }
    const he = Math.floor((x.te - t0) / 3600e3); if(x.how !== 'OPEN' && he < H) real[he] += x.pnl }
  let cum = 0, peak = 0, dd = 0, worstFlo = 0, maxOpen = 0, eqMin = 0, eq = [];
  for(let h = 0; h < H; h++){ cum += real[h]; const e = cum + flo[h]; peak = Math.max(peak, e); dd = Math.min(dd, e - peak); worstFlo = Math.min(worstFlo, flo[h]); maxOpen = Math.max(maxOpen, opn[h]); eqMin = Math.min(eqMin, e) }
  return {maxOpen, worstFloating: +worstFlo.toFixed(0), maxDD: +dd.toFixed(0), lowestEquity: +eqMin.toFixed(0), endEquity: +(cum + flo[H - 1]).toFixed(0)};
}
const byGroup = T => Object.fromEntries(['Gold', 'BTC', 'US OIL', 'US30', 'Forex'].map(g => [g, agg(T.filter(x => groupOf(x.pair) === g))]));
const byPair = T => Object.fromEntries(PAIRS.map(p => [p, agg(T.filter(x => x.pair === p))]));
const byPer = T => Object.fromEntries(['A', 'B', 'C'].map(k => [k, agg(T.filter(x => per(x.t) === k))]));
const R = {made: new Date().toISOString(), tp: TP, seeds: SEEDS, data: {}, spreads: {}, tpMove: {}, policies: {}};
for(const p of PAIRS){ const b = S[p]; R.data[p] = [new Date(b[0].t).toISOString().slice(0, 10), new Date(b[b.length - 1].t).toISOString().slice(0, 16)];
  R.spreads[p] = +(spreadOf(p) * value(p, b[b.length - 1].t)).toFixed(3); R.tpMove[p] = +(TP / value(p, b[b.length - 1].t)).toPrecision(4) }
const run = (name, fn, rfn) => {
  R.policies[name] = {};
  for(const ex of EXITS){
    const T = fn(ex), o = {all: agg(T), groups: byGroup(T), periods: byPer(T), account: account(T)};
    if(ex === 'HOLD') o.pairs = byPair(T);
    if(rfn){ const rs = [], rg = {}, ra = []; for(let s = 1; s <= SEEDS; s++){ const X = rfn(ex, s); rs.push(agg(X)); ra.push(account(X)); const g = byGroup(X); for(const k in g){ (rg[k] = rg[k] || []).push(g[k]) } }
      o.random = aggMed(rs); o.randomGroups = Object.fromEntries(Object.entries(rg).map(([k, v]) => [k, aggMed(v.filter(x => x.n))]));
      o.randomAccount = Object.fromEntries(Object.keys(ra[0]).map(k => [k, median(ra.map(a => a[k]))]));
      if(ex === 'HOLD'){ const rp = {}; for(let s = 1; s <= Math.min(SEEDS, 10); s++){ const X = rfn(ex, s); for(const p of PAIRS){ (rp[p] = rp[p] || []).push(agg(X.filter(x => x.pair === p))) } }
        o.randomPairs = Object.fromEntries(Object.entries(rp).map(([k, v]) => [k, aggMed(v.filter(x => x.n))])) } }
    R.policies[name][ex] = o;
    console.error(name, ex, JSON.stringify(o.all), rfn ? 'RND ' + JSON.stringify({tpPct: o.random.tpPct, net: o.random.net, open: o.random.open, worstMae: o.random.worstMae}) : '');
  } };
run('ALL', ex => polAll(ex), (ex, s) => polAllRandom(ex, s, true));
run('ALL_rndTime', ex => polAllRandom(ex, 999, false), null);
run('DAY1', ex => polDay(ex, 1), (ex, s) => polDayRandom(ex, 1, s));
run('DAY2', ex => polDay(ex, 2), (ex, s) => polDayRandom(ex, 2, s));
run('STRICT_DAY2', ex => polDay(ex, 2, STRICT), (ex, s) => polDayRandom(ex, 2, s, STRICT));
R.strictCandles = Object.values(STRICT).reduce((s, a) => s + a.length, 0); R.strongCandles = Object.values(SIG).reduce((s, a) => s + a.length, 0);
fs.writeFileSync(OUT, JSON.stringify(R, null, 1));
console.error('wrote', OUT);
}
