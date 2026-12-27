import { resample, atr, ema } from '../engine.mjs';
export default {
  id: 'G020', day: 5, name: 'Core Harvest Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'असली grid वाली कमाई, पर सिर्फ़ trend की तरफ़। एक पक्का trade (core) trend के साथ चलता है, और नीचे की लाइनें हर छोटी गिरावट में ख़रीदकर एक gap ऊपर बेच देती हैं, बार-बार। भाव ऊपर जाए तो पूरी grid भी ऊपर खिसकती है।',
  plan: {
    'शुरुआत': 'D1 भाव EMA50 के ऊपर और EMA50 10 दिन पहले से ऊँचा → BUY grid (उल्टा हो तो SELL grid)। H4 की candle बंद होने पर जाँच',
    'Core': '0.01 का एक trade, कोई TP नहीं, SL के साथ चलता रहता है',
    'Gap': '0.5 D1 ATR, basket शुरू होते समय एक बार तय',
    'Lot / Level': 'सबसे ऊँची लाइन के नीचे 3 लाइन, हर एक पर 0.01 की LIMIT। कुल 0.04 तक',
    'Profit': 'हर लाइन वाला trade 1 gap ऊपर अपना profit लेता है, फिर उसी लाइन पर LIMIT दोबारा लगती है',
    'Grid खिसकना': 'भाव 1 gap और ऊपर → सब लाइनें और SL भी 1 gap ऊपर',
    'Loss की हद': 'सबका SL सबसे ऊँची लाइन से 4 gap (2 D1 ATR) नीचे। D1 trend पलटे तो सब बंद। SL लगे तो 3 दिन छुट्टी' },
  sabak: 'लाइनों वाले 728 में से 479 trade जीते (66%), फिर भी उनकी कुल कमाई सिर्फ़ +$15। लगभग सारा profit अकेले core trade का है (+$2,035)। छोटी-छोटी जीत दिखती अच्छी है, पैसा trend से आता है। DD $2,109।',
  params: { emaD: 50, slope: 10, gapA: 0.5, slG: 4, cool: 3 }, vary: ['emaD', 'gapA', 'slG'],
  make(P) { let H4, D, E, A, last = -1, side = 0, p0 = 0, g = 0, top = 0, until = 0; const S = Math.round(P.slG), sp = Math.round(P.slope); const lv = (k) => p0 + side * g * k;
    const line = (x, k) => { const have = (o) => o.tag === k; if (x.basket().pos.some(have) || x.pendings.some((p) => have(p.o))) return; x.pend(side, lv(k), 1, { tag: k, tp: lv(k + 1), sl: lv(top - S) }); };
    const fill = (x) => { x.cancel((p) => p.o.tag < top - S + 1); for (let k = top - 1; k > top - S; k--) line(x, k); for (const p of x.basket().pos) p.sl = lv(top - S); for (const p of x.pendings) p.o.sl = lv(top - S); };
    return {
    init(x) { H4 = resample(x.B, 240); D = resample(x.B, 1440); E = ema(D.c, Math.round(P.emaD)); A = atr(D, 14); },
    onBar(x) {
      if (x.nPos) { let m = false; while (side > 0 ? x.bid >= lv(top + 1) : x.ask <= lv(top + 1)) { top++; m = true; } if (m) fill(x); }
      const k = H4.last(x.t); if (k === last) return; last = k; const d = D.last(x.t); if (isNaN(E[d - sp] ?? NaN)) return;
      const s = D.c[d] > E[d] && E[d] > E[d - sp] ? 1 : D.c[d] < E[d] && E[d] < E[d - sp] ? -1 : 0;
      if (x.nPos) { if (side > 0 ? D.c[d] < E[d] : D.c[d] > E[d]) x.closeAll('trend'); return; }
      if (!s || x.t < until) return; side = s; g = P.gapA * A[d]; top = 0; p0 = s > 0 ? x.ask : x.bid; x.market(s, 1, { tag: 'core', sl: lv(-S) }); fill(x);
    },
    onClose(x, p, why) { if (why === 'tp' && x.basket().n && p.tag > top - S && p.tag < top) line(x, p.tag); }, // wahi line dobara; top abhi khiska to agli candle par theek
    onFlat(x, r) { x.cancel(); if (r.why === 'sl') until = x.t + P.cool * 864e5; } }; },
};
