import { resample, atr, sma } from '../engine.mjs';
export default {
  id: 'G018', day: 5, name: 'DD Wall Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'पहले DD तय करो, फिर lot। खाते के सबसे ऊँचे बिंदु से $1,000 नीचे एक दीवार है। भाव दीवार के जितना पास, lot उतना छोटा। हर बार बचे हुए budget का सिर्फ़ एक तिहाई दाँव पर, इसलिए एक के बाद एक loss में भी दीवार दूर रहती है।',
  plan: {
    'शुरुआत': 'रोज़ एक बार 07:00 UTC (12:30 IST): D1 बंद भाव 100 दिन के औसत से ऊपर → BUY। नीचे → सब बंद, कोई trade नहीं। SELL नहीं (G012 में SELL घाटे में था)',
    'Lot / Level': 'बचा budget = $1,000 − अभी का DD। कुल level = (बचा budget ÷ 3) ÷ (SL की दूरी $ में)। हर level 0.01, ज़्यादा से ज़्यादा 10। budget में एक पूरा SL समाए तो कम से कम 1',
    'Gap': 'रोज़ ज़्यादा से ज़्यादा 1 नया trade, वह भी तभी जब basket profit में हो और भाव पिछले trade से ऊपर हो',
    'DD बढ़े तो': 'budget घटा → सबसे नए trade पहले कटते हैं',
    'Profit': 'कोई TP नहीं; सबका SL = सबसे अच्छा भाव − 2 D1 ATR, रोज़ आगे खिसकता है',
    'Loss की हद': 'SL लगे तो 5 दिन छुट्टी। budget में एक भी SL न समाए → 20 दिन पूरी छुट्टी, फिर दीवार नई जगह से शुरू' },
  sabak: 'DD $1,000 के अंदर रहा ($916) और profit ÷ DD अब तक का सबसे अच्छा, पर 2021–23 में −$357, इसलिए फेल। दीवार से असल फ़ायदा नहीं हुआ: वही सीढ़ी बिना दीवार +$7,233 और DD $1,104 देती है।',
  params: { n: 100, trail: 2, cap: 1000, frac: 0.3333, maxU: 10, cool: 5, rest: 20 }, vary: ['n', 'trail', 'cap', 'frac'],
  make(P) { let D, A, M, dd = -1, best = 0, sl = 0, until = 0, peak = 0, wall = 0; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
    onBar(x) {
      const eq = x.equity; if (eq > peak) peak = eq; if (x.nPos && x.bid > best) best = x.bid;
      const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5; if (q === dd || h < 7 || h >= 8) return; const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return; dd = q;
      const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return; if (!(D.c[d] > M[d])) { if (x.nPos) x.closeAll('trend'); return; }
      if (!x.nPos) { if (x.t < until) return; best = x.bid; sl = -Infinity; } sl = Math.max(sl, best - P.trail * A[d]);
      const one = (x.bid - sl) * x.S.uv, room = P.cap - (peak - eq), u = room < one ? 0 : Math.min(P.maxU, Math.max(1, Math.floor(P.frac * room / one))), b = x.basket(); // one = 0.01 ka SL par loss ($)
      if (!u && !x.nPos) { if (!wall) wall = x.t; else if (x.t - wall >= P.rest * 864e5) { peak = eq; wall = 0; } return; } wall = 0; // deewar: 20 din ruk kar nayi jagah se
      while (b.n > u) x.close(b.pos[b.n - 1], 'budget');
      if (!x.nPos ? u > 0 : b.n < u && x.pl() > 0 && x.bid > b.pos[b.n - 1].e) x.market(1, 1, { sl });
      for (const p of x.basket().pos) p.sl = sl;
    },
    onFlat(x, r) { if (r.why === 'sl') until = x.t + P.cool * 864e5; } }; },
};
