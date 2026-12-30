import { resample, atr, sma } from '../engine.mjs';
import { OTH, DAY, units, fresh, ladder } from '../kit.mjs';
export default {
  id: 'G054', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $30)', name: 'Pin Bar Ladder', symbol: 'XAUUSD', others: OTH,
  soch: 'लंबी पूँछ वाली candle बताती है कि भाव नीचे गया और वहाँ से ज़ोर से ख़रीदा गया। Trend की तरफ़ ऐसी candle बने तो पूँछ के नीचे SL रखकर सीढ़ी।',
  plan: {
    'शुरुआत': 'H4 candle 1 ATR या बड़ी, नीचे की पूँछ उसका 60% या ज़्यादा, D1 50 दिन के औसत से ऊपर → BUY (नीचे के trend में ऊपर की पूँछ पर SELL)',
    'Gap': 'पहले SL जितनी दूरी profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $30 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; SL सबसे अच्छे भाव से 1.5 गुना SL की दूरी पर चलता है। 5 दिन बाद सब बंद',
    'Loss की हद': 'SL पूँछ के 0.1 ATR पार' },
  sabak: 'पूँछ वाली candle अकेले काफ़ी नहीं: 175 में 25% जीत, कुल +$849 और DD $946। 2021–23 में −$39, और आस-पास की सिर्फ़ 8% setting में दोनों हिस्से profit में।',
  params: { n: 50, tail: 0.6, big: 1, trail: 1.5, life: 5, risk: 30, levels: 3 }, vary: ['n', 'tail', 'big', 'trail', 'life', 'risk'],
  make(P) { let D, M, Q, A4; const nw = fresh(); return ladder({
    init(x) { D = resample(x.B, 1440); M = sma(D.c, Math.round(P.n)); Q = resample(x.B, 240); A4 = atr(Q, 14); },
    sig(x) { const k = Q.last(x.t); if (!nw(k)) return null; const d = D.last(x.t); if (isNaN(M[d] ?? NaN) || isNaN(A4[k])) return null; const s = D.c[d] > M[d] ? 1 : -1, R = Q.h[k] - Q.l[k], tail = s > 0 ? Math.min(Q.o[k], Q.c[k]) - Q.l[k] : Q.h[k] - Math.max(Q.o[k], Q.c[k]); if (R < P.big * A4[k] || tail < P.tail * R) return null;
      const w = s > 0 ? x.bid - Q.l[k] + 0.1 * A4[k] : Q.h[k] - x.bid + 0.1 * A4[k]; if (!(w > 5 * x.spread)) return null; return { side: s, w, g: w, n: P.levels, wAdd: P.trail * w, trail: P.trail * w, u: units(P.risk, w, x.S.uv), until: x.t + P.life * DAY }; } }); },
};
