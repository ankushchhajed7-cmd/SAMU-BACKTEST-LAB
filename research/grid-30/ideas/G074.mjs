import { resample, atr, sma, highest } from '../engine.mjs';
import { OTH, daily, fresh, units, ladder } from '../kit.mjs';
// Naya: SL profit se nahi, SAMAY se kasta hai. Roz ek check; pichhle check ke baad naya high nahi bana to SL 'step' ATR aur paas. Naya high bane to ginti zero (SL peeche kabhi nahi jaata).
export default {
  id: 'G074', day: 11, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $100)', name: 'Ticking Clock Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'हर trend grid की एक ही बीमारी है: 2021 जैसे सपाट बाज़ार में trade हफ़्तों तक अटका रहता है और आख़िर में दूर वाला SL लगता है। यहाँ SL के साथ एक घड़ी बँधी है। जिस दिन gold नया high न बनाए, उस दिन SL थोड़ा पास आ जाता है। Trend ज़िंदा हो तो घड़ी रोज़ शून्य होती रहती है, trend मर जाए तो 8 दिन में हम छोटे loss या छोटे profit पर बाहर।',
  plan: {
    'शुरुआत': 'H4 candle 60 candle (करीब 10 दिन) के सबसे ऊँचे बंद भाव पर बंद हो, और D1 100 दिन के औसत से ऊपर → BUY। SELL नहीं (पिछले कई ideas में SELL घाटे में रहा)',
    'Gap': '0.75 D1 ATR profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $100 ÷ SL की दूरी, 0.01 से 0.05',
    'घड़ी (नया)': 'रोज़ 07:00 UTC (12:30 IST) पर देखो: कल से अब तक नया high बना? नहीं → SL की दूरी 0.25 ATR कम। बना → दूरी फिर 2.5 ATR, पर SL नीचे कभी नहीं जाता। सबसे पास 0.5 ATR',
    'Profit': 'कोई TP नहीं; चलता SL ही बाहर निकालता है',
    'Loss की हद': 'पहला SL 2.5 D1 ATR, पर 0.01 lot पर $150 से दूर कभी नहीं (यह 1 ATR से छोटा पड़े तो छुट्टी)। तीनों level भरकर सीधा पलटे तो पूरी basket में करीब $210, lot गोल होने से $315 तक (gap छोड़कर)' },
  sabak: '6/6 पास, पर कमज़ोर पास। घड़ी ने थोड़ा काम किया: बिना घड़ी 2021 में −$448 और DD $1,202, घड़ी के साथ −$196 और $1,021; पर कुल profit भी $7,065 से घटकर $6,366 रहा। 2021 और 2022 दोनों घाटे में। सबसे बड़ी 5 basket हटा दें तो सिर्फ़ +$586 बचता है (अकेले जनवरी 2026 की एक basket +$2,506)। G065 वाला SL, जो profit बढ़ने पर कसता है, इससे बेहतर है (profit ÷ DD 1.69, यहाँ 1.14)।',
  params: { look: 60, n: 100, w: 2.5, step: 0.25, min: 0.5, g: 0.75, risk: 100, cap: 150, levels: 3 }, vary: ['look', 'n', 'w', 'step', 'min', 'g', 'risk'],
  make(P) { let D, A, M, Q, HI, isNew = false; const nw = fresh(), go = daily(7); return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); Q = resample(x.B, 240); HI = highest(Q.c, Math.round(P.look)); },
    tick(x) { isNew = nw(Q.last(x.t)); }, // trade khula ho tab bhi candle gino, warna SL ke turant baad purani candle par dobara entry ho jaati thi (bug, 2 baar: 24 Feb 2022, 4 Dec 2023)
    hold(x, st) { if (!go(x.t)) return; if (st.mark !== undefined) st.stale = st.best > st.mark ? 0 : (st.stale || 0) + 1; st.mark = st.best; st.trail = Math.min(st.w, Math.max(P.min, P.w - P.step * (st.stale || 0)) * st.a); },
    sig(x) { if (!isNew) return null; const k = Q.last(x.t), d = D.last(x.t); if (isNaN(M[d] ?? NaN) || isNaN(HI[k] ?? NaN) || !(Q.c[k] >= HI[k] && D.c[d] > M[d])) return null;
      const a = A[d], w = Math.min(P.w * a, P.cap / x.S.uv); if (w < a) return null; return { side: 1, w, g: P.g * a, n: P.levels, trail: w, a, u: units(P.risk, w, x.S.uv) }; } }); },
};
