import { resample, ema, atr } from '../engine.mjs';
export default {
  id: 'G011', day: 3, name: 'Loss Cut Ladder', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'आम grid नुकसान में trade जोड़ती है, यह नुकसान में trade काटती है। 3 trade एक साथ, और भाव जितना उल्टा जाए उतने कम trade बचते हैं। निकलने की grid, घुसने की नहीं।',
  plan: {
    'शुरुआत': 'D1 EMA50 के ऊपर gold, H4 में गिरावट (कम से कम 3 candle EMA20 के नीचे), फिर H4 candle EMA20 के ऊपर बंद → 3 BUY एक साथ (नीचे के trend में SELL)',
    'Lot / Level': '3 × 0.01 = 0.03, इससे ज़्यादा कभी नहीं। कोई नया trade नहीं जुड़ता',
    'Loss काटने की सीढ़ी': 'पहला trade 0.5 ATR (H4) पर कटे, दूसरा 1 ATR पर, तीसरा 1.5 ATR पर',
    'Profit': 'पहला trade 1.5 ATR पर बंद, दूसरा 3 ATR पर, तीसरा खुला चलता है (SL सबसे अच्छे भाव से 3 ATR पीछे)',
    'Loss की हद': 'तीनों कट जाएँ तो कुल 3 ATR × 0.01 lot। एक साथ एक SL रखते तो 4.5 ATR जाता',
    'Weekend': 'शुक्रवार की आख़िरी candle का signal छोड़ देते हैं' },
  sabak: 'नुकसान में trade काटना अकेले काफ़ी नहीं: साढ़े 5 साल में कुल सिर्फ़ $146, और 2026 में −$757 व DD $2,133। लगभग सारा profit अकेले 2025 (+$995) का है।',
  params: { emaD: 50, emaH: 20, pull: 3, slStep: 0.5, tpStep: 1.5, trail: 3 }, vary: ['emaD', 'emaH', 'slStep', 'tpStep', 'trail'],
  make(P) { let H4, D, E, EH, A, side = 0, a = 0, best = 0, last = -1; return {
    init(x) { H4 = resample(x.B, 240); D = resample(x.B, 1440); E = ema(D.c, Math.round(P.emaD)); EH = ema(H4.c, Math.round(P.emaH)); A = atr(H4, 14); },
    onBar(x) {
      const k = H4.last(x.t), d = D.last(x.t); if (k < 40 || isNaN(E[d] ?? NaN)) return;
      if (x.nPos) { if (side > 0 ? x.bid > best : x.bid < best) { best = x.bid; const sl = side > 0 ? best - P.trail * a : best + P.trail * a + x.spread; for (const p of x.basket().pos) if (p.tag === 2) p.sl = side > 0 ? Math.max(p.sl, sl) : Math.min(p.sl, sl); } return; }
      if (k === last) return; last = k; const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return;
      const s = D.c[d] > E[d] ? 1 : -1; if ((H4.c[k] - EH[k]) * s <= 0) return; for (let j = 1; j <= P.pull; j++) if ((H4.c[k - j] - EH[k - j]) * s >= 0) return;
      side = s; a = A[k]; best = x.bid; const e = s > 0 ? x.ask : x.bid; for (let j = 0; j < 3; j++) x.market(s, 1, { sl: e - s * P.slStep * a * (j + 1), tp: j < 2 ? e + s * P.tpStep * a * (j + 1) : null, tag: j });
    } }; },
};
