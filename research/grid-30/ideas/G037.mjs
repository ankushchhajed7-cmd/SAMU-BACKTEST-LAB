import { resample, atr } from '../engine.mjs';
import { OTH, DAY, H, daily, units, fresh, wd, hr } from '../kit.mjs';
export default {
  id: 'G037', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $75)', name: 'Month Average Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'इस महीने सबने औसतन किस भाव पर gold ख़रीदा? वही लाइन असली लड़ाई है। भाव उससे साफ़ ऊपर → ख़रीदने वाले जीत रहे हैं, BUY सीढ़ी; साफ़ नीचे → SELL सीढ़ी। हर महीने नई शुरुआत।',
  plan: {
    'लाइन': 'महीने की पहली candle से अब तक के सब H1 बंद भाव का औसत',
    'शुरुआत': 'महीने के चौथे दिन के बाद, रोज़ 07:00 UTC (12:30 IST): भाव लाइन से 0.25 D1 ATR ऊपर → BUY, 0.25 नीचे → SELL',
    'Gap': 'रोज़ 1 नया trade, सिर्फ़ profit में',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $75 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; महीने के आख़िरी दिनों में (27 तारीख़ से) सब बंद',
    'Loss की हद': 'SL = लाइन के 0.25 ATR पार, रोज़ लाइन के साथ आगे आता है, पीछे कभी नहीं। SL लगे तो 3 दिन छुट्टी' },
  sabak: 'दोनों हिस्से profit में (+$1,384 और +$779) और आस-पास की हर setting भी, पर DD $2,744 कुल कमाई (+$2,163) से बड़ा। महीने के अंत तक टिकी 49 basket ने +$11,418 कमाया, 86 SL ने −$9,256 वापस लिया।',
  params: { pad: 0.25, risk: 75, levels: 3, cool: 3, first: 5, last: 27 }, vary: ['pad', 'risk', 'cool', 'first'],
  make(P) { let D, A, h1, mk = -1, sum = 0, n = 0, sl = 0, side = 0, u = 0, until = 0; const go = daily(7), nw = fresh(); return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); h1 = resample(x.B, 60); },
    onBar(x) { const k = h1.last(x.t); if (nw(k)) { const m = new Date(h1.t[k]).getUTCMonth(); if (m !== mk) { mk = m; sum = n = 0; } sum += h1.c[k]; n++; }
      if (!go(x.t)) return; const dt = new Date(x.t).getUTCDate(), d = D.last(x.t); if (dt >= P.last) { if (x.nPos) x.closeAll('time'); return; } if (isNaN(A[d] ?? NaN) || n < 24 || new Date(x.t).getUTCMonth() !== mk) return;
      const ma = sum / n, pad = P.pad * A[d]; if (!x.nPos) { if (dt < P.first || x.t < until) return; side = x.bid > ma + pad ? 1 : x.bid < ma - pad ? -1 : 0; if (!side) return; const w = Math.abs(x.bid - (ma - side * pad)); u = units(P.risk, w, x.S.uv); if (!u) return; sl = ma - side * pad; }
      const z = ma - side * pad; sl = side > 0 ? Math.max(sl, z) : Math.min(sl, z); if (side * (x.bid - sl) <= 0) { x.closeAll('sl'); return; }
      const b = x.basket(), s = side > 0 ? sl : sl + x.spread; if (!b.n || (b.n < P.levels && x.pl() > 0 && side * (x.bid - b.pos[b.n - 1].e) > 0)) x.market(side, u, { sl: s }); for (const p of x.basket().pos) p.sl = s; },
    onFlat(x, r) { if (r.why === 'sl') until = x.t + P.cool * DAY; } }; },
};
