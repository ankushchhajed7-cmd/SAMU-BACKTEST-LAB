import { resample, sma, stdev, highest, lowest } from '../engine.mjs';
export default {
  id: 'G007', day: 2, name: 'Squeeze Break Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'बाज़ार बहुत सिकुड़ जाए तो अगली चाल अक्सर बड़ी होती है। दिशा का अंदाज़ा नहीं लगाते: दोनों तरफ़ STOP grid रखते हैं, जिधर टूटे उधर ही चलते हैं।',
  plan: {
    'शुरुआत': 'H4 Bollinger (20) की चौड़ाई पिछले 120 candle के सबसे छोटे 20% में → डिब्बा = पिछले 20 candle का high-low',
    'Entry': 'डिब्बे के ऊपर BUY STOP grid, नीचे SELL STOP grid। एक तरफ़ भरे तो दूसरी तरफ़ cancel',
    'Gap': 'डिब्बे की आधी चौड़ाई',
    'Lot / Level': 'हर trade 0.01, ज़्यादा से ज़्यादा 3 level, सिर्फ़ profit की तरफ़',
    'Profit': 'डिब्बे के किनारे से 2 चौड़ाई दूर सब बंद',
    'Loss की हद': 'पहले trade का SL डिब्बे का बीच (आधी चौड़ाई)। हर नए level पर सबका SL एक level पीछे; 3 level भरने पर loss लगभग शून्य',
    'Time stop': '7 दिन में target न आए तो सब बंद; order 3 दिन पुराने हों तो cancel' },
  sabak: '254 में से 222 basket SL पर कटीं (−$4,614), पूरा target सिर्फ़ 15 बार मिला (+$3,661)। Win सिर्फ़ 11%, सिकुड़न के बाद की ज़्यादातर टूट झूठी निकली।',
  params: { len: 20, look: 120, q: 0.2, gapW: 0.5, levels: 3, tpW: 2, days: 7, life: 3 }, vary: ['len', 'look', 'q', 'gapW', 'tpW', 'days'],
  make(P) { let H4, SQ, HI, LO, side = 0, t0 = 0, tP = 0, last = -1; const n = Math.round(P.len), L = Math.round(P.look); return {
    init(x) { H4 = resample(x.B, 240); const M = sma(H4.c, n), S = stdev(H4.c, n); HI = highest(H4.h, n); LO = lowest(H4.l, n); SQ = new Uint8Array(H4.n);
      for (let i = n + L; i < H4.n; i++) { const w = S[i] / M[i]; let c = 0; for (let j = i - L; j < i; j++) if (S[j] / M[j] < w) c++; SQ[i] = c / L <= P.q ? 1 : 0; } },
    onBar(x) {
      if (x.nPos) { if (x.t - t0 > P.days * 864e5) x.closeAll('time'); return; }
      const k = H4.last(x.t); if (k < 0 || k === last) return; last = k; if (x.pendings.length && x.t - tP > P.life * 864e5) x.cancel(); if (!SQ[k]) return;
      const hi = HI[k], lo = LO[k], w = hi - lo, g = P.gapW * w; if (!(w > 10 * x.spread) || x.bid >= hi || x.bid <= lo) return; x.cancel(); tP = x.t;
      for (let i = 0; i < P.levels; i++) { x.pend(1, hi + g * i + x.spread, 1, { sl: hi + g * (i - 1), tp: hi + P.tpW * w }); x.pend(-1, lo - g * i, 1, { sl: lo - g * (i - 1) + x.spread, tp: lo - P.tpW * w + x.spread }); }
    },
    onFill(x, p) { if (x.basket().n === 1) { side = p.side; t0 = x.t; x.cancel((q) => q.side !== side); } else for (const q of x.basket().pos) q.sl = side > 0 ? Math.max(q.sl, p.sl) : Math.min(q.sl, p.sl); },
    onFlat(x) { x.cancel(); } }; },
};
