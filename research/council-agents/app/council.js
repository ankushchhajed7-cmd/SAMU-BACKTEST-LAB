/* SAMU FX PRIME v1.1.0 — 🏛 AI COUNCIL (user 24-25 Dec 2026).
   User: "फॉरेक्स ट्रेडिंग में कोई ऐसा सिस्टम ... जिससे एनालिसिस करके ट्रेडिंग कर सकूँ ... हर एक पॉइंट का परफेक्ट डिसीजन दिखना चाहिए, वो भी रियल में, फेक कुछ भी नहीं"
         + "9-10 AI एजेंट हो, सबका अलग अलग लुक, डायग्नोसिस" + Design B (AI Council) chuna + "मोबाइल का SAMU FX PRIME में एक फाइनल करना और लैपटॉप का एक लिंक".
   10 agent, har ek apne ASLI data se (koi number banaya nahi; data na mile to "—" aur wajah):
     रोक-जाँच: 01 News Sentinel (MT5 calendar), 02 Risk Guardian (live spread, ATR, 5m candle ka samay)
     दिशा (6 वोट): 03 Trend Navigator (5m EMA50 dhalaan + 15m / 1H EMA20), 04 Price Action (purana ⚡ 5m card, 4 hisse = 1 vote),
                   05 Momentum (5m RSI 14), 06 Order Flow (Binance taker / andaaza), 07 Smart Money (aaj ka high/low, pichhla ghanta, swing),
                   08 Volume Scout (Binance 1m volume / tick-range)
     हालत: 09 Market Regime (5m ADX 14) · सबूत: 10 Record Auditor (isi app ka 🏛 record)
   Chief AI: 6 vote me jis taraf zyada. 5 ya 6 saath + spread theek = ✅ पक्का (MARKET / LIMIT / STOP). Baaki = ⚠ कमज़ोर (sirf LIMIT / STOP).
   Vote barabar = bhi कमज़ोर LIMIT (user 23 Dec: "वेट वाला ऑप्शन ... ज़रूरत नहीं"), disha Trend Navigator ki. WAIT sirf news lock / data nahi / candle band.
   SL / TP nahi (user 23 Dec): MT5 me lagne ke baad PERSONAL FX Strategy 6 sambhaalta.
   Nateeja purane brain5() jaisa object (final / type / levels / q / agents / gates / why) — AUTO, tone, MT5 button, record waise hi chalte.
   Pure logic (tests/council.test.mjs). */
import {ema, atr, rsi, adx} from './engine.js';
import {TGT_USD, LOCK_USD, TRAIL_START, TRAIL_STEP, SP_MAX} from './brain.js';

export const CO_VERSION = '1.0.0';
/* v1.1.13 (user 29 Dec: "जो एक ही भाव मापते या एक ही सिग्नल देते उनका एक ग्रुप बना के उसे एक ही एजेंट में डालो" + "हाँ, बनाओ" + "लैपटॉप वर्जन में पेंडिंग रखना"):
   5 GROUP, har group ka EK vote (andar ke sub-agent ki majority). Lab v0.9.86/87 (research/council-agents): Price Action–Volume 89%, PA–Order Flow 88%,
   Trend–Momentum 81% ek jaisa bolte the; group vote BTC −1.9/−1.5 se +0.6/−0.6, gold −0.7/−1.8 se +1.9/+0.8 (random se farak). Sirf phone (grp: true); laptop purana 6 vote. */
export const GRP_STRONG = 3;
export const GROUPS = [
  {k: 'g1', name: 'अभी का दबाव',   en: 'Pressure',    ic: 'drop',    c: '#38d9e8', subs: ['pa', 'of', 'vol'], need: 2},
  {k: 'g2', name: 'चाल (5m–1H)',   en: 'Move',        ic: 'trend',   c: '#e8c15a', subs: ['trend', 'mom', 'e5200'], need: 2},
  {k: 'g3', name: 'बड़ा timeframe', en: 'Higher TF',   ic: 'compass', c: '#b388ff', subs: ['e1h200', 'e4h50'], need: 2},
  {k: 'g4', name: 'Level',         en: 'Level',       ic: 'bank',    c: '#ff8a5c', subs: ['sm', 'pdhl'], need: 1},
  {k: 'g5', name: 'पीछा रोक',      en: 'Chase stop',  ic: 'shield',  c: '#ff6fcf', subs: ['chase'], need: 1}];
export const SUBN = {pa: 'Price Action', of: 'Order Flow', vol: 'Volume', trend: 'Trend', mom: 'Momentum', e5200: '5m EMA200', e1h200: '1H EMA200', e4h50: '4H EMA50',
  sm: 'Smart Money', pdhl: 'कल का high/low', chase: 'पीछा'};
const gmaj = (vals, need) => { const p = vals.filter(v => v > 0).length, m = vals.filter(v => v < 0).length; return p >= need && !m ? 1 : m >= need && !p ? -1 : 0 };
function emaLast(vals, n){ if(vals.length < n) return null; const k = 2 / (n + 1); let e = vals[0]; for(const x of vals) e = x * k + e * (1 - k); return e }
/* nayi jaankari (sub-agent) — sab band candle se, app ke feed jitni (300 × 5m / 1H, 150 × 1m) */
export function extraSubs({c5 = [], c1 = [], c1h = [], px = 0, A5 = 0, now = Date.now()}){
  const X = {};
  { const e = emaLast(c5.map(b => b.c), 200); X.e5200 = e == null ? {v: 0, t: '5m candles कम (200 चाहिए)'} : {v: Math.sign(px - e), t: `5m EMA200 ${e.toFixed(2)} के ${px > e ? 'ऊपर' : 'नीचे'}`} }
  { const e = emaLast(c1h.map(b => b.c), 200); X.e1h200 = e == null ? {v: 0, t: '1H candles कम (200 चाहिए)'} : {v: Math.sign(px - e), t: `1H EMA200 के ${px > e ? 'ऊपर' : 'नीचे'}`} }
  { const h4 = []; for(const b of c1h){ const t = Math.floor(b.t / (4 * 3600e3)) * 4 * 3600e3, L = h4[h4.length - 1]; if(!L || L.t !== t) h4.push({t, c: b.c, n: 1}); else { L.c = b.c; L.n++ } }
    const H = h4.filter((b, i) => i < h4.length - 1 || b.n === 4).map(b => b.c);
    if(H.length < 54) X.e4h50 = {v: 0, t: '4H candles कम'};
    else { const e = emaLast(H, 50), e0 = emaLast(H.slice(0, -3), 50), sd = Math.sign(px - e); X.e4h50 = {v: Math.sign(e - e0) === sd ? sd : 0, t: `4H EMA50 के ${px > e ? 'ऊपर' : 'नीचे'}, EMA ${e > e0 ? 'चढ़' : 'उतर'} रही`} } }
  { const d0 = Math.floor(now / 864e5) * 864e5, y = c1h.filter(b => b.t >= d0 - 864e5 && b.t < d0);
    if(y.length < 12) X.pdhl = {v: 0, t: 'कल की candles कम'};
    else { const H = Math.max(...y.map(b => b.h)), L = Math.min(...y.map(b => b.l)); X.pdhl = {v: px > H ? 1 : px < L ? -1 : 0, t: px > H ? `कल का high ${H} ऊपर टूटा` : px < L ? `कल का low ${L} नीचे टूटा` : 'कल के high / low के बीच'} } }
  { const r = c1.slice(-60), m60 = r.length >= 30 && A5 > 0 ? (px - r[0].o) / A5 : 0;
    const cl = c5.slice(-20).map(b => b.c), mu = cl.reduce((p, v) => p + v, 0) / (cl.length || 1), sd = Math.sqrt(cl.reduce((p, v) => p + (v - mu) ** 2, 0) / (cl.length || 1)), bb = sd > 0 && cl.length === 20 ? (px - mu) / (2 * sd) : 0;
    const up = m60 >= 2 || bb >= 1, dn = m60 <= -2 || bb <= -1;
    X.chase = {v: up && !dn ? -1 : dn && !up ? 1 : 0, m60: Math.round(m60 * 10) / 10, bb: Math.round(bb * 100) / 100,
      t: up && !dn ? `भाव पहले ही ऊपर भाग चुका (1 घंटे में ${Math.round(m60 * 10) / 10} ATR, Bollinger ${bb >= 1 ? 'के बाहर' : 'के अंदर'}) — BUY का पीछा नहीं` : dn && !up ? `भाव पहले ही नीचे भाग चुका (1 घंटे में ${Math.round(m60 * 10) / 10} ATR) — SELL का पीछा नहीं` : 'भाव ज़्यादा खिंचा नहीं'} }
  return X;
}
export function groupVotes(A, X){
  const sv = k => A[k] ? (A[k].v === 'BUY' ? 1 : A[k].v === 'SELL' ? -1 : 0) : X[k] ? X[k].v : 0;
  return GROUPS.map(g => { const sub = g.subs.map(k => ({k, n: SUBN[k], v: sv(k), t: A[k] ? A[k].t : X[k] ? X[k].t : ''})); const v = gmaj(sub.map(x => x.v), g.need);
    return Object.assign({}, g, {v: v > 0 ? 'BUY' : v < 0 ? 'SELL' : '—', s: v, sub}) });
}
export const CO_STRONG = 5, PEND_MIN = 5;
const TF1 = 60e3, TF5 = 300e3, TF15 = 900e3, TF1H = 3600e3;
export const COUNCIL = [
  {k: 'news',  no: '01', name: 'News Sentinel',   hi: 'न्यूज़ प्रहरी',     role: 'gate', c: '#5aa9ff', ic: 'news'},
  {k: 'risk',  no: '02', name: 'Risk Guardian',   hi: 'जोखिम रक्षक',     role: 'gate', c: '#ffb547', ic: 'shield'},
  {k: 'trend', no: '03', name: 'Trend Navigator', hi: 'धारा पारखी',      role: 'vote', c: '#e8c15a', ic: 'trend'},
  {k: 'pa',    no: '04', name: 'Price Action',    hi: 'candle विशेषज्ञ',  role: 'vote', c: '#e9ecf2', ic: 'candle'},
  {k: 'mom',   no: '05', name: 'Momentum Pulse',  hi: 'रफ़्तार नापक',    role: 'vote', c: '#b388ff', ic: 'bolt'},
  {k: 'of',    no: '06', name: 'Order Flow',      hi: 'ख़रीद-बिक्री दबाव', role: 'vote', c: '#38d9e8', ic: 'drop'},
  {k: 'sm',    no: '07', name: 'Smart Money',     hi: 'Level पारखी',      role: 'vote', c: '#ff8a5c', ic: 'bank'},
  {k: 'vol',   no: '08', name: 'Volume Scout',    hi: 'volume जासूस',     role: 'vote', c: '#4fe3a0', ic: 'bars'},
  {k: 'reg',   no: '09', name: 'Market Regime',   hi: 'बाज़ार का मिज़ाज',  role: 'ctx',  c: '#ff6fcf', ic: 'compass'},
  {k: 'rec',   no: '10', name: 'Record Auditor',  hi: 'सच का हिसाब',      role: 'info', c: '#9fe870', ic: 'book'}
];
const sgn = d => d === 'BUY' ? 1 : d === 'SELL' ? -1 : 0;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
const pct = v => Math.round(cl(v, 0, 100));
const closed = (b, ms, now) => (b || []).filter(x => x.t + ms <= now);
const ist = t => { const d = new Date(t + 5.5 * 3600e3); let h = d.getUTCHours(); const m = String(d.getUTCMinutes()).padStart(2, '0'), ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${m} ${ap}` };

/* input:
   p5 = pressure5() + addRealFlow() · b1 / b5 / b15 / b1h = candles · live, sym, now, d (digits), per ($ per 1.0 bhaav, 0.01 lot)
   sp = spreadOf() · spDef · news = {ok, locked, next: {t, title, cur}, until, why} · bn = Binance 1m klines (ya null)
   rec = {n, win, sum, ok: {n, win}} isi pair ka 🏛 record · src = {feed: 'mt5'|'td', at} */
export function council({p5 = null, b1 = [], b5 = [], b15 = [], b1h = [], live = 0, sym = '', now = Date.now(), d = 3, per = 1,
  sp = {v: null, src: 'none'}, spDef = 0, news = {}, bn = null, rec = null, src = {}, mkt = null, nodata = '', grp = false} = {}){
  const fx = v => isFinite(v) ? (+v).toFixed(d) : '—';
  const feedName = src.feed === 'mt5' ? 'MT5 feed' : src.feed === 'td' ? 'TwelveData' : 'candles';
  const tAt = src.at || now, A = {};
  const c5 = closed(b5, TF5, now), c15 = closed(b15, TF15, now), c1h = closed(b1h, TF1H, now), c1 = closed(b1, TF1, now);
  const px = live > 0 ? live : (p5 && p5.px) || (c5.length ? c5[c5.length - 1].c : 0);
  const A5 = (p5 && p5.atr) || atr(c5) || Math.abs(px) * 0.0005;
  const put = (k, o) => { A[k] = Object.assign({v: '—', vt: '—', conf: 0, t: '', key: '', src: feedName, at: tAt}, o) };

  /* 01 News Sentinel */
  if(news.locked) put('news', {v: 'STOP', vt: 'रुको', conf: 100, t: `बड़ी news का समय${news.ev ? ': ' + news.ev.title : ''}। ${news.until ? ist(news.until) + ' तक' : ''} कोई order नहीं।`, key: 'News lock', src: 'MT5 calendar'});
  else if(news.ok === false) put('news', {v: 'WARN', vt: 'पता नहीं', conf: 0, t: `News calendar नहीं मिला (${news.why || 'Firebase'})। MT5 / ForexFactory में ख़ुद देखें।`, key: 'calendar नहीं', src: 'MT5 calendar'});
  else { const nx = news.next, h = nx ? (nx.t - now) / 3600e3 : null;
    put('news', {v: 'OK', vt: 'साफ़', conf: 100, t: nx ? `अगली बड़ी news ${h < 1 ? Math.max(1, Math.round(h * 60)) + ' मिनट' : r1(h) + ' घंटे'} बाद: ${nx.title} (${nx.cur}, ${ist(nx.t)})।` : 'अभी आगे कोई बड़ी (High) news calendar में नहीं।',
      key: nx ? (h < 1 ? Math.round(h * 60) + ' मिनट' : r1(h) + ' घंटे') : 'साफ़', src: 'MT5 calendar', ev: nx ? {title: nx.title, cur: nx.cur, t: nx.t} : null}) }

  /* 02 Risk Guardian — spread + chaal + candle ka samay */
  const spMax = SP_MAX * TGT_USD / per, spv = sp && sp.v != null ? sp.v : null, spBad = spv != null && spv > spMax;
  const atrAvg = c5.length > 60 ? c5.slice(-100).reduce((p, b) => p + (b.h - b.l), 0) / Math.min(100, c5.length) : 0;
  const lastR = c5.length ? c5[c5.length - 1].h - c5[c5.length - 1].l : 0, hot = atrAvg > 0 && lastR > 3 * atrAvg;
  const until = (p5 && p5.t0 ? p5.t0 : Math.floor(now / TF5) * TF5) + TF5, late = now >= until;
  { const bad = [];
    if(spBad) bad.push(`spread ${fx(spv)} सीमा ${fx(spMax)} से ज़्यादा`);
    if(hot) bad.push(`अभी बहुत बड़ी candle (${r1(lastR / atrAvg)} गुना)`);
    put('risk', {v: bad.length ? 'WARN' : 'OK', vt: bad.length ? 'सावधान' : 'ठीक', conf: bad.length ? 40 : 100, spv, spMax, hot, big: atrAvg > 0 ? r1(lastR / atrAvg) : null,
      t: bad.length ? bad.join(' · ') + '। पक्का order नहीं, सिर्फ़ कमज़ोर।' : `${spv != null ? `Spread ${fx(spv)} (सीमा ${fx(spMax)})` : 'Spread पता नहीं (MT5 में देखें)'}, चाल सामान्य।`,
      key: spv != null ? 'Spread ' + fx(spv) : 'Spread —', src: spv != null ? 'MT5 feed (live)' : feedName}) }

  /* 03 Trend Navigator — 5m EMA50 dhalaan + 15m EMA20 + 1H EMA20 */
  const tfSide = (b, n) => { if(b.length < n + 4) return 0; const E = ema(b.map(x => x.c), n), e = E[E.length - 1], e0 = E[E.length - 4], c = b[b.length - 1].c; return c > e && e >= e0 ? 1 : c < e && e <= e0 ? -1 : 0 };
  const t5 = (() => { if(c5.length < 60) return 0; const E = ema(c5.map(x => x.c), 50), e = E[E.length - 1], e0 = E[E.length - 6]; return e > e0 && px > e ? 1 : e < e0 && px < e ? -1 : 0 })();
  const t15 = tfSide(c15, 20), t1h = tfSide(c1h, 20), tsum = t5 + t15 + t1h;
  const TN = s => s > 0 ? '▲' : s < 0 ? '▼' : '•';
  { const v = tsum >= 2 ? 'BUY' : tsum <= -2 ? 'SELL' : '—';
    put('trend', {v, vt: v, conf: Math.abs(tsum) === 3 ? 85 : Math.abs(tsum) === 2 ? 65 : 0, tf: [['5m', t5], ['15m', t15], ['1H', t1h]], sp: c5.slice(-36).map(b => b.c),
      t: c5.length < 60 ? '5m candles कम (EMA50 के लिए 60 चाहिए)' : `5m ${TN(t5)} · 15m ${TN(t15)} · 1H ${TN(t1h)} — ${v === '—' ? 'तीनों एक तरफ़ नहीं' : `3 में से ${Math.abs(tsum) === 3 ? 3 : 2} ${v === 'BUY' ? 'ऊपर' : 'नीचे'}`}।`,
      key: `${[t5, t15, t1h].filter(x => x === sgn(v)).length || 0}/3 TF`}) }

  /* 04 Price Action — purana ⚡ 5m card (4 hisse: chal rahi candle, 1-min, 3 candle, EMA20) = 1 vote */
  if(p5 && Array.isArray(p5.parts)){
    const n = p5.parts.filter(x => sgn(p5.dir) * x.v > 0.05).length, v = p5.even || n < 3 ? '—' : p5.dir;
    put('pa', {v, vt: v, conf: v === '—' ? 0 : p5.conf, n4: n, parts: p5.parts.map(x => [x.k, x.v]), cs: c5.slice(-8).map(b => [b.o, b.h, b.l, b.c]),
      t: `${n}/4 हिस्से ${p5.dir} के साथ (चल रही 5m candle, 1-min दबाव, 3 candle, EMA20) · confidence ${p5.conf}%${p5.even ? ' · दबाव लगभग बराबर' : ''}।`, key: `${n}/4 · ${p5.conf}%`});
  } else put('pa', {t: '5m candles नहीं मिलीं', key: '—'});

  /* 05 Momentum — 5m RSI(14) band candles: BUY 50–70, SELL 30–50 */
  { const rv = c5.length > 20 ? Math.round(rsi(c5.map(x => x.c), 14) * 10) / 10 : null;
    const v = rv == null ? '—' : rv >= 50 && rv <= 70 ? 'BUY' : rv >= 30 && rv < 50 ? 'SELL' : '—';
    put('mom', {v, vt: v, conf: v === '—' ? 0 : pct(50 + Math.abs(rv - 50) * 2.5), rsi: rv,
      t: rv == null ? 'RSI के लिए candles कम' : rv > 70 ? `RSI ${rv}: बहुत चढ़ चुका, BUY का वोट नहीं` : rv < 30 ? `RSI ${rv}: बहुत गिर चुका, SELL का वोट नहीं` : `5m RSI ${rv}, ${v} ज़ोन (${v === 'BUY' ? '50–70' : '30–50'}) में।`,
      key: rv == null ? 'RSI —' : 'RSI ' + rv}) }

  /* 06 Order Flow — Binance taker (asli) ya 1-min andaaza */
  { const o = p5 && p5.of, s = o && (o.side === 'BUY' || o.side === 'SELL') ? o.side : '—', real = o && o.src === 'binance';
    put('of', {v: s, vt: s === '—' ? (o ? 'बराबर' : '—') : s, conf: s === '—' ? 0 : pct(50 + Math.abs((o.buy || 50) - 50) * 2), buy: o ? o.buy : null, real: !!real,
      t: !o ? 'Order flow नहीं मिला' : `${o.buy != null ? o.buy + '% ख़रीद' : ''}${s === '—' ? ', लगभग बराबर' : ', ' + (s === 'BUY' ? 'ख़रीदार' : 'बिकवाल') + ' भारी'} · ${real ? 'असली (Binance)' : 'अंदाज़ा (1-min)'}${o.why && !real ? ' · ' + o.why : ''}।`,
      key: o && o.buy != null ? o.buy + '% ख़रीद' : '—', src: real ? 'Binance' : feedName}) }

  /* 07 Smart Money — aaj ka high / low, pichhle ghante ka high / low, sweep */
  { const day0 = Math.floor(now / 864e5) * 864e5, today = c5.filter(b => b.t >= day0), last1h = c5.filter(b => b.t >= now - TF1H);
    if(today.length >= 3 && last1h.length >= 3){
      const dH = Math.max(...today.map(b => b.h)), dL = Math.min(...today.map(b => b.l));
      const hH = Math.max(...last1h.map(b => b.h)), hL = Math.min(...last1h.map(b => b.l));
      const toH = (dH - px) / A5, toL = (px - dL) / A5, prev = last1h.slice(0, -1), lb = last1h[last1h.length - 1];
      const pH = prev.length ? Math.max(...prev.map(b => b.h)) : hH, pL = prev.length ? Math.min(...prev.map(b => b.l)) : hL;
      const sweepUp = lb.h > pH && lb.c < pH, sweepDn = lb.l < pL && lb.c > pL;
      let v = '—', t = '', conf = 0, key = 'बीच में';
      if(sweepUp){ v = 'SELL'; conf = 70; key = 'Sweep ' + fx(pH); t = `पिछले घंटे का high ${fx(pH)} छूकर वापस नीचे बंद (sweep) — ऊपर फिसलन।` }
      else if(sweepDn){ v = 'BUY'; conf = 70; key = 'Sweep ' + fx(pL); t = `पिछले घंटे का low ${fx(pL)} छूकर वापस ऊपर बंद (sweep) — नीचे पकड़।` }
      else if(toH >= 0 && toH < 0.5){ v = 'SELL'; conf = pct(50 + (0.5 - toH) * 60); key = 'R ' + fx(dH); t = `आज का high ${fx(dH)} सिर्फ़ ${fx(dH - px)} ऊपर — वहाँ रुकावट।` }
      else if(toL >= 0 && toL < 0.5){ v = 'BUY'; conf = pct(50 + (0.5 - toL) * 60); key = 'S ' + fx(dL); t = `आज का low ${fx(dL)} सिर्फ़ ${fx(px - dL)} नीचे — वहाँ सहारा।` }
      else if(px > hH - 0.1 * A5){ v = 'BUY'; conf = 58; key = 'ऊपर टूटा ' + fx(hH); t = `भाव पिछले घंटे के high ${fx(hH)} के ऊपर टूटा — ऊपर का रास्ता खुला।` }
      else if(px < hL + 0.1 * A5){ v = 'SELL'; conf = 58; key = 'नीचे टूटा ' + fx(hL); t = `भाव पिछले घंटे के low ${fx(hL)} के नीचे टूटा — नीचे का रास्ता खुला।` }
      else t = `भाव बीच में: आज high ${fx(dH)} / low ${fx(dL)}, कोई level पास नहीं।`;
      put('sm', {v, vt: v, conf, lv: {R: dH, S: dL, hH, hL, px}, t, key});
    } else put('sm', {t: 'आज की candles कम (दिन अभी शुरू हुआ)', key: '—'});
  }

  /* 08 Volume Scout — Binance 1m volume (USOIL / gold), warna 5m candle range; disha = pichhli 5 candle ka jod */
  { let ratio = null, dir = 0, how = '', vb = null;
    if(Array.isArray(bn) && bn.length >= 15){
      const R = bn.filter(r => Array.isArray(r) && +r[0] + TF1 <= now), last = R.slice(-5), base = R.slice(-25, -5);
      const av = base.reduce((p, r) => p + +r[5], 0) / (base.length || 1), lv = last.reduce((p, r) => p + +r[5], 0) / (last.length || 1);
      if(av > 0){ ratio = lv / av; dir = Math.sign(last.reduce((p, r) => p + (+r[4] - +r[1]), 0)); how = 'Binance 1m volume'; vb = {v: R.slice(-14).map(r => +r[5]), avg: av} }
    }
    if(ratio == null && c1.length >= 25){
      const last = c1.slice(-5), base = c1.slice(-25, -5), rg = b => b.h - b.l;
      const av = base.reduce((p, b) => p + rg(b), 0) / base.length, lv = last.reduce((p, b) => p + rg(b), 0) / last.length;
      if(av > 0){ ratio = lv / av; dir = Math.sign(last.reduce((p, b) => p + (b.c - b.o), 0)); how = '1-min candle का फैलाव (volume नहीं)'; vb = {v: c1.slice(-14).map(rg), avg: av} }
    }
    const v = ratio != null && ratio >= 1.2 && dir ? (dir > 0 ? 'BUY' : 'SELL') : '—';
    put('vol', {v, vt: v, conf: v === '—' ? 0 : pct(45 + (ratio - 1) * 40), ratio: ratio != null ? r1(ratio) : null, vb,
      t: ratio == null ? 'Volume data नहीं मिला' : `पिछले 5 मिनट ${r1(ratio)} गुना (20 मिनट के औसत से)${v === '—' ? ', कोई ख़ास ज़ोर नहीं' : ', ' + (v === 'BUY' ? 'हरी' : 'लाल') + ' candle पर ज़ोर'} · ${how}।`,
      key: ratio != null ? r1(ratio) + '× volume' : '—', src: how.startsWith('Binance') ? 'Binance' : feedName}) }

  /* 09 Market Regime — 5m ADX 14 */
  { const X = c5.length > 40 ? adx(c5.slice(-150), 14) : null, ax = X ? Math.round(X.adx) : null;
    const g = ax == null ? '—' : ax >= 25 ? 'TREND' : ax >= 20 ? 'हल्का TREND' : 'RANGE';
    put('reg', {v: 'CTX', vt: g, conf: ax == null ? 0 : pct(ax * 2.5), adx: ax,
      t: ax == null ? 'ADX के लिए candles कम' : g === 'RANGE' ? `ADX ${ax}: बाज़ार इधर-उधर (range) — MARKET की जगह LIMIT बेहतर।` : `ADX ${ax}: बाज़ार ${g === 'TREND' ? 'साफ़ trend' : 'हल्के trend'} में — Trend और Volume का वोट भरोसेमंद।`,
      key: ax == null ? 'ADX —' : 'ADX ' + ax}) }

  /* 10 Record Auditor — isi app ka 🏛 record (banaya hua kuch nahi) */
  { const R = rec || {n: 0, win: 0, sum: 0};
    put('rec', {v: 'INFO', vt: R.n ? Math.round(R.win / R.n * 100) + '%' : 'नया', conf: R.n ? Math.round(R.win / R.n * 100) : 0, n: R.n, win: R.win,
      t: R.n ? `🏛 Council के ${R.n} बंद order: ${R.win} जीते, कुल ${R.sum >= 0 ? '+' : '−'}$${Math.abs(R.sum).toFixed(2)}${R.ok && R.ok.n ? ` · पक्के ${R.ok.n} में ${R.ok.win} जीते` : ''}${R.n < 30 ? ' · 30 से कम, अभी भरोसा मत करें' : ''}।` : 'अभी कोई बंद order नहीं — record बनने दें (30 order तक भरोसा मत करें)।',
      key: R.n ? `${R.win}/${R.n}` : '0', src: 'इस phone का record'}) }

  /* ---- v1.1.13 5 group (sub-agent) ---- */
  const X = extraSubs({c5, c1, c1h, px, A5, now}), GV = groupVotes(A, X);
  /* ---- Chief AI ---- */
  const voters = COUNCIL.filter(a => a.role === 'vote').map(a => a.k);
  const buy = voters.filter(k => A[k].v === 'BUY'), sell = voters.filter(k => A[k].v === 'SELL');
  const bw = buy.reduce((p, k) => p + A[k].conf, 0), sw = sell.reduce((p, k) => p + A[k].conf, 0);
  let dir, tie, n, against, score;
  if(grp){
    const gb = GV.filter(g => g.s > 0).length, gs = GV.filter(g => g.s < 0).length, gt = k => (GV.find(g => g.k === k) || {}).v;
    dir = gb > gs ? 'BUY' : gs > gb ? 'SELL' : (gt('g3') !== '—' ? gt('g3') : gt('g2') !== '—' ? gt('g2') : A.trend.v !== '—' ? A.trend.v : p5 && p5.dir ? p5.dir : (bw >= sw ? 'BUY' : 'SELL'));
    tie = gb === gs; n = dir === 'BUY' ? gb : gs; against = dir === 'BUY' ? gs : gb;
    score = Math.max(0, Math.min(100, Math.round((n - against) / GROUPS.length * 100)));
  } else {
    dir = buy.length > sell.length ? 'BUY' : sell.length > buy.length ? 'SELL' : (A.trend.v !== '—' ? A.trend.v : p5 && p5.dir ? p5.dir : (bw >= sw ? 'BUY' : 'SELL'));
    tie = buy.length === sell.length; n = dir === 'BUY' ? buy.length : sell.length; against = dir === 'BUY' ? sell.length : buy.length;
    /* v1.1.4 (user photo 26-27 Dec: 1 ya 3 vote par bhi Score 100): ab sabhi 6 voter se — disha wale ka confidence jod, ulte ka ghata, 6 × 100 me se */
    score = Math.max(0, Math.min(100, Math.round(((dir === 'BUY' ? bw : sw) - (dir === 'BUY' ? sw : bw)) / (voters.length * 100) * 100)));
  }
  const why = [];
  /* v1.1.1: bazaar band / data nahi = saaf wajah pehle (laptop photo 25 Dec) */
  if(mkt && mkt.closed) why.push(mkt.why);
  if(nodata) why.push('Data नहीं: ' + nodata);
  else if(!p5) why.push('5m candles नहीं मिलीं');
  if(news.locked) why.push('News lock का समय');
  if(p5 && !news.locked && late) why.push('5m candle बंद हो गई');
  const go = !why.length;
  const weak = [];
  if(grp){
    if(tie) weak.push(`ग्रुप बराबर (${n} BUY · ${against} SELL) — दिशा बड़े timeframe / चाल से`);
    else if(n < GRP_STRONG || against) weak.push(`5 में से ${n} ग्रुप ${dir} के साथ${against ? `, ${against} उल्टा` : ''} (पक्का = 3+ साथ और कोई उल्टा नहीं)`);
  }
  else if(tie) weak.push(`वोट बराबर (${buy.length} BUY · ${sell.length} SELL) — दिशा Trend Navigator से`);
  else if(n < CO_STRONG) weak.push(`6 में से ${n} ${dir} के साथ (पक्का ${CO_STRONG} से)`);
  if(spBad) weak.push('spread ज़्यादा');
  if(hot) weak.push('अभी बहुत बड़ी candle');
  const strong = !weak.length;
  /* order type: brain5 jaisa — x = is 5m candle me disha ki taraf chaal (ATR me) */
  let type = null, entry = null, ty = '';
  if(go){
    const sg = sgn(dir), x = sg * ((p5 && p5.mvA) || 0), c3 = c1.slice(-3), tk = Math.pow(10, -d), rng = A.reg.vt === 'RANGE';
    const lim = strong ? (x > 1 || (rng && x > 0.5)) : x > 0.5, stp = strong ? x < 0.25 : !lim;
    if(lim){ type = 'LIMIT'; entry = px - sg * 0.35 * A5; ty = `भाव इस candle में ${r1(x)} ATR भाग चुका · थोड़ा वापस आने पर entry` }
    else if(stp && c3.length){
      const lvl = sg > 0 ? Math.max(...c3.map(b => b.h)) : Math.min(...c3.map(b => b.l)), e = lvl + sg * Math.max(0.05 * A5, tk * 2);
      if(sg * (e - px) > Math.max(0.05 * A5, tk * 3)){ type = 'STOP'; entry = e; ty = `चाल अभी शुरू नहीं हुई · पिछली 3 मिनट का ${sg > 0 ? 'high' : 'low'} ${fx(lvl)} टूटने पर entry` }
    }
    if(!type && !strong){ type = 'LIMIT'; entry = px - sg * 0.35 * A5; ty = 'कमज़ोर फ़ैसला · थोड़ा वापस आने पर entry' }
    if(!type){ type = 'MARKET'; entry = px; ty = 'चाल चल रही है और ज़्यादा खिंची नहीं · अभी के भाव पर' }
  }
  const say = k => A[k] && A[k].v === dir;
  const reasons = [];
  if(go){
    const SN = {trend: 'Trend', pa: 'Price Action', mom: 'Momentum', of: 'Order Flow', sm: 'Smart Money', vol: 'Volume'};
    const sup = grp ? GV.filter(g => g.v === dir).map(g => g.name) : voters.filter(say).map(k => SN[k]);
    const opp = grp ? GV.filter(g => g.v === (dir === 'BUY' ? 'SELL' : 'BUY')).map(g => g.name) : voters.filter(k => A[k].v === (dir === 'BUY' ? 'SELL' : 'BUY')).map(k => COUNCIL.find(a => a.k === k).name);
    reasons.push(sup.length ? `${sup.join(', ')} — ${sup.length} ${grp ? 'ग्रुप' : 'agent'} ${dir === 'BUY' ? 'ऊपर' : 'नीचे'} की ओर।` : `कोई ${grp ? 'ग्रुप' : 'agent'} साफ़ दिशा में नहीं — सिर्फ़ ${grp ? 'बड़े timeframe / चाल' : 'Trend'} से दिशा।`);
    reasons.push(`${A.news.v === 'OK' ? 'News साफ़' : A.news.v === 'WARN' ? 'News calendar नहीं मिला' : 'News lock'}, ${spBad ? 'spread ज़्यादा' : spv != null ? 'spread ठीक' : 'spread पता नहीं'}, बाज़ार ${A.reg.vt === '—' ? '?' : A.reg.vt}।`);
    if(opp.length) reasons.push(`${opp.join(', ')} उल्टा — ${A.sm.v !== dir && A.sm.lv ? `${dir === 'BUY' ? 'ऊपर ' + fx(A.sm.lv.R) : 'नीचे ' + fx(A.sm.lv.S)} पर नज़र रखें` : 'सावधान रहें'}।`);
  }
  const wrongLv = go ? (dir === 'BUY' ? Math.min(...c5.slice(-3).map(b => b.l)) : Math.max(...c5.slice(-3).map(b => b.h))) : null;
  const wrong = go && isFinite(wrongLv) ? `5m candle ${fx(wrongLv)} के ${dir === 'BUY' ? 'नीचे' : 'ऊपर'} बंद हुई तो यह फ़ैसला रद्द (पिछली 3 candle का ${dir === 'BUY' ? 'low' : 'high'})।` : '';
  const s = sgn(dir), final = go ? dir : 'WAIT';
  const lv = go ? {entry: +(+entry).toFixed(d), lockAt: +(entry + s * TRAIL_START / per).toFixed(d), lock: +(entry + s * TGT_USD / per).toFixed(d),
    step: +(TRAIL_STEP / per).toFixed(d + 1), hedge: +(entry - s * LOCK_USD / per).toFixed(d), exp: type === 'MARKET' ? until : now + PEND_MIN * 60e3} : null;
  const gates = [
    {k: 'team', ok: grp ? n >= GRP_STRONG && !against && !tie : n >= CO_STRONG && !tie, t: grp ? `ग्रुप ${n}/5 ${dir}` : `टीम ${n}/6 ${dir}`},
    {k: 'news', ok: !news.locked, t: A.news.vt === 'साफ़' ? 'News साफ़' : A.news.vt === 'रुको' ? 'News lock' : 'News ?'},
    {k: 'sp', ok: !spBad, info: true, t: spv != null ? `Spread ${fx(spv)}${spBad ? ' ज़्यादा' : ''}` : 'Spread पता नहीं'},
    {k: 'reg', ok: true, info: true, t: 'बाज़ार ' + A.reg.vt}];
  return {v: CO_VERSION, kind: 'council', at: now, sym, closed: !!(mkt && mkt.closed), mkt: mkt && mkt.closed ? mkt.kind : '', nodata: nodata || '',
    big: mkt && mkt.closed ? (mkt.kind === 'stale' ? 'Data रुका' : 'बाज़ार बंद') : nodata ? 'Data नहीं' : '', sub: mkt && mkt.closed ? mkt.tag : nodata ? 'नीचे देखें: keys कैसे डालें' : '', final, type: go ? type : null, ty, q: go ? (strong ? 'ok' : 'weak') : '', weak, dir,
    waitMin: go ? 0 : 1, why, gates, levels: lv, sp, until, votes: grp ? {buy: dir === 'BUY' ? n : against, sell: dir === 'SELL' ? n : against} : {buy: buy.length, sell: sell.length}, n4: n, n6: n, team: n, against, score, conf: score,
    even: tie, reasons, wrong, px, mode: grp ? 'group' : 'six', groups: GV, xsub: X,
    agents: COUNCIL.map(a => Object.assign({}, a, A[a.k], {vote: a.role === 'vote', opp: a.role === 'vote' && go && (A[a.k].v === 'BUY' || A[a.k].v === 'SELL') && A[a.k].v !== dir}))};
}
