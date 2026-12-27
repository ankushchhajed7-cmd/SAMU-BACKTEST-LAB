import { combine } from '../engine.mjs';
import G010 from './G010.mjs'; import G012 from './G012.mjs';
// Do purane system ek khaate me. Trend wale ka jokhim aadha ($150 → $75), taaki dono ka DD lagbhag barabar rahe (G012 DD $1,782 ka aadha ≈ G010 ka $760)
export default {
  id: 'G017', day: 5, name: 'Two Engine Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'G012 की असली कमी सुधारने की कोशिश: वह सिर्फ़ तेज़ सालों में कमाता है, सपाट 2021–23 में लगभग कुछ नहीं। इसलिए एक खाते में दो इंजन: धीमा trend इंजन (आधे जोखिम पर) और रोज़ का New York इंजन, जो सपाट सालों में भी चला था। एक रुके तो दूसरा चलता रहे।',
  plan: {
    'इंजन 1: Trend': 'रोज़ 07:00 UTC (12:30 IST) पर भाव 20, 60 और 120 दिन पहले से ऊपर है या नीचे? तीन वोट, जिधर ज़्यादा उधर trade (G012 वाला नियम)',
    'इंजन 1 का Lot': 'तीनों वोट एक तरफ़ → $75 ÷ D1 ATR (0.01 के टुकड़ों में, G012 का आधा)। 2-1 का वोट → उसका एक तिहाई। ज़्यादा से ज़्यादा 0.10',
    'इंजन 2: New York': 'NY सुबह 8:00 से 9:30 का दायरा, जिधर दिन झुका हो उधर की टूट पर STOP order (G010 वाला नियम)',
    'इंजन 2 का Gap / Level': 'दायरे की आधी चौड़ाई पर अगला level, 0.01 के ज़्यादा से ज़्यादा 3 level, सिर्फ़ profit की तरफ़',
    'Profit': 'Trend: कोई TP नहीं, SL रोज़ आगे खिसकता है। New York: उसी दिन NY 16:00 पर सब बंद, swap शून्य',
    'Loss की हद': 'Trend: सबका SL 3 D1 ATR पीछे, SL लगे तो 5 दिन छुट्टी। New York: SL दायरे की 1 चौड़ाई, दिन में 1 कोशिश। दोनों की basket अलग, एक का SL दूसरे को नहीं छूता' },
  sabak: '6/6 पास, और G012 की कमी काफ़ी सुधरी: 2021–23 में +$824 (G012 में +$325), DD $1,028 (G012 में $1,782)। पर 2021 में −$605 रहा, 666 दिन तक नया high नहीं बना, और दोनों इंजन पुराना नतीजा देखकर चुने गए हैं, इसलिए असली परीक्षा LOCK data ही है।',
  params: { n1: 20, risk: 75, maxU: 10, trail: 3, cool: 5, from: 8, len: 1.5, gapW: 0.5, slW: 1, maxW: 0.75, levels: 3, lastH: 14, endH: 16 }, vary: ['n1', 'risk', 'trail', 'len', 'gapW', 'slW'],
  make(P) { return combine([['T', G012.make(P)], ['N', G010.make(P)]]); },
};
