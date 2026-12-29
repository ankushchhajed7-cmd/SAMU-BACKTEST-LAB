import { resample, atr, ema } from '../engine.mjs';
export default {
  id: 'G027', day: 7, name: 'Eight Hour Test Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'सही trade अक्सर जल्दी profit दिखाता है, ग़लत trade लटका रहता है। तो हर नए trade की 8 घंटे की परीक्षा: तब तक profit में न आए तो SL का इंतज़ार किए बिना बंद। पास होने वाले ही टिकते हैं और उन्हीं के ऊपर अगला level जुड़ता है।',
  plan: {
    'शुरुआत': 'D1 बंद भाव EMA50 से ऊपर → सिर्फ़ BUY, नीचे → सिर्फ़ SELL। H4 candle trend की तरफ़ बंद हो और उसका शरीर H4 ATR का आधा या ज़्यादा हो → 0.01 का 1 trade। समय 04, 08, 12, 16 UTC (IST 09:30, 13:30, 17:30, 21:30); शुक्रवार 12 UTC के बाद नहीं',
    '8 घंटे की परीक्षा': 'trade खुलने के 8 घंटे बाद profit में नहीं → तुरंत बंद। profit में → टिका रहेगा',
    'Gap': 'भाव से नहीं, परीक्षा से: पिछला trade पास हो तभी अगला खुल सकता है (एक समय में सिर्फ़ 1 trade परीक्षा में)',
    'Lot / Level': 'हर trade 0.01, ज़्यादा से ज़्यादा 5 एक साथ',
    'Profit': 'कोई TP नहीं; हर trade का SL = उसका सबसे अच्छा भाव − 3 H4 ATR, आगे ही खिसकता है',
    'Loss की हद': 'हर trade का SL 1 H4 ATR। दिन में 2 trade घाटे में बंद → कल तक छुट्टी। D1 trend पलटे → सब बंद' },
  sabak: '8 घंटे की परीक्षा ने profit ज़्यादा काटा, DD कम: परीक्षा के साथ +$4,209 और DD $1,421, बिना परीक्षा +$6,725 और DD $1,977। 2021–23 दोनों तरह से घाटे में (करीब −$510), तीनों साल minus। Win सिर्फ़ 22%, सारी कमाई 2025–26 की तेज़ी की है।',
  params: { emaD: 50, body: 0.5, sl: 1, test: 8, trail: 3, maxN: 5, dayLoss: 2 }, vary: ['emaD', 'body', 'sl', 'test', 'trail'],
  make(P) { let H4, D, E, A, last = -1, side = 0, dn = -1, bad = 0, op = [], no = 0; return {
    init(x) { H4 = resample(x.B, 240); D = resample(x.B, 1440); E = ema(D.c, Math.round(P.emaD)); A = atr(H4, 14); },
    onBar(x) {
      const q = Math.floor(x.t / 864e5); if (q !== dn) { dn = q; bad = 0; }
      for (const p of op.slice()) { const T = p.tag;
        if (!T.ok && x.t - p.t >= P.test * 36e5) { if (p.C + p.K * x.bid > 0) T.ok = true; else { x.close(p, 'test fail'); continue; } }
        if (side > 0 ? x.bid > T.best : x.bid < T.best) { T.best = x.bid; const z = side > 0 ? T.best - P.trail * T.a : T.best + P.trail * T.a + x.spread; p.sl = side > 0 ? Math.max(p.sl, z) : Math.min(p.sl, z); } }
      const k = H4.last(x.t); if (k === last) return; last = k; const d = D.last(x.t); if (k < 20 || isNaN(E[d] ?? NaN)) return;
      const tr = D.c[d] > E[d] ? 1 : -1; if (op.length && tr !== side) x.closeAll('trend');
      const h = Math.floor((x.t - q * 864e5) / 36e5), wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6 || h < 4 || h >= 20 || (wd === 5 && h >= 16)) return;
      if (bad >= P.dayLoss || op.length >= P.maxN || op.some((p) => !p.tag.ok) || !((H4.c[k] - H4.o[k]) * tr >= P.body * A[k])) return;
      side = tr; const a = A[k], e = side > 0 ? x.ask : x.bid; x.market(side, 1, { b: 'S' + no++, sl: e - side * P.sl * a, tag: { ok: false, best: x.bid, a } }); // har trade apna basket: Win % trade ke hisaab se
    },
    onFill(x, p) { op.push(p); }, onClose(x, p, why, pl) { op = op.filter((q) => q !== p); if (pl <= 0) bad++; } }; },
};
