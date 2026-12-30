import { resample, atr, sma } from '../engine.mjs';
import { OTH, DAY, units, fresh, ladder } from '../kit.mjs';
export default {
  id: 'G053', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $30)', name: 'Fib Pullback Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'बड़ी चाल के बाद भाव अक्सर 38%, 50% या 62% तक सुस्ताता है, फिर आगे बढ़ता है। इन तीन लाइनों पर ही LIMIT, और 78.6% टूटे तो मान लो कि चाल ख़त्म।',
  plan: {
    'शुरुआत': 'H4 के पिछले 30 candle में 4 ATR या बड़ी चाल, trend (D1 50 दिन का औसत) की तरफ़, और नया high पिछले 6 candle में बना → 38.2% पर LIMIT',
    'Gap': 'अगले LIMIT 50% और 61.8% पर',
    'Lot / Level': 'सिर्फ़ 3 level; lot = $30 ÷ पहले SL की दूरी, कभी नहीं बढ़ता। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'भाव पुराने high (SELL में low) पर लौटे → सब बंद। 10 दिन में न लौटे तो भी बंद',
    'Loss की हद': 'सबका एक SL 78.6% पर। Order 5 दिन पुराने हों तो हटाओ; एक चाल पर 1 ही कोशिश' },
  sabak: '56% जीत के बाद भी −$320: 96 बार target मिला (+$5,628), 79 बार SL लगा (−$5,893)। Fibonacci की लाइनों पर gold ख़ास नहीं रुकता। छह में से एक भी जाँच पास नहीं।',
  params: { look: 30, imp: 4, n: 50, slF: 0.786, risk: 30 }, vary: ['look', 'imp', 'n', 'slF', 'risk'],
  make(P) { let D, M, Q, A4, used = -1; const nw = fresh(); return ladder({
    init(x) { D = resample(x.B, 1440); M = sma(D.c, Math.round(P.n)); Q = resample(x.B, 240); A4 = atr(Q, 14); },
    sig(x) { const k = Q.last(x.t); if (!nw(k)) return null; const d = D.last(x.t), L = Math.round(P.look); if (k < L || isNaN(M[d] ?? NaN)) return null; const s = D.c[d] > M[d] ? 1 : -1, hi = s > 0 ? Q.h : Q.l, lo = s > 0 ? Q.l : Q.h;
      let ih = k - L + 1; for (let j = ih + 1; j <= k; j++) if (s * (hi[j] - hi[ih]) >= 0) ih = j; let il = k - L + 1; for (let j = il + 1; j <= ih; j++) if (s * (lo[j] - lo[il]) <= 0) il = j;
      const I = s * (hi[ih] - lo[il]); if (k - ih >= 6 || !(I >= P.imp * A4[k]) || Q.t[ih] === used) return null; const at = hi[ih] - s * 0.382 * I, w = (P.slF - 0.382) * I;
      if (!(w > 0.236 * I)) return null; return { side: s, at, dip: true, n: 3, g: 0.118 * I, w, tp: 0.382 * I, u: units(P.risk, w, x.S.uv), oUntil: x.t + 5 * DAY, until: x.t + 10 * DAY, key: Q.t[ih] }; },
    flat(x, r, st) { used = st.key; } }); },
};
