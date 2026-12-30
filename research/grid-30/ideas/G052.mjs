import { resample, atr, sma, rsi } from '../engine.mjs';
import { OTH, DAY, daily, units } from '../kit.mjs';
export default {
  id: 'G052', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $75)', name: 'Short Dip Time Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'तेज़ी वाले बाज़ार में 1-3 दिन की तेज़ गिरावट अक्सर जल्दी भर जाती है। गिरावट के हर दिन 1 BUY, और भाव 5 दिन के औसत पर लौटते ही सब बेच दो। लंबा इंतज़ार नहीं।',
  plan: {
    'शुरुआत': 'रोज़ 07:00 UTC (12:30 IST): D1 100 दिन के औसत से ऊपर और RSI(2) 10 से नीचे → BUY। SELL नहीं',
    'Gap': 'समय से: अगले दिन भी RSI(2) 10 से नीचे → एक और',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $75 ÷ SL की दूरी, कभी नहीं बढ़ता। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'D1 5 दिन के औसत से ऊपर बंद हो → सब बंद। 8 दिन में न हो तो भी बंद',
    'Loss की हद': 'सबका एक SL: पहले trade से 2.5 D1 ATR नीचे' },
  sabak: '71% जीत, DD सिर्फ़ $200 और PF 3.41: कागज़ पर बहुत साफ़। पर साढ़े 5 साल में सिर्फ़ 28 basket और कुल +$775, 2021–23 में +$31। इतने कम trade से भरोसा नहीं बनता; साथी इंजन बन सकता है।',
  params: { n: 100, rs: 10, out: 5, sl: 2.5, life: 8, risk: 75 }, vary: ['n', 'rs', 'out', 'sl', 'life', 'risk'],
  make(P) { let D, A, M, R, X, sl = 0, u = 0, t0 = 0; const go = daily(7); return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); R = rsi(D.c, 2); X = sma(D.c, Math.round(P.out)); },
    onBar(x) { if (!go(x.t)) return; const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return; if (x.nPos && (D.c[d] > X[d] || x.t - t0 >= P.life * DAY)) { x.closeAll('back'); return; } if (!(D.c[d] > M[d] && R[d] < P.rs) || x.nPos >= 3) return;
      if (!x.nPos) { const w = P.sl * A[d]; u = units(P.risk, w, x.S.uv); sl = x.bid - w; t0 = x.t; } if (u && x.bid > sl) x.market(1, u, { sl }); } }; },
};
