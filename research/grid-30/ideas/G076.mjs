import { resample, atr } from '../engine.mjs';
import { OTH, daily } from '../kit.mjs';
// Seedhi ki line saal ke high se naapi jaati hai, entry se nahi. k = 0 (paas wali) .. 2 (door wali): bhaav high se (k+1) line ke andar → trade, SL uske 1 line neeche.
export default {
  id: 'G076', day: 11, lot: 'हर level 0.01 से 0.05 (पूरी सीढ़ी का जोखिम $150 तक)', name: 'Year Peak Ladder', symbol: 'XAUUSD', others: OTH,
  soch: 'एक research (Bianchi और साथी, 2016, commodity futures) कहती है कि जो चीज़ अपने साल भर के high के पास हो वह अक्सर आगे भी चलती है, आम momentum से भी बेहतर। तो यहाँ 20 दिन का high या औसत कुछ नहीं देखते। सिर्फ़ एक सवाल: gold साल के high से कितना नीचे है? पास आता जाए तो trade जुड़ते हैं, दूर जाता जाए तो एक-एक करके कटते हैं। साल के high से 3 ATR से ज़्यादा नीचे हो तो पूरी छुट्टी।',
  plan: {
    'शुरुआत': 'रोज़ 07:00 UTC (12:30 IST): साल का high = पिछले 250 दिन का सबसे ऊँचा भाव (शुरू में कम से कम 100 दिन)। भाव इससे 3 D1 ATR के अंदर → BUY। SELL नहीं',
    'Gap': 'लाइनें साल के high से नापी जाती हैं: 3, 2 और 1 ATR नीचे। जिस लाइन के अंदर भाव आए उसका 1 trade। दिन में 1 ही नया trade, और खुली सीढ़ी loss में हो तो कोई नया नहीं',
    'Lot / Level': '3 level; हर level का lot = $50 ÷ उसके SL की दूरी, पर कम से कम 0.01 और ज़्यादा से ज़्यादा 0.05। तीनों का कुल जोखिम $150 से ऊपर जाए तो वह level छोड़ो',
    'Profit': 'कोई TP नहीं; साल का high ऊपर जाए तो तीनों SL भी ऊपर',
    'Loss की हद': 'हर level का SL अपनी लाइन से 1 ATR नीचे (high से 4, 3 और 2 ATR)। तीनों कटें तो कुल loss $150 तक (gap और swap छोड़कर)' },
  sabak: '5/6, पर फेल: 2021–23 में −$183, और तीनों लाइनें उस समय घाटे में रहीं। +$5,306 में से सारी कमाई 2024–26 की तेज़ी की है, 754 दिन तक नया high नहीं बना। साल का high पास होना अकेले काफ़ी नहीं: सपाट बाज़ार में gold high के पास आकर बार-बार लौटता है और हर बार SL खाता है। सबसे बड़ी 5 basket हटा दें तो +$1,477 बचता है।',
  params: { days: 250, line: 1, room: 1, risk: 50, purse: 150, maxU: 5 }, vary: ['days', 'line', 'room', 'risk', 'purse'],
  make(P) { let D, A; const go = daily(7); return {
    init(x) { D = resample(x.B, 1440); A = atr(D, 14); },
    onBar(x) { if (!go(x.t)) return; const d = D.last(x.t); if (d < 99) return; const a = A[d], uv = x.S.uv; let pk = x.bid; for (let j = Math.max(0, d - Math.round(P.days) + 1); j <= d; j++) if (D.h[j] > pk) pk = D.h[j];
      const SL = (k) => pk - (P.line * (k + 1) + P.room) * a; let jok = 0, pl = 0;
      for (let k = 0; k < 3; k++) { const b = x.basket('P' + k); if (!b.n) continue; for (const p of b.pos) { p.sl = Math.max(p.sl, SL(k)); jok += Math.max(0, p.u * (p.e - p.sl) * uv); } pl += x.pl('P' + k); }
      if (pl < 0) return;
      for (let k = 2; k >= 0; k--) { if (x.basket('P' + k).n || pk - x.bid > P.line * (k + 1) * a) continue; const door = (x.ask - SL(k)) * uv, u = Math.min(P.maxU, Math.max(1, Math.floor(P.risk / door + 1e-9)), Math.floor((P.purse - jok) / door + 1e-9)); if (u < 1) continue;
        x.market(1, u, { b: 'P' + k, sl: SL(k) }); break; } } }; },
};
