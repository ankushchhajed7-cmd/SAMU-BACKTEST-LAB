/* SAMU Backtest Lab — FX PRIME AI Council: har agent ki asli jaanch (Ankush 29 Dec 2026).
   Ankush: "5 सिग्नल मिलने के बाद भी अगर ट्रेड रिवर्स जा रहा है तो फिर ये अपनी सिस्टम की कमज़ोरी है ... कौन सा AI एजेंट रखना है, कौन सा हटाना है, कौन सा ऐड करना है"
   Kaise: app ka WAHI code (app/council.js, pressure.js — SAMU-FX-PRIME v1.1.10 se copy) har 5m candle ke 2:00 minute par chalaya,
   jaise AUTO / ANALYSIS dabane par: band 1m + chal rahi 5m candle (pehle 2 minute), 15m, 1H, Binance BTCUSDT taker (order flow + volume).
   Spread $7 (Exness BTC andaaza, pressure-5m research jaisa). News: koi lock nahi (BTC).
   Har samay ke liye DONO disha ka nateeja save (BUY aur SELL), taaki har agent / niyam ko "random" (wahi samay, koi bhi disha) se toul sakein.
   Nateeja:
     h1 = +1 ATR(5m) pehle ya −1 ATR pehle (4 ghante tak; spread ATR me kaata: jeet ke liye 1 ATR + spread chalna chahiye)
     s6 = +$35 pehle (TRAIL_START, 0.01 lot = $0.35) ya −$200 pehle ($2 lock, PERSONAL FX S6 jaisa), 8 ghante tak
     f15 / f60 = 15 / 60 min baad bhaav ka farak (BUY ke hisaab se, spread nahi)
   Chalao: node research/council-agents/run.mjs <m1.csv.gz> [recent.csv] [out.jsonl] */
import fs from 'fs'; import zlib from 'zlib';
import {council} from './app/council.js';
import {pressure5, realFlow, ofCombine} from './app/pressure.js';
import {ema, atr, adx} from './app/engine.js';

const [, , F1 = 'data/btc-m1.csv.gz', F2 = '', OUT = 'research/council-agents/rows.jsonl'] = process.argv;
const SYM = process.env.SYM || 'BTC/USD', PER = {'BTC/USD': 0.01, 'XAU/USD': 1, USOIL: 10}[SYM], SP = +(process.env.SP || {'BTC/USD': 7, 'XAU/USD': 0.20, USOIL: 0.014}[SYM]), FROM = Date.parse(process.env.FROM || '2025-01-05T00:00:00Z');
const M1 = 60e3, M5 = 300e3, M15 = 900e3, H1 = 3600e3, H4 = 4 * H1;

function readCsv(f){ let t = fs.readFileSync(f); if(f.endsWith('.gz')) t = zlib.gunzipSync(t); return t.toString().trim().split('\n').filter(l => /^\d/.test(l)) }
const map = new Map();
/* BTC: Binance (t sec, o, h, l, c, vol, trades, tbuy) · gold: Dukascopy tab (time, bo, bh, bl, bc, ...) · oil: Dukascopy (ms, o, h, l, c) — gold / oil me taker nahi */
for(const f of F1.split(',').concat(F2 ? [F2] : [])) for(const l of readCsv(f)){ const v = l.split(/[,\t]/).map(Number); const t = v[0] > 1e11 ? v[0] : v[0] * 1000;
  map.set(t, {t, o: v[1], h: v[2], l: v[3], c: v[4], v: SYM === 'BTC/USD' ? v[5] : 0, n: SYM === 'BTC/USD' ? v[6] : 0, tb: SYM === 'BTC/USD' ? v[7] : 0}) }
const m1 = [...map.values()].sort((a, b) => a.t - b.t);
console.error('1m bars', m1.length, new Date(m1[0].t).toISOString(), '→', new Date(m1[m1.length - 1].t).toISOString());

function agg(src, tf){ const out = []; let cur = null;
  for(const x of src){ const t = Math.floor(x.t / tf) * tf;
    if(!cur || cur.t !== t){ if(cur) out.push(cur); cur = {t, o: x.o, h: x.h, l: x.l, c: x.c, v: x.v, tb: x.tb} }
    else { cur.h = Math.max(cur.h, x.h); cur.l = Math.min(cur.l, x.l); cur.c = x.c; cur.v += x.v; cur.tb += x.tb } }
  if(cur) out.push(cur); return out }
const b5 = agg(m1, M5), b15 = agg(m1, M15), b1h = agg(m1, H1), b4h = agg(m1, H4), bD = agg(m1, 864e5);
const idx1 = new Map(m1.map((b, i) => [b.t, i]));
/* index helpers: aakhri band bar jiska t + tf <= now */
function lastClosed(arr, tf, now, hint){ let i = hint.i; while(i + 1 < arr.length && arr[i + 1].t + tf <= now) i++; hint.i = i; return arr[i] && arr[i].t + tf <= now ? i : -1 }
const H = {b15: {i: 0}, b1h: {i: 0}, b4h: {i: 0}, bD: {i: 0}};

/* naye agent ke liye pehle se EMA (band candle par) */
const e1h200 = ema(b1h.map(b => b.c), 200), e4h50 = ema(b4h.map(b => b.c), 50), e1h50 = ema(b1h.map(b => b.c), 50);
const e5_200 = ema(b5.map(b => b.c), 200);

/* outcome dono disha ke liye, entry = now ka bhaav (live) */
function outcome(i1, px, A){
  const r = {};
  /* h1: 1 ATR + spread */
  const up = px + A + SP, dn = px - A - SP;   /* BUY jeet: bid >= ask_entry + A → bhaav px + SP + A; SELL jeet: px − SP − A */
  const bLose = px - A, sLose = px + A;        /* BUY haar: bid <= ask − A − SP ~ px − A; SELL haar: ask >= bid + A + SP ~ px + A (spread jeet wali taraf me) */
  let hb = 0, hs = 0;
  for(let k = i1 + 1; k < m1.length && m1[k].t - m1[i1].t <= H4; k++){ const x = m1[k];
    if(!hb){ const w = x.h >= up, l = x.l <= bLose; hb = w && l ? -1 : w ? 1 : l ? -1 : 0 }
    if(!hs){ const w = x.l <= dn, l = x.h >= sLose; hs = w && l ? -1 : w ? 1 : l ? -1 : 0 }
    if(hb && hs) break }
  r.hb = hb; r.hs = hs;
  /* s6: +35 pehle ya −200 pehle (spread jeet wali taraf) */
  let sb = 0, ss = 0;
  for(let k = i1 + 1; k < m1.length && m1[k].t - m1[i1].t <= 2 * H4; k++){ const x = m1[k];
    if(!sb){ const w = x.h >= px + SP + 0.35 / PER, l = x.l <= px - 2 / PER; sb = w && l ? -1 : w ? 1 : l ? -1 : 0 }
    if(!ss){ const w = x.l <= px - SP - 0.35 / PER, l = x.h >= px + 2 / PER; ss = w && l ? -1 : w ? 1 : l ? -1 : 0 }
    if(sb && ss) break }
  r.sb = sb; r.ss = ss;
  /* k25: Ankush ka asli niyam — +$0.25 saaf munafa (spread ke baad) pehle ya −$2 lock pehle (0.01 lot), 8 ghante */
  let kb = 0, ks = 0;
  for(let k = i1 + 1; k < m1.length && m1[k].t - m1[i1].t <= 2 * H4; k++){ const x = m1[k];
    if(!kb){ const w = x.h >= px + SP + 0.25 / PER, l = x.l <= px + SP - 2 / PER; kb = w && l ? -1 : w ? 1 : l ? -1 : 0 }
    if(!ks){ const w = x.l <= px - SP - 0.25 / PER, l = x.h >= px - SP + 2 / PER; ks = w && l ? -1 : w ? 1 : l ? -1 : 0 }
    if(kb && ks) break }
  r.kb = kb; r.ks = ks;
  const fw = m => { const j = idx1.get(m1[i1].t + m * M1); return j == null ? null : +(m1[j].c - px).toFixed(2) };
  r.f15 = fw(15); r.f60 = fw(60);
  return r;
}

const out = fs.createWriteStream(OUT); let n = 0, t0w = Date.now();
for(let i = 300; i < b5.length; i++){
  const t0 = b5[i].t; if(t0 < FROM) continue;
  const iA = idx1.get(t0), iB = idx1.get(t0 + M1); if(iA == null || iB == null) continue;
  if(SYM !== 'BTC/USD' && m1.slice(iB - 9, iB + 1).every(b => b.h === b.l)) continue;   /* bazaar band (flat bar) */
  const now = t0 + 2 * M1, live = m1[iB].c;
  const cur = {t: t0, o: m1[iA].o, h: Math.max(m1[iA].h, m1[iB].h), l: Math.min(m1[iA].l, m1[iB].l), c: live};
  const B5 = b5.slice(i - 300, i).concat([cur]);
  const B1 = m1.slice(Math.max(0, iB - 299), iB + 1);
  const j15 = lastClosed(b15, M15, now, H.b15), j1h = lastClosed(b1h, H1, now, H.b1h), j4h = lastClosed(b4h, H4, now, H.b4h), jD = lastClosed(bD, 864e5, now, H.bD);
  if(j1h < 310 || j4h < 60) continue;
  const B15 = b15.slice(Math.max(0, j15 - 299), j15 + 1), B1H = b1h.slice(Math.max(0, j1h - 299), j1h + 1);   /* app feed jaisa 300 */
  const bn = SYM === 'BTC/USD' ? m1.slice(Math.max(0, iB - 29), iB + 1).map(b => [b.t, b.o, b.h, b.l, b.c, b.v, b.t + 59999, 0, b.n, b.tb]) : null;
  let p5;
  try{ p5 = pressure5({b1: B1, b5: B5, live, now, sym: SYM === 'XAU/USD' ? 'XAU' : SYM}); p5.of = ofCombine(p5.of, bn ? realFlow(bn, {t0: p5.t0, now}) : null) }catch(e){ continue }   /* gold: scalp-prob table nahi (sym badla) — ATR wala hissa */
  const C = council({p5, b1: B1, b5: B5, b15: B15, b1h: B1H, live, sym: SYM, now, d: SYM === 'USOIL' ? 3 : 2, per: PER, sp: {v: SP, src: 'mt5'}, spDef: SP,
    news: {ok: true}, bn, rec: null, src: {feed: 'mt5', at: now}, grp: !!process.env.GRP});   /* GRP=1: app v1.1.13 ka 5 ग्रुप वोट */
  if(C.final === 'WAIT') continue;
  const ag = {}; for(const a of C.agents) if(a.vote) ag[a.k] = a.v === 'BUY' ? 1 : a.v === 'SELL' ? -1 : 0;
  const A5 = p5.atr;
  /* ---- naye agent (umeedwar) ---- */
  const c1h = b1h[j1h].c, c4h = b4h[j4h].c;
  const x = {
    h1e200: Math.sign(live - e1h200[j1h]),                                     /* 1H EMA200 ke upar / neeche */
    h4e50: Math.sign(live - e4h50[j4h]) * (Math.sign(e4h50[j4h] - e4h50[j4h - 3]) === Math.sign(live - e4h50[j4h]) ? 1 : 0),   /* 4H EMA50 side + dhalaan */
    h1e50: Math.sign(live - e1h50[j1h]),
    m5e200: Math.sign(live - e5_200[i - 1]),
    pdhl: live > bD[jD].h ? 1 : live < bD[jD].l ? -1 : 0,                      /* kal ka high / low toota */
    pdmid: Math.sign(live - (bD[jD].h + bD[jD].l) / 2),
  };
  /* daily VWAP (aaj UTC) */
  { const d0 = Math.floor(now / 864e5) * 864e5; let pv = 0, vv = 0; for(let k = idx1.get(d0) ?? iB; k <= iB; k++){ const b = m1[k]; const tp = (b.h + b.l + b.c) / 3; pv += tp * b.v; vv += b.v } x.vwap = vv > 0 ? Math.sign(live - pv / vv) : 0 }
  /* Bollinger 20 (5m band) %B, ATR percentile, 1H ADX */
  { const cl = b5.slice(i - 20, i).map(b => b.c), m = cl.reduce((p, v) => p + v, 0) / 20, sd = Math.sqrt(cl.reduce((p, v) => p + (v - m) ** 2, 0) / 20); x.bb = sd > 0 ? +((live - m) / (2 * sd)).toFixed(2) : 0 }
  { const a100 = b5.slice(i - 100, i).map(b => b.h - b.l).sort((p, q) => p - q); x.atrp = +(a100.findIndex(v => v >= A5) / 100).toFixed(2) }
  { const X = adx(B1H.slice(-150), 14); x.adx1h = X ? Math.round(X.adx) : null }
  { const tb = m1.slice(iB - 14, iB + 1), v = tb.reduce((p, b) => p + b.v, 0), b = tb.reduce((p, b) => p + b.tb, 0); x.tb15 = v > 0 ? +(b / v).toFixed(3) : 0.5 }   /* pichhle 15 min taker BUY % */
  { const tb = m1.slice(iB - 59, iB + 1), v = tb.reduce((p, b) => p + b.v, 0), b = tb.reduce((p, b) => p + b.tb, 0); x.tb60 = v > 0 ? +(b / v).toFixed(3) : 0.5 }
  { const r = m1.slice(iB - 59, iB + 1); x.r60 = +((live - r[0].o) / A5).toFixed(2) }   /* pichhle 1 ghante ki chaal ATR me */
  const o = outcome(iB, live, A5);
  const row = {t: t0, px: live, A: +A5.toFixed(2), d: C.final === 'BUY' ? 1 : -1, q: C.q, n: C.team, ag: C.votes.buy - C.votes.sell, sc: C.score, ty: C.type,
    reg: C.agents.find(a => a.k === 'reg').adx, ...ag, ...x, ...o};
  out.write(JSON.stringify(row) + '\n'); n++;
  if(n % 20000 === 0) console.error(n, new Date(t0).toISOString(), ((Date.now() - t0w) / 1000).toFixed(0) + 's');
}
out.end(); console.error('rows', n, ((Date.now() - t0w) / 1000).toFixed(0) + 's');
