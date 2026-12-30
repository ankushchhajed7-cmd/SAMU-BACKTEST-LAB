import { resample, atr } from '../engine.mjs';
import { nyOff } from './G010.mjs';
import { OTH, H, DAY, units, ladder } from '../kit.mjs';
export default {
  id: 'G045', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $20)', name: 'News Straddle Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'अमेरिका की बड़ी ख़बरें New York 8:30 पर आती हैं। ख़बर किधर जाएगी पता नहीं, तो 5 मिनट पहले दोनों तरफ़ STOP order। ख़बर न हो या चाल न बने तो order हटा दो।',
  plan: {
    'शुरुआत': 'NY 8:25 (IST गर्मी 17:55, सर्दी 18:55): भाव से 0.12 D1 ATR ऊपर BUY STOP, 0.12 नीचे SELL STOP। एक भरे तो दूसरा हटाओ; NY 9:00 तक न भरे तो दोनों हटाओ',
    'Gap': '0.12 D1 ATR',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $20 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'NY 11:00 पर सब बंद',
    'Loss की हद': 'SL 0.24 D1 ATR',
    'चेतावनी': 'ख़बर के समय असली खाते में spread और slippage बहुत बढ़ते हैं; यह backtest में नहीं गिना' },
  sabak: 'ख़बर के समय दोनों तरफ़ STOP रखना बराबरी का खेल है: 1,009 trade में PF 1.02। Spread दुगना करते ही −$860, और ख़बर के समय असली spread उससे भी बड़ा होता है। इसे छोड़ो।',
  params: { d: 0.12, w: 0.24, g: 0.12, risk: 20, levels: 3, out: 11 }, vary: ['d', 'w', 'g', 'risk', 'out'],
  make(P) { let D, A, done = -1; return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    sig(x) { const off = nyOff(x.t), z = x.t + off * H, q = Math.floor(z / DAY), h = (z - q * DAY) / H, w = new Date(z).getUTCDay(); if (q === done || w % 6 === 0 || h < 8.41 || h >= 8.5) return null; done = q; const d = D.last(x.t); if (isNaN(A[d] ?? NaN)) return null; const a = A[d], m0 = q * DAY - off * H;
      return { both: [{ side: 1, at: x.bid + P.d * a }, { side: -1, at: x.bid - P.d * a }], w: P.w * a, g: P.g * a, n: P.levels, u: units(P.risk, P.w * a, x.S.uv), oUntil: m0 + 9 * H, until: m0 + P.out * H }; } }); },
};
