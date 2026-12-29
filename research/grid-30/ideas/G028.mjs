import { resample, atr, sma, highest } from '../engine.mjs';
export default {
  id: 'G028', day: 7, name: 'Paper Level Dip Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'आम dip grid पहली छोटी गिरावट पर ही BUY कर लेती है और असली गिरावट तक lot भर चुके होते हैं। यहाँ पहले level सिर्फ़ कागज़ पर गिने जाते हैं। gold 20 दिन के high से पूरे 2 ATR गिर जाए, जहाँ trend वाले डरकर निकलते हैं, तब असली BUY शुरू। वह भी सिर्फ़ तब जब बड़ा trend ऊपर हो।',
  plan: {
    'शुरुआत': 'रोज़ 07:00 UTC (12:30 IST) पर नए order: D1 बंद भाव 100 दिन के औसत से ऊपर हो तो 20 दिन के high से 2 D1 ATR नीचे BUY LIMIT। भाव पहले से नीचे हो तो उसी समय BUY। SELL नहीं',
    'कागज़ी level': '20 दिन के high से 2 ATR तक की गिरावट में कोई असली trade नहीं',
    'Gap': '0.5 D1 ATR: असली level high से 2, 2.5 और 3 ATR नीचे',
    'Lot / Level': 'हर trade 0.01। level = $75 ÷ D1 ATR, ज़्यादा से ज़्यादा 3। Gold ज़्यादा उछले तो 2 या 1 ही level',
    'Profit': 'भाव high से 1 ATR नीचे तक लौट आए → सब बंद। 10 दिन में न लौटे → जो मिले उस पर बंद',
    'Loss की हद': 'सबका SL high से 4 ATR नीचे। D1 100 दिन के औसत से नीचे बंद हो → सब बंद। घाटे में बंद हुई basket के बाद 5 दिन छुट्टी' },
  sabak: 'गहरी गिरावट का इंतज़ार उल्टा पड़ा: 34 बार target मिला (+$2,293), पर 27 बार SL लगा (−$2,450)। 51% basket जीतीं, फिर भी कुल −$334, यानी Win % से धोखा मत खाना। Gold 2 ATR गिर जाए तो अक्सर और गिरता है। छह में से एक भी जाँच पास नहीं।',
  params: { n: 100, look: 20, first: 2, gap: 0.5, sl: 4, tp: 1, life: 10, risk: 75, levels: 3, cool: 5 }, vary: ['n', 'look', 'first', 'gap', 'sl', 'tp', 'life'],
  make(P) { let D, A, M, HH, dd = -1, until = 0, t0 = 0; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); HH = highest(D.h, Math.round(P.look)); },
    onBar(x) {
      if (x.nPos && x.t - t0 >= P.life * 864e5) x.closeAll('time');
      const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5; if (q === dd || h < 7 || h >= 8) return; const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return; dd = q;
      const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return; if (!(D.c[d] > M[d])) { x.cancel(); if (x.nPos) x.closeAll('trend'); return; }
      if (x.nPos) return; x.cancel(); if (x.t < until) return;
      const a = A[d], sl = HH[d] - P.sl * a, tp = HH[d] - P.tp * a, L = Math.min(P.levels, Math.round(P.risk / (a * x.S.uv)));
      for (let j = 0; j < L; j++) { const e = HH[d] - (P.first + P.gap * j) * a; if (e - sl < 0.25 * a) continue; // SL se chipka level nahi
        if (x.ask > e) x.pend(1, e, 1, { sl, tp }); else if (x.bid - sl >= 0.25 * a) x.market(1, 1, { sl, tp }); }
    },
    onFill(x) { if (x.basket().n === 1) t0 = x.t; },
    onFlat(x, r) { x.cancel(); if (r.pl < 0) until = x.t + P.cool * 864e5; } }; },
};
