import { combine } from '../engine.mjs';
import { OTH } from '../kit.mjs';
import G010 from './G010.mjs'; import G032 from './G032.mjs'; import G070 from './G070.mjs'; import { sized } from './G025.mjs';
// Teen system ek khaate me: G070 (poori basket ka $150 batua) + G025 wala New York engine ($20) + G032 (dhamaake wala din, $40). Teeno ke signal jaise ke taise.
export default {
  id: 'G073', day: 11, lot: 'तीनों इंजन 0.01 से 0.05 (बटुआ $150, New York $20, धमाका $40)', name: 'Safe Purse Trio Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'अब तक के सबसे अच्छे G066 की असली कमी: उसका बड़ा इंजन एक ही basket में $450 से $500 तक खो सकता है, और उसकी आधी से ज़्यादा कमाई 5 basket की है। यहाँ बड़े इंजन की जगह G070 है, जिसकी पूरी basket की सच्ची हद $150 है। उसके साथ दो छोटे इंजन जो रात को कुछ खुला नहीं रखते: New York की टूट, और सिर्फ़ धमाके वाले दिन की सीढ़ी। तीन अलग तरह के signal, तीनों की अपनी छोटी हद।',
  plan: {
    'इंजन 1: बटुआ': 'रोज़ 07:00 UTC (12:30 IST): D1 बंद भाव 20 दिन का सबसे ऊँचा और 100 दिन के औसत से ऊपर → BUY। अगला level 0.5 D1 ATR आगे और बटुए में जगह हो तभी, 6 level तक',
    'इंजन 2: New York': 'NY सुबह 8:00 से 9:30 का दायरा, जिधर दिन झुका हो उधर की टूट पर STOP order, 3 level तक; lot = $20 ÷ दायरे की चौड़ाई',
    'इंजन 3: धमाका': 'दिन की चाल पिछले 50 दिन की औसत चाल से 2 SD बाहर → उसी तरफ़ (BUY या SELL), 3 level तक; lot = $40 ÷ SL की दूरी',
    'Profit': 'इंजन 1: कोई TP नहीं, चलता SL 3 ATR से कसकर 1 ATR तक। इंजन 2: NY 16:00 पर सब बंद। इंजन 3: 20:30 UTC (02:00 IST) पर सब बंद',
    'Loss की हद': 'इंजन 1 की पूरी basket $150; इंजन 2 का दिन आम तौर पर करीब $30, ज़्यादा से ज़्यादा करीब $60; इंजन 3 का दिन करीब $60। तीनों एक साथ सबसे बुरे हों तो करीब $270 (gap छोड़कर)' },
  sabak: '6/6 पास, और loss की हद सच में टिकी: सबसे बुरी basket −$150 (G066 में −$456), DD $982 (G066 में $1,200)। कीमत: profit $11,844 की जगह $7,766, यानी profit ÷ DD 1.44, G066 के 1.80 से कम। तीनों दाँव बढ़ाकर DD $1,183 तक ले जाएँ तब भी +$9,688 ही मिलता है, इसलिए कमाई में G066 आगे है, सुरक्षा में यह। धमाके वाला इंजन काम का साथी निकला: DD सिर्फ़ $37 बढ़ा और +$1,148 जुड़े। कमी: 2021 अब भी −$256। तीनों इंजन पुराना नतीजा देखकर चुने गए हैं, इसलिए असली परीक्षा LOCK data ही है।',
  params: { ...G070.params, risk2: 20, maxU2: 5, risk3: 40, len: 1.5, sd: 2, slF: 0.5 }, vary: ['look', 'n', 'w', 'tight', 'purse', 'risk2', 'len', 'risk3', 'sd'],
  make(P) { return combine([['B', G070.make(P)], ['N', sized(G010.make({ ...G010.params, len: P.len }), P.risk2, P.maxU2)], ['D', G032.make({ ...G032.params, sd: P.sd, slF: P.slF, risk: P.risk3 })]]); },
};
