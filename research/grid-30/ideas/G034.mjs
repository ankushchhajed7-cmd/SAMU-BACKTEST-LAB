import { resample, atr, sma } from '../engine.mjs';
import { OTH, H, DAY, wd, hr, dayNo, dayStart, units, ladder } from '../kit.mjs';
export default {
  id: 'G034', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $30)', name: 'Two Yes Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'दिन के तीन हिस्से: Asia, London, New York। Asia और London दोनों एक ही तरफ़ चले हों और बड़ा trend भी उसी तरफ़ हो, तभी New York में उसी तरफ़ छोटी सीढ़ी। तीन "हाँ" के बिना trade नहीं।',
  plan: {
    'शुरुआत': '12:30 UTC (18:00 IST) पर: Asia की चाल (03:30 से 12:30 IST), London की चाल (12:30 से 18:00 IST) और D1 का 50 दिन वाला trend, तीनों एक तरफ़ → उसी तरफ़ trade (BUY या SELL)',
    'Filter': 'सुबह से अब तक की चाल 0.2 D1 ATR से छोटी हो तो छुट्टी',
    'Gap': '0.2 D1 ATR profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $30 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': '20:00 UTC (01:30 IST) पर सब बंद, swap शून्य',
    'Loss की हद': 'SL 0.4 D1 ATR; हर नए level पर सबका SL आगे' },
  sabak: 'Asia और London की "हाँ" New York को नहीं बाँधती: 281 basket में 34% जीत, कुल सिर्फ़ +$352। 2021–23 में +$487 था, 2024–26 में −$135, यानी असर टिका नहीं।',
  params: { n: 50, min: 0.2, w: 0.4, g: 0.2, risk: 30, levels: 3 }, vary: ['n', 'min', 'w', 'g', 'risk'],
  make(P) { let D, A, M, dn = -1, o0, p7, done; return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
    tick(x) { const q = dayNo(x.t); if (q !== dn) { dn = q; o0 = x.bid; p7 = null; done = false; } if (p7 === null && hr(x.t) >= 7 && hr(x.t) < 8) p7 = x.bid; },
    sig(x) { const h = hr(x.t); if (done || p7 === null || h < 12.5 || h >= 13 || wd(x.t) % 6 === 0) return null; done = true; const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return null;
      const s = Math.sign(p7 - o0); if (!s || Math.sign(x.bid - p7) !== s || Math.sign(D.c[d] - M[d]) !== s || Math.abs(x.bid - o0) < P.min * A[d]) return null;
      return { side: s, w: P.w * A[d], g: P.g * A[d], n: P.levels, u: units(P.risk, P.w * A[d], x.S.uv), until: Math.floor(x.t / DAY) * DAY + 20 * H }; } }); },
};
