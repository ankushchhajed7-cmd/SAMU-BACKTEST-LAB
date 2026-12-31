import { resample, atr, sma } from '../engine.mjs';
import { OTH, DAY, daily, units, ladder, wd } from '../kit.mjs';
export default {
  id: 'G068', day: 9, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $75)', name: 'Second Wind Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'Gold जब नया high बनाता है तब पीछा करने पर SL बहुत दूर रखना पड़ता है। यहाँ पहली टूट छोड़ देते हैं: high के बाद भाव कम से कम 1 ATR सुस्ताए, 3 दिन बीतें, फिर वही high दोबारा टूटे तब BUY। सुस्ती का low ही SL है, इसलिए दूरी छोटी रहती है और मतलब वाली जगह पर।',
  plan: {
    'शुरुआत': 'रोज़ 07:00 UTC (12:30 IST) जाँच: D1 100 दिन के औसत से ऊपर; 20 दिन का high कम से कम 3 दिन पुराना; उसके बाद भाव 1 D1 ATR या ज़्यादा नीचे आ चुका → उसी high पर BUY STOP। SELL नहीं',
    'Order कब तक': 'अगली सुबह की जाँच तक; शर्त बनी रहे तो नया order, वरना हटाओ',
    'Gap': 'SL की आधी दूरी profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $75 ÷ SL की दूरी, 0.01 से 0.05। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; SL सबसे अच्छे भाव से उतनी ही दूरी पीछे चलता है',
    'Loss की हद': 'SL सुस्ती के low पर, ज़्यादा से ज़्यादा 2 D1 ATR दूर, यानी पहला loss करीब $75। तीनों level भरकर पलटे तो करीब $115 (gap छोड़कर)' },
  sabak: '6/6 पास और DD छोटा ($616), पर idea की सोच ग़लत निकली: सुस्ती का इंतज़ार किए बिना पहली टूट पर ही BUY करते तो ज़्यादा मिलता (+$4,406, DD $672)। नतीजा कच्चा भी है: सिर्फ़ 32 basket, 2026 में एक भी नहीं, और दाँव $75 से $90 करने भर से +$3,236 की जगह +$5,816 हो जाता है, क्योंकि lot 0.01 के टुकड़ों में ही बदलता है। सबसे बड़ी 5 basket हटा दें तो सिर्फ़ +$956 बचता है।',
  params: { look: 20, n: 100, pull: 1, wait: 3, wMax: 2, g: 0.5, risk: 75, levels: 3 }, vary: ['look', 'n', 'pull', 'wait', 'wMax', 'g', 'risk'],
  make(P) { let D, A, M; const go = daily(7), L = Math.round(P.look); return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
    sig(x) { if (!go(x.t)) return null; const d = D.last(x.t); if (isNaN(M[d] ?? NaN) || d < L || !(D.c[d] > M[d])) return null;
      let k = d; for (let j = d - L + 1; j <= d; j++) if (D.h[j] > D.h[k] || j === d - L + 1) k = j; if (d - k < P.wait) return null; // k = 20 din ke high wala din (sabse purana barabar ho to pehla)
      let lo = Infinity; for (let j = k + 1; j <= d; j++) if (D.l[j] < lo) lo = D.l[j]; const dn = D.h[k] - lo; if (dn < P.pull * A[d]) return null; const w = Math.min(dn, P.wMax * A[d]);
      return { side: 1, at: D.h[k], w, g: P.g * w, n: P.levels, trail: w, u: units(P.risk, w, x.S.uv), oUntil: x.t + (wd(x.t) === 5 ? 3 : 1) * DAY }; } }); },
};
