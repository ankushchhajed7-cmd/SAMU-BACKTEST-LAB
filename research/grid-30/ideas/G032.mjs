import { resample, sma, stdev } from '../engine.mjs';
export default {
  id: 'G032', day: 8, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $40)', name: 'Shock Day Ladder', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'एक research (Caporale और Plastun, 2009 से 2020) कहती है कि gold जिस दिन अपनी आम चाल से बहुत ज़्यादा हिले, उस दिन के अंत तक भाव अक्सर उसी तरफ़ चलता रहता है। तो आम दिनों में छुट्टी, सिर्फ़ धमाके वाले दिन trade: चाल की तरफ़ छोटी सीढ़ी, रात से पहले सब बंद। उस research में ख़र्च नहीं गिना था; यहाँ spread गिना है।',
  plan: {
    'शुरुआत': 'दिन 22:00 UTC (03:30 IST) से। H1 candle बंद होने पर: दिन के open से चाल, पिछले 50 दिन की औसत चाल से 2 SD बाहर → उसी तरफ़ trade (ऊपर BUY, नीचे SELL)',
    'समय': 'Signal 18:00 UTC (23:30 IST) तक। दिन में सिर्फ़ 1 कोशिश',
    'Gap': 'उस समय तक की चाल का चौथाई और आगे जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level। हर level का lot = $40 ÷ पहले SL की दूरी, 0.01 से 0.05; 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; 20:30 UTC (02:00 IST) पर सब बंद, swap शून्य',
    'Loss की हद': 'SL = दिन की चाल का आधा वापस, यानी करीब $40। हर नए level पर सबका SL उतना ही आगे आता है' },
  sabak: 'DD $459, अब तक के 32 ideas में सबसे छोटा, और दोनों हिस्से, BUY (+$492) और SELL (+$656) सब profit में। Research की बात यहाँ भी दिखी: छोटी चाल वाले दिन (1 SD) भी जोड़ लें तो पूरी कमाई घटकर +$177 (PF 1.01) रह जाती है। कमी: साढ़े 5 साल में सिर्फ़ 94 trade, साल का सिर्फ़ $209, इसलिए profit ÷ DD 0.46 रहा (0.50 चाहिए)। अकेले EA के लायक नहीं, पर साथी इंजन बन सकता है।',
  params: { n: 50, sd: 2, gap: 0.25, slF: 0.5, risk: 40, maxU: 5, levels: 3 }, vary: ['n', 'sd', 'gap', 'slF', 'risk'],
  make(P) { let D, H, m, s, dn = -1, o0 = 0, done, lastK = -1, side = 0; return {
    init(x) { D = resample(x.B, 1440); H = resample(x.B, 60); const r = D.c.map((c, i) => c / D.o[i] - 1), n = Math.round(P.n); m = sma(r, n); s = stdev(r, n); },
    onBar(x) {
      const q = Math.floor((x.t + 72e5) / 864e5), s0 = q * 864e5 - 72e5;
      if (q !== dn) { dn = q; o0 = x.bid; done = false; x.cancel(); if (x.nPos) x.closeAll('time'); }
      const k = H.last(x.t), nayi = k !== lastK; lastK = k;
      if (x.t - s0 >= 22.5 * 36e5) { if (x.nPos) x.closeAll('time'); x.cancel(); return; }
      if (x.nPos || !nayi || done || k < 0 || H.t[k] < s0 || x.t - s0 > 20 * 36e5) return; const d = D.last(x.t); if (isNaN(s[d] ?? NaN)) return;
      const r = H.c[k] / o0 - 1; side = r > m[d] + P.sd * s[d] ? 1 : r < m[d] - P.sd * s[d] ? -1 : 0; if (!side) return;
      done = true; const mv = side * (x.bid - o0); if (!(mv > 0)) return; const w = P.slF * mv, u = Math.min(P.maxU, Math.round(P.risk / (w * x.S.uv))); if (!u) return;
      const e = side > 0 ? x.ask : x.bid, adj = side > 0 ? 0 : x.spread, b0 = x.bid; x.market(side, u, { sl: b0 - side * w + adj });
      for (let j = 1; j < P.levels; j++) { const g = side * P.gap * mv * j; x.pend(side, e + g, u, { sl: b0 + g - side * w + adj }); }
    },
    onFill(x, p) { for (const r of x.basket().pos) r.sl = side > 0 ? Math.max(r.sl, p.sl) : Math.min(r.sl, p.sl); },
    onFlat(x) { x.cancel(); } }; },
};
