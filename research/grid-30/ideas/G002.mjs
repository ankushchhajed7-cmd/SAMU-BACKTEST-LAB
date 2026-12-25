import { resample, ema, atr, rsi } from '../engine.mjs';
export default {
  id: 'G002', day: 1, name: 'Trend Dip Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'Grid सिर्फ़ बड़े trend की तरफ़। Gold ऊपर जा रहा है तो गिरावट में BUY grid, SELL grid कभी नहीं (और उल्टा)। फँसने की सबसे बड़ी वजह ही हट जाती है।',
  plan: {
    'शुरुआत': 'D1 भाव EMA50 के ऊपर → सिर्फ़ BUY; नीचे → सिर्फ़ SELL। H1 RSI 40 से नीचे (SELL में 60 से ऊपर) आए तब पहला trade',
    'Gap': 'H4 ATR × 1 (gold शांत तो छोटा, तेज़ तो बड़ा)',
    'Lot / Level': 'हर trade 0.01, ज़्यादा से ज़्यादा 4 level',
    'Profit': 'सब trade के औसत भाव से 1 ATR आगे → पूरी basket बंद',
    'Loss की हद': 'आख़िरी level से 1 ATR आगे सबका SL',
    'Trend पलटे': 'D1 EMA50 की दूसरी तरफ़ बंद हो → basket तुरंत बंद' },
  sabak: 'Trend की तरफ़ grid भी 2021–24 में हर साल घाटे में रही, 78% जीत के बाद भी। Win % देखकर धोखा मत खाना।',
  params: { emaD: 50, rsiLo: 40, gapAtr: 1, levels: 4, tpAtr: 1, slAtr: 1 }, vary: ['emaD', 'rsiLo', 'gapAtr', 'tpAtr', 'slAtr'],
  make(P) { let H1, H4, D, E, A, R, side = 0, a = 0, last = -1;
    const tp = (x) => { const b = x.basket(); b.tp = b.u * x.S.uv * a * P.tpAtr; };
    return {
    init(x) { H1 = resample(x.B, 60); H4 = resample(x.B, 240); D = resample(x.B, 1440); E = ema(D.c, Math.round(P.emaD)); A = atr(H4, 14); R = rsi(H1.c, 14); },
    onFill(x) { tp(x); },
    onBar(x) {
      const h = H1.last(x.t), k = H4.last(x.t), d = D.last(x.t); if (h < 20 || k < 20 || isNaN(E[d] ?? NaN)) return; const tr = D.c[d] > E[d] ? 1 : -1;
      if (x.nPos) { if (tr !== side) x.closeAll('flip'); return; } if (h === last) return; last = h;
      if (tr > 0 ? R[h] >= P.rsiLo : R[h] <= 100 - P.rsiLo) return;
      side = tr; a = A[k]; const g = a * P.gapAtr, e = side > 0 ? x.ask : x.bid, sl = e - side * (g * (P.levels - 1) + a * P.slAtr);
      x.market(side, 1, { sl }); for (let i = 1; i < P.levels; i++) x.pend(side, e - side * g * i, 1, { sl });
    },
    onFlat(x) { x.cancel(); } }; },
};
