import { resample, ema, atr, highest, lowest } from '../engine.mjs';
export default {
  id: 'G009', day: 3, name: 'Retest Profit Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'G003 की असली कमी सुधारने की कोशिश: वह टूटते ही भाव के पीछे भागता है, इसलिए झूठी टूट में पूरा 2 ATR जाता है। यहाँ भाव के टूटी हुई लाइन पर वापस आने का इंतज़ार करते हैं और पहला loss आधा रखते हैं।',
  plan: {
    'शुरुआत': 'H4 का भाव पिछले 20 candle का high तोड़े और D1 EMA50 के ऊपर → सीधे BUY नहीं। टूटी हुई लाइन पर BUY LIMIT (नीचे की टूट में SELL LIMIT)',
    'Order कब तक': '3 दिन में भाव वापस न आए, या D1 trend पलट जाए → order हटाओ। नई टूट हो तो order नई लाइन पर',
    'Gap': 'भाव 1 ATR (H4) profit में जाए → एक और 0.01 उसी तरफ़',
    'Lot / Level': 'हर trade 0.01, पहला + 4 और = 5 तक',
    'Profit': 'कोई fixed TP नहीं; सबका SL = सबसे अच्छा भाव − 2 ATR, साथ-साथ चलता है',
    'Loss की हद': 'पहले trade का SL टूटी लाइन से सिर्फ़ 1 ATR (G003 में 2 ATR था)',
    'Weekend': 'शुक्रवार की आख़िरी candle का signal छोड़ देते हैं' },
  sabak: 'G003 की कमी सुधरी: 2021–23 −$354 से +$536 हो गया। पर profit $2,559 से घटकर $1,904 रहा और DD $1,264 है, यानी G003 ($1,151) से छोटा नहीं हुआ।',
  params: { don: 20, emaD: 50, sl: 1, step: 1, adds: 4, trail: 2, life: 3 }, vary: ['don', 'emaD', 'sl', 'step', 'trail', 'life'],
  make(P) { let H4, D, E, A, HI, LO, side = 0, a = 0, best = 0, last = -1, tP = 0; return {
    init(x) { H4 = resample(x.B, 240); D = resample(x.B, 1440); E = ema(D.c, Math.round(P.emaD)); A = atr(H4, 14); HI = highest(H4.h, Math.round(P.don)); LO = lowest(H4.l, Math.round(P.don)); },
    onBar(x) {
      const k = H4.last(x.t), d = D.last(x.t); if (k < 30 || isNaN(E[d] ?? NaN)) return;
      if (x.nPos) { if (side > 0 ? x.bid > best : x.bid < best) { best = x.bid; const sl = side > 0 ? best - P.trail * a : best + P.trail * a + x.spread; for (const p of x.basket().pos) p.sl = side > 0 ? Math.max(p.sl, sl) : Math.min(p.sl, sl); } return; }
      if (k === last) return; last = k; const tr = D.c[d] > E[d] ? 1 : -1;
      if (x.pendings.length && (x.t - tP > P.life * 864e5 || tr !== side)) x.cancel();
      const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return;
      const up = H4.c[k] > HI[k - 1] && tr > 0, dn = H4.c[k] < LO[k - 1] && tr < 0; if (!up && !dn) return;
      const lv = up ? HI[k - 1] : LO[k - 1]; if (up ? x.bid <= lv : x.bid >= lv) return; // turant wapas: is baar chhodo
      x.cancel(); side = up ? 1 : -1; a = A[k]; tP = x.t; const e = up ? lv + x.spread : lv; x.pend(side, e, 1, { sl: e - side * P.sl * a, tag: 'pehla' });
    },
    onFill(x, p) {
      if (x.basket().n === 1 && p.tag === 'pehla') { best = x.bid; for (let i = 1; i <= P.adds; i++) x.pend(side, p.e + side * P.step * a * i, 1, { sl: p.e + side * (P.step * a * i - P.trail * a) }); return; }
      for (const q of x.basket().pos) q.sl = side > 0 ? Math.max(q.sl, p.sl) : Math.min(q.sl, p.sl); p.sl = x.basket().pos[0].sl; },
    onFlat(x) { x.cancel(); } }; },
};
