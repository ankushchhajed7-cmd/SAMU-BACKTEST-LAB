import { resample, sma, stdev } from '../engine.mjs';
import { OTH, H, DAY, wd, hr, units, fresh, ladder } from '../kit.mjs';
export default {
  id: 'G047', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $20)', name: 'Quiet Night Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'असली range grid, पर सिर्फ़ सबसे शांत घंटों में: Asia की सुबह। भाव अपने 6 घंटे के औसत से बहुत दूर जाए तो लौटने पर दाँव, और London से पहले सब बंद।',
  plan: {
    'शुरुआत': '00:00 से 04:00 UTC (05:30 से 09:30 IST), M15 candle बंद होने पर: भाव 6 घंटे के औसत से 2 SD नीचे → BUY, 2 SD ऊपर → SELL',
    'Gap': '1 SD और दूर → दूसरा और आख़िरी trade',
    'Lot / Level': 'सिर्फ़ 2 level; lot = $20 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'औसत पर लौटे → सब बंद; 06:30 UTC (12:00 IST) पर तो भी सब बंद',
    'Loss की हद': 'दोनों का एक SL: पहले trade से 2 SD। रात में ज़्यादा से ज़्यादा 2 कोशिश' },
  sabak: 'आज का सबसे बुरा: −$3,720। सबसे शांत घंटों में भी gold औसत पर भरोसे से नहीं लौटता, और 2021 से 2026 तक हर साल घाटे में रहा। आस-पास की एक भी setting profit में नहीं। Range grid gold के लिए नहीं है; G001, G004 और G022 में भी यही दिखा था।',
  params: { len: 24, z: 2, g: 1, w: 2, risk: 20, tries: 2 }, vary: ['len', 'z', 'g', 'w', 'risk'],
  make(P) { let Q, m, s, dn = -1, c = 0; const nw = fresh(); return ladder({
    init(x) { Q = resample(x.B, 15); m = sma(Q.c, Math.round(P.len)); s = stdev(Q.c, Math.round(P.len)); },
    sig(x) { const k = Q.last(x.t); if (!nw(k)) return null; const h = hr(x.t), q = Math.floor(x.t / DAY); if (q !== dn) { dn = q; c = 0; } if (h >= 4 || wd(x.t) % 6 === 0 || c >= P.tries || isNaN(s[k] ?? NaN) || !(s[k] * 2 > 5 * x.spread)) return null; const dv = Q.c[k] - m[k]; if (Math.abs(dv) < P.z * s[k]) return null; const tp = Math.sign(dv) * (x.bid - m[k]); if (!(tp > x.spread)) return null; c++;
      return { side: -Math.sign(dv), dip: true, n: 2, w: P.w * s[k], g: P.g * s[k], tp, u: units(P.risk, P.w * s[k], x.S.uv), until: q * DAY + 6.5 * H }; } }); },
};
