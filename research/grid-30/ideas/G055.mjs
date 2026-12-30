import { resample, atr } from '../engine.mjs';
import { OTH, H, DAY, wd, hr, units } from '../kit.mjs';
export default {
  id: 'G055', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $50)', name: 'Strong Close Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'दिन बड़ा हो और भाव अपने किनारे पर ही बंद हो, यानी आख़िर तक ख़रीदने वाले हटे नहीं। अगले दिन उसी तरफ़ तीन बार में घुसो, पर दूसरा-तीसरा trade तभी जब पहला profit में हो।',
  plan: {
    'शुरुआत': 'कल का दायरा 1 D1 ATR या बड़ा, और बंद भाव दायरे के ऊपर वाले 20% में → BUY; नीचे वाले 20% में → SELL',
    'Gap': 'समय से: 00:00, 07:00 और 13:00 UTC (05:30, 12:30, 18:30 IST)। दूसरा और तीसरा सिर्फ़ profit में',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $50 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; अगले दिन 20:00 UTC (01:30 IST) पर सब बंद',
    'Loss की हद': 'हर trade का SL 0.75 D1 ATR' },
  sabak: 'मज़बूत बंद होने के अगले दिन कोई बढ़त नहीं मिली: 281 basket में कुल −$37, PF 1.00, यानी सिक्का उछालने जैसा। DD $1,785।',
  params: { big: 1, edge: 0.2, sl: 0.75, risk: 50, days: 1 }, vary: ['big', 'edge', 'sl', 'risk'],
  make(P) { let D, A, key = -1, side = 0, u = 0, w = 0, end = 0, dq = -1; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    onBar(x) { if (x.nPos && x.t >= end) x.closeAll('time'); const h = hr(x.t), q = Math.floor(x.t / DAY), k = [0, 7, 13].findIndex((s) => h >= s && h < s + 1); if (k < 0 || wd(x.t) % 6 === 0 || key === q * 3 + k) return; key = q * 3 + k;
      if (k === 0) { if (x.nPos) return; dq = -1; const d = D.last(x.t); if (isNaN(A[d] ?? NaN)) return; const R = D.h[d] - D.l[d], z = (D.c[d] - D.l[d]) / R; if (!(R >= P.big * A[d])) return; side = z >= 1 - P.edge ? 1 : z <= P.edge ? -1 : 0; w = P.sl * A[d]; u = units(P.risk, w, x.S.uv); if (!side || !u) return; dq = q; end = (q + P.days + (wd(x.t) === 5 ? 2 : 0)) * DAY + 20 * H; }
      else if (dq !== q || !x.nPos || x.pl() <= 0) return; x.market(side, u, { sl: x.bid - side * w + (side > 0 ? 0 : x.spread) }); } }; },
};
