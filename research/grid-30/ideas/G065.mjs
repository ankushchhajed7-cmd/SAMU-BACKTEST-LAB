import { resample, atr, sma, highest } from '../engine.mjs';
import { OTH, daily, units, ladder } from '../kit.mjs';
// G060 ka hi signal aur kasta SL. Naya sirf ek niyam: pehle SL ki doori kabhi $risk (0.01 lot par) se badi nahi; 1 ATR se chhoti pade to chhutti.
export default {
  id: 'G065', day: 9, lot: 'हर level 0.01 से 0.05 (पहला SL ज़्यादा से ज़्यादा $150)', name: 'Hard Cap Noose Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'अब तक के सबसे अच्छे G060 की असली कमी: loss की हद $150 लिखी थी, पर 0.01 से छोटा lot होता नहीं, इसलिए 2026 में gold तेज़ हुआ तो पहला SL $260 तक पहुँच गया, और बहुत तेज़ होने पर trade ही नहीं लगा। यहाँ उल्टा चलते हैं: $150 की हद पहले तय, SL उतना ही दूर। बाज़ार तेज़ हो तो SL पास आ जाता है, दाँव बड़ा नहीं होता।',
  plan: {
    'शुरुआत': 'रोज़ 07:00 UTC (12:30 IST): D1 बंद भाव 20 दिन का सबसे ऊँचा और 100 दिन के औसत से ऊपर → BUY। SELL नहीं (G060 वाला ही)',
    'पहला SL (नया)': '3 D1 ATR या 0.01 lot पर $150, जो छोटा हो। यह 1 D1 ATR से भी छोटा पड़े (ATR $150 से ऊपर) तभी छुट्टी',
    'Gap': '0.5 D1 ATR profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 4 level; lot = $150 ÷ SL की दूरी, 0.01 से 0.05',
    'Profit': 'चलता SL उतनी ही दूरी से शुरू; हर 1 ATR profit पर आधा ATR और पास, सबसे पास 1 ATR',
    'Loss की हद': 'हर level का पहला SL करीब $150। नया level जुड़ते ही सबका SL आगे आता है; चारों level भरकर भाव सीधा पलटे तो पूरी basket में $450 तक (gap छोड़कर)' },
  sabak: '6/6 पास। DD $1,116 (G060) से घटकर $970 हुआ और profit ÷ DD 1.53 से 1.69, पर profit भी $9,387 से घटकर $9,014 रहा। फ़र्क़ सिर्फ़ 11 basket का है, 2021–23 में एक भी नहीं बदली, इसलिए इसे छोटा सुधार मानो। जनवरी 2026 की एक ही बड़ी चाल में G060 ने $2,426 कमाए थे, यहाँ उसी चाल से $1,853 मिले। कमी वही: सिर्फ़ 50 basket, 2021 में −$293, सबसे बुरी basket −$456, और फ़ैसला 19 UTC पर लें तो 2021–23 घाटे में (−$243)।',
  params: { look: 20, n: 100, w: 3, tight: 0.5, min: 1, g: 0.5, risk: 150, levels: 4 }, vary: ['look', 'n', 'w', 'tight', 'g', 'risk'],
  make(P) { let D, A, M, HI; const go = daily(7); return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); HI = highest(D.c, Math.round(P.look)); },
    hold(x, st) { st.trail = Math.max(P.min * st.a, st.w - P.tight * Math.max(0, Math.floor((st.best - st.e) / st.a)) * st.a); },
    sig(x) { if (!go(x.t)) return null; const d = D.last(x.t); if (isNaN(M[d] ?? NaN) || !(D.c[d] >= HI[d] && D.c[d] > M[d])) return null;
      const a = A[d], w = Math.min(P.w * a, P.risk / x.S.uv); if (w < P.min * a) return null; return { side: 1, a, w, trail: w, g: P.g * a, n: P.levels, u: units(P.risk, w, x.S.uv) }; } }); },
};
