/* SAMU Backtest Lab — Screener ka 1m / 5m roop + order flow, scalping target par (Ankush 27 Dec 2026:
   "$0.25 लेके $0.50 ... 1 मिनट से लेके 5 मिनट की कैंडल पे" + "हाँ, जाँच करो" order flow).
   0.01 lot, entry = signal candle ka close (BUY par spread), TP +$0.25 ya +$0.50, SL −$2 (dono spread ke saath),
   ek pair par ek waqt ek hi trade, 4 ghante me na nikle to bhaav par band. Ek hi M1 candle me TP aur SL dono = MT5 'OHLC M1' raasta (hari o→l→h→c, laal o→h→l→c).
   Niyam (wahi screen(), sirf timeframe chhote):
     S60 = abhi wala Screener (15m + 1H), har 5m close par
     S5  = 5m Screener: screen(5m, 15m)  — 15m EMA50/200, 15m ADX, 15m 12-candle dhaancha, 5m RSI, 5m EMA20/50
     S1  = 1m Screener: screen(1m, 5m)
     +OF = Binance taker-buy (pichhli 3 band 5m candle) > 55% BUY / < 45% SELL (gold, US OIL, BTC)
     RND = har 5m close par random disha (aadhaar)
   Chalao: node research/screener/scalp.mjs data/dukascopy-m1 data/binance-flow out.json */
import fs from 'fs'; import zlib from 'zlib'; import path from 'path';
import {screen} from './screener.js';
const [DIR = 'data/dukascopy-m1', FDIR = 'data/binance-flow', OUT = 'research/screener/scalp-results.json'] = process.argv.slice(2);
/* 0.01 lot par 1.0 bhaav = kitne $ ; spread (bhaav me, Exness jaisa) */
const INS = {XAUUSD: {usd: 1, sp: 0.20, bn: 'XAUUSDT'}, USOIL: {usd: 10, sp: 0.014, bn: 'CLUSDT'}, BTCUSD: {usd: 0.01, sp: 6.4, bn: 'BTCUSDT'},
  EURUSD: {usd: 1000, sp: 0.00012}, GBPUSD: {usd: 1000, sp: 0.00015}, US30: {usd: 0.01, sp: 2.0}};
const load = f => { const t = zlib.gunzipSync(fs.readFileSync(f)).toString().trim().split('\n'); t.shift(); return t.map(l => { const v = l.split(',').map(Number); return {t: v[0] * 1000, o: v[1], h: v[2], l: v[3], c: v[4]} }) };
function agg(b, ms){ const out = []; let cur = null; for(const x of b){ const k = Math.floor(x.t / ms) * ms;
  if(!cur || cur.t !== k){ if(cur) out.push(cur); cur = {t: k, o: x.o, h: x.h, l: x.l, c: x.c} } else { cur.h = Math.max(cur.h, x.h); cur.l = Math.min(cur.l, x.l); cur.c = x.c } } if(cur) out.push(cur); return out }
function flowMap(sym){ const f = path.join(FDIR, sym + '_5m.csv.gz'); if(!fs.existsSync(f)) return null; const m = new Map();
  for(const l of zlib.gunzipSync(fs.readFileSync(f)).toString().trim().split('\n').slice(1)){ const [t, v, tb] = l.split(',').map(Number); if(v > 0) m.set(t * 1000, [v, tb]) } return m }
/* pichhli 3 band 5m candle ka taker-buy % (closeT = abhi ka samay, 5m ki seema par) */
function flowAt(m, closeT){ if(!m) return null; let v = 0, tb = 0, n = 0; for(let k = 1; k <= 3; k++){ const x = m.get(closeT - k * 300e3); if(x){ v += x[0]; tb += x[1]; n++ } } return n === 3 && v > 0 ? tb / v * 100 : null }
let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
/* ek trade: i = M1 index jiske close par entry; dir; tp/sl $ */
function trade(m1, i, dir, ins, tpUsd, slUsd){
  const e = m1[i].c, fav = (tpUsd / ins.usd) + ins.sp, adv = (slUsd / ins.usd) - ins.sp;   /* bid ko kitna chalna hai */
  for(let k = i + 1; k < m1.length; k++){
    const b = m1[k]; if(b.t - m1[i].t > 4 * 3600e3){ const pnl = ((b.o - e) * dir - ins.sp) * ins.usd; return {k, pnl, how: 'time'} }
    const up = (b.h - e) * dir, dn = (b.l - e) * dir, hiFav = dir > 0 ? up : -dn, loAdv = dir > 0 ? -dn : up;
    const hitT = hiFav >= fav, hitS = loAdv >= adv;
    if(hitS && hitT){ /* ek hi M1 candle me dono: MT5 "OHLC M1" jaisa raasta — hari candle o→l→h→c, laal o→h→l→c */
      const lowFirst = b.c >= b.o, advFirst = dir > 0 ? lowFirst : !lowFirst;
      return advFirst ? {k, pnl: -slUsd, how: 'sl'} : {k, pnl: tpUsd, how: 'tp'} }
    if(hitS) return {k, pnl: -slUsd, how: 'sl'}; if(hitT) return {k, pnl: tpUsd, how: 'tp'};
  }
  return null;
}
const P2 = Date.UTC(2026, 3, 1);
const R = {params: {INS}, res: {}};
for(const f of fs.readdirSync(DIR).filter(f => /_M1\.csv\.gz$/.test(f)).sort()){
  const sym = f.replace('_M1.csv.gz', ''), ins = INS[sym]; if(!ins) continue;
  const m1 = load(path.join(DIR, f)), m5 = agg(m1, 300e3), m15 = agg(m1, 900e3), h1 = agg(m1, 3600e3), fm = ins.bn ? flowMap(ins.bn) : null;
  const t0 = Date.now();
  /* har M1 index par: kis 5m / 15m / 1h tak band hai */
  const RULES = ['S60', 'S5', 'S1', 'RND', 'OF', 'S60+OF', 'S5+OF', 'S1+OF'];
  const st = {}; for(const tp of [0.25, 0.5]) for(const r of RULES) st[r + '@' + tp] = {busyTill: 0, L: []};
  let i5 = 0, i15 = 0, ih = 0, sig60 = null, sig5 = null, last5 = -1;
  for(let i = 300; i < m1.length - 1; i++){
    const tc = m1[i].t + 60e3;
    while(i5 < m5.length && m5[i5].t + 300e3 <= tc) i5++; while(i15 < m15.length && m15[i15].t + 900e3 <= tc) i15++; while(ih < h1.length && h1[ih].t + 3600e3 <= tc) ih++;
    if(m1[i + 1].t - m1[i].t > 30 * 60e3) continue;   /* bazaar band hone se theek pehle nahi */
    const on5 = tc % 300e3 === 0;
    let s1 = null;
    if(i5 >= 210) s1 = screen(m1.slice(i - 249, i + 1), m5.slice(Math.max(0, i5 - 250), i5)).sig;
    if(on5 && i5 !== last5){ last5 = i5;
      sig5 = i15 >= 210 && i5 >= 60 ? screen(m5.slice(Math.max(0, i5 - 250), i5), m15.slice(Math.max(0, i15 - 250), i15)).sig : null;
      sig60 = ih >= 210 && i15 >= 60 ? screen(m15.slice(Math.max(0, i15 - 250), i15), h1.slice(Math.max(0, ih - 250), ih)).sig : null; }
    const fl = on5 ? flowAt(fm, tc) : null, ofs = fl == null ? null : fl > 55 ? 'BULL' : fl < 45 ? 'BEAR' : null;
    const want = {};
    if(on5){ want.S60 = sig60; want.S5 = sig5; want.RND = rnd() < 0.5 ? 'BULL' : 'BEAR';
      if(fm){ want.OF = ofs; want['S60+OF'] = sig60 && sig60 === ofs ? sig60 : null; want['S5+OF'] = sig5 && sig5 === ofs ? sig5 : null; } }
    want.S1 = s1; if(fm && on5) want['S1+OF'] = s1 && s1 === ofs ? s1 : null;
    for(const [r, s] of Object.entries(want)){ if(!s) continue;
      for(const tp of [0.25, 0.5]){ const S = st[r + '@' + tp]; if(m1[i].t < S.busyTill) continue;
        const x = trade(m1, i, s === 'BULL' ? 1 : -1, ins, tp, 2); if(!x) continue; S.busyTill = m1[x.k].t + 60e3; S.L.push({t: tc, pnl: x.pnl, how: x.how}) } }
  }
  R.res[sym] = {};
  for(const [k, S] of Object.entries(st)){ if(!S.L.length){ continue }
    const sum = L => { const n = L.length, w = L.filter(x => x.pnl > 0).length, net = L.reduce((s, x) => s + x.pnl, 0); return {n, winPct: +(100 * w / Math.max(1, n)).toFixed(1), net: +net.toFixed(1), perTrade: n ? +(net / n).toFixed(3) : null} };
    R.res[sym][k] = {...sum(S.L), A: sum(S.L.filter(x => x.t < P2)), B: sum(S.L.filter(x => x.t >= P2)), flowFrom: fm ? new Date([...fm.keys()].reduce((a, b) => a < b ? a : b)).toISOString().slice(0, 10) : null};
  }
  console.error(sym, m1.length, ((Date.now() - t0) / 1000).toFixed(0) + 's');
}
R.needed = {'0.25': +(100 * 2 / 2.25).toFixed(1), '0.5': +(100 * 2 / 2.5).toFixed(1)};
fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); console.log(JSON.stringify(R.res, null, 0));
