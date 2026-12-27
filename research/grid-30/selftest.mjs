// node research/grid-30/selftest.mjs — engine ka haath se nikala hisaab + lookahead jaanch
import { simulate, combine, resample, ema, loadBars, isFake, SYMS, metrics, HOUR, MIN, DAY } from './engine.mjs';
let bad = 0; const ok = (n, a, b, e = 1e-6) => { const g = typeof b === 'number' ? Math.abs(a - b) < e : a === b; if (!g) bad++; console.log((g ? 'PASS ' : 'FAIL ') + n + (g ? '' : `  mila ${a}, chahiye ${b}`)); };
const S = { uv: 1, spread: 0.2, stress: 0.4, swL: -0.3, swS: -0.5, triple: 3, split: 0, lock: 9e15 };
const mk = (rows, t0 = Date.UTC(2024, 0, 1, 10), step = MIN) => { const B = { n: rows.length, t: [], o: [], h: [], l: [], c: [] }; rows.forEach((r, i) => { B.t.push(r[4] ?? t0 + i * step); B.o.push(r[0]); B.h.push(r[1]); B.l.push(r[2]); B.c.push(r[3]); }); return B; };
const once = (f) => { let d = false; return { onBar(x) { if (!d) { d = true; f(x); } } }; };

// 1. BUY 100.2 par, TP 103.2 → +$3
let r = simulate(mk([[100, 101, 99, 100.5], [100.5, 104, 100, 103.5]]), S, once((x) => x.market(1, 1, { tp: 103.2 }))); ok('BUY TP $3', r.net, 3);
// 2. SELL 100 par, ask TP 97 → +$3 (bid 96.8 par)
r = simulate(mk([[100, 101, 99, 99], [99, 99, 96.9, 97]]), S, once((x) => x.market(-1, 1, { tp: 97 }))); ok('SELL TP bid 96.9 par abhi nahi (ask 97.1)', r.trades, 0);
r = simulate(mk([[100, 101, 99, 99], [99, 99, 96.7, 97]]), S, once((x) => x.market(-1, 1, { tp: 97 }))); ok('SELL TP $3', r.net, 3);
// 3. gap ke paar SL → open par bura bhaav: BUY 100.2, SL 98, agla open 95 → −5.2
r = simulate(mk([[100, 100.5, 99.5, 100], [95, 96, 94, 95]]), S, once((x) => x.market(1, 1, { sl: 98 }))); ok('Gap SL open par', r.net, -5.2);
// 4. grid: BUY @100.2, limit 95.2, 90.2; basket TP $3. 3 trade ausat 95.2 → bid 96.2 par +3
r = simulate(mk([[100, 100, 90, 90], [90, 97, 90, 97]]), S, once((x) => { x.market(1, 1); x.pend(1, 95.2, 1); x.pend(1, 90.2, 1); x.basket().tp = 3; })); ok('Grid 3 level basket TP', r.net, 3); ok('Grid max open', r.maxN, 3); ok('Grid sabse gehra: -0.2-10 -0.2-5 -0.2', r.maxDD, 15.6);
// 5. basket SL $-10: BUY 100.2 + 95.2 → pl = 2·bid − 195.4 = −10 → bid 92.7
r = simulate(mk([[100, 100, 90, 90]]), S, once((x) => { x.market(1, 1); x.pend(1, 95.2, 1); x.basket().sl = -10; })); ok('Basket SL −$10', r.net, -10);
// 6. trailing: +$5 se shuru, $2 wapas → peak pl 100.2→110: 9.8, band 7.8
r = simulate(mk([[100, 110, 100, 105]]), S, once((x) => { x.market(1, 1); x.basket().trail = { start: 5, give: 2 }; })); ok('Trail 9.8 − 2', r.net, 7.8);
// 7. buy stop gap: stop 105, open 107 → 107.2 par bhare
let e = 0; r = simulate(mk([[100, 101, 99, 100], [107, 108, 107, 108]]), S, { ...once((x) => x.pend(1, 105, 1)), onFill: (x, p) => { e = p.e; } }); ok('BUY STOP gap par slippage', e, 107.2);
// 8. swap: Tue 21:59 → Wed 22:01 (Tue 1 raat + Wed 3 raat) BUY 1u = −1.2
r = simulate(mk([[100, 100, 100, 100, Date.UTC(2024, 0, 2, 21, 59)], [100, 100.1, 100, 100, Date.UTC(2024, 0, 3, 22, 1)]]), S, once((x) => x.market(1, 1))); ok('Swap 4 raat', r.net, -0.2 - 1.2);
// 9. equity stop: 2 basket, kul −$4 par sab band
r = simulate(mk([[100, 100, 90, 90]]), S, once((x) => { x.market(1, 1, { b: 'x' }); x.market(1, 1, { b: 'y' }); x.eqStop = -4; })); ok('Equity stop', r.net, -4);
// 10. kinare: do SELL + ek BUY ka jod K = −1
r = simulate(mk([[100, 100, 90, 90]]), S, once((x) => { x.market(-1, 2); x.market(1, 1); x.basket().tp = 5; })); ok('Mixed basket TP', r.net, 5);
// 11. asli data: jod ka mel + lookahead (aage ka data kaatne se pichhle trade na badle)
const B = loadBars('XAUUSD'), SX = SYMS.XAUUSD; ok('LOCK ke baad data nahi', B.t[B.n - 1] < SX.lock, true);
const strat = () => { let H, E; return { init(x) { H = resample(x.B, 60); E = ema(H.c, 50); }, onBar(x) { const k = H.last(x.t); if (k < 60 || x.nPos) return; if (new Date(x.t).getUTCHours() !== 9) return; const d = H.c[k] > E[k] ? 1 : -1; x.market(d, 1, { sl: x.bid - d * 8, tp: x.bid + d * 12 }); } }; };
const cut = (n) => ({ sym: 'XAUUSD', n, t: B.t.slice(0, n), o: B.o.slice(0, n), h: B.h.slice(0, n), l: B.l.slice(0, n), c: B.c.slice(0, n) });
const a = simulate(cut(400000), SX, strat()), b = simulate(cut(300000), SX, strat()), m = b.recs.length - 1; ok('Lookahead nahi (pehle ' + m + ' trade same)', a.recs.slice(0, m).every((q, i) => q.pl === b.recs[i].pl && q.start === b.recs[i].start), true);
ok('Trade ka jod = net', a.recs.reduce((q, c) => q + c.pl, 0) + a.openFloat, a.net, 1e-3); ok('IS + OOS = net', metrics(a, SX).is + metrics(a, SX).oos, metrics(a, SX).net, 0.02);
// 12. nakli candle (bazaar band, 00:00 UTC, sapaat): asli candle kabhi na hate, nakli ek bhi na bache
const T0 = Date.UTC(2024, 0, 7); ok('Nakli: sapaat 00:00 + 22 ghante khaali', isFake(T0, 5, 5, T0 + 22 * HOUR), true); ok('Asli: sapaat 00:00 par agli candle 1 min baad', isFake(T0, 5, 5, T0 + MIN), false);
ok('Asli: 00:00 par hilti candle', isFake(T0, 6, 5, T0 + 22 * HOUR), false); ok('Asli: Shukravaar ki aakhri sapaat candle', isFake(T0 - 27 * HOUR, 5, 5, T0 + 22 * HOUR), false);
const RAW = loadBars('XAUUSD', { raw: true }); ok('Gold me 291 nakli candle hati', RAW.n - B.n, 291); ok('Gold D1 candle 1418 (hafte ki 5)', resample(B, 1440).n, 1418);
for (const s of Object.keys(SYMS)) { const q = loadBars(s); let c = 0; for (let i = 0; i + 1 < q.n; i++) if (isFake(q.t[i], q.h[i], q.l[i], q.t[i + 1])) c++; ok(s + ' me nakli candle 0', c, 0); }
// 13. purana data + G003 = purana nateeja: simulator khud nahi badla
const G3 = (await import('./ideas/G003.mjs')).default, g3 = metrics(simulate(RAW, SX, G3.make(G3.params)), SX); ok('Purane data par G003 $2767.48', g3.net, 2767.48); ok('Purane data par G003 287 basket', g3.baskets, 287);
const g4 = metrics(simulate(B, SX, G3.make(G3.params)), SX); ok('Saaf data par G003 $2559.34 (naya pakka ank)', g4.net, 2559.34); ok('Saaf data par G003 270 basket', g4.baskets, 270);
// 14. portfolio (combine): do system ek khaate me = dono ka alag-alag jod; koi ek doosre ko na chhede
const G10 = (await import('./ideas/G010.mjs')).default, G12 = (await import('./ideas/G012.mjs')).default, p1 = simulate(B, SX, G10.make(G10.params)), p2 = simulate(B, SX, G12.make(G12.params)), pp = simulate(B, SX, combine([['a', G10.make(G10.params)], ['b', G12.make(G12.params)]]));
ok('Portfolio net = dono ka jod', pp.net, p1.net + p2.net, 1e-3); ok('Portfolio basket = dono ka jod', pp.recs.length, p1.recs.length + p2.recs.length); ok('Portfolio swap = dono ka jod', pp.swapPaid, p1.swapPaid + p2.swapPaid, 1e-3);
ok('Portfolio: har system ka apna hissa', pp.recs.filter((r) => r.id.startsWith('a|')).reduce((q, r) => q + r.pl, 0), p1.recs.reduce((q, r) => q + r.pl, 0), 1e-3); ok('Portfolio DD <= dono DD ka jod', pp.maxDD <= p1.maxDD + p2.maxDD + 1e-6, true);
console.log(bad ? `\n${bad} FAIL` : '\nSab PASS'); process.exit(bad ? 1 : 0);
