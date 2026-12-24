import { resample, atr } from '../engine.mjs';
export default {
  id: 'G008', day: 2, name: 'Weekly Open Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'हफ़्ते का पहला भाव (weekly open) बड़े खिलाड़ियों की लाइन है। भाव उससे दूर जाए तो उसी तरफ़ grid, शुक्रवार को सब बंद। हर हफ़्ता नई शुरुआत, weekend का gap नहीं झेलना।',
  plan: {
    'शुरुआत': 'सोमवार का पहला भाव = बीच की लाइन। उससे आधा D1 ATR ऊपर BUY STOP, आधा नीचे SELL STOP',
    'Gap': 'हर आधा D1 ATR और आगे जाने पर एक और trade उसी तरफ़',
    'Lot / Level': 'हर trade 0.01, एक तरफ़ ज़्यादा से ज़्यादा 3 level',
    'Profit': 'कोई TP नहीं; शुक्रवार रात 1:30 IST (20:00 UTC) पर सब बंद',
    'Loss की हद': 'SL आख़िरी भरे level से 0.75 ATR पीछे, सब trade का एक ही',
    'हफ़्ते की हद': 'हर तरफ़ हफ़्ते में सिर्फ़ 1 कोशिश। शुक्रवार को नई entry नहीं' },
  sabak: 'सारी कमाई अकेले 2025 से आई (+$2,093); 2021 में −$634 और 2026 में DD $1,492। हफ़्ते की लाइन अकेले काफ़ी filter नहीं।',
  params: { gapAtr: 0.5, slAtr: 0.75, levels: 3, fri: 20 }, vary: ['gapAtr', 'slAtr'],
  make(P) { let D, A, wk = -1, on = false; const DAY = 864e5; return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    onBar(x) {
      const w = Math.floor((x.t + 4 * DAY + 2 * 36e5) / (7 * DAY)), m = (x.t + 4 * DAY + 2 * 36e5) % (7 * DAY); // hafta Shanivaar 22:00 UTC se; m = usme beeta samay
      if (w !== wk) { wk = w; on = false; x.cancel(); if (x.nPos) x.closeAll('time'); const d = D.last(x.t); if (d < 20) return; const a = A[d], o = x.bid; on = true;
        for (let i = 0; i < P.levels; i++) { const z = (i + 1) * P.gapAtr * a, b = o + z, s = o - z; x.pend(1, b + x.spread, 1, { sl: b - P.slAtr * a }); x.pend(-1, s, 1, { sl: s + P.slAtr * a + x.spread }); } return; }
      if (!on) return; // Guruvaar 22:00 UTC = 5 din, Shukravaar 20:00 UTC = 5 din 22 ghante
      if (m >= 5 * DAY) x.cancel(); if (m >= 5 * DAY + (P.fri + 2) * 36e5 && x.nPos) { x.closeAll('friday'); on = false; }
    },
    onFill(x, p) { if (x.basket().n > 1) for (const q of x.basket().pos) if (q.side === p.side) q.sl = p.side > 0 ? Math.max(q.sl, p.sl) : Math.min(q.sl, p.sl); },
    onClose(x, p) { x.cancel((q) => q.side === p.side); } }; },
};
