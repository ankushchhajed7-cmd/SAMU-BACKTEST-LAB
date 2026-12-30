import { resample, atr, sma, stdev } from '../engine.mjs';
import { OTH, H, DAY, wd, units, ladder } from '../kit.mjs';
export default {
  id: 'G056', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $40)', name: 'Next Day Cool Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'बहुत बड़ी चाल के अगले दिन बाज़ार अक्सर ठंडा होकर थोड़ा वापस आता है, ऐसा एक research (2009 से 2020) में दिखा था, पर वहाँ फ़ायदा पक्का नहीं था। यहाँ उसी को सीमित, 2 level की उल्टी grid से जाँचते हैं।',
  plan: {
    'शुरुआत': 'कल की चाल पिछले 50 दिन की आम चाल से 2 SD बाहर → 00:00 UTC (05:30 IST) पर उल्टी तरफ़ trade',
    'Gap': '0.25 D1 ATR और उल्टा जाए → दूसरा और आख़िरी trade',
    'Lot / Level': 'सिर्फ़ 2 level; lot = $40 ÷ SL की दूरी, कभी नहीं बढ़ता। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'पहले trade से 0.5 D1 ATR पर सब बंद; 20:00 UTC (01:30 IST) पर तो भी बंद',
    'Loss की हद': 'दोनों का एक SL: पहले trade से 0.75 D1 ATR' },
  sabak: 'बड़ी चाल के अगले दिन उल्टा दाँव घाटे में: −$592, 53% जीत के बाद भी। आस-पास की एक भी setting profit में नहीं। Research ने भी इसे कमज़ोर कहा था, वही निकला।',
  params: { n: 50, sd: 2, g: 0.25, w: 0.75, tp: 0.5, risk: 40 }, vary: ['n', 'sd', 'g', 'w', 'tp', 'risk'],
  make(P) { let D, A, r, m, s, done = -1; return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); r = D.c.map((c, i) => c / D.o[i] - 1); m = sma(r, Math.round(P.n)); s = stdev(r, Math.round(P.n)); },
    sig(x) { const q = Math.floor(x.t / DAY); if (q === done || wd(x.t) % 6 === 0) return null; done = q; const d = D.last(x.t); if (d < 1 || isNaN(s[d - 1])) return null; const z = r[d] - m[d - 1]; if (Math.abs(z) < P.sd * s[d - 1]) return null; const a = A[d];
      return { side: -Math.sign(z), dip: true, n: 2, w: P.w * a, g: P.g * a, tp: P.tp * a, u: units(P.risk, P.w * a, x.S.uv), until: q * DAY + 20 * H }; } }); },
};
