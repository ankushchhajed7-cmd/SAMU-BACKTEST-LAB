/* SAMU FX PRIME — screener.js (pure, koi network nahi). User 27 Dec 2026:
   "सिर्फ स्ट्रॉन्ग बुलिश और स्ट्रॉन्ग बेरिश ... बुलिश और बेरिश भी नहीं चाहिए ... कोई भी डुप्लीकेशन नहीं".
   5 alag-alag kism ki jaanch (har ek ka apna data / ganit, ek hi cheez do baar nahi gini):
   1 बड़ा trend   — 1H: close aur EMA50 dono EMA200 ke upar (BULL) / neeche (BEAR)      [bhaav ki jagah]
   2 trend ताक़त  — 1H: ADX(14) ≥ 25 aur +DI > −DI (BULL) / −DI > +DI (BEAR)           [directional movement]
   3 ढाँचा        — 1H: pichhle 12 ghante ka high aur low dono usse pehle ke 12 se upar   [higher high + higher low]
   4 momentum     — 15m: RSI(14) 55–75 (BULL) / 25–45 (BEAR) — thaka hua (75+/25−) nahi  [raftaar]
   5 timing       — 15m: close > EMA20 > EMA50 (BULL) / ulta (BEAR)                       [chhota TF saath]
   + रोक: aakhri band 15m candle 2.5 ATR se badi (jhatka) ho to WAIT.
   STRONG = paanchon ek hi taraf + rok nahi. Baaki sab WAIT (koi "bullish / weak" nahi). */
const emaLast = (v, n) => { const k = 2 / (n + 1); let e = v[0]; for(let i = 1; i < v.length; i++) e = v[i] * k + e * (1 - k); return e };
const emaArr = (v, n) => { const k = 2 / (n + 1), o = [v[0]]; for(let i = 1; i < v.length; i++) o.push(v[i] * k + o[i - 1] * (1 - k)); return o };
const trOf = (b, i) => i ? Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c)) : b[i].h - b[i].l;
function atrLast(b, n = 14){ let a = 0; for(let i = 0; i < b.length; i++){ const t = trOf(b, i); a = i < n ? (a * i + t) / (i + 1) : (a * (n - 1) + t) / n } return a }
function rsiLast(cl, n = 14){ let g = 0, l = 0;
  for(let i = 1; i < cl.length; i++){ const d = cl[i] - cl[i - 1], up = d > 0 ? d : 0, dn = d < 0 ? -d : 0;
    if(i <= n){ g += up / n; l += dn / n } else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n } }
  return l === 0 ? 100 : 100 - 100 / (1 + g / l) }
function adxLast(b, n = 14){ let sp = 0, sm = 0, st = 0, ax = 0, cnt = 0, pdi = 0, mdi = 0;
  for(let i = 1; i < b.length; i++){ const up = b[i].h - b[i - 1].h, dn = b[i - 1].l - b[i].l;
    const p = up > dn && up > 0 ? up : 0, m = dn > up && dn > 0 ? dn : 0, t = trOf(b, i);
    if(i <= n){ sp += p; sm += m; st += t } else { sp = sp - sp / n + p; sm = sm - sm / n + m; st = st - st / n + t }
    if(i >= n && st > 0){ pdi = sp / st * 100; mdi = sm / st * 100; const dx = pdi + mdi ? Math.abs(pdi - mdi) / (pdi + mdi) * 100 : 0;
      cnt++; ax = cnt <= n ? (ax * (cnt - 1) + dx) / cnt : (ax * (n - 1) + dx) / n } }
  return {adx: ax, pdi, mdi} }
export const SCR_MIN = {b15: 60, b1h: 210};
export const SCR_RULE = {adxMin: 25, rsiBull: [55, 75], rsiBear: [25, 45], spikeAtr: 2.5, swing: 12};
/* b15, b1h: sirf BAND candles {o,h,l,c}, purani -> nayi (feed jitni de, ~250). skip = test ke liye kisi jaanch ko chhodna */
export function screen(b15, b1h, opt = {}){
  const R = {...SCR_RULE, ...(opt.rule || {})}, skip = opt.skip || {};
  if(!b15 || !b1h || b15.length < SCR_MIN.b15 || b1h.length < SCR_MIN.b1h) return {sig: null, why: 'candles कम', checks: []};
  const c1 = b1h.map(x => x.c), c15 = b15.map(x => x.c), L1 = c1.length - 1, L15 = c15.length - 1;
  const e50 = emaLast(c1, 50), e200 = emaLast(c1, 200), px = c1[L1];
  const D = adxLast(b1h.slice(-150), 14);
  const n = R.swing, a = b1h.slice(-n), p = b1h.slice(-2 * n, -n);
  const hiA = Math.max(...a.map(x => x.h)), loA = Math.min(...a.map(x => x.l)), hiP = Math.max(...p.map(x => x.h)), loP = Math.min(...p.map(x => x.l));
  const r = rsiLast(c15.slice(-150), 14), e20s = emaArr(c15, 20), e50s = emaArr(c15, 50), e20 = e20s[L15], e50f = e50s[L15], cl = c15[L15];
  const at15 = atrLast(b15.slice(-100), 14), lb = b15[L15], spike = at15 > 0 && (lb.h - lb.l) > R.spikeAtr * at15;
  const v = (bull, bear) => bull ? 1 : bear ? -1 : 0;
  const checks = [
    {k: 'trend', n: 'बड़ा trend (1H EMA50/200)', v: v(px > e200 && e50 > e200, px < e200 && e50 < e200), x: {px, e50, e200}},
    {k: 'adx', n: 'trend ताक़त (1H ADX)', v: D.adx >= R.adxMin ? v(D.pdi > D.mdi, D.mdi > D.pdi) : 0, x: {adx: D.adx, pdi: D.pdi, mdi: D.mdi}},
    R.breakout ? (() => { const pv = b1h.slice(-25, -1), hh = Math.max(...pv.map(x => x.h)), ll = Math.min(...pv.map(x => x.l));
        return {k: 'swing', n: 'breakout (1H 24 घंटे का high/low टूटा)', v: v(px > hh, px < ll), x: {hh, ll}} })()
      : {k: 'swing', n: 'ढाँचा (1H high/low)', v: v(hiA > hiP && loA > loP, hiA < hiP && loA < loP), x: {hiA, loA, hiP, loP}},
    {k: 'rsi', n: 'momentum (15m RSI)', v: v(r >= R.rsiBull[0] && r <= R.rsiBull[1], r >= R.rsiBear[0] && r <= R.rsiBear[1]), x: {rsi: r}},
    {k: 'ema', n: 'timing (15m EMA20/50)', v: v(cl > e20 && e20 > e50f, cl < e20 && e20 < e50f), x: {cl, e20, e50: e50f}},
  ];
  const use = checks.filter(c => !skip[c.k]);
  const all = s => use.every(c => c.v === s);
  let sig = all(1) ? 'BULL' : all(-1) ? 'BEAR' : null, why = '';
  if(sig && spike && !skip.spike){ why = 'आख़िरी 15m candle में झटका'; sig = null }
  return {sig, why, checks, spike, atr15: at15};
}
