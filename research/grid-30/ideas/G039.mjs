import { resample, atr, sma } from '../engine.mjs';
import { OTH, H, DAY, wd, hr, units, ladder, weekly, dayNo } from '../kit.mjs';
export default {
  id: 'G039', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $75)', name: 'Last Week Break Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'पिछले हफ़्ते का high और low हर trader के chart पर होता है। Trend की तरफ़ वाला किनारा टूटे तो उसी तरफ़ सीढ़ी, और शुक्रवार को हिसाब बंद।',
  plan: {
    'शुरुआत': 'सोमवार 01:00 UTC (06:30 IST): D1 50 दिन के औसत से ऊपर → पिछले हफ़्ते के high पर BUY STOP; नीचे → low पर SELL STOP। हफ़्ते में 1 कोशिश',
    'Gap': 'पिछले हफ़्ते के दायरे का चौथाई',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $75 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; शुक्रवार 19:00 UTC (00:30 IST) पर सब बंद',
    'Loss की हद': 'SL दायरे का आधा; हर नए level पर सबका SL आगे' },
  sabak: '5/6: 4 साल profit में, पर DD $1,813 बड़ा है और 2021–23 में सिर्फ़ +$317। पिछले हफ़्ते के high-low में दम है (US OIL पर भी ⭐), पर जोखिम कम करना बाक़ी है।',
  params: { n: 50, w: 0.5, g: 0.25, risk: 75, levels: 3 }, vary: ['n', 'w', 'g', 'risk'],
  make(P) { let D, A, M, W, done = -1; return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); W = weekly(D); },
    sig(x) { if (wd(x.t) !== 1 || hr(x.t) < 1) return null; const wk = Math.floor((dayNo(x.t) + 3) / 7); if (wk === done) return null; done = wk; const d = D.last(x.t), w = W.last(x.t); if (isNaN(M[d] ?? NaN) || w < 1) return null;
      const R = W.h[w] - W.l[w], s = D.c[d] > M[d] ? 1 : -1; return { side: s, at: s > 0 ? W.h[w] : W.l[w], w: P.w * R, g: P.g * R, n: P.levels, u: units(P.risk, P.w * R, x.S.uv), until: Math.floor(x.t / DAY) * DAY + 4 * DAY + 19 * H }; } }); },
};
