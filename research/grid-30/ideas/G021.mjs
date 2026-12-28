import { combine, resample, atr, sma } from '../engine.mjs';
import G010 from './G010.mjs';
// Engine 1 = G018 wali seedhi bina deewar (README Day 5 me "agle kisi din ka naya idea"), jokhim G017 jitna hi ($75). Engine 2 = G010 jaisa ka taisa.
const slow = (P) => { let D, A, M, dd = -1, best = 0, sl = 0, until = 0; return {
  init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
  onBar(x) {
    if (x.nPos && x.bid > best) best = x.bid;
    const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5; if (q === dd || h < 7 || h >= 8) return; const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return; dd = q;
    const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return; if (!(D.c[d] > M[d])) { if (x.nPos) x.closeAll('trend'); return; }
    const u = Math.min(P.maxU, Math.round(P.risk / (A[d] * x.S.uv))); while (x.nPos > u) { const b = x.basket(); x.close(b.pos[b.n - 1], 'budget'); }
    if (!u) return; if (!x.nPos) { if (x.t < until) return; best = x.bid; sl = -Infinity; } sl = Math.max(sl, best - P.trail * A[d]);
    const b = x.basket(); if (!b.n || (b.n < u && x.pl() > 0 && x.bid > b.pos[b.n - 1].e)) x.market(1, 1, { sl }); // pehla hamesha akela 0.01; agla sirf jeet me
    for (const p of x.basket().pos) p.sl = sl;
  },
  onFlat(x, r) { if (r.why === 'sl') until = x.t + P.cool * 864e5; } }; };
export default {
  id: 'G021', day: 6, name: 'Slow Start Duo Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'अब तक के सबसे अच्छे G017 की असली कमी सुधारने की कोशिश: सपाट बाज़ार में उसका trend इंजन पहले ही दिन पूरा lot लगा देता है, इसलिए हर झूठी शुरुआत महँगी पड़ती है (2021 में −$605)। यहाँ trend इंजन हमेशा सिर्फ़ 0.01 से शुरू होता है और profit दिखने पर ही, रोज़ एक-एक करके बढ़ता है। New York वाला इंजन वही।',
  plan: {
    'इंजन 1: शुरुआत': 'रोज़ एक बार 07:00 UTC (12:30 IST): D1 बंद भाव 100 दिन के औसत से ऊपर → 0.01 का सिर्फ़ 1 BUY। औसत से नीचे → सब बंद। SELL नहीं (G012 में SELL घाटे में था)',
    'इंजन 1: Gap / Level': 'रोज़ ज़्यादा से ज़्यादा 1 नया trade, तभी जब basket profit में हो और भाव पिछले trade से ऊपर हो',
    'इंजन 1: Lot': 'हर trade 0.01। कुल level = $75 ÷ D1 ATR, ज़्यादा से ज़्यादा 10। Gold ज़्यादा उछले तो level अपने आप कम, सबसे नया trade पहले कटता है',
    'इंजन 2: New York': 'NY सुबह 8:00 से 9:30 का दायरा, जिधर दिन झुका हो उधर की टूट पर STOP order; दायरे की आधी चौड़ाई पर अगला level, 0.01 के 3 तक (G010 वाला नियम)',
    'Profit': 'इंजन 1: कोई TP नहीं, SL रोज़ आगे खिसकता है। इंजन 2: उसी दिन NY 16:00 पर सब बंद, swap शून्य',
    'Loss की हद': 'इंजन 1: सबका SL = सबसे अच्छा भाव − 2 D1 ATR, SL लगे तो 5 दिन छुट्टी। इंजन 2: SL दायरे की 1 चौड़ाई, दिन में 1 कोशिश' },
  sabak: '6/6 पास, और G017 की कमी कुछ सुधरी: 2021 में −$323 (G017 में −$605), नया high न बनने का सबसे लंबा दौर 311 दिन (G017 में 666)। पर DD $1,102 है, G017 ($1,028) से थोड़ा बड़ा, और यह फ़ायदा धीमी शुरुआत का नहीं निकला: पूरा lot एक साथ लगाने पर भी +$5,473 और वही DD मिलता है। दोनों इंजन पुराना नतीजा देखकर चुने गए हैं, इसलिए असली परीक्षा LOCK data ही है।',
  params: { n: 100, risk: 75, maxU: 10, trail: 2, cool: 5, from: 8, len: 1.5, gapW: 0.5, slW: 1, maxW: 0.75, levels: 3, lastH: 14, endH: 16 }, vary: ['n', 'risk', 'trail', 'len', 'gapW', 'slW'],
  make(P) { return combine([['T', slow(P)], ['N', G010.make(P)]]); },
};
