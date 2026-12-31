import { resample, atr, sma, highest } from '../engine.mjs';
import { OTH, daily, units, ladder } from '../kit.mjs';
export default {
  id: 'G060', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $150)', name: 'Tightening Noose Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'शुरू में trade को साँस लेने की जगह दो, पर profit जितना बढ़े, SL उतना पास लाओ। छोटी चाल में जल्दी नहीं कटते, और बड़ी चाल का profit वापस कम जाता है।',
  plan: {
    'शुरुआत': 'रोज़ 07:00 UTC (12:30 IST): D1 बंद भाव 20 दिन का सबसे ऊँचा और 100 दिन के औसत से ऊपर → BUY। SELL नहीं',
    'Gap': '0.5 D1 ATR profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 4 level; lot = $150 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'चलता SL 3 ATR पीछे से शुरू; हर 1 ATR profit पर आधा ATR और पास, सबसे पास 1 ATR',
    'Loss की हद': 'पहला SL 3 D1 ATR, यानी करीब $150' },
  sabak: '6/6 और profit ÷ DD अब तक का सबसे अच्छा (1.53): +$9,387, DD $1,116। पास आता SL सच में काम आया: SL हमेशा 3 ATR रखते तो 2021–23 में −$460 और DD $1,673 होता। सबसे बड़ी 5 basket हटा दें तब भी +$3,017। सावधानी: सिर्फ़ 46 basket, एक चौथाई कमाई जनवरी 2026 की एक ही basket से (+$2,426), 2021 में −$293, और फ़रवरी से जून 2026 तक एक भी trade नहीं: फ़रवरी अंत और मार्च की शुरुआत के 2 signal पर 0.01 भी बड़ा पड़ा, उसके बाद signal ही नहीं आया।',
  params: { look: 20, n: 100, w: 3, tight: 0.5, min: 1, g: 0.5, risk: 150, levels: 4 }, vary: ['look', 'n', 'w', 'tight', 'g', 'risk'],
  make(P) { let D, A, M, HI; const go = daily(7); return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); HI = highest(D.c, Math.round(P.look)); },
    hold(x, st) { st.trail = Math.max(P.min, P.w - P.tight * Math.max(0, Math.floor((st.best - st.e) / st.a))) * st.a; },
    sig(x) { if (!go(x.t)) return null; const d = D.last(x.t); if (isNaN(M[d] ?? NaN) || !(D.c[d] >= HI[d] && D.c[d] > M[d])) return null; return { side: 1, a: A[d], w: P.w * A[d], trail: P.w * A[d], g: P.g * A[d], n: P.levels, u: units(P.risk, P.w * A[d], x.S.uv) }; } }); },
};
