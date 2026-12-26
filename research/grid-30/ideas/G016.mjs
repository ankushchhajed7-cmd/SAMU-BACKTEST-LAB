import { resample, atr } from '../engine.mjs';
export default {
  id: 'G016', day: 4, name: 'Structure Swing Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'कोई indicator नहीं, सिर्फ़ चाल का ढाँचा। भाव ऊँचा high और ऊँचा low बना रहा है तो बाज़ार ऊपर जा रहा है। हर नए ऊँचे low पर एक trade, और SL उसी low के नीचे। ढाँचा टूटा तो सब बाहर।',
  plan: {
    'शुरुआत': 'H4 पर पिछले दो swing high भी चढ़ते हों और दो swing low भी → नया ऊँचा low पक्का होते ही BUY (उल्टे ढाँचे में, नया नीचा high पक्का होते ही SELL)। Swing = दोनों तरफ़ 3 candle से ऊँचा या नीचा बिंदु',
    'Filter': 'SL 0.5 ATR (H4) से पास या 4 ATR से दूर हो तो trade नहीं',
    'Gap': 'तय gap नहीं: अगला ऊँचा low बने और कुल profit में हों → एक और trade',
    'Lot / Level': 'हर trade 0.01, ज़्यादा से ज़्यादा 4 level',
    'Profit': 'कोई TP नहीं; हर नए ऊँचे low पर सबका SL उसके नीचे आ जाता है। उल्टा ढाँचा बने तो सब बंद',
    'Loss की हद': 'SL = आख़िरी low से 0.25 ATR (H4) नीचे। हफ़्ते में 2 basket घाटे में बंद हों → सोमवार तक छुट्टी' },
  sabak: '5/6 पास, पर EA के लायक नहीं: साढ़े 5 साल में सिर्फ़ +$913 और DD $2,759, यानी DD कमाई का 3 गुना (मार्च 2026)। सबसे बड़ा झटका: 28 से 30 जनवरी 2026 के बीच 4 level की एक ही basket से $1,785 का खुला profit वापस चला गया, क्योंकि SL बहुत दूर के low पर था। दूसरे 6 pair में सब घाटे में।',
  params: { w: 3, pad: 0.25, maxD: 4, levels: 4, cap: 2 }, vary: ['w', 'pad', 'maxD'],
  make(P) { const w = Math.round(P.w); let H, A, last = -1, side = 0, wk = -1, bad = 0; const hi = [], lo = []; return {
    init(x) { H = resample(x.B, 240); A = atr(H, 14); },
    onBar(x) {
      const k = H.last(x.t); if (k === last || k < 20) return; last = k; const j = k - w; let sh = true, sw = true;
      for (let q = j - w; q <= k; q++) { if (q === j) continue; if (q < j ? H.h[q] >= H.h[j] : H.h[q] > H.h[j]) sh = false; if (q < j ? H.l[q] <= H.l[j] : H.l[q] < H.l[j]) sw = false; }
      if (sh) { hi.push(H.h[j]); if (hi.length > 2) hi.shift(); } if (sw) { lo.push(H.l[j]); if (lo.length > 2) lo.shift(); } if (hi.length < 2 || lo.length < 2 || (!sh && !sw)) return;
      const up = hi[1] > hi[0] && lo[1] > lo[0], dn = hi[1] < hi[0] && lo[1] < lo[0], s = up && sw ? 1 : dn && sh ? -1 : 0; if (!s) return;
      const a = A[k], sl = s > 0 ? lo[1] - P.pad * a : hi[1] + P.pad * a + x.spread, dist = s > 0 ? x.bid - sl : sl - x.ask;
      if (x.nPos && s !== side) x.closeAll('dhancha');
      if (x.nPos) { for (const p of x.basket().pos) p.sl = s > 0 ? Math.max(p.sl, sl) : Math.min(p.sl, sl); if (x.basket().n >= P.levels || x.pl() <= 0) return; }
      else if (wk === Math.floor((x.t + 72e5) / 864e5 / 7 + 3 / 7) && bad >= P.cap) return; // hafte ki loss hadd
      if (dist < 0.5 * a || dist > P.maxD * a) return; side = s; x.market(s, 1, { sl: x.nPos ? x.basket().pos[0].sl : sl });
    },
    onFlat(x, r) { const v = Math.floor((x.t + 72e5) / 864e5 / 7 + 3 / 7); if (v !== wk) { wk = v; bad = 0; } if (r.pl < 0) bad++; } }; },
};
