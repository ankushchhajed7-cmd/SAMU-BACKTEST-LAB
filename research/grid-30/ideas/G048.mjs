import { resample, atr, sma } from '../engine.mjs';
import { OTH, H, DAY, wd, hr, dayNo, units, fresh, ladder } from '../kit.mjs';
export default {
  id: 'G048', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $20)', name: 'Average Bounce Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'दिन का औसत भाव बड़े खिलाड़ियों की लाइन है। Trend ऊपर हो और भाव उस लाइन को छूकर वापस ऊपर बंद हो → वहीं से BUY, क्योंकि SL बिल्कुल पास रखा जा सकता है।',
  plan: {
    'शुरुआत': '07:00 से 16:00 UTC (12:30 से 21:30 IST): D1 50 दिन के औसत से ऊपर, M15 candle दिन के औसत भाव को छूकर ऊपर बंद → BUY। नीचे के trend में उल्टा, SELL',
    'Gap': '0.25 D1 ATR profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $20 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; 20:00 UTC (01:30 IST) पर सब बंद',
    'Loss की हद': 'SL औसत लाइन से 0.25 D1 ATR पार। दिन में ज़्यादा से ज़्यादा 2 कोशिश' },
  sabak: 'दोनों हिस्से profit में, पर 2021–23 में सिर्फ़ +$104। 1,378 trade में 28% जीत और PF 1.10; लगभग सारी कमाई अकेले 2025 की (+$1,317)। Spread दुगना करें तो +$728।',
  params: { n: 50, w: 0.25, g: 0.25, risk: 20, levels: 3, tries: 2 }, vary: ['n', 'w', 'g', 'risk'],
  make(P) { let D, A, M, Q, dn = -1, sum, cnt, c; const nw = fresh(); return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); Q = resample(x.B, 15); },
    tick(x) { const q = dayNo(x.t); if (q !== dn) { dn = q; sum = cnt = c = 0; } else { sum += x.B.c[x.i - 1]; cnt++; } },
    sig(x) { const k = Q.last(x.t); if (!nw(k)) return null; const h = hr(x.t); if (h < 7 || h >= 16 || wd(x.t) % 6 === 0 || c >= P.tries || cnt < 60) return null; const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return null; const av = sum / cnt, s = D.c[d] > M[d] ? 1 : -1;
      if (!(s > 0 ? Q.l[k] <= av && Q.c[k] > av : Q.h[k] >= av && Q.c[k] < av)) return null; const w = s * (x.bid - av) + P.w * A[d]; if (!(w > 5 * x.spread)) return null; c++;
      return { side: s, w, g: P.g * A[d], n: P.levels, u: units(P.risk, w, x.S.uv), until: Math.floor(x.t / DAY) * DAY + 20 * H }; } }); },
};
