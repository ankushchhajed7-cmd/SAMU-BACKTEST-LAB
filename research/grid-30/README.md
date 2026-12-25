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
| `check-g012.py` | G012 ki alag Python ginti + hamesha BUY se tulna → `results/G012-check.json` |
| `check-data.mjs` | sirf jaanch: nakli Ravivaar candle hata kar wahi 6 jaanch (results/ nahi badalta) |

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

24 Dec (Day 2): G006 (gold) alag Python code se: bilkul same ($33.83, 1,250 basket, DD $1,054.84).

25 Dec (Day 3): G012 (gold) alag Python code se (`check-g012.py` → `results/G012-check.json`): bilkul same ($10,749.52, 108 basket, DD $1,865.30, 21–23 $1,269.24).
Usi file me sawaal "kamai idea ki hai ya gold ki tezi ki?":

| Gold 2021 → Jun 2026 | Net | 21–23 | 24–26 | Max DD |
|---|---|---|---|---|
| G012 | $10,750 | $1,269 | $9,480 | $1,865 |
| Hamesha BUY, wahi lot aur SL (vote nahi) | $9,525 | −$590 | $10,116 | $4,071 |
| Hamesha BUY, wahi lot, SL nahi | $8,004 | −$1,247 | $9,251 | $3,559 |
| Sirf BUY vote | $9,563 | $747 | $8,816 | $1,638 |
| Sirf SELL vote | $992 | $388 | $604 | $1,322 |

Yaani profit ka bada hissa gold ki tezi ka hai; vote ka asli fayda DD aadha karna hai. Gold lambi mandi me jaaye to yeh kamai nahi dohraayegi. Faisle ka samay 03–19 UTC badalne par net $10,222–$11,274, DD $1,714–$2,330. Max 0.05 lot par $9,278, DD $1,333 (yeh sirf naap hai; aage alag ID se hi). G012 ka lot 0.10 tak jaata hai (G003 0.05 tak), isliye $ ki seedhi tulna nahi, Ratio dekho.

**Dhyan (Day 3 research):** padhe gaye do web page (gold ORB, trade management) ke kul ank Jul 2026 ke baad tak ke the. Unka koi ank ya setting yahan nahi liya gaya, sirf G010 ki disha ka vichaar.

## Khula sawaal: gold data ki nakli candle (Day 2, 24 Dec 2026 ko mili)
Dukascopy M1 me bazaar band hone par bhi 00:00 UTC par ek sapaat candle hai: har Ravivaar + chhuttiyan, kul 291. Isse D1 me hafte ki 6 candle ban jaati hain (1,709 ki jagah 1,418 honi chahiye), yaani D1 ATR / EMA / high-low thode galat. G001–G008 sab is data par bane hain.
`node research/grid-30/check-data.mjs` (wahi niyam, candle hata kar):

| ID | Official | Saaf data |
|---|---|---|
| G003 | 4/6, $2,767 (21–23 −$211), DD $1,161 | 4/6, $2,559 (21–23 −$354), DD $1,151 |
| G005 | 3/6, $800 (−$486), DD $763 | 3/6, $1,082 (−$438), DD $556 |
| **G006** | **FAIL 0/6, $34 (−$73), DD $1,055** | **WATCH 4/6, $664 (+$150), DD $1,136, PF 1.08** |
| G007 | 1/6, −$319 (−$127), DD $1,683 | 1/6, $271 (−$264), DD $1,667 |
| G008 | 2/6, $1,213 (−$746), DD $1,492 | 2/6, $873 (−$363), DD $1,627 |
| G009 | 5/6, $1,797 (+$253), DD $1,256 | 5/6, $1,904 (+$536), DD $1,264 |
| G010 | 5/6, $1,083 (+$596), DD $906 | 5/6, $1,310 (+$650), DD $760 |
| G011 | 2/6, $385 (−$432), DD $1,676 | 2/6, $146 (−$172), DD $2,133 |
| **G012** | **PASS 6/6, $10,750 (+$1,269), DD $1,865** | **PASS 6/6, $6,658 (+$325), DD $1,782** |

G001 (0/6), G002 (1/6), G004 (0/6) ka score same. Saaf G006 bhi Python se same ($664.31, 1,303 basket); dugne spread par uska 2021–23 −$65.
**Engine abhi nahi badla** (pakka niyam: G003 ka nateeja same rahe). Ankush "haan" kahe tabhi `loadBars` me candle hatao aur G001 se saare idea dobara chalao; tab tak official ank purane data ke hain. FINAL se pehle yeh faisla zaroori.
G008 ke 10 chhutti wale hafte me Shukravaar 20:00 UTC ka data nahi tha, wo basket agle hafte ke khulne par band hui (+$759).
