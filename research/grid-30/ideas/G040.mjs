import { resample, atr } from '../engine.mjs';
import { OTH, H, DAY, wd, dayNo, units, ladder } from '../kit.mjs';
export default {
  id: 'G040', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $50)', name: 'Monday Range Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'सोमवार हफ़्ते का दायरा बनाता है। मंगल से शुक्र में वह जिधर टूटे, अक्सर हफ़्ता उधर ही जाता है। दोनों तरफ़ order, जो पहले भरे वही चले।',
  plan: {
    'शुरुआत': 'मंगलवार 00:00 UTC (05:30 IST): सोमवार के high पर BUY STOP और low पर SELL STOP। एक भरे तो दूसरा हटाओ। हफ़्ते में 1 कोशिश',
    'Filter': 'सोमवार का दायरा 1.5 D1 ATR से बड़ा हो तो छुट्टी',
    'Gap': 'दायरे का आधा',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $50 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; शुक्रवार 19:00 UTC (00:30 IST) पर सब बंद',
    'Loss की हद': 'SL दायरे के दूसरे किनारे पर; हर नए level पर सबका SL आगे' },
  sabak: 'सोमवार का दायरा टूटने से दिशा पक्की नहीं होती: 223 में 30% जीत, कुल +$472 और DD $2,910। अकेले 2023 ने +$1,408 कमाया, 2021, 2022 और 2024 घाटे में।',
  params: { maxR: 1.5, w: 1, g: 0.5, risk: 50, levels: 3 }, vary: ['maxR', 'w', 'g', 'risk'],
  make(P) { let D, A, done = -1; return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    sig(x) { if (wd(x.t) !== 2) return null; const q = Math.floor(x.t / DAY); if (q === done) return null; done = q; const d = D.last(x.t); if (isNaN(A[d] ?? NaN) || dayNo(D.t[d]) !== q - 1) return null; const R = D.h[d] - D.l[d]; if (!(R > 10 * x.spread) || R > P.maxR * A[d]) return null;
      return { both: [{ side: 1, at: D.h[d] }, { side: -1, at: D.l[d] }], w: P.w * R, g: P.g * R, n: P.levels, u: units(P.risk, P.w * R, x.S.uv), until: (q + 3) * DAY + 19 * H }; } }); },
};
