# S7 RECOVERY START — lock ke baad recovery kab shuru ho (29 Dec 2026)

Ankush 29 Dec 2026: "पर्सनल एफेक्ट स्ट्रैटेजी 7 ... एकदम परफेक्ट हो गया है ... रिकवरी का स्टार्ट टाइम क्या रखना है यही हमें डिसाइड
करना है। जब मार्केट एक ट्रेंडिंग मूवमेंट में हो तभी रिकवरी स्टार्ट हो ... जब मार्केट में एक वॉल्यूम होगा अच्छा एक साइड में, तभी ये प्रोसेस
स्टार्ट हो।" Recovery ka tarika wahi rakhna hai, sirf shuru hone ka samay. EA nahi badla.

## S7 ka niyam (PERSONAL FX v11.32 code `S7Manage` se pakka)
- Pehla trade aapka (BUY ya SELL 0.01). Ulti taraf $3 (0.01 lot) par LOCK trade, phir usi taraf har $1 par naya trade.
- Naya trade sirf sabse door wale BUY se $1 upar / sabse door wale SELL se $1 neeche. Beech me kuch nahi, har level ek baar.
- Lot = max(0.01, doosri taraf ka kul − is taraf ka kul): palatne ka pehla trade dono taraf barabar (hedge), phir 0.01.
- SAB trade ka kul +$0.25 par lock, trail peak − $0.10, +$0.50 par sab band (S7_TPCapOn true, default). Alag trade band nahi hote, SL nahi.
- `engine.mjs` = yahi niyam; `selftest.mjs` 1027 PASS: purane `both-side-grid` roop D engine (jo EA ke JS mirror se 40/40 mila tha) se
  400 random raste par har band cycle ka $ barabar + wait/fresh ki misaal.

## Naya: lock ke baad ruko
Lock trade khulte hi (dono taraf trade) grid ruk jaata hai. Start niyam "haan" kahe (5m candle band hone par) tab:
`fresh` = levels = purana sabse door level ya start ka bhaav (jo zyada door), wahan se har $1 (mukhya). `dir` = start par signal ki disha me
turant ek trade. `keep` = purane levels, beech ke paar hue level usi bhaav par.

## Data aur tarika
- **BTC:** Dukascopy BTCUSD M1 1 Jul 2025 → 26 Dec 2026, $1 = 100 bhaav (0.01 lot), spread 7 bhaav (pressure-5m jaisa; 18 bhi), swap 0 maana
  (Exness BTC swap Lab me nahi). Volume = Binance BTCUSDT 5m volume + taker buy.
- **US OIL:** Dukascopy LIGHTCMDUSD M1 (volume ke saath) 1 Jan 2025 → 22 Dec 2026, $1 = 0.10, spread 0.014 (0.03 bhi), SELL swap −$0.449/raat (Fri ×3).
- Har 4 ghante par nayi cycle, BUY aur SELL dono, alag-alag, 14 din tak (30 din bhi). 4 alag start samay (offset 0/1/2/3 ghanta) jode.
  BTC 25,264 cycle me 2,383 lock; oil 24,270 cycle me 3,035 lock. Bina lock wali cycle sab niyam me ek jaisi.
- M1 candle andar O→L→H→C (hari) / O→H→L→C (laal). 14 din baad khuli cycle = us pal ka kul (phansi).
- **Random jaanch:** har niyam ke wait waqt ulat-pulat kar dusri lock cycle ko diye (3 seed) — yaani wahi intezaar, bina signal ke.

## Start niyam (sab band 5m candle par, aage ka data nahi)
| Naam | Niyam |
|---|---|
| RB | 5m close pichhle 1 ghante (12 candle) ke high/low se 2×spread bahar |
| RB + TWAP | upar wala + din ke TWAP ki taraf (s6 ka S6-107 jaisa, bina samay khidki) |
| T2 | 15m EMA20 > EMA50 aur 1h EMA20 > EMA50 aur close 15m EMA20 ke upar (ya teeno ulta) |
| MOM | 3 lagatar ek rang ki 5m candle, chaal ≥ 1 ATR(14) |
| ADX | 15m ADX(14) > 25 |
| VOL | 5m volume ≥ 2× pichhle 4 ghante ka ausat aur body ≥ 60% range (ek-tarfa candle) |
| FLOW (BTC) | volume ≥ 1.5× ausat aur taker buy ≥ 60% (BUY candle) / ≤ 40% (SELL candle) |
| Jod | T2+VOL, T2+FLOW, RB+VOL, RB+T2, RB+T2+VOL, ADX+T2+MOM (sab ek hi disha) |
| Sirf ruko | 1 / 4 / 12 ghanta, koi niyam nahi |

## BTC (spread 7, 4 start samay, 2,383 lock) — `agg-output.txt`
| Niyam | $ / lock | random (wahi wait) | random se behtar | phansi (14 din) | ausat sabse neeche | sabse bura | max lot | $ / har cycle |
|---|---|---|---|---|---|---|---|---|
| **TURANT (abhi ka S7)** | **−5.36** | | | 9 | −30.0 | **−6,487** | 1.71 | **−0.15** |
| sirf ruko 1 ghanta | −3.60 | | | 7 | −28.9 | −2,590 | 1.43 | +0.01 |
| sirf ruko 12 ghanta | −1.42 | | | 6 | −22.0 | −1,441 | 1.27 | +0.22 |
| RB 1h range break | −5.46 | −3.71 | 2/4 | 9 | −28.8 | −6,421 | 1.57 | −0.16 |
| T2 EMA trend | −2.88 | −4.24 | 2/4 | 7 | −25.6 | −2,606 | 1.43 | +0.08 |
| FLOW | −3.03 | −3.65 | 3/4 | 8 | −24.8 | −2,606 | 1.40 | +0.07 |
| **T2 + VOL** | **−1.08** | −2.53 | **4/4** | **6** | −21.7 | −1,564 | 1.40 | **+0.25** |
| T2 + FLOW | −1.16 | −4.57 | 4/4 | 6 | −21.6 | −1,564 | 1.40 | +0.24 |
| RB + VOL | −1.44 | −4.02 | 3/4 | 7 | −23.9 | −1,622 | 1.40 | +0.22 |
| ADX + T2 + MOM | −1.54 | −3.34 | 3/4 | 6 | −22.6 | −2,212 | 1.01 | +0.21 |
- Lock wali cycle 99.5%+ plus me band hoti hai (+$0.25 se +$0.50), par 1,000 me 2–4 cycle 14 din tak phansi, aur unka −$1,000 se −$6,500
  (0.01 se shuru, lot 1.4–1.7 tak) baaki sab kamai kha jaata hai. Sab farak isi phansi cycle ka hai.
- Spread 18: T2+VOL +0.12/lock (turant −10.74). 30 din horizon: T2+VOL −0.65, RB+T2 +0.48, sirf ruko 12h +0.47, turant −27.51.
- `dir` mode (start par disha me trade): koi niyam lagatar aage nahi (ADX +0.47, T2+FLOW +0.47, par RB −13.9). `keep`: T2+FLOW +0.48, baaki minus.

## US OIL (spread 0.014, swap ke saath, 4 start samay, 3,035 lock)
| Niyam | $ / lock | random (wahi wait) | random se behtar | phansi | sabse bura | max lot | $ / har cycle |
|---|---|---|---|---|---|---|---|
| **TURANT (abhi ka S7)** | **−8.54** | | | 32 | **−15,324** | 3.23 | **−0.73** |
| sirf ruko 1 ghanta | −3.86 | | | 30 | −2,886 | 1.44 | −0.14 |
| sirf ruko 12 ghanta | −3.72 | | | 35 | −4,017 | 1.78 | −0.13 |
| **RB 1h range break** | **−3.26** | −3.98 | 2/4 | **24** | −2,324 | 1.46 | **−0.07** |
| RB + T2 | −3.54 | −5.42 | 3/4 | 25 | −4,972 | 2.15 | −0.11 |
| T2 + VOL | −5.02 | −7.72 | 4/4 | 34 | −3,950 | 2.07 | −0.29 |
| VOL | −8.39 | −4.65 | 1/4 | 37 | −9,969 | 2.40 | −0.71 |
- Spread 0.03 (sirf offset 0): sab aur bure; sabse kam bura sirf 12h ruko −3.93, phir ADX −4.57, RB+T2 −4.67; turant −7.34.
- **Oil par koi bhi niyam S7 ko plus nahi karta.** SELL lock ki raat ki swap aur oil ka upar-neeche chalna cycle phansata hai.

## Imaandar faisla
1. **Lock ke turant baad recovery shuru karna sabse bura hai**, BTC aur oil dono par. Ruk kar shuru karne se phansi cycle kam aur sabse bura
   floating bahut chhota (BTC −6,487 → ~−1,500, oil −15,324 → ~−2,300).
2. **Zyaadatar fayda rukne se aata hai, signal se kam.** Wahi wait random samay par dene se bhi lagbhag utna hi fayda (oil me RB random se
   sirf 2/4 baar behtar).
3. **BTC par ek niyam sabse accha aur lagatar:** T2 + VOL (trend + ek-tarfa volume) — 4/4 start samay me random se behtar, sabse kam phansi
   (6), har cycle +$0.25 vs turant −$0.15. Par "sirf 12 ghanta ruko" (+$0.22) bhi lagbhag utna hi hai, yaani signal ka asli fayda chhota hai.
4. **US OIL par koi niyam rukne se saaf behtar nahi** (RB −3.26 vs sirf 1h ruko −3.86, random se 2/4), aur sab minus.
5. Best niyam ke saath bhi 1,000 lock me ~2–3 cycle 14 din phansi (−$1,000+, 0.01 se). S7 ka ye khatra start badalne se khatam nahi hota.

## Kami / bharosa
- M1 candle ki maanyata; BTC swap 0; spread fixed; cycle har 4 ghante alag-alag (asli me ek samay ek cycle, phansi cycle aage ke trade rokti).
- BTC volume Binance ka; EA me MT5 (Exness) tick volume hoga — alag ho sakta hai. FLOW (taker buy) EA me seedha nahi milta.
- Phansi cycle bahut kam (BTC 6–9, oil 24–49) → $/lock ka number in kuch cycle par tika hai; isliye random jaanch aur 4 start samay.

## Files
`engine.mjs` (S7 + ruko niyam), `selftest.mjs` (1027 PASS), `run.mjs` (`node run.mjs BTC 7 4 fresh 14 0`), `agg.mjs`, `agg-output.txt`, `out/*.json`.
