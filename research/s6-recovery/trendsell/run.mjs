// S6 recovery — "SELL को trend तक चलने दो" (Ankush 21 Dec 2026, 9:33 PM IST) बनाम v11.22 Unlock16 बनाम v11.23 Re-lock.
//  Ankush: "जो सेल का ट्रेड लगेगा वो तब तक खींचेगा जब तक सेल का ट्रेंड होगा। अगर ट्रेंड बदलता है ... उस टाइम पे वो सेल का ट्रेड
//   क्लोज हो जाएगा। यानी वहाँ से मार्केट थोड़ा ऊपर आया तो फिर अपना टीपी हिट हो जाएगा।"  +  (10:36 PM) "पहले backtest करो"
// node research/s6-recovery/trendsell/run.mjs [--selftest]  -> trendsell/results.json (RESULTS.md इन्हीं नंबरों से लिखा)
//
// ===== नियम (run से पहले लिखे, data देखकर नहीं बदले) =====
// Data: US OIL Dukascopy LIGHTCMDUSD M1 bid+ask, 28 Sep -> 21 Dec 2026 ~09:28 UTC (sl2 वाली file + data/daily/ के 20, 21 Dec)।
//   0.01 lot = 10 bbl: price 0.10 = $1। Spread: ask = bid + s, s = 0.014 (broker USOILm) / 0.03 / 0.05।
// Lock set = sl2 जैसा: हर UTC घंटे की शुरुआत BUY 0.01 (ask), TP +$0.50, bid low <= E - 0.20 -> SELL 0.01 lock @ E - 0.20 ($2 lock)।
//   Lock के बाद 6 trading घंटे नया base नहीं। हर तरीका इन्हीं lock पर (paired)। Cycle लक्ष्य = कुल (पक्का + खुले) >= +$1 -> सब बंद।
//   सब फ़ैसले M1 candle के close पर (bid close), BUY की क़ीमत bid, SELL की ask।
// "16×15m high / low" = आख़िरी 16 बंद 15m candle का high / low (EA: iHighest(M15, 16, shift 1))।
// A  v11.22  : lock -> M1 close > high16 => SELL बंद, BUY रखो; < low16 => BUY बंद, SELL रखो। बचे पैर का SL $2 (unlock price से, close पर),
//              SL लगे => सब बंद (STOP)। 24 trading घंटे => सब बंद (TIMEOUT)। (sl2 का UNL16 'X' +$1 — selftest उसका नंबर दोहराता है)
// B  v11.23  : पहला unlock A जैसा। फिर SL नहीं, 24h नहीं। UNLOCKED: कुल <= unlock वाला कुल - $0.50 => उल्टा 0.01 खोलो (RE-LOCK)।
//              RE-LOCKED: re-lock वाली M1 के बाद, M1 close > high16 => SELL बंद / < low16 => BUY बंद, नया "unlock वाला कुल" = अभी का कुल।
//              सिर्फ़ कुल >= +$1 पर बंद। Data ख़त्म होने पर खुला cycle उस पल के भाव पर गिना (OPEN)।
// C  नया     : BUY कभी बंद नहीं। SELL lock गिरावट में चलता रहे। "Trend ऊपर पलटा" संकेत आए => SELL बंद (BUY अकेला)।
//              बचाव (v11.23 जैसा): SELL बंद होने के बाद कुल <= उस पल का कुल - $0.50 => नया SELL 0.01 (RE-LOCK), फिर अगला संकेत => SELL बंद।
//              सिर्फ़ कुल >= +$1 पर बंद, SL नहीं, 24h नहीं।
//   संकेत के रूप:  C16R = M1 close > high16 और 5m RSI(14, आख़िरी बंद 5m candle, Wilder) > 50  (Ankush को बताया मुख्य रूप)
//                  C16  = सिर्फ़ M1 close > high16
//                  CFR  = M1 close > आख़िरी पक्का 15m swing high (fractal, 2 candle दोनों तरफ़) और RSI > 50
//                  CF   = सिर्फ़ fractal swing high
//   हर रूप का "P" साथी: SELL सिर्फ़ तब बंद जब वह ख़ुद फ़ायदे में हो (ask < SELL का भाव)।
//   अतिरिक्त: B और C16R लक्ष्य 0 (no profit no loss) — Ankush: "भले नो प्रॉफिट नो लॉस में गया चलेगा"।
// D  WAIT    : कुछ न करो, 24h बाद lock बंद (sl2 baseline)।
// Overfit: IS = lock समय < 2026-11-20T11:23Z (sl2 वाला split), OOS = बाद के। कोई setting data से नहीं चुनी।
// System view = असली क्रम: base -> TP / lock -> cycle पूरा होने तक इंतज़ार -> फिर अगला base। Floating सहित सबसे बड़ा DD।
// सिर्फ़ BUY पहले (engine ऐसा ही है); SELL पहले वाला mirror नहीं परखा।
import fs from 'fs'; import os from 'os'; import zlib from 'zlib'; import * as E from '../ideas20/engine.mjs';
const HERE = new URL('.', import.meta.url).pathname, DATA = HERE + '../data', TAG = '2026-09-28_2026-12-19';
const SELF = process.argv.includes('--selftest'), K = E.K, SPLIT = Date.parse('2026-11-20T11:23:00Z');

/* ---------- data: sl2 file + daily files after its last bar ---------- */
function loadExt(){
  const bid = E.readCsv(`${DATA}/oil-${TAG}-bid.csv.gz`), ask = E.readCsv(`${DATA}/oil-${TAG}-ask.csv.gz`);
  const last = bid[bid.length - 1].t, idx = JSON.parse(fs.readFileSync(`${DATA}/daily/index.json`, 'utf8')).days, root = HERE + '../../../';
  for(const d of Object.keys(idx).sort()){ const v = idx[d]; if(Date.parse(v.last) <= last) continue;
    for(const x of E.readCsv(root + v.bid)) if(x.t > last) bid.push(x);
    for(const x of E.readCsv(root + v.ask)) if(x.t > last) ask.push(x) }
  const dir = fs.mkdtempSync(os.tmpdir() + '/ts-'), w = (f, a) => fs.writeFileSync(`${dir}/oil-ext-${f}.csv.gz`, zlib.gzipSync('timestamp,open,high,low,close\n' + a.map(x => [x.t, x.o, x.h, x.l, x.c].join(',')).join('\n')));
  w('bid', bid); w('ask', ask); return E.load(dir, 'ext') }

const D0 = SELF ? E.load(DATA, TAG) : loadExt(), n = D0.n, I = E.indicators(D0);
const withSpread = s => ({...D0, ah: D0.h.map(x => x + s), al: D0.l.map(x => x + s), ac: D0.c.map(x => x + s)});
const c15 = I.c15, N15 = c15.length;
const hi16 = new Float64Array(N15).fill(NaN), lo16 = new Float64Array(N15).fill(NaN);
for(let k = 15; k < N15; k++){ let h = -1e9, l = 1e9; for(let q = k - 15; q <= k; q++){ h = Math.max(h, c15[q].h); l = Math.min(l, c15[q].l) } hi16[k] = h; lo16[k] = l }
const shAt = new Float64Array(N15).fill(NaN); { let v = NaN; for(let q = 0; q < N15; q++){ const p = q - 2;
  if(p >= 2){ const x = c15[p]; if(x.h > c15[p - 1].h && x.h > c15[p - 2].h && x.h > c15[p + 1].h && x.h > c15[p + 2].h) v = x.h } shAt[q] = v } }
const rsiOk = i => I.k5[i] >= 15 && I.r5[I.k5[i]] > 50;
const SIG = {
  C16R: i => { const k = I.k15[i]; return k >= 16 && D0.c[i] > hi16[k] && rsiOk(i) },
  C16:  i => { const k = I.k15[i]; return k >= 16 && D0.c[i] > hi16[k] },
  CFR:  i => { const k = I.k15[i]; return k >= 16 && D0.c[i] > shAt[k] && rsiOk(i) },
  CF:   i => { const k = I.k15[i]; return k >= 16 && D0.c[i] > shAt[k] }};
const brk16 = i => { const k = I.k15[i]; if(k < 16) return 0; return D0.c[i] > hi16[k] ? 1 : D0.c[i] < lo16[k] ? -1 : 0 };

/* ---------- locks ($2), sl2 locksX की copy ---------- */
function locksX(D, X){ const L = []; let i = 0;
  while(i < D.n){ if(!D.mv[i] || new Date(D.t[i]).getUTCMinutes() !== 0){ i++; continue }
    const Ep = D.ac[i]; let j = i + 1, res = null;
    for(; j < D.n && D.tm[j] - D.tm[i] < 1440; j++){ if(!D.mv[j]) continue; if(D.l[j] <= Ep - X){ res = 'SL'; break } if(D.h[j] >= Ep + 0.05){ res = 'TP'; break } }
    i = j + 1; if(res === 'SL'){ L.push({j, E: Ep, Lp: Ep - X}); while(i < D.n && D.tm[i] - D.tm[j] < 360) i++ } }
  return L }

/* ---------- one cycle ---------- */
// kind: 'WAIT' | 'A' | 'B' | 'C';  o: {sig, profitOnly, target}
function cycle(D, lk, kind, o = {}){
  const legs = [{dir: 1, e: lk.E}, {dir: -1, e: lk.Lp}], T = o.target ?? 1, tm0 = D.tm[lk.j];
  let real = 0, st = 'LOCKED', lvl = 0, relocks = 0, unlocks = 0, lockBar = lk.j, px = 0, res = 'OPEN', i = lk.j + 1, minTot = -1e9;
  const pv = (x, i) => x.dir * ((x.dir > 0 ? D.c[i] : D.ac[i]) - x.e) * K;
  const mtm = i => legs.reduce((p, x) => p + pv(x, i), 0);
  const closeLeg = (dir, i) => { const k = legs.findIndex(x => x.dir === dir); real += pv(legs[k], i); legs.splice(k, 1) };
  const closeAll = i => { real += mtm(i); legs.length = 0 };
  let mn = mtm(lk.j); minTot = mn;
  for(; i < D.n; i++){
    if((kind === 'A' || kind === 'WAIT') && D.tm[i] - tm0 >= 1440){ i--; while(i > 0 && !D.mv[i]) i--; closeAll(i); res = 'TIMEOUT'; break }
    if(!D.mv[i]) continue;
    if(kind === 'A'){
      if(st === 'LOCKED'){ const b = brk16(i); if(b){ closeLeg(-b, i); st = 'UNLOCKED'; unlocks++; px = b > 0 ? D.ac[i] : D.c[i] } }
      else { const x = legs[0], adv = x.dir > 0 ? px - D.c[i] : D.ac[i] - px; if(adv >= 0.20){ mn = Math.min(mn, real + mtm(i)); closeAll(i); res = 'STOP'; break } }
      const t = real + mtm(i); mn = Math.min(mn, t); if(t >= T){ closeAll(i); res = 'OK'; break } continue }
    let t = real + mtm(i); mn = Math.min(mn, t);
    if(kind !== 'WAIT' && t >= T){ closeAll(i); res = 'OK'; break }
    if(kind === 'B'){
      if(st === 'LOCKED' || st === 'RELOCKED'){ if(st === 'LOCKED' || i > lockBar){ const b = brk16(i); if(b){ closeLeg(-b, i); unlocks++; st = 'UNLOCKED'; lvl = real + mtm(i) } } }
      else if(t <= lvl - 0.50){ const d = -legs[0].dir; legs.push({dir: d, e: d > 0 ? D.ac[i] : D.c[i]}); relocks++; lockBar = i; st = 'RELOCKED' } }
    else if(kind === 'C'){
      if(st === 'LOCKED'){ if(i > lockBar && o.sig(i)){ const s = legs.find(x => x.dir < 0); if(!o.profitOnly || pv(s, i) > 0){ closeLeg(-1, i); unlocks++; st = 'UNLOCKED'; lvl = real + mtm(i) } } }
      else if(t <= lvl - 0.50){ legs.push({dir: -1, e: D.c[i]}); relocks++; lockBar = i; st = 'LOCKED' } }
    t = real + mtm(i); mn = Math.min(mn, t) }
  let iEnd = Math.min(i, D.n - 1), usd;
  if(res === 'OPEN'){ iEnd = D.n - 1; while(iEnd > 0 && !D.mv[iEnd]) iEnd--; usd = real + mtm(iEnd) } else usd = real;
  return {res, usd: +usd.toFixed(2), t: D.t[lk.j], days: +((D.t[iEnd] - D.t[lk.j]) / 864e5).toFixed(2), worst: +mn.toFixed(2), relocks, unlocks, iEnd, legsEnd: legs.length}
}

/* ---------- summary ---------- */
function summ(rs){
  const N = rs.length, ok = rs.filter(r => r.res === 'OK'), op = rs.filter(r => r.res === 'OPEN'), loss = rs.filter(r => r.res !== 'OPEN' && r.usd < -0.005);
  const s = a => +a.reduce((p, r) => p + r.usd, 0).toFixed(1), avg = (a, f) => a.length ? +(a.reduce((p, r) => p + f(r), 0) / a.length).toFixed(2) : null;
  const is = rs.filter(r => r.t < SPLIT), oos = rs.filter(r => r.t >= SPLIT);
  return {n: N, ok: ok.length, okPct: N ? +(100 * ok.length / N).toFixed(1) : 0, open: op.length, openPct: N ? +(100 * op.length / N).toFixed(1) : 0, openUsd: s(op),
    closedLoss: loss.length, closedLossUsd: s(loss), net: s(rs), isNet: s(is), oosNet: s(oos), isN: is.length, oosN: oos.length,
    isOkPct: is.length ? +(100 * is.filter(r => r.res === 'OK').length / is.length).toFixed(1) : 0, oosOkPct: oos.length ? +(100 * oos.filter(r => r.res === 'OK').length / oos.length).toFixed(1) : 0,
    worst: rs.length ? Math.min(...rs.map(r => r.worst)) : 0, avgWorst: avg(rs, r => r.worst), worse10: rs.filter(r => r.worst <= -10).length, worse20: rs.filter(r => r.worst <= -20).length,
    avgDays: avg(rs, r => r.days), avgDaysOk: avg(ok, r => r.days), maxDays: rs.length ? Math.max(...rs.map(r => r.days)) : 0,
    avgRelocks: avg(rs, r => r.relocks), maxRelocks: rs.length ? Math.max(...rs.map(r => r.relocks)) : 0}
}

/* ---------- system view: base -> TP / lock -> cycle -> next base ---------- */
function system(D, kind, o){
  let i = 0, eq = 0, pk = 0, dd = 0, base = 0, cyc = [];
  while(i < D.n){
    if(!D.mv[i] || new Date(D.t[i]).getUTCMinutes() !== 0){ i++; continue }
    const Ep = D.ac[i]; let j = i + 1, res = null;
    for(; j < D.n && D.tm[j] - D.tm[i] < 1440; j++){ if(!D.mv[j]) continue; if(D.l[j] <= Ep - 0.20){ res = 'SL'; break } if(D.h[j] >= Ep + 0.05){ res = 'TP'; break } }
    if(j >= D.n) break;
    if(res === 'TP'){ base++; eq += 0.5; pk = Math.max(pk, eq); i = j + 1; continue }
    if(!res){ base++; eq += (D.c[j - 1] - Ep) * K; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq); i = j; continue }
    const r = cycle(D, {j, E: Ep, Lp: Ep - 0.20}, kind, o); cyc.push(r);
    dd = Math.max(dd, pk - (eq + r.worst)); eq += r.usd; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq);
    if(r.res === 'OPEN') break; i = r.iEnd + 1 }
  const sm = summ(cyc);
  return {baseTP: base, locks: cyc.length, ok: sm.ok, open: sm.open, closedLoss: sm.closedLoss, total: +eq.toFixed(1), maxDDfloat: +dd.toFixed(1), worstCycle: sm.worst, maxDays: sm.maxDays}
}

const VARIANTS = {
  WAIT: ['WAIT', {}],
  'A v11.22 Unlock16': ['A', {}],
  'B v11.23 Re-lock': ['B', {}],
  'B T0': ['B', {target: 0}],
  ...Object.fromEntries(Object.keys(SIG).flatMap(k => [[`C ${k}`, ['C', {sig: SIG[k]}]], [`C ${k} P`, ['C', {sig: SIG[k], profitOnly: true}]]])),
  'C C16R T0': ['C', {sig: SIG.C16R, target: 0}]};

/* ---------- selftest: A और WAIT sl2 के नंबर दोहराएँ (पुराना data, 0.014) ---------- */
if(SELF){ const D = withSpread(0.014), L = locksX(D, 0.20);
  const w = summ(L.map(lk => cycle(D, lk, 'WAIT'))), a = summ(L.map(lk => cycle(D, lk, 'A')));
  const ok = [L.length === 141, Math.abs(w.net - (-301.7)) < 0.15, Math.abs(a.net - (-235.2)) < 0.15, a.ok === 64];
  // B/C बुनियादी जाँच: कोई cycle घाटे में बंद नहीं
  const b = summ(L.map(lk => cycle(D, lk, 'B'))), c = summ(L.map(lk => cycle(D, lk, 'C', {sig: SIG.C16R})));
  ok.push(b.closedLoss === 0, c.closedLoss === 0, b.ok + b.open === b.n, c.ok + c.open === c.n);
  console.log('selftest', ok.every(Boolean) ? 'PASS' : 'FAIL', {locks: L.length, wait: w.net, A: a.net, Aok: a.ok, B: [b.ok, b.open], C: [c.ok, c.open]}); process.exit(ok.every(Boolean) ? 0 : 1) }

/* ---------- run ---------- */
const out = {meta: {from: new Date(D0.t[0]).toISOString(), to: new Date(D0.t[n - 1]).toISOString(), split: new Date(SPLIT).toISOString(), lock: 2, target: 1}, paired: {}, system: {}, cycles: {}};
for(const s of [0.014, 0.03, 0.05]){ const D = withSpread(s), L = locksX(D, 0.20); out.paired[s] = {locks: L.length}; out.system[s] = {}; out.cycles[s] = {};
  for(const [name, [kind, o]] of Object.entries(VARIANTS)){ const rs = L.map(lk => cycle(D, lk, kind, o));
    out.paired[s][name] = summ(rs); out.system[s][name] = system(D, kind, o);
    if(s === 0.014) out.cycles[s][name] = rs.map(r => ({t: new Date(r.t).toISOString().slice(0, 16), res: r.res, usd: r.usd, worst: r.worst, days: r.days, relocks: r.relocks})) }
  process.stderr.write(s + ' ') }
fs.writeFileSync(HERE + 'results.json', JSON.stringify(out, null, 1)); console.error('\ndone');
