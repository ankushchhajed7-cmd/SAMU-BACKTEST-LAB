import { combine } from '../engine.mjs';
import G009 from './G009.mjs'; import G010 from './G010.mjs'; import G025, { slow, sized } from './G025.mjs';
// Engine 1 + 2 = G025 jaisa ka taisa. Engine 3 = G009 ke wahi signal, lot = $risk3 / pehle trade ke SL ki doori; usi basket ke baaki level ka lot bhi wahi. 0 aaye to order hi nahi.
export const sizedBase = (st, risk, maxU) => { let v, k = 0; return {
  init(x) { v = Object.create(x, { pend: { value: (side, price, u, o) => { if (o.tag === 'pehla') k = Math.min(maxU, Math.round(risk / ((Math.abs(price - o.sl) - x.spread) * x.S.uv))); return k > 0 ? x.pend(side, price, k, o) : null; } } }); st.init(v); },
  onBar() { st.onBar(v); }, onFill(x, p) { st.onFill(v, p); }, onFlat(x, r) { st.onFlat(v, r); } }; };
export default {
  id: 'G029', day: 8, lot: 'इंजन 1 का हर trade 0.01, New York और Retest वाले 0.01 से 0.05', name: 'Equal Risk Trio Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'अब तक के सबसे अच्छे G025 की असली कमी: 2021 में −$291 और 603 दिन तक नया high नहीं। वजह: उसकी सीढ़ी सिर्फ़ BUY करती है और New York इंजन एक ही दिन का है, यानी कई दिन की गिरावट में कमाने वाला कोई नहीं। यहाँ तीसरा इंजन जुड़ता है जो दोनों तरफ़ चलता है (BUY और SELL) और टूटी लाइन पर वापसी का इंतज़ार करता है। तीनों का पहला दाँव बराबर।',
  plan: {
    'इंजन 1: सीढ़ी': 'रोज़ 07:00 UTC (12:30 IST): D1 बंद भाव 100 दिन के औसत से ऊपर → 0.01 BUY, profit में हो तो रोज़ 1 और। कुल level = $75 ÷ D1 ATR, 10 तक (G025 वाला ही)',
    'इंजन 2: New York': 'NY सुबह 8:00 से 9:30 के दायरे की टूट, दायरे की आधी चौड़ाई पर अगला level, 3 तक। हर level का SL करीब $20 (G025 वाला ही)',
    'इंजन 3: Retest (नया)': 'H4 भाव 20 candle का high तोड़े और D1 EMA50 के ऊपर → टूटी लाइन पर BUY LIMIT, 3 दिन तक। नीचे की टूट में SELL LIMIT (G009 के signal)',
    'इंजन 3: Gap / Level': 'भाव 1 H4 ATR profit में जाए → एक और trade, पहला + 4 और = 5 तक',
    'इंजन 3: Lot': '$20 ÷ पहले SL की दूरी, 0.01 के टुकड़ों में, ज़्यादा से ज़्यादा 0.05। सब level का lot वही। 0.01 भी बड़ा पड़े (H4 ATR करीब $40 से ज़्यादा) तो छुट्टी',
    'Profit': 'किसी में TP नहीं। सीढ़ी और Retest: SL साथ-साथ आगे खिसकता है। New York: उसी दिन NY 16:00 पर सब बंद',
    'Loss की हद': 'सीढ़ी: सबका SL = सबसे अच्छा भाव − 2 D1 ATR, फिर 5 दिन छुट्टी। New York: SL दायरे की 1 चौड़ाई, दिन में 1 कोशिश। Retest: पहला SL 1 H4 ATR, फिर सबका SL 2 H4 ATR पीछे। तीनों की basket अलग' },
  sabak: '6/6 पास, profit अब तक का सबसे बड़ा (+$9,903) और G025 की 2021 वाली कमी सुधरी (−$291 से +$532)। पर कीमत लगी: DD $1,048 से बढ़कर $1,531, 2022 अब घाटे में (−$253), और नया high न बनने का दौर वही 604 दिन। यह फ़ायदा भी ज़्यादातर बड़े lot का है, नए इंजन का नहीं: G025 का ही दाँव 1.5 गुना करते तो +$9,673 और DD सिर्फ़ $1,392 मिलता। तीनों इंजन पुराना नतीजा देखकर चुने गए हैं, इसलिए असली परीक्षा LOCK data ही है।',
  params: { ...G025.params, risk3: 20, maxU3: 5, don: 20, step: 1 }, vary: ['n', 'risk', 'trail', 'risk2', 'gapW', 'risk3', 'don', 'step'],
  make(P) { return combine([['T', slow(P)], ['N', sized(G010.make(P), P.risk2, P.maxU2)], ['R', sizedBase(G009.make({ ...G009.params, don: P.don, step: P.step }), P.risk3, P.maxU3)]]); },
};
