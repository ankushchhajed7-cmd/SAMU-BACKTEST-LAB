import { combine, resample, atr, sma } from '../engine.mjs';
import { OTH, DAY, H, daily, units, ladder } from '../kit.mjs';
import G010 from './G010.mjs'; import G065 from './G065.mjs'; import { sized } from './G025.mjs';
// Teen system ek khaate me: G065 (Noose, $150 ki pakki hadd) + New York ($20, G025 wala) + naya saathi: sirf girte trend me din ka SELL (G067 ka SELL hissa, BUY hissa nahi)
const dinSell = (P) => { let D, A, M; const din = daily(7); return ladder({
  init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
  sig(x) { if (!din(x.t)) return null; const d = D.last(x.t); if (isNaN(M[d] ?? NaN) || D.c[d] > M[d]) return null; const w = P.sl3 * A[d];
    return { side: -1, w, g: P.gap3 * A[d], n: 3, u: units(P.risk3, w, x.S.uv), until: Math.floor(x.t / DAY) * DAY + 20 * H }; } }); };
export default {
  id: 'G069', day: 10, lot: 'तीनों इंजन 0.01 से 0.05 (पहला SL: Noose $150 तक, New York करीब $20, दिन का SELL करीब $30)', name: 'All Weather Trio Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'अब तक के सबसे अच्छे G066 की असली कमी: 2021 में घाटा, क्योंकि उसका बड़ा इंजन सिर्फ़ BUY करता है और गिरते gold में उसके पास करने को कुछ नहीं। यहाँ हर मौसम का अपना इंजन है: चढ़ते trend में Noose का BUY, गिरते trend में सिर्फ़ दिन के समय छोटा SELL, और New York की टूट दोनों मौसम में। BUY वाला और SELL वाला इंजन एक ही दिन नया trade नहीं ले सकते, इसलिए दोनों के loss एक-दूसरे पर कम चढ़ेंगे।',
  plan: {
    'इंजन 1: Noose BUY': 'रोज़ 07:00 UTC (12:30 IST): D1 बंद भाव 20 दिन का सबसे ऊँचा और 100 दिन के औसत से ऊपर → BUY। हर 0.5 D1 ATR profit पर 1 और, कुल 4 level (G065 जैसा का तैसा)',
    'इंजन 2: New York': 'NY सुबह 8:00 से 9:30 का दायरा, जिधर दिन झुका हो उधर की टूट पर STOP order; आधे दायरे पर अगला level, 3 तक',
    'इंजन 3: दिन का SELL (नया साथी)': 'D1 बंद भाव 100 दिन के औसत से नीचे → 07:00 UTC (12:30 IST) पर 1 SELL। हर 0.25 D1 ATR profit पर 1 और, कुल 3 level',
    'Lot': 'हर इंजन का lot = उसका दाँव ÷ SL की दूरी: Noose $150, New York $20, दिन का SELL $30। 0.01 से 0.05',
    'Profit': 'Noose: चलता SL, profit बढ़ने पर पास आता है। New York: NY 16:00 पर बंद। दिन का SELL: 20:00 UTC (01:30 IST) पर बंद, रात पार नहीं',
    'Loss की हद': 'Noose: पहला SL $150 तक, चारों level भरकर सीधा पलटे तो करीब $500 तक। New York: दिन का करीब $30। दिन का SELL: SL 0.5 D1 ATR, करीब $30, दिन में 1 कोशिश' },
  sabak: '6/6 पास, पर सुधार नहीं निकला: तीसरे इंजन (दिन का SELL) ने साढ़े 5 साल में सिर्फ़ +$809 जोड़े और DD $1,200 से बढ़ाकर $1,472 कर दिया। जिस कमी के लिए उसे जोड़ा था वही और बिगड़ी: 2021 −$304 से −$573 हो गया। इसलिए profit ÷ DD 1.52 है, G066 के 1.80 से कम, और G066 ही आगे रहेगा।',
  params: { ...G065.params, risk2: 20, maxU2: 5, risk3: 30, sl3: 0.5, gap3: 0.25 }, vary: ['look', 'n', 'w', 'tight', 'risk', 'risk2', 'risk3', 'sl3'],
  make(P) { return combine([['Z', G065.make(P)], ['N', sized(G010.make(G010.params), P.risk2, P.maxU2)], ['S', dinSell(P)]]); },
};
