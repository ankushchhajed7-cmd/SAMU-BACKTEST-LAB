import { resample, ema, atr, highest, lowest } from '../engine.mjs';
export default {
  id: 'G003', day: 1, name: 'Profit Side Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'उल्टी grid: नुकसान में trade नहीं जोड़ते, सिर्फ़ profit में जोड़ते हैं। गलत निकले तो 1 trade का छोटा loss, सही निकले तो 5 trade का बड़ा profit।',
  plan: {
    'शुरुआत': 'H4 का भाव पिछले 20 candle का high तोड़े और D1 EMA50 के ऊपर → BUY (low तोड़े और नीचे → SELL)',
    'Gap': 'भाव 1 ATR (H4) profit में जाए → एक और 0.01 उसी तरफ़',
    'Lot / Level': 'हर trade 0.01, पहला + 4 और = 5 तक',
    'Profit': 'कोई fixed TP नहीं; trailing SL ही profit लॉक करता है',
    'Loss की हद': 'पहले trade का SL 2 ATR। हर नए trade पर सबका SL = सबसे अच्छा भाव − 2 ATR',
    'जोखिम': 'एक बार में ज़्यादा से ज़्यादा 1 trade जितना (2 ATR) शुरुआती loss' },
  sabak: 'Profit में trade जोड़ना gold पर काम करता है (+$2,559, PF 1.49)। कमी: 2021–23 में −$354, और DD $1,151 अभी भी बड़ा।',
  params: { don: 20, emaD: 50, step: 1, adds: 4, trail: 2 }, vary: ['don', 'emaD', 'step', 'trail'],
  make(P) { let H4, D, E, A, HI, LO, side = 0, a = 0, best = 0, last = -1; return {
    init(x) { H4 = resample(x.B, 240); D = resample(x.B, 1440); E = ema(D.c, Math.round(P.emaD)); A = atr(H4, 14); HI = highest(H4.h, Math.round(P.don)); LO = lowest(H4.l, Math.round(P.don)); },
    onBar(x) {
      const k = H4.last(x.t), d = D.last(x.t); if (k < 30 || isNaN(E[d] ?? NaN)) return;
      if (x.nPos) { if (side > 0 ? x.bid > best : x.bid < best) { best = x.bid; const sl = side > 0 ? best - P.trail * a : best + P.trail * a + x.spread; for (const p of x.basket().pos) p.sl = side > 0 ? Math.max(p.sl, sl) : Math.min(p.sl, sl); } return; }
      if (k === last) return; last = k; const up = H4.c[k] > HI[k - 1] && D.c[d] > E[d], dn = H4.c[k] < LO[k - 1] && D.c[d] < E[d]; if (!up && !dn) return;
      side = up ? 1 : -1; a = A[k]; best = x.bid; const e = side > 0 ? x.ask : x.bid, sl = e - side * P.trail * a;
      x.market(side, 1, { sl }); for (let i = 1; i <= P.adds; i++) x.pend(side, e + side * P.step * a * i, 1, { sl: e + side * (P.step * a * i - P.trail * a) });
    },
    onFill(x, p) { if (x.basket().n > 1) for (const q of x.basket().pos) q.sl = side > 0 ? Math.max(q.sl, p.sl) : Math.min(q.sl, p.sl); },
    onFlat(x) { x.cancel(); } }; },
};
