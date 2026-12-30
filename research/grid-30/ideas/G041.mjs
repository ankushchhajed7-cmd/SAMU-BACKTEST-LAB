import { resample, atr } from '../engine.mjs';
import { OTH, H, DAY, wd, dayNo, dayStart, hr, units, ladder } from '../kit.mjs';
export default {
  id: 'G041', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $50)', name: 'Inside Day Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'कल का पूरा दिन परसों के दायरे के अंदर रहा, यानी बाज़ार साँस रोककर बैठा है। जिधर कल का दायरा टूटे उधर सीढ़ी, और SL पास में।',
  plan: {
    'शुरुआत': 'कल का high परसों से नीचा और low परसों से ऊँचा → 00:00 UTC (05:30 IST) पर कल के high पर BUY STOP, low पर SELL STOP। एक भरे तो दूसरा हटाओ; order उसी दिन तक',
    'Gap': 'कल के दायरे का आधा',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $50 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; SL सबसे अच्छे भाव से परसों के दायरे जितना पीछे चलता है। 5 दिन बाद सब बंद',
    'Loss की हद': 'SL कल के दायरे के दूसरे किनारे पर' },
  sabak: '5/6 और दोनों हिस्से ठीक (+$1,054 और +$1,717), आस-पास की हर setting पर भी दोनों हिस्से profit में। कमी सिर्फ़ DD: $1,480, कमाई +$2,771 के आधे से ज़्यादा। नया और अलग तरह का signal, साथी इंजन बन सकता है।',
  params: { w: 1, g: 0.5, trail: 1, life: 5, risk: 50, levels: 3 }, vary: ['w', 'g', 'trail', 'life', 'risk'],
  make(P) { let D, done = -1; return ladder({
    init(x) { D = resample(x.B, 1440); },
    sig(x) { const q = Math.floor(x.t / DAY); if (q === done || wd(x.t) % 6 === 0) return null; done = q; const d = D.last(x.t); if (d < 1) return null; const R = D.h[d] - D.l[d]; if (!(D.h[d] < D.h[d - 1] && D.l[d] > D.l[d - 1] && R > 10 * x.spread)) return null;
      return { both: [{ side: 1, at: D.h[d] }, { side: -1, at: D.l[d] }], w: P.w * R, g: P.g * R, n: P.levels, trail: P.trail * (D.h[d - 1] - D.l[d - 1]), u: units(P.risk, P.w * R, x.S.uv), oUntil: dayStart(x.t) + 22 * H, until: x.t + P.life * DAY }; } }); },
};
