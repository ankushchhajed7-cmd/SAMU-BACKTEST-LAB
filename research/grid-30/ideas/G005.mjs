import { resample, ema, atr, highest, lowest } from '../engine.mjs';
export default {
  id: 'G005', day: 2, name: 'Risk Budget Profit Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'G003 की दो कमी सुधारने की कोशिश। (1) बाज़ार एक ही जगह घूम रहा हो तो trade मत लो, (2) gold ज़्यादा उछल रहा हो तो कम trade जोड़ो, ताकि DD न बढ़े।',
  plan: {
    'शुरुआत': 'H4 का भाव पिछले 20 candle का high तोड़े और D1 EMA50 के ऊपर → BUY (low तोड़े और नीचे → SELL)',
    'Filter': 'पिछले 20 दिन की चाल "सीधी" हो: असली दूरी ÷ रोज़ की कुल हलचल 0.30 से ज़्यादा, और उसी दिशा में',
    'Gap': 'भाव 1 ATR (H4) profit में जाए → एक और 0.01 उसी तरफ़',
    'Lot / Level': 'हर trade 0.01। कितने level, यह $100 का risk budget तय करता है: $100 ÷ (2 ATR का $)। शांत gold में 5 तक, बहुत तेज़ gold में सिर्फ़ 1-2',
    'Profit': 'कोई fixed TP नहीं; trailing SL ही profit लॉक करता है',
    'Loss की हद': 'पहले trade का SL 2 ATR। उसके बाद सबका SL = सबसे अच्छा भाव − 2 ATR' },
  sabak: 'DD $1,151 (G003) से घटकर $556 हुआ, पर profit भी $2,559 से घटकर $1,082 रह गया। असली कमी वैसी ही रही: 2021–23 में −$438, यानी G003 से भी कमज़ोर।',
  params: { don: 20, emaD: 50, er: 0.3, step: 1, trail: 2, budget: 100, adds: 4 }, vary: ['don', 'emaD', 'er', 'step', 'trail', 'budget'],
  make(P) { let H4, D, E, A, HI, LO, ER, side = 0, a = 0, best = 0, last = -1; const N = 20; return {
    init(x) { H4 = resample(x.B, 240); D = resample(x.B, 1440); E = ema(D.c, Math.round(P.emaD)); A = atr(H4, 14); HI = highest(H4.h, Math.round(P.don)); LO = lowest(H4.l, Math.round(P.don));
      ER = new Float64Array(D.n).fill(NaN); for (let i = N; i < D.n; i++) { let q = 0; for (let j = i - N + 1; j <= i; j++) q += Math.abs(D.c[j] - D.c[j - 1]); ER[i] = q ? (D.c[i] - D.c[i - N]) / q : 0; } }, // + = upar seedhi chaal, − = neeche
    onBar(x) {
      const k = H4.last(x.t), d = D.last(x.t); if (k < 30 || isNaN(E[d] ?? NaN) || isNaN(ER[d] ?? NaN)) return;
      if (x.nPos) { if (side > 0 ? x.bid > best : x.bid < best) { best = x.bid; const sl = side > 0 ? best - P.trail * a : best + P.trail * a + x.spread; for (const p of x.basket().pos) p.sl = side > 0 ? Math.max(p.sl, sl) : Math.min(p.sl, sl); } return; }
      if (k === last) return; last = k; const up = H4.c[k] > HI[k - 1] && D.c[d] > E[d] && ER[d] >= P.er, dn = H4.c[k] < LO[k - 1] && D.c[d] < E[d] && ER[d] <= -P.er; if (!up && !dn) return;
      side = up ? 1 : -1; a = A[k]; best = x.bid; const e = side > 0 ? x.ask : x.bid, sl = e - side * P.trail * a, lv = Math.max(1, Math.min(P.adds + 1, Math.floor(P.budget / (P.trail * a * x.S.uv))));
      x.market(side, 1, { sl }); for (let i = 1; i < lv; i++) x.pend(side, e + side * P.step * a * i, 1, { sl: e + side * (P.step * a * i - P.trail * a) });
    },
    onFill(x, p) { if (x.basket().n > 1) for (const q of x.basket().pos) q.sl = side > 0 ? Math.max(q.sl, p.sl) : Math.min(q.sl, p.sl); },
    onFlat(x) { x.cancel(); } }; },
};
