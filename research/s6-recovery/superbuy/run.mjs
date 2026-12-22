// S6 recovery — "सुपर BUY trend तक SELL hold" + दूसरा option "जीतती BUY को $2 तक खींचो" (Ankush 22 Dec 2026, ~10:07 AM IST)
//  Ankush: "बाय का ट्रेड लेने के बाद अगर मार्केट सेल में जा रही है $3 के बाद, तो सेल का ट्रेड ओपन हो जाएगा। उसके बाद सेल के ट्रेड को तब तक
//   होल्ड करेंगे जब तक ... सुपर बाय ट्रेंड ... उस टाइम वो सेल की ट्रेड क्लोज हो जानी चाहिए। और जैसे मार्केट $2-3 ऊपर आएगा, अपना प्रॉफिट बुक"
//  + "0.50 पे ... इसको कुछ इस तरह से खींचा जाए कि अगर सही में बाय हो तो ये पूरा एक ही ट्रेड में $2 का प्रॉफिट निकाल दे" (दूसरा option)
// node research/s6-recovery/superbuy/run.mjs [--selftest]  -> superbuy/results.json (RESULTS.md इन्हीं नंबरों से)
//
// ===== नियम (run से पहले लिखे, data देखकर नहीं बदले) =====
// Data: US OIL Dukascopy LIGHTCMDUSD M1 bid+ask, 28 Sep -> 21 Dec 2026 ~09:28 UTC (trendsell जैसा)। 0.01 lot = 10 bbl: price 0.10 = $1।
// Spread: ask = bid + s, s = 0.014 (broker USOILm) / 0.03 / 0.05। सब फ़ैसले M1 close पर।
// "सुपर BUY trend" (SB) — M1 close पर, सिर्फ़ बंद candle से:
//   CARD  = SAMU FX PRIME 5m card के जो हिस्से data से बन सकते हैं: चारों (चलती 5m candle, 1-min pressure, आख़िरी 3 5m candle, 5m EMA20) BUY
//           (agree = +1) + confidence >= 75 + 5m RSI(14) 50–70।  (Order flow = Binance taker data, Dukascopy में नहीं -> नहीं परखा)
//   SB3 ढीला  = CARD (आपका live entry filter: 4/4 + 75% से ऊपर, + RSI)
//   SB2 मुख्य = CARD + 15m trend ऊपर (बंद 15m close > EMA20 और EMA20 3 candle पहले से ऊपर) + 1h trend ऊपर (वही, 1h पर)
//   SB1 सख़्त = SB2 + आख़िरी 3 बंद 5m candle हरी + M1 close > आख़िरी 16 बंद 15m candle (4 घंटे) का high
// Option 1 cycle (S): base BUY 0.01 हर UTC घंटे की शुरुआत (ask), TP +$0.50; bid <= E - L -> SELL 0.01 lock @ E - L (L = $3 या $2)।
//   Lock के बाद दोनों पैर रखो। SB संकेत (lock वाली M1 के बाद) -> SELL बंद (जो भी भाव)। BUY चलता रहे।
//   कुल (पक्का + खुला) >= लक्ष्य T (+$1 / +$2 / +$3) -> सब बंद (OK)।
//   बचाव (re-lock): SELL बंद होने के बाद कुल <= SELL बंद होने वाले पल का कुल - L  ->  नया SELL 0.01 (वही $3 / $2 नियम), फिर अगला SB -> SELL बंद।
//   SL नहीं, 24h नहीं। NR = बिना re-lock (सिर्फ़ दिखाने को)। CAP10 / CAP20 = कुल <= -$10 / -$20 -> सब बंद (emergency)।
//   Data ख़त्म (21 Dec) पर खुला cycle उस पल के भाव पर गिना (OPEN)।
// तुलना (वही lock पर): WAIT (24h बाद lock बंद), A v11.22 Unlock16, B v11.23 Re-lock (trendsell/run.mjs की हूबहू copy)।
// Option 2 (दूसरा): हर UTC घंटे BUY (एक समय एक), lock की जगह यहाँ -$3 = "lock बना" (गिनती; $ में -$3 - spread माना), 24 trading घंटे में बाज़ार भाव पर बंद।
//   F050 = TP $0.50 (आज) · F200 = TP $2 सीधा · BE = +$0.50 के बाद stop +$0.10 (पक्का), TP $2 · TR = +$0.50 के बाद stop = max(+$0.10, peak - $0.50), TP $2
//   ATR = +$0.50 के बाद stop = max(+$0.10, peak - 1.5×ATR5), TP $2 · STR = +$0.50 के बाद stop = max(+$0.10, आख़िरी 3 बंद 5m candle का low), TP $2
//   H-SB1/H-SB2/H-SB3 = entry पल SB सच -> TR तरीका ($2 तक), वरना $0.50 · HT-SB* = +$0.50 छूते पल (पिछली बंद M1 पर) SB सच -> TR, वरना $0.50 पर बंद।
//   एक bar में पहले stop देखो, फिर TP (कड़ा तरीका)। Peak bar के high से, stop अगली bar से लागू।
// Overfit: IS = lock समय < 2026-11-20T11:23Z, OOS = बाद (sl2 / trendsell वाला split)। कोई setting data देखकर नहीं चुनी।
import fs from 'fs'; import os from 'os'; import zlib from 'zlib'; import * as E from '../ideas20/engine.mjs';
const HERE = new URL('.', import.meta.url).pathname, DATA = HERE + '../data', TAG = '2026-09-28_2026-12-19';
const SELF = process.argv.includes('--selftest'), K = E.K, SPLIT = Date.parse('2026-11-20T11:23:00Z');

function loadExt(){
  const bid = E.readCsv(`${DATA}/oil-${TAG}-bid.csv.gz`), ask = E.readCsv(`${DATA}/oil-${TAG}-ask.csv.gz`);
  const last = bid[bid.length - 1].t, idx = JSON.parse(fs.readFileSync(`${DATA}/daily/index.json`, 'utf8')).days, root = HERE + '../../../';
  for(const d of Object.keys(idx).sort()){ const v = idx[d]; if(Date.parse(v.last) <= last) continue;
    for(const x of E.readCsv(root + v.bid)) if(x.t > last) bid.push(x);
    for(const x of E.readCsv(root + v.ask)) if(x.t > last) ask.push(x) }
  const dir = fs.mkdtempSync(os.tmpdir() + '/sb-'), w = (f, a) => fs.writeFileSync(`${dir}/oil-ext-${f}.csv.gz`, zlib.gzipSync('timestamp,open,high,low,close\n' + a.map(x => [x.t, x.o, x.h, x.l, x.c].join(',')).join('\n')));
  w('bid', bid); w('ask', ask); return E.load(dir, 'ext') }

const D0 = loadExt(), n = D0.n, I = E.indicators(D0);
const withSpread = s => ({...D0, ah: D0.h.map(x => x + s), al: D0.l.map(x => x + s), ac: D0.c.map(x => x + s)});
const c5 = I.c5, c15 = I.c15, c60 = I.c60, N15 = c15.length;
const e60 = E.ema(c60.map(x => x.c), 20);
const hi16 = new Float64Array(N15).fill(NaN), lo16 = new Float64Array(N15).fill(NaN);
for(let k = 15; k < N15; k++){ let h = -1e9, l = 1e9; for(let q = k - 15; q <= k; q++){ h = Math.max(h, c15[q].h); l = Math.min(l, c15[q].l) } hi16[k] = h; lo16[k] = l }
const brk16 = i => { const k = I.k15[i]; if(k < 16) return 0; return D0.c[i] > hi16[k] ? 1 : D0.c[i] < lo16[k] ? -1 : 0 };

/* ---------- सुपर BUY trend ---------- */
const card = i => { const k = I.k5[i]; return k >= 25 && D0.mv[i] && I.agree[i] === 1 && I.conf[i] >= 75 && I.r5[k] >= 50 && I.r5[k] <= 70 };
const up15 = i => { const k = I.k15[i]; return k >= 25 && c15[k].c > I.e15[k] && I.e15[k] > I.e15[k - 3] };
const up60 = i => { const k = I.k60[i]; return k >= 25 && c60[k].c > e60[k] && e60[k] > e60[k - 3] };
const green3 = i => { const k = I.k5[i]; return k >= 3 && [0, 1, 2].every(q => c5[k - q].c > c5[k - q].o) };
const SBF = {SB3: card, SB2: i => card(i) && up15(i) && up60(i), SB1: i => card(i) && up15(i) && up60(i) && green3(i) && brk16(i) === 1};
const SB = Object.fromEntries(Object.entries(SBF).map(([k, f]) => { const a = new Uint8Array(n); for(let i = 0; i < n; i++) a[i] = f(i) ? 1 : 0; return [k, a] }));

/* ---------- locks (L = price) ---------- */
function locksX(D, X){ const L = []; let i = 0;
  while(i < D.n){ if(!D.mv[i] || new Date(D.t[i]).getUTCMinutes() !== 0){ i++; continue }
    const Ep = D.ac[i]; let j = i + 1, res = null;
    for(; j < D.n && D.tm[j] - D.tm[i] < 1440; j++){ if(!D.mv[j]) continue; if(D.l[j] <= Ep - X){ res = 'SL'; break } if(D.h[j] >= Ep + 0.05){ res = 'TP'; break } }
    i = j + 1; if(res === 'SL'){ L.push({j, E: Ep, Lp: Ep - X}); while(i < D.n && D.tm[i] - D.tm[j] < 360) i++ } }
  return L }

/* ---------- one cycle: WAIT | A | B (trendsell copy) | S (नया) ---------- */
function cycle(D, lk, kind, o = {}){
  const legs = [{dir: 1, e: lk.E}, {dir: -1, e: lk.Lp}], T = o.target ?? 1, tm0 = D.tm[lk.j], LU = o.L * K;
  let real = 0, st = 'LOCKED', lvl = 0, relocks = 0, unlocks = 0, lockBar = lk.j, px = 0, res = 'OPEN', i = lk.j + 1;
  const pv = (x, i) => x.dir * ((x.dir > 0 ? D.c[i] : D.ac[i]) - x.e) * K;
  const mtm = i => legs.reduce((p, x) => p + pv(x, i), 0);
  const closeLeg = (dir, i) => { const k = legs.findIndex(x => x.dir === dir); real += pv(legs[k], i); legs.splice(k, 1) };
  const closeAll = i => { real += mtm(i); legs.length = 0 };
  let mn = mtm(lk.j);
  for(; i < D.n; i++){
    if((kind === 'A' || kind === 'WAIT') && D.tm[i] - tm0 >= 1440){ i--; while(i > 0 && !D.mv[i]) i--; closeAll(i); res = 'TIMEOUT'; break }
    if(!D.mv[i]) continue;
    if(kind === 'A'){
      if(st === 'LOCKED'){ const b = brk16(i); if(b){ closeLeg(-b, i); st = 'UNLOCKED'; unlocks++; px = b > 0 ? D.ac[i] : D.c[i] } }
      else { const x = legs[0], adv = x.dir > 0 ? px - D.c[i] : D.ac[i] - px; if(adv >= 0.20){ mn = Math.min(mn, real + mtm(i)); closeAll(i); res = 'STOP'; break } }
      const t = real + mtm(i); mn = Math.min(mn, t); if(t >= T){ closeAll(i); res = 'OK'; break } continue }
    let t = real + mtm(i); mn = Math.min(mn, t);
    if(kind !== 'WAIT' && t >= T){ closeAll(i); res = 'OK'; break }
    if(o.cap && t <= -o.cap){ closeAll(i); res = 'CAP'; break }
    if(kind === 'B'){
      if(st === 'LOCKED' || st === 'RELOCKED'){ if(st === 'LOCKED' || i > lockBar){ const b = brk16(i); if(b){ closeLeg(-b, i); unlocks++; st = 'UNLOCKED'; lvl = real + mtm(i) } } }
      else if(t <= lvl - 0.50){ const d = -legs[0].dir; legs.push({dir: d, e: d > 0 ? D.ac[i] : D.c[i]}); relocks++; lockBar = i; st = 'RELOCKED' } }
    else if(kind === 'S'){
      if(st === 'LOCKED'){ if(i > lockBar && o.sig[i]){ closeLeg(-1, i); unlocks++; st = 'UNLOCKED'; lvl = real + mtm(i) } }
      else if(!o.noRelock && t <= lvl - LU){ legs.push({dir: -1, e: D.c[i]}); relocks++; lockBar = i; st = 'LOCKED' } }
    t = real + mtm(i); mn = Math.min(mn, t) }
  let iEnd = Math.min(i, D.n - 1), usd;
  if(res === 'OPEN'){ iEnd = D.n - 1; while(iEnd > 0 && !D.mv[iEnd]) iEnd--; usd = real + mtm(iEnd) } else usd = real;
  return {res, usd: +usd.toFixed(2), t: D.t[lk.j], days: +((D.t[iEnd] - D.t[lk.j]) / 864e5).toFixed(2), worst: +mn.toFixed(2), relocks, unlocks, iEnd}
}

function summ(rs){
  const N = rs.length, ok = rs.filter(r => r.res === 'OK'), op = rs.filter(r => r.res === 'OPEN'), loss = rs.filter(r => r.res !== 'OPEN' && r.usd < -0.005);
  const s = a => +a.reduce((p, r) => p + r.usd, 0).toFixed(1), avg = (a, f) => a.length ? +(a.reduce((p, r) => p + f(r), 0) / a.length).toFixed(2) : null;
  const is = rs.filter(r => r.t < SPLIT), oos = rs.filter(r => r.t >= SPLIT);
  return {n: N, ok: ok.length, okPct: N ? +(100 * ok.length / N).toFixed(1) : 0, open: op.length, openUsd: s(op), closedLoss: loss.length, closedLossUsd: s(loss),
    cap: rs.filter(r => r.res === 'CAP').length, net: s(rs), isNet: s(is), oosNet: s(oos), isN: is.length, oosN: oos.length,
    worst: rs.length ? Math.min(...rs.map(r => r.worst)) : 0, worse10: rs.filter(r => r.worst <= -10).length, worse20: rs.filter(r => r.worst <= -20).length,
    avgDaysOk: avg(ok, r => r.days), maxDays: rs.length ? Math.max(...rs.map(r => r.days)) : 0, avgRelocks: avg(rs, r => r.relocks), maxRelocks: rs.length ? Math.max(...rs.map(r => r.relocks)) : 0}
}

/* ---------- system view: एक खाता, असली क्रम ---------- */
function system(D, kind, o, i0 = 0){
  let i = i0, eq = 0, pk = 0, dd = 0, base = 0, cyc = [];
  while(i < D.n){
    if(!D.mv[i] || new Date(D.t[i]).getUTCMinutes() !== 0){ i++; continue }
    const Ep = D.ac[i]; let j = i + 1, res = null;
    for(; j < D.n && D.tm[j] - D.tm[i] < 1440; j++){ if(!D.mv[j]) continue; if(D.l[j] <= Ep - o.L){ res = 'SL'; break } if(D.h[j] >= Ep + 0.05){ res = 'TP'; break } }
    if(j >= D.n) break;
    if(res === 'TP'){ base++; eq += 0.5; pk = Math.max(pk, eq); i = j + 1; continue }
    if(!res){ base++; eq += (D.c[j - 1] - Ep) * K; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); i = j; continue }
    const r = cycle(D, {j, E: Ep, Lp: Ep - o.L}, kind, o); cyc.push(r);
    dd = Math.max(dd, pk - (eq + r.worst)); eq += r.usd; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq);
    if(r.res === 'OPEN') break; i = r.iEnd + 1 }
  const sm = summ(cyc);
  const last = cyc[cyc.length - 1];
  return {baseTP: base, locks: cyc.length, ok: sm.ok, open: sm.open, closedLoss: sm.closedLoss, total: +eq.toFixed(1), maxDDfloat: +dd.toFixed(1), worstCycle: sm.worst, maxDays: sm.maxDays,
    stuck: last && last.res === 'OPEN' ? {from: new Date(last.t).toISOString().slice(0, 16), usd: last.usd, worst: last.worst, days: last.days} : null}
}
// कई शुरुआत: पहले 35 दिन, हर UTC दिन की पहली चलती bar से एक खाता शुरू (अलग entry समय -> अलग रास्ता)
function multiStart(D, kind, o){
  const starts = []; let day = -1;
  for(let i = 0; i < D.n && starts.length < 35; i++){ if(!D.mv[i]) continue; const d = Math.floor(D.t[i] / 864e5); if(d !== day){ day = d; starts.push(i) } }
  const rs = starts.map(i0 => system(D, kind, o, i0)), med = a => { const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)] };
  return {runs: rs.length, stuck20: rs.filter(r => r.stuck && r.stuck.worst <= -20).length, medTotal: +med(rs.map(r => r.total)).toFixed(1),
    minTotal: Math.min(...rs.map(r => r.total)), maxTotal: Math.max(...rs.map(r => r.total)), medDD: +med(rs.map(r => r.maxDDfloat)).toFixed(1), maxDD: Math.max(...rs.map(r => r.maxDDfloat)),
    medLocks: med(rs.map(r => r.locks))}
}

/* ---------- Option 2: जीतती BUY को $2 तक ---------- */
// mode: {tp, act (stop चालू करने की कमाई price), lockIn, trail: null|'fix'|'atr'|'str', gate: null | {sig, at: 'entry'|'touch'}}
function opt2(D, m){
  const out = []; let i = 0;
  while(i < D.n){
    if(!D.mv[i] || new Date(D.t[i]).getUTCMinutes() !== 0){ i++; continue }
    const e = D.ac[i], i0 = i; let tp = m.tp, stop = null, pk = 0, j = i + 1, px = null, why = null, touched = false;
    let run = m.trail != null;                         // gate नहीं तो सीधे mode
    if(m.gate){ run = m.gate.at === 'entry' ? !!m.gate.sig[i0] : false; if(!run) tp = 0.05 }
    for(; j < D.n; j++){
      if(D.tm[j] - D.tm[i0] >= 1440){ let q = j - 1; while(q > i0 && !D.mv[q]) q--; px = D.c[q]; why = 'TIME'; j = q; break }
      if(!D.mv[j]) continue;
      const lo = D.l[j], hi = D.h[j];
      if(lo <= e - 0.30){ px = e - 0.30; why = 'LOCK'; break }
      if(stop != null && lo <= stop){ px = stop; why = 'STOP'; break }
      if(m.gate && m.gate.at === 'touch' && !touched && hi >= e + 0.05){ touched = true;
        if(m.gate.sig[j - 1]){ run = true; tp = m.tp } else { px = e + 0.05; why = 'TP'; break } }
      if(hi >= e + tp){ px = e + tp; why = 'TP'; break }
      if(hi >= e + 0.05) touched = true;
      if(run && m.trail){ pk = Math.max(pk, hi - e);
        if(pk >= m.act){ let s = e + m.lockIn;
          if(m.trail === 'fix') s = Math.max(s, e + pk - 0.05);
          else if(m.trail === 'atr'){ const k = I.k5[j]; s = Math.max(s, e + pk - 1.5 * (I.atr5[k] || 0.05)) }
          else if(m.trail === 'str'){ const k = I.k5[j]; if(k >= 3) s = Math.max(s, Math.min(c5[k].l, c5[k - 1].l, c5[k - 2].l)) }
          stop = stop == null ? s : Math.max(stop, s) } } }
    if(px == null) break;                                 // data ख़त्म
    const usd = (px - e) * K;
    out.push({t: D.t[i0], usd: +usd.toFixed(2), why, touched, pk: +(Math.max(pk, 0) * K).toFixed(2), hrs: +((D.tm[j] - D.tm[i0]) / 60).toFixed(2)});
    i = j + 1; if(why === 'LOCK') while(i < D.n && D.tm[i] - D.tm[j] < 360) i++ }
  return out }
function osumm(tr, s){
  const N = tr.length, w = tr.filter(x => x.usd > 0), lk = tr.filter(x => x.why === 'LOCK'), lockVal = -3 - s * K;
  const sum = tr.reduce((p, x) => p + (x.why === 'LOCK' ? lockVal : x.usd), 0), noLock = tr.filter(x => x.why !== 'LOCK');
  const is = tr.filter(x => x.t < SPLIT), oos = tr.filter(x => x.t >= SPLIT), ss = a => +a.reduce((p, x) => p + (x.why === 'LOCK' ? lockVal : x.usd), 0).toFixed(1);
  return {n: N, winPct: N ? +(100 * w.length / N).toFixed(1) : 0, avgWin: w.length ? +(w.reduce((p, x) => p + x.usd, 0) / w.length).toFixed(2) : 0,
    reach2: tr.filter(x => x.usd >= 1.99).length, locks: lk.length, touchedThenLock: lk.filter(x => x.touched).length,
    touchedThenNotWin: tr.filter(x => x.touched && x.usd <= 0).length, net: +sum.toFixed(1), perTrade: N ? +(sum / N).toFixed(3) : 0,
    netNoLock: +noLock.reduce((p, x) => p + x.usd, 0).toFixed(1), isNet: ss(is), oosNet: ss(oos), avgHrs: N ? +(tr.reduce((p, x) => p + x.hrs, 0) / N).toFixed(2) : 0}
}

/* ---------- variants ---------- */
function v1(L){ const V = {WAIT: ['WAIT', {L}], 'A v11.22': ['A', {L}], 'B v11.23': ['B', {L}]};
  for(const sg of ['SB1', 'SB2', 'SB3']) for(const T of [1, 2, 3]){ V[`S ${sg} T${T}`] = ['S', {L, sig: SB[sg], target: T}];
    V[`S ${sg} T${T} CAP10`] = ['S', {L, sig: SB[sg], target: T, cap: 10}]; V[`S ${sg} T${T} CAP20`] = ['S', {L, sig: SB[sg], target: T, cap: 20}] }
  for(const T of [1, 2, 3]) V[`S SB2 T${T} NR`] = ['S', {L, sig: SB.SB2, target: T, noRelock: true}];
  return V }
const V2 = {F050: {tp: 0.05}, F200: {tp: 0.20}, BE: {tp: 0.20, act: 0.05, lockIn: 0.01, trail: 'be'}, TR: {tp: 0.20, act: 0.05, lockIn: 0.01, trail: 'fix'},
  ATR: {tp: 0.20, act: 0.05, lockIn: 0.01, trail: 'atr'}, STR: {tp: 0.20, act: 0.05, lockIn: 0.01, trail: 'str'},
  ...Object.fromEntries(['SB1', 'SB2', 'SB3'].flatMap(g => [[`H-${g}`, {tp: 0.20, act: 0.05, lockIn: 0.01, trail: 'fix', gate: {sig: SB[g], at: 'entry'}}],
    [`HT-${g}`, {tp: 0.20, act: 0.05, lockIn: 0.01, trail: 'fix', gate: {sig: SB[g], at: 'touch'}}]]))};

/* ---------- selftest: trendsell नंबर दोहराओ ($2 lock, 0.014) ---------- */
if(SELF){ const D = withSpread(0.014), L = locksX(D, 0.20);
  const w = summ(L.map(lk => cycle(D, lk, 'WAIT', {L: 0.20}))), a = summ(L.map(lk => cycle(D, lk, 'A', {L: 0.20}))), b = summ(L.map(lk => cycle(D, lk, 'B', {L: 0.20})));
  const sb = summ(L.map(lk => cycle(D, lk, 'S', {L: 0.20, sig: SB.SB2, target: 2})));
  const f = osumm(opt2(D, V2.F050), 0.014), f2 = osumm(opt2(D, V2.F200), 0.014);
  const ok = [L.length === 142, Math.abs(w.net - (-303.9)) < 0.15, Math.abs(a.net - (-233.0)) < 0.15, Math.abs(b.net - (-525.9)) < 0.15,
    sb.ok + sb.open + sb.closedLoss === sb.n, sb.closedLoss === 0, f.reach2 === 0, f2.avgWin >= 1.99 || f2.winPct === 0];
  console.log('selftest', ok.every(Boolean) ? 'PASS' : 'FAIL', {locks: L.length, wait: w.net, A: a.net, B: b.net, S: [sb.ok, sb.open, sb.closedLoss], F050: f, sbCount: Object.fromEntries(Object.entries(SB).map(([k, a]) => [k, a.reduce((p, x) => p + x, 0)]))});
  process.exit(ok.every(Boolean) ? 0 : 1) }

const out = {meta: {from: new Date(D0.t[0]).toISOString(), to: new Date(D0.t[n - 1]).toISOString(), split: new Date(SPLIT).toISOString(),
  sbBars: Object.fromEntries(Object.entries(SB).map(([k, a]) => [k, a.reduce((p, x) => p + x, 0)]))}, opt1: {}, opt2: {}, cycles: {}};
for(const s of [0.014, 0.03, 0.05]){ const D = withSpread(s); out.opt1[s] = {}; out.opt2[s] = {};
  for(const L of [0.30, 0.20]){ const LK = locksX(D, L), key = L === 0.30 ? 'lock3' : 'lock2'; out.opt1[s][key] = {locks: LK.length, paired: {}, system: {}};
    for(const [name, [kind, o]] of Object.entries(v1(L))){ const rs = LK.map(lk => cycle(D, lk, kind, o));
      out.opt1[s][key].paired[name] = summ(rs); out.opt1[s][key].system[name] = system(D, kind, o);
      if(!name.includes('NR') && (!name.includes('CAP') || name.includes('T2'))) (out.opt1[s][key].multi ??= {})[name] = multiStart(D, kind, o);
      if(s === 0.014 && /^(B v11.23|S SB[123] T2)$/.test(name)) out.cycles[`${key} ${name}`] = rs.map(r => ({t: new Date(r.t).toISOString().slice(0, 16), res: r.res, usd: r.usd, worst: r.worst, days: r.days, relocks: r.relocks})) }
    process.stderr.write(`${s}/${key} `) }
  for(const [name, m] of Object.entries(V2)) out.opt2[s][name] = osumm(opt2(D, m), s) }
fs.writeFileSync(HERE + 'results.json', JSON.stringify(out, null, 1)); console.error('\ndone');
