import { resample, atr } from '../engine.mjs';
import { OTH, H, DAY, wd, hr, units, ladder } from '../kit.mjs';
// Hafte me ek hi mauka: Shukravaar ke band aur Somvaar 00:00 UTC ke beech ka gap. Gap ke ulti taraf, target = Shukravaar ka band bhaav.
export default {
  id: 'G075', day: 11, lot: 'हर level 0.01 से 0.05 (पूरी basket का जोखिम करीब $60)', name: 'Weekend Gap Fill Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'Gold पर "औसत पर लौटेगा" वाली हर grid फेल हुई, क्योंकि उसका target सिर्फ़ अंदाज़ा था। यहाँ target असली है: शुक्रवार का बंद भाव। Weekend में भाव कूदकर खुला हो तो सोमवार को उसी gap को भरने की तरफ़ छोटी सीढ़ी, एक दिन में हिसाब ख़त्म। एक research (शेयर index पर) कहती है कि gap हमेशा नहीं भरता, इसलिए loss की हद पहले से छोटी रखी है और बहुत बड़े gap छोड़े हैं। यह trend वाले ideas से बिल्कुल अलग कमाई है, चले तो साथी इंजन बनेगा।',
  plan: {
    'शुरुआत': 'सोमवार 00:00 UTC (05:30 IST), यानी खुलने के 1-2 घंटे बाद जब spread ठीक हो: भाव शुक्रवार के बंद भाव से 0.15 से 1 D1 ATR दूर → उल्टी तरफ़ trade (gap ऊपर हो तो SELL, नीचे हो तो BUY)',
    'Gap (level का)': 'भाव gap का आधा और दूर जाए → एक और trade (LIMIT)',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level, सबका lot बराबर, कभी नहीं बढ़ता। Lot ऐसा कि तीनों भरकर SL लगे तो कुल करीब $60। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'शुक्रवार का बंद भाव छूते ही सब बंद। न छुए तो सोमवार 20:00 UTC (मंगलवार 01:30 IST) पर सब बंद, swap शून्य',
    'Loss की हद': 'सबका एक SL: पहले trade से gap का 1.5 गुना दूर, यानी पूरी basket करीब $60 (0.01 के टुकड़ों की वजह से ज़्यादा से ज़्यादा $120)। हफ़्ते में 1 ही कोशिश' },
  sabak: 'फेल, 6 में से एक भी जाँच पास नहीं। 61% basket जीतीं, फिर भी कुल −$31: 44 बार gap भरा (+$1,798), 30 बार SL लगा (−$1,905)। Win % से धोखा मत खाना। नीचे वाला gap (BUY) +$492 और ऊपर वाला gap (SELL) −$523 रहा: gold ऊपर कूदे तो अक्सर लौटता नहीं। US OIL, AUDNZD और NZDCAD पर यही नियम ⭐, पर वहाँ सिर्फ़ 32 से 42 basket हैं और $ छोटे।',
  params: { lo: 0.15, hi: 1, sl: 1.5, g: 0.5, out: 20, risk: 60, levels: 3 }, vary: ['lo', 'hi', 'sl', 'g', 'risk'],
  make(P) { let D, A, done = -1; return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    sig(x) { const q = Math.floor(x.t / DAY); if (q === done || wd(x.t) !== 1 || hr(x.t) >= 1) return null; done = q; const d = D.last(x.t); if (d < 14 || x.t - (D.t[d] + DAY) < DAY) return null;
      const z = x.bid - D.c[d], k = Math.abs(z); if (k < P.lo * A[d] || k > P.hi * A[d] || k < 5 * x.spread) return null; let tot = 0; for (let j = 0; j < P.levels; j++) tot += Math.max(0, P.sl - P.g * j) * k;
      return { side: -Math.sign(z), dip: true, w: P.sl * k, g: P.g * k, n: P.levels, tp: k, u: units(P.risk, tot, x.S.uv), until: q * DAY + P.out * H }; } }); },
};
