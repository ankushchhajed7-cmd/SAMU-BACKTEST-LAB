/* SAMU Backtest Lab — Screener STRONG + 6th niyam order flow (Ankush 27 Dec 2026 "हाँ, जाँच करो").
   Gold / US OIL / BTC: Binance futures taker-buy % (pichhle 1 ghante ki 12 band 5m candle) > 55% BULL / < 45% BEAR.
   Sirf us samay se jab Binance data hai (BTC Jul 2024, gold 11 Dec 2025, US OIL 1 Apr 2026). Naap run.mjs jaisa: +1/−1 ATR(1H) 24h, spread.
   Chalao: node research/screener/flow-strong.mjs */
import fs from 'fs'; import zlib from 'zlib';
import {screen} from './screener.js';
const P = [['XAUUSD', 'XAUUSDT', 0.20], ['USOIL', 'CLUSDT', 0.014], ['BTCUSD', 'BTCUSDT', 6.4]];
const load = f => { const t = zlib.gunzipSync(fs.readFileSync(f)).toString().trim().split('\n'); t.shift(); return t.map(l => { const v = l.split(',').map(Number); return {t: v[0] * 1000, o: v[1], h: v[2], l: v[3], c: v[4]} }) };
function toH1(b){ const out = []; let cur = null; for(const x of b){ const h = Math.floor(x.t / 3600e3) * 3600e3; if(!cur || cur.t !== h){ if(cur) out.push(cur); cur = {t: h, o: x.o, h: x.h, l: x.l, c: x.c} } else { cur.h = Math.max(cur.h, x.h); cur.l = Math.min(cur.l, x.l); cur.c = x.c } } if(cur) out.push(cur); return out }
function atrAt(b, i, n = 14){ let a = 0; const s = Math.max(1, i - 60); for(let k = s; k <= i; k++){ const t = Math.max(b[k].h - b[k].l, Math.abs(b[k].h - b[k - 1].c), Math.abs(b[k].l - b[k - 1].c)); a = k === s ? t : (a * (n - 1) + t) / n } return a }
function outcome(b, i, dir, a, sp){ const e = b[i].c; let hit = 0, k;
  for(k = i + 1; k < b.length; k++){ if(b[k].t - b[i].t > 24 * 3600e3){ k--; break } const u = b[k].h >= e + a, d = b[k].l <= e - a; if(u && d){ hit = -1; break } if(u){ hit = dir; break } if(d){ hit = -dir; break } }
  return {hit, res: (hit || (b[Math.min(k, b.length - 1)].c - e) * dir / a) - sp / a} }
const sum = L => { const w = L.filter(x => x.hit > 0).length, l = L.filter(x => x.hit < 0).length; return {n: L.length, winPct: +(100 * w / Math.max(1, w + l)).toFixed(1), avgR: L.length ? +(L.reduce((s, x) => s + x.res, 0) / L.length).toFixed(3) : null} };
const R = {};
for(const [sym, bn, sp] of P){
  const fm = new Map(); for(const l of zlib.gunzipSync(fs.readFileSync(`data/binance-flow/${bn}_5m.csv.gz`)).toString().trim().split('\n').slice(1)){ const [t, v, tb] = l.split(',').map(Number); if(v > 0) fm.set(t * 1000, [v, tb]) }
  let from = Infinity; for(const k of fm.keys()) if(k < from) from = k;
  const b = load(`data/dukascopy-scr/${sym}_M15.csv.gz`), h = toH1(b); let hi = 0, prev = null, last = {BULL: 0, BEAR: 0};
  const S = {strong: [], strongOF: [], strongAgainst: [], randomAll: []}; let lastR = 0;
  for(let i = 260; i < b.length - 1; i++){
    const tc = b[i].t + 900e3; while(hi < h.length && h[hi].t + 3600e3 <= tc) hi++; if(hi < 215 || tc < from + 3600e3) continue;
    let v = 0, tb = 0, n = 0; for(let k = 1; k <= 12; k++){ const x = fm.get(tc - k * 300e3); if(x){ v += x[0]; tb += x[1]; n++ } }
    const fl = n >= 10 && v > 0 ? tb / v * 100 : null, a1 = atrAt(h, hi - 1);
    if(tc - lastR >= 4 * 3600e3 && a1 > 0){ lastR = tc; for(const d of [1, -1]) S.randomAll.push(outcome(b, i, d, a1, sp)) }
    const s = screen(b.slice(i - 249, i + 1), h.slice(Math.max(0, hi - 250), hi)).sig;
    if(s && s !== prev && tc - last[s] >= 4 * 3600e3 && a1 > 0 && fl != null){ last[s] = tc; const d = s === 'BULL' ? 1 : -1, o = outcome(b, i, d, a1, sp);
      S.strong.push(o); const agree = d > 0 ? fl > 55 : fl < 45, against = d > 0 ? fl < 45 : fl > 55;
      if(agree) S.strongOF.push(o); if(against) S.strongAgainst.push(o) }
    prev = s;
  }
  R[sym] = {flowFrom: new Date(from).toISOString().slice(0, 10), ...Object.fromEntries(Object.entries(S).map(([k, L]) => [k, sum(L)]))};
}
fs.writeFileSync('research/screener/flow-strong-results.json', JSON.stringify(R, null, 1)); console.log(JSON.stringify(R, null, 1));
