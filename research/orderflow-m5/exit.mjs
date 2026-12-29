/* ORDER FLOW M5, bhaag B — app ka asli exit 1-second bhaav par (GitHub Action me chalta hai, data-api.binance.vision 1s klines).
   signals.json = [t0, disha, flow%, SL doori BUY, SL doori SELL]. Nikalna = app/orderflow.js settle() bilkul wahi.
   Entry = pehle minute ke baad ki pehli second ka open (+ spread BUY par). 1 ghante me lock ke baad bhi khula ho to aakhri bhaav.
   Control: wahi samay, random disha 20 seed (us disha ka apna SL). */
import {readFileSync, writeFileSync} from 'node:fs';
import {settle, OFR, M1, M5} from './app/orderflow.js';
const SG = JSON.parse(readFileSync('signals.json')), sleep = ms => new Promise(r => setTimeout(r, ms)), WIN = 3600e3;
async function sec(t){
  const out = []; let s = t; const end = t + WIN;
  while(s < end){
    let r = null; for(let k = 0; k < 6 && !r; k++){ try{ const q = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1s&limit=1000&startTime=${s}&endTime=${end - 1}`); if(q.ok){ r = await q.json(); await sleep(170) } else await sleep(q.status === 429 || q.status === 418 ? 30e3 : 1500) }catch(e){ await sleep(1500) } }
    if(!r || !r.length) break; for(const x of r) out.push({t: x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4]}); s = r[r.length - 1][0] + 1000;
  } return out;
}
const run = (B, t0, dir, sld, sp, R) => { const px = B[0].o, s = dir > 0 ? 1 : -1, e = {t0, at: t0 + M1, dir: s > 0 ? 'BUY' : 'SELL', e: s > 0 ? px + sp : px, sld, sp}, r = settle(e, B, R);
  if(!r.open) return r; const c = B[B.length - 1].c; return {res: 'END', pnl: s * ((s > 0 ? c : c + sp) - e.e), at: B[B.length - 1].t} };
const V = [{n: 'app: candle band tak', hold: M5}, {n: '15 min tak', hold: 900e3}, {n: '60 min tak', hold: WIN + M1}], SPS = [7, 3.5, 0];
const T = []; let bad = 0, i = 0;
await Promise.all(Array.from({length: 10}, async () => { while(i < SG.length){ const g = SG[i++], B = await sec(g[0] + M1); if(B.length < 3000){ bad++; continue }
  const o = {t0: g[0], dir: g[1], fl: g[2], r: {}}; for(const v of V) for(const sp of SPS){ const R = {...OFR, hold: v.hold}; o.r[v.n + '|' + sp] = [run(B, g[0], g[1], g[1] > 0 ? g[3] : g[4], sp, R), run(B, g[0], -g[1], g[1] > 0 ? g[4] : g[3], sp, R)] }
  T.push(o); if(T.length % 200 === 0) console.error(T.length, '/', SG.length) } }));
T.sort((a, b) => a.t0 - b.t0);
function rnd(seed){ return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const av = L => L.reduce((s, x) => s + x.pnl, 0) / (L.length || 1), Y = t => new Date(t).getUTCFullYear();
function row(name, L, key){ const o = {name}; for(const y of [2025, 2026]){ const d = L.filter(x => Y(x.t0) === y).map(x => x.r[key]), m = d.map(x => x[0]), n = m.length || 1; let r = 0; for(let q = 1; q <= 20; q++){ const g = rnd(q); r += av(d.map(x => g() < 0.5 ? x[0] : x[1])) } r /= 20;
    const sd = Math.sqrt(m.reduce((s, x) => s + (x.pnl - av(m)) ** 2, 0) / Math.max(1, n - 1)), c = k => +(m.filter(x => x.res === k).length / n * 100).toFixed(1);
    o[y] = {n: m.length, win: +(m.filter(x => x.pnl > 0).length / n * 100).toFixed(1), lock: c('LOCK'), sl: c('SL'), time: c('TIME'), end: c('END'), avg001: +(av(m) / 100).toFixed(3), rnd001: +(r / 100).toFixed(3), se001: +(sd / Math.sqrt(n) / 100).toFixed(3), total001: +(av(m) * m.length / 100).toFixed(2), avgWin: +(av(m.filter(x => x.pnl > 0)) / 100).toFixed(2), avgLoss: +(av(m.filter(x => x.pnl <= 0)) / 100).toFixed(2)} } return o }
const O = []; for(const v of V) for(const sp of SPS) O.push({hold: v.n, sp, flow: 70, ...row('flow 70+', T.filter(x => x.fl >= 70), v.n + '|' + sp)});
for(const f of [60, 65, 75, 80]) O.push({hold: V[0].n, sp: 7, flow: f, ...row('flow ' + f + '+', T.filter(x => x.fl >= f), V[0].n + '|7')});
writeFileSync('results-exit.json', JSON.stringify({made: new Date().toISOString(), signals: SG.length, got: T.length, bad, rule: OFR, rows: O}, null, 1));
writeFileSync('trades-exit.csv', 't0,dir,flow,res,pnl_bhaav\n' + T.filter(x => x.fl >= 70).map(x => { const r = x.r[V[0].n + '|7'][0]; return [x.t0, x.dir, x.fl, r.res, r.pnl.toFixed(1)].join(',') }).join('\n') + '\n');
console.log('got', T.length, 'bad', bad); console.table(O.map(o => ({hold: o.hold, sp: o.sp, flow: o.flow, n25: o[2025].n, win25: o[2025].win, avg25: o[2025].avg001, rnd25: o[2025].rnd001, se25: o[2025].se001, n26: o[2026].n, win26: o[2026].win, avg26: o[2026].avg001, rnd26: o[2026].rnd001, se26: o[2026].se001, lock26: o[2026].lock, sl26: o[2026].sl, time26: o[2026].time, aw: o[2026].avgWin, al: o[2026].avgLoss, total: +(o[2025].total001 + o[2026].total001).toFixed(2)})));
