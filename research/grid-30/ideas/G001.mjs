import { resample, sma, stdev, atr, adx } from '../engine.mjs';
export default {
  id: 'G001', day: 1, name: 'Mean Return Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'भाव अपने 10 दिन के औसत से बहुत दूर खिंच जाए तभी grid शुरू, औसत पर लौटते ही सब बंद। हर वक़्त trade नहीं, सिर्फ़ खिंचे हुए बाज़ार में।',
  plan: {
    'शुरुआत': 'H4 के 60 candle (10 दिन) का औसत। भाव औसत से 2 SD नीचे → BUY grid, 2 SD ऊपर → SELL grid',
    'Filter': 'H4 ADX 25 से कम हो तभी नई grid (तेज़ trend में नहीं)',
    'Gap': 'D1 ATR का आधा (बाज़ार शांत तो छोटा, तेज़ तो बड़ा)',
    'Lot / Level': 'हर trade 0.01, ज़्यादा से ज़्यादा 5 level, lot कभी नहीं बढ़ता',
    'Profit': 'भाव 10 दिन के औसत पर लौटे → पूरी basket बंद',
    'Loss की हद': 'आख़िरी level से 1.5 gap आगे सबका SL। 10 दिन में न लौटे तो भी बंद',
    'SL के बाद': '3 दिन कोई नई grid नहीं' },
  sabak: 'Gold पर उल्टी दिशा की grid फँसती है: 21 SL (−$7,719) ने target पर मिली 101 जीत (+$5,833) का profit खा लिया। यही नियम AUDCAD पर अच्छा चला।',
  params: { len: 60, z: 2, adxMax: 25, gapAtr: 0.5, levels: 5, slGap: 1.5, days: 10, rest: 3 }, vary: ['len', 'z', 'adxMax', 'gapAtr', 'slGap', 'days'],
  make(P) { let H4, D, M, SD, A, X, side = 0, t0 = 0, wait = 0; return {
    init(x) { H4 = resample(x.B, 240); D = resample(x.B, 1440); M = sma(H4.c, Math.round(P.len)); SD = stdev(H4.c, Math.round(P.len)); A = atr(D, 14); X = adx(H4, 14); },
    onBar(x) {
      const k = H4.last(x.t), d = D.last(x.t); if (k < 100 || d < 20) return;
      if (x.nPos) { if (side > 0 ? x.bid >= M[k] : x.ask <= M[k]) x.closeAll('mean'); else if (x.t - t0 > P.days * 864e5) x.closeAll('time'); return; }
      if (x.t < wait || !(X[k] < P.adxMax)) return; const z = (x.bid - M[k]) / SD[k]; if (Math.abs(z) < P.z) return;
      side = z < 0 ? 1 : -1; t0 = x.t; const g = A[d] * P.gapAtr, e = side > 0 ? x.ask : x.bid, sl = e - side * g * (P.levels - 1 + P.slGap);
      x.market(side, 1, { sl }); for (let i = 1; i < P.levels; i++) x.pend(side, e - side * g * i, 1, { sl });
    },
    onFlat(x, r) { x.cancel(); if (r.why === 'sl') wait = x.t + P.rest * 864e5; } }; },
};
