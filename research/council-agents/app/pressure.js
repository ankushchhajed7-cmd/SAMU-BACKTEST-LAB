/* SAMU FX PRIME v1.0.3 — ⚡ 5 MIN DABAAV (user, 16 Dec 2026): ANALYSIS ka pehla diagnosis — abhi ki 5 min candle par BUY sahi ya SELL, + confidence.
   Pure logic (tests/pressure.test.mjs). 4 hisse, har ek -1 (SELL) .. +1 (BUY):
     a) chal rahi 5m candle open se ab tak (gold: asli table data/scalp-prob.json — Exness gold M1, 19,944 candle; baaki: ATR ke hisaab se)   wazan 0.35
     b) pichhli 10 band 1-min candle ka dabaav: (close − open) ka jod / range ka jod                                                         wazan 0.30
     c) pichhli 3 band 5m candle: hari / laal (nayi ko zyada wazan)                                                                           wazan 0.15
     d) 5m EMA20: bhaav upar / neeche + EMA ki dhalaan                                                                                       wazan 0.20
   Confidence = 50 + 50 × |jod| (50–95). Sach: purane SCALP record me 5m candle ke rang ke baad aage ki chaal ~50% rahi — ye sirf abhi ka dabaav hai. */
export const P5_VERSION = '1.0.0';
const TF5 = 300e3, TF1 = 60e3;
const cl = (v, a, b) => Math.max(a, Math.min(b, v));
const r1 = v => Math.round(v * 10) / 10;
function ema(v, n){ const k = 2 / (n + 1); let e = v[0]; return v.map(x => (e = x * k + e * (1 - k))) }
function atr(b, n = 14){ if(b.length < 2) return 0; const tr = b.slice(1).map((x, i) => Math.max(x.h - x.l, Math.abs(x.h - b[i].c), Math.abs(x.l - b[i].c))); const s = tr.slice(-n); return s.reduce((p, x) => p + x, 0) / s.length }
const bucketOf = (mv, B) => { const a = Math.abs(mv); for(let i = 0; i < B.length - 1; i++) if(a < B[i + 1]) return i; return B.length - 1 };

/* b1 = 1-min candles (band + chal rahi), b5 = 5-min candles (band + chal rahi), live = abhi ka bhaav, T = scalp-prob table (sirf gold) */
export function pressure5({b1 = [], b5 = [], live = 0, now = Date.now(), sym = '', T = null}){
  const c5 = b5.filter(b => b.t + TF5 <= now), c1 = b1.filter(b => b.t + TF1 <= now);
  if(c5.length < 25) throw new Error('5 min की candles कम हैं');
  const cur = b5.find(b => b.t + TF5 > now && b.t <= now) || null;
  const px = live > 0 ? live : (b1.length ? b1[b1.length - 1].c : c5[c5.length - 1].c);
  const A = atr(c5) || Math.abs(px) * 0.0005;
  const open = cur ? cur.o : c5[c5.length - 1].c, mv = px - open, m = cur ? Math.floor((now - cur.t) / 60e3) : 0;
  const parts = [];
  /* a) chal rahi candle */
  let a = 0, tab = null;
  if(T && sym === 'XAU/USD' && m >= 1 && mv && T.tab && T.tab[Math.min(4, m)]){
    const B = [...(T.buckets || [0, 0.3, 1, 2, 4]), Infinity], row = T.tab[Math.min(4, m)][bucketOf(mv, B)];
    if(row && row.n){ const same = row.same / row.n; a = (mv > 0 ? 1 : -1) * cl((same - 0.5) * 2, 0, 1); tab = {m: Math.min(4, m), n: row.n, pct: r1(same * 100)} }
  }
  if(!tab) a = cl(Math.tanh(mv / (0.3 * A)), -1, 1) * (m >= 1 ? 1 : 0.5);
  parts.push({k: 'cur', n: 'चल रही 5m candle', v: a, w: 0.35, t: tab ? `${tab.m} मिनट बीते, ${mv > 0 ? 'ऊपर' : 'नीचे'} ${r1(Math.abs(mv) / (A || 1))} ATR · असली table: ${tab.pct}% इसी रंग में बंद (${tab.n} candle)` : `${m} मिनट बीते, open से ${mv >= 0 ? 'ऊपर' : 'नीचे'} ${r1(Math.abs(mv) / (A || 1))} ATR`});
  /* b) 1-min dabaav */
  const L = c1.slice(-10); let body = 0, rng = 0;
  L.forEach(x => { body += x.c - x.o; rng += Math.max(x.h - x.l, 1e-12) });
  const b = L.length ? cl(body / rng * 2, -1, 1) : 0;
  const up = L.filter(x => x.c > x.o).length, dn = L.filter(x => x.c < x.o).length;
  parts.push({k: 'm1', n: '1-min दबाव (10 candle)', v: b, w: 0.30, t: L.length ? `${up} हरी · ${dn} लाल` : '1-min data नहीं'});
  /* c) pichhli 3 band 5m candle */
  const l3 = c5.slice(-3), c = l3.reduce((p, x, i) => p + Math.sign(x.c - x.o) * (i + 1), 0) / 6;
  parts.push({k: 'l3', n: 'पिछली 3 candle (5m)', v: c, w: 0.15, t: l3.map(x => x.c > x.o ? '🟢' : x.c < x.o ? '🔴' : '⚪').join(' ')});
  /* d) EMA20 */
  const E = ema(c5.map(x => x.c), 20), e = E[E.length - 1], e0 = E[E.length - 4];
  const d = cl(((px - e) / A) * 0.5 + Math.sign(e - e0) * 0.5, -1, 1);
  parts.push({k: 'ema', n: '5m EMA20', v: d, w: 0.20, t: `भाव EMA के ${px >= e ? 'ऊपर' : 'नीचे'}, EMA ${e > e0 ? 'चढ़' : e < e0 ? 'उतर' : 'सीधी'} रही`});
  const S = parts.reduce((p, x) => p + x.v * x.w, 0);
  const dir = S > 0 ? 'BUY' : S < 0 ? 'SELL' : (d >= 0 ? 'BUY' : 'SELL');
  const conf = Math.round(cl(50 + 50 * Math.abs(S), 50, 95));
  parts.forEach(x => { x.v = Math.round(x.v * 100) / 100 });
  const out = {dir, conf, score: Math.round(S * 100) / 100, m, parts, even: Math.abs(S) < 0.1, tab: !!tab,
    t0: cur ? cur.t : Math.floor(now / TF5) * TF5, el: cur ? now - cur.t : 0, mvA: Math.round(mv / (A || 1) * 100) / 100, atr: A, px};
  out.ready = readiness(out);
  out.of = orderFlow({b1, t0: out.t0, open, live: px, now, atr: A});
  out.rsi = rsiInfo(rsi(c5.map(x => x.c)), out.dir);   /* v1.0.25: 6th confirmation, alag line (confidence / wazan par asar nahi) */
  return out;
}

/* v1.0.25 (user 21 Dec 2026: "RSI जोड़ो"): 📈 5m RSI(14) — 6th confirmation, card par alag line.
   SIRF BAND 5m candles (chal rahi candle nahi) — taaki candle ke beech value na uchhle; Wilder smoothing (MT5 / TradingView jaisa).
   Niyam: BUY ke saath tab jab 50 ≤ RSI ≤ 70, SELL ke saath tab jab 30 ≤ RSI ≤ 50. 70 se upar = bahut chadh chuka (BUY nahi),
   30 se neeche = bahut gir chuka (SELL nahi). Confidence / 4 hisson ke wazan nahi badle — ye alag gate hai. */
export const RSI_N = 14, RSI_HI = 70, RSI_LO = 30, RSI_MID = 50;
export function rsi(cl, n = RSI_N){
  if(!Array.isArray(cl) || cl.length < n + 1) return null;
  let g = 0, l = 0;
  for(let i = 1; i <= n; i++){ const d = cl[i] - cl[i - 1]; if(d > 0) g += d; else l -= d }
  g /= n; l /= n;
  for(let i = n + 1; i < cl.length; i++){ const d = cl[i] - cl[i - 1]; g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n }
  if(l === 0) return g === 0 ? 50 : 100;
  return Math.round((100 - 100 / (1 + g / l)) * 10) / 10;
}
/* RSI kis disha ke saath? dir = 'BUY' | 'SELL' */
export const rsiOk = (v, dir) => v != null && (dir === 'BUY' ? v >= RSI_MID && v <= RSI_HI : dir === 'SELL' ? v >= RSI_LO && v <= RSI_MID : false);
/* zone: BUY (50–70) / SELL (30–50) / HIGH (70+) / LOW (30-) / '' (data nahi). Theek 50 = dono ke saath, zone BUY/SELL dir ke hisaab se */
export function rsiInfo(v, dir){
  if(v == null) return {v: null, zone: '', ok: false, t: 'RSI के लिए candles कम'};
  const zone = v > RSI_HI ? 'HIGH' : v < RSI_LO ? 'LOW' : v === RSI_MID ? (dir === 'SELL' ? 'SELL' : 'BUY') : v > RSI_MID ? 'BUY' : 'SELL';
  const t = zone === 'HIGH' ? 'बहुत चढ़ चुका (70 से ऊपर)' : zone === 'LOW' ? 'बहुत गिर चुका (30 से नीचे)'
    : zone === 'BUY' ? 'BUY की तरफ़ (50–70)' : 'SELL की तरफ़ (30–50)';
  return {v, zone, ok: rsiOk(v, dir), t};
}
/* ek line (card) */
export const rsiLine = r => !r || r.v == null ? '⚪ RSI (5m): data कम' : `${r.zone === 'BUY' ? '🟢' : r.zone === 'SELL' ? '🔴' : '⚠'} RSI (5m) ${r.v}: ${r.t} · ${r.ok ? '✓ साथ' : '✗ साथ नहीं'}`;

/* v1.0.25: 6 confirmation ki ginti kisi disha ke liye — 4 hisse (v > 0.05 = BUY, < −0.05 = SELL, card jaisa) + order flow line + RSI.
   p = pressure5() ka nateeja (addRealFlow ke baad), dir = jis disha ke liye ginna hai (default 5m ki apni disha).
   -> {n, of: 6, all (6/6), n5 (purana 5 wala niyam: 4 hisse + order flow), ofOk, rsiOk, dir} */
export function sixCount(p, dir){
  if(!p) return null;
  const D = dir || p.dir, sd = v => v > 0.05 ? 'BUY' : v < -0.05 ? 'SELL' : '–';
  const parts = (p.parts || []).filter(x => sd(x.v) === D).length;
  const ofOk = !!(p.of && p.of.side === D), rOk = !!(p.rsi && rsiOk(p.rsi.v, D));
  const n5 = parts + (ofOk ? 1 : 0), n = n5 + (rOk ? 1 : 0);
  return {n, of: 6, all: n === 6 && !(dir == null && p.even), n5, ofOk, rsiOk: rOk, dir: D};
}

/* v1.0.19 (user 18 Dec 2026): 🟢/🔴 ORDER FLOW ki ek line — "Order flow: BUY ज़्यादा / SELL ज़्यादा / बराबर", baaki jaanch andar.
   SACH: Exness MT5 (CFD) me asli buyer/seller (aggressor) ginti nahi hoti — sirf bhaav. Isliye ye ANDAAZA hai:
     1) chal rahi 5m candle ki har 1-min candle (bann rahi wali live bhaav ke saath): close kahan band hua high-low ke beech
        delta_i = (2c − h − l) / (h − l)  (−1 = sab neeche, +1 = sab upar; lambi neeche wick = kharidaar aaye)
        wazan = tick volume (feed me ho to) warna candle ki range (gatividhi ka andaaza). 2 se kam candle -> pichhli 1-min bhi.
        D = Σ wazan·delta / Σ wazan  ->  kharidaar % = 50 + 50·D
     2) bhaav ne saath diya? (absorption jaanch) 5m open se ab tak chaal ATR me. Dabaav BUY par bhaav upar nahi gaya (< 0.05 ATR)
        = koi bada seller sokh raha hai -> BUY nahi, बराबर. SELL ulta.
   BUY / SELL tabhi jab dono saath hon, warna बराबर. -> {side, buy, d, mv, n, absorb, w, why} */
export const OF_MIN = 0.15, OF_MOVE = 0.05;
export function orderFlow({b1 = [], t0 = 0, open = 0, live = 0, now = Date.now(), atr = 0}){
  let L = b1.filter(b => b.t >= t0 && b.t <= now);
  if(L.length < 2) L = b1.filter(b => b.t <= now).slice(-Math.max(2, L.length + 2));
  L = L.map((b, i) => { if(i === L.length - 1 && b.t + TF1 > now && live > 0) return {...b, c: live, h: Math.max(b.h, live), l: Math.min(b.l, live)}; return b });
  const useV = L.length > 0 && L.every(b => b.v > 0);
  let sw = 0, sd = 0;
  L.forEach(b => { const r = b.h - b.l; if(!(r > 0)) return; const w = useV ? b.v : r; sw += w; sd += w * (2 * b.c - b.h - b.l) / r });
  const d = sw > 0 ? cl(sd / sw, -1, 1) : 0, A = atr > 0 ? atr : Math.abs(live) * 0.0005 || 1;
  const mv = open && live ? (live - open) / A : 0;
  const raw = d >= OF_MIN ? 'BUY' : d <= -OF_MIN ? 'SELL' : 'EVEN';
  let side = raw, absorb = false, why = '';
  if(!sw) why = '1-min data नहीं';
  else if(raw === 'EVEN') why = 'दबाव साफ़ नहीं';
  else{
    const sgn = raw === 'BUY' ? 1 : -1;
    if(sgn * mv < OF_MOVE){ side = 'EVEN'; absorb = Math.abs(d) >= 0.3; why = absorb ? `${raw} दबाव पर भाव साथ नहीं (absorption)` : `${raw} हल्का, भाव साथ नहीं` }
    else why = `${raw} दबाव और भाव साथ`;
  }
  return {side, raw, buy: Math.round(50 + 50 * d), d: Math.round(d * 100) / 100, mv: Math.round(mv * 100) / 100, n: L.length, absorb, w: useV ? 'tick volume' : 'range', why};
}
/* v1.0.20 (user 18 Dec 2026: "हाँ, Binance जोड़ो"): ASLI taker data — Binance USD-M perpetual (XAUUSDT gold, CLUSDT WTI oil).
   Binance ki har 1-min kline me "taker buy base volume" hota hai = market order se KHARIDNE wala volume (asli aggressor). Bechne wala = volume − taker buy.
   Ye Binance ka apna market hai (CME / Exness nahi), par bhaav gold / WTI ke saath chalta hai. Free, bina account, public data.
   rows = Binance /fapi/v1/klines arrays [openTime, o, h, l, c, volume, closeTime, quoteVol, trades, takerBuyBase, ...] */
export const BN_SYM = {'XAU/USD': 'XAUUSDT', USOIL: 'CLUSDT', 'BTC/USD': 'BTCUSDT'};   /* v1.1.3: BTC = Binance BTCUSDT (asli taker data) */
export const OFR_MIN = 0.1;   /* kharidaar 55% se upar = BUY, 45% se neeche = SELL */
export function realFlow(rows, {t0 = 0, now = Date.now()} = {}){
  if(!Array.isArray(rows)) return null;
  let R = rows.filter(r => Array.isArray(r) && +r[0] >= t0 && +r[0] <= now);
  if(!R.length) R = rows.filter(r => Array.isArray(r) && +r[0] <= now).slice(-2);
  let vol = 0, buy = 0;
  R.forEach(r => { const v = +r[5], b = +r[9]; if(v > 0 && b >= 0 && b <= v){ vol += v; buy += b } });
  if(!(vol > 0)) return null;
  const d = 2 * buy / vol - 1;
  return {buy: Math.round(buy / vol * 100), d: Math.round(d * 100) / 100, vol: Math.round(vol * 1000) / 1000, n: R.length};
}
/* line = asli (Binance) ho to usse, warna andaaza. Absorption jaanch dono par wahi: dabaav ki taraf Exness bhaav 0.05 ATR bhi na chale = बराबर.
   est = orderFlow() ka nateeja, real = realFlow() (ya null). -> line object + dono alag (record ke liye) */
export function ofCombine(est, real, err = ''){
  if(!est) return null;
  if(!real) return {...est, src: 'est', est: est.side, estBuy: est.buy, real: '', realBuy: null, err};
  const raw = real.d >= OFR_MIN ? 'BUY' : real.d <= -OFR_MIN ? 'SELL' : 'EVEN';
  let side = raw, absorb = false, why;
  if(raw === 'EVEN') why = `Binance: खरीदार ${real.buy}%, साफ़ नहीं`;
  else if((raw === 'BUY' ? 1 : -1) * est.mv < OF_MOVE){ side = 'EVEN'; absorb = true; why = `Binance ${raw} ${real.buy}% पर भाव साथ नहीं (absorption)` }
  else why = `Binance ${raw} (खरीदार ${real.buy}%) और भाव साथ`;
  return {side, raw, buy: real.buy, d: real.d, mv: est.mv, n: real.n, absorb, w: 'binance taker', why, src: 'binance',
    est: est.side, estBuy: est.buy, real: side, realBuy: real.buy, err: ''};
}
/* ek line (user: sirf ek line) */
export const ofLine = o => !o ? '' : o.side === 'BUY' ? '🟢 Order flow: BUY ज़्यादा' : o.side === 'SELL' ? '🔴 Order flow: SELL ज़्यादा' : '⚪ Order flow: बराबर';

/* v1.0.8 (user 17 Dec 2026): 🎯 "trade लेने लायक %" — confidence se alag. Abhi entry ka samay kitna sahi hai:
   (a) candle ke andar samay: 2–3.5 minute = 100; shuru (0–1 min, candle nayi) aur aakhir (4+ min, $0.50 ke liye samay kam) = kam
   (b) chaal pehle hi kitni ho chuki: open se disha me 1 ATR tak = poora; usse zyada = utna kam (peeche bhaagna); ulti disha me = ×0.8
   barabar dabaav = 0. -> {pct, t, s, why} */
export function readiness(p){
  if(!p || p.even) return {pct: 0, t: 0, s: 0, why: 'दबाव बराबर — trade नहीं'};
  const e = Math.max(0, (p.el || 0) / 60e3);
  const t = e < 1 ? 0.55 + 0.25 * e : e < 2 ? 0.8 + 0.2 * (e - 1) : e <= 3.5 ? 1 : Math.max(0.6, 1 - 0.4 * (e - 3.5) / 1.5);
  const sg = p.dir === 'BUY' ? 1 : -1, x = sg * (p.mvA || 0);
  const s = x < 0 ? 0.8 : x <= 1 ? 1 : x <= 2 ? 1 - 0.15 * (x - 1) : Math.max(0.3, 0.85 - 0.2 * (x - 2));
  const pct = Math.round(100 * t * s);
  const why = [];
  if(e < 1) why.push('candle अभी नई');
  else if(e > 3.5) why.push(`${Math.floor(e)} मिनट बीते, समय कम`);
  else why.push('समय सही');
  if(x > 2) why.push(`चाल पहले ही ${Math.round(x * 10) / 10} ATR हो चुकी`);
  else if(x > 1) why.push(`चाल ${Math.round(x * 10) / 10} ATR, थोड़ी आगे`);
  else if(x < 0) why.push('candle अभी उल्टी तरफ़');
  return {pct, t: Math.round(t * 100) / 100, s: Math.round(s * 100) / 100, why: why.join(' · ')};
}
