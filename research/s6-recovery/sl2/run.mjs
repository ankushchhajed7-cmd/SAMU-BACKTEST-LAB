// S6 recovery — $2 lock (SL) vs $3 lock + "एक trade से lock कवर" (structure entry). Ankush 21 Dec 2026:
//  "अगर $3 में मार्केट का सेल का ट्रेड ओपन हो गया तो उसको हमें कवर करना है, और इसके लिए क्या बेस्ट स्ट्रैटेजी है"
//  "अब $3 की जगह $2 का एसएल हम रखेंगे ... नई ट्रेड ... ऐसी पोजीशन पे ओपन हो कि एक ही ट्रेड में $2 का लॉस कवर हो जाए,
//   यानी हायर हाई हायर लो पे या लोअर हाई पे"
// node research/s6-recovery/sl2/run.mjs [--seeds 30] [--selftest]  -> sl2/results.json (RESULTS.md हाथ से लिखा, इन्हीं नंबरों से)
//
// ===== नियम (test से पहले लिखे, data देखकर नहीं बदले) =====
// Data: US OIL Dukascopy LIGHTCMDUSD M1 bid (+ask), 28 Sep -> 18 Dec 2026. 0.01 lot = 10 bbl: price 0.10 = $1.
// Spread: ask = bid + s, s = 0.014 (Ankush का broker, मुख्य) / 0.03 / 0.05.
// Lock X = $3 (0.30) या $2 (0.20): base BUY 0.01 (ask) हर UTC घंटे की शुरुआत, TP +$0.50 (0.05), bid low <= E - X -> SELL lock (bid)।
// Recovery trades का SL भी X ($3 version में $3, $2 version में $2)। कोई recovery trade SL पर -> cycle STOP (सब बंद)।
// Cycle OK = पूरा cycle (lock + recovery, spread सहित) >= लक्ष्य (+$1, या BE वाले रूप में 0) -> सब बंद। 24 trading घंटे -> TIMEOUT (सब बंद)।
// Part 1 रणनीतियाँ (दोनों X पर एक जैसी): WAIT (कुछ न करो), RANDOM (TP $1 + trail), P (4/4 + conf>75),
//   COMBO (S6-014 ORB retest या S6-016 उल्टा), AUTO = COMBO + S6-044 (ATR pct < 70) + S6-025 unlock (8×15m swing टूटे -> ग़लत पैर बंद,
//   सही पैर का SL = X/2: $3 पर $1.5, $2 पर $1.0)। Extra trades: TP $1, +$0.60 के बाद peak - $0.50 trail (S6 v11.20 जैसा)।
// Part 2 "एक trade कवर" (lock के बाद सिर्फ़ 1 trade, उसके बाद कुछ नहीं):
//   Swing = fractal, N = 2 candle दोनों तरफ़, TF 5m या 15m; swing तब पक्का जब उसके बाद की 2 candle बंद हों।
//   Uptrend = आख़िरी swing high > पिछला और आख़िरी swing low > पिछला (HH + HL); downtrend उल्टा।
//   HL  : नया swing low पक्का हुआ, वह पिछले low से ऊँचा और trend up -> BUY (mirror LH -> SELL)।
//   BOS : candle close आख़िरी (अटूटे) swing high के ऊपर -> BUY / low के नीचे -> SELL (trend शर्त नहीं)।
//   BOST: BOS सिर्फ़ trend की दिशा में (uptrend में HH तोड़ ऊपर, downtrend में LL तोड़ नीचे)।
//   RT  : BOS के बाद 12 candle के अंदर टूटे level पर retest (low <= level + 0.02 और close > level) -> BUY (mirror)।
//   SL  : $1 fixed, X fixed, या ST = structure (BUY: entry swing low - 0.02; BOS/RT: आख़िरी swing low - 0.02), [0.05, X] में सीमित।
//   TP  : कोई fixed TP नहीं — cycle का लक्ष्य (BE या +$1) आते ही सब बंद (lock $2 के लिए trade को ~$2.1–3.1 चाहिए)।
//   Trade का SL लगे -> cycle बंद (नुकसान = lock + SL)। 24h तक न TP न SL -> सब बंद। 24h में signal न आए = WAIT जैसा।
//   तुलना: वही TP/SL, random समय (~1/30 min) और random दिशा (30 seed); और हर रूप का उल्टा (दिशा पलट)।
// Part 2b (Ankush 21 Dec 10:03 IST: "HH/HL सिर्फ़ एक आइडिया ... कोई भी आइडिया पे चेक ... ऐसी स्ट्रैटेजी ढूंढना कि एक ही ट्रेड में $2 का लॉस कवर हो जाए"),
//   Part 2a के नतीजे देखने के बाद जोड़ा, पर ये नियम भी run से पहले लिखे। वही एक-trade ढाँचा (TP नहीं, cycle लक्ष्य पर सब बंद), entry:
//   ORBB = London 08:00 / NY 13:00 UTC पहले 30 min के range का breakout · ORBR = उसका retest (S6-014) · ASW = Asia sweep की दिशा (S6-016 उल्टा)
//   COMBO = ORBR या ASW · MOM = 15m candle body >= 1.2×ATR15 और close range के आख़िरी 25% में -> उसी दिशा · DON = 15m close पिछले 16 candle (4h) के high/low के पार
//   CONT = lock होते ही SELL (गिरावट जारी) · MR = lock होते ही BUY (वापसी) · F15 = lock के बाद पहली बंद 15m candle की दिशा
//   UNL8 / UNL16 = S6-025: 8 / 16 ×15m swing टूटे -> ग़लत पैर बंद (एक-trade जैसा), बचे पैर का SL = SL mode।
//   SL mode: '1' = $1, 'X' = lock जितना, 'A' = 1.5 × ATR15 ([0.05, X] में)।
//   "अभी का तरीका" (कई छोटे trade, TP $1 + trail) = Part 1 का P / RANDOM / COMBO।
// Overfit: IS = पहला 2/3 (चलती candles से), OOS = आख़िरी 1/3। "सबसे अच्छा" सिर्फ़ IS net (spread 0.014, $2 lock) से चुना, फिर OOS देखा।
// Paired view = engine का lock set (lock के बाद 6 घंटे नया base नहीं, cycle से स्वतंत्र) — पिछले नतीजों (119 lock @0.014) से सीधी तुलना।
// System view = असली क्रम: base -> TP या lock -> cycle ख़त्म -> फिर अगला base (Ankush: "साइकिल क्लोज हो जाएगी तब हम नए ट्रेड")।
import fs from 'fs'; import * as E from '../ideas20/engine.mjs';
const HERE = new URL('.', import.meta.url).pathname, DATA = HERE + '../data', TAG = '2026-09-28_2026-12-19';
const arg = k => { const j = process.argv.indexOf(k); return j > 0 ? process.argv[j + 1] : null };
const SEEDS = +(arg('--seeds') || 30) || 30, SELF = process.argv.includes('--selftest');
const D0 = E.load(DATA, TAG), I = E.indicators(D0), n = D0.n, M = E.M, K = E.K;
const mvT = D0.t.filter((_, i) => D0.mv[i]), SPLIT = mvT[Math.floor(mvT.length * 2 / 3)];
const hr = i => new Date(D0.t[i]).getUTCHours(), mn = i => new Date(D0.t[i]).getUTCMinutes(), dkey = i => new Date(D0.t[i]).toISOString().slice(0, 10);
const is5close = i => I.k5[i] >= 0 && (I.k5[i - 1] !== I.k5[i]);
const withSpread = s => ({...D0, ah: D0.h.map(x => x + s), al: D0.l.map(x => x + s), ac: D0.c.map(x => x + s)});

/* ---------- locks with distance X (engine.locks की copy, 0.30 की जगह X) ---------- */
function locksX(D, X){ const L = []; let i = 0;
  while(i < D.n){ if(!D.mv[i] || new Date(D.t[i]).getUTCMinutes() !== 0){ i++; continue }
    const Ep = D.ac[i]; let j = i + 1, res = null;
    for(; j < D.n && D.tm[j] - D.tm[i] < 1440; j++){ if(!D.mv[j]) continue; if(D.l[j] <= Ep - X){ res = 'SL'; break } if(D.h[j] >= Ep + 0.05){ res = 'TP'; break } }
    i = j + 1;
    if(res === 'SL'){ L.push({j, E: Ep, Lp: Ep - X}); while(i < D.n && D.tm[i] - D.tm[j] < 360) i++ } }
  return L }

/* ---------- cycle (engine.cycle की copy + end index; trade पर tp/sl/trail per signal) ---------- */
function cycle(D, lk, opt){
  const pos = [{dir: 1, lot: 1, e: lk.E, lock: 1}, {dir: -1, lot: 1, e: lk.Lp, lock: 1}];
  let real = 0, nrec = 0, i = lk.j + 1, open = null, res = 'TIMEOUT', why = null;
  const tm0 = D.tm[lk.j], target = opt.target ?? 1, ctx = {lk, pos, nrec: 0, last: -1e9, st: {}};
  const mtm = i => pos.reduce((p, x) => p + x.dir * ((x.dir > 0 ? D.c[i] : D.ac[i]) - x.e) * K * x.lot, 0);
  const closeAll = i => { real += mtm(i); pos.length = 0 };
  for(; i < D.n; i++){
    if(D.tm[i] - tm0 >= 1440){ i--; while(i > 0 && !D.mv[i]) i--; closeAll(i); break }
    if(!D.mv[i]) continue;
    if(open){ const x = open, hi = x.dir > 0 ? D.h[i] : D.ah[i], lo = x.dir > 0 ? D.l[i] : D.al[i];
      const adv = x.dir > 0 ? x.e - lo : hi - x.e, fav = x.dir > 0 ? hi - x.e : x.e - lo; let px = null;
      if(adv >= x.sl){ px = x.e - x.dir * x.sl; x.why = 'SL' }
      else if(x.stop != null && (x.dir > 0 ? lo <= x.stop : hi >= x.stop)){ px = x.stop; x.why = 'TR' }
      else if(fav >= x.tp){ px = x.e + x.dir * x.tp; x.why = 'TP' }
      if(px == null && x.trail){ x.pk = Math.max(x.pk, fav); if(x.pk >= x.trail[0]) x.stop = x.e + x.dir * (x.pk - x.trail[1]) }
      if(px != null){ real += x.dir * (px - x.e) * K * x.lot; pos.splice(pos.indexOf(x), 1); open = null; ctx.last = i; why = x.why;
        if(x.why === 'SL'){ closeAll(i); res = 'STOP'; break } } }
    if(opt.mech){ const r = opt.mech(D, i, ctx, {pos, addReal: v => real += v}); if(r === 'STOP'){ closeAll(i); res = 'STOP'; why = 'UNLOCK-SL'; break } }
    if(real + mtm(i) >= target){ closeAll(i); res = 'OK'; break }
    if(!open && opt.entry && (!opt.maxRec || nrec < opt.maxRec)){
      const s = opt.entry(i, ctx);
      if(s){ const dir = s.dir || s, x = {dir, lot: 1, e: dir > 0 ? D.ac[i] : D.c[i], tp: s.tp ?? 0.10, sl: s.sl ?? opt.sl, trail: s.trail === undefined ? (opt.trail ?? null) : s.trail, pk: 0, stop: null};
        pos.push(x); open = x; nrec++; ctx.nrec = nrec } }
  }
  if(i >= D.n){ i = D.n - 1; closeAll(i) }
  return {res, why, usd: +real.toFixed(2), hrs: +((D.tm[i] - tm0) / 60).toFixed(2), nrec, t: D0.t[lk.j], iEnd: i};
}
const summ = rs => { const s = E.summarize(rs); const is = E.summarize(rs.filter(r => r.t < SPLIT)), oos = E.summarize(rs.filter(r => r.t >= SPLIT));
  return {...s, isNet: is.net, oosNet: oos.net, isOk: is.okPct, oosOk: oos.okPct, isN: is.n, oosN: oos.n, avgLoss: rs.filter(r => r.usd < 0).length ? +(s.left / rs.filter(r => r.usd < 0).length).toFixed(2) : 0} };

/* ---------- system view: base -> TP / lock -> cycle -> अगला base ---------- */
function system(D, X, opt){
  let i = 0, base = 0, baseUsd = 0, cyc = [], eq = 0, pk = 0, dd = 0, open24 = 0;
  const mark = v => { eq += v; pk = Math.max(pk, eq); dd = Math.max(dd, pk - eq) };
  while(i < D.n){
    if(!D.mv[i] || new Date(D.t[i]).getUTCMinutes() !== 0){ i++; continue }
    const Ep = D.ac[i]; let j = i + 1, res = null;
    for(; j < D.n && D.tm[j] - D.tm[i] < 1440; j++){ if(!D.mv[j]) continue; if(D.l[j] <= Ep - X){ res = 'SL'; break } if(D.h[j] >= Ep + 0.05){ res = 'TP'; break } }
    if(j >= D.n) break;
    if(res === 'TP'){ base++; baseUsd += 0.5; mark(0.5); i = j + 1; continue }
    if(!res){ const v = (D.c[j - 1] - Ep) * K; base++; baseUsd += v; mark(v); open24++; i = j; continue }
    const r = cycle(D, {j, E: Ep, Lp: Ep - X}, opt); cyc.push(r); mark(r.usd); i = r.iEnd + 1 }
  const s = summ(cyc), cycUsd = cyc.reduce((p, r) => p + r.usd, 0);
  return {baseTP: base, baseUsd: +baseUsd.toFixed(1), locks: cyc.length, ok: s.ok, okPct: s.okPct, cycUsd: +cycUsd.toFixed(1), total: +(baseUsd + cycUsd).toFixed(1), maxDD: +dd.toFixed(1),
    isNet: s.isNet, oosNet: s.oosNet}
}

/* ---------- COMBO signals (ideas20/run.mjs की copy) ---------- */
function orbRetest(){ const s = new Int8Array(n); const byDay = {};
  for(let i = 0; i < n; i++) if(D0.mv[i]) (byDay[dkey(i)] ||= []).push(i);
  for(const idx of Object.values(byDay)) for(const H of [8, 13]){
    const rg = idx.filter(i => hr(i) === H && mn(i) < 30); if(rg.length < 20) continue;
    const hi = Math.max(...rg.map(i => D0.h[i])), lo = Math.min(...rg.map(i => D0.l[i])), t0 = D0.t[rg[rg.length - 1]]; let br = 0, done = false;
    for(const i of idx){ if(D0.t[i] <= t0 || D0.t[i] > t0 + 150 * M || done) continue;
      if(!br){ if(D0.c[i] > hi) br = 1; else if(D0.c[i] < lo) br = -1; continue }
      if((br > 0 && D0.l[i] <= hi + 0.02 && D0.c[i] > hi) || (br < 0 && D0.h[i] >= lo - 0.02 && D0.c[i] < lo)){ s[i] = br; done = true } } }
  return s }
function asiaWith(){ const s = new Int8Array(n); let day = '', hi = -1e9, lo = 1e9, uU = false, uD = false; const c5 = I.c5;
  for(let i = 0; i < n; i++){ if(!D0.mv[i]) continue; const k = dkey(i), h = hr(i);
    if(k !== day){ day = k; hi = -1e9; lo = 1e9; uU = uD = false }
    if(h < 7){ hi = Math.max(hi, D0.h[i]); lo = Math.min(lo, D0.l[i]); continue }
    if(h >= 16 || !is5close(i) || hi < 0) continue; const c = c5[I.k5[i]];
    if(!uU && c.h > hi && c.c < hi){ s[i] = 1; uU = true } else if(!uD && c.l < lo && c.c > lo){ s[i] = -1; uD = true } }   // उल्टा = sweep की दिशा
  return s }
const ORB = orbRetest(), ASW = asiaWith(), apct = i => I.apct[I.k5[i]] ?? 50;
const COMBO = i => ORB[i] || ASW[i] || 0, P = i => (I.agree[i] && I.conf[i] > 75) ? I.agree[i] : 0;
const R = r => () => r() < 1 / 30 ? (r() < 0.5 ? 1 : -1) : 0;
function closeLeg(D, i, api, dir){ const k = api.pos.findIndex(x => x.lock && x.dir === dir); if(k < 0) return false; const x = api.pos[k]; api.addReal(x.dir * ((x.dir > 0 ? D.c[i] : D.ac[i]) - x.e) * K); api.pos.splice(k, 1); return true }
const m025 = (bars, slAfter) => (D, i, ctx, api) => { const st = ctx.st, k = I.k15[i]; if(k < bars) return;
  if(st.done){ const x = api.pos.find(p => p.lock); if(!x) return; const adv = x.dir > 0 ? st.px - D.c[i] : D.ac[i] - st.px; return adv >= slAfter ? 'STOP' : undefined }
  const w = I.c15.slice(k - bars + 1, k + 1), hi = Math.max(...w.map(x => x.h)), lo = Math.min(...w.map(x => x.l));
  let brk = 0; if(D.c[i] < lo) brk = -1; else if(D.c[i] > hi) brk = 1; if(!brk) return;
  if(closeLeg(D, i, api, -brk)){ st.done = true; st.px = brk > 0 ? D.ac[i] : D.c[i] } };
const TRAIL = [0.06, 0.05];
const strat1 = (X, r) => ({
  WAIT: {target: 1, sl: X},
  RANDOM: {target: 1, sl: X, trail: TRAIL, entry: R(r)},
  P: {target: 1, sl: X, trail: TRAIL, entry: P},
  COMBO: {target: 1, sl: X, trail: TRAIL, entry: COMBO},
  AUTO: {target: 1, sl: X, trail: TRAIL, entry: i => apct(i) < 70 ? COMBO(i) : 0, mech: m025(8, X / 2)}});

/* ---------- Part 2: structure (HH/HL, LH/LL) signals ---------- */
function structure(tf){
  const C = tf === 5 ? I.c5 : I.c15, kk = tf === 5 ? I.k5 : I.k15, N = 2;
  const sig = {HL: new Int8Array(n), BOS: new Int8Array(n), BOST: new Int8Array(n), RT: new Int8Array(n)};
  const slv = {HL: new Float32Array(n), BOS: new Float32Array(n), BOST: new Float32Array(n), RT: new Float32Array(n)};  // structure stop price
  const SH = [], SL = []; let brokeH = -1, brokeL = -1, rt = null;
  for(let i = 1; i < n; i++){ if(!D0.mv[i]) continue; const q = kk[i]; if(q < 0 || q === kk[i - 1]) continue;   // candle q अभी बंद हुई
    const c = C[q], p = q - N;   // pivot candidate (उसके बाद N candle बंद)
    if(p >= N){ const x = C[p]; let isH = true, isL = true;
      for(let d = 1; d <= N; d++){ if(!(x.h > C[p - d].h && x.h > C[p + d].h)) isH = false; if(!(x.l < C[p - d].l && x.l < C[p + d].l)) isL = false }
      if(isH) SH.push({v: x.h, q: p});
      if(isL){ SL.push({v: x.l, q: p});
        if(SL.length > 1 && SH.length > 1 && x.l > SL[SL.length - 2].v && SH[SH.length - 1].v > SH[SH.length - 2].v){ sig.HL[i] = 1; slv.HL[i] = x.l - 0.02 } }
      if(isH && SH.length > 1 && SL.length > 1 && x.h < SH[SH.length - 2].v && SL[SL.length - 1].v < SL[SL.length - 2].v){ sig.HL[i] = -1; slv.HL[i] = x.h + 0.02 } }
    const up = SH.length > 1 && SL.length > 1 && SH.at(-1).v > SH.at(-2).v && SL.at(-1).v > SL.at(-2).v;
    const dn = SH.length > 1 && SL.length > 1 && SH.at(-1).v < SH.at(-2).v && SL.at(-1).v < SL.at(-2).v;
    // retest of an earlier BOS
    if(rt && q - rt.q <= 12 && q > rt.q){ if(rt.d > 0 && c.l <= rt.lv + 0.02 && c.c > rt.lv){ sig.RT[i] = 1; slv.RT[i] = (SL.length ? SL.at(-1).v : c.l) - 0.02; rt = null }
      else if(rt.d < 0 && c.h >= rt.lv - 0.02 && c.c < rt.lv){ sig.RT[i] = -1; slv.RT[i] = (SH.length ? SH.at(-1).v : c.h) + 0.02; rt = null } }
    else if(rt && q - rt.q > 12) rt = null;
    if(SH.length && SH.at(-1).q !== brokeH && c.c > SH.at(-1).v){ brokeH = SH.at(-1).q; const st = (SL.length ? SL.at(-1).v : c.l) - 0.02;
      sig.BOS[i] = 1; slv.BOS[i] = st; if(up){ sig.BOST[i] = 1; slv.BOST[i] = st } rt = {d: 1, lv: SH.at(-1).v, q} }
    else if(SL.length && SL.at(-1).q !== brokeL && c.c < SL.at(-1).v){ brokeL = SL.at(-1).q; const st = (SH.length ? SH.at(-1).v : c.h) + 0.02;
      sig.BOS[i] = -1; slv.BOS[i] = st; if(dn){ sig.BOST[i] = -1; slv.BOST[i] = st } rt = {d: -1, lv: SL.at(-1).v, q} }
  }
  return {sig, slv} }
const ST = {5: structure(5), 15: structure(15)};
// one-trade entry: dir, SL distance by mode ('1' = $1, 'X' = lock size, 'S' = structure capped [0.05, X]); rev = उल्टी दिशा
const oneEntry = (tf, kind, slMode, X, rev = false) => (i, ctx) => { const d0 = ST[tf].sig[kind][i]; if(!d0) return 0; const d = rev ? -d0 : d0;
  let sl = slMode === '1' ? 0.10 : X;
  if(slMode === 'S'){ const e = d0 > 0 ? D0.c[i] : D0.c[i]; sl = Math.min(X, Math.max(0.05, Math.abs(e - ST[tf].slv[kind][i]))) }
  return {dir: d, tp: 99, sl, trail: null} };
/* ---------- Part 2b signals ---------- */
const c15 = I.c15, tr15 = c15.map((x, k) => k ? Math.max(x.h - x.l, Math.abs(x.h - c15[k - 1].c), Math.abs(x.l - c15[k - 1].c)) : x.h - x.l);
const atr15 = tr15.map((_, k) => { const a = tr15.slice(Math.max(0, k - 13), k + 1); return a.reduce((p, x) => p + x, 0) / a.length });
const is15close = i => I.k15[i] >= 0 && I.k15[i - 1] !== I.k15[i];
function orbBreak(){ const s = new Int8Array(n); const byDay = {};
  for(let i = 0; i < n; i++) if(D0.mv[i]) (byDay[dkey(i)] ||= []).push(i);
  for(const idx of Object.values(byDay)) for(const H of [8, 13]){
    const rg = idx.filter(i => hr(i) === H && mn(i) < 30); if(rg.length < 20) continue;
    const hi = Math.max(...rg.map(i => D0.h[i])), lo = Math.min(...rg.map(i => D0.l[i])), t0 = D0.t[rg[rg.length - 1]];
    for(const i of idx){ if(D0.t[i] <= t0 || D0.t[i] > t0 + 150 * M) continue; if(D0.c[i] > hi){ s[i] = 1; break } if(D0.c[i] < lo){ s[i] = -1; break } } }
  return s }
const MOM = new Int8Array(n), DON = new Int8Array(n);
for(let i = 1; i < n; i++){ if(!D0.mv[i] || !is15close(i)) continue; const k = I.k15[i]; if(k < 17) continue; const c = c15[k], rg = c.h - c.l, b = c.c - c.o, a = atr15[k - 1];
  if(Math.abs(b) >= 1.2 * a && rg > 0){ if(b > 0 && c.c >= c.h - 0.25 * rg) MOM[i] = 1; else if(b < 0 && c.c <= c.l + 0.25 * rg) MOM[i] = -1 }
  const w = c15.slice(k - 16, k), hi = Math.max(...w.map(x => x.h)), lo = Math.min(...w.map(x => x.l)); if(c.c > hi) DON[i] = 1; else if(c.c < lo) DON[i] = -1 }
const SIG2 = {ORBB: orbBreak(), ORBR: ORB, ASW, COMBO: Int8Array.from({length: n}, (_, i) => COMBO(i)), MOM, DON};
const atrSL = (i, X) => Math.min(X, Math.max(0.05, 1.5 * (atr15[I.k15[i]] || 0.1)));
const slOf = (m, i, X) => m === '1' ? 0.10 : m === 'A' ? atrSL(i, X) : X;
const entry2 = (kind, slMode, X, rev = false) => {
  if(SIG2[kind]) return (i) => { const d = SIG2[kind][i]; return d ? {dir: rev ? -d : d, tp: 99, sl: slOf(slMode, i, X), trail: null} : 0 };
  if(kind === 'CONT' || kind === 'MR') return (i) => ({dir: (kind === 'CONT' ? -1 : 1) * (rev ? -1 : 1), tp: 99, sl: slOf(slMode, i, X), trail: null});
  if(kind === 'F15') return (i, ctx) => { if(!is15close(i)) return 0; const c = c15[I.k15[i]]; const d = Math.sign(c.c - c.o); return d ? {dir: rev ? -d : d, tp: 99, sl: slOf(slMode, i, X), trail: null} : 0 };
  return null };
const unlockMech = (bars, slMode, X, rev = false) => (D, i, ctx, api) => { const st = ctx.st, k = I.k15[i]; if(k < bars) return;
  if(st.done){ const x = api.pos.find(p => p.lock); if(!x) return; const adv = x.dir > 0 ? st.px - D.c[i] : D.ac[i] - st.px; return adv >= st.sl ? 'STOP' : undefined }
  const w = c15.slice(k - bars + 1, k + 1), hi = Math.max(...w.map(x => x.h)), lo = Math.min(...w.map(x => x.l));
  let brk = 0; if(D.c[i] < lo) brk = -1; else if(D.c[i] > hi) brk = 1; if(!brk) return; const keep = rev ? -brk : brk;
  if(closeLeg(D, i, api, -keep)){ st.done = true; st.px = keep > 0 ? D.ac[i] : D.c[i]; st.sl = slOf(slMode, i, X) } };
const randOne = (r, slFixed) => () => r() < 1 / 30 ? {dir: r() < 0.5 ? 1 : -1, tp: 99, sl: slFixed, trail: null} : 0;

/* ---------- selftest ---------- */
if(SELF){ const D = withSpread(0.014); const L3 = locksX(D, 0.30), L2 = locksX(D, 0.20);
  const ok = [L3.length === 119 || console.error('L3', L3.length), L2.length > L3.length, L2.every(l => Math.abs(l.E - l.Lp - 0.20) < 1e-9)];
  const w = L3.map(lk => cycle(D, lk, {target: 1, sl: 0.30})); const wv = w.reduce((p, r) => p + r.usd, 0);
  ok.push(Math.abs(wv / w.length - (-3 - 0.14)) < 0.05);   // WAIT ≈ -$3.14 हर lock (spread 0.014)
  console.log('selftest', ok.every(Boolean) ? 'PASS' : 'FAIL', {L3: L3.length, L2: L2.length, waitPerLock: +(wv / w.length).toFixed(3)}); process.exit(ok.every(Boolean) ? 0 : 1) }

/* ---------- run ---------- */
const SPREADS = [0.014, 0.03, 0.05], LOCKS = [0.30, 0.20], out = {meta: {from: new Date(D0.t[0]).toISOString(), to: new Date(D0.t[n - 1]).toISOString(), split: new Date(SPLIT).toISOString(), seeds: SEEDS}, part1: {}, part2: {}, system: {}};
const mean = a => +(a.reduce((p, x) => p + x, 0) / a.length).toFixed(1);
for(const s of SPREADS){ const D = withSpread(s);
  for(const X of LOCKS){ const L = locksX(D, X), key = `${s}|${X * 10}`; const row = {locks: L.length};
    for(const name of ['WAIT', 'P', 'COMBO', 'AUTO']) row[name] = summ(L.map(lk => cycle(D, lk, strat1(X)[name])));
    const rr = []; for(let sd = 1; sd <= SEEDS; sd++) rr.push(summ(L.map(lk => cycle(D, lk, strat1(X, E.rng(sd)).RANDOM))));
    row.RANDOM = {okPct: mean(rr.map(x => x.okPct)), net: mean(rr.map(x => x.net)), isNet: mean(rr.map(x => x.isNet)), oosNet: mean(rr.map(x => x.oosNet))};
    out.part1[key] = row;
    // system view (असली क्रम)
    const sys = {}; for(const name of ['WAIT', 'COMBO', 'AUTO']) sys[name] = system(D, X, strat1(X)[name]);
    // बेस बिना lock के कभी नहीं: base trade सिर्फ़ TP या 24h (तुलना के लिए नहीं)
    out.system[key] = sys;
    // Part 2
    const p2 = []; for(const tf of [5, 15]) for(const kind of ['HL', 'BOS', 'BOST', 'RT']) for(const slMode of ['1', 'X', 'S']) for(const tg of [0, 1]){
      const opt = {target: tg, sl: X, maxRec: 1, entry: oneEntry(tf, kind, slMode, X)}, rs = L.map(lk => cycle(D, lk, opt)), sm = summ(rs);
      const traded = rs.filter(r => r.nrec), cov = rs.filter(r => r.res === 'OK').length;
      const rev = summ(L.map(lk => cycle(D, lk, {...opt, entry: oneEntry(tf, kind, slMode, X, true)})));
      p2.push({tf, kind, sl: slMode, target: tg, n: sm.n, traded: traded.length, covered: cov, covPct: sm.okPct, net: sm.net, left: sm.left, isNet: sm.isNet, oosNet: sm.oosNet, isOk: sm.isOk, oosOk: sm.oosOk, revNet: rev.net, revCov: rev.okPct, avgHrsOk: sm.hOk}) }
    for(const kind of ['ORBB', 'ORBR', 'ASW', 'COMBO', 'MOM', 'DON', 'CONT', 'MR', 'F15', 'UNL8', 'UNL16']) for(const slMode of ['1', 'X', 'A']) for(const tg of [0, 1]){
      const unl = kind.startsWith('UNL'), bars = unl ? +kind.slice(3) : 0;
      const mk = rev => unl ? {target: tg, sl: X, mech: unlockMech(bars, slMode, X, rev)} : {target: tg, sl: X, maxRec: 1, entry: entry2(kind, slMode, X, rev)};
      const rs = L.map(lk => cycle(D, lk, mk(false))), sm = summ(rs), rev = summ(L.map(lk => cycle(D, lk, mk(true))));
      p2.push({tf: unl ? 15 : 0, kind, sl: slMode, target: tg, n: sm.n, traded: unl ? null : rs.filter(r => r.nrec).length, covered: sm.ok, covPct: sm.okPct, net: sm.net, left: sm.left, isNet: sm.isNet, oosNet: sm.oosNet, isOk: sm.isOk, oosOk: sm.oosOk, revNet: rev.net, revCov: rev.okPct, avgHrsOk: sm.hOk, part: '2b'}) }
    // random one-trade baselines for SL $1 and SL X, target 0/1
    const rnd = {}; for(const sl of [0.10, X]) for(const tg of [0, 1]){ const a = [];
      for(let sd = 1; sd <= SEEDS; sd++) a.push(summ(L.map(lk => cycle(D, lk, {target: tg, sl: X, maxRec: 1, entry: randOne(E.rng(100 + sd), sl)}))));
      rnd[`sl${+(sl * 10).toFixed(1)}|t${tg}`] = {covPct: mean(a.map(x => x.okPct)), net: mean(a.map(x => x.net)), netBest: Math.max(...a.map(x => x.net)), netWorst: Math.min(...a.map(x => x.net)), isNet: mean(a.map(x => x.isNet)), oosNet: mean(a.map(x => x.oosNet))} }
    out.part2[key] = {rows: p2, random: rnd};
    process.stderr.write(key + ' ') } }
// base trade outcome (हर UTC घंटे BUY, एक-दूसरे से स्वतंत्र): $2 और $3 SL पर TP / lock — "$2 से कितने ज़्यादा lock"
out.base = {}; for(const s of SPREADS){ const ac = D0.c.map(x => x + s), c = {both_TP: 0, lock2_TP3: 0, both_lock: 0, N: 0};
  for(let i = 0; i < n; i++){ if(!D0.mv[i] || new Date(D0.t[i]).getUTCMinutes() !== 0) continue; const Ep = ac[i], o = {};
    for(const X of LOCKS){ let r = null; for(let j = i + 1; j < n && D0.tm[j] - D0.tm[i] < 1440; j++){ if(!D0.mv[j]) continue; if(D0.l[j] <= Ep - X){ r = 'L'; break } if(D0.h[j] >= Ep + 0.05){ r = 'T'; break } } o[X] = r }
    if(!o[0.2] || !o[0.3]) continue; c.N++; if(o[0.2] === 'T') c.both_TP++; else if(o[0.3] === 'T') c.lock2_TP3++; else c.both_lock++ }
  out.base[s] = c }
// हर 100 base trade पर अंदाज़ा: TP × $0.50 + lock × (उस रणनीति का औसत per-lock नतीजा)
const perLock = (k, name) => name === 'PICK' ? null : +(out.part1[k][name].net / out.part1[k].locks).toFixed(3);
out.ev100 = {}; for(const s of SPREADS){ const b = out.base[s], p2 = (b.lock2_TP3 + b.both_lock) / b.N, p3 = b.both_lock / b.N; out.ev100[s] = {};
  for(const name of ['WAIT', 'COMBO', 'AUTO']){ const l3 = perLock(`${s}|3`, name), l2 = perLock(`${s}|2`, name);
    out.ev100[s][name] = {sl3: +(100 * ((1 - p3) * 0.5 + p3 * l3)).toFixed(1), sl2: +(100 * ((1 - p2) * 0.5 + p2 * l2)).toFixed(1), lock3: l3, lock2: l2} } }
// best one-trade pick: only IS net, spread 0.014, $2 lock
const cand = out.part2['0.014|2'].rows.slice().sort((a, b) => b.isNet - a.isNet); out.pick = cand[0];
const same = (k, r) => out.part2[k].rows.find(x => x.tf === r.tf && x.kind === r.kind && x.sl === r.sl && x.target === r.target);
out.pickAcross = Object.fromEntries(Object.keys(out.part2).map(k => [k, same(k, out.pick)]));
out.robust = Object.fromEntries(Object.keys(out.part2).map(k => { const w = out.part1[k].WAIT; return [k, out.part2[k].rows.filter(r => r.isNet > w.isNet && r.oosNet > w.oosNet && r.net > r.revNet).length] }));
for(const s of SPREADS){ const b = out.base[s], p2 = (b.lock2_TP3 + b.both_lock) / b.N, p3 = b.both_lock / b.N, l3 = out.pickAcross[`${s}|3`].net / out.pickAcross[`${s}|3`].n, l2 = out.pickAcross[`${s}|2`].net / out.pickAcross[`${s}|2`].n;
  out.ev100[s].PICK = {sl3: +(100 * ((1 - p3) * 0.5 + p3 * l3)).toFixed(1), sl2: +(100 * ((1 - p2) * 0.5 + p2 * l2)).toFixed(1), lock3: +l3.toFixed(3), lock2: +l2.toFixed(3)} }
fs.writeFileSync(HERE + 'results.json', JSON.stringify(out, null, 1)); console.error('\ndone');
