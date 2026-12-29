import { simulate, combine } from '../engine.mjs';
import G006 from './G006.mjs'; import G009 from './G009.mjs'; import G010 from './G010.mjs'; import G024 from './G024.mjs';
// Chaaron engine apne purane niyam par, bina badlav. Kaagaz (paper) wala nateeja usi spread par; report card me sirf wahi basket jo us samay tak BAND ho chuki (lookahead nahi).
const TEAM = (P) => [['Asia', () => G006.make({ ...G006.params, slGap: G006.params.slGap * P.slX })], ['London', () => G024.make({ ...G024.params, slW: G024.params.slW * P.slX })],
  ['NewYork', () => G010.make({ ...G010.params, slW: G010.params.slW * P.slX })], ['Retest', () => G009.make({ ...G009.params, sl: G009.params.sl * P.slX })]];
const gated = (mk, P) => { const st = mk(); let v, recs, lo = 0, hi = 0, sum = 0, wk = -1, on = false; return {
  init(x) {
    recs = simulate(x.B, x.S, mk(), { spread: x.spread }).recs; const t0 = x.B.t[0], ok = (f) => (...a) => (x.nPos || on ? f(...a) : null);
    v = Object.create(x, { market: { value: ok(x.market) }, pend: { value: ok(x.pend) } }); if (st.init) st.init(v);
    v.card = (t) => { while (hi < recs.length && recs[hi].end <= t) sum += recs[hi++].pl; while (lo < hi && recs[lo].end <= t - P.days * 864e5) sum -= recs[lo++].pl; return t - t0 >= P.days * 864e5 && hi > lo && sum > 0; };
  },
  onBar(x) { const w = Math.floor((Math.floor(x.t / 864e5) + 3) / P.every); if (w !== wk) { wk = w; on = v.card(x.t); } st.onBar(v); },
  onFill(x, p) { if (st.onFill) st.onFill(v, p); }, onClose(x, p, why, pl) { if (st.onClose) st.onClose(v, p, why, pl); }, onFlat(x, r) { if (st.onFlat) st.onFlat(v, r); } }; };
export default {
  id: 'G026', day: 7, name: 'Report Card Grid', symbol: 'XAUUSD', others: ['USOIL', 'AUDCAD', 'AUDNZD', 'NZDCAD', 'EURGBP', 'EURCHF'],
  soch: 'कौन-सी grid कब चलेगी, यह पहले से कोई नहीं जानता। तो चार छोटी grid हमेशा कागज़ पर चलती रहें: Asia, London, New York और retest वाली। हर सोमवार सबकी report card देखो: जो पिछले 120 दिन में कागज़ पर profit में है, सिर्फ़ उसी को असली trade की इजाज़त। जो फेल, वह कागज़ पर ही रहे जब तक सुधर न जाए।',
  plan: {
    'चार grid': 'Asia BUY grid (G006), London की टूट (G024), New York की टूट (G010), H4 retest (G009)। चारों के अपने पुराने नियम, कोई बदलाव नहीं',
    'शुरुआत': 'पहले 120 दिन सब कागज़ पर, कोई असली trade नहीं',
    'Report card': 'हर सोमवार: पिछले 120 दिन में बंद हुई कागज़ी basket का जोड़ $0 से ऊपर → उस हफ़्ते वह grid असली trade लेगी; वरना नहीं',
    'Gap / Level': 'हर grid का अपना: Asia 3 level, London 0.03 और काटना, New York 3 level, retest 5 level तक',
    'Lot': 'हर trade 0.01',
    'Profit': 'हर grid का अपना नियम; Asia, London और New York वाली उसी दिन बंद',
    'Loss की हद': 'हर grid का अपना SL। ऊपर से report card: लगातार हारने वाली grid अपने आप बंद हो जाती है' },
  sabak: 'Report card ने नुकसान ही किया: चारों grid हमेशा चालू रखते तो +$4,716 मिलता, report card के साथ सिर्फ़ +$2,983, और DD दोनों में लगभग बराबर ($1,382 और $1,385)। 2021–23 में भी बिना report card बेहतर (+$805 बनाम +$499)। पिछले 120 दिन का profit यह नहीं बताता कि अगला हफ़्ता कैसा जाएगा।',
  params: { days: 120, every: 7, slX: 1 }, vary: ['days', 'every', 'slX'],
  make(P) { return combine(TEAM(P).map(([id, mk]) => [id, gated(mk, P)])); },
};
