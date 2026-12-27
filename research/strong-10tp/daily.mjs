/* SAMU Backtest Lab — DIN KI DISHA test (27 Dec 2026, Ankush).
   Ankush: "मुझे सिर्फ ... मार्केट की दिशा चाहिए कि ये ट्रेड अगर मैं सेल लेता हूँ तो सेल साइड में मार्केट दिन में कभी भी जा सकती है ...
   आधे घंटे में $10 का प्रॉफिट निकल गया ... तो मैं और ट्रेड ले सकता हूँ, फिर वो 2 3 4 भी हो सकते हैं।"
   + "सब पेयर मिला के मुझे $20 से $30 का प्रॉफिट चाहिए दिन में, हो सके भी $5 के भी प्रॉफिट मिले मुझे तो भी चलेगा।"
   Din = 00:00 UTC → 00:00 UTC (IST subah 5:30 → agli subah 5:30). Har pair, har din ek disha; din bhar usi disha me 0.01 trade,
   +$TP par band hote hi usi candle ke close par naya (ek pair par ek samay ek trade). Din khatam:
     CLOSE = jo khula hai din ke aakhri candle ke close par band (din ka P/L pakka), HOLD = khula rahe jab tak TP (koi SL nahi), tab tak us pair par naya din nahi.
   Disha ke niyam (din shuru hone se pehle ka hi data):
     START = din shuru (pichhli band 15m candle) par screener STRONG ho to wahi, warna us din trade nahi
     FIRST = din me pehla STRONG jab aaye, wahi disha, wahin se shuru (app me STRONG dekh kar trade — Ankush jaisa)
     TREND = 1H bada trend (close aur EMA50 dono EMA200 ke upar = BUY, neeche = SELL) din shuru par — lagbhag har din disha
     PREV = kal ka din hara = BUY, laal = SELL (sabse seedha aadhaar)
     random = usi pair-din, usi shuru samay, sikke se disha (20 seed)
   Chalao: node research/strong-10tp/daily.mjs data/dukascopy-scr   (pehle signals.mjs)   |   --selftest */
import fs from 'fs'; import path from 'path';
import {load, toH1} from './signals.mjs';
import {makeValue, spreadOf, groupOf} from './sim.mjs';
const HERE = path.dirname(new URL(import.meta.url).pathname), DIR = process.argv[2] || 'data/dukascopy-scr';
const SEEDS = +(process.env.SEEDS || 20), DAY = 86400e3, SLOTS = 96;
function rng(seed){ let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296 } }
/* ek pair-din. b = bars (t = candle shuru), i0 = shuru candle (iske close par pehla trade), dEnd = din ka ant (ms), d = disha.
   Lautata: tps (kitne TP), pnl (CLOSE: din ka pakka P/L), eq[96] (har 15m slot ke ant par realized + floating, CLOSE ke hisaab se),
   mae (sabse bura floating ek trade me), carry (HOLD ke liye: din ant par khula trade {i, c0}) */
export function pairDay(b, i0, dEnd, d, v, sp, TP){
  const eq = new Float64Array(SLOTS).fill(NaN), dStart = dEnd - DAY;
  let c0 = b[i0].c, real = 0, tps = 0, mae = 0, last = i0, lastFloat = d > 0 ? (b[i0].c - c0 - sp) * v : (c0 - b[i0].c - sp) * v;
  const pn = (q, e) => d > 0 ? (q - e - sp) * v : (e - q - sp) * v;
  const slotOf = k => Math.floor((b[k].t + 900e3 - dStart - 1) / 900e3);
  eq[Math.max(0, slotOf(i0))] = real + lastFloat;
  let k = i0 + 1;
  for(; k < b.length && b[k].t + 900e3 <= dEnd; k++){
    const x = b[k], w = pn(d > 0 ? x.l : x.h, c0), be = pn(d > 0 ? x.h : x.l, c0);
    mae = Math.min(mae, w);
    if(be >= TP){ real += TP; tps++; c0 = x.c }        /* TP, usi candle ke close par naya */
    lastFloat = pn(x.c, c0); last = k;
    const s = slotOf(k); if(s >= 0 && s < SLOTS) eq[s] = real + lastFloat;
  }
  /* khaali slot = pichhla mulya */
  let pv = 0; for(let s = 0; s < SLOTS; s++){ if(isNaN(eq[s])) eq[s] = pv; else pv = eq[s] }
  return {tps, pnl: real + lastFloat, real, eq, mae, endIdx: last, carry: {c0}};
}
/* HOLD ka bacha hissa: din ant ke baad khula trade TP tak (ya data ant). Oil SELL swap. */
function holdOn(b, k0, c0, d, v, sp, TP, swapS){
  const pn = q => d > 0 ? (q - c0 - sp) * v : (c0 - q - sp) * v; let mae = 0, swap = 0;
  for(let k = k0 + 1; k < b.length; k++){ const x = b[k];
    if(d < 0 && swapS && Math.floor(x.t / DAY) > Math.floor(b[k - 1].t / DAY)) swap -= swapS * (new Date(x.t).getUTCDay() === 6 ? 3 : 1);
    mae = Math.min(mae, pn(d > 0 ? x.l : x.h)); if(pn(d > 0 ? x.h : x.l) >= TP) return {k, pnl: TP + swap, mae, open: false} }
  const L = b.length - 1; return {k: L, pnl: pn(b[L].c) + swap, mae, open: true} }

function selftest(){
  let ok = 0, bad = 0; const eqq = (a, b, m) => { if(Math.abs(a - b) < 1e-6) ok++; else { bad++; console.log('FAIL', m, a, b) } };
  const D0 = Date.UTC(2026, 0, 5), mk = arr => arr.map((x, j) => ({t: D0 - 900e3 + j * 900e3, o: x[0], h: x[1], l: x[2], c: x[3]}));
  /* gold BUY 100 (ask 100.2); candle 1 high 110.2 → TP, naya 110 par (ask 110.2); candle 2 high 120.2 → TP; candle 3 close 115 → −5.2 */
  const b = mk([[100,100,100,100],[100,110.2,99,110],[110,120.2,109,120],[120,121,114,115]]);
  let r = pairDay(b, 0, D0 + DAY, 1, 1, 0.2, 10);
  eqq(r.tps, 2, '2 TP'); eqq(r.pnl, 20 + 115 - 120 - 0.2, 'din P/L'); eqq(r.eq[2], 20 - 5.2, 'slot 2 eq'); eqq(r.eq[95], r.pnl, 'aakhri slot = din P/L');
  /* SELL usi din: koi TP nahi, P/L = 100 − 115 − 0.2 */
  r = pairDay(b, 0, D0 + DAY, -1, 1, 0.2, 10); eqq(r.tps, 0, 'SELL 0 TP'); eqq(r.pnl, -15.2, 'SELL P/L'); eqq(r.mae, 100 - 121 - 0.2, 'SELL MAE');
  /* din ant ke baad ki candle gini nahi jaati */
  const b2 = mk([[100,100,100,100],[100,101,99,100]]); b2.push({t: D0 + DAY, o: 100, h: 200, l: 100, c: 200});
  r = pairDay(b2, 0, D0 + DAY, 1, 1, 0.2, 10); eqq(r.tps, 0, 'agla din nahi'); eqq(r.endIdx, 1, 'endIdx');
  const h = holdOn(b2, 1, 100, 1, 1, 0.2, 10, 0); eqq(h.open ? 0 : 1, 1, 'HOLD agle din TP'); eqq(h.pnl, 10, 'HOLD +10');
  console.log('selftest', ok, 'PASS', bad, 'FAIL'); process.exit(bad ? 1 : 0) }
if(process.argv.includes('--selftest')) selftest();

/* ---------- main ---------- */
const S = {}, SIG = {}, PAIRS = [];
for(const f of fs.readdirSync(DIR).filter(f => /_M15\.csv\.gz$/.test(f)).sort()){ const p = f.replace('_M15.csv.gz', ''); PAIRS.push(p); S[p] = load(path.join(DIR, f)) }
const value = makeValue(S);
const IDX = {}, START = {}, FIRST = {}, TREND = {}, PREV = {};
for(const p of PAIRS){
  const b = S[p], sig = JSON.parse(fs.readFileSync(path.join(HERE, 'signals', p + '.json'))), sAt = new Int8Array(b.length); for(const x of sig) sAt[x.i] = x.d;
  /* din → us din ki candle range */
  const days = new Map(); for(let i = 0; i < b.length; i++){ const dd = Math.floor(b[i].t / DAY); if(!days.has(dd)) days.set(dd, [i, i]); days.get(dd)[1] = i } IDX[p] = days;
  /* 1H EMA50 / EMA200 (poori history) */
  const h = toH1(b), k50 = 2 / 51, k200 = 2 / 201; let e50 = h[0].c, e200 = h[0].c; const tr = new Map();
  for(let j = 0; j < h.length; j++){ if(j){ e50 = h[j].c * k50 + e50 * (1 - k50); e200 = h[j].c * k200 + e200 * (1 - k200) }
    if(j > 260) tr.set(h[j].t + 3600e3, h[j].c > e200 && e50 > e200 ? 1 : h[j].c < e200 && e50 < e200 ? -1 : 0) }
  START[p] = new Map(); FIRST[p] = new Map(); TREND[p] = new Map(); PREV[p] = new Map();
  let prevDay = null;
  for(const [dd, [a, z]] of days){
    const i0 = a - 1;                                  /* din shuru se pehle ki band candle */
    if(i0 > 300 && b[i0].t + 900e3 === dd * DAY){
      if(sAt[i0]) START[p].set(dd, [i0, sAt[i0]]);
      const t = tr.get(dd * DAY); if(t) TREND[p].set(dd, [i0, t]);
      if(prevDay){ const [pa, pz] = prevDay, dir = Math.sign(b[pz].c - b[pa].o); if(dir) PREV[p].set(dd, [i0, dir]) } }
    for(let i = Math.max(a, 300); i <= z; i++) if(sAt[i] && b[i].t + 900e3 < (dd + 1) * DAY){ FIRST[p].set(dd, [i, sAt[i]]); break }
    prevDay = [a, z] }
}
const RULES = {START, FIRST, TREND, PREV};
const P1 = Date.UTC(2025, 3, 1), P2 = Date.UTC(2026, 0, 1), per = t => t < P1 ? 'A' : t < P2 ? 'B' : 'C';
const allDays = [...new Set(PAIRS.flatMap(p => [...IDX[p].keys()]))].sort((a, b) => a - b);
/* CLOSE mode: har pair-din ka nateeja; seed > 0 = random disha */
function closeRun(rule, TP, seed, pairs){
  const R = seed ? rng(seed * 7717 + TP) : null, out = [];
  for(const p of pairs){ const b = S[p], v0 = value(p, b[b.length - 1].t), sp = spreadOf(p);
    for(const [dd, [i0, d0]] of RULES[rule][p]){ const d = R ? (R() < 0.5 ? 1 : -1) : d0;
      const r = pairDay(b, i0, (dd + 1) * DAY, d, value(p, b[i0].t), sp, TP); out.push({p, dd, d, ...r}) } }
  return out }
function stats(L){ const n = L.length; if(!n) return {n: 0}; const sum = a => a.reduce((s, x) => s + x, 0);
  const net = sum(L.map(x => x.pnl)), days = new Set(L.map(x => x.dd)).size;
  return {pairDays: n, perDay: +(n / days).toFixed(1), hitPct: +(100 * L.filter(x => x.tps > 0).length / n).toFixed(1), tpsAvg: +(sum(L.map(x => x.tps)) / n).toFixed(2),
    multi: +(100 * L.filter(x => x.tps >= 2).length / n).toFixed(1), lossPct: +(100 * L.filter(x => x.pnl < 0).length / n).toFixed(1),
    avg: +(net / n).toFixed(2), net: +net.toFixed(0), worstPairDay: +Math.min(...L.map(x => x.pnl)).toFixed(0), worstMae: +Math.min(...L.map(x => x.mae)).toFixed(0)} }
const G = L => Object.fromEntries(['Gold', 'BTC', 'US OIL', 'US30', 'Forex'].map(g => [g, stats(L.filter(x => groupOf(x.p) === g))]));
const medOf = (arr, k) => { const s = arr.map(x => x[k] ?? 0).sort((a, b) => a - b); return s[Math.floor(s.length / 2)] };
/* sab pair mila ke din ka total: target T (realized + floating ≥ T → sab band, din khatam). T = 0 → koi target nahi (din ant par sab band). */
function portfolio(L, T){
  const byDay = new Map(); for(const x of L){ if(!byDay.has(x.dd)) byDay.set(x.dd, []); byDay.get(x.dd).push(x) }
  const res = [];
  for(const [dd, X] of byDay){ let hitAt = -1, val = 0;
    for(let s = 0; s < SLOTS; s++){ let e = 0; for(const x of X) e += x.eq[s]; if(T && e >= T){ hitAt = s; val = e; break } }
    if(hitAt < 0){ val = X.reduce((s, x) => s + x.pnl, 0) }
    /* target tak kitne pair ne kuch kamaya */
    const used = hitAt >= 0 ? X.filter(x => x.eq[hitAt] > 0).length : X.filter(x => x.pnl > 0).length;
    res.push({dd, val, hit: hitAt >= 0, slot: hitAt, pairs: X.length, used, tps: hitAt >= 0 ? null : X.reduce((s, x) => s + x.tps, 0)}) }
  res.sort((a, b) => a.dd - b.dd);
  const n = res.length, sum = res.reduce((s, x) => s + x.val, 0); let cum = 0, pk = 0, dd = 0, lossRun = 0, worstRun = 0;
  for(const x of res){ cum += x.val; pk = Math.max(pk, cum); dd = Math.min(dd, cum - pk); lossRun = x.val < 0 ? lossRun + 1 : 0; worstRun = Math.max(worstRun, lossRun) }
  const hits = res.filter(x => x.hit), slots = hits.map(x => x.slot).sort((a, b) => a - b);
  const pctOf = t => +(100 * res.filter(x => x.val >= t).length / n).toFixed(1);
  const perP = k => { const r = res.filter(x => per(x.dd * DAY) === k); return {days: r.length, net: +r.reduce((s, x) => s + x.val, 0).toFixed(0)} };
  return {days: n, pairsAvg: +(res.reduce((s, x) => s + x.pairs, 0) / n).toFixed(1), targetHitPct: T ? +(100 * hits.length / n).toFixed(1) : null,
    hitTimeMedIST: slots.length ? istOf(slots[Math.floor(slots.length / 2)]) : null, usedMed: hits.length ? medOf(hits, 'used') : null,
    pct5: pctOf(5), pct20: pctOf(20), pct30: pctOf(30), lossDaysPct: +(100 * res.filter(x => x.val < 0).length / n).toFixed(1),
    avgDay: +(sum / n).toFixed(2), net: +sum.toFixed(0), worstDay: +Math.min(...res.map(x => x.val)).toFixed(0), bestDay: +Math.max(...res.map(x => x.val)).toFixed(0),
    maxDD: +dd.toFixed(0), worstLossStreak: worstRun, periods: {A: perP('A'), B: perP('B'), C: perP('C')}} }
const istOf = s => { const m = (s + 1) * 15 + 330; const hh = Math.floor(m / 60) % 24, mm = m % 60; return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} IST` };
/* HOLD mode (ek pair par ek trade, din ant par khula rahe): per pair kaafi chhota, sirf $10 */
function holdRun(rule, TP, seed, pairs){
  const R = seed ? rng(seed * 104729 + TP) : null, out = []; let stuck = [];
  for(const p of pairs){ const b = S[p], sp = spreadOf(p); let busyUntil = -1;
    for(const [dd, [i0, d0]] of RULES[rule][p]){ if(i0 <= busyUntil) continue; const d = R ? (R() < 0.5 ? 1 : -1) : d0, v = value(p, b[i0].t);
      const r = pairDay(b, i0, (dd + 1) * DAY, d, v, sp, TP);
      const fl = r.pnl - r.real; let pnl = r.real, mae = r.mae, open = false, endK = r.endIdx;
      if(Math.abs(fl) > 1e-9 && r.endIdx < b.length - 1){ const h = holdOn(b, r.endIdx, r.carry.c0, d, v, sp, TP, p === 'USOIL' ? 0.449 : 0); pnl += h.pnl; mae = Math.min(mae, h.mae); open = h.open; endK = h.k;
        if(open) stuck.push({p, pnl: +h.pnl.toFixed(0), days: +((b[h.k].t - b[i0].t) / DAY).toFixed(0)}) } else pnl = r.pnl;
      busyUntil = endK; out.push({p, dd, d, tps: r.tps, pnl, mae, open}) } }
  return {L: out, stuck} }
const OUT = {made: new Date().toISOString(), dayStart: '00:00 UTC = 05:30 IST', seeds: SEEDS, rules: Object.keys(RULES), close: {}, portfolio: {}, hold: {}};
const FX = PAIRS.filter(p => groupOf(p) === 'Forex');
for(const rule of Object.keys(RULES)) for(const TP of [10, 5]){
  const key = `${rule} · TP $${TP}`, L = closeRun(rule, TP, 0, PAIRS);
  const rnd = []; for(let s = 1; s <= SEEDS; s++) rnd.push(closeRun(rule, TP, s, PAIRS));
  const rg = rnd.map(G), rgM = Object.fromEntries(Object.keys(rg[0]).map(g => [g, Object.fromEntries(Object.keys(rg[0][g]).map(k => [k, medOf(rg.map(x => x[g]), k)]))]));
  const rgBeat = Object.fromEntries(Object.keys(rg[0]).map(g => [g, rg.filter(x => (x[g].net ?? 0) < (G(L)[g].net ?? 0)).length + '/' + SEEDS]));
  OUT.close[key] = {all: stats(L), groups: G(L), random: Object.fromEntries(Object.keys(stats(L)).map(k => [k, medOf(rnd.map(stats), k)])), randomGroups: rgM, beatRandom: rgBeat};
  OUT.portfolio[key] = {};
  for(const [setName, set] of [['sab 32', PAIRS], ['sirf forex 28', FX], ['gold + BTC + US OIL', ['XAUUSD', 'BTCUSD', 'USOIL']]]){
    const LL = L.filter(x => set.includes(x.p)), RR = rnd.map(r => r.filter(x => set.includes(x.p)));
    for(const T of [0, 5, 20, 30]){ const pr = portfolio(LL, T), rp = RR.map(r => portfolio(r, T));
      OUT.portfolio[key][`${setName} · ${T ? 'target $' + T : 'bina target'}`] = {...pr, random: {net: medOf(rp, 'net'), avgDay: medOf(rp, 'avgDay'), targetHitPct: medOf(rp, 'targetHitPct'), lossDaysPct: medOf(rp, 'lossDaysPct'), maxDD: medOf(rp, 'maxDD'), worstDay: medOf(rp, 'worstDay'), pct20: medOf(rp, 'pct20')},
        beatRandom: rp.filter(x => x.net < pr.net).length + '/' + SEEDS} } }
  if(TP === 10){ const h = holdRun(rule, TP, 0, PAIRS), hr = []; for(let s = 1; s <= Math.min(SEEDS, 10); s++) hr.push(holdRun(rule, TP, s, PAIRS));
    const hs = L => { const sum = L.reduce((s, x) => s + x.pnl, 0); return {trades: L.length, net: +sum.toFixed(0), tpsAvg: +(L.reduce((s, x) => s + x.tps, 0) / L.length).toFixed(2), worstMae: +Math.min(...L.map(x => x.mae)).toFixed(0)} };
    OUT.hold[key] = {...hs(h.L), stuck: h.stuck.length, stuckPnl: +h.stuck.reduce((s, x) => s + x.pnl, 0).toFixed(0), stuckOldestDays: h.stuck.length ? Math.max(...h.stuck.map(x => x.days)) : 0,
      groups: Object.fromEntries(['Gold', 'BTC', 'US OIL', 'US30', 'Forex'].map(g => [g, hs(h.L.filter(x => groupOf(x.p) === g))])),
      random: {net: medOf(hr.map(x => hs(x.L)), 'net'), stuck: medOf(hr.map(x => ({s: x.stuck.length})), 's')}} }
  console.error(key, JSON.stringify(OUT.close[key].all), 'RND', JSON.stringify(OUT.close[key].random));
}
fs.writeFileSync(path.join(HERE, 'daily-results.json'), JSON.stringify(OUT, null, 1));
console.error('wrote daily-results.json');
