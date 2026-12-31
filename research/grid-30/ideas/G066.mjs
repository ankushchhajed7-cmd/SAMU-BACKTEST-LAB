import { combine } from '../engine.mjs';
import { OTH } from '../kit.mjs';
import G010 from './G010.mjs'; import G060 from './G060.mjs'; import { sized } from './G025.mjs';
// Do system ek khaate me: G060 jaisa ka taisa + G025 wala New York engine (G010 ke signal, har level $risk2).
export default {
  id: 'G066', day: 9, lot: 'दोनों इंजन 0.01 से 0.05 (Noose का पहला SL करीब $150, New York का $20)', name: 'Noose New York Duo Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'G060 की दूसरी कमी: साढ़े 5 साल में सिर्फ़ 46 basket, महीनों खाली। उसका साथी ऐसा चाहिए जो लगभग रोज़ चले, BUY और SELL दोनों करे और रात को कुछ खुला न रखे। New York की टूट वाला इंजन यही है। दोनों की कमाई का समय अलग हो तो एक का DD दूसरे से भर सकता है।',
  plan: {
    'इंजन 1: Noose': 'रोज़ 07:00 UTC (12:30 IST): D1 बंद भाव 20 दिन का सबसे ऊँचा और 100 दिन के औसत से ऊपर → BUY (G060 जैसा का तैसा)',
    'इंजन 1: Gap / Level': 'हर 0.5 D1 ATR profit पर 1 और, कुल 4 level; lot = $150 ÷ SL की दूरी',
    'इंजन 2: New York': 'NY सुबह 8:00 से 9:30 का दायरा, जिधर दिन झुका हो उधर की टूट पर STOP order (BUY या SELL)',
    'इंजन 2: Gap / Level': 'दायरे की आधी चौड़ाई पर अगला level, 3 तक; lot = $20 ÷ दायरे की चौड़ाई। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'इंजन 1: चलता SL 3 ATR से शुरू, profit बढ़ने पर 1 ATR तक पास आता है। इंजन 2: NY 16:00 पर सब बंद, swap शून्य',
    'Loss की हद': 'इंजन 1: पहला SL करीब $150; चारों level भरकर सीधा पलटे तो पूरी basket में $450 तक। इंजन 2: दिन में 1 कोशिश, दिन का loss आम तौर पर करीब $30। एक का SL दूसरे को नहीं छूता' },
  sabak: '6/6 और profit ÷ DD अब तक का सबसे अच्छा (1.80): +$11,844, DD $1,200। यह सिर्फ़ बड़े lot का असर नहीं है: अकेले G060 का दाँव सवा गुना करते तो +$9,865 और DD $1,521 होता। दोनों इंजन के अच्छे-बुरे महीने अलग रहे, इसलिए DD कम बढ़ा। सावधानी: 2021 में −$304; $9,387 सिर्फ़ 46 Noose basket से आए और New York के 703 basket से $2,457, जिसमें 2024–26 का हिस्सा सिर्फ़ $547। दोनों इंजन पुराना नतीजा देखकर चुने गए हैं, इसलिए असली परीक्षा LOCK data ही है।',
  params: { ...G060.params, risk2: 20, maxU2: 5, len: 1.5, gapW: 0.5, slW: 1 }, vary: ['look', 'n', 'w', 'tight', 'risk', 'risk2', 'len', 'slW'],
  make(P) { return combine([['Z', G060.make(P)], ['N', sized(G010.make({ ...G010.params, len: P.len, gapW: P.gapW, slW: P.slW }), P.risk2, P.maxU2)]]); },
};
