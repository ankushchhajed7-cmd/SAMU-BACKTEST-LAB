import { resample, atr, sma } from '../engine.mjs';
import { OTH, H, DAY, wd, hr, units } from '../kit.mjs';
export default {
  id: 'G035', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $50)', name: 'Weekend Ladder', symbol: 'XAUUSD', others: OTH,
  soch: 'शनिवार-रविवार को दुनिया में कुछ भी हो सकता है, इसलिए लोग शुक्रवार को gold रखकर जाना पसंद करते हैं। तेज़ी वाले बाज़ार में शुक्रवार को तीन बार में BUY, सोमवार को बेच दो।',
  plan: {
    'शुरुआत': 'शुक्रवार, D1 बंद भाव 50 दिन के औसत से ऊपर → 13:00, 16:00 और 19:00 UTC (18:30, 21:30, 00:30 IST) पर एक-एक BUY। SELL नहीं',
    'Gap': 'भाव से नहीं, समय से: 3-3 घंटे',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $50 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'सोमवार 13:00 UTC (18:30 IST) पर सब बंद',
    'Loss की हद': 'हर trade का SL 1.5 D1 ATR। ध्यान: weekend का gap SL के पार भी खुल सकता है' },
  sabak: 'Weekend पकड़ने का इनाम बहुत छोटा: 142 weekend में कुल +$307, DD $1,317। 2021–23 में सिर्फ़ +$17, और 2024 में −$558। Gap का जोखिम इस कमाई के लायक नहीं।',
  params: { n: 50, sl: 1.5, risk: 50, out: 13 }, vary: ['n', 'sl', 'risk', 'out'],
  make(P) { let D, A, M, key = -1, end = 0; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
    onBar(x) { if (x.nPos && x.t >= end) x.closeAll('time'); const h = hr(x.t); if (wd(x.t) !== 5 || h < 13) return; const k = [13, 16, 19].findIndex((s) => h >= s && h < s + 1), q = Math.floor(x.t / DAY); if (k < 0 || key === q * 3 + k) return; key = q * 3 + k;
      const d = D.last(x.t); if (!(D.c[d] > M[d])) return; const w = P.sl * A[d], u = units(P.risk, w, x.S.uv); if (!u) return; end = (q + 3) * DAY + P.out * H; x.market(1, u, { sl: x.bid - w }); } }; },
};
