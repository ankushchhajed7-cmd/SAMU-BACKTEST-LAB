import { resample, atr, sma } from '../engine.mjs';
export default {
  id: 'G030', day: 8, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $30)', name: 'Fake Break Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'Day 2 में देखा था कि gold की ज़्यादातर टूट झूठी निकलती है (G007 में 234 में से 206 पर SL)। तो टूट के साथ नहीं, झूठी टूट के बाद चलो: तेज़ी वाले बाज़ार में भाव कल के low के नीचे जाए, वहाँ लोगों के SL लगें, और फिर एक घंटे की candle वापस ऊपर बंद हो जाए → BUY, और profit की तरफ़ छोटी सीढ़ी।',
  plan: {
    'शुरुआत': 'D1 बंद भाव 100 दिन के औसत से ऊपर: आज भाव कल के low से कम से कम 0.1 D1 ATR नीचे जाए, फिर H1 candle कल के low के ऊपर बंद हो → BUY। औसत से नीचे: कल के high पर इसका उल्टा, SELL',
    'समय': 'दिन 22:00 UTC (03:30 IST) से गिना जाता है; signal 18:00 UTC (23:30 IST) तक। दिन में 1 कोशिश',
    'Filter': 'SL 1 D1 ATR से दूर पड़े तो trade नहीं',
    'Gap': 'भाव आधा D1 ATR profit में जाए → एक और trade उसी तरफ़',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level। हर level का lot = $30 ÷ पहले SL की दूरी, 0.01 से 0.05; 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; सबका SL = सबसे अच्छा भाव − 1 D1 ATR, साथ-साथ चलता है। 5 दिन बाद सब बंद',
    'Loss की हद': 'पहला SL आज के low से 0.1 ATR नीचे (SELL में आज के high से ऊपर), यानी करीब $30' },
  sabak: 'फेल। 248 में से सिर्फ़ 25% basket जीतीं: 197 बार SL लगा (−$6,034), और 5 दिन टिकने वाली 51 basket ने कमाया (+$7,871)। अकेले 2021 में −$1,348 और DD $2,091, यानी DD कुल कमाई (+$1,836) से भी बड़ा। झूठी टूट के बाद भी gold अक्सर वहीं से नहीं पलटता।',
  params: { n: 100, poke: 0.1, pad: 0.1, gap: 0.5, trail: 1, life: 5, risk: 30, maxU: 5, levels: 3, maxD: 1 }, vary: ['n', 'poke', 'pad', 'gap', 'trail', 'life', 'risk'],
  make(P) { let D, A, M, H, dn = -1, hi, lo, done, lastK = -1, side = 0, a = 0, best = 0, tE = 0; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); H = resample(x.B, 60); },
    onBar(x) {
      const q = Math.floor((x.t + 72e5) / 864e5), s0 = q * 864e5 - 72e5, B = x.B, i = x.i;
      if (q !== dn) { dn = q; hi = -Infinity; lo = Infinity; done = false; } else { if (B.h[i - 1] > hi) hi = B.h[i - 1]; if (B.l[i - 1] < lo) lo = B.l[i - 1]; } // sirf aaj ki BAND candle
      const k = H.last(x.t), nayi = k !== lastK; lastK = k;
      if (x.nPos) {
        if (x.t - tE >= P.life * 864e5) { x.closeAll('time'); return; }
        if (side > 0 ? x.bid > best : x.bid < best) { best = x.bid; const sl = side > 0 ? best - P.trail * a : best + P.trail * a + x.spread; for (const p of x.basket().pos) p.sl = side > 0 ? Math.max(p.sl, sl) : Math.min(p.sl, sl); }
        return; }
      if (!nayi || done || k < 0 || H.t[k] < s0 || x.t - s0 > 20 * 36e5) return; const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return;
      const up = D.c[d] > M[d], c = H.c[k]; let sl;
      if (up) { if (!(lo < D.l[d] - P.poke * A[d] && c > D.l[d] && x.bid > D.l[d])) return; sl = lo - P.pad * A[d]; }
      else { if (!(hi > D.h[d] + P.poke * A[d] && c < D.h[d] && x.bid < D.h[d])) return; sl = hi + P.pad * A[d]; }
      done = true; const w = Math.abs(x.bid - sl); if (w > P.maxD * A[d]) return; const u = Math.min(P.maxU, Math.round(P.risk / (w * x.S.uv))); if (!u) return;
      side = up ? 1 : -1; a = A[d]; best = x.bid; tE = x.t; const e = up ? x.ask : x.bid, adj = up ? 0 : x.spread; x.market(side, u, { sl: sl + adj });
      for (let j = 1; j < P.levels; j++) { const g = side * P.gap * a * j; x.pend(side, e + g, u, { sl: x.bid + g - side * P.trail * a + adj }); }
    },
    onFill(x, p) { if (x.basket().n > 1) for (const r of x.basket().pos) r.sl = side > 0 ? Math.max(r.sl, p.sl) : Math.min(r.sl, p.sl), p.sl = side > 0 ? Math.max(r.sl, p.sl) : Math.min(r.sl, p.sl); },
    onFlat(x) { x.cancel(); } }; },
};
