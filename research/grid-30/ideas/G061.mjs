import { resample, atr, ema, highest, lowest } from '../engine.mjs';
import { OTH, units, fresh, ladder } from '../kit.mjs';
export default {
  id: 'G061', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $30)', name: 'Free Ride Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'नया trade सिर्फ़ बाज़ार के पैसे से: अगला level तभी जुड़ता है जब पुराने trades का पक्का हो चुका profit उसका पूरा SL भर दे। इसलिए 8 trade खुले हों तब भी जोखिम पहले 1 trade जितना ही रहता है।',
  plan: {
    'शुरुआत': 'H4 भाव पिछले 40 candle का high तोड़े और D1 EMA50 के ऊपर → BUY (low तोड़े और नीचे → SELL)',
    'Gap': 'भाव सब trades के औसत से 2 H4 ATR आगे हो → एक और trade। यानी पहला gap 2 ATR, फिर छोटा होता जाता है',
    'Lot / Level': 'ज़्यादा से ज़्यादा 8 level; lot = $30 ÷ SL की दूरी, सबका बराबर। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; चलता SL ही profit लॉक करता है',
    'Loss की हद': 'सबका SL = सबसे अच्छा भाव − 2 H4 ATR। पूरी basket का सबसे बुरा loss हमेशा करीब $30 (gap छोड़कर)' },
  sabak: 'जोखिम सच में 1 trade जितना रहा, पर सिर्फ़ 10% basket जीतीं: 204 में से ज़्यादातर छोटे loss। कुल +$560, 2021–23 में −$376 और DD $1,470। Level बहुत जल्दी जुड़ते हैं, इसलिए मामूली वापसी में सब कट जाता है।',
  params: { don: 40, emaD: 50, w: 2, risk: 30, levels: 8 }, vary: ['don', 'emaD', 'w', 'risk'],
  make(P) { let Q, D, E, A4, HI, LO; const nw = fresh(); return ladder({
    init(x) { Q = resample(x.B, 240); D = resample(x.B, 1440); E = ema(D.c, Math.round(P.emaD)); A4 = atr(Q, 14); HI = highest(Q.h, Math.round(P.don)); LO = lowest(Q.l, Math.round(P.don)); },
    hold(x, st) { const b = x.basket(); if (b.n >= P.levels) return; let m = 0; for (const p of b.pos) m += p.e / b.n; if (st.side * (x.bid - m) >= st.w + x.spread) x.market(st.side, st.u, { sl: x.bid - st.side * st.w + (st.side > 0 ? 0 : x.spread) }); },
    sig(x) { const k = Q.last(x.t); if (!nw(k)) return null; const d = D.last(x.t); if (k < P.don + 1 || isNaN(E[d] ?? NaN)) return null; const s = Q.c[k] > HI[k - 1] && D.c[d] > E[d] ? 1 : Q.c[k] < LO[k - 1] && D.c[d] < E[d] ? -1 : 0; if (!s) return null; const w = P.w * A4[k]; return { side: s, w, trail: w, n: 1, u: units(P.risk, w, x.S.uv) }; } }); },
};
