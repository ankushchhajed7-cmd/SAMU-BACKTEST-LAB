import { resample, atr, sma } from '../engine.mjs';
import { OTH, hr, wd, units } from '../kit.mjs';
// Eent (brick) wali grid: samay nahi, sirf bhaav ki chaal. Palta = sabse neeche ke bhaav se rev eent upar (SELL me ulta).
export default {
  id: 'G071', day: 10, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $50)', name: 'Brick Turn Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'अब तक के अच्छे ideas 20 दिन के नए high का इंतज़ार करते हैं, इसलिए साल में 8 से 10 ही trade आते हैं। यहाँ घड़ी और दिन की गिनती छोड़कर सिर्फ़ भाव की "ईंटें" गिनते हैं: 1 ईंट = आधा D1 ATR। बड़े trend की तरफ़, भाव अपने सबसे नीचे के स्तर से 2 ईंट पलटे तो वहीं से सीढ़ी शुरू। Grid की लाइनें भी ईंटें ही हैं और SL भी ईंट-ईंट ऊपर चढ़ता है।',
  plan: {
    'Trend': 'D1 बंद भाव 100 दिन के औसत से ऊपर → सिर्फ़ BUY, नीचे → सिर्फ़ SELL',
    'शुरुआत': '1 ईंट = 0.5 D1 ATR। पिछला trade बंद होने के बाद के सबसे नीचे भाव से 2 ईंट ऊपर आए → BUY (SELL में सबसे ऊँचे भाव से 2 ईंट नीचे)। सिर्फ़ 01:00 से 20:00 UTC (06:30 से 01:30 IST)',
    'Gap': 'हर 1 ईंट profit पर एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 5 level; lot = $50 ÷ 2 ईंट, 0.01 से 0.05। 0.01 भी बड़ा पड़े तो वह signal छोड़ो',
    'Profit': 'कोई TP नहीं; भाव 1 पूरी ईंट आगे जाए तो सबका SL 1 ईंट आगे। D1 trend पलटे तो सब बंद',
    'Loss की हद': 'पहला SL 2 ईंट, करीब $50। कितने भी level भरे हों, पलटने पर पूरी basket का loss 3 ईंट से ज़्यादा नहीं: आम तौर पर करीब $75, और gold बहुत तेज़ हो तो 0.01 से छोटा lot न होने की वजह से $150 तक (gap छोड़कर)' },
  sabak: '6/6 पास, पर कमज़ोर पास: 2021–23 में साढ़े 5 साल के +$9,351 में से सिर्फ़ +$64 आए, अकेले 2021 में −$1,319 और 921 दिन तक नया high नहीं बना। सिर्फ़ 22% basket जीतीं और सबसे बड़ी 5 basket ने +$6,779 दिए। सबसे नीचे से 2 ईंट पलटते ही घुसना सपाट बाज़ार में बार-बार SL खिलाता है। SELL वाला हिस्सा बेकार (−$41)।',
  params: { n: 100, brick: 0.5, rev: 2, risk: 50, levels: 5 }, vary: ['n', 'brick', 'rev', 'risk'],
  make(P) { let D, A, M, side = 0, tr = 0, lo = 0, hi = 0, s = 0, w = 0, b0 = 0, best = 0, last = 0, u = 0; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
    onBar(x) { const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return; const t = D.c[d] > M[d] ? 1 : -1, h = hr(x.t), khula = h >= 1 && h < 20 && wd(x.t) % 6 !== 0, adj = side > 0 ? 0 : x.spread;
      if (x.nPos) { if (khula && t !== side) { x.closeAll('trend'); return; }
        if (side * (x.bid - best) > 0) best = x.bid; const sl = b0 - side * (w - s * Math.floor(side * (best - b0) / s + 1e-9)) + adj; for (const p of x.basket().pos) p.sl = side > 0 ? Math.max(p.sl, sl) : Math.min(p.sl, sl);
        if (x.basket().n < P.levels && side * (x.bid - last) >= s - 1e-9) { x.market(side, u, { sl: x.basket().pos[0].sl }); last = x.bid; } return; }
      if (t !== tr) { tr = t; lo = hi = x.bid; } if (x.bid < lo) lo = x.bid; if (x.bid > hi) hi = x.bid; if (!khula) return;
      s = P.brick * A[d]; w = P.rev * s; if (t > 0 ? x.bid < lo + w : x.bid > hi - w) return; u = units(P.risk, w, x.S.uv); if (!u) { lo = hi = x.bid; return; }
      side = t; b0 = best = last = x.bid; x.market(side, u, { sl: b0 - side * w + (side > 0 ? 0 : x.spread) }); },
    onFlat(x) { lo = hi = x.bid; } }; },
};
