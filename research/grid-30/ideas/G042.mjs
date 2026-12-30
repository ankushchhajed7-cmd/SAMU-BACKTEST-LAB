import { resample, atr } from '../engine.mjs';
import { OTH, H, DAY, wd, units, ladder } from '../kit.mjs';
export default {
  id: 'G042', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $30)', name: 'Yesterday Range Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'कल gold जितना हिला, आज उसका 60% एक ही तरफ़ चल पड़े तो यह मामूली हिलना नहीं है। दिन के शुरू के भाव से उतनी दूर दोनों तरफ़ STOP order, रात से पहले सब बंद।',
  plan: {
    'शुरुआत': '00:00 UTC (05:30 IST) के भाव से, कल के दायरे का 0.6 ऊपर BUY STOP और 0.6 नीचे SELL STOP। एक भरे तो दूसरा हटाओ। दिन में 1 कोशिश',
    'Gap': 'कल के दायरे का 0.2',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $30 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; 20:30 UTC (02:00 IST) पर सब बंद, swap शून्य',
    'Loss की हद': 'SL कल के दायरे का आधा; हर नए level पर सबका SL आगे' },
  sabak: '857 trade में PF सिर्फ़ 1.05, और spread दुगना करते ही +$969 से +$141 रह गया। रोज़ trade करने का ख़र्च ही सारी कमाई खा जाता है। US OIL पर ⭐, पर वहाँ data सिर्फ़ 2025–26 का है।',
  params: { k: 0.6, w: 0.5, g: 0.2, risk: 30, levels: 3 }, vary: ['k', 'w', 'g', 'risk'],
  make(P) { let D, done = -1; return ladder({
    init(x) { D = resample(x.B, 1440); },
    sig(x) { const q = Math.floor(x.t / DAY); if (q === done || wd(x.t) % 6 === 0) return null; done = q; const d = D.last(x.t); if (d < 1) return null; const R = D.h[d] - D.l[d]; if (!(R > 20 * x.spread)) return null;
      return { both: [{ side: 1, at: x.bid + P.k * R }, { side: -1, at: x.bid - P.k * R }], w: P.w * R, g: P.g * R, n: P.levels, u: units(P.risk, P.w * R, x.S.uv), until: q * DAY + 20.5 * H }; } }); },
};
