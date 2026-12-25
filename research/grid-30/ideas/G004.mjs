import { resample, atr, adx, highest, lowest } from '../engine.mjs';
export default {
  id: 'G004', day: 1, name: 'Cage Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'पिछले 5 दिन का high-low एक पिंजरा है। नीचे वाले हिस्से में BUY, ऊपर वाले में SELL, बीच में profit। पिंजरा टूटा तो सब बंद।',
  plan: {
    'पिंजरा': 'पिछले 5 पूरे दिन का सबसे ऊपर और सबसे नीचे भाव',
    'Filter': 'H4 ADX 20 से कम हो तभी पिंजरा बनता है (बाज़ार शांत)',
    'Entry': '3 BUY LIMIT नीचे वाले 1/4 हिस्से में, 3 SELL LIMIT ऊपर वाले 1/4 में',
    'Lot / Level': 'हर trade 0.01, एक तरफ़ ज़्यादा से ज़्यादा 3 trade',
    'Profit': 'हर trade का TP = पिंजरे का बीच',
    'Loss की हद': 'पिंजरे से चौथाई चौड़ाई बाहर सबका SL',
    'नया पिंजरा': 'रोज़ सुबह, जब कोई trade खुला न हो' },
  sabak: 'Gold में 5 दिन का दायरा टिकता नहीं: 113 बार पिंजरा टूटा (−$6,381) और उस loss ने 126 जीत की कमाई (+$4,792) खा ली।',
  params: { box: 5, adxMax: 20, zone: 0.25, levels: 3, slBox: 0.25 }, vary: ['box', 'adxMax', 'zone', 'slBox'],
  make(P) { let D, H4, X, HI, LO, last = -1; return {
    init(x) { D = resample(x.B, 1440); H4 = resample(x.B, 240); X = adx(H4, 14); HI = highest(D.h, Math.round(P.box)); LO = lowest(D.l, Math.round(P.box)); },
    onBar(x) {
      const d = D.last(x.t), k = H4.last(x.t); if (d < 10 || d === last || x.nPos) return; last = d; x.cancel(); if (!(X[k] < P.adxMax)) return;
      const hi = HI[d], lo = LO[d], w = hi - lo, mid = (hi + lo) / 2; if (!(w > 10 * x.spread)) return;
      for (let i = 0; i < P.levels; i++) { const z = P.zone * w * (1 - i / (P.levels - 1)), b = lo + z, s = hi - z;
        if (b < x.ask) x.pend(1, b, 1, { sl: lo - P.slBox * w, tp: mid }); if (s > x.bid) x.pend(-1, s, 1, { sl: hi + P.slBox * w, tp: mid }); }
    },
    onFlat(x) { x.cancel(); } }; },
};
