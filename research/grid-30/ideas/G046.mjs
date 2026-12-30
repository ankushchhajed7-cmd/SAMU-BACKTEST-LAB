import { resample, atr } from '../engine.mjs';
import { OTH, H, DAY, ldnOff, units, ladder } from '../kit.mjs';
export default {
  id: 'G046', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $20)', name: 'London Fix Fade Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'London में 15:00 बजे gold का सरकारी जैसा भाव (fix) तय होता है। उससे पहले बड़े order भाव को धकेलते हैं; काम ख़त्म होने पर भाव अक्सर थोड़ा लौटता है। तो fix के बाद उल्टी तरफ़ छोटी, सीमित grid।',
  plan: {
    'शुरुआत': 'London 13:30 से 15:00 की चाल 0.3 D1 ATR से बड़ी → 15:00 (IST गर्मी 19:30, सर्दी 20:30) पर उल्टी तरफ़ trade',
    'Gap': '0.15 D1 ATR और उल्टा जाए → दूसरा और आख़िरी trade',
    'Lot / Level': 'सिर्फ़ 2 level; lot = $20 ÷ SL की दूरी, कभी नहीं बढ़ता। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'चाल का आधा लौट आए → सब बंद; London 19:00 पर तो भी सब बंद',
    'Loss की हद': 'दोनों का एक SL: पहले trade से 0.45 D1 ATR' },
  sabak: '66% जीत, पर कमाई सिर्फ़ +$250: 163 target ने +$2,130 दिए और 50 SL ने −$1,737 ले लिए। Win % से धोखा मत खाना। अच्छी बात: DD सिर्फ़ $330, यानी अब तक के सबसे छोटे में से एक।',
  params: { min: 0.3, g: 0.15, w: 0.45, back: 0.5, risk: 20 }, vary: ['min', 'g', 'w', 'back', 'risk'],
  make(P) { let D, A, dn = -1, p0, done; return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    tick(x) { const z = x.t + ldnOff(x.t) * H, q = Math.floor(z / DAY), h = (z - q * DAY) / H; if (q !== dn) { dn = q; p0 = null; done = false; } if (p0 === null && h >= 13.5 && h < 14) p0 = x.bid; },
    sig(x) { const z = x.t + ldnOff(x.t) * H, q = Math.floor(z / DAY), h = (z - q * DAY) / H; if (done || p0 === null || h < 15 || h >= 15.5 || new Date(z).getUTCDay() % 6 === 0) return null; done = true; const d = D.last(x.t), m = x.bid - p0; if (isNaN(A[d] ?? NaN) || Math.abs(m) < P.min * A[d]) return null;
      return { side: -Math.sign(m), dip: true, n: 2, w: P.w * A[d], g: P.g * A[d], tp: P.back * Math.abs(m), u: units(P.risk, P.w * A[d], x.S.uv), until: x.t + 4 * H }; } }); },
};
