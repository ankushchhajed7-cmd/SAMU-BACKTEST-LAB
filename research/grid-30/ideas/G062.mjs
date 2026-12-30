import { resample, atr } from '../engine.mjs';
import { OTH, dailyBuy } from '../kit.mjs';
export default {
  id: 'G062', day: 8, khep: 2, name: 'Storm Shelter Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'Gold के बड़े DD अक्सर तूफ़ानी हफ़्तों में बनते हैं। तो trend की सीढ़ी सिर्फ़ शांत मौसम में चढ़ो। हलचल अचानक बढ़े तो नया trade बंद, और बहुत बढ़े तो सब समेटकर घर।',
  plan: {
    'शुरुआत': 'रोज़ 07:00 UTC (12:30 IST): भाव 40 दिन पहले से ऊपर, और 5 दिन की हलचल 50 दिन की आम हलचल के 1.2 गुना से कम → 0.01 BUY। SELL नहीं',
    'Gap': 'रोज़ 1 नया trade, सिर्फ़ profit में और शांत मौसम में',
    'Lot / Level': 'हर trade 0.01, कुल level = $100 ÷ D1 ATR, 8 तक',
    'तूफ़ान': '5 दिन की हलचल 1.6 गुना से ऊपर → सब बंद, चाहे profit हो या loss',
    'Profit': 'कोई TP नहीं; SL रोज़ आगे खिसकता है',
    'Loss की हद': 'सबका SL = सबसे अच्छा भाव − 2.5 D1 ATR। SL लगे तो 5 दिन छुट्टी' },
  sabak: '6/6 पास (+$4,677, DD $871), पर idea की सोच ग़लत निकली: मौसम वाला filter हटा दें तो नतीजा लगभग वही या थोड़ा बेहतर है (+$4,839, DD $862)। यानी कमाई 40 दिन के trend और सीढ़ी की है। सबसे बड़ी 5 basket हटा दें तो पूरा profit ख़त्म (−$183)।',
  params: { mom: 40, calm: 1.2, storm: 1.6, trail: 2.5, risk: 100, maxU: 8, cool: 5 }, vary: ['mom', 'calm', 'storm', 'trail', 'risk'],
  make(P) { let D, A, F, S; return dailyBuy({ cool: P.cool, init(x) { D = resample(x.B, 1440); A = atr(D, 14); F = atr(D, 5); S = atr(D, 50); },
    want(x) { const d = D.last(x.t), m = Math.round(P.mom); if (d < Math.max(50, m)) return undefined; const v = F[d] / S[d]; if (v > P.storm || D.c[d] <= D.c[d - m]) return null; return { u: Math.min(P.maxU, Math.round(P.risk / (A[d] * x.S.uv))), w: P.trail * A[d], wait: v >= P.calm }; } }); },
};
