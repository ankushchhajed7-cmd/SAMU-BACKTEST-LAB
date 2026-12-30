import { combine } from '../engine.mjs';
import G006 from './G006.mjs'; import G009 from './G009.mjs'; import G010 from './G010.mjs'; import G024 from './G024.mjs';
import { OTH } from '../kit.mjs';
// Chaaron ke apne signal, jaise ke taise. Har nayi basket ka lot = $risk / (0.01 lot par us basket ka poora pehla loss). mult = pehle SL ki doori ka kitna guna poori basket ka loss hai.
const even = (st, risk, mult) => { let v, k = 1, tk = -1; const size = (x, price, o) => { if (!x.nPos && !x.pendings.length && x.t !== tk) { tk = x.t; k = Math.min(5, Math.round(risk / (mult * Math.abs(price - o.sl) * x.S.uv))); } return k; }; return {
  init(x) { v = Object.create(x, { market: { value: (s, u, o) => (size(x, s > 0 ? x.ask : x.bid, o) ? x.market(s, k * u, o) : null) }, pend: { value: (s, p, u, o) => (size(x, p, o) ? x.pend(s, p, k * u, o) : null) } }); st.init(v); },
  onBar() { st.onBar(v); }, onFill(x, p) { if (st.onFill) st.onFill(v, p); }, onClose(x, p, w, pl) { if (st.onClose) st.onClose(v, p, w, pl); }, onFlat(x, r) { if (st.onFlat) st.onFlat(v, r); } }; };
export default {
  id: 'G064', day: 8, khep: 2, lot: 'हर trade 0.01 से 0.05 (हर basket का पहला loss करीब $40)', name: 'Four Session Equal Risk Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'Day 7 में दिखा था कि चारों session वाली grid साथ चलाना किसी एक को चुनने से बेहतर है। कमी: सबका lot 0.01 था, इसलिए 2026 में एक ही grid पूरे खाते को हिला देती थी। यहाँ हर grid का दाँव बराबर $40। कोई चुनाव नहीं, जो घाटे में थीं वे भी शामिल।',
  plan: {
    'चार grid': 'Asia BUY (G006), London की टूट (G024), New York की टूट (G010), H4 retest (G009)। चारों के अपने पुराने नियम',
    'Lot (नया)': 'हर basket शुरू होते समय lot इतना कि उसका पूरा पहला loss करीब $40 हो, 0.01 से 0.05। 0.01 भी बड़ा पड़े तो उस दिन वह grid छुट्टी पर',
    'Gap / Level': 'Asia 3 level, London 3 टुकड़े, New York 3 level, retest 5 level तक',
    'Profit': 'Asia, London और New York उसी दिन बंद; retest का SL साथ-साथ चलता है',
    'Loss की हद': 'हर grid का अपना SL, हर basket का पहला loss करीब $40; एक का SL दूसरे को नहीं छूता' },
  sabak: '6/6 और अब तक का सबसे बड़ा profit (+$10,351), 2021–23 भी सबसे मज़बूत (+$4,772)। पर DD $2,161, Ankush की "DD कम" वाली शर्त पर भारी। Retest (+$5,595) और New York (+$4,132) कमाते हैं, London वाला हिस्सा घाटे में (−$338)। अप्रैल से जून 2026 तीनों महीने घाटे में।',
  params: { risk: 40, slX: 1 }, vary: ['risk', 'slX'],
  make(P) { return combine([['A', even(G006.make({ ...G006.params, slGap: G006.params.slGap * P.slX }), P.risk, 1.5 / 0.7)], ['L', even(G024.make({ ...G024.params, slW: G024.params.slW * P.slX }), P.risk, 3)],
    ['N', even(G010.make({ ...G010.params, slW: G010.params.slW * P.slX }), P.risk, 1)], ['R', even(G009.make({ ...G009.params, sl: G009.params.sl * P.slX }), P.risk, 1)]]); },
};
