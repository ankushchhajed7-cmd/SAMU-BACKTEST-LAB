# GRID 30 — 30 din, roz 4 grid idea, ant me ek FINAL

**Ankush, 23 Dec 2026:** "मुझे एक ग्रिड ए बनाना है ... डीडी कम रहे, मार्केट में रिस्क कम रहे और प्रॉफिट भी अच्छा निकले ... डेली मुझे 4 आइडिया ... नेक्स्ट 30 डेज। उसके बाद एक फाइनल करेंगे ... बैक टेस्ट के साथ मुझे पूरा रिपोर्ट देना।"
Usi raat: "ग्रिड ये सिर्फ गोल्ड के लिए बनाना है, यानी सब pair पे चलाएंगे लेकिन मेन गोल्ड पे फोकस करना।"
→ Har idea ka **mukhya symbol XAUUSD**, wahi niyam baaki 6 pair par jaanch ke liye.

- Phone par report: https://ankushchhajed7-cmd.github.io/samu-backtest-lab/research/grid-30/
- Day 1 = 23 Dec 2026, Day 30 = 21 Jan 2027 (120 idea), FINAL = uske agle din.

## Files
| File | Kaam |
|---|---|
| `engine.mjs` | simulator + indicator (upar comment me niyam). Badlo to `selftest.mjs` pass hona zaroori, aur purane idea ke number same rehne chahiye |
| `ideas/G0XX.mjs` | ek idea = ek file: `id, day, name, symbol, others, soch, plan, sabak, params, vary, make(P)` |
| `run.mjs G0XX` | backtest → `results/G0XX.json` |
| `build-report.mjs` | `index.html` + `TRACKER.md` (haath se number kabhi nahi) |
| `selftest.mjs` | engine ka haath se nikala hisaab + lookahead jaanch |

## Pakke niyam (23 Dec 2026, badalna mana)
1. **6 jaanch** (`judge` in run.mjs): dono hisse plus · dugne spread par plus · PF ≥ 1.15 · saal ÷ DD ≥ 0.5 · 60%+ saal plus · ±25% setting me 70%+ plus. 6/6 = PASS, pehli + kul 4 = WATCH, baaki FAIL.
2. **Idea ke niyam test se PEHLE likho.** Nateeja dekhkar setting mat badlo. Sudhaar karna ho to wo agle din ka NAYA idea hai (naya ID), taaki ginti imaandaar rahe.
3. **LOCK:** XAUUSD / forex 1 Jul 2026 se, US OIL 1 Oct 2026 se aage ka data 30 din tak nahi dekhna. Sirf FINAL wale din `run.mjs --final`. 120 idea me se kuch sirf kismat se achhe dikhte hain; LOCK hi asli pareeksha hai.
4. Har idea me **DD ki likhi hui hadd** (SL ya basket stop) aur max level zaroori. Bina hadd ka grid / martingale (lot guna) nahi: Lab me sab fail (`../grid-ai`, `../hedge-grid`, `../gold-killer`).
5. Fail bhi poora report hoga. Koi vaada nahi ki profit pakka hai.

## Maanyataaein
Gold 0.01 lot = 1 oz, spread 0.20 (stress 0.40), swap −$0.30 / raat dono taraf (andaza; Exness swap-free ho to nateeja thoda behtar). US OIL Exness swap. Forex pair (Dukascopy M5, `data/dukascopy-fx/`) ka spread, swap aur $ value andaza hai. Slippage aur news ke samay ka bada spread nahi gina.

## Doosri jaanch
23 Dec: G001 (AUDCAD, EURCHF) aur G003 (gold) ko alag Python code se dobara ginaa: G001 bilkul same ($471.68, 194 basket; −$528.53, 173), G003 $2,763 vs $2,767 (287 basket same).
