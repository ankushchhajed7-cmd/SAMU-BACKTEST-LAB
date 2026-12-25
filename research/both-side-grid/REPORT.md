# BOTH-SIDE $1 GRID — gold + US OIL backtest (25 Dec 2026)

Ankush 25 Dec 2026: pehla BUY 0.01, +$0.25 par lock, trailing, +$0.50 tak. Bhaav neeche har $1 par SELL 0.01 (99, 98, 97…),
upar har $1 par BUY 0.01 (101, 102…). Koi SL nahi. "बाय के ट्रेड रहो या सेल के, क्लोज तभी होगे जब ... टोटल प्रॉफिट $0.25 से $0.50"
→ saare trade ek saath band. Pair: "दोनों पर" (gold + US OIL). EA nahi bana.

## Niyam jaise chalaye
- **Roop A (Ankush ki misaal, mukhya):** levels pehle BUY ke bhaav se pakke. BUY sirf sabse upar wale BUY se $1 upar, SELL sirf sabse
  neeche wale SELL (shuru me pehla BUY) se $1 neeche; har level cycle me ek baar. Misaal 100 → 98 → 101 = 2 BUY + 2 SELL, kul −$4 (selftest).
- **Roop B (doosra padhna):** pichhle kisi bhi trade se $1 upar = BUY, $1 neeche = SELL. Chhote upar-neeche me ye anginat trade kholta hai
  (gold 35,693, oil 2 lakh+ ek saath) → chalane layak nahi, sirf tulna ke liye.
- Kul = saare khule trade + swap. Kul ≥ +$0.25 → lock; floor = max($0.25, sabse upar − $0.10); +$0.50 par turant band. Band hote hi naya BUY.
- Bhaav bid; BUY ask par khule. M1 candle andar O→L→H→C (hari) / O→H→L→C (laal), candle ke beech gap par bharaai open par.
- **Gold:** Dukascopy XAUUSD M1 3 Jan 2021 → 4 Dec 2026 (nakli Ravivaar candle hata kar), 0.01 = 1 oz, $1 = bhaav 1.00, spread 0.20,
  swap 0 maana (Exness gold swap ka number Lab me nahi; jaanch −$0.30/raat dono taraf, Wed ×3).
- **US OIL:** Dukascopy LIGHTCMDUSD M1 1 Jan 2025 → 22 Dec 2026, 0.01 = 10 bbl, spread 0.014, swap long 0 / short −$0.449 raat (Fri ×3).
  "$1" do tarah: **$1 paisa = bhaav 0.10** (mukhya, Ankush ke oil hisaab jaisa) aur $1 bhaav = 1.00 ($10).
- Code: `engine.mjs`, `selftest.mjs` (15 PASS), `run.mjs`, nateeje `results.json` + `run-output.txt`.

## GOLD (roop A, spread 0.20)
| Roop | Net | Max DD | Shuru se sabse neeche | Ek saath max trade | Sabse lambi cycle | Band cycle |
|---|---|---|---|---|---|---|
| **6 saal 2021 → Dec 2026** | **+$79,934** | **$22,000** (Sep 2024 → Feb 2025) | −$16,292 | 424 (4.24 lot, net 1.76) | 264 din (Jun 2021 se) | 158,019, sab plus |
| 2 saal Dec 2024 → Dec 2026 | +$74,174 | $9,462 (Jul 2025) | −$7,911 | 284 | 63 din | 145,005 |
| spread 0.40 | +$41,771 | $33,692 | | 585 | 259 din | |
| swap −$0.30/raat | +$74,136 | **$146,414** (Jun 2021 → Feb 2024) | −$145,575 | 916 | **1,159 din** | |
- Saal: 2021 **−$10,781**, 2022 +$12,489, 2023 +$2,492, 2024 **−$14,447**, 2025 +$29,868, 2026 +$60,215. Kamai zyaadatar 2025–26 ki
  gold ki badi lambi chaal (2,625 → 5,597 → 3,793) se; 30+ din phansi cycle 6.
- **Jaanch (bharosa kitna):** candle ke andar ulta kram maanne par +$101,175 (DD $29,886); trailing hata kar seedha +$0.25 par
  +$52,879 (DD $34,812). Yaani $0.25–0.50 ke chhote target me **net ka number M1 candle ki maanyata par 30–40% hilta hai** (pehle bhi
  FX PRIME scalping me M1 ka plus tick par galat nikla tha). Pakka number sirf tick data se. **DD har haal me $20k+.**
- Roop B: +$129,763 DD $23,754, par ek saath **35,693 trade** → kisi broker par sambhav nahi.

### Gold suraksha roop (A)
| Suraksha | Net | Max DD | Note |
|---|---|---|---|
| Max 10 trade | +$1 | $28 | 4 Jan 2021 se ek hi cycle jam (5 BUY / 5 SELL barabar), 6 saal kuch nahi |
| Max 20 trade | −$3,058 | $7,233 | Jan 2024 se cycle jam, −$3,626 khula |
| Loss cap $10 | −$44,056 | $46,088 | 25,977 baar cap |
| Loss cap $25 | −$32,082 | $35,695 | 7,994 cap |
| Loss cap $50 | −$23,987 | $29,388 | |
| Loss cap $100 | −$18,856 | $26,264 | 1,473 cap = −$145,849 |
| Max 10 + cap $25 | −$27,014 | $31,712 | |
| Roop B + cap $25 | −$5,171 | $66,016 | |

## US OIL (2 saal, spread 0.014, swap ke saath)
| Roop | Net | Max DD | Max trade | Sabse lambi cycle | Note |
|---|---|---|---|---|---|
| **A, $1 = bhaav 0.10** | **−$84,332** | **$91,926** | 505 (B 227 / S 278) | 336 din | aaj bhi khuli cycle −$88,125 |
| A, $1 = bhaav 1.00 | −$8,169 | $9,182 | 51 | 370 din | khuli −$8,621 |
| A 0.10 bina swap | −$53,778 | $70,652 | 505 | 282 din | swap ke bina bhi minus |
| A 0.10 spread 0.03 | −$86,264 | $92,647 | | | |
| A 0.10 max 10 trade | −$1,615 | $1,635 | 10 | 718 din | 3 Jan 2025 se jam |
| A 0.10 max 20 trade | −$2,772 | $2,935 | 20 | 718 din | jam |
| A 0.10 cap $10 / $25 / $50 / $100 | −$7,830 / −$10,759 / −$7,746 / −$7,551 | $7.8k–10.8k | | | har cap minus |
| A 0.10 max 10 + cap $25 | −$6,776 | $6,870 | 10 | | |
| A 1.00 cap $25 / $100 | −$2,153 / −$2,272 | $2.2k / $2.4k | 9–10 | | |
| B (dono) | −$12.9 lakh / −$112,903 | | 2 lakh+ / 2,248 | | chalane layak nahi |
- Saal (A 0.10): 2025 −$26,479, 2026 −$57,972. Oil Mar 2026 ki badi chaal (55 → 119 → 67) me dono taraf ki seedhi bhar gayi.

## Kyon aisa
1. Bina SL har band cycle plus dikhti hai (jeet ~100%), par asli khatra khuli cycle ka gehra nuksaan hai.
2. Bhaav upar-neeche ghoome to har nayi seedhi pe BUY upar aur SELL neeche khulte hain, aur kul nuksaan badhta jaata hai.
   Cycle tab hi chhootti hai jab bhaav ek taraf lamba chale.
3. Gold ki 2025–26 ki lambi ek-tarfa chaal ne purani phansi cycle chhuda di, isliye 6 saal ka net plus. Oil ulta-pulta chala, cycle phansi reh gayi.
4. Nuksaan ki hadd (cap) lagate hi har jagah minus: chhoti hadd baar-baar katti hai, badi hadd kam katti par bada katti hai.
   Trade ki hadd (max 10/20) lagane par cycle jam ho jaati hai.

## Imaandar faisla
- **US OIL par kisi bhi roop me nahi chalta** (bina hadd −$84k, hadd ke saath bhi −$1.6k se −$10.8k).
- **Gold par bina hadd plus dikhta hai, par 0.01 lot par bhi $22k–$34k ka DD, 424+ trade ek saath, 264 din phansi cycle**; chhote
  swap se DD $146k. $200 ya $10,000 ka khata beech me hi khatam ho jaata. Koi bhi suraksha (cap / max trade) lagao to minus.
- **EA banane layak nahi.** Gold ka plus number tick data par dobara naapna padega, par DD wali kami uske baad bhi rahegi.

---
# ROOP C — pehla SELL $3 neeche (25 Dec 2026, doosra badlaav)
Ankush: "बाय का ट्रेड लगने के बाद $3 के गैप के बाद सेल की ट्रेड लेना स्टार्ट हो जाएगा ... 100 पे ... बाय तो 97 से ... नीचे हर $1 पे ...
मार्केट ऊपर गया तो ... $99 से बाय के ट्रेड लेना स्टार्ट हो जाएंगे". Baaki sab same (0.01, kul +$0.25–0.50 par sab band, koi SL nahi).

## Niyam jaise chalaya
- Pehla BUY 100. SELL sirf 97 par (pehle BUY se 3 kadam neeche), phir 96, 95… (har naya neeche wala level ek baar).
- Pehla SELL khulne tak agar koi aur BUY nahi khula, to BUY ki seedhi 99 se: 99, 100, 101… (100 par doosra BUY bhi, "99 से ऊपर हर $1").
  Doosra padhna "99 ke baad seedha 101" bhi chalaya. Agar SELL se pehle hi 101, 102 par BUY khul chuke, to BUY seedhi wahin se aage.
- SELL ke baad BUY, BUY ke baad phir SELL: dono seedhi apne sabse door wale level se aage (roop A jaisa). Oil par $3 = bhaav 0.30 ($1 = 0.10) aur 3.00.
- Code: `engine.mjs` (variant 'C', `sellGap`, `buyBack`, `buyReuse`), `selftest.mjs` (21 PASS), `run-c.mjs`, `results-c.json`, `run-c-output.txt`.

## GOLD (spread 0.20, swap 0)
| Roop | Net | Max DD | Max trade ek saath | Sabse lambi cycle | 30+ din phansi | Saal |
|---|---|---|---|---|---|---|
| A (v0.9.63) 6 saal | +$79,934 | $22,000 | 424 | 264 din | 6 | 2021 −10.8k · 22 +12.5k · 23 +2.5k · 24 −14.4k · 25 +29.9k · 26 +60.2k |
| **C 6 saal** | **+$45,026** | **$438,371** (9 Feb → 17 Apr 2026) | **1,360** (5.66 net lot) | 179 din | 10 | 2021 +0.1k · 22 +2.7k · 23 +1.6k · 24 +1.7k · 25 +10.4k · 26 +28.4k |
| C 2 saal (Dec 2024 →) | +$38,521 | $438,371 | 1,360 | 153 din | 3 | |
| C, 99 ke baad 101 | +$58,300 | $44,241 | 667 | 264 din | 6 | 2021 −10.7k, 2024 +2.3k |
| C spread 0.40 | +$41,681 | $46,009 | 491 | 170 din | 13 | |
| C swap −$0.30 | +$35,237 | $454,731 | 1,431 | 1,159 din | 4 | |
| C ulta candle kram (jaanch) | +$79,335 | $29,765 | 342 | 179 din | 8 | |
| C seedha TP 0.25 (jaanch) | +$32,878 | $438,362 | 1,360 | 170 din | 9 | |
| C cap $25 / $100 | −$60,851 / −$37,867 | $60.9k / $37.9k | 35 / 61 | | 0 | har saal minus |
| C max 20 trade | −$11,518 | $22,739 | 20 | 1,159 din (Oct 2023 se jam) | 6 | |
- **2026 ki gold chaal me ek cycle −$438,371 tak gayi:** 9 Feb 2026 ko ~5,028 par shuru, gold 2 Mar ko 5,418 tak chadha (BUY bharte gaye),
  23 Mar ko 4,098 tak gira (SELL sirf cycle ke sabse neeche wale SELL se neeche khulte hain), phir 17 Apr tak 4,883 tak wapas chadha
  (naya BUY sirf 5,418 se upar) → 1,360 trade, net 5.66 lot ulti taraf. Wahi baat jo roop A me
  thi, bas $3 ke gap aur 99 wali seedhi se yahan aur buri pad gayi.
- Ek chhota sa badlaav (100 par doosra BUY ya nahi, candle ke andar kram) DD ko **$30k se $440k** tak badal deta hai → khatra bandha hua nahi hai.
- Saal-dar-saal C zyada "chikna" dikhta hai (2021–24 sab plus), par wo ek phansi cycle ke andar ka nuksaan saal ke ant tak chhoot jaane se hai.

## US OIL (2 saal, spread 0.014, short swap −0.449)
| Roop | Net | Max DD | Max trade | Sabse lambi cycle | Saal |
|---|---|---|---|---|---|
| A (v0.9.63) $1 = 0.10 | −$84,332 | $91,926 | 505 | 336 din | 2025 −26.5k · 2026 −58.0k |
| **C $1 = 0.10** | **−$59,325** (khuli −$64,019) | **$93,731** | 438 | 256 din (Apr 2026 se) | 2025 +$957 · 2026 −$60,276 |
| C $1 = 1.00 | −$13,092 | $17,283 | 65 | 558 din | |
| C 0.10 bina swap | −$28,612 | $72,975 | 438 | 256 din | |
| C 0.10, 99 ke baad 101 | +$2,216 (khuli −$5,142) | $18,473 | 327 | 52 din | 2025 +$1,275 · 2026 +$950 |
| C 0.10 cap $25 / $100 | −$8,905 / −$10,835 | $8.9k / $11.1k | 79 | | |
| C 1.00 cap $25 | −$2,826 | $2,957 | 1 | | |
- Oil par sirf "99 ke baad 101" wala padhna +$2,216 aaya, par us me bhi $18,473 ka DD aur abhi khuli cycle −$5,142; mukhya padhne me −$59,325.

## Faisla (roop C)
- $3 ka gap SELL der se kholta hai, isliye shuru me chhoti chaal par nuksaan kam, par jab bada ulta-pulta aata hai to dono seedhi aur door
  ho jaati hain aur nuksaan bahut bada (gold −$438k, 0.01 lot par).
- **Gold aur US OIL dono par C, A se bhi zyada jokhim wala hai.** Har suraksha (cap / max trade) lagane par minus. **EA banane layak nahi.**

---
# ROOP D — palatne par dono taraf barabar (25 Dec 2026, teesra roop)
Ankush: "100 पे बाय, 97 पे सेल ... हेज ... 96, 95, 94 ... सेल ... ऊपर ... 101 पे 0.03 का ... फिर 102 पे 0.01, 103, 104 ... नीचे आ गया तो ...
अभी कुछ नहीं करेगा ... 105 पे पहले वो कवर करेगा सेल साइड का लॉट और 106 से फिर 0.01" + "हाँ, 93 पर बराबर".

## Niyam jaise chalaya
- Pehla BUY 100 (0.01). SELL seedhi 97 se (lock), phir 96, 95, 94… BUY seedhi 101, 102… Har level cycle me ek baar (roop A jaisi seedhi).
- **Har naye level par lot = doosri taraf ka kul lot − is taraf ka kul lot, kam se kam 0.01.** Isse palatne ka pehla trade dono taraf barabar
  kar deta hai (101 par 0.03, 93 par 0.03, 105 par jitna kam ho), aur uske baad 0.01. 97 wala lock bhi isi niyam se (shuru me 0.01; agar pehle
  101, 102 par BUY khul chuke to 97 par utna hi SELL).
- Beech me (sabse upar BUY aur sabse neeche SELL ke beech) koi trade nahi. Kul +$0.25 par lock, trailing, +$0.50 par sab band. Koi SL nahi.
- Selftest me Ankush ki poori misaal: 104 par B 0.07 / S 0.04 (kul −$16.5), 93 par SELL 0.03 → S 0.07, 92 par 0.01.
- Code: `engine.mjs` (variant 'D', lot ab 0.01 ki ikaai me, `maxLot` hadd), `selftest.mjs` (28 PASS), `run-d.mjs`, `results-d.json`, `run-d-output.txt`.

## GOLD (spread 0.20, swap 0)
| Roop | Net | Max DD | Sabse bada kul lot (B / S) | Max trade | Sabse lambi cycle | Saal |
|---|---|---|---|---|---|---|
| A 6 saal | +$79,934 | $22,000 | 4.24 | 424 | 264 din | 2021 −10.8k · 24 −14.4k · 25 +29.9k · 26 +60.2k |
| C 6 saal | +$45,026 | $438,371 | 13.60 | 1,360 | 179 din | |
| **D 6 saal** | **+$64,790** | **$58,488** (28 Apr → 29 May 2026) | **7.92** (3.85 / 5.32) | 544 | 262 din (Jun 2021 se) | 2021 −13.7k · 22 +14.4k · 23 +2.5k · 24 +3.6k · 25 +14.4k · 26 +43.2k |
| D 2 saal (Dec 2024 →) | +$58,036 | $58,488 | 7.92 | 544 | 42 din | |
| D spread 0.40 | +$46,483 | $31,980 | 6.44 | 445 | 263 din | |
| D swap −$0.30 | +$55,479 | **$325,277** (2021 → Jun 2024) | **18.48** | 1,413 | **1,369 din** | 2022 −140.6k · 2023 −112.8k |
| D ulta candle kram (jaanch) | +$74,286 | $58,310 | 8.19 | 558 | | |
| D seedha TP 0.25 (jaanch) | +$47,706 | $58,490 | 7.96 | 544 | | |
| D cap $25 / $100 / $500 | −$61,495 / −$47,278 / −$30,993 | $61.5k / $47.4k / $31.4k | | | | har saal minus |
| D max kul lot 0.50 | +$1,257 | $3,457 | 0.50 | 39 | 1,278 din | Jun 2023 se cycle jam, 2024–26 $0 |
| D max kul lot 1.00 | −$9,412 | $16,880 | 1.00 | 69 | 2,116 din | Feb 2021 se jam |
- D ka DD A se lagbhag 2.7 guna ($58k vs $22k) aur kul lot ~2 guna (7.92 vs 4.24); C jaisa $438k nahi gaya.
- Barabar karne wala trade ek hi baar me kai 0.01 jitna lot leta hai, isliye palatne ke baad ulti chaal me nuksaan tez badhta hai.
- Lot ki hadd lagao to cycle saalon ke liye jam ho jaati hai; nuksaan ki hadd lagao to har jagah minus.

## US OIL (2 saal, spread 0.014, short swap −0.449)
| Roop | Net | Max DD | Sabse bada kul lot | Sabse lambi cycle |
|---|---|---|---|---|
| A $1 = 0.10 | −$84,332 | $91,926 | 5.05 | 336 din |
| C $1 = 0.10 | −$59,325 | $93,731 | 4.38 | 256 din |
| **D $1 = 0.10** | **−$20,415** (khuli −$26,447) | **$45,668** (Jun 2025 → Mar 2026) | **7.37** (B 5.25 / S 2.83) | 268 din |
| D $1 = 1.00 | −$10,465 | $13,852 | 0.70 | 285 din (khuli) |
| D 0.10 bina swap | −$11,296 | $23,028 | 4.54 | 119 din |
| D 0.10 spread 0.03 | −$22,257 | $45,759 | 7.37 | |
| D 0.10 cap $25 / $100 / $500 | −$9,950 / −$9,352 / −$13,722 | $10.0k / $9.6k / $15.3k | | |
| D 0.10 max kul lot 0.50 | −$8,275 | $8,558 | 0.50 | 678 din (Feb 2025 se jam) |
| D 1.00 cap $100 | −$1,224 | $1,433 | 0.08 | 56 din |
- Saal (D 0.10): 2025 −$12,301, 2026 −$7,830. Teeno roop me D oil par sabse kam bura, par phir bhi har roop minus.

## Faisla (roop D)
- **Gold:** bina hadd +$64,790, par DD $58,488 aur ek saath 7.92 lot (0.01 shuruaat par). Chhote swap se DD $325k aur 18 lot. Hadd lagate hi minus ya jam.
- **US OIL:** har roop minus (−$1.2k se −$22k).
- **Teeno roop (A, C, D) me se koi EA banane layak nahi.** D gold par A se zyada DD aur zyada lot leta hai.
