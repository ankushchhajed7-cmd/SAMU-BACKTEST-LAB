import { resample } from '../engine.mjs';
import { OTH, H, DAY, wd, hr, units, ladder } from '../kit.mjs';
export default {
  id: 'G043', day: 8, khep: 2, lot: 'हर level 0.01 से 0.05 (पहला SL करीब $30)', name: 'Pivot Step Grid', symbol: 'XAUUSD', others: OTH,
  soch: 'Pivot, R1, R2, S1, S2 पुराने floor trader की लाइनें हैं जो कल के high, low और बंद भाव से बनती हैं। भाव R1 तोड़े तो R2 की तरफ़ सीढ़ी, S1 तोड़े तो S2 की तरफ़।',
  plan: {
    'शुरुआत': '07:00 UTC (12:30 IST): भाव Pivot से ऊपर → R1 पर BUY STOP; नीचे → S1 पर SELL STOP। दिन में 1 कोशिश',
    'Gap': 'R1 से R2 की आधी दूरी',
    'Lot / Level': 'ज़्यादा से ज़्यादा 3 level (R1, बीच, R2); lot = $30 ÷ SL की दूरी। 0.01 भी बड़ा पड़े तो छुट्टी',
    'Profit': 'कोई TP नहीं; 20:00 UTC (01:30 IST) पर सब बंद',
    'Loss की हद': 'SL = Pivot की लाइन; हर नए level पर सबका SL आगे' },
  sabak: 'Pivot की लाइनों से दोनों हिस्से profit में (+$790 और +$388), पर PF 1.09 बहुत पतला है और 2025 में −$828। 617 trade, spread दुगना करें तो कमाई आधी (+$594)।',
  params: { slX: 1, gX: 0.5, risk: 30, from: 7, levels: 3 }, vary: ['slX', 'gX', 'risk', 'from'],
  make(P) { let D, done = -1; return ladder({
    init(x) { D = resample(x.B, 1440); },
    sig(x) { const q = Math.floor(x.t / DAY); if (q === done || wd(x.t) % 6 === 0 || hr(x.t) < P.from) return null; done = q; const d = D.last(x.t); if (d < 1) return null; const p = (D.h[d] + D.l[d] + D.c[d]) / 3, s = x.bid > p ? 1 : -1, r1 = s > 0 ? 2 * p - D.l[d] : 2 * p - D.h[d], w = P.slX * Math.abs(r1 - p), gp = Math.abs(D.h[d] - D.l[d] - Math.abs(r1 - p)); if (!(w > 10 * x.spread)) return null;
      return { side: s, at: r1, w, g: Math.max(P.gX * gp, 2 * x.spread), n: P.levels, u: units(P.risk, w, x.S.uv), until: q * DAY + 20 * H }; } }); },
};
