/* SAMU Backtest Lab — FX PRIME Screener jaanch (27 Dec 2026, Ankush).
   Har pair, har 15m candle band hone par screen() (wahi niyam jo app me jaayega, feed jaise sirf aakhri 250 candle).
   Naya STRONG (pichhli candle par nahi tha) = ek "event"; usi pair + disha par 4 ghante tak dobara nahi gina.
   Entry = us candle ka close (+ spread BUY par / SELL par bhi aadha-aadha nahi: poora spread ek baar lagaya).
   Nateeja: (a) +1 ATR(1H) pehle ya −1 ATR(1H) pehle, 24 ghante me (ek hi 15m candle me dono = haar maana);
            (b) 4h aur 24h baad kitna chala (ATR(1H) me, disha ke hisaab se, spread kaat ke).
   Tulna: random (wahi pair, har 4 ghante, BUY aur SELL dono), "सिर्फ़ बड़ा trend" (plain bullish/bearish), aur har jaanch hata ke.
   Chalao: node research/screener/run.mjs <data-dir> [out.json] */
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';
import {screen} from '../screener/screener.js';
const TGT = +(process.env.TGT || 1), HZ = +(process.env.HZ || 24), ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const DIR = process.argv[2] || 'data/dukascopy-scr', OUT = process.argv[3] || 'research/screener/results.json';
/* Exness jaisa aam spread (price me) — andaaza, pair ke hisaab se */
const SPREAD = {XAUUSD: 0.20, BTCUSD: 6.4, US30: 2.0, USOIL: 0.014};
const spreadOf = p => SPREAD[p] ?? (/JPY$/.test(p) ? (/^(USD|EUR)/.test(p) ? 0.012 : 0.025) : (/^(EURUSD|GBPUSD|USDCHF|USDCAD|AUDUSD|NZDUSD)$/.test(p) ? 0.00012 : 0.00025));
function load(f){ const t = zlib.gunzipSync(fs.readFileSync(f)).toString().trim().split('\n'); t.shift();
  return t.map(l => { const v = l.split(',').map(Number); return {t: v[0] * 1000, o: v[1], h: v[2], l: v[3], c: v[4]} }) }
function toH1(b){ const out = []; let cur = null;
  for(const x of b){ const h = Math.floor(x.t / 3600e3) * 3600e3;
    if(!cur || cur.t !== h){ if(cur) out.push(cur); cur = {t: h, o: x.o, h: x.h, l: x.l, c: x.c} } else { cur.h = Math.max(cur.h, x.h); cur.l = Math.min(cur.l, x.l); cur.c = x.c } }
  if(cur) out.push(cur); return out }
function atrAt(b, i, n = 14){ let a = 0; const s = Math.max(1, i - 60); for(let k = s; k <= i; k++){ const t = Math.max(b[k].h - b[k].l, Math.abs(b[k].h - b[k - 1].c), Math.abs(b[k].l - b[k - 1].c)); a = k === s ? t : (a * (n - 1) + t) / n } return a }
function outcome(b, i, dir, atr1, sp){
  const e = b[i].c, up = e + TGT * atr1, dn = e - TGT * atr1; let hit = 0, te = b[i].t + HZ * 3600e3;
  for(let k = i + 1; k <= Math.min(b.length - 1, i + HZ * 4 + 8); k++){
    if(b[k].t - b[i].t > HZ * 3600e3 + 1) break;
    const hU = b[k].h >= up, hD = b[k].l <= dn;
    if(hU || hD) te = b[k].t + 900e3; if(hU && hD){ hit = -1; break } if(hU){ hit = dir; break } if(hD){ hit = -dir; break } }
  const fw = h => { let k = i; while(k + 1 < b.length && b[k + 1].t - b[i].t <= h * 3600e3) k++; return k > i ? (b[k].c - e) * dir : null };
  const r4 = fw(4), r24 = fw(24), spA = sp / atr1;
  /* hit ka nateeja R me: jeet +1, haar −1, dono se pehle 24h khatam = 24h ka bhaav; sab me se spread (ATR me) kaata */
  const rH = fw(HZ), res = (hit !== 0 ? hit : (rH ?? 0) / atr1 / TGT) - spA / TGT;   /* R = TGT ATR */
  return {hit, r4: r4 == null ? null : r4 / atr1 - spA, r24: r24 == null ? null : r24 / atr1 - spA, res, spA, te, hit0: hit};
}
const VARIANTS = {STRONG: {}, no_trend: {skip: {trend: 1}}, no_adx: {skip: {adx: 1}}, no_swing: {skip: {swing: 1}}, no_rsi: {skip: {rsi: 1}}, no_ema: {skip: {ema: 1}},
  only_trend: {skip: {adx: 1, swing: 1, rsi: 1, ema: 1, spike: 1}}, adx20: {rule: {adxMin: 20}}, adx30: {rule: {adxMin: 30}},
  breakout: {rule: {breakout: true}}, breakout_norsi: {rule: {breakout: true}, skip: {rsi: 1}}};
if(ONLY) for(const k of Object.keys(VARIANTS)) if(!ONLY.includes(k)) delete VARIANTS[k];
const P1 = Date.UTC(2025, 3, 1), P2 = Date.UTC(2026, 0, 1);
const per = t => t < P1 ? 'A' : t < P2 ? 'B' : 'C';
function agg(L){ const n = L.length; if(!n) return {n: 0};
  const w = L.filter(x => x.hit > 0).length, l = L.filter(x => x.hit < 0).length, m = a => a.reduce((s, x) => s + x, 0) / a.length;
  const r4 = L.map(x => x.r4).filter(x => x != null), r24 = L.map(x => x.r24).filter(x => x != null);
  return {n, win: w, loss: l, winPct: +(100 * w / Math.max(1, w + l)).toFixed(1), avgR: +m(L.map(x => x.res)).toFixed(3), sumR: +L.reduce((s, x) => s + x.res, 0).toFixed(1),
    r4: r4.length ? +m(r4).toFixed(3) : null, r24: r24.length ? +m(r24).toFixed(3) : null} }
const files = fs.readdirSync(DIR).filter(f => /_M15\.csv\.gz$/.test(f)).sort();
const ALL = {}; Object.keys(VARIANTS).forEach(k => ALL[k] = []); ALL.random = [];
const perPair = {}, live = {};
for(const f of files){
  const pair = f.replace('_M15.csv.gz', ''), b = load(path.join(DIR, f)), h = toH1(b), sp = spreadOf(pair);
  const prev = {}, last = {}; Object.keys(VARIANTS).forEach(k => { prev[k] = null; last[k] = {BULL: -1e15, BEAR: -1e15} });
  let hi = 0, lastRnd = -1e15; const t0 = Date.now();
  for(let i = 260; i < b.length - 1; i++){
    const tc = b[i].t + 900e3;                       /* is candle ke band hone ka samay */
    while(hi < h.length && h[hi].t + 3600e3 <= tc) hi++;   /* h[0..hi-1] band 1H */
    if(hi < 215) continue;
    if(tc - lastRnd >= 4 * 3600e3){ lastRnd = tc; const a1 = atrAt(h, hi - 1);   /* random = har 4 ghante dono disha (BUY + SELL) — bina andaaze ka asli aadhaar */
      if(a1 > 0) for(const dir of [1, -1]) ALL.random.push({pair, t: tc, dir, ...outcome(b, i, dir, a1, sp)}) }
    const b15 = b.slice(i - 249, i + 1), b1h = h.slice(Math.max(0, hi - 250), hi);
    for(const [k, o] of Object.entries(VARIANTS)){
      const s = screen(b15, b1h, o).sig;
      if(s && s !== prev[k] && tc - last[k][s] >= 4 * 3600e3){
        last[k][s] = tc; const dir = s === 'BULL' ? 1 : -1, a1 = atrAt(h, hi - 1);
        if(a1 > 0) ALL[k].push({pair, t: tc, dir, ...outcome(b, i, dir, a1, sp)});
      }
      prev[k] = s;
    }
    if(i === b.length - 2) live[pair] = screen(b15, b1h).sig;
  }
  perPair[pair] = agg((ALL.STRONG || []).filter(x => x.pair === pair));
  console.error(pair, b.length, 'bars', ((Date.now() - t0) / 1000).toFixed(1) + 's', JSON.stringify(perPair[pair]));
}
const R = {files: files.length, variants: {}, periods: {}, perPair, liveLast: live, spreads: Object.fromEntries(files.map(f => { const p = f.replace('_M15.csv.gz', ''); return [p, spreadOf(p)] }))};
for(const k of Object.keys(ALL)){ R.variants[k] = agg(ALL[k]); R.periods[k] = {A: agg(ALL[k].filter(x => per(x.t) === 'A')), B: agg(ALL[k].filter(x => per(x.t) === 'B')), C: agg(ALL[k].filter(x => per(x.t) === 'C'))} }
/* STRONG: din me kitne (32 pair) */
const days = new Set((ALL.STRONG || []).map(x => new Date(x.t).toISOString().slice(0, 10))).size;
R.strongPerDay = +((ALL.STRONG || []).length / Math.max(1, days)).toFixed(1);
R.groups = {}; for(const g of [['Forex', p => /^[A-Z]{6}$/.test(p) && !/^(XAUUSD|BTCUSD)$/.test(p)], ['Gold', p => p === 'XAUUSD'], ['BTC', p => p === 'BTCUSD'], ['US30', p => p === 'US30'], ['USOIL', p => p === 'USOIL']])
  R.groups[g[0]] = Object.fromEntries(Object.keys(ALL).map(k => [k, agg(ALL[k].filter(x => g[1](x.pair)))]));
fs.writeFileSync(OUT, JSON.stringify({random: ALL.random.map(x => ({t: x.t, r: x.res, sp: x.spA, pair: x.pair, dir: x.dir})), STRONG: ALL.STRONG.map(x => ({t: x.t, te: x.te, r: x.res, sp: x.spA, pair: x.pair, dir: x.dir}))}));
console.log(JSON.stringify({variants: R.variants, strongPerDay: R.strongPerDay, groups: R.groups}, null, 1));
