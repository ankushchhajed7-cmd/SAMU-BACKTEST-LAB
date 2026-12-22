// S6 पहली trade के exit तरीके — "plus में गया trade वापस minus न बने" (Ankush 22 Dec 2026, ~12:17 PM IST)
//  Ankush: "ये ट्रेड 0.40 तक प्लस में जाके आया और फिर से अभी ये माइनस में निकल गया। ऐसा कोई सिस्टम नहीं लगा सकते क्या? जैसे प्लस में रहा
//   तो अपना प्रॉफिट निकलना चाहिए ... ज़्यादा भी मिले प्रॉफिट और कम होता तो कम भी एक्सेप्ट हो।"  ->  "पहले backtest करो"
// node research/s6-recovery/exits/run.mjs [--selftest]  -> exits/results.json (RESULTS.md इन्हीं नंबरों से)
//
// ===== नियम (run से पहले लिखे, data देखकर नहीं बदले) =====
// Data: US OIL Dukascopy LIGHTCMDUSD M1 bid+ask, 28 Sep -> 21 Dec 2026 ~09:28 UTC (superbuy / trendsell वाला)। 0.01 lot = 10 bbl: price 0.10 = $1।
// Spread: ask = bid + s, s = 0.014 (broker USOILm) / 0.03 / 0.05।
// Entry (superbuy "Option 2" जैसा): हर UTC घंटे की शुरुआत पर एक trade (एक समय में एक)। BUY = ask पर, SELL = bid पर (उल्टा रूप भी परखा,
//   क्योंकि आपका दिखाया trade SELL था)। Trade -$2 उल्टा = "lock बना" (v11.24: S6_AU_LockUsd 2) -> गिनती में -$2 - spread माना, फिर 6 trading घंटे
//   नया trade नहीं (एक गिरावट के कई lock न गिनें)। 24 trading घंटे में बाज़ार भाव पर बंद।
// v11.24 (EA code, S6MnlTrail): TP +$2; कमाई v >= +$0.70 -> पक्का = 0.50 + floor((v-0.70)/0.20)*0.20 (0.70->0.50, 0.90->0.70 ...); v <= पक्का -> बंद।
// v11.23: TP +$1; +$0.60 -> +$0.50 पक्का, हर $0.10 आगे।   F050: पुराना सीधा TP +$0.50।
// नए तरीके (v11.24 के ऊपर जोड़े, TP $2 वही):
//   EB30 जल्दी breakeven: +$0.30 -> +$0.10 पक्का, +$0.50 -> +$0.30, फिर हर $0.20 (0.70 पर 0.50, v11.24 जैसा)।  EB25: +$0.25 -> +$0.05, फिर हर $0.20।
//   T10 / T15 / T30 समय: entry से 10/15/30 मिनट बाद, जब भी बंद M1 पर कमाई >= +$0.10 -> वहीं बंद।
//   OC20 / OC30 उल्टी candle: trade कभी +$0.25 तक गया हो, फिर एक बंद 1-min candle उल्टे रंग की, body >= candle का 60% और body >= $0.20 / $0.30
//     (price 0.02 / 0.03) -> उस candle के close पर बंद (जो भी कमाई/घाटा)।
//   Combo: EB30+T15, EB30+OC20, T15+OC20, EB30+T15+OC20, EB25+T10।
// Bar के अंदर क्रम (कड़ा): पहले lock, फिर पक्का stop, फिर TP; peak bar के high/low से, नया पक्का stop अगली bar से लागू; समय/candle exit bar के close पर।
// Overfit: IS = entry < 2026-11-20T11:23Z, OOS = बाद (sl2 / trendsell / superbuy वाला split)। कोई setting data देखकर नहीं चुनी।
import fs from 'fs'; import os from 'os'; import zlib from 'zlib'; import * as E from '../ideas20/engine.mjs';
const HERE = new URL('.', import.meta.url).pathname, DATA = HERE + '../data', TAG = '2026-09-28_2026-12-19';
const SELF = process.argv.includes('--selftest'), K = E.K, SPLIT = Date.parse('2026-11-20T11:23:00Z');

function loadExt(){
  const bid = E.readCsv(`${DATA}/oil-${TAG}-bid.csv.gz`), ask = E.readCsv(`${DATA}/oil-${TAG}-ask.csv.gz`);
  const last = bid[bid.length - 1].t, idx = JSON.parse(fs.readFileSync(`${DATA}/daily/index.json`, 'utf8')).days, root = HERE + '../../../';
  for(const d of Object.keys(idx).sort()){ const v = idx[d]; if(Date.parse(v.last) <= last) continue;
    for(const x of E.readCsv(root + v.bid)) if(x.t > last) bid.push(x);
    for(const x of E.readCsv(root + v.ask)) if(x.t > last) ask.push(x) }
  const dir = fs.mkdtempSync(os.tmpdir() + '/ex-'), w = (f, a) => fs.writeFileSync(`${dir}/oil-ext-${f}.csv.gz`, zlib.gzipSync('timestamp,open,high,low,close\n' + a.map(x => [x.t, x.o, x.h, x.l, x.c].join(',')).join('\n')));
  w('bid', bid); w('ask', ask); return E.load(dir, 'ext') }

const D0 = loadExt(), n = D0.n;
const withSpread = s => ({...D0, ah: D0.h.map(x => x + s), al: D0.l.map(x => x + s), ac: D0.c.map(x => x + s)});

/* ---------- एक trade ---------- (सब दूरी price में: 0.01 = $0.10) */
function run(D, dir, m){
  const out = []; let i = 0;
  while(i < D.n){
    if(!D.mv[i] || new Date(D.t[i]).getUTCMinutes() !== 0){ i++; continue }
    const i0 = i, e = dir > 0 ? D.ac[i] : D.c[i];
    let stop = null, pk = 0, j = i + 1, px = null, why = null;
    for(; j < D.n; j++){
      if(D.tm[j] - D.tm[i0] >= 1440){ let q = j - 1; while(q > i0 && !D.mv[q]) q--; px = dir > 0 ? D.c[q] - e : e - D.ac[q]; why = 'TIME'; j = q; break }
      if(!D.mv[j]) continue;
      const fav = dir > 0 ? D.h[j] - e : e - D.al[j];
      // भाव से सीधी तुलना (superbuy opt2 जैसी, ताकि float गोलाई से नतीजा न बदले)
      if(dir > 0 ? D.l[j] <= e - m.L : D.ah[j] >= e + m.L){ px = -m.L; why = 'LOCK'; break }
      if(stop != null && (dir > 0 ? D.l[j] <= e + stop : D.ah[j] >= e - stop)){ px = stop; why = 'STOP'; break }
      if(dir > 0 ? D.h[j] >= e + m.tp : D.al[j] <= e - m.tp){ px = m.tp; why = 'TP'; break }
      pk = Math.max(pk, fav);
      const cp = dir > 0 ? D.c[j] - e : e - D.ac[j], mins = D.tm[j] - D.tm[i0];
      if(m.time && mins >= m.time && cp >= 0.01){ px = cp; why = 'TIMEX'; break }
      if(m.oc && pk >= 0.025){ const body = D.c[j] - D.o[j], rg = D.h[j] - D.l[j];
        if(Math.sign(body) === -dir && Math.abs(body) >= 0.6 * rg && Math.abs(body) >= m.oc - 1e-9){ px = cp; why = 'CANDLE'; break } }
      if(m.trail && pk >= m.trail[0] - 1e-9){ const want = Math.max(m.trail[1], m.trail[1] + Math.floor((pk - m.trail[0] + 1e-9) / m.trail[2]) * m.trail[2]);
        stop = stop == null ? want : Math.max(stop, want) } }
    if(px == null) break;                                   // data ख़त्म
    out.push({t: D.t[i0], usd: +(px * K).toFixed(2), why, pk: +(pk * K).toFixed(2), mins: D.tm[j] - D.tm[i0]});
    i = j + 1; if(why === 'LOCK') while(i < D.n && D.tm[i] - D.tm[j] < 360) i++ }
  return out }

function summ(tr, s, L){
  const lockVal = -L * K - s * K, val = x => x.why === 'LOCK' ? lockVal : x.usd, N = tr.length;
  const w = tr.filter(x => x.usd > 0.005), ls = tr.filter(x => x.why !== 'LOCK' && x.usd < -0.005), lk = tr.filter(x => x.why === 'LOCK');
  const sum = a => +a.reduce((p, x) => p + val(x), 0).toFixed(1);
  let eq = 0, peq = 0, dd = 0; for(const x of tr){ eq += val(x); peq = Math.max(peq, eq); dd = Math.max(dd, peq - eq) }
  const p25 = tr.filter(x => x.pk >= 0.25), p40 = tr.filter(x => x.pk >= 0.40), why = {};
  for(const x of tr) why[x.why] = (why[x.why] || 0) + 1;
  return {n: N, net: sum(tr), perTrade: N ? +(sum(tr) / N).toFixed(3) : 0, winPct: N ? +(100 * w.length / N).toFixed(1) : 0,
    avgWin: w.length ? +(w.reduce((p, x) => p + x.usd, 0) / w.length).toFixed(2) : 0,
    avgSmallLoss: ls.length ? +(ls.reduce((p, x) => p + x.usd, 0) / ls.length).toFixed(2) : 0, smallLoss: ls.length,
    locks: lk.length, reach2: tr.filter(x => x.why === 'TP' && x.usd >= 1.99).length,
    plus25: p25.length, plus25ThenMinus: p25.filter(x => val(x) < -0.005).length, plus25ThenLock: p25.filter(x => x.why === 'LOCK').length,
    plus40ThenMinus: p40.filter(x => val(x) < -0.005).length, plus40ThenLock: p40.filter(x => x.why === 'LOCK').length,
    maxDD: +dd.toFixed(1), isNet: sum(tr.filter(x => x.t < SPLIT)), oosNet: sum(tr.filter(x => x.t >= SPLIT)),
    avgMins: N ? +(tr.reduce((p, x) => p + x.mins, 0) / N).toFixed(1) : 0, why}
}

/* ---------- variants ---------- */
const L2 = 0.20, T24 = [0.07, 0.05, 0.02];
const V = {
  'v11.24': {L: L2, tp: 0.20, trail: T24},
  'v11.23': {L: L2, tp: 0.10, trail: [0.06, 0.05, 0.01]},
  'F050':   {L: L2, tp: 0.05},
  'EB30':   {L: L2, tp: 0.20, trail: [0.03, 0.01, 0.02]},
  'EB25':   {L: L2, tp: 0.20, trail: [0.025, 0.005, 0.02]},
  'T10':    {L: L2, tp: 0.20, trail: T24, time: 10},
  'T15':    {L: L2, tp: 0.20, trail: T24, time: 15},
  'T30':    {L: L2, tp: 0.20, trail: T24, time: 30},
  'OC20':   {L: L2, tp: 0.20, trail: T24, oc: 0.02},
  'OC30':   {L: L2, tp: 0.20, trail: T24, oc: 0.03},
  'EB30+T15':      {L: L2, tp: 0.20, trail: [0.03, 0.01, 0.02], time: 15},
  'EB30+OC20':     {L: L2, tp: 0.20, trail: [0.03, 0.01, 0.02], oc: 0.02},
  'T15+OC20':      {L: L2, tp: 0.20, trail: T24, time: 15, oc: 0.02},
  'EB30+T15+OC20': {L: L2, tp: 0.20, trail: [0.03, 0.01, 0.02], time: 15, oc: 0.02},
  'EB25+T10':      {L: L2, tp: 0.20, trail: [0.025, 0.005, 0.02], time: 10},
};

/* ---------- selftest: superbuy opt2 F050 / F200 ($3 lock, 0.014) दोहराओ ---------- */
if(SELF){ const D = withSpread(0.014);
  const f = summ(run(D, 1, {L: 0.30, tp: 0.05}), 0.014, 0.30), f2 = summ(run(D, 1, {L: 0.30, tp: 0.20}), 0.014, 0.30);
  // trail formula: v11.24 पर +$0.70 -> 0.50, +$0.89 -> 0.50, +$0.90 -> 0.70
  const want = (pk, t) => Math.max(t[1], t[1] + Math.floor((pk - t[0] + 1e-9) / t[2]) * t[2]);
  const ok = [f.n === 631, f.net === -121.3, f2.n === 382, f2.net === -37.8, f2.reach2 === 226,
    Math.abs(want(0.07, T24) - 0.05) < 1e-9, Math.abs(want(0.089, T24) - 0.05) < 1e-9, Math.abs(want(0.09, T24) - 0.07) < 1e-9,
    Math.abs(want(0.03, [0.03, 0.01, 0.02]) - 0.01) < 1e-9, Math.abs(want(0.05, [0.03, 0.01, 0.02]) - 0.03) < 1e-9];
  console.log('selftest', ok.every(Boolean) ? 'PASS' : 'FAIL', {F050: [f.n, f.net], F200: [f2.n, f2.net, f2.reach2], ok});
  process.exit(ok.every(Boolean) ? 0 : 1) }

const out = {meta: {from: new Date(D0.t[0]).toISOString(), to: new Date(D0.t[n - 1]).toISOString(), split: new Date(SPLIT).toISOString(),
  lockUsd: 2, note: 'lock = -$2 - spread गिना; recovery cycle का असली नतीजा इसमें नहीं'}, res: {}};
for(const s of [0.014, 0.03, 0.05]){ const D = withSpread(s); out.res[s] = {};
  for(const [dn, dir] of [['BUY', 1], ['SELL', -1]]){ out.res[s][dn] = {};
    for(const [name, m] of Object.entries(V)) out.res[s][dn][name] = summ(run(D, dir, m), s, m.L) } }
fs.writeFileSync(HERE + 'results.json', JSON.stringify(out, null, 1));
for(const s of [0.014, 0.03, 0.05]) for(const dn of ['BUY', 'SELL']){ console.log(`\n== spread ${s} ${dn}`);
  for(const [k, r] of Object.entries(out.res[s][dn])) console.log(k.padEnd(15), JSON.stringify({n: r.n, net: r.net, pt: r.perTrade, win: r.winPct, aw: r.avgWin, lk: r.locks, tp2: r.reach2, p25: r.plus25, p25m: r.plus25ThenMinus, p25l: r.plus25ThenLock, p40m: r.plus40ThenMinus, dd: r.maxDD, is: r.isNet, oos: r.oosNet})) }
