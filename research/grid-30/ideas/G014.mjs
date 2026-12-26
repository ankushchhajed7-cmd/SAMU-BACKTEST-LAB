import { resample } from '../engine.mjs';
export default {
  id: 'G014', day: 4, name: 'Noise Band Ladder', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'हर घड़ी का अपना "आम हिलना" होता है: सुबह $5 की चाल बड़ी है, शाम को मामूली। पिछले 14 दिन से हर आधे घंटे की आम चाल नापो। भाव उससे बाहर निकले तभी असली चाल मानो और उसी तरफ़ छोटी सीढ़ी। उसी रात सब बंद, swap शून्य।',
  plan: {
    'शुरुआत': 'दिन का open (22:00 UTC, 03:30 IST) ± उस आधे घंटे की 14 दिन की औसत चाल = शोर की पट्टी। हर आधे घंटे पर जाँच, 07:00 से 18:00 UTC (12:30 से 23:30 IST)। पट्टी के ऊपर → BUY, नीचे → SELL',
    'Filter': 'पट्टी spread के 10 गुना से छोटी हो तो trade नहीं; भाव दिन के औसत भाव के ग़लत तरफ़ हो तो भी नहीं',
    'Gap': 'पट्टी की आधी चौड़ाई और आगे जाए → एक और trade',
    'Lot / Level': 'हर trade 0.01, ज़्यादा से ज़्यादा 3 level, सिर्फ़ profit की तरफ़',
    'Profit': 'कोई TP नहीं; 20:30 UTC (02:00 IST) पर सब बंद',
    'Loss की हद': 'सबका SL = दिन का औसत भाव, हर आधे घंटे आगे खिसकता है, पीछे कभी नहीं। दिन में ज़्यादा से ज़्यादा 2 कोशिश' },
  sabak: 'Gold पर दोनों हिस्से profit में, पर 2021–23 में सिर्फ़ +$14। 1,694 में से 1,142 basket SL पर कटीं (−$13,682), 552 दिन के अंत तक टिकीं (+$14,636): फ़र्क़ बहुत पतला है (PF 1.06) और DD $1,403 कमाई ($954) से बड़ा। US OIL पर यही नियम ⭐।',
  params: { days: 14, mult: 1, step: 0.5, levels: 3, tries: 2 }, vary: ['days', 'mult', 'step'],
  make(P) { const nd = Math.round(P.days), hist = Array.from({ length: 48 }, () => []); let dk = -1, open = 0, slot = -1, sum = 0, cnt = 0, tries = 0, side = 0; return {
    onBar(x) {
      const z = x.t + 72e5, q = Math.floor(z / 864e5), s = Math.floor((z - q * 864e5) / 18e5); // din 22:00 UTC se, s = aadhe ghante ka number
      if (q !== dk) { dk = q; open = x.bid; slot = s; sum = 0; cnt = 0; tries = 0; x.cancel(); if (x.nPos) x.closeAll('time'); return; }
      sum += x.B.c[x.i - 1]; cnt++; if (s === slot) return; slot = s;
      const H = hist[s], avg = H.length >= nd ? H.reduce((a, b) => a + b, 0) / H.length : NaN; H.push(Math.abs(x.bid / open - 1)); if (H.length > nd) H.shift(); // aaj ki chaal agle din se hi ginti me
      const tw = sum / cnt; if (s >= 45) { if (x.nPos) x.closeAll('time'); x.cancel(); return; } // 20:30 UTC
      if (x.nPos) { for (const p of x.basket().pos) p.sl = side > 0 ? Math.max(p.sl, tw) : Math.min(p.sl, tw + x.spread); return; }
      if (s < 18 || s > 40 || tries >= P.tries || isNaN(avg)) return; const W = P.mult * avg * open; if (!(W > 10 * x.spread)) return;
      side = x.bid > open + W ? 1 : x.bid < open - W ? -1 : 0; if (!side || (side > 0 ? x.bid <= tw : x.bid >= tw)) return;
      tries++; const sl = side > 0 ? tw : tw + x.spread, e = side > 0 ? x.ask : x.bid; x.market(side, 1, { sl }); for (let j = 1; j < P.levels; j++) x.pend(side, e + side * P.step * W * j, 1, { sl });
    },
    onFill(x, p) { p.sl = x.basket().pos[0].sl; }, onFlat(x) { x.cancel(); } }; },
};
