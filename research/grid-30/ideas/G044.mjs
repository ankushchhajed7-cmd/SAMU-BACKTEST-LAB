import { resample, atr, sma } from '../engine.mjs';
import { OTH, H, DAY, wd, hr, units, ladder } from '../kit.mjs';
export default {
  id: 'G044', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $20)', name: 'Tokyo Open Ladder', symbol: 'XAUUSD', others: OTH,
  soch: 'New York की टूट (G010) चलती है, तो Tokyo की भी देखो। Tokyo के पहले एक घंटे का दायरा, सिर्फ़ trend की तरफ़ की टूट, London खुलने से पहले सब बंद।',
  plan: {
    'शुरुआत': '00:00 से 01:00 UTC (05:30 से 06:30 IST) का दायरा। D1 50 दिन के औसत से ऊपर → high पर BUY STOP, नीचे → low पर SELL STOP। 05:00 UTC (10:30 IST) तक न भरे तो हटाओ',
    'Filter': 'दायरा spread के 5 गुना से छोटा या 0.5 D1 ATR से बड़ा हो तो छुट्टी',
    'Gap': 'दायरे का आधा',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $20 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': '07:00 UTC (12:30 IST) पर सब बंद',
    'Loss की हद': 'SL दायरे की 1 चौड़ाई' },
  sabak: 'New York वाली बात Tokyo में नहीं चली: 943 में 23% जीत, 2021 से 2024 चारों साल घाटे में। जो +$115 बचा वह भी spread दुगना करने पर −$865 हो जाता है। छह में से एक भी जाँच पास नहीं।',
  params: { n: 50, len: 1, w: 1, g: 0.5, risk: 20, levels: 3 }, vary: ['n', 'len', 'w', 'g', 'risk'],
  make(P) { let D, A, M, dn = -1, hi, lo, done; return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
    tick(x) { const q = Math.floor(x.t / DAY); if (q !== dn) { dn = q; hi = -Infinity; lo = Infinity; done = false; } if (hr(x.t) < P.len) { hi = Math.max(hi, x.B.h[x.i]); lo = Math.min(lo, x.B.l[x.i]); } }, // yeh candle order lagne se pehle band
    sig(x) { const h = hr(x.t); if (done || h < P.len || wd(x.t) % 6 === 0) return null; done = true; const d = D.last(x.t), R = hi - lo; if (isNaN(M[d] ?? NaN) || h > P.len + 0.5 || !(R > 5 * x.spread) || R > 0.5 * A[d]) return null; const s = D.c[d] > M[d] ? 1 : -1, q = Math.floor(x.t / DAY) * DAY;
      return { side: s, at: s > 0 ? hi : lo, w: P.w * R, g: P.g * R, n: P.levels, u: units(P.risk, P.w * R, x.S.uv), oUntil: q + 5 * H, until: q + 7 * H }; } }); },
};
