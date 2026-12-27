/* SAMU Backtest Lab — STRONG $10 TP (27 Dec 2026, Ankush).
   Step 1: har pair, har band 15m candle par screener ka STRONG (wahi screen() jo app me hai, feed jaisa 250 candle)
   + strict jaanch ke liye ADX, RSI, 1H EMA50 ke upar/neeche, 24h breakout. Cache: signals/<PAIR>.json
   Chalao: node research/strong-10tp/signals.mjs data/dukascopy-scr */
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';
import {screen} from '../screener/screener.js';
const DIR = process.argv[2] || 'data/dukascopy-scr', OUTD = path.join(path.dirname(new URL(import.meta.url).pathname), 'signals');
fs.mkdirSync(OUTD, {recursive: true});
export function load(f){ const t = zlib.gunzipSync(fs.readFileSync(f)).toString().trim().split('\n'); t.shift();
  return t.map(l => { const v = l.split(',').map(Number); return {t: v[0] * 1000, o: v[1], h: v[2], l: v[3], c: v[4]} }) }
export function toH1(b){ const out = []; let cur = null;
  for(const x of b){ const h = Math.floor(x.t / 3600e3) * 3600e3;
    if(!cur || cur.t !== h){ if(cur) out.push(cur); cur = {t: h, o: x.o, h: x.h, l: x.l, c: x.c} } else { cur.h = Math.max(cur.h, x.h); cur.l = Math.min(cur.l, x.l); cur.c = x.c } }
  if(cur) out.push(cur); return out }
if(process.argv[1] && process.argv[1].endsWith('signals.mjs')){
  const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
  for(const f of fs.readdirSync(DIR).filter(f => /_M15\.csv\.gz$/.test(f)).sort()){
    const pair = f.replace('_M15.csv.gz', ''); if(ONLY && !ONLY.includes(pair)) continue;
    const t0 = Date.now(), b = load(path.join(DIR, f)), h = toH1(b), rows = [];
    let hi = 0;
    for(let i = 260; i < b.length; i++){
      const tc = b[i].t + 900e3;
      while(hi < h.length && h[hi].t + 3600e3 <= tc) hi++;
      if(hi < 215) continue;
      const b15 = b.slice(i - 249, i + 1), b1h = h.slice(Math.max(0, hi - 250), hi);
      const s = screen(b15, b1h); if(!s.sig) continue;
      const C = Object.fromEntries(s.checks.map(c => [c.k, c.x]));
      const pv = b1h.slice(-25, -1), hh = Math.max(...pv.map(x => x.h)), ll = Math.min(...pv.map(x => x.l));
      rows.push({i, t: tc, d: s.sig === 'BULL' ? 1 : -1, adx: +C.adx.adx.toFixed(1), rsi: +C.rsi.rsi.toFixed(1),
        e50: C.trend.px > C.trend.e50 ? 1 : C.trend.px < C.trend.e50 ? -1 : 0, bo: C.trend.px > hh ? 1 : C.trend.px < ll ? -1 : 0});
    }
    fs.writeFileSync(path.join(OUTD, pair + '.json'), JSON.stringify(rows));
    console.error(pair, b.length, 'bars', rows.length, 'STRONG candles', ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
}
