import { resample, atr, highest, lowest } from '../engine.mjs';
export default {
  id: 'G019', day: 5, name: 'Half Insurance Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'G016 में 3 दिन में $1,785 का खुला profit वापस चला गया था। यहाँ बड़ा trend पकड़ने वाली सीढ़ी को काटते नहीं, उसका बीमा करते हैं: ख़तरे का पहला इशारा मिले तो आधे lot की उल्टी hedge, इशारा हटे तो hedge बंद। Hedge कभी आधे से ज़्यादा नहीं, कभी दूसरी नहीं।',
  plan: {
    'शुरुआत': 'रोज़ एक बार 01:00 UTC (06:30 IST): D1 का बंद भाव पिछले 50 दिन का सबसे ऊँचा → BUY 0.02; सबसे नीचा → SELL 0.02',
    'Gap': 'भाव 1 D1 ATR profit में जाए → +0.01, 2 ATR पर एक और +0.01',
    'Lot / Level': 'कुल 0.04 तक, सिर्फ़ profit की तरफ़',
    'Hedge कब': 'basket profit में हो और D1 पिछले दिन के low के नीचे बंद हो (BUY में) → कुल lot के आधे की SELL। SELL basket में उल्टा',
    'Hedge कब हटे': 'D1 पिछले दिन के high के ऊपर बंद हो, या hedge का अपना SL (1.5 D1 ATR) लगे, या मुख्य basket बंद हो। एक basket में ज़्यादा से ज़्यादा 3 बार',
    'Profit': 'कोई TP नहीं; मुख्य basket का SL रोज़ आगे खिसकता है',
    'Loss की हद': 'मुख्य basket का SL = सबसे अच्छा भाव − 3 D1 ATR, सबका एक' },
  sabak: 'बीमा महँगा पड़ा: 26 hedge में सिर्फ़ 7 जीतीं, कुल −$717। बिना hedge यही सीढ़ी +$3,352 देती, और DD $3,083 दोनों में बिल्कुल बराबर रहा, यानी hedge ने DD घटाया ही नहीं।',
  params: { don: 50, step: 1, trail: 3, hsl: 1.5, maxH: 3 }, vary: ['don', 'step', 'trail', 'hsl'],
  make(P) { let D, A, HI, LO, dd = -1, side = 0, best = 0, sl = 0, nh = 0; const n = Math.round(P.don); return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); HI = highest(D.c, n); LO = lowest(D.c, n); },
    onBar(x) {
      const m = x.basket('A'); if (m.n && (side > 0 ? x.bid > best : x.bid < best)) best = x.bid;
      const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5; if (q === dd || h < 1 || h >= 2) return; const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return; dd = q;
      const d = D.last(x.t); if (d < n + 1) return; const a = A[d];
      if (!m.n) { side = D.c[d] > HI[d - 1] ? 1 : D.c[d] < LO[d - 1] ? -1 : 0; if (!side) return; best = x.bid; nh = 0; sl = side > 0 ? best - P.trail * a : best + P.trail * a + x.spread;
        const p = x.market(side, 2, { b: 'A', sl }); for (const j of [1, 2]) x.pend(side, p.e + side * P.step * a * j, 1, { b: 'A' }); return; }
      const z = side > 0 ? best - P.trail * a : best + P.trail * a + x.spread; sl = side > 0 ? Math.max(sl, z) : Math.min(sl, z); for (const p of m.pos) p.sl = sl;
      const k = x.basket('H'), bad = side > 0 ? D.c[d] < D.l[d - 1] : D.c[d] > D.h[d - 1], good = side > 0 ? D.c[d] > D.h[d - 1] : D.c[d] < D.l[d - 1];
      if (k.n) { if (good) x.closeBasket('H', 'khatra hata'); } else if (bad && nh < P.maxH && x.pl('A') > 0) { nh++; const e = side > 0 ? x.bid : x.ask; x.market(-side, Math.floor(m.u / 2), { b: 'H', sl: e + side * P.hsl * a }); }
    },
    onFill(x, p) { if (p.b.id === 'A') p.sl = sl; }, onFlat(x, r) { if (r.id === 'A') { x.cancel(); x.closeBasket('H', 'mukhya band'); } } }; },
};
