/* SAMU Backtest Lab — ORDER FLOW M5 (Ankush 29 Dec 2026): 5m BTC candle ka PEHLA minute, 5 check, usi candle me chhota trade.
   App ka wahi code (app/orderflow.js = samu-fx-prime/src/orderflow.js) har 5m candle ke 1:00 par.
   Data: Binance BTCUSDT spot 1m + taker buy, 1 Jan 2025 -> 25 Dec 2026 (branch feature-pressure5m-data).
   Kaise: BTC=/path/btc-m1.csv.gz node run.mjs   ·   node run.mjs --selftest
   Bhaag A (yahan): entry 2re minute ka open. Bid = Binance bhaav, ask = bid + spread. TP = SL = k × ATR(14,5m). Candle band = trade band. Ek 1m me TP + SL dono = SL.
   Bhaag B (exit.mjs, GitHub Action, 1-second data): app ka asli exit — SL support ke neeche, +$0.35 par +$0.25 lock, $0.10 trail. */
import {readFileSync, writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {analyse, levels, slDist, OFR, M1, M5, M15, H1} from './app/orderflow.js';
import assert from 'node:assert/strict';
/* bhaag A ka seedha exit: TP = SL = td, candle band = band (1m candle; ek 1m me dono = SL) */
function settle(e, L){ const s = e.dir === 'BUY' ? 1 : -1, sp = e.sp || 0;
  for(const x of L){ if(s > 0 ? x.l <= e.sl : x.h + sp >= e.sl) return {res: 'SL', pnl: -Math.abs(e.e - e.sl)}; if(s > 0 ? x.h >= e.tp : x.l + sp <= e.tp) return {res: 'TP', pnl: Math.abs(e.tp - e.e)} }
  if(L.length < 4) return null; const c = L[L.length - 1].c; return {res: 'TIME', pnl: s * ((s > 0 ? c : c + sp) - e.e)} }
/* ATR(14) band 5m candles ka, t0 se pehle */
function atr5(L){ const B = []; for(let i = 0; i + 5 <= L.length; i += 5){ const g = L.slice(i, i + 5); B.push({h: Math.max(...g.map(x => x.h)), l: Math.min(...g.map(x => x.l)), c: g[4].c}) }
  let s = 0; for(let i = B.length - 14; i < B.length; i++) s += Math.max(B[i].h - B[i].l, Math.abs(B[i].h - B[i - 1].c), Math.abs(B[i].l - B[i - 1].c)); return s / 14 }
if(process.argv.includes('--selftest')){
  const e = {dir: 'BUY', e: 107, tp: 157, sl: 57, sp: 7}, b = (o, h, l, c) => ({o, h, l, c}), f = b(100, 110, 90, 100);
  assert.equal(settle(e, [b(100, 158, 90, 150)]).res, 'TP'); assert.equal(settle(e, [b(100, 158, 56, 150)]).res, 'SL');
  const t = settle(e, [f, f, f, b(100, 110, 90, 117)]); assert.equal(t.res, 'TIME'); assert.equal(t.pnl, 10);
  const s = {dir: 'SELL', e: 100, tp: 50, sl: 150, sp: 7};
  assert.equal(settle(s, [b(100, 142, 90, 100)]), null); assert.equal(settle(s, [b(100, 143, 90, 100)]).res, 'SL'); assert.equal(settle(s, [b(100, 101, 43, 60)]).res, 'TP');
  console.log('selftest 6 PASS'); process.exit(0);
}
const raw = gunzipSync(readFileSync(process.env.BTC)).toString().trim().split('\n');
const K = raw.map(r => { const q = r.split(','); return {t: q[0] * 1000, o: +q[1], h: +q[2], l: +q[3], c: +q[4], v: +q[5], b: +q[7]} });
const agg = ms => { const o = []; let q = null; for(const x of K){ const t = Math.floor(x.t / ms) * ms; if(!q || q.t !== t){ q = {t, o: x.o, h: x.h, l: x.l, c: x.c}; o.push(q) } else { q.h = Math.max(q.h, x.h); q.l = Math.min(q.l, x.l); q.c = x.c } } return o };
const Q = agg(M15), H = agg(H1), SP = +(process.env.SP || 7);
/* har candle ka poora hisaab ek baar (tpAtr = 1); baaki setting isi se */
const C = []; let qi = 0, hi = 0;
for(let i = 150; i + 5 < K.length; i++){
  const f = K[i]; if(f.t % M5) continue;
  if(K[i + 4].t !== f.t + 4 * M1) continue;
  const now = f.t + M1; while(qi < Q.length && Q[qi].t + M15 <= now) qi++; while(hi < H.length && H[hi].t + H1 <= now) hi++;
  const px = K[i + 1].o, a = analyse({m1: K.slice(i - 124, i + 1), m15: Q.slice(Math.max(0, qi - 100), qi), h1: H.slice(Math.max(0, hi - 100), hi), t0: f.t, px, sp: SP});
  if(!a) continue;
  const A = atr5(K.slice(i - 75, i));
  C.push({i, t0: f.t, y: new Date(f.t).getUTCFullYear(), dir: a.dir, mine: a.dir === 'BUY' ? a.buy : 100 - a.buy, trend: a.trend === a.dir, vr: a.vr, cl: a.cl, atr: A, room: a.room, px, qi});
}
console.error('candles', C.length);
const trade = (c, dir, k, sp) => { const s = dir === 'BUY' ? 1 : -1, e = s > 0 ? c.px + sp : c.px, td = k * c.atr;
  return settle({dir, e, tp: e + s * td, sl: e - s * td, sp}, K.slice(c.i + 1, c.i + 5)) };
const opp = d => d === 'BUY' ? 'SELL' : 'BUY';
function rnd(seed){ return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function test(name, pick, {k = 1, sp = SP, flip = false} = {}){
  const out = {name, k, sp};
  for(const y of [2025, 2026]){
    const S = C.filter(c => c.y === y && pick(c, k)), d = S.map(c => ({a: trade(c, c.dir, k, sp), b: trade(c, opp(c.dir), k, sp)})).filter(x => x.a && x.b), n = d.length, days = y === 2025 ? 365 : 359;
    const m = d.map(x => flip ? x.b : x.a), av = L => L.reduce((s, x) => s + x.pnl, 0) / (L.length || 1);
    let r = 0; for(let q = 0; q < 20; q++){ const g = rnd(q + 1); r += av(d.map(x => g() < 0.5 ? x.a : x.b)) } r /= 20;
    const sd = Math.sqrt(m.reduce((s, x) => s + (x.pnl - av(m)) ** 2, 0) / Math.max(1, n - 1));
    out[y] = {n, perDay: +(n / days).toFixed(2), win: +(m.filter(x => x.pnl > 0).length / (n || 1) * 100).toFixed(1), tp: +(m.filter(x => x.res === 'TP').length / (n || 1) * 100).toFixed(1), sl: +(m.filter(x => x.res === 'SL').length / (n || 1) * 100).toFixed(1),
      avg: +av(m).toFixed(2), rnd: +r.toFixed(2), se: +(sd / Math.sqrt(n || 1)).toFixed(2), usd001: +(av(m) * n * 0.01).toFixed(2)};
  }
  return out;
}
const full = (fl = 70, vol = 1.5, cl = 70) => (c, k) => c.mine >= fl && c.trend && c.vr >= vol && c.cl >= cl && c.room > k * c.atr && SPR(c, k);
const SPR = (c, k) => SP <= 0.2 * k * c.atr;
const R = [];
for(const k of [0.5, 0.75, 1, 1.5]) R.push(test('5/5 (app ka niyam)', full(), {k}));
for(const k of [0.5, 1]) R.push(test('5/5, spread 0', full(), {k, sp: 0}));
R.push(test('5/5 ULTA', full(), {k: 1, flip: true}));
for(const fl of [60, 65, 70, 75, 80]) R.push(test(`flow ${fl}% + baaki 4`, full(fl)));
R.push(test('sirf flow 70%', c => c.mine >= 70)); R.push(test('sirf trend', c => c.trend)); R.push(test('sirf volume 1.5x', c => c.vr >= 1.5)); R.push(test('sirf close 70%', c => c.cl >= 70)); R.push(test('sirf jagah', (c, k) => c.room > k * c.atr));
R.push(test('flow 70 + trend', c => c.mine >= 70 && c.trend)); R.push(test('har candle (flow ki taraf)', () => true));
writeFileSync('results.json', JSON.stringify({made: '2026-12-29', spread: SP, candles: C.length, rows: R}, null, 1));
console.table(R.map(r => ({name: r.name, k: r.k, sp: r.sp, n25: r[2025].n, d25: r[2025].perDay, win25: r[2025].win, avg25: r[2025].avg, rnd25: r[2025].rnd, se25: r[2025].se, n26: r[2026].n, win26: r[2026].win, avg26: r[2026].avg, rnd26: r[2026].rnd, se26: r[2026].se, usd: +(r[2025].usd001 + r[2026].usd001).toFixed(2)})));
/* bhaag B ke liye signal: baaki 4 check + spread theek, flow 60%+ (exit.mjs 1-second data par) */
const SG = C.filter(c => c.mine >= 60 && c.trend && c.vr >= OFR.vol && c.cl >= OFR.close && c.room > OFR.tgt).map(c => { const L = levels(Q.slice(Math.max(0, c.qi - 100), c.qi), c.px), f = K[c.i];
  return [c.t0, c.dir === 'BUY' ? 1 : -1, +c.mine.toFixed(1), +slDist('BUY', c.px + SP, L, f).d.toFixed(1), +slDist('SELL', c.px, L, f).d.toFixed(1)] });
writeFileSync('signals.json', JSON.stringify(SG)); console.log('signals flow 60+:', SG.length, ' 70+:', SG.filter(x => x[2] >= 70).length);
const at = C.filter(c => c.y === 2026).map(c => c.atr).sort((a, b) => a - b); console.log('ATR 2026 q10/50/90', [0.1, 0.5, 0.9].map(q => at[Math.floor(at.length * q)].toFixed(0)));
