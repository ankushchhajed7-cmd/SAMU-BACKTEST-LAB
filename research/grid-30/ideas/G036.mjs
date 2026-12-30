import { resample, atr, sma } from '../engine.mjs';
import { OTH, DAY, daily, units } from '../kit.mjs';
export default {
  id: 'G036', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $50)', name: 'Month Turn Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'महीने के आख़िर और शुरू में बड़े fund अपना पैसा लगाते हैं। तेज़ी वाले gold में इन 3 दिनों में एक-एक BUY जोड़ो, और नए महीने के चौथे दिन सब बेच दो। बाक़ी महीना छुट्टी।',
  plan: {
    'शुरुआत': 'D1 बंद भाव 100 दिन के औसत से ऊपर हो तो महीने के आख़िरी 2 कामकाजी दिन और नए महीने का पहला दिन, 07:00 UTC (12:30 IST) पर BUY। SELL नहीं',
    'Gap': 'समय से: रोज़ 1 level',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $50 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'नए महीने के चौथे कामकाजी दिन 07:00 UTC पर सब बंद',
    'Loss की हद': 'हर trade का SL 1.5 D1 ATR' },
  sabak: '56% basket जीतीं और PF 2.10 दिखता है, पर सारा profit 2024–25 की तेज़ी का है; 2021–23 में −$192। साढ़े 5 साल में सिर्फ़ 39 basket, 2026 में एक भी नहीं (0.01 भी बड़ा पड़ा)।',
  params: { n: 100, sl: 1.5, risk: 50, out: 4 }, vary: ['n', 'sl', 'risk', 'out'],
  make(P) { let D, A, M; const go = daily(7), biz = (t) => { const d = new Date(t), y = d.getUTCFullYear(), m = d.getUTCMonth(), dd = d.getUTCDate(), L = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); let i = 0, l = 0; for (let k = 1; k <= L; k++) if (new Date(Date.UTC(y, m, k)).getUTCDay() % 6) { if (k <= dd) i++; else l++; } return [i, l]; }; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
    onBar(x) { if (!go(x.t)) return; const [i, l] = biz(x.t); if (x.nPos && i >= P.out && l > 1) x.closeAll('time'); if (!(l <= 1 || i === 1)) return; const d = D.last(x.t); if (!(D.c[d] > M[d])) return; const w = P.sl * A[d], u = units(P.risk, w, x.S.uv); if (u && x.nPos < 3) x.market(1, u, { sl: x.bid - w }); } }; },
};
