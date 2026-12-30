import G025 from './G025.mjs';
import { OTH } from '../kit.mjs';
export default {
  id: 'G063', day: 8, khep: 2, lot: 'सीढ़ी 0.01, New York 0.01 से 0.05', name: 'Month Cap Duo Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'G025 (Day 7 तक का सबसे अच्छा) की असली कमी: 2021 और 2026 में लगातार घाटे वाले महीने। यहाँ पूरे खाते पर महीने की एक दीवार है: महीने में $250 गए तो सब बंद और अगले महीने तक छुट्टी।',
  plan: {
    'दोनों इंजन': 'G025 जैसे के तैसे: 100 दिन के औसत वाली BUY सीढ़ी ($75 ÷ D1 ATR) और New York की टूट (हर level $20)',
    'Gap / Level': 'सीढ़ी: रोज़ 1, 10 तक। New York: आधा दायरा, 3 तक (G025 वाला ही)',
    'Lot': 'सीढ़ी 0.01, New York 0.01 से 0.05',
    'महीने की दीवार (नया)': 'महीने की शुरुआत से खाता (खुले trades मिलाकर) $250 नीचे → उसी पल सब बंद, सब order हटाओ, महीना ख़त्म होने तक कोई trade नहीं',
    'Profit': 'G025 वाला ही: SL आगे खिसकता है; New York उसी दिन बंद',
    'Loss की हद': 'एक महीने में $250 (gap छोड़कर), ऊपर से हर इंजन का अपना SL' },
  sabak: '6/6, पर नया कुछ नहीं: महीने की $250 वाली दीवार साढ़े 5 साल में सिर्फ़ 2 बार लगी (जून 2021, मई 2026)। G025 से फ़र्क़ बस इतना: +$6,445 से +$6,655, DD $1,048 से $1,011। असली खाते में दीवार रखना अच्छा है, पर यह G025 ही है।',
  params: { ...G025.params, cap: 250 }, vary: ['n', 'risk', 'trail', 'risk2', 'gapW', 'cap'],
  make(P) { const st = G025.make(P); let mk = -1, off = false; return {
    init(x) { st.init(x); },
    onBar(x) { const m = new Date(x.t).getUTCMonth(); if (m !== mk) { mk = m; off = false; x.eqStop = x.equity - P.cap; } if (!off) st.onBar(x); },
    onFill(x, p) { st.onFill(x, p); }, onClose(x, p, w, pl) { st.onClose(x, p, w, pl); }, onFlat(x, r) { st.onFlat(x, r); }, onEqStop() { off = true; } }; },
};
