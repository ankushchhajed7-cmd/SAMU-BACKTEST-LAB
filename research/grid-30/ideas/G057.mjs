import { resample, atr, highest, lowest } from '../engine.mjs';
import { OTH, units, fresh, ladder } from '../kit.mjs';
export default {
  id: 'G057', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $45)', name: 'Cloud Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'Ichimoku का बादल एक साथ तीन सवाल पूछता है: भाव बादल के बाहर है? तेज़ लाइन धीमी के आगे है? भाव 26 candle पहले से आगे है? तीनों "हाँ" हों तो सीढ़ी, और धीमी लाइन टूटते ही सब बाहर।',
  plan: {
    'शुरुआत': 'H4 बंद भाव बादल के ऊपर, Tenkan (9) Kijun (26) से ऊपर, और भाव 26 candle पहले से ऊपर → BUY। तीनों उल्टे → SELL',
    'Gap': '1 H4 ATR profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 4 level; lot = $45 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'H4 candle Kijun के पार बंद हो → सब बंद',
    'Loss की हद': 'SL 2.5 H4 ATR; हर नए level पर सबका SL आगे' },
  sabak: '5/6 और कमाई बड़ी (+$7,369), दोनों हिस्से और हर आस-पास की setting भी profit में। पर DD $3,264 बहुत बड़ा है और सिर्फ़ 19% basket जीतती हैं। Ichimoku का signal काम करता है, lot और SL बाँधना बाक़ी है।',
  params: { a: 9, b: 26, c: 52, w: 2.5, g: 1, risk: 45, levels: 4 }, vary: ['a', 'b', 'c', 'w', 'g', 'risk'],
  make(P) { let Q, A4, T, J, S2, isNew = false; const nw = fresh(), mid = (n) => { const h = highest(Q.h, n), l = lowest(Q.l, n); return h.map((v, i) => (v + l[i]) / 2); }; return ladder({
    init(x) { Q = resample(x.B, 240); A4 = atr(Q, 14); T = mid(Math.round(P.a)); J = mid(Math.round(P.b)); S2 = mid(Math.round(P.c)); },
    tick(x) { isNew = nw(Q.last(x.t)); },
    hold(x, st) { const k = Q.last(x.t); if (isNew && st.side * (Q.c[k] - J[k]) < 0) x.closeAll('trend'); },
    sig(x) { if (!isNew) return null; const k = Q.last(x.t), z = k - Math.round(P.b); if (z < 0 || isNaN(S2[z])) return null; const c = Q.c[k], a = (T[z] + J[z]) / 2, b = S2[z]; const s = c > Math.max(a, b) && T[k] > J[k] && c > Q.c[z] && c > J[k] ? 1 : c < Math.min(a, b) && T[k] < J[k] && c < Q.c[z] && c < J[k] ? -1 : 0; if (!s) return null;
      return { side: s, w: P.w * A4[k], g: P.g * A4[k], n: P.levels, u: units(P.risk, P.w * A4[k], x.S.uv) }; } }); },
};
