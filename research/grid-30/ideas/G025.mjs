import { combine, resample, atr, sma } from '../engine.mjs';
import G010 from './G010.mjs';
// Engine 1 = G021 ki dheemi seedhi jaisi ki taisi. Engine 2 = G010 ke wahi signal, bas lot ab us din ke daayre se: 0.01 x round($risk2 / SL ki doori $ me). 0 aaye to us din order hi nahi.
export const slow = (P) => { let D, A, M, dd = -1, best = 0, sl = 0, until = 0; return {
  init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
  onBar(x) {
    if (x.nPos && x.bid > best) best = x.bid;
    const q = Math.floor(x.t / 864e5), h = (x.t - q * 864e5) / 36e5; if (q === dd || h < 7 || h >= 8) return; const wd = new Date(x.t).getUTCDay(); if (wd === 0 || wd === 6) return; dd = q;
    const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return; if (!(D.c[d] > M[d])) { if (x.nPos) x.closeAll('trend'); return; }
    const u = Math.min(P.maxU, Math.round(P.risk / (A[d] * x.S.uv))); while (x.nPos > u) { const b = x.basket(); x.close(b.pos[b.n - 1], 'budget'); }
    if (!u) return; if (!x.nPos) { if (x.t < until) return; best = x.bid; sl = -Infinity; } sl = Math.max(sl, best - P.trail * A[d]);
    const b = x.basket(); if (!b.n || (b.n < u && x.pl() > 0 && x.bid > b.pos[b.n - 1].e)) x.market(1, 1, { sl });
    for (const p of x.basket().pos) p.sl = sl;
  },
  onFlat(x, r) { if (r.why === 'sl') until = x.t + P.cool * 864e5; } }; };
export const sized = (st, risk, maxU) => { let v; return { // order ka lot badalne wala parda: baaki sab st ka apna
  init(x) { v = Object.create(x, { pend: { value: (side, price, u, o) => { const w = Math.abs(price - o.sl) - x.spread, k = Math.min(maxU, Math.round(risk / (w * x.S.uv))); return k > 0 ? x.pend(side, price, k, o) : null; } } }); st.init(v); },
  onBar() { st.onBar(v); }, onFill(x, p) { st.onFill(v, p); }, onFlat(x, r) { st.onFlat(v, r); } }; };
export default {
  id: 'G025', day: 7, lot: 'इंजन 1 का हर trade 0.01, New York वाला 0.01 से 0.05', name: 'Equal Risk Duo Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'अब तक के सबसे अच्छे G021 की असली कमी: उसका New York इंजन हर दिन 0.01 ही लगाता है। 2021 में सुबह का दायरा छोटा था तो loss भी छोटा, 2026 में gold कई गुना ज़्यादा उछलता है तो वही 0.01 कई गुना बड़ा loss देता है, इसलिए सबसे बड़ा DD 2026 में बना। यहाँ हर दिन दाँव बराबर: दायरा बड़ा तो lot छोटा, दायरा छोटा तो lot बड़ा।',
  plan: {
    'इंजन 1: शुरुआत': 'रोज़ एक बार 07:00 UTC (12:30 IST): D1 बंद भाव 100 दिन के औसत से ऊपर → 0.01 का 1 BUY। औसत से नीचे → सब बंद। SELL नहीं (G021 वाला ही)',
    'इंजन 1: Gap / Level': 'रोज़ ज़्यादा से ज़्यादा 1 नया trade, सिर्फ़ profit में। कुल level = $75 ÷ D1 ATR, ज़्यादा से ज़्यादा 10',
    'इंजन 2: New York': 'NY सुबह 8:00 से 9:30 का दायरा, जिधर दिन झुका हो उधर की टूट पर STOP order; दायरे की आधी चौड़ाई पर अगला level, 3 तक (G010 के signal)',
    'इंजन 2: Lot (नया)': 'हर level का lot इतना कि SL लगे तो करीब $20 जाए: $20 ÷ दायरे की चौड़ाई, 0.01 के टुकड़ों में, ज़्यादा से ज़्यादा 0.05। 0.01 भी बड़ा पड़े (दायरा $40 से ज़्यादा) तो उस दिन छुट्टी',
    'Profit': 'इंजन 1: कोई TP नहीं, SL रोज़ आगे खिसकता है। इंजन 2: उसी दिन NY 16:00 पर सब बंद, swap शून्य',
    'Loss की हद': 'इंजन 1: सबका SL = सबसे अच्छा भाव − 2 D1 ATR, SL लगे तो 5 दिन छुट्टी। इंजन 2: SL दायरे की 1 चौड़ाई, दिन में 1 कोशिश, यानी दिन का loss आम तौर पर $30 के आसपास, lot गोल होने से ज़्यादा से ज़्यादा करीब $60 (gap छोड़कर)' },
  sabak: '6/6 पास, और profit ÷ DD अब तक का सबसे अच्छा (1.12)। फ़ायदा सच में बराबर दाँव का है: हर दिन एक जैसा 0.02 रखते तो profit लगभग वही (+$6,607) पर DD $1,840। 2026 का DD घटा, पर सबसे बड़ा DD अब मई 2021 से जनवरी 2022 में है ($1,048), 2021 अब भी −$291, और 603 दिन तक नया high नहीं बना (G021 में 311)। दोनों इंजन पुराना नतीजा देखकर चुने गए हैं, इसलिए असली परीक्षा LOCK data ही है।',
  params: { n: 100, risk: 75, maxU: 10, trail: 2, cool: 5, risk2: 20, maxU2: 5, from: 8, len: 1.5, gapW: 0.5, slW: 1, maxW: 0.75, levels: 3, lastH: 14, endH: 16 }, vary: ['n', 'risk', 'trail', 'risk2', 'len', 'gapW', 'slW'],
  make(P) { return combine([['T', slow(P)], ['N', sized(G010.make(P), P.risk2, P.maxU2)]]); },
};
