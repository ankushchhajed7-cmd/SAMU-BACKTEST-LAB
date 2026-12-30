import { resample, atr } from '../engine.mjs';
import { nyOff } from './G010.mjs';
import { OTH, H, DAY, dayNo, units, ladder } from '../kit.mjs';
export default {
  id: 'G049', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $20)', name: 'NY Afternoon Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'जो दिन दोपहर तक एक ही तरफ़ भागता रहे और अपने किनारे के पास ही खड़ा हो, वह अक्सर बंद भी उधर ही होता है। सिर्फ़ आख़िरी ढाई घंटे का trade।',
  plan: {
    'शुरुआत': 'NY 14:00 (IST गर्मी 23:30, सर्दी 00:30): दिन की चाल 0.5 D1 ATR से बड़ी, और भाव दिन के किनारे से दायरे के चौथाई के अंदर → उसी तरफ़ trade',
    'Gap': '0.1 D1 ATR',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $20 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'NY 16:30 पर सब बंद',
    'Loss की हद': 'SL 0.25 D1 ATR; हर नए level पर सबका SL आगे' },
  sabak: 'दोपहर तक भागा दिन आख़िरी ढाई घंटे में आगे नहीं भागता: 402 trade में −$76। New York की चाल सुबह की टूट पर पकड़नी पड़ती है, आख़िर में नहीं।',
  params: { min: 0.5, near: 0.25, w: 0.25, g: 0.1, risk: 20, levels: 3 }, vary: ['min', 'near', 'w', 'g', 'risk'],
  make(P) { let D, A, dn = -1, o0, hi, lo, done; return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    tick(x) { const q = dayNo(x.t), i = x.i; if (q !== dn) { dn = q; o0 = x.bid; hi = lo = x.bid; done = false; } else { hi = Math.max(hi, x.B.h[i - 1]); lo = Math.min(lo, x.B.l[i - 1]); } },
    sig(x) { const off = nyOff(x.t), z = x.t + off * H, q = Math.floor(z / DAY), h = (z - q * DAY) / H; if (done || h < 14 || h >= 14.5 || new Date(z).getUTCDay() % 6 === 0) return null; done = true; const d = D.last(x.t), mv = x.bid - o0, s = Math.sign(mv); if (isNaN(A[d] ?? NaN) || Math.abs(mv) < P.min * A[d] || (s > 0 ? hi - x.bid : x.bid - lo) > P.near * (hi - lo)) return null;
      return { side: s, w: P.w * A[d], g: P.g * A[d], n: P.levels, u: units(P.risk, P.w * A[d], x.S.uv), until: q * DAY - off * H + 16.5 * H }; } }); },
};
