/* SAMU FX PRIME v1.0.31 — 🧠 MASTER AI BRAIN (user 22 Dec 2026).
   User: "8 card ... MASTER AI BRAIN ... सभी आठ एजेंट का निर्णय, विरोधाभास और Confidence" + "डेल्टा ... 9th" + "ऑर्डर फ्लो भी रखेंगे" +
         "स्कैल्पिंग के हिसाब से डिसीजन" + "टिपिकल स्ट्रक्ट नेम (strict niyam) के साथ फाइनल करो" + "सारे ट्रेडिंग एजेंट एक सर्कल में ... बाय या वेट ... फाइनल डिसीजन".
   Niyam wahi jo Dukascopy M1 par jaanche gaye (US OIL Jan 2025 – Dec 2026, gold 2025–26; script /mnt/project-files/fx-prime-ai-plan/backtest/bt.py):
     disha = 01 Trend + 02 Momentum + 04 Smart Money TEENO saath (3/3). 2/3 par backtest me bada nuksaan, isliye nahi.
     09 Order Flow ulta = WAIT. 05 Volume sirf dikhta + record (100 trade baad vote tay).
     03 Volatility / 06 News / 07 Regime / 08 Execution = haalat: WAIT ya order type tay karte.
     Order type: MARKET (bhaav 1m EMA20 ke 0.3 ATR andar + aakhri 1m candle saath) · LIMIT (0.5 ATR se zyada khincha ya sideways, 5 min) · warna WAIT.
     STOP nahi (backtest me lagbhag kabhi nahi bana).
   Exit (sirf dikhana): +$0.35 par stop +$0.25, phir har +$0.10 par stop +$0.10; $0.50 ki seema nahi. −$2 par ulta trade (user khud).
   v1.0.37 SUDHAAR (23 Dec 2026): purane backtest ka plus (US OIL 2026 +$51) GALAT tha — M1 candle ke high tak $0.10 trailing maan li thi.
   Asli tick par (Lab research/fx-prime-scalp): ye 3/3 niyam 607 trade, 78% jeet, −$83.6 (−$0.14 / trade). Dheele niyam aur kharab. Sirf DEMO.
   Pure logic, koi network nahi (tests/brain.test.mjs). LLM nahi — har "AI" = likha hua niyam (tez, free, Lab me jaancha ja sake). */

export const BR_VERSION = '1.0.0';
export const TGT_USD = 0.25, LOCK_USD = 2, TRAIL_START = 0.35, TRAIL_STEP = 0.10, LIMIT_MIN = 5, HOLD_MIN = 240;
export const SP_MAX = 0.8;            /* spread > 0.8 × target bhaav = WAIT (oil 0.02, gold 0.20) */
export const NEWS_MIN = 30;
const TF1 = 60e3, TF5 = 300e3, TF15 = 900e3;
const sgn = d => d === 'BUY' ? 1 : d === 'SELL' ? -1 : 0;
const dirOf = v => v > 0 ? 'BUY' : v < 0 ? 'SELL' : '';
const r2 = v => Math.round(v * 100) / 100;

/* ---------- indicators (backtest ke Python jaise: ewm adjust=False) ---------- */
export function ema(v, n){ const k = 2 / (n + 1); let e = v[0]; return v.map((x, i) => (e = i ? x * k + e * (1 - k) : x)) }
function wil(v, n){ const a = 1 / n; let e = v[0]; return v.map((x, i) => (e = i ? a * x + (1 - a) * e : x)) }
export function rsi(cl, n){
  if(cl.length < 2) return cl.map(() => NaN);
  const up = [], dn = [];
  for(let i = 1; i < cl.length; i++){ const d = cl[i] - cl[i - 1]; up.push(Math.max(d, 0)); dn.push(Math.max(-d, 0)) }
  const U = wil(up, n), D = wil(dn, n);
  return [NaN, ...U.map((u, i) => D[i] === 0 ? (u === 0 ? 50 : 100) : 100 - 100 / (1 + u / D[i]))];
}
export function atrS(b, n = 14){
  const tr = b.map((x, i) => { const pc = i ? b[i - 1].c : x.c; return Math.max(x.h - x.l, Math.abs(x.h - pc), Math.abs(x.l - pc)) });
  return wil(tr, n);
}
export function adx(b, n = 14){
  if(b.length < 3) return NaN;
  const pdm = [0], ndm = [0];
  for(let i = 1; i < b.length; i++){ const up = b[i].h - b[i - 1].h, dn = b[i - 1].l - b[i].l; pdm.push(up > dn && up > 0 ? up : 0); ndm.push(dn > up && dn > 0 ? dn : 0) }
  const A = atrS(b, n), P = wil(pdm, n), N = wil(ndm, n);
  const dx = P.map((p, i) => { const pdi = 100 * p / A[i], ndi = 100 * N[i] / A[i]; return pdi + ndi > 0 ? 100 * Math.abs(pdi - ndi) / (pdi + ndi) : 0 });
  const X = wil(dx, n); return X[X.length - 1];
}
const maxH = (b, a, z) => { let m = -Infinity; for(let i = Math.max(0, a); i < z; i++) m = Math.max(m, b[i].h); return m };
const minL = (b, a, z) => { let m = Infinity; for(let i = Math.max(0, a); i < z; i++) m = Math.min(m, b[i].l); return m };

/* ---------- live spread: Data Feed EA `sp` = ask − bid (bhaav me). Bahut bada number aaye to points samajh kar chhota karo ---------- */
export function spreadOf(raw, def){
  const v = +raw;
  if(!(v > 0) || !(def > 0)) return {v: null, src: 'none'};
  if(v <= def * 40) return {v, src: 'live'};
  const c = [0.1, 0.01, 0.001, 0.0001, 0.00001].map(k => v * k).filter(x => x >= def * 0.2 && x <= def * 5);
  if(!c.length) return {v: null, src: 'none'};
  c.sort((a, b) => Math.abs(Math.log(a / def)) - Math.abs(Math.log(b / def)));
  return {v: c[0], src: 'live'};
}

/* ---------- 05 Volume (Binance 1-min klines, sirf jaankari) ---------- */
export function volumeAgent(rows, now = Date.now()){
  if(!Array.isArray(rows)) return {v: '—', t: 'Binance volume नहीं मिला'};
  const R = rows.filter(r => Array.isArray(r) && +r[0] + TF1 <= now && +r[5] >= 0);
  if(R.length < 12) return {v: '—', t: 'Binance की candles कम'};
  const last = R[R.length - 1], prev = R.slice(-21, -1), avg = prev.reduce((p, r) => p + +r[5], 0) / prev.length;
  let pv = 0, vv = 0; R.forEach(r => { const tp = (+r[2] + +r[3] + +r[4]) / 3; pv += tp * +r[5]; vv += +r[5] });
  const vwap = vv > 0 ? pv / vv : +last[4], rel = avg > 0 ? +last[5] / avg : 0, side = +last[4] > vwap ? 1 : +last[4] < vwap ? -1 : 0;
  const v = rel >= 1.3 && side ? dirOf(side) : '—';
  return {v, rel: r2(rel), t: `volume औसत का ${r2(rel)} गुना · भाव VWAP के ${side > 0 ? 'ऊपर' : side < 0 ? 'नीचे' : 'बराबर'}${v === '—' ? ' · ज़ोर नहीं' : ''} · सिर्फ़ जानकारी`};
}

/* ---------- MASTER AI BRAIN ----------
   in: {b1, b5, b15 (bars {t,o,h,l,c}), live, now, per ($ per 1.0 bhaav @0.01 lot), d (digits),
        sp: {v, src} (spreadOf), spDef (aam spread, bhaav me), of (order flow line obj), vol (volumeAgent), news: {locked, nextMin}, sym} */
export const AGENTS = [
  ['trend', '01', '🏔', 'Trend'], ['mom', '02', '⚡', 'Momentum'], ['vol', '03', '🌡', 'Volatility'], ['smc', '04', '🪜', 'Smart Money'],
  ['volu', '05', '📊', 'Volume'], ['news', '06', '📰', 'News'], ['reg', '07', '🧭', 'Regime'], ['exe', '08', '🎯', 'Execution'], ['of', '09', '💧', 'Order Flow']
];
export function brain(o){
  const {b1 = [], b5 = [], b15 = [], live = 0, now = Date.now(), per = 1, d = 3, sp = {v: null, src: 'none'}, spDef = 0, of = null, vol = null, news = {}, sym = ''} = o;
  const c1 = b1.filter(x => x.t + TF1 <= now), c5 = b5.filter(x => x.t + TF5 <= now), c15 = b15.filter(x => x.t + TF15 <= now);
  const A = {};
  const put = (k, v, t, x = {}) => { A[k] = {v, t, ...x} };
  const TGT = TGT_USD / per, spUse = sp.v != null ? sp.v : spDef;
  const fx = v => isFinite(v) ? (+v).toFixed(d) : '—';
  if(c1.length < 70 || c5.length < 60 || c15.length < 25){
    const why = `data कम: 1m ${c1.length}/70 · 5m ${c5.length}/60 · 15m ${c15.length}/25`;
    AGENTS.forEach(([k]) => put(k, '—', why));
    return out('WAIT', null, null, 1, [why]);
  }
  const i = c1.length - 1, px = c1[i].c;
  /* 01 Trend: 5m EMA50 ki dhalaan + bhaav us taraf + 15m EMA20 */
  const e50 = ema(c5.map(x => x.c), 50), e50v = e50[e50.length - 1], e50s = e50v - e50[e50.length - 4];
  const e20h = ema(c15.map(x => x.c), 20), e20hs = e20h[e20h.length - 1] - e20h[e20h.length - 3];
  const vT = e50s > 0 && px > e50v && e20hs >= 0 ? 1 : e50s < 0 && px < e50v && e20hs <= 0 ? -1 : 0;
  put('trend', dirOf(vT) || '—', `5m EMA50 ${e50s > 0 ? 'चढ़' : e50s < 0 ? 'उतर' : 'सीधी'} रही, भाव उसके ${px > e50v ? 'ऊपर' : 'नीचे'} · 15m EMA20 ${e20hs > 0 ? '↑' : e20hs < 0 ? '↓' : '–'}`, {vote: true});
  /* 02 Momentum: 1m RSI 9 + 5m RSI 14 bahut khincha ho to rok */
  const r9 = rsi(c1.map(x => x.c), 9)[i], R14 = rsi(c5.map(x => x.c), 14), r14 = R14[R14.length - 1];
  const vM = r9 >= 50 && r9 <= 70 && r14 < 75 ? 1 : r9 <= 50 && r9 >= 30 && r14 > 25 ? -1 : 0;
  put('mom', dirOf(vM) || '—', `1m RSI(9) ${r2(r9)} · 5m RSI(14) ${r2(r14)}${vM ? '' : r9 > 70 || r9 < 30 ? ' · बहुत खिंचा' : (r14 >= 75 || r14 <= 25) ? ' · 5m बहुत खिंचा' : ''}`, {vote: true});
  /* 04 Smart Money: sweep (pichhle ghante ka high/low chhu kar wapas) > BOS (30 min ka high/low toota) */
  const hi30 = maxH(c1, i - 30, i), lo30 = minL(c1, i - 30, i), hi60 = maxH(c1, i - 63, i - 3), lo60 = minL(c1, i - 63, i - 3);
  const low3 = minL(c1, i - 2, i + 1), high3 = maxH(c1, i - 2, i + 1);
  const swU = low3 < lo60 && px > lo60, swD = high3 > hi60 && px < hi60;
  const vS = swU && !swD ? 1 : swD && !swU ? -1 : px > hi30 ? 1 : px < lo30 ? -1 : 0;
  put('smc', dirOf(vS) || '—', swU && !swD ? `नीचे का sweep (${fx(lo60)} के नीचे गया, वापस ऊपर)` : swD && !swU ? `ऊपर का sweep (${fx(hi60)} के ऊपर गया, वापस नीचे)` : vS > 0 ? `30 मिनट का high ${fx(hi30)} टूटा` : vS < 0 ? `30 मिनट का low ${fx(lo30)} टूटा` : `30 मिनट की range (${fx(lo30)}–${fx(hi30)}) के अंदर`, {vote: true});
  /* 03 Volatility */
  const a1 = atrS(c1, 14), a14 = a1[i], amean = a1.slice(-60).reduce((p, x) => p + x, 0) / 60, ratio = a14 / amean;
  const a5 = atrS(c5, 14), A5 = a5[a5.length - 1];
  const dead = a14 * Math.sqrt(5) < TGT + spUse, wild = ratio > 3, big = Math.max(c1[i].h - c1[i].l, c1[i - 1].h - c1[i - 1].l) > 2 * A5;
  put('vol', dead || wild || big ? 'WAIT' : 'OK', `1m ATR ${fx(a14)} = औसत का ${r2(ratio)} गुना${dead ? ' · बाज़ार सुस्त, $0.25 तक पहुँचना मुश्किल' : ''}${wild ? ' · बहुत तेज़' : ''}${big ? ' · अभी बड़ी candle बनी' : ''}`);
  /* 07 Regime */
  const ad = adx(c5, 14), trendy = ad >= 20;
  put('reg', trendy ? 'TREND' : 'RANGE', `5m ADX ${r2(ad)} · ${trendy ? 'trend' : 'sideways'}${trendy ? '' : ' → LIMIT से'}`, {trendy});
  /* 06 News */
  const nm = news && news.nextMin != null ? news.nextMin : null, nl = !!(news && news.locked) || (nm != null && nm >= -15 && nm <= NEWS_MIN);
  put('news', nl ? 'WAIT' : 'OK', news && news.locked ? 'News lock' : nm != null && nm >= -15 && nm <= NEWS_MIN ? `बड़ी news ${nm >= 0 ? nm + ' मिनट बाद' : -nm + ' मिनट पहले आई'}` : news && news.ok === false ? 'News calendar नहीं मिला, ख़ुद देख लें' : nm != null ? `अगली बड़ी news ${nm >= 120 ? Math.round(nm / 60) + ' घंटे' : nm + ' मिनट'} बाद` : 'आगे बड़ी news नहीं दिखी');
  /* 05 Volume (jaankari) */
  const V = vol || {v: '—', t: 'Binance volume नहीं'}; put('volu', V.v, V.t);
  /* Brain: 3/3 */
  const sum = vT + vM + vS, dv = sum === 3 ? 1 : sum === -3 ? -1 : 0, dir = dirOf(dv);
  /* 09 Order Flow */
  const ofs = of && (of.side === 'BUY' || of.side === 'SELL') ? of.side : of ? 'EVEN' : '';
  const ofOpp = !!(dir && ofs && ofs !== 'EVEN' && ofs !== dir);
  put('of', ofs === 'BUY' || ofs === 'SELL' ? ofs : '—', !of ? 'order flow नहीं मिला' : `${ofs === 'EVEN' ? 'बराबर' : ofs + ' ज़्यादा'} · ${of.src === 'binance' ? 'असली (Binance)' : 'अंदाज़ा'}${ofOpp ? ' · फ़ैसले से उल्टा → WAIT' : ''}`, {vote: true, opp: ofOpp});
  /* 08 Execution */
  const e20 = ema(c1.map(x => x.c), 20)[i], stretch = (px - e20) / A5;
  const rp = c1[i].h > c1[i].l ? (c1[i].c - c1[i].l) / (c1[i].h - c1[i].l) : 0.5, trig = rp >= 0.7 ? 1 : rp <= 0.3 ? -1 : 0;
  const spBad = sp.v != null && sp.v > SP_MAX * TGT;
  const why = [];
  /* v1.0.35: kaun saath nahi — naam se (user: "हर WAIT पर वजह साफ़") */
  const nb = [vT, vM, vS].filter(v => v > 0).length, ns = [vT, vM, vS].filter(v => v < 0).length, md = nb > ns ? 1 : ns > nb ? -1 : 0;
  const NM = ['Trend', 'Momentum', 'Smart Money'], miss = md ? NM.filter((x, k) => [vT, vM, vS][k] !== md) : NM.filter((x, k) => [vT, vM, vS][k] === 0);
  if(!dir){ const n = [vT, vM, vS].filter(v => v !== 0); why.push(n.length === 3 ? 'Trend, Momentum, Smart Money आपस में उल्टे' : `3 में से ${Math.max(nb, ns)} ही साथ (3/3 चाहिए)${md && miss.length ? ' · ' + dirOf(md) + ' के साथ नहीं: ' + miss.join(', ') : miss.length ? ' · कोई दिशा नहीं: ' + miss.join(', ') : ''}`) }
  /* v1.0.35: baaki jaanch hamesha (3/3 na ho tab bhi) — faisla nahi badalta, sirf card par dikhe */
  const gd = dir ? dv : md, gOf = !!(gd && ofs && ofs !== 'EVEN' && ofs !== dirOf(gd));
  const gates = [
    {k: 'sp', ok: !spBad, t: sp.v != null ? `Spread ${fx(sp.v)} (${fx(SP_MAX * TGT)} तक ठीक)` : 'Spread पता नहीं'},
    {k: 'of', ok: !gOf, t: !of ? 'Order flow नहीं मिला' : `Order flow ${ofs === 'EVEN' ? 'बराबर' : ofs + ' ज़्यादा'}${gOf ? ' (उल्टा)' : ''}`},
    {k: 'news', ok: !nl, t: nl ? 'News का समय' : 'News ठीक'},
    {k: 'mkt', ok: !(dead || wild || big), t: dead ? 'बाज़ार सुस्त' : wild ? 'बाज़ार बहुत तेज़' : big ? 'अभी बड़ी candle' : 'बाज़ार ठीक'}];
  let type = null, entry = null, waitMin = 1;
  if(dir){
    if(nl){ why.push(A.news.t); waitMin = nm != null && nm >= 0 ? nm + 15 : 15 }
    if(spBad){ why.push(`spread ${fx(sp.v)} ज़्यादा (${fx(SP_MAX * TGT)} तक ठीक)`) }
    if(ofOpp){ why.push(`order flow ${ofs}, फ़ैसले से उल्टा`) }
    if(dead){ why.push('बाज़ार सुस्त') } if(wild){ why.push('बाज़ार बहुत तेज़'); waitMin = Math.max(waitMin, 3) } if(big){ why.push('अभी बड़ी candle बनी'); waitMin = Math.max(waitMin, 2) }
    if(!why.length){
      const inZone = Math.abs(stretch) <= 0.3, mk = inZone && trig === dv, lim = dv * stretch > 0.5 || !trendy;
      if(mk){ type = 'MARKET'; entry = live > 0 ? live : px }
      else if(lim){
        type = 'LIMIT'; entry = dv * stretch > 0.5 ? e20 : px - dv * 0.3 * A5;
        const now_ = live > 0 ? live : px;
        if(dv * (now_ - entry) <= 0){ type = 'MARKET'; entry = now_ }
      }else why.push(inZone ? 'आख़िरी 1m candle साथ नहीं' : 'भाव entry zone के पास नहीं');
    }
  }
  put('exe', type ? type : 'WAIT', `भाव 1m EMA20 (${fx(e20)}) से ${r2(stretch)} ATR · आख़िरी 1m candle ${trig > 0 ? 'ऊपर बंद' : trig < 0 ? 'नीचे बंद' : 'बीच में'} · spread ${sp.v != null ? fx(sp.v) + ' (live)' : 'पता नहीं'}`);
  return out(type ? dir : 'WAIT', type, entry, waitMin, why, gates);

  function out(final, type, entry, waitMin, why, gates = []){
    const s = sgn(final), lv = entry != null ? {
      entry: +(+entry).toFixed(d),
      lockAt: +(entry + s * TRAIL_START / per).toFixed(d), lock: +(entry + s * TGT_USD / per).toFixed(d),
      step: +(TRAIL_STEP / per).toFixed(d + 1), hedge: +(entry - s * LOCK_USD / per).toFixed(d),
      exp: type === 'LIMIT' ? now + LIMIT_MIN * 60e3 : null} : null;
    return {v: BR_VERSION, at: now, sym, final, gates, dir: final === 'WAIT' ? (sum3() || '') : final, type, waitMin: final === 'WAIT' ? waitMin : 0, why,
      agents: AGENTS.map(([k, no, ic, n]) => ({k, no, ic, n, ...(A[k] || {v: '—', t: ''})})), levels: lv, sp,
      votes: {buy: ['trend', 'mom', 'smc'].filter(k => A[k] && A[k].v === 'BUY').length, sell: ['trend', 'mom', 'smc'].filter(k => A[k] && A[k].v === 'SELL').length}};   /* v1.0.36 user: samay ka koi hisaab nahi (pehle US OIL 'best' / 'weak' label) */
  }
  function sum3(){ const b = ['trend', 'mom', 'smc'].map(k => A[k] && A[k].v); const nb = b.filter(x => x === 'BUY').length, ns = b.filter(x => x === 'SELL').length; return nb > ns ? 'BUY' : ns > nb ? 'SELL' : '' }
}

/* ---------- 🧠 record: har BUY / SELL faisla, nateeja 1-min candles se (backtest wala hisaab) ---------- */
export const BL_MAX = 1000;
export function addBrain(L, B, {name = '', per = 1, d = 3, spDef = 0} = {}){
  if(!B || B.final === 'WAIT' || !B.levels) return null;
  const last = L.find(e => e.sym === B.sym && !e.done);
  if(last && B.at - last.at < LIMIT_MIN * 60e3) return null;
  const e = {id: B.at.toString(36), at: B.at, sym: B.sym, name, dir: B.final, type: B.type, entry: B.levels.entry, per, d,
    sp: B.sp && B.sp.v != null ? B.sp.v : spDef, spSrc: B.sp && B.sp.v != null ? 'live' : 'अंदाज़ा',
    ag: B.agents.map(a => a.k + ':' + a.v).join(' '), q: B.q || '', n4: B.n4 != null ? B.n4 : null, conf: B.conf != null ? B.conf : null,   /* v1.0.38: पक्का / कमज़ोर + type ki tulna */
    st: B.type === 'MARKET' ? 'OPEN' : 'PENDING', fillT: B.type === 'MARKET' ? B.at : null, done: false, usd: null, peak: 0, res: ''};
  L.unshift(e); if(L.length > BL_MAX) L.length = BL_MAX;
  return e;
}
/* bars = 1-min candles us pair ki. Ek candle me pehle ulta hisaab (saavdhaan) */
export function feedBrain(L, sym, bars, now = Date.now()){
  const ev = [];
  for(const e of L){
    if(e.done || e.sym !== sym) continue;
    const s = sgn(e.dir), half = e.sp / 2;
    const B = bars.filter(b => b.t + TF1 <= now && b.t >= (e.fillT || e.at));
    if(e.st === 'PENDING'){
      const W = bars.filter(b => b.t > e.at - TF1 && b.t + TF1 <= now && b.t < e.at + LIMIT_MIN * 60e3);
      const stp = e.type === 'STOP', f = W.find(b => stp ? (s > 0 ? b.h + half >= e.entry : b.l - half <= e.entry) : (s > 0 ? b.l + half <= e.entry : b.h - half >= e.entry));   /* v1.0.38: STOP = todne par bharta */
      if(f){ e.st = 'OPEN'; e.fillT = f.t + TF1; ev.push({k: 'fill', e}) }
      else if(now >= e.at + LIMIT_MIN * 60e3 + TF1){ e.st = 'DONE'; e.done = true; e.res = 'NOFILL'; e.usd = 0; ev.push({k: 'nofill', e}); continue }
      else continue;
    }
    const ent = e.entry, K = e.per, Bx = bars.filter(b => b.t >= e.fillT && b.t + TF1 <= now);
    let stop = null;
    for(const b of Bx){
      const worst = (s > 0 ? b.l : b.h) - s * half, best = (s > 0 ? b.h : b.l) - s * half;
      const pw = s * (worst - ent) * K, pb = s * (best - ent) * K;
      if(pw <= -LOCK_USD){ fin('LOCK', -LOCK_USD, b.t); break }
      if(stop != null && pw <= stop){ fin('TRAIL', stop, b.t); break }
      if(pb > e.peak) e.peak = r2(pb);
      if(e.peak >= TRAIL_START){ const lk = r2(TGT_USD + Math.floor((e.peak - TRAIL_START) / TRAIL_STEP + 1e-9) * TRAIL_STEP); stop = stop == null ? lk : Math.max(stop, lk) }
      if(b.t >= e.fillT + HOLD_MIN * 60e3){ fin('TIME', r2(s * (b.c - s * half - ent) * K), b.t); break }
    }
    function fin(res, usd, t){ e.done = true; e.st = 'DONE'; e.res = res; e.usd = r2(usd); e.endT = t + TF1; ev.push({k: 'end', e}) }
  }
  return ev;
}
export function brainStats(L){
  const D = L.filter(e => e.done && e.res !== 'NOFILL'), n = D.length, win = D.filter(e => e.usd > 0).length;
  const sum = r2(D.reduce((p, e) => p + (e.usd || 0), 0));
  return {n, win, pct: n ? Math.round(win / n * 100) : 0, lock: D.filter(e => e.res === 'LOCK').length, sum,
    nofill: L.filter(e => e.res === 'NOFILL').length, open: L.filter(e => !e.done && e.st === 'OPEN').length, pend: L.filter(e => !e.done && e.st === 'PENDING').length,
    mk: D.filter(e => e.type === 'MARKET').length, lim: D.filter(e => e.type === 'LIMIT').length,
    /* v1.0.38: type aur पक्का / कमज़ोर ke hisaab se (user: baad me tulna) */
    by: ['MARKET', 'LIMIT', 'STOP'].map(k => grp(D.filter(e => e.type === k), k)).concat([grp(D.filter(e => e.q === 'ok'), 'पक्का'), grp(D.filter(e => e.q === 'weak'), 'कमज़ोर')]).filter(x => x.n)};
  function grp(G, k){ const n = G.length, w = G.filter(e => e.usd > 0).length; return {k, n, win: w, pct: n ? Math.round(w / n * 100) : 0, sum: r2(G.reduce((p, e) => p + (e.usd || 0), 0))} }
}
