import { resample, atr, supertrend } from '../engine.mjs';
import { OTH, units, fresh } from '../kit.mjs';
export default {
  id: 'G058', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $40)', name: 'Triple Supertrend Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'एक ही Supertrend पर भरोसा नहीं। तीन अलग चौड़ाई के Supertrend, हर एक का अपना trade। छोटा वाला जल्दी पलटता है, बड़ा वाला धीरे, इसलिए grid अपने आप भरती और ख़ाली होती है।',
  plan: {
    'शुरुआत': 'H4 Supertrend (10) की चौड़ाई 2, 3 और 4 ATR: हर एक ऊपर → अपना BUY, नीचे → अपना SELL',
    'Gap': 'भाव से नहीं: तीनों अलग समय पर पलटते हैं',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level; lot = $40 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'अपना Supertrend पलटे → वह trade बंद और उल्टी तरफ़ नया',
    'Loss की हद': 'हर trade का पक्का SL: अपनी चौड़ाई + 1 ATR। SL लगे तो उस Supertrend के पलटने तक छुट्टी' },
  sabak: 'तीन Supertrend मिलकर भी सपाट बाज़ार नहीं सँभाल पाए: 2021–23 में −$286, DD $1,984, PF 1.19। कमाई 2023 से 2025 की तेज़ी से आई, और 2026 में सिर्फ़ 1 trade (0.01 भी बड़ा पड़ा)।',
  params: { len: 10, m: 1, risk: 40 }, vary: ['len', 'm', 'risk'],
  make(P) { let Q, A4; const nw = fresh(), MM = [2, 3, 4], dir = [], stop = [0, 0, 0]; return {
    init(x) { Q = resample(x.B, 240); A4 = atr(Q, Math.round(P.len)); MM.forEach((m, i) => { dir[i] = supertrend(Q, Math.round(P.len), m * P.m); }); },
    onBar(x) { const k = Q.last(x.t); if (!nw(k) || k < 60) return; for (let i = 0; i < 3; i++) { const s = dir[i][k], b = x.basket('S' + i); if (b.n && b.pos[0].side !== s) x.closeBasket('S' + i, 'flip'); if (stop[i] && stop[i] !== s) stop[i] = 0; if (x.basket('S' + i).n || stop[i]) continue;
      const w = (MM[i] * P.m + 1) * A4[k], u = units(P.risk, w, x.S.uv); if (u) x.market(s, u, { b: 'S' + i, sl: x.bid - s * w + (s > 0 ? 0 : x.spread) }); } },
    onClose(x, p, why) { if (why === 'sl') stop[+p.b.id.slice(1)] = p.side; } }; },
};
