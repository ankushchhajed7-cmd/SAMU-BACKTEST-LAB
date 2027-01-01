import { resample, atr, sma, highest } from '../engine.mjs';
import { OTH, daily } from '../kit.mjs';
// Signal G065 wala. Naya: poori basket ka EK batua. Naya level tabhi aur utne hi lot ka, jitna batue me bacha ho (SL par poori basket ka loss kabhi $purse se zyada nahi, gap / swap chhodkar).
export default {
  id: 'G070', day: 10, lot: 'हर level 0.01 से 0.05 (पूरी basket का जोखिम $150 तक)', name: 'One Purse Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'G060, G065 और G066 तीनों की छिपी कमी: "$150 की हद" सिर्फ़ एक level की है। चारों level भरकर भाव सीधा पलटे तो पूरी basket $450 तक खोती है। यहाँ पूरी basket का एक ही बटुआ है: $150। SL आगे आने से जितना जोखिम छूटता है, सिर्फ़ उतने से ही अगला level जुड़ता है। Lot भी हर level पर उसी बटुए से निकलता है, इसलिए सीढ़ी देर से भरती है पर loss की हद सच में $150 रहती है।',
  plan: {
    'शुरुआत': 'रोज़ 07:00 UTC (12:30 IST): D1 बंद भाव 20 दिन का सबसे ऊँचा और 100 दिन के औसत से ऊपर → BUY। SELL नहीं',
    'पहला trade': 'बटुए का आधा: lot = $75 ÷ SL की दूरी, कम से कम 0.01। SL 3 D1 ATR, पर 0.01 lot पर $150 से दूर कभी नहीं। यह 1 D1 ATR से भी छोटा पड़े तो छुट्टी',
    'Gap': 'पिछले trade से 0.5 D1 ATR आगे, और बटुए में जगह हो तभी अगला trade। जगह न हो तो SL के और पास आने का इंतज़ार',
    'Lot / Level': 'ज़्यादा से ज़्यादा 6 level। नए level का lot = (बटुए में बची रकम, पर $75 से ज़्यादा नहीं) ÷ SL की दूरी, नीचे की तरफ़ गोल। कभी loss में trade नहीं जुड़ता',
    'Profit': 'कोई TP नहीं; चलता SL 3 ATR से शुरू, हर 1 ATR profit पर आधा ATR और पास, सबसे पास 1 ATR। सबका SL एक',
    'Loss की हद': 'SL लगे तो पूरी basket का loss $150 से ज़्यादा कभी नहीं, चाहे 1 level खुला हो या 6 (gap और swap छोड़कर)' },
  sabak: '6/6 पास, और loss की हद पहली बार सच में टिकी: सबसे बुरी basket −$150 (G065 में −$456), DD $776। कीमत: profit $9,014 से घटकर $4,161 रहा, यानी profit ÷ DD 0.98 (G065 में 1.69)। अच्छी बात: फ़ैसले का समय 1, 4, 10, 13, 16 या 19 UTC करें तब भी 2021–23 और 2024–26 दोनों profit में। कमी: सिर्फ़ 50 basket, 2021 में −$184, और सबसे बड़ी 5 basket हटा दें तो +$1,119 बचता है।',
  params: { look: 20, n: 100, w: 3, tight: 0.5, min: 1, g: 0.5, purse: 150, share: 0.5, levels: 6, maxU: 5 }, vary: ['look', 'n', 'w', 'tight', 'g', 'purse', 'share'],
  make(P) { let D, A, M, HI, a = 0, w0 = 0, b0 = 0, best = 0, sl = 0, last = 0; const go = daily(7), lots = (rs, door, uv) => Math.min(P.maxU, Math.floor(rs / (door * uv) + 1e-9)); return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); HI = highest(D.c, Math.round(P.look)); },
    onBar(x) { const uv = x.S.uv;
      if (x.nPos) { const b = x.basket(); if (x.bid > best) best = x.bid;
        sl = Math.max(sl, best - Math.max(P.min * a, w0 - P.tight * a * Math.max(0, Math.floor((best - b0) / a)))); for (const p of b.pos) p.sl = sl;
        if (b.n >= P.levels || x.bid < last + P.g * a || x.bid <= sl) return; let r = 0; for (const p of b.pos) r += p.u * (p.e - sl) * uv; // r = SL lage to abhi kitna jaayega (minus = profit pakka)
        const u = lots(Math.min(P.purse - r, P.purse * P.share), x.ask - sl, uv); if (u > 0) { x.market(1, u, { sl }); last = x.bid; } return; }
      if (!go(x.t)) return; const d = D.last(x.t); if (isNaN(M[d] ?? NaN) || !(D.c[d] >= HI[d] && D.c[d] > M[d])) return;
      a = A[d]; w0 = Math.min(P.w * a, P.purse / uv - x.spread); if (w0 < P.min * a) return; b0 = best = last = x.bid; sl = b0 - w0; x.market(1, Math.max(1, lots(P.purse * P.share, w0 + x.spread, uv)), { sl }); } }; },
};
