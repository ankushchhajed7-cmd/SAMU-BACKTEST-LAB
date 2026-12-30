import { resample, atr, sma } from '../engine.mjs';
import { OTH, H, DAY, wd, units, ladder } from '../kit.mjs';
export default {
  id: 'G051', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $75)', name: 'Turn Confirm Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'G028 ने सिखाया: गिरते gold को सीधे पकड़ना महँगा है। यहाँ गिरावट के बाद पलटने का सबूत चाहिए: तीन दिन लगातार गिरे, फिर भाव कल का high पार करे, तभी BUY।',
  plan: {
    'शुरुआत': 'D1 100 दिन के औसत से ऊपर और 3 बंद भाव लगातार नीचे → कल के high पर BUY STOP, 2 दिन तक। नीचे के trend में उल्टा: 3 दिन चढ़े तो कल के low पर SELL STOP',
    'Gap': '0.5 D1 ATR profit में जाए → एक और trade',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $75 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; SL सबसे अच्छे भाव से 1.5 D1 ATR पीछे चलता है। 10 दिन बाद सब बंद',
    'Loss की हद': 'SL 3 दिन के सबसे नीचे भाव के पास, पर 1.5 D1 ATR से दूर कभी नहीं' },
  sabak: '5/6 जाँच और PF 2.47, पर 2021–23 में −$694, इसलिए फेल। सिर्फ़ 35 basket। पलटने का सबूत माँगने से G028 (−$334) से बहुत बेहतर हुआ (+$3,751), पर सपाट बाज़ार में यह भी घाटे में है।',
  params: { n: 100, g: 0.5, trail: 1.5, life: 10, risk: 75, levels: 3 }, vary: ['n', 'g', 'trail', 'life', 'risk'],
  make(P) { let D, A, M, done = -1; return ladder({
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); M = sma(D.c, Math.round(P.n)); },
    sig(x) { const q = Math.floor(x.t / DAY); if (q === done || wd(x.t) % 6 === 0) return null; done = q; const d = D.last(x.t); if (isNaN(M[d] ?? NaN)) return null; const s = D.c[d] > M[d] ? 1 : -1; for (let j = 0; j < 3; j++) if (!(s * (D.c[d - j] - D.c[d - j - 1]) < 0)) return null;
      const at = s > 0 ? D.h[d] : D.l[d], ex = s > 0 ? Math.min(D.l[d], D.l[d - 1], D.l[d - 2]) : Math.max(D.h[d], D.h[d - 1], D.h[d - 2]), w = Math.min(P.trail * A[d], s * (at - ex) + 0.1 * A[d]);
      return { side: s, at, w, g: P.g * A[d], n: P.levels, wAdd: P.trail * A[d], trail: P.trail * A[d], u: units(P.risk, w, x.S.uv), oUntil: x.t + 46 * H, until: x.t + P.life * DAY }; } }); },
};
