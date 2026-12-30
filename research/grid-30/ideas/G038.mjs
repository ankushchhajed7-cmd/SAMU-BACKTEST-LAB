import { resample, atr } from '../engine.mjs';
import { OTH, DAY, daily, weekly, wd } from '../kit.mjs';
export default {
  id: 'G038', day: 8, khep: 2, name: 'Weekly Ladder Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'रोज़ का शोर छोड़ो, हफ़्ते की candle देखो। हफ़्ता 8 हफ़्ते का सबसे ऊँचा बंद हो तो सोमवार को 1 BUY, और हर ऐसे हफ़्ते पर 1 और। साल में गिने-चुने फ़ैसले, लंबी चाल पकड़ना।',
  plan: {
    'शुरुआत': 'सोमवार 07:00 UTC (12:30 IST): पिछला हफ़्ता, उससे पहले के 8 हफ़्तों के सब बंद भाव से ऊपर बंद → 1 BUY। SELL नहीं',
    'Gap': 'समय से: हफ़्ते में ज़्यादा से ज़्यादा 1 level, सिर्फ़ profit में',
    'Lot / Level': 'हर trade 0.01; कुल level = $150 ÷ D1 ATR, 5 तक',
    'Profit': 'कोई TP नहीं; SL हर हफ़्ते आगे',
    'Loss की हद': 'सबका SL = पिछले 3 हफ़्तों का सबसे नीचा भाव, नीचे कभी नहीं जाता' },
  sabak: 'साढ़े 5 साल में सिर्फ़ 18 basket, इनमें 4 जीतीं। 2021–23 तीनों साल घाटे में (−$779) और DD $3,589, क्योंकि हफ़्ते वाला SL बहुत दूर रहता है। धीमा होना अपने आप सुरक्षित होना नहीं है।',
  params: { look: 8, low: 3, risk: 150, maxU: 5 }, vary: ['look', 'low', 'risk'],
  make(P) { let D, A, W, sl = 0; const go = daily(7); return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); W = weekly(D); },
    onBar(x) { if (!go(x.t) || wd(x.t) !== 1) return; const w = W.last(x.t), d = D.last(x.t), n = Math.round(P.look), m = Math.round(P.low); if (w < n || isNaN(A[d] ?? NaN)) return;
      const lo = Math.min(...W.l.slice(w - m + 1, w + 1)); if (!x.nPos) sl = -Infinity; sl = Math.max(sl, lo); if (x.nPos && sl >= x.bid) { x.closeAll('sl'); return; } for (const p of x.basket().pos) p.sl = sl;
      if (sl >= x.bid || !(W.c[w] > Math.max(...W.c.slice(w - n, w)))) return; const b = x.basket(), room = Math.min(P.maxU, Math.round(P.risk / (A[d] * x.S.uv))); if (b.n < room && (!b.n || x.pl() > 0)) x.market(1, 1, { sl }); } }; },
};
