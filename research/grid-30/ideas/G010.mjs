import { resample, atr } from '../engine.mjs';
// New York ka samay: garmi UTC−4 (March ka 2ra Ravivaar → Nov ka 1la Ravivaar), sardi UTC−5
const sun = (y, m, n) => { const d = new Date(Date.UTC(y, m, 1)).getUTCDay(); return Date.UTC(y, m, 1 + (7 - d) % 7 + 7 * (n - 1)); }, memo = {};
export const nyOff = (t) => { const y = new Date(t).getUTCFullYear(), r = memo[y] || (memo[y] = [sun(y, 2, 2) + 7 * 36e5, sun(y, 10, 1) + 6 * 36e5]); return t >= r[0] && t < r[1] ? -4 : -5; };
export default {
  id: 'G010', day: 3, name: 'NY Open Ladder', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'Gold की सबसे बड़ी चाल अक्सर New York खुलने पर आती है। उस समय का दायरा नापो, जिस तरफ़ दिन पहले से झुका हो उसी तरफ़ की टूट पर छोटी सीढ़ी। उसी रात सब बंद, इसलिए swap शून्य।',
  plan: {
    'शुरुआत': 'सोम से शुक्र, New York सुबह 8:00 से 9:30 (IST सर्दी 18:30–20:00, गर्मी 17:30–19:00) का high-low = दायरा',
    'दिशा': '9:30 पर भाव कल के बंद भाव से ऊपर → सिर्फ़ BUY STOP दायरे के ऊपर; नीचे → सिर्फ़ SELL STOP दायरे के नीचे',
    'Filter': 'दायरा D1 ATR के 0.75 से बड़ा हो तो उस दिन trade नहीं। पहले उल्टी तरफ़ टूट जाए तो भी नहीं',
    'Gap': 'दायरे की आधी चौड़ाई और आगे जाए → एक और trade',
    'Lot / Level': 'हर trade 0.01, ज़्यादा से ज़्यादा 3 level, सिर्फ़ profit की तरफ़',
    'Profit': 'कोई TP नहीं; New York 16:00 पर सब बंद। दोपहर 2 तक trade न लगे तो order हटाओ',
    'Loss की हद': 'SL दायरे की 1 चौड़ाई पीछे। हर नए level पर सबका SL आगे आता है। दिन में सिर्फ़ 1 कोशिश' },
  sabak: '6 में से 5 साल profit में और आस-पास की हर setting भी profit में। पर कमाई छोटी है: साल का सिर्फ़ $197, और DD $906 (जून 2026) उससे कहीं बड़ा।',
  params: { from: 8, len: 1.5, gapW: 0.5, slW: 1, maxW: 0.75, levels: 3, lastH: 14, endH: 16 }, vary: ['len', 'gapW', 'slW', 'maxW'],
  make(P) { let D, A, dn = -1, hi, lo, nb, set, side = 0; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    onBar(x) {
      const z = x.t + nyOff(x.t) * 36e5, q = Math.floor(z / 864e5), h = (z - q * 864e5) / 36e5, B = x.B, i = x.i;
      if (q !== dn) { dn = q; hi = -Infinity; lo = Infinity; nb = 0; set = false; x.cancel(); if (x.nPos) x.closeAll('time'); }
      if (h >= P.endH) { if (x.nPos) x.closeAll('time'); x.cancel(); return; }
      if (set) { if (!x.nPos && x.pendings.length && (h >= P.lastH || (side > 0 ? B.l[i - 1] < lo : B.h[i - 1] > hi))) x.cancel(); return; }
      const wd = new Date(z).getUTCDay(); if (wd === 0 || wd === 6 || h < P.from) return;
      if (h < P.from + P.len) { if (B.h[i] > hi) hi = B.h[i]; if (B.l[i] < lo) lo = B.l[i]; nb++; return; } // yeh candle 9:30 se pehle band ho jaati hai; order baad me lagta hai
      set = true; const d = D.last(x.t), w = hi - lo; if (d < 20 || nb < 5 || h > P.from + P.len + 0.5 || !(w > 10 * x.spread) || w > P.maxW * A[d] || x.bid >= hi || x.bid <= lo) return;
      side = x.bid > D.c[d] ? 1 : -1; for (let j = 0; j < P.levels; j++) { const g = P.gapW * w * j; if (side > 0) x.pend(1, hi + g + x.spread, 1, { sl: hi + g - P.slW * w }); else x.pend(-1, lo - g, 1, { sl: lo - g + P.slW * w + x.spread }); }
    },
    onFill(x, p) { for (const q of x.basket().pos) q.sl = side > 0 ? Math.max(q.sl, p.sl) : Math.min(q.sl, p.sl); },
    onFlat(x) { x.cancel(); } }; },
};
