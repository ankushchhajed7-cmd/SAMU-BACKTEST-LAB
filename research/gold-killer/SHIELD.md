# GOLD KILLER v1.13 vs "Shield" ideas — pehla asli Lab test (4 Dec 2026)

**Script:** `shield.mjs` (Lab v0.9.10) · **Data:** Exness XAUUSDm M1, 10 Aug → 19 Nov 2026 (100,000 bar, ~101 din) — `data/XAUUSDm_M1.csv.gz` (INVESTOR-ID `data/m1` ki copy) · balance $10,000 · walk-forward cut 9 Oct 2026 (pehle 60% / baaki 40%).
**Raw output:** `shield-result.txt` · Chalane ke liye: `node research/gold-killer/shield.mjs`

Idea Bank (EA-STORAGE `7-IDEA-BANK`) ke niyam: ⭐⭐⭐ = DD kam **aur** net kam nahi; ⭐⭐⭐⭐ = walk-forward bhi pass.

## Nateeja (poora 101 din)
| Variant | Net $ | Max DD $ (%) | Ulcer | Martin | Max level | SAFE EXIT |
|---|---|---|---|---|---|---|
| **v1.13 baseline** | 5,659 | 3,772 (34.2%) | 2.58 | 21.97 | 8 | 122 |
| B22a: L7+ gap 2×, lot ruke (deep L8 ON) | 5,266 | 3,567 (32.4%) | 2.30 | 22.85 | 8 | 121 |
| B22b: deep OFF, L7–10 gap 2×, L11+ gap 4× + lot ½ | 4,659 | 2,552 (23.7%) | 1.16 | 40.33 | 22 | 122 |
| v1.13 deep OFF (B22b ki tulna) | 7,071 | 3,397 (24.6%) | 0.47 | 149.53 | 19 | 121 |

Account khatam (blown) = 0 aur hard stop = 0, sab variant me.

## Walk-forward
| Variant | WF-1 net / DD (60%) | WF-2 net / DD (40%) |
|---|---|---|
| v1.13 baseline | 3,566 / 3,772 (34.2%) | 2,092 / 2,781 (27.7%) |
| B22a | 3,314 / 3,567 (32.4%) | 1,952 / 691 (6.5%) |
| B22b | 2,892 / 2,552 (23.7%) | 1,767 / 1,791 (17.8%) |
| v1.13 deep OFF | 3,745 / 1,388 (12.4%) | 3,326 / 3,397 (33.8%) |

## B24 MAE (v1.13 baseline, 308 basket)
- TP-wali (profit) basket 275: level P50 4, P95 8, max 8 · sabse bura floating P50 −$20, P05 −$391.
- Loss wali basket 33: level P50 3, P95 7, max 8 · floating P50 −$11, P05 −$162.
- Max level 8 isliye ki deep bounce L8 par grid rok deta hai — "TP-wali basket kabhi L9+ nahi gayi" ka matlab is setting me hi hai.

## Faisla (Idea Bank score)
- **B22a:** DD −5.4% ($3,772 → $3,567), net −6.9% ($5,659 → $5,266). WF-2 me DD bahut kam ($2,781 → $691) par net phir −6.7%. Niyam "net kam nahi" fail → **⭐⭐ hi rahega** (⭐⭐⭐ nahi).
- **B22b:** apni sahi tulna (deep OFF) se DD −25% par net −34%, aur max level 22 (sabse gehra) → **fail**.
- **B26 (Ulcer / Martin):** ab scorecard me chal raha hai (process).
- **Naya dekha (idea nahi, sirf note):** deep bounce OFF par poore 101 din me net +25% aur DD −10%, **par** max level 19 aur WF-2 me DD 33.8% (baseline 27.7%) — yaani 2nd half me bura. Ek hi 101-din path, M1 (tick nahi) → akela saboot nahi.

## Dhyan
- Sirf 1 path (M1 OHLC 'auto': bullish O→L→H→C, bearish O→H→L→C). GOLD KILLER M1 par path-sensitive hai (v0.9.4) — tick data par number badal sakte hain.
- News filter simulate nahi; spread CSV se.
- B22 ke number paper (Alpha Engine) se fixed — data se chune nahi.

---

# Test 2 — B37 basket stop (balance ka k%) + measuring run (5 Dec 2026, Lab v0.9.13)

**Data:** wahi file — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 5 Dec ko dobara li, md5 same (`47b75359…`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24** (server time), 100,000 bar. INVESTOR-ID me 19 Nov ke baad naya gold M1 data nahi aaya.
**Niyam (`bstop`):** kisi side (BUY ya SELL basket, deep bounce trades samet) ka floating ≤ −k × balance → poori side band (`BSTOP`). k = 4% mukhya (Petruschke ka default ~4.3% + B24 TP-wali P05 −$391 ≈ 3.9%); 3% / 5% sirf sensitivity. k data se chuna nahi — test se pehle tay.

## Nateeja (poora 101 din, $10k)
| Variant | Net $ | Max DD $ (%) | Ulcer | Martin | Basket stop (kitne / kul $) | Sabse buri basket $ | TP basket |
|---|---|---|---|---|---|---|---|
| **v1.13 baseline** | **5,659** | 3,772 (34.2%) | 2.58 | 21.97 | — | MAE −3,803 (band −19) | 93 |
| B37 stop 4% (mukhya) | **−2,213** | 2,706 (26.0%) | 11.42 | −1.94 | 17 / −7,267 | −664 | 83 |
| B37 stop 3% | −702 | 1,570 (14.6%) | 6.00 | −1.17 | 17 / −5,736 | −455 | 82 |
| B37 stop 5% | −1,378 | 2,158 (21.4%) | 10.76 | −1.28 | 12 / −6,546 | −723 | 86 |

## Walk-forward (cut 9 Oct)
| Variant | WF-1 net / DD (60%) | WF-2 net / DD (40%) |
|---|---|---|
| v1.13 baseline | 3,566 / 3,772 (34.2%) | 2,092 / 2,781 (27.7%) |
| B37 4% | −385 / 943 (9.1%) | −1,447 / 1,681 (16.7%) |
| B37 3% | 309 / 624 (5.8%) | −1,160 / 1,295 (12.9%) |
| B37 5% | −492 / 1,383 (13.7%) | −897 / 1,630 (16.2%) |

## Measuring run (balance $1M, v1.13 lot — stop-out kabhi nahi)
- Sabse buri basket ka floating (MAE): **−$3,803** (L8 + deep bounce 0.20 × 2). Deep OFF: −$3,432 (L19).
- Petruschke ka thumb rule (account ≤ ~35% neeche): is lot par capital ≈ $3,803 ÷ 0.35 ≈ **$10.9k** — yaani $10k account is 101 din me hi apni had par tha. Ye sirf past ka sabse bura hai; aage bada aa sakta hai (B29 EVT).

## Faisla
- **B37 basket stop GOLD KILLER par FAIL** — teeno k par DD kam hua par net **plus se minus** ho gaya ($5,659 → −$702 … −$2,213), dono walk-forward hisson me bhi (sirf 3% WF-1 +$309). 17 stop ne −$5.7k…−$7.3k pakka kiya, jabki baseline me wahi baskets wapas aakar band hui (band hone wali sabse buri basket sirf −$19).
- Matlab: GK ka profit gehri basket ke **wapas aane** se hi aata hai — stop lagate hi edge khatam. Ye B36 (null-model: "poonch bechna") wali shanka ko mazboot karta hai; khatra kam karne ka raasta "basket kaatna" nahi, **gehri basket banne se pehle rokna** (START gate / freeze / gap) hai.
- Ulcer badha (2.58 → 6–11) kyunki loss pakka ho kar equity wapas nahi aati.
- Dhyan: M1 OHLC path; stop bar ke andar ke point par lagta hai, isliye stop $400 par bhi basket −$664 tak gayi (deep bounce 0.4 lot tez). Tick data par stop thoda kam phisalega par net minus se plus hona mushkil (loss ka kul $ profit se bada).

---

# Test 3 — B38 gol number cascade freeze + PEHLA 6-saal check (6 Dec 2026, Lab v0.9.20)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 6 Dec ko dobara li, md5 same (`47b75359…`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) **Naya:** Lab ka Dukascopy XAUUSD M1 bid + ask (`data/dukascopy/`, UTC) **2021-01-03 → 2026-12-04**, saal-dar-saal (`node shield.mjs --dk`, raw: `shield-result-dk.txt`).
**Niyam (`rf`, test se pehle tay — IDEAS B38(a)):** M1 close gol number R ($x00 / $x50) se 0.5 × ATR(M15,14) paar (pichhla close had ke andar, pichhle 60 min me price R ko chhua) → ulti side (upar paar = SELL basket, neeche = BUY) me 90 min koi naya order nahi (GK level + deep bounce); TP / hard / NET chalu; agle bar se lagta. Sensitivity: 1.0 ATR, 60 / 120 min, sirf $x00. **Placebo:** wahi niyam $x13/$x63 aur $x37/$x87 (gol nahi) par.

## Nateeja — Exness 101 din, $10k
| Variant | Net $ | Max DD $ (%) | Ulcer | Martin | TP basket | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|---|---|---|
| **v1.13 baseline** | **5,659** | 3,772 (34.2%) | 2.58 | 21.97 | 93 | 3,566 / 3,772 | 2,092 / 2,781 |
| **B38 mukhya** (0.5 ATR, 90 min) | 5,318 | 3,772 (34.0%) | 3.07 | 17.30 | 79 | 3,529 / 3,772 | 1,789 / 2,461 |
| B38 1.0 ATR / 90 | 5,597 | 3,772 (34.2%) | 2.48 | 22.56 | 87 | 3,461 / 3,772 | 2,135 / 2,504 |
| B38 0.5 / 60 | 5,361 | 3,772 (34.3%) | 2.59 | 20.69 | 81 | 3,548 / 3,772 | 1,812 / 2,676 |
| B38 0.5 / 120 | 4,827 | 3,772 (34.4%) | 2.51 | 19.26 | 71 | 3,272 / 3,772 | 1,555 / 2,493 |
| B38 sirf $x00 | 5,434 | 3,780 (34.7%) | 2.50 | 21.71 | 88 | 3,308 / 3,780 | 2,126 / 2,461 |
| PLACEBO $x13/$x63 | 4,652 | 3,772 (35.9%) | 2.36 | 19.70 | 74 | 2,668 / 3,772 | 1,985 / 878 |
| PLACEBO $x37/$x87 | 5,158 | 2,781 (21.0%) | 1.32 | 39.20 | 81 | 3,192 / 613 | 1,965 / 2,781 |

**Cross study (gol number paar hone ke baad usi disha me chaal, ATR me):** Exness: $x00/$x50 1,453 baar — 15 / 60 / 120 min baad +0.02 / +0.02 / +0.01 ATR, aage gaya 51.1 / 52.4 / 51.1%; sirf $x00 (700) +0.06 / +0.03 / +0.13, 52–54%; placebo $x13 / $x37 47–51%, −0.04…+0.02. Dukascopy 2021–2026 har saal gol number 47–53% (placebo 45–51%) — **koi pakka "cascade" nahi**.

## 6 saal (Dukascopy, $10k har saal alag shuru, blown = account $0 → $10k se dobara)
| Saal | Gold (shuru → ant) | v1.13 net $ (apna spread) | max DD % | hard / blown | v1.13 net $ (spread $0.26) | max DD % | B38 mukhya net $ | PLACEBO $x13 net $ |
|---|---|---|---|---|---|---|---|---|
| 2021 | 1910 → 1829 | −3,985 | 72.8 | 2 / 0 | −65 | 40.2 | −6,341 | −4,134 |
| 2022 | 1830 → 1823 | +1,039 | 38.9 | 1 / 0 | +5,412 | 12.1 | +758 | +796 |
| 2023 | 1827 → 2063 | −9,419 | 100.4 | 3 / 1 | −4,363 | 81.3 | −13,139 | −9,018 |
| 2024 | 2064 → 2624 | −7,080 | 91.1 | 3 / 0 | −2,200 | 50.0 | −7,482 | −2,230 |
| 2025 | 2625 → 4319 | −22,331 | 100.5 | 8 / 2 | −12,592 | 100.1 | −22,930 | −12,237 |
| 2026 (→4 Dec) | 4328 → 3793 | +10,900 | 63.7 | 2 / 0 | +5,360 | 99.0 | +9,134 | +4,160 |
| **Kul** | | **−30,876** | | 19 / 3 | **−8,448** | | | |

- **Milaan (data sahi hai?):** Dukascopy par wahi 10 Aug → 19 Nov 2026 khidki: net **$5,880** / DD $3,806 (Exness $5,659 / $3,772) — dono data ek jaisa nateeja dete hain. Dukascopy ka spread zyada (median $0.62 vs Exness $0.24), isliye $0.26 fixed spread wala column bhi.
- Hard ($4,000 deep stop) dono side lage (2021–24 zyada SELL; 2025 BUY 4 + SELL 4). 2025 me BUY side −$11,411, SELL −$10,920 (apna spread).

## Faisla
- **B38 FAIL** — mukhya: net −6.0% ($5,659 → $5,318), DD wahi ($3,772); WF-2 me DD kam par net bhi kam. 6 saal me B38 6 / 6 saal baseline se kam. Placebo (gol nahi) ka asar bhi utna hi bada / ulta-pulta (ek placebo ka DD $2,781!) → farak **raaste ki kismat** (freeze se koi ek gehri basket bachi / nahi bachi), gol number ki wajah nahi. Cross study me bhi gol number paar hone ke baad koi khaas aage-chaal nahi.
- **Sabse badi seekh (idea nahi, Lab ka naap):** v1.13 sirf 101 din (Aug–Nov 2026) par plus hai. Pichhle 5 saal me 4 saal minus, 3 baar account khatam (apna spread); $0.26 spread par bhi 6 me se 4 saal minus. Yaani 101-din ka test akela kisi idea ko "saabit" nahi kar sakta — **aage se har Shield idea `--dk` (6 saal) par bhi** chalana chahiye.
- Dhyan: M1 OHLC path (tick nahi), news filter nahi, Dukascopy ≠ Exness feed (par 2026 khidki me milaan achha). Har saal $10k se alag shuru — lagatar account nahi.

---

# Test 4 — B53 "soft martingale" (seedhi-line lot) + DD dichotomy (9 Dec 2026, Lab v0.9.21)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 9 Dec 17:13 ko dobara li, md5 same (`47b75359…`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (`node shield.mjs --dk --b53`, raw `shield-result-dk-b53.txt`).
**Niyam (`lin`, test se pehle tay — IDEAS B53, Cheevirot et al. Algorithms 2026 `linspace(1,5,10)`):** lot har level +4/9 × 0.01 (guna nahi), 0.01 par round. Deep bounce (L8, 0.20 lot × 2, hard $4,000) same.
| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12 | 16 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| v1.13 (1.3×) | 0.01 | 0.01 | 0.02 | 0.02 | 0.03 | 0.04 | 0.05 | 0.06 | 0.11 | 0.18 | 0.51 |
| B53a linear | 0.01 | 0.01 | 0.02 | 0.02 | 0.03 | 0.03 | 0.04 | 0.04 | 0.05 | 0.06 | 0.08 |
| B53b L7+ linear | 0.01 | 0.01 | 0.02 | 0.02 | 0.03 | 0.04 | 0.05 | 0.06 | 0.07 | 0.07 | 0.09 |

Variants: **(a) poori linear (mukhya)**, (b) L1–6 1.3× + L7+ linear, (c) (a) + B22a gap (L7+ 2×, L11+ 4×). Naya scorecard: balance DD (sirf band trade) aur **equity DD ÷ balance DD** (paper ka "DD dichotomy").

## Nateeja — Exness 101 din, $10k
| Variant | Net $ | Max DD $ (%) | Balance DD $ | Eq ÷ Bal DD | Ulcer | Martin | Max level | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|---|---|---|---|---|
| **v1.13 baseline** | **5,659** | 3,772 (34.2%) | 19 | 204 | 2.58 | 21.97 | 8 | 3,566 / 3,772 | 2,092 / 2,781 |
| **B53a linear** | **5,720** | **3,516 (31.7%)** | 15 | 241 | 2.53 | 22.58 | 8 | 3,582 / 3,516 | 2,138 / 2,589 |
| B53b L7+ linear | 5,659 | 3,772 (34.2%) | 19 | 204 | 2.58 | 21.97 | 8 | same | same |
| B53c linear + gap | 5,289 | 3,502 (31.7%) | 15 | 240 | 2.25 | 23.47 | 8 | 3,295 / 3,502 | 1,994 / 669 |

- B53a: net **+1.1%**, DD **−6.8%**, dono WF hisson me net thoda upar + DD kam → 101 din par README ki shart poori.
- B53b = baseline bilkul same: GK kabhi L8 se aage nahi gaya (deep bounce L8 par grid rok deta hai) aur L7–8 par dono seedhi ka lot same (0.05 / 0.06).
- **DD dichotomy:** balance DD sirf $19 par equity DD $3,772 → anupaat **~200** (paper ke EURUSD grid me 5.7). Yaani GK ka band-trade record lagbhag bina loss dikhta hai, asli khatra sirf khuli basket me — MT5 report ka "balance" graph dhokha deta hai.

## 6 saal (Dukascopy, $10k har saal alag) — net $ (max DD %, hard / blown)
| Saal | v1.13 apna spread | B53a apna spread | B53c | v1.13 spread $0.26 | B53a spread $0.26 |
|---|---|---|---|---|---|
| 2021 | −3,985 (72.8%, 2/0) | **−19** (41.7%, 1/0) | −3,451 | −65 (40.2%) | −299 (40.3%) |
| 2022 | +1,039 (38.9%, 1/0) | **+5,097** (11.6%, 0/0) | +5,124 | +5,412 (12.1%) | +5,275 (11.4%) |
| 2023 | −9,419 (100.4%, 3/1) | −13,497 (100%, 4/1) | −9,376 | −4,363 (81.3%) | −4,058 (77.6%) |
| 2024 | −7,080 (91.1%, 3/0) | −6,689 (87.3%, 3/0) | −2,398 | −2,200 (50.0%) | −2,111 (48.0%) |
| 2025 | −22,331 (100.5%, 8/2) | −25,328 (102.1%, 8/2) | −27,706 | −12,592 (100.1%, 6/1) | **−19,900** (100.5%, 6/2) |
| 2026 (→4 Dec) | +10,900 (63.7%, 2/0) | **+5,997** (63.0%, 3/0) | +1,736 | +5,360 (99.0%, 3/0) | +1,563 (100.4%, 3/1) |
| **Kul** | **−30,876** | **−34,439** | −36,071 | **−8,448** | **−19,530** |

- B53a 6 me se 3 saal behtar (2021, 2022, 2024), 3 saal bura (2023, 2025, 2026); kul net **−$3,563 bura** (apna spread) aur **−$11,082 bura** ($0.26 spread), 2025 / 2026 me ek blown zyada ($0.26).
- Har bure saal ki sabse buri basket ≈ −$4,000 = deep hard stop (L8 + deep bounce 0.20 × 2) — seedhi ka aakar badle ya na badle, ye wahi rehta hai.

## Faisla
- **B53 ⭐⭐⭐ NAHI** — 101 din (Exness) par pass (net +1.1%, DD −6.8%, WF dono hisse), par Lab ke 6-saal check par net kam (−$3.6k / $0.26 par −$11.1k) aur 2025–26 me zyada nuksaan → README ki "baaki kharab nahi hua" shart toot-ti hai. 101-din ka +$61 ek path ka shor hai.
- **Seekh:** GK me lot ki seedhi ka aakar asli khatra nahi badalta — max level L8 par ruk jaata hai aur sabse bura nuksaan **deep bounce (0.20 lot × 2) + $4,000 hard stop** se aata hai (6 saal me 19 hard). Agla kaam ka test: deep bounce ka lot / hard stop / deep OFF + gate (6 saal par), ya basket banne se pehle rokne wale gate (B52 PTH / B49 / B20 — sirf Dukascopy par, 101 din me 252-din history nahi).
- Naya scorecard (balance DD, eq ÷ bal DD, basket umar P95) ab har variant me.
- Dhyan: M1 OHLC path, news filter nahi, har saal $10k se alag shuru.

---

# Test 5 — B55 "deep bounce sirf pakke swing par" + swing base rate (10 Dec 2026, Lab v0.9.22)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 10 Dec 17:13 ko dobara li, md5 same (`47b75359…`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (`node shield.mjs --dk --b55`, raw `shield-result-dk-b55.txt`; 101 din raw `shield-result-b55.txt`).
**Niyam (`sw`, test se pehle tay — IDEAS B55, Sokolovsky-Arnaboldi):** basket L8 par deep bounce (0.20 lot, $2 STOP, max 2) ka order **sirf tab** jab basket shuru hone ke baad ka **pakka M15 fractal swing** bana ho (BUY basket = swing Low, SELL = swing High; fractal 2-2 = 2 bar dono taraf, 2 bar baad pakka) aur price us swing se **0.3 × ATR(M15)** se zyada paar na gayi ho. Warna deep order hatao (basket L8 par TP $15 / hard $4,000 / NET ka intezaar). Variants: **(a) fractal 2-2 (mukhya)**, (b) fractal 3-3, **placebo** = pichhla band M15 bar ka Low / High (swing nahi), aur 2 control: deep lot 0.10 (aadha), deep OFF.

## Swing base rate (swing par wapas 0.3 ATR andar aaye → pehle +1 ATR palat %, baaki 1 ATR paar)
| Data | Swing Low 2-2 | Swing High 2-2 | Placebo Low | Placebo High |
|---|---|---|---|---|
| Exness 101 din | 53.8% (775) | 58.9% (755) | 53.0% (919) | 56.1% (907) |
| Dukascopy 2021–26 (saal ki range) | 54.5–59.3% | 53.0–58.3% | 53.3–58.6% | 51.4–56.1% |
- Pakka swing aam bar se sirf **~1–3 point** behtar (6 saal ka seedha average: Low 58.1 vs 56.2, High 56.0 vs 53.9). Placebo ki geometry thodi alag (pichhla bar price ke bahut paas) — isliye ye farak bhi upar ki had hai. Paper jaisa hi: swing par palat ka edge base rate se bahut chhota.

## Nateeja — Exness 101 din, $10k
| Variant | Net $ | Max DD $ (%) | Ulcer | Martin | Deep bounce | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|---|---|---|
| **v1.13 baseline** | **5,659** | 3,772 (34.2%) | 2.58 | 21.97 | 48 | 3,566 / 3,772 | 2,092 / 2,781 |
| **B55a swing 2-2** | **5,106** | **3,274 (30.3%)** | 1.56 | 32.72 | 20 | 2,970 / 3,274 | 2,136 / 2,460 |
| B55b swing 3-3 | 5,298 | 3,110 (28.5%) | 1.46 | 36.24 | 15 | 3,251 / 3,110 | 2,047 / 2,478 |
| B55 placebo | 5,649 | 3,772 (33.8%) | 2.56 | 22.04 | 43 | 3,462 / 3,772 | 2,187 / 2,796 |
| Control deep lot 0.10 | 4,972 | 2,657 (24.5%) | 1.90 | 26.14 | 49 | 3,029 / 2,657 | 1,943 / 1,962 |
| Control deep OFF | 7,071 | 3,397 (24.6%) | 0.47 | 149.53 | 0 | 3,745 / 1,388 | 3,326 / 3,397 (max L19) |
- B55a: DD **−13%** par net **−9.8%** (WF-1 net −17%) → 101 din par bhi README ki "net kam nahi" shart nahi.

## 6 saal (Dukascopy, $10k har saal alag) — net $ (max DD %, hard / blown)
| Saal | v1.13 | B55a | B55b | Placebo | Deep 0.10 | Deep OFF |
|---|---|---|---|---|---|---|
| 2021 | −3,985 (72.8%, 2/0) | −9,180 (100.4%, 3/1) | −9,224 | −9,004 | +3,252 (31.9%, 0/0) | +5,286 |
| 2022 | +1,039 (38.9%, 1/0) | −3,165 (68.8%, 2/0) | −3,416 | +1,188 | −3,770 (59.3%, 2/0) | +7,007 |
| 2023 | −9,419 (100.4%, 3/1) | −9,424 (100.4%, 3/1) | −4,276 | −9,458 | −9,125 (101%, 2/1) | −33,447 (0/3) |
| 2024 | −7,080 (91.1%, 3/0) | −2,691 (57.2%, 2/0) | −3,086 | −6,710 | +570 (33%, 1/0) | +8,886 |
| 2025 | −22,331 (100.5%, 8/2) | −15,335 (102.7%, 7/1) | −22,796 | −25,830 | −15,723 (100.1%, 6/1) | −46,430 (0/5) |
| 2026 (→4 Dec) | +10,900 (63.7%, 2/0) | −3,999 (100.6%, 5/1) | −6,813 | +6,314 | +5,625 (53.1%, 3/0) | +28,206 |
| **Kul** | **−30,876** (hard 19, blown 3) | **−43,794** (22 / 4) | −49,611 (22 / 3) | −43,500 (21 / 4) | **−19,171** (14 / 2) | −30,492 (0 / 8) |
| Kul, spread $0.26 | −8,448 (14 / 1) | −28,118 (17 / 3) | −29,633 | −15,552 | **−7,328** (12 / 1) | −5,621 (0 / 5) |

## Faisla
- **B55 FAIL (⭐⭐⭐ nahi):** 101 din par net −9.8%, aur 6 saal me kul **−$12,918 bura** (apna spread) / **−$19,670 bura** ($0.26), hard 19 → 22, blown 3 → 4; sirf 2024 / 2025 behtar, 2021 / 2022 / 2026 kaafi bura. Placebo bhi kul utna hi bura → deep bounce ko rokna / der karna khud nuksaan deta hai (bounce wapas laane wala hissa chhoot jaata hai, basket L8 par atak kar hard tak jaati hai), swing ki wajah se nahi.
- **Base rate:** gold M15 pakka swing par palat ~54–59%, aam bar ~51–59% → structure ka edge ~1–3 point. Ye Signal AI ke "swing par LIMIT" ke bharose ke liye bhi number hai: swing akela bahut kam batata hai.
- **Control ki note (idea nahi, test se pehle tay variant nahi):** deep bounce lot **0.10** — 6 saal kul −$19,171 vs −$30,876 (hard 19 → 14, blown 3 → 2; $0.26 par −$7,328 vs −$8,448), par 101 din net −12% ($4,972) aur 2022 me bura (−$3,770 vs +$1,039). README shart (net kam nahi) poori nahi — agla test isko apna idea bana ke (lot 0.10 / 0.15, 6 saal + WF) kar sakte hain. Deep OFF: kabhi bahut achha, par 2023 / 2025 me 8 baar account khatam (max L22) — rasta nahi.
- Dhyan: M1 OHLC path (tick nahi), news filter nahi, har saal $10k se alag shuru, Dukascopy ≠ Exness feed.

---

# Test 6 — B58 BSADF "explosive daur" gate (11 Dec 2026, Lab v0.9.25)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 11 Dec 17:13 ko dobara li, md5 same (`47b75359…`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04; D1 gauge bhi isi se (1,843 UTC din). Raw: `shield-result-b58.txt` (`node b58.mjs`).
**Niyam (`bsadf.mjs`, test se pehle tay — IDEAS B58, Phillips-Shi-Yu BSADF):** y = ln(D1 close); ADF (constant + 1 lag); BSADF = sabse bada ADF stat, window [s, t] (rolling 120 din, sabse chhoti 20 din); cv = random walk ka 95% (Monte Carlo 2000) = **0.646**. Zone = 2 din lagaatar BSADF > cv, BSADF < cv par khatam; disha = 20 din ka badlaav. Gate **agle din** se (lookahead nahi); pehle 120 din (2021 ke ~6 mahine) gate nahi.
- **B58a (mukhya):** zone me trend ki **ulti side ki nayi basket nahi** (upar explosive = SELL START nahi); khuli basket waisi hi chalti.
- **B58b:** zone me dono side nayi basket nahi.
- **Placebo:** B58a, par zone ka kram 250 trading din khiska ke (113 zone din dono me).

**Zone din (gate lagu):** 2021: 3 · 2022: 8 · 2023: 8 · **2024: 31** (Mar–Apr 2024 ki rally) · **2025: 51** (Feb, Sep–Oct 2025) · 2026: 12. Exness 101-din khidki me sirf **3**.

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 | 3,566 / 3,772 | 2,092 / 2,781 |
| B58a | 5,653 | 3,772 | 3,560 / 3,772 | 2,092 / 2,781 |
| B58b | 5,453 | 3,772 | 3,361 / 3,772 | 2,092 / 2,781 |
| Placebo | 5,407 | 3,772 | 3,463 / 3,772 | 1,944 / 2,781 |
- Sirf 3 zone din → 101 din par lagbhag koi asar nahi (B58a −$6). Yahan se faisla nahi ho sakta.

## 6 saal (Dukascopy, $10k har saal alag) — net $ (max DD %, hard / blown)
| Saal | v1.13 | B58a | B58b | Placebo |
|---|---|---|---|---|
| 2021 | −3,985 (72.8%, 2/0) | −3,985 | −3,985 | −3,950 |
| 2022 | +1,039 (38.9%, 1/0) | +1,007 | +721 | +1,055 |
| 2023 | −9,419 (100.4%, 3/1) | −9,464 | −9,460 | −9,389 |
| 2024 | −7,080 (91.1%, 3/0) | **−3,228 (61.7%, 2/0)** | −3,745 (64.3%, 2/0) | −7,124 |
| 2025 | −22,331 (100.5%, 8/2) | −22,154 (100.4%, 7/2) | −19,749 (100.9%, 6/2) | −22,617 |
| 2026 (→4 Dec) | +10,900 (63.7%, 2/0) | +10,669 | +10,245 | +10,242 |
| **Kul** | **−30,876** (hard 19, blown 3) | **−27,155** (17 / 3) | −25,973 (16 / 3) | −31,783 (19 / 3) |
| Kul, spread $0.26 | **−8,448** (14 / 1) | **−10,160** (13 / 2) | −8,423 (11 / 2) | −9,278 (14 / 1) |
- $0.26 par saal: B58a 2024 **+1,549** (v1.13 −2,200) par 2025 −13,834 (−12,592) aur 2026 **+1,225 (blown 1)** vs +5,360.

## Hard stop kab lage? (v1.13, Dukascopy, 2023–25)
16 hard / blown basket me sirf **2** zone ke din: 2024-04-12 SELL (zone UP — B58a ne yahi bachaya) aur 2025-10-26 BUY (zone UP ke baad girawat — ulti side nahi). **2025 ke 9 hard me 5 BUY** (Apr / May / Oct / Nov ki tez girawat, kai basket 200–600 min me hard) → bull saal me bhi nuksaan **tez palat** se, D1 bubble se nahi.

## Faisla
- **B58 ⭐⭐⭐ NAHI (FAIL):** apne spread par 6 saal kul **+$3,721 behtar** (2024 ka ek SELL hard bacha) aur placebo kul bura (−$31,783) → zone me asli jaankari hai; **par** $0.26 spread par kul **−$1,712 bura** (2026 me ek blown zyada), max DD bure saalon me ~100% hi, 101 din par asar nahi. README shart (DD kam + net kam nahi, dono spread / WF) poori nahi. B58b bhi: $0.26 par barabar (−$8,423) par blown 1 → 2, 101 din net −3.6%.
- **Seekh:** GK ke hard stop zyaadatar **ghanton ki tez chaal** (dono disha) se — D1 explosive gauge sirf 2 / 16 pakadta. Agla test: intraday / ghante ka gate (B50 jump flag, B63 conformal band, B47 ghante ki chaal) ya deep bounce lot chhota (0.10 / 0.15) ko pehle se tay idea bana ke.
- Dhyan: 2021 ke pehle 120 din gate nahi; M1 OHLC path, news filter nahi; Dukascopy ≠ Exness feed.

---

# Test 7 — B50 Lee-Mykland jump flag freeze (12 Dec 2026, Lab v0.9.30)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 12 Dec 17:13 ko dobara li, md5 same (`47b75359…`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (jump flag poore 6 saal lagaatar, GK har saal $10k se alag). Raw: `shield-result-b50.txt` (`node b50.mjs`).
**Niyam (`jump.mjs`, test se pehle tay — IDEAS B50, Lee-Mykland RFS 2008):** M15 log return; 15-min slot ka factor (pichhle 20 din) se deseasonalize; bipower σ pichhle K = 150 bar (bar khud shamil nahi); L = r / σ; had n = 96, α 1% → **|L| > 5.14**. Event bar band hone par (lookahead nahi).
- **B50a (mukhya):** jump ke khilaaf wali side (neeche jump = BUY) **180 min koi naya order nahi** (level, deep bounce, nayi basket); freeze me doosra jump → 360 min. TP / hard / NET chalu.
- **B50b:** B50a + dono side ki nayi basket 180 min nahi.
- **Placebo:** B50a, har event 7 din aage (same din / ghanta, utne hi event).

**Jump ginti:** Exness 101 din 31 (15 upar / 16 neeche); Dukascopy 1,591 (≈ 250–300 / saal, ~1 / din).

## Clustering hai? (jump ke baad agle 3 ghante ki range ÷ pichhle 24 ghante ka ausat M15 range; placebo = 7 din pehle same slot)
| Data | Jump n | Range 3h median (jump / placebo) | Jump ki disha me 3h chaal: ausat / % plus (jump vs placebo) |
|---|---|---|---|
| Exness 101 din | 31 | 5.14 / 3.27 | −0.29 / 41.9% vs +0.21 / 46.7% |
| 2021 | 251 | 6.90 / 5.03 | −1.73 / 45.4% vs +0.98 / 49.6% |
| 2022 | 254 | 6.97 / 5.19 | +0.05 / 48.8% vs +0.56 / 48.8% |
| 2023 | 236 | 8.08 / 5.49 | −2.54 / 51.3% vs +0.37 / 48.1% |
| 2024 | 281 | 7.38 / 4.31 | +0.37 / 45.6% vs +0.56 / 48.7% |
| 2025 | 296 | 5.94 / 4.50 | −0.08 / 48.6% vs −0.19 / 47.8% |
| 2026 | 273 | 6.12 / 4.35 | −1.12 / 45.4% vs +0.81 / 46.4% |
- **Haan, volatility clustering saaf hai** (jump ke baad 3h range median ~35–70% zyada, har saal). **Par jump ki disha me aage chaal NAHI** — % plus 42–51% (50% se neeche ya barabar), ausat zyaadatar minus = halka palat. Yaani jump ke baad bazaar hilta zyada hai, par "aur usi taraf" nahi jaata → khilaaf wali side rokna = GK ki recovery chhodna.

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 | 3,566 / 3,772 | 2,092 / 2,781 |
| B50a | 5,567 | 3,772 | 3,561 / 3,772 | 2,007 / 2,781 |
| B50b | 5,454 | 3,772 | 3,517 / 3,772 | 1,937 / 2,781 |
| Placebo | 5,641 | 3,772 | 3,544 / 3,772 | 2,097 / 2,781 |
- 31 jump me sirf 1 order roka; DD bilkul same, net −$92.

## 6 saal (Dukascopy, $10k har saal alag) — net $ (max DD %, hard / blown)
| Saal | v1.13 | B50a | B50b | Placebo |
|---|---|---|---|---|
| 2021 | −3,985 (72.8%, 2/0) | **−8,474 (100%, 3/1)** | −8,607 | −4,098 |
| 2022 | +1,039 (38.9%, 1/0) | +605 (37.0%) | +374 | +812 |
| 2023 | −9,419 (100.4%, 3/1) | −9,409 | −9,450 | −9,329 |
| 2024 | −7,080 (91.1%, 3/0) | −7,189 | −7,525 | −7,099 |
| 2025 | −22,331 (100.5%, 8/2) | **−16,141 (100.6%, 6/1)** | −16,678 | −22,150 |
| 2026 (→4 Dec) | +10,900 (63.7%, 2/0) | +9,918 (66.4%) | +9,165 | +9,944 |
| **Kul** | **−30,876** (hard 19, blown 3) | **−30,690** (18 / 3) | −32,721 (18 / 3) | −31,920 (18 / 3) |
| Kul, spread $0.26 | **−8,448** (14 / 1) | **−13,756** (14 / 2) | −15,874 (14 / 2) | −10,248 (13 / 2) |
- $0.26 par saal: B50a 2021 −4,230 (v1.13 −65), 2023 −9,412 (−4,363, blown +1), 2025 −11,328 (−12,592), 2026 +8,744 (+5,360).
- **Hard / blown basket ke jeevan me khilaaf jump tha?** (v1.13, apna spread) 2021 2/2 · 2022 1/1 · 2023 3/5 · 2024 2/3 · 2025 4/11 · 2026 2/2 → 24 me 14 me jump dikha (13 me hard se ≥ 1 ghanta pehle) — par freeze ne naye level roke, basket ko nahi bachaya (wo pehle hi gehri thi), aur rasta badalne se kai saal me naya hard ban gaya (2021).

## Faisla
- **B50 ⭐⭐⭐ NAHI (FAIL):** apne spread par kul −$30,690 vs −$30,876 (sirf +$186, 2025 bacha par 2021 me ek naya blown), **$0.26 par −$13,756 vs −$8,448 (−$5,308 bura)**, Exness 101 din net −$92 DD same. Placebo se bhi kul behtar nahi ($0.26 par placebo −$10,248). B50b aur bura.
- **Seekh:** gold M15 jump ke baad **volatility** clustering hai (range ~1.4–1.7×) par **disha** clustering nahi (aage chaal ≤ 50%) → "jump ke khilaaf side roko" galat dawa; GK ka loss jhatke ki **gehraai** se hai, jhatke ki ginti se nahi. Jump flag ka sahi istemaal (agar kabhi): disha-freeze nahi, balki **gap / lot ko volatility se** (B73 vol target / B47 ghante-wise gap) — wo agla test. Signal AI ke liye bhi: "⚡ jump" = SL door / lot chhota, "LIMIT mat lo" nahi.
- Dhyan: M1 OHLC path, news filter nahi, Dukascopy ≠ Exness feed, had (5.14) aur freeze (180 / 360) paper / IDEAS se pehle se tay — koi optimize nahi.

---

# Test 8 — B73 volatility targeting (13 Dec 2026, Lab v0.9.31)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 13 Dec 17:13 ko dobara li, md5 same (`47b75359…`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (σ poore 6 saal lagaatar; GK har saal $10k se alag). Raw: `shield-result-b73.txt` (`node b73.mjs`).
**Niyam (`vt.mjs`, test se pehle tay — IDEAS B73, Harvey et al. JPM 2018 / Cederburg et al. JFE 2020; koi optimize nahi):** M5 close-to-close chaal, EWMA variance half-life 20 din (20 × 276 M5 bar); kal ke σ se aaj ka scalar s = min(1, σ_ref ÷ σ_kal), σ_ref = 6 saal ke din-wise σ ka median. **s < 0.5 → us din nayi basket (START) nahi**; warna har level lot = max(0.01, round2(lot × s)), deep bounce lot = 0.20 × s, s basket shuru par lock.
- **B73a (mukhya):** σ $ me (GK grid $ me hai). σ_ref $1.037 / M5.
- **B73b:** σ log-return (% chaal, Harvey jaisa). σ_ref 4.93e-4.
- **Placebo:** B73a ke din-wise s har saal ke andar shuffle (seed 73) — same saalana average lot / utne hi START-mana din, galat din.

**Scalar (hafte ke din):** B73a avg s — 2021 1.00 · 2022 0.98 · 2023 1.00 · 2024 0.90 · 2025 0.59 (102 din START mana) · 2026 0.27 (241 / 241 din START mana) · Exness 101 din 0.33 (73 / 73 mana). B73b — 0.98 / 0.94 / 0.99 / 0.97 / 0.85 / 0.56 (72 din mana) · Exness 0.67 (0 mana).
→ **$ σ asal me "gold ki keemat ka level" ban gaya** (gold $1,800 → $4,000+: $ chaal do guna) — 2026 me GK poora band.

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | Ulcer | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 (34.2%) | 2.58 | 3,566 / 3,772 | 2,092 / 2,781 |
| B73a ($ σ) | 0 (koi trade nahi) | 0 | 0 | 0 / 0 | 0 / 0 |
| B73b (log σ) | 3,991 | **2,469 (22.6%)** | 1.48 | 2,741 / 2,469 | 1,250 / 495 |
| Placebo | 0 | 0 | 0 | 0 / 0 | 0 / 0 |
- B73b: DD −35% par net −29% (WF-1 net −23%, WF-2 net −40%) → "net kam na ho" shart toot-ti.

## 6 saal (Dukascopy, $10k har saal alag) — net $ (max DD %, hard / blown)
| Saal | v1.13 | B73a | B73b | Placebo |
|---|---|---|---|---|
| 2021 | −3,985 (72.8%, 2/0) | −3,985 (same) | −4,054 | −3,985 |
| 2022 | +1,039 (38.9%, 1/0) | +965 | +1,100 | +1,036 |
| 2023 | −9,419 (100.4%, 3/1) | −9,429 | −9,383 | −9,419 |
| 2024 | −7,080 (91.1%, 3/0) | −6,989 | −7,113 | −7,051 |
| 2025 | −22,331 (100.5%, 8/2) | **−9,564 (100%, 3/1)** | −12,431 (5/1) | −12,890 (4/1) |
| 2026 (→4 Dec) | **+10,900** (63.7%, 2/0) | **0 (band)** | **−3,062** (68.4%, 3/0) | 0 (band) |
| **Kul** | **−30,876** | −29,002 | −34,943 | −32,309 |
| Kul, spread $0.26 | **−8,448** | −11,248 | −11,315 | −10,625 |
- $0.26 par saal: v1.13 −65 / +5,412 / −4,363 / −2,200 / −12,592 / +5,360; B73a −65 / +5,341 / −4,349 / −2,530 / −9,645 / 0; B73b −115 / +5,345 / −4,344 / −2,391 / −10,310 / +500; placebo −65 / +5,390 / −4,363 / −2,457 / −9,130 / 0.
- **Sabse buri basket har jagah ≈ −$4,000–4,240** (lot chhota hone par bhi) — wajah: hard stop **$4,000 fixed $** hai; lot chhota = basket ko $4,000 tak pahunchne ke liye bas zyada price chaal chahiye, aur gold ke tez trend me wo bhi mil jaati.

## Faisla
- **B73 ⭐⭐⭐ NAHI (FAIL):** B73a ($ σ) 2026 + Exness me GK poora band (net 0 vs $5,659), $0.26 par kul −$11,248 vs −$8,448. B73b (log σ) Exness DD −35% par net −29%; 6 saal −$34,943 vs −$30,876 ($0.26: −$11,315 vs −$8,448), 2026 +$10,900 → −$3,062. 2025 me teeno variant behtar (B73a −$9,564 vs −$22,331) par placebo bhi lagbhag utna (−$12,890; $0.26 par placebo B73a se behtar) → zyaadatar fayda "lot / din kam" se, sahi din chunne se nahi.
- **Seekh 1 (Harvey se mel):** gold par vol-target se tail thoda kam ho sakta hai par net nahi badhta — GK me net aur bhi gira kyunki GK ka profit tez-vol din me hi zyada (2026).
- **Seekh 2 (naya, aage ke liye):** GK ki sabse buri basket ka size **hard stop $4,000 tay karta hai, lot nahi** → lot / gap / freeze wala koi bhi idea worst-basket nahi badal sakta jab tak hard stop bhi saath scale na ho. Agla size-wala test pehle se tay karke: hard = $4,000 × s (ya balance ka %), varna sirf ginti badlegi.
- Dhyan: σ_ref poore 6 saal ka median (level lookahead, IDEAS niyam); EWMA half-life aur 0.5 had pehle se tay — koi optimize nahi; M1 OHLC path, news filter nahi; Dukascopy ≠ Exness feed.

---

# Test 9 — B47 ghante-wise gap (intraday volatility "mausam") (14 Dec 2026, Lab v0.9.32)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 14 Dec 17:13 ko dobara li, md5 same (`47b75359…`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (GK har saal $10k se alag). Raw: `shield-result-b47.txt` (`node b47.mjs`).
**Niyam (`diurnal.mjs`, test se pehle tay — IDEAS B47, Cai-Cheung-Wong JFM 2001 / Batten-Lucey 2007; koi optimize nahi):** M15 bar range (High − Low) har UTC 15-min slot (96 slot). Har din, har slot: pichhle 20 din (sirf pehle ke din) ka median → ÷ saare slot ke median ka median = f, clamp 0.7–1.5 (< 10 din data → f = 1). Ratio hai, isliye gold ki keemat ka level (Test 8 wali galti) asar nahi karta.
- **B47a (mukhya):** L2+ ka gap = $0.80 × f (order rakhte samay us bar ka f). Pehla STOP ($0.80), deep bounce, TP, hard same.
- **B47b:** B47a + pehle STOP ki doori bhi × f.
- **Placebo:** B47a, par har din f ke 96 maan slot me shuffle (seed 47) — same f, galat samay.
- **Control:** gap = $0.80 × (us data ka average f ≈ 1.04–1.05) har samay — sirf "average gap thoda bada" ka asar.

## Sthirta (B89 calendar niyam) — pattern asli hai
- Saal-wise slot table Spearman (pichhle saal se): 2021→22 **0.952** · 22→23 0.959 · 23→24 0.981 · 24→25 0.898 · 25→26 0.924; 2021–23 vs 2024–26 **0.937**; Exness 101 din vs Dukascopy 2024–26 **0.866**.
- Sabse tez slot (UTC): 13:30 (2.25–2.60× median), 13:45, 14:00, 14:30 (US data / NY khulna); sabse shaant 21:00–21:45 (rollover, ~0) aur 22:45 (0.31–0.37×). Exness me 01:00 UTC bhi tez (2.05×).
→ Ghante ka mausam gold me pakka aur saalon sthir hai — sawaal sirf ye ki GK ko isse fayda hai ya nahi.

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | Ulcer | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 (34.2%) | 2.58 | 3,566 / 3,772 | 2,092 / 2,781 |
| B47a gap × f | 6,273 | 3,772 (34.2%) | 2.45 | 4,027 / 3,772 | 2,247 / **733** |
| B47b gap + D × f | 6,530 | 3,754 (33.9%) | 2.45 | 4,378 / 3,754 | 2,152 / 1,482 |
| Placebo | 5,689 | 3,772 | 2.45 | 3,839 / 3,772 | 1,850 / 1,506 |
| Control | 5,496 | 3,772 | 2.60 | 3,512 / 3,772 | 1,983 / 2,781 |
- Exness par B47a net +11%, WF dono hisse net upar — **par poore 101 din ka max DD bilkul same $3,772** (wahi ek din ki gehri basket). WF-2 DD me placebo bhi kam hua → wahan farak kismat bhi.

## 6 saal (Dukascopy, $10k har saal alag) — net $ (max DD %)
| Saal | v1.13 | B47a | B47b | Placebo | Control |
|---|---|---|---|---|---|
| 2021 | −3,985 (72.8%) | −3,913 (77.5%) | −4,262 | −16,526 (blown 1) | −3,897 |
| 2022 | +1,039 (38.9%) | +1,201 | +1,011 | +1,065 | **+5,227** (12.3%) |
| 2023 | −9,419 (100.4%) | −9,387 | −4,313 | −4,087 | −9,402 |
| 2024 | −7,080 (91.1%) | −6,583 | −8,844 (blown 1) | −6,929 | −6,948 |
| 2025 | −22,331 (100.5%, blown 2) | **−32,149 (blown 3)** | −27,792 | −23,376 | −21,944 |
| 2026 (→4 Dec) | +10,900 (63.7%) | +11,335 (61.9%) | +10,468 | +6,044 | +6,334 |
| **Kul** | **−30,876** (hard 19, blown 3) | **−39,496** (19 / 4) | −33,732 (19 / 3) | −43,809 (21 / 3) | −30,630 (19 / 3) |
| Kul, spread $0.26 | **−8,448** (hard 14) | −4,527 (13) | −13,009 (15) | −20,613 (16) | −9,011 (14) |
- $0.26 par saal: v1.13 −65 / +5,412 / −4,363 / −2,200 / −12,592 / +5,360; B47a +77 / +5,176 / −4,462 / −2,333 / −13,321 / **+10,336** — B47a ka poora $0.26 fayda sirf 2026 ke ek hard stop ke kam hone se (14 → 13), baaki 4 / 6 saal thoda bura.
- Sabse buri basket har variant me −$4,060 se −$4,270 (hard stop $4,000 fixed) — gap badalne se nahi badli. 6 saal ka max DD: B47a $11,720 vs v1.13 $11,286.

## Faisla
- **B47 ⭐⭐⭐ NAHI (FAIL):** max DD kahin kam nahi hua (Exness same $3,772, 6 saal $11,720 vs $11,286). Net: Exness +11% par 6 saal apne spread −$39,496 vs −$30,876 (2025 me ek aur blown), $0.26 par −$4,527 vs −$8,448 — **dono spread me ulta sign** = asli edge nahi, raaste ki kismat.
- **Seekh 1 (shor ki had — naya, aage ke har test ke liye):** placebo aur control (jo sirf gap ko thoda hilate hain) 6 saal kul me v1.13 se **−$12,900 tak** door gaye aur saal-wise ±$4,000–12,500 (2021 placebo −$16,526, 2022 control +$5,227). Yaani GK me koi bhi chhota badlaav sirf ye tay karta hai ki kaunsi 2–3 basket hard stop ($4,000) tak jaati hai → **6 saal kul me ~$10k se chhota farak = shor**. Kisi idea ko ⭐⭐⭐ tabhi jab farak is shor se bada ho AUR placebo se saaf alag.
- **Seekh 2:** ghante ka mausam gold me pakka (rank corr 0.90–0.98) — par GK ka nuksaan ghante ke shor se nahi, kuch din ke ek-taraf trend se (hard stop). Gap "ghante ke barabar" karne se wo trend nahi rukta. Agla test hard-stop wali basket ki **shuruaat** par (kab / kis haal me START hua) ya hard stop ke niyam par hona chahiye, gap / lot par nahi.
- Dhyan: f pichhle 20 din se (lookahead nahi), clamp 0.7–1.5 aur 20 din IDEAS se pehle se tay — koi optimize nahi; har saal ke pehle ~10 din f = 1 (warmup); M1 OHLC path, news filter nahi; Dukascopy ≠ Exness feed.

---

# Test 10 — Hard-stop basket ki shuruaat + kai-din trend gate (B20 / B95 parivaar) (16 Dec 2026, Lab v0.9.40)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 16 Dec 17:13 ko dobara li, md5 same (`47b75359…`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (GK har saal $10k se alag; D1 bar lagaatar 6 saal se). Raw: `shield-result-t10.txt` (`node hardstart.mjs --both`), `shield-result-t10-rand.txt` (`node t10rand.mjs`).
**Niyam (`hardstart.mjs`, test se pehle tay — Test 9 ka "Agla kadam"):** har basket ke shuru samay (t0) par sirf pehle ke band UTC din se: atrD = 14 din ka ausat range; k1 / k5 / k20 = pichhle 1 / 5 / 20 din ki chaal **basket ke khilaaf** (BUY ke liye girawat = plus) ÷ atrD; kDay = aaj 00:00 UTC se t0 tak; vY = kal ka range ÷ atrD.
Gate menu pehle se tay: **G20(th)** k20 ≥ th → us side ki nayi basket nahi (th 1 / 2 / 3) · **G5(th)** same k5 se · **GV(th)** vY ≥ th → us din dono side nayi basket nahi (1.5 / 2). **Chunaav sirf 2021–23 (apna spread) ke kul net se**; 2024–26 + Exness 101 din + $0.26 = bahar ka data. Placebo = chuna gate par side ulti (trend ke SAATH wali basket roko). Khuli basket / TP / hard / NET same.

## Hard-stop basket kis haal me shuru hui? (v1.13, median)
| Daur | Basket | k5 | k20 | kDay | vY | k20 ≥ 2 | vY ≥ 1.5 | 22:30 IST START |
|---|---|---|---|---|---|---|---|---|
| 2021–23 hard / blown | 8 | −0.26 | **−2.19** | −0.18 | 0.49 | 38% | 13% | 75% |
| 2021–23 saari | 2,392 | 0 | 0.02 | 0.01 | 0.95 | 27% | 16% | 57% |
| 2024–26 hard / blown | 16 | −0.50 | −0.19 | 0.16 | 0.73 | 31% | 13% | 38% |
| 2024–26 saari | 2,935 | 0.01 | 0.01 | 0.01 | 0.93 | 26% | 14% | 50% |
→ Hard basket ki shuruaat me **koi sthir nishaan nahi**: 2021–23 me zyaadatar trend ke SAATH wali side (k20 −2.19) hard gayi, 2024–26 me koi jhukaav nahi; START slot ka jhukaav bhi palat gaya (75% → 38% raat). Kal ka bada range (vY) bhi nahi batata.

## Menu (6 saal, apna spread, kul net $)
| Gate | 2021–23 (chunaav) | 2024–26 (sirf dekhne ko) |
|---|---|---|
| v1.13 | −12,365 | −18,511 |
| G20 th1 / **th2** / th3 | −4,606 / **−4,349** / −8,138 | −4,707 / **−1,506** / −3,521 |
| G5 th1 / th2 / th3 | −12,271 / −7,257 / −12,190 | −13,385 / −20,645 / −18,822 |
| GV 1.5 / 2 | −9,390 / −12,476 | −21,853 / −19,415 |
Chuna (sirf 2021–23 se): **G20 th2** (20 din me 2 ATR se zyada chaal → uske khilaaf wali side ki nayi basket nahi).

## 6 saal (Dukascopy, $10k har saal alag) — net $ (max DD $, hard / blown)
| Saal | v1.13 | G20 th2 | Placebo (ulti side) | v1.13 $0.26 | G20 $0.26 | Placebo $0.26 |
|---|---|---|---|---|---|---|
| 2021 | −3,985 (8,514, 2/0) | −167 (5,817) | −182 (7,575) | −65 | −225 | −344 |
| 2022 | +1,039 (5,673) | +316 | +434 | +5,412 | +4,490 | +4,763 |
| 2023 | −9,419 (11,129, 3/1) | −4,498 (10,219, 2/0) | **+4,085 (2,341, 0/0)** | −4,363 | −4,673 | **+3,512** |
| 2024 | −7,080 (10,425, 3/0) | **+805 (4,527, 1/0)** | −3,324 | −2,200 | +1,001 | −3,086 |
| 2025 | −22,331 (11,286, 8/2) | −13,360 (**11,991**, 5/1) | −19,785 (11,660) | −12,592 (blown 1) | −8,599 (blown 1) | −3,060 |
| 2026 (→4 Dec) | +10,900 (7,518) | +11,049 (4,623) | +6,319 | +5,360 | +5,901 | −1,664 (blown 1) |
| **Kul** | **−30,876** (hard 19, blown 3) | **−5,855** (11 / 1) | −12,453 | **−8,448** | **−2,105** | **+121** |
- 2024–26 (bahar ka data): apna spread −18,511 → G20 **−1,506** (placebo −16,790); $0.26 −9,432 → −1,697 (placebo −7,810). 2021–23 me ulta: placebo +4,337 vs G20 −4,349 (apna), +7,931 vs −408 ($0.26).
- 6 saal ka sabse bura saal-DD: G20 **$11,991** (2025) vs v1.13 $11,286 → kam NAHI. 2025 me G20 bhi blown.

## Exness 101 din, $10k (gate 38 din)
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 (34.2%) | 3,566 / 3,772 | 2,092 / 2,781 |
| G20 th2 | 4,788 | 3,772 (34.2%) | 3,191 / 3,772 | 1,597 / 741 |
| Placebo (ulti side) | 4,796 | 3,772 | 3,118 / 3,772 | 1,678 / 2,824 |
| Post-hoc dono side | 3,461 | 3,772 | 2,493 / 3,772 | 967 / 733 |

## Control: kya fayda trend se hai ya sirf "kam din trade" se? (post-hoc, score ke liye NAHI)
G20 th2 ko dono side (|k20| ≥ 2 → us din START band) = ~52% din band (151–172 / saal). Control = har saal **utne hi random din** band (3 seed).
| 6 saal kul | Net apna | Net $0.26 | Sabse bura saal-DD | Hard / blown (apna) |
|---|---|---|---|---|
| v1.13 | −30,876 | −8,448 | 11,286 | 19 / 3 |
| k20 dono side | −2,294 | +5,287 | 9,762 | 6 / 0 |
| Random din seed 11 | −18,000 | −5,228 | 10,710 | 9 / 1 |
| Random din seed 22 | −8,418 | −1,222 | 10,354 | 8 / 0 |
| Random din seed 33 | −4,514 | +3,048 | **9,219** | 7 / 0 |
→ **Aadhe din random band karne se hi** 6-saal nuksaan $12k–26k kam aur hard 19 → 7–9. Trend wala gate random se thoda behtar (seed 33 se sirf ~$2.2k), DD me random seed 33 behtar.

## Faisla
- **G20 th2 (B20 / B95 kai-din trend gate) ⭐⭐⭐ NAHI (FAIL):** Exness 101 din net **−15%** ($4,788 vs $5,659), DD same $3,772; 6 saal ka sabse bura saal-DD kam nahi ($11,991 vs $11,286, 2025 me blown). 6-saal kul net bahut behtar (−$5,855 vs −$30,876) **par** placebo (ulti side) bhi behtar (−$12,453; $0.26 par +$121 > G20 −$2,105) aur 2021–23 me disha ulti (trend ke SAATH wali side zyada haari) → trend ki **disha** me sthir jaankari nahi.
- **Badi seekh (Test 10):** GK v1.13 ka 6-saal nuksaan seedha **kitne din / basket chale** par tikta hai — random aadhe din band = nuksaan aadha se kam. Matlab 6 saal me har basket ka ausat edge ≈ 0 ya minus (Nakayama MQL5 779359 jaisa: lot / filter se edge nahi, sirf bantwaara badalta). Isliye **aage har gate / filter ka control = utne hi random din / basket band** (count-matched) — 6-saal ka "net behtar" tabhi gine jab ye control se saaf (> ~$10k) behtar ho.
- Hard basket ki shuruaat (k5 / k20 / kDay / vY / slot) se pehle se pehchaan nahi hoti → hard stop ka ilaaj START gate nahi, basket ke **beech** (L5–L8 par) ya hard stop ka niyam.
- Dhyan: D1 = UTC din (Dukascopy), Exness me D1 sirf 101 din se (pehle ~21 din warmup, gate nahi); M1 OHLC path, news filter nahi; Dukascopy ≠ Exness feed; post-hoc "dono side" aur random control chunaav ke baad jode — score ke liye nahi.

# Test 11 — Basket ke BEECH ka niyam: L5+ par khilaaf chaal "tez" ho to naye level ruko (B108 acceleration) (17 Dec 2026, Lab v0.9.42)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 17 Dec 17:13 ko dobara li, Lab wali file se byte-same (`cmp`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi; INVESTOR-ID `m1_status.json` me MT5 login error). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (GK har saal $10k se alag). Raw: `shield-result-t11.txt` (`node accel.mjs`, ~2 min).
**Niyam (`accel.mjs`, test se pehle tay — Test 10 ka "Agla kadam": basket ke beech ka niyam):** har M1 bar par sirf band bar tak: s_k = ATR(M15,14) × √(k/15); rNow = (c[i−1] − c[i−1−k]) / s_k, rPrev = (c[i−1−k] − c[i−1−2k]) / s_k; side d ke liye advNow = −d·rNow (khilaaf chaal), A = −d·(rNow − rPrev) (khilaaf chaal ki raftaar ka badlaav).
Gate: side ka level ≥ 5 **aur** advNow > 0 **aur** A ≥ th → us side ka naya level + deep bounce nahi (khuli basket, TP / hard $4,000 / NET same). Menu: k ∈ {30, 60, 240} M1 bar × th ∈ {1, 2}. **Chunaav sirf 2021–23 (apna spread) kul net se**; 2024–26 + $0.26 + Exness 101 din = bahar. Placebo = "thakti" chaal (A ≤ −th) par freeze. **Control (B104):** chune gate jitna hi L5+ samay (har saal ka "on %") random 30-min tukdon me freeze, 3 seed. `shield.mjs` me naya `mf` hook + basket record me `t5`.

## Naap: L5 bharte samay (v1.13, median)
| Daur | Basket | adv60 | A60 | A60 ≥ 1 | A240 | A240 ≥ 1 | Avg P/L |
|---|---|---|---|---|---|---|---|
| 2021–23 hard / blown | 7 | 0.90 | 0.47 | 0% | 0.16 | 14% | −3,652 |
| 2021–23 baaki L5+ | 559 | 0.85 | 0.55 | 30% | 0.77 | 37% | +9 |
| 2024–26 hard / blown | 15 | 0.44 | 0.68 | 27% | 0.32 | 20% | −3,625 |
| 2024–26 baaki L5+ | 1,055 | 0.37 | 0.37 | 18% | 0.22 | 18% | +20 |
→ L5 par hard basket ki chaal **tez nahi** dikhti: 2021–23 me ulta (hard me A kam), 2024–26 me A60 thoda zyada (n = 15). Sthir nishaan nahi.

## Menu (6 saal, apna spread, kul net $)
| Gate | 2021–23 (chunaav) | 2024–26 (sirf dekhne ko) |
|---|---|---|
| v1.13 | −12,365 | −18,511 |
| k30 th1 / th2 | −17,799 / −21,816 | −8,068 / −17,666 |
| k60 th1 / th2 | −13,113 / −17,632 | −16,232 / −21,279 |
| **k240 th1** / th2 | **−11,424** / −16,696 | −11,628 / −21,315 |
Chuna (sirf 2021–23 se): **k240 th1** (L5+ par pichhle 4 ghante ki khilaaf chaal pichhle 4 ghante se ≥ 1 paimana tez → us side ruko). L5+ samay me "on" 9.6–21.7%. 6 me se 5 menu variant IS me v1.13 se bure.

## 6 saal (Dukascopy, $10k har saal alag) — net $ (max DD $, hard / blown)
| Saal | v1.13 | k240 th1 | Placebo (thaki) | Random s11 / s22 / s33 | v1.13 $0.26 | k240 $0.26 |
|---|---|---|---|---|---|---|
| 2021 | −3,985 (8,514, 2/0) | **−7,578 (11,889, 3/0)** | +120 (5,256) | −4,233 / −3,815 / −3,999 | −65 (4,945) | −8,995 (11,756, 3/1) |
| 2022 | +1,039 (5,673) | +725 (5,084) | +1,095 | +1,439 / +5,254 / +5,289 | +5,412 | +973 (4,840) |
| 2023 | −9,419 (11,129, 3/1) | −4,571 (10,227, 2/0) | −9,423 | −9,366 / −9,378 / −9,416 | −4,363 | −4,779 |
| 2024 | −7,080 (10,425, 3/0) | −7,180 (10,357) | −6,963 | −6,945 / −3,160 / −6,638 | −2,200 | −2,655 |
| 2025 | −22,331 (11,286, 8/2) | −19,346 (11,406, 7/1) | −21,930 | −19,909 / −22,074 / −19,595 | −12,592 (blown 1) | −4,103 (0 blown) |
| 2026 (→4 Dec) | +10,900 (7,518) | +14,898 (4,584) | +10,859 | +10,850 / +7,651 / +6,905 | +5,360 | +13,868 (4,408) |
| **Kul** | **−30,876** (hard 19, blown 3) | **−23,052** (17 / 1) | −26,242 | −28,164 / −25,522 / −27,454 | **−8,448** | **−5,691** |
- Sabse bura saal-DD: k240 **$11,889** (2021) vs v1.13 $11,286 → kam NAHI ($0.26: $11,756 vs $11,296).
- Random (count-matched) se farak: apna spread $2.5–5.1k, $0.26 par $1.4–6.8k — Test 10 ka niyam (> ~$10k saaf) poora nahi. 2021 me gate ne nuksaan do guna kiya.

## Exness 101 din, $10k (L5+ samay me on ~21%)
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 (34.2%) | 3,566 / 3,772 | 2,092 / 2,781 |
| k240 th1 | 5,781 | 3,772 (34.1%) | 3,642 / 3,772 | 2,139 / 2,445 |
| Placebo (thaki) | 5,729 | 3,772 | 3,566 / 3,772 | 2,163 / 2,781 |
| Random s11 / s22 / s33 | 5,904 / 6,008 / 5,870 | 3,804 / 3,672 / 3,772 | — | — |
→ Max DD same (sabse bura floating basket wahi, −$3,803); random freeze bhi utna ya zyada net.

## Faisla
- **B108 acceleration freeze (k240 th1) ⭐⭐⭐ NAHI (FAIL):** Exness max DD kam nahi ($3,772 = same), net +2% par count-matched random freeze ($5,870–6,008) se behtar nahi; 6 saal kul net behtar (−$23,052 vs −$30,876) par sabse bura saal-DD bura ($11,889 vs $11,286), random se farak chhota ($2.5–5k) aur 2021 me nuksaan do guna. Naap me bhi hard basket ki L5 chaal tez nahi.
- **Seekh (Test 11):** L5+ par naye level rokna = basket ke beech "average down" kam → kuch saal (2023 / 2025 / 2026) bachaata, kuch (2021) bigaadta; asar random freeze jaisa. GK ka sabse bura basket (~−$4,000 hard) L8 + deep bounce se aata hai, aur L5 ka "raftaar" signal use pehle se nahi pakadta. Aage: freeze nahi, **hard stop / deep bounce ka niyam** khud (jaise deep bounce kab ON — Test 5 control me deep lot 0.10 se 6-saal −$19,171) ya strategy-level switch (B40 / B67), har baar random control ke saath.
- Dhyan: s_k ATR-paimana (σ nahi), k = M1 bar ginti (weekend gap ke paar bhi), M1 OHLC path, news filter nahi; Dukascopy ≠ Exness feed.

---

# Test 12 — A1 Profit Bank / Unwind: doosri side ke profit se gehri side ki sabse kharab trade kaatna (18 Dec 2026, Lab v0.9.48)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 18 Dec 17:13 ko dobara li, md5 same `47b75359…` → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (GK har saal $10k se alag). Raw: `shield-result-a1.txt` (`node a1.mjs`, ~45 sec). Baseline number pichhle test jaise hi (−$30,876 / Exness $5,659 · DD $3,772) → `pb` jodne se v1.13 nahi badla.
**Niyam (`a1.mjs` + `shield.mjs` `pb`, test se pehle tay):** side S ki basket khuli ho tab DOOSRI side jo bhi basket profit me band kare (pl > 0), uska share × pl S ke "bank" me (sirf hisaab, paisa pehle se balance me). S ka level ≥ from → S ki normal trade (deep bounce nahi; naye 3 live trade chhod ke) me sabse kharab ka loss ≤ bank ho to wo trade band (loss balance me, bank se ghata). Kati trade lot 0 "ghost" → level ginti / agla lot / gap same. TP / hard $4,000 / NET same. Basket pl me kaate loss jude. S band → bank 0. Menu: from ∈ {4, 6} × share ∈ {0.5, 1.0}. **Chunaav sirf 2021–23 (apna spread) kul net se.** Control "FREE" = chune from par bank ki shart hata do (purani trade seedhe kaato).

## Menu (6 saal, apna spread, kul net $)
| Variant | 2021–23 (chunaav) | 2024–26 (sirf dekhne ko) |
|---|---|---|
| v1.13 | −12,365 | −18,511 |
| L4 s0.5 / s1 | −12,495 / −12,917 | −21,480 / −24,842 |
| **L6 s0.5** / s1 | **−12,468** / −12,841 | −21,685 / −24,481 |
Chuna: **L6 s0.5** — par **charon menu variant IS me v1.13 se bure**.

## 6 saal (Dukascopy) — kul
| Variant | Net (apna) | Net ($0.26) | Sabse bura saal-DD (apna / $0.26) | Hard | Blown | Kati trade / loss |
|---|---|---|---|---|---|---|
| **v1.13** | **−30,876** | −8,448 | 11,286 / 11,296 | 19 / 14 | 3 / 1 | — |
| A1 L6 s0.5 | −34,153 | −7,551 | 11,321 / 11,241 | 18 / 12 | 3 / 1 | 326 / −$3,187 |
| FREE (control) | −7,886 | +113 | **6,936 / 3,599** | **1 / 0** | **0 / 0** | 4,464 / −$40,887 |
FREE saal-wise (apna): 2021 −174 · 2022 −796 (v1.13 +1,039) · 2023 −4,754 · 2024 −1,432 · 2025 −1,160 (v1.13 −22,331) · 2026 +430 (v1.13 +10,900).

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 | 3,566 / 3,772 | 2,092 / 2,781 |
| A1 L6 s0.5 | 4,934 | 3,772 | 3,190 / 3,772 | 1,744 / 2,629 |
| FREE | 470 | 3,310 | 197 / 3,310 | 273 / 369 |
| menu L4 s0.5 | 4,672 | 3,772 | 2,999 / 3,772 | 1,673 / 733 |
| menu L4 s1 / L6 s1 | 3,856 / 4,037 | 3,605 / 3,605 | — | 1,502 / 706 · 1,611 / 748 |

## Faisla
- **A1 Profit Bank (L6 s0.5) ⭐⭐⭐ NAHI (FAIL):** Exness net −13% ($4,934 vs $5,659), max DD same ($3,772); 6 saal apna spread −$34,153 vs −$30,876 (bura), $0.26 par +$897 behtar par saal-DD same ($11,241 vs $11,296), hard 18 vs 19 / blown same. Bank se kati trade = sabse purani 0.01–0.02 lot → basket ka floating thoda hi ghatta, hard $4,000 wali basket ko nahi rokta. Score ⭐⭐ hi.
- **Control FREE (post-hoc, chuna nahi gaya):** L6+ par purani trade seedhe kaatna = 6 saal saal-DD aadha ($6,936 vs $11,286), hard 19 → 1, blown 3 → 0 — **par kamai ka daur khatam:** Exness 101 din net $470 vs $5,659 (−92%), 2022 / 2026 jaise achhe saal bhi minus / ~0. Matlab ye "DD ↔ kamai" ka seedha len-den hai, edge nahi. Ye pehle se tay variant nahi tha — score ke liye nahi gina.
- **Seekh (Test 12):** GK ka DD gehri basket ki *badi* (naye) lot se aata hai, purani chhoti trade se nahi; doosri side ka thoda profit us par asar nahi karta. Aage agar unwind dobara jaanchna ho to pehle se tay menu me "FREE ka beech wala roop" (jaise from 8 / keep 5, ya sirf deep bounce ke baad) — kamai ka nuksaan naapte hue, random control ke saath.
- Dhyan: kaat M1 OHLC path ke har price point par (asli EA tick par); kaat ka spread / commission alag nahi joda (bid/ask se band); hard $4,000 sirf floating par (kaate loss nahi gine — EA jaisa); news filter nahi; Dukascopy ≠ Exness feed.

---

# Test 13 — B126 equity-MA farsh: GK ki apni equity EMA se neeche ho to nayi basket ka lot ½ (19 Dec 2026, Lab v0.9.50)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 19 Dec 17:13 ko dobara li, md5 same `47b75359…` → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (har saal $10k se alag). Raw: `shield-result-b126.txt` (`node b126.mjs`). Baseline pichhle test jaise hi (−$30,876 / Exness $5,659 · DD $3,772) → `ef` jodne se v1.13 nahi badla.
**Source:** Chen & Tian, "A consistent investment strategy", *Journal of Investment Strategies* 8(3), 2019 (risk ~ equity − MA(equity)). Idea Bank B126.
**Niyam (`b126.mjs` + `shield.mjs` `ef`, test se pehle tay):** har naye UTC din par kal ke aakhri bar ki equity (balance + floating) se EMA_N; **bin:** equity < EMA → s = 0.5, warna 1; **cps:** s = clip((equity − EMA) ÷ $1,000, 0.5, 1). Nayi basket ka har level lot = max(0.01, round2(lot × s)), deep lot = round2(0.20 × s), s basket shuru par lock (scalar kabhi 1 se upar nahi). TP / hard $4,000 / NET same. Menu N ∈ {20, 60} × {bin, cps}; **chunaav sirf 2021–23 (apna spread) kul net se.** Control: RANDOM (har saal utne hi din random lot ½, 3 seed) + ALL-½ (har din lot ½).

## Menu (6 saal, apna spread, kul net $)
| Variant | 2021–23 (chunaav) | 2024–26 (sirf dekhne ko) |
|---|---|---|
| v1.13 | −12,365 | −18,511 |
| **N20 bin** / N20 cps | **−7,379** / −10,657 | −14,323 / −25,392 |
| N60 bin / N60 cps | −7,912 / −10,191 | −23,618 / −15,445 |
Chuna: **N20 bin** (cps me lot ~95% din ½ — asal me "hamesha aadha").

## 6 saal (Dukascopy) — kul
| Variant | Net (apna) | Net ($0.26) | Sabse bura saal-DD (apna / $0.26) | Hard (apna / $0.26) | Blown | Lot ½ din |
|---|---|---|---|---|---|---|
| **v1.13** | **−30,876** | −8,448 | 11,286 / 11,296 | 19 / 14 | 3 / 1 | — |
| **N20 bin** | **−21,702** | −8,810 | 11,252 / 11,336 | 16 / 13 | 1 / 1 | 503 / 1,853 |
| RANDOM s11 / s22 / s33 | −32,461 / −35,269 / −33,155 | −9,876 / −14,568 / −20,882 | 11,225–12,682 / 11,306–13,712 | 18–19 / 13–15 | 2–3 / 1–2 | same ginti |
| ALL-½ | −36,020 | −24,260 | 11,998 / 12,022 | 17 / 12 | 3 / 3 | sab |
Saal-wise N20 bin (apna, net / DD): 2021 −3,955 / 8,486 · 2022 +988 / 4,196 · 2023 **−4,412 / 9,441** (v1.13 −9,419 / 11,129) · 2024 −7,420 / 10,239 · 2025 **−17,352 / 11,252** (v1.13 −22,331 / 11,286) · 2026 +10,449 / 5,839 (v1.13 +10,900 / 7,518).

## B125 scorecard — saal-wise equity DD + "naya record" (pichhle har saal se gehra)
| Variant | 2021 / 22 / 23 / 24 / 25 / 26 DD $ | Naya record (jump) |
|---|---|---|
| v1.13 apna | 8,514 / 5,673 / 11,129 / 10,425 / 11,286 / 7,518 | 2023 (1.31×), 2025 (1.01×) |
| v1.13 $0.26 | 4,945 / 1,837 / 10,028 / 5,754 / 11,296 / 10,490 | 2023 (**2.03×**), 2025 (1.13×) |
| N20 bin apna | 8,486 / 4,196 / 9,441 / 10,239 / 11,252 / 5,839 | 2023 (1.11×), 2024 (1.08×), 2025 (1.10×) |
→ GK me "naya sabse gehra saal" 6 me se 2–3 baar aaya, jump 2× tak → capital plan = itihaas ka max × 2, sirf max nahi.

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 | 3,566 / 3,772 | 2,092 / 2,781 |
| N20 bin (lot ½: 2 / 88 din) | 5,675 | 3,772 | 3,531 / 3,772 | 2,144 / 2,781 |
| RANDOM s11 / s22 / s33 | 5,641 / 5,525 / 5,478 | 3,772 | — | — |
| ALL-½ | 3,688 | 2,006 | 2,444 / 2,006 | 1,244 / 398 |
| menu N20 cps / N60 bin / N60 cps | 3,688 / 5,623 / 5,276 | 2,006 / 3,772 / 2,781 | — | 1,249 / 398 · 2,144 / 2,781 · 1,405 / 446 |

## Faisla
- **B126 equity-MA farsh (N20 bin) ⭐⭐⭐ NAHI (FAIL):** sabse bura DD kam NAHI — 6 saal saal-DD $11,252 vs $11,286 (apna, −$34 = barabar), $0.26 par $11,336 vs $11,296 (bura); Exness max DD same $3,772 (101 din me sirf 2 din lot ½). Net: apna spread −$21,702 vs −$30,876 (behtar) par $0.26 par −$8,810 vs −$8,448 (thoda bura) → README shart nahi.
- **Par ek asli nishaan:** count-matched RANDOM ½-lot din se N20 bin saaf behtar — apna spread $10.8–13.6k, $0.26 par $1.1–12.1k; hard 19 → 16, blown 3 → 1. Matlab "apni equity EMA se neeche = bura daur" me thodi jaankari hai (loss daur mausami hain — B31 sawaal ka pehla saboot). Kami: sabse buri basket (~−$4,200, L8 + deep) us din ke pehle se khuli hoti / pehle hi din aati, isliye max DD nahi badalta.
- Post-hoc (chuna nahi, score ke liye nahi): N60 cps Exness DD $2,781 (−26%) / net −7%; ALL-½ Exness DD $2,006 / net −35%, par 6 saal ALL-½ −$36,020 → lot chhota karna akela DD ka ilaaj nahi (B73 jaisa).
- Dhyan: min lot 0.01 ki wajah se L1–L3 lot ½ par bhi 0.01 hi; equity din-ant UTC; M1 OHLC path; news filter nahi; Dukascopy ≠ Exness feed.

---

# Test 14 — B131 pathaar map: v1.13 ke gap / lot guna / TP ke aas-paas 27 setting (20 Dec 2026, Lab v0.9.53)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 20 Dec 17:13 ko dobara li, md5 same `47b75359…` → **10 Aug 2026 20:26 → 19 Nov 2026 14:24**, 100,000 bar (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (har saal $10k se alag). Raw: `shield-result-b131.txt` (`node b131.mjs`). Baseline pichhle test jaise hi (−$30,876 / Exness $5,659 · DD $3,772).
**Source:** Idea Bank B131 (padosi-smoothed "pathaar" chunaav + random-parameter control).
**Niyam (`b131.mjs`, test se pehle tay):** grid gap {0.64, **0.80**, 0.96} × lot guna {1.2, **1.3**, 1.4} × side TP {24, **30**, 36} = 27 cell, baaki sab v1.13. Chunaav **sirf 2021–23 (apna spread)**: har cell ka kul net, phir cell + uske face-padosi ka ausat ("smoothed"); sabse uncha smoothed = CHUNA. Bahar: 2024–26, $0.26 spread, Exness 101 din + WF 60/40. Control: 26 gair-v1.13 cell me se kitne bahar (2024–26) v1.13 se behtar.

## Pathaar map (6 saal, $; apna spread)
| Sawaal | Nateeja |
|---|---|
| v1.13 2021–23 me kahan? | **27 me 26th** (smoothed 25th) — IS −$12,365; padosi g0.8 m1.2 −$47, g0.64 m1.3 −$6,200, g0.8 m1.4 −$6,958, g0.96 m1.3 −$7,987 |
| IS rank → 2024–26 rank (Spearman, 27 cell) | **0.10** (smoothed 0.19) → 2021–23 ka "achha" 2024–26 me achha nahi |
| 26 padosi me 2024–26 v1.13 se behtar | net 7 / 26 · saal-DD kam 10 / 26 · **dono 3 / 26** |
| Sabse bura saal-DD (27 cell, apna) | **$10,397 – $12,972** — har cell ~$11k (hard $4,000 + blow); gap / guna / TP se DD nahi hilta |
| 6 saal kul net range | −$13,519 (g0.8 m1.2 tp30) … −$48,391 (g0.8 m1.4 tp36) — shor bada |
| Exness 101 din (m1.3, saare gap / TP) | net $5,092 – $6,315, DD $3,762 – $3,778 → **gap / TP par pathaar** |
| Exness m1.4 (saare 9) | **hard 1, DD $4,174 – $7,380, net $1,680 – $3,243** → 1.4 = khai (cliff) |
| Exness m1.2 (saare 9) | DD $3,242 – $3,258 (−14%), net $4,111 – $5,188 (−8 … −27%) |

## CHUNA (sirf IS smoothed se): g0.96 m1.2 tp30 — 6 saal
| Variant | Net (apna) | Net ($0.26) | Sabse bura saal-DD (apna / $0.26) | Hard (apna / $0.26) | Blown | Sabse buri basket |
|---|---|---|---|---|---|---|
| **v1.13** | **−30,876** | −8,448 | 11,286 / 11,296 | 19 / 14 | 3 / 1 | −4,242 |
| **g0.96 m1.2 tp30** | **−23,915** | −11,223 | 11,378 / 11,326 | 14 / 12 | 3 / 1 | −4,795 |
Saal-wise CHUNA (apna, net / DD): 2021 +4,246 / 3,907 · 2022 +4,860 / 2,601 · 2023 −8,487 / 11,165 · 2024 −2,924 / 7,343 · 2025 −20,873 / 11,378 · 2026 **−737** / 10,593 (v1.13 +10,900 / 7,518).

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 | 3,566 / 3,772 | 2,092 / 2,781 |
| g0.96 m1.2 tp30 (CHUNA) | 4,506 | 3,252 | 2,845 / 3,252 | 1,661 / 1,115 |
| post-hoc: g0.8 m1.3 tp24 (sabse uncha Exness net) | 6,315 | 3,778 | 3,864 / 3,778 | 2,451 / 2,786 |

## Faisla
- **B131 chunaav (g0.96 m1.2 tp30) ⭐⭐⭐ NAHI (FAIL):** 6 saal sabse bura saal-DD kam NAHI ($11,378 vs $11,286 apna; $11,326 vs $11,296 $0.26); net $0.26 par −$11,223 vs −$8,448 (bura) aur Exness $4,506 vs $5,659 (−20%) — Exness DD −14% ($3,252) par kamai zyada giri. 2026 (sabse naya saal) −$737 vs +$10,900.
- **B131 sawaal ka jawab (process):** v1.13 koi "choti" (overfit peak) par NAHI — 2021–23 me wo 27 me 26th tha, phir bhi 2024–26 me 26 me se sirf 7 padosi net me behtar. IS → OOS rank corr 0.10 → is gold data par **parameter chunaav = shor**; kisi padosi ko "behtar" bolna 6 saal ke data se saabit nahi hota. Exness par gap ($0.64–0.96) aur TP ($24–36) ka pathaar hai; **lot guna 1.4 khai hai** (hard stop aa jaata) → v1.14 me guna kabhi 1.3 se upar nahi.
- **Seekh (14 test ka saar):** sabse bura saal-DD har setting me ~$11k = hard $4,000 basket × 2–3. DD ki jad seedhi ki setting nahi, hard stop ka size + ek saal me kai hard. Agla DD-test hard / basket gehraai par hi ho (jaise B118 stop card, B24 MAE had), parameter tweak par nahi.
- Dhyan: 27 × 6 saal × 2 spread = 324 run + Exness 81 → B101 / B51 overfit niyam: post-hoc best (g0.8 m1.3 tp24) ko score nahi diya; M1 OHLC path; news filter nahi; Dukascopy ≠ Exness feed.

---

# Test 15 — B121 monkey test: kya v1.13 ka START samay (09:00 + 22:30 IST) random START se behtar hai? (23 Dec 2026, Lab v0.9.55)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 23 Dec 17:14 ko dobara li, md5 same `47b75359…` → **10 Aug 2026 20:26 → 19 Nov 2026 14:24** (naya data nahi). (2) Dukascopy XAUUSD M1 2021 → 2026-12-04 (har saal $10k se alag, apna spread). Raw: `shield-result-b121.txt` (`node b121.mjs`). Baseline pichhle test jaisa hi (6 saal −$30,876 / Exness $5,659 · DD $3,772) → `shield.mjs` badlaav (`sf` option) ne baseline nahi chheda.
**Source:** Idea Bank B121 (Wetphrairot MQL5 blog 781535; Kevin Davey monkey test). **Process naap** — trading niyam nahi, isliye ⭐⭐⭐ ka sawaal nahi.
**Niyam (`b121.mjs`, test se pehle tay):** monkey = har IST din ek random minute m1 + m2 = m1 + 13.5 ghante (asli jaisa antar, din me 2 START); baaki grid / SAFE EXIT / TP / hard $4,000 / deep L8 / NET $5 bilkul same. 6 saal 200 monkey, Exness 400 monkey (ALL + WF 60/40). Percentile = kitne % monkey asli se bure. Had: ≥ P95 = START samay me hunar · ≤ P80 = hunar nahi · beech = saaf nahi. (Same weekday + ghanta khiskana tester me bekaar — START roz same samay, isliye random minute.)

## 6 saal (Dukascopy, apna spread) — 200 monkey
| Naap | Asli v1.13 | Monkey P05 / P50 / P95 | Asli percentile |
|---|---|---|---|
| 6 saal kul net $ | **−30,876** | −58,518 / −32,008 / −7,127 | **P54** |
| Sabse bura saal-DD $ | **11,286** | 11,222 / 12,930 / 16,122 | P94 |
| Hard ginti | 19 | 15 / 21 / 26 | P58 |
| Blown ginti | 3 | 1 / 3 / 5 | P32 |
| Sabse buri basket $ | −4,242 | −5,714 / −4,594 / −4,249 | P95 |
| Sabse gehra level | 8 | max 8 | — |

**Saal-wise net percentile:** 2021 **P14** · 2022 P58 · 2023 P27 · 2024 **P16** · 2025 **P18** · 2026 **P99** (+$10,900 vs monkey P50 −$9,588).
**Saal-wise max DD percentile:** 2021 P22 · 2022 P54 · 2023 P26 · 2024 P25 · 2025 P54 · 2026 **P95**.

## Exness 101 din (10 Aug → 19 Nov 2026) — 400 monkey
| Naap | Asli | Monkey P05 / P50 / P95 | Percentile |
|---|---|---|---|
| ALL net $ | **5,659** | −7,042 / 1,075 / 5,689 | P94 |
| ALL max DD $ | 3,772 | 1,922 / 5,079 / 10,170 | P77 |
| WF-1 (60%) net / DD | 3,566 / 3,772 | net P50 −441 | P89 / P63 |
| WF-2 (40%) net / DD | 2,092 / 2,781 | net P50 1,780 | **P82 / P42** |
| Hard ginti | 0 | 0 / 1 / 3 | P76 |

## Stop card (B118, asli v1.13)
Hard $4,000 = $10k ka **40%**. Saal-wise hard / blown: 2021 2/0 · 2022 1/0 · 2023 3/1 · 2024 3/0 · **2025 8/2** · 2026 2/0.

## Faisla
- **6 saal ka jawab: START samay me hunar SAABIT NAHI.** Kul net P54 (pehle se tay had ≤ P80) — 09:00 + 22:30 IST random samay jitna hi kama / gawa raha. 2021, 2023, 2024, 2025 me asli random ke median se **bura** (P14–P27).
- **2026 / Exness hi chamakta hai:** 2026 net P99, DD P95; Exness ALL net P94. Par Exness WF-2 (aakhri 40%) net sirf P82 aur DD P42 (aam). Matlab samay ki chamak lagbhag poori ussi daur me hai jisme v1.13 ki setting dekhi-parkhi gayi — **in-sample / kismat ka khatra**, edge ka saboot nahi.
- **Saal-DD P94 / sabse buri basket P95:** asli ka sabse bura saal ($11,286, 2025) monkey ke median ($12,930) se thoda kam — par ye 2026 ke achhe saal + hard $4,000 chhat ki wajah se; hard ginti (P58) / blown (P32) me koi farak nahi.
- **Matlab (v1.14 ke liye):** START-side gate (B116 / B117 / B120 / B144 type) par mehnat ka phal kam lagta hai; DD ki jad hard $4,000 basket (2025 me 8) hai → agla test risk-side (hard size / seedhi gehraai) par. Live account par 2026 jaisa nateeja aage bhi aayega, iska saboot nahi.
- Dhyan: monkey ke START ~3% kam (3,569 vs 3,683 — random minute market band samay par gire); random minute raat / rollover ke chaude spread par bhi gire (monkey ko nuksaan — phir bhi asli P54); M1 OHLC path; news filter nahi; Dukascopy ≠ Exness feed; Exness sirf 101 din.

---

# Test 16 — B140 side-wise downside semivariance lot: kya sirf basket ke khilaaf wali chaal ki vol se lot chhota karna DD ghataata hai bina kamai khaaye? (24 Dec 2026, Lab v0.9.61)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 24 Dec 17:15 ko dobara li, md5 same `47b75359…` → **10 Aug 2026 20:26 → 19 Nov 2026 14:24** (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (σ poore 6 saal lagaatar; GK har saal $10k se alag). Raw: `shield-result-b140.txt` (`node b140.mjs`, ~50 sec). Baseline pichhle test jaisa (6 saal −$30,876 / Exness $5,659 · DD $3,772) → `sv` option ne baseline nahi chheda.
**Source:** Idea Bank B140 (Wang & Yan, JBF 131, 2021 — downside vol-managed portfolios; Test 8 B73 FAIL ka sudhra roop).
**Niyam (`b140.mjs`, test se pehle tay, koi optimize nahi):** M5 **log** chaal (Test 8 ki "$ σ = keemat ka level" galti se bachne ko), EWMA half-life 5 din (5 × 276 M5). σ_neeche = √EWMA(r²·[r<0]), σ_upar = √EWMA(r²·[r>0]), σ_kul = √EWMA(r²). Kal ke σ se aaj ka scalar, ref = 6 saal ka median (neeche 3.47e-4, upar 3.45e-4, kul 4.88e-4).
- **B140 (mukhya):** s_BUY = min(1, ref_neeche ÷ σ_neeche), s_SELL = min(1, ref_upar ÷ σ_upar). Nayi basket ke har level ka lot × s (min 0.01), deep 0.20 × s, basket shuru par lock. **START mana nahi** (sirf lot).
- **KUL-σ:** dono side s = min(1, ref_kul ÷ σ_kul) (same dhaancha — sirf "side" ka farak naapne ko).
- **ULTA:** s_BUY upar-σ se, s_SELL neeche-σ se (side ki jaankari ulti).
- **PLACEBO:** B140 ke din-wise [s_BUY, s_SELL] har saal ke andar shuffle (seed 140) — same lot-kaat, galat din.

**Scalar (hafte ke din, ausat s_BUY / s_SELL):** 2021 0.94 / 0.96 · 2022 0.94 / 0.93 · 2023 0.98 / 0.97 · 2024 0.96 / 0.97 · 2025 0.85 / 0.86 · **2026 0.59 / 0.59** · Exness 101 din 0.70 / 0.70. Neeche aur upar ka σ lagbhag saath chalta (ULTA ≈ B140 ≈ KUL).

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | Ulcer | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 (34.2%) | 2.58 | 3,566 / 3,772 | 2,092 / 2,781 |
| B140 side-semi | 4,363 | **2,645 (24.1%)** | 1.92 | 2,677 / 2,645 | 1,686 / 2,258 |
| KUL-σ | 4,380 | 2,469 (22.6%) | 1.84 | 2,786 / 2,469 | 1,594 / 2,258 |
| ULTA | 4,334 | 2,469 (22.7%) | 1.85 | 2,741 / 2,469 | 1,593 / 2,258 |
| Placebo | 3,940 | 2,757 (25.4%) | 1.66 | 2,569 / 2,757 | 1,370 / 398 |
- B140: DD −30% par net −23% (WF-1 net −25%, WF-2 net −19%) → "net kam na ho" shart toot-ti. Lot ~0.7× = DD aur kamai lagbhag saath ghate (len-den).

## 6 saal (Dukascopy, $10k har saal alag) — net $ (max DD $, hard / blown)
| Saal | v1.13 | B140 | KUL-σ | ULTA | Placebo |
|---|---|---|---|---|---|
| 2021 | −3,985 (8,514, 2/0) | −224 (7,139, 1/0) | −135 | −124 | −4,106 |
| 2022 | +1,039 (5,673) | +1,036 (5,570) | +1,121 | +1,091 | +969 |
| 2023 | −9,419 (11,129, 3/1) | −9,426 (11,097) | −9,393 | −9,387 | −9,391 |
| 2024 | −7,080 (10,425, 3/0) | −2,938 (7,864, 2/0) | −3,021 | −3,035 | −2,902 |
| 2025 | −22,331 (11,286, 8/2) | −22,256 (**12,071**, 7/2) | −32,757 (3 blown) | −32,504 | −25,130 |
| 2026 (→4 Dec) | **+10,900** (7,518, 2/0) | **−2,436** (6,764, 4/0) | −2,792 | −2,642 | −3,182 |
| **Kul (apna spread)** | **−30,876** · saal-DD 11,286 · hard 19 | −36,244 · 12,071 · 18 | −46,977 · 11,662 · 20 | −46,601 · 11,698 · 20 | −43,742 · 11,149 · 20 |
| **Kul, spread $0.26** | **−8,448** · 11,296 · 14 | −11,676 · 11,298 · 12 | −11,342 · 11,310 · 12 | −8,362 · 11,290 · 12 | −29,760 · 11,301 · 16 |
- Sabse gehra level sab me 8 (deep bounce L8 ke baad hard); sabse buri basket −$4,242 (same).

## Faisla
- **B140 FAIL.** Exness par DD kam ($3,772 → $2,645) par net −23%, dono WF hisse me net kam; 6 saal apne spread par kul −$36,244 vs −$30,876 aur sabse bura saal-DD **badha** ($12,071 vs $11,286); $0.26 par −$11,676 vs −$8,448. Score ⭐⭐ hi rahega (⭐⭐⭐ ki shart: DD kam + net kam nahi — dono jagah nahi).
- **"Side" ki jaankari saabit nahi:** ULTA (galat side) aur KUL-σ lagbhag B140 jitne hi (Exness net $4,334 / $4,380 vs $4,363; $0.26 par ULTA −$8,362 to B140 se *behtar*). Gold me neeche aur upar ka 5-din σ saath chalta → Wang-Yan ka "return timing" GK ke grid me nahi dikha.
- **Vol ka samay kuch batata hai, par kamai ki keemat par:** Placebo (same lot-kaat, galat din) sabse bura ($0.26 −$29,760) → bade-vol din par lot chhota karna random din se behtar; lekin v1.13 (lot poora) se nahi. 2021 / 2024 me fayda (net +$3.7–4.1k), 2026 me 0.59× lot ne +$10,900 → −$2,436 kar diya. Test 8 / 13 jaisa hi: **lot ghataana = DD ↔ kamai ka len-den, edge nahi.**
- **Matlab (v1.14):** lot-scalar parivaar (B17 / B73 / B126 / B140) ab 3 baar FAIL — aage isme mehnat nahi. DD ki jad hard $4,000 basket (2025: 7–9) hai; agla risk-side test hard ki *gehraai / samay* par (B132 basket umar samay-stop, B149 ruin-poonji card), lot par nahi.
- Dhyan: ref median poore 6 saal se (level lookahead, log me chhota); Exness ke liye Dukascopy ka din-map; M1 OHLC path; news filter nahi; Dukascopy ≠ Exness feed; Exness sirf 101 din.

---

# Test 17 — B154 streak (lagaatar D1 close) + B146 shock card + B153 weekend-khidki naap: kya basket ke khilaaf 3+ din ki daud hard basket pehchaanti hai? (25 Dec 2026, Lab v0.9.66)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 25 Dec 17:14 ko dobara li, md5 same `47b75359…` → **10 Aug 2026 20:26 → 19 Nov 2026 14:24** (naya data nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04 (D1 = UTC din, Ravivaar Somvaar me; 1,538 din). Raw: `shield-result-b154.txt` (`node b154.mjs`, ~75 sec). Baseline pichhle test jaisa (6 saal −$30,876 / Exness $5,659 · DD $3,772) → `sg` option ne baseline nahi chheda.
**Source:** Idea Bank B154 (Baraja MQL5 785836 / 785673 — gold 2 neeche din ke baad 60.4%, 4–5 din streak me palat ka bonus nahi), B146 (Kaufman price shock), B153 (Mijatović-Pistorius-Mata gap-hazard; yahan sirf weekend-khidki ka sasta roop). Ankush ki maang: RSI / ADX nahi — sirf D1 close ka kram.
**Niyam (`b154.mjs`, test se pehle tay, koi optimize nahi):** din d ka streak = kal tak ke pakke D1 close (aaj ka adhoora din nahi). "Khilaaf streak" = basket ki ulti disha (BUY + lagaatar neeche, SELL + lagaatar upar).
- **S1 (mukhya) B154 L5+ gap 2×:** khilaaf streak ≥ 3 → us side ke normal level L5+ ka gap 2× (deep / TP / hard same). B121 ne START samay random jaisa dikhaya, isliye mukhya niyam basket ke beech ka.
- **S2 B154 START mana:** khilaaf streak ≥ 3 → us side nayi basket nahi.
- **RANDOM control (B104):** har saal utne hi (din, side) jhande (2021 60 · 2022 40 · 2023 64 · 2024 60 · 2025 73 · 2026 53) random din + random side par, 3 seed, S1 aur S2 dono roop me.
- **Shock din (B146):** range > 3 × ATR20, ya |High / Low − pichhla close| > 3 × ATR20 → 6 saal me **12 din** (2021 1 · 2022 1 · 2023 3 · 2024 2 · 2025 2 · 2026 3). Shuffle control 500 baar.

## Naap pehle (v1.13 baseline, apna spread) — khilaaf streak bin → basket
| Bin | 2021–23: n · TP % · hard+blown · ausat $ | 2024–26: n · TP % · hard+blown · ausat $ |
|---|---|---|
| 0 (saath / koi nahi) | 1,234 · 3.2% · 4 · −6 | 1,467 · 18.2% · 7 · −5 |
| 1 | 638 · 5.5% · 4 · −13 | 743 · 18.6% · 6 · −21 |
| 2 | 332 · 4.5% · 0 · +7 | 368 · 17.1% · 3 · +1 |
| 3 | 142 · 6.3% · **0** · +6 | 187 · 17.6% · **0** · +13 |
| 4+ | 114 · 2.6% · **0** · +5 | 170 · 23.5% · **0** · +12 |
- **24 hard + blown basket: khilaaf streak 0 → 11, 1 → 10, 2 → 3, 3+ → 0.** Dono aadhe me same: 3+ din ki khilaaf daud ke baad shuru hui basket kabhi hard nahi hui, ausat plus. Hard basket wahan shuru hoti jahan daud abhi shuru hi hui (0–1 din) — yaani gold ki asli ek-taraf chaal basket ke khulne ke **baad** banti, pehle se dikhti nahi. B154 ka "lambi streak = khatra" GK ke liye ulta.
- **Shock (B146):** hard + blown me se sirf **1 / 24 (4.2%)** kisi shock din ke dauraan khuli (saari basket 0.9%); shuffle P50 0%, **P95 8.3%** → shock-hissa random se alag nahi. GK ke hard **dheemi ek-taraf chaal** se, ek-din jhatke se nahi → shock variant nahi chalaya (pehle se tay shart).
- **Weekend (B153 sasta roop):** hard + blown me **41.7% (10 / 24)** Shanivaar paar khuli, saari basket me sirf 3.5%. Par hard basket lambi chalti (median 46.6 ghante, max 416) → weekend-paar hona zyaadatar **umar** ki wajah se (B132), kaaran saabit nahi.

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD |
|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 | 3,566 / 3,772 | 2,092 / 2,781 |
| S1 L5+ gap 2× | 5,464 | 3,772 | 3,560 / 3,772 | 1,904 / 2,781 |
| S2 START mana | 5,344 | 3,772 | 3,450 / 3,772 | 1,894 / 2,781 |
| RAND gap 2× (3 seed) | 5,519 – 5,892 | 3,750 – 3,772 | — | — |
| RAND START mana (3 seed) | 5,138 – 5,446 | 2,781 – 3,772 | — | — |
- Exness par 0 hard; streak 3+ wali 25 basket ausat +$10–19 → inhe rokna sirf kamai ghataata.

## 6 saal (Dukascopy, $10k har saal alag)
| Variant | Kul net (apna) | Saal-DD | hard / blown | Kul net ($0.26) | Saal-DD ($0.26) |
|---|---|---|---|---|---|
| **v1.13** | **−30,876** | **11,286** | 19 / 3 | **−8,448** | 11,296 |
| S1 L5+ gap 2× | −38,520 | 11,827 | 20 / 5 | −8,330 | 11,294 |
| S2 START mana | −37,336 | 11,254 | 19 / 3 | −19,554 | 11,375 |
| RAND gap 2× | −21,572 / −30,134 / −31,146 | 11,274 – 11,523 | 17–19 | −8,547 … −11,445 | 11,303 – 11,322 |
| RAND START mana | −21,368 / −28,277 / −25,681 | 11,329 – 11,585 | 16–17 | −10,596 … −12,475 | 11,315 – 11,386 |
- S1 saal-wise (apna): 2021 −9,279 (v1.13 −3,985), 2024 −9,503 (−7,080), 2025 −21,908 (−22,331), 2026 +10,642 (+10,900).

## Faisla
- **B154 FAIL (S1 aur S2 dono).** Exness net kam ($5,464 / $5,344 vs $5,659), DD same; 6 saal apne spread par kul bura (−$38,520 / −$37,336 vs −$30,876), S1 ka saal-DD badha ($11,827), blown 3 → 5; random control S1 / S2 se behtar ya barabar. $0.26 par S1 −$8,330 (≈ v1.13, $118 farak = shor). Score ⭐ hi.
- **Naya saboot (kaam ka):** (1) khilaaf streak ≥ 3 par GK ki basket *sabse surakshit* bin (0 hard, 6 saal, dono aadhe) → "3 din girne ke baad BUY mat" jaisa niyam GK ke liye galat. (2) Hard basket shock-din se nahi (1 / 24, shuffle P95 ke andar) → B146 / B50 jaisa jhatka-gate GK ka DD nahi ghatayega. (3) Hard basket ki pehchaan basket **khulne ke baad** ki chaal me hai (B132 umar / B119 drawdown-daud), START se pehle ke din-kram me nahi — test 10 / 15 ke saath teesra saboot.
- **Matlab (v1.14):** START-side aur shock-side gate ki priority aur neeche. Agla sasta naap B153 ka asli roop: "Shukravaar 20:00 UTC par L ≥ 6 wali basket band" (weekend-khidki exit) + count-matched random-exit control — kyunki 10 / 24 hard weekend paar gayi; dhyan: basket kaatna pehle kamai kha gaya (B37 / test 12 FREE).
- Dhyan: D1 = UTC din (broker ka D1 alag ho sakta); Exness ke liye Dukascopy ka D1; M1 OHLC path; news filter nahi; Dukascopy ≠ Exness feed; Exness sirf 101 din.

---

# Test 18 — B153 weekend-khidki exit: "Shukravaar 20:00 UTC par L ≥ 6 wali basket band" + random-exit control + B158 column + B165 naap (26 Dec 2026, Lab v0.9.71)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 26 Dec 17:14 ko dobara li, md5 same `47b75359…` → **10 Aug 2026 20:26 → 19 Nov 2026 14:24 UTC** (naya data nahi; sirf CSV, `.json` nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04. Raw: `shield-result-b153.txt` (`node b153.mjs`, ~56 sec). Baseline pichhle test jaisa (6 saal −$30,876 / Exness $5,659 · DD $3,772) → naya `wx` option baseline nahi chhedta.
**Source:** Idea Bank B153 (Mijatović-Pistorius-Mata arXiv 2612.16306 — jhatka-khatra bachi kamai se bada ho to niklo) + test 17 ka naap (24 hard + blown me 10 Shanivaar paar khuli) + B158 (MR me stop = bounce bechna — isliye "kata phir TP chhua" column).
**Niyam (`b153.mjs`, test se pehle tay, koi optimize nahi):**
- **W1 (mukhya):** har Shukravaar (UTC) pehla bar ≥ 20:00 par jis side ka normal level ≥ 6 ho, wo poori side (deep samet) us bar ke OPEN par band (`WEXIT`). Baaki v1.13 same.
- **W2 (jaanch):** same, level ≥ 8 (sirf deep-bounce wali basket).
- **RANDOM control (B104):** har saal utne hi din jitne Shukravaar, par random Somvaar–Guruvaar 20:00 UTC par wahi W1 niyam; seed 1531 / 1532 / 1533.
- **B158 column:** W1 me kati basket ka v1.13 me (same side + same shuru samay) aakhri nateeja.
- **B165 naap:** v1.13 ki har ghante equity DD % — 13.5% paar ke episode (naya peak par reset).

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD | Kate |
|---|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 | 3,566 / 3,772 | 2,092 / 2,781 | — |
| W1 Fri L6+ | 5,659 | 3,772 | 3,566 / 3,772 | 2,092 / 2,781 | 0 (14 Shukravaar) |
| W2 Fri L8+ | 5,659 | 3,772 | same | same | 0 |
| RAND (3 seed) | 5,659 / 5,659 / 4,589 | 3,772 | — | — | 0 / 0 / 2 |
- Exness ke 101 din me kisi Shukravaar 20:00 par L6+ basket khuli hi nahi → W1 ka koi asar nahi (na achha, na bura).

## 6 saal (Dukascopy, $10k har saal alag)
| Variant | Kul net (apna) | Saal-DD | hard / blown | Kate (kul $) | Kul net ($0.26) | Saal-DD ($0.26) | hard ($0.26) |
|---|---|---|---|---|---|---|---|
| **v1.13** | **−30,876** | **11,286** | 19 / 3 | — | **−8,448** | 11,296 | 14 |
| W1 Fri L6+ | **−23,846** | 11,510 | **9 / 2** | 35 (−32,926) | **−6,591** | **11,131** | 7 |
| W2 Fri L8+ | −23,598 | 11,488 | 9 / 2 | 29 (−32,727) | −6,341 | 11,131 | 7 |
| RAND1 Mon–Thu L6+ | −45,254 | 11,661 | 16 / 4 | 26 | −19,631 | 11,296 | 12 |
| RAND2 | −30,630 | 11,383 | 12 / 2 | 30 | −11,721 | 11,296 | 11 |
| RAND3 | −32,399 | 11,191 | 12 / 2 | 35 | −16,094 | 11,275 | 11 |
- W1 saal-wise net (apna; v1.13 bracket me): 2021 −1,874 (−3,985) · 2022 +1,351 (+1,039) · 2023 −8,061 (−9,419) · **2024 −9,711 (−7,080, blown +1)** · 2025 −16,451 (−22,331) · 2026 +10,900 (same, 0 kate).
- W1 saal-wise max DD: 5,682 / 4,248 / 9,744 / **11,510** / 10,857 / 7,518 vs v1.13 8,514 / 5,673 / 11,129 / 10,425 / 11,286 / 7,518 → 6 me 4 saal kam, 2026 same, **2024 zyada** (isliye sabse bura saal-DD badha).

## B158 — kati basket ka v1.13 me kya hua? (6 saal apna spread, 33 / 35 match)
- v1.13 me wahi basket: **HARD 10 + BLOWN 1 = 11** · DEEP_TP 8 · NET+ 11 · NET− 3 → **19 / 33 (58%) baad me plus / TP chhu leti** ("bounce becha").
- Phir bhi paisa: kati 33 ka kul −$32,926 vs v1.13 me wahi basket −$41,160 → **+$8.2k bacha**, kyunki 11 hard / blown (−$4,000 har) ka bachaav 19 chhoti jeet (+$7 … +$37) se bada.
- v1.13 ke 24 hard + blown me se W1 ne 11 pakde (weekend paar wali zyaadatar).

## B165 naap — v1.13 equity DD ≥ 13.5% episode
2021 1 · 2022 1 · 2023 2 · 2024 2 · 2025 5 · 2026 4 = **15 (6 saal)**; Exness 101 din 2 (max 25.2%). Yuhara ki "3 se kam = test bekaar" shart paar → B165 restart test ka matlab banta.

## Faisla
- **B153 W1: ⭐⭐⭐ nahi (README shart poori nahi).** (1) Exness par asar shoonya (0 kate) → "Exness DD kam" saabit nahi; (2) 6 saal sabse bura saal-DD **$11,510 vs $11,286** (2024 me ek blown aa gaya); (3) net sudhaar +$7.0k (apna) / +$1.9k ($0.26) — test 9 ki ~$10k shor had se chhota.
- **Par ab tak ka sabse saaf "asli jaankari" wala saboot:** count-matched random Mon–Thu exit (same niyam, same ginti) 3 me se 3 baar W1 se bura (−$30.6k … −$45.3k; $0.26 par −$11.7k … −$19.6k) → W1 random ke ausat (−$36.1k) se **+$12.2k** behtar, hard 19 → 9 (random 12–16). Matlab "weekend se pehle gehri basket band" me kuch asli hai, sirf "kabhi bhi kaato" nahi. W2 (L8+) ≈ W1 → fayda deep-bounce wali basket se hi aata.
- **Score:** B153 ⭐ → **⭐⭐** (Lab me net + hard sudhra, random se behtar; DD shart aur Exness saboot baaki).
- **Agla (sujhaav):** W1 ko B165 restart / B14 floor ke saath nahi — pehle 2024 ka blown samjho (kat ke baad nayi basket kyun blown hui) aur Exness ka lamba data aane par W1 dobara. Dhyan: sirf 35 kate (6 saal) → chhota namoona; Shukravaar 20:00 ka bhaav M1 OPEN (asli spread weekend se pehle zyada hota — $0.26 run me bhi fayda tika); news filter nahi; Dukascopy ≠ Exness feed.

---

# Test 19 — B165 drawdown modulation + restart: "DD jitna gehra, lot utna chhota; had par rok ke chhote lot se dobara" + count-matched random lot-cut control + B173 ES-5% column (27 Dec 2026, Lab v0.9.77)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 27 Dec 17:15 ko dobara li, md5 same `47b75359…` → **10 Aug 2026 20:26 → 19 Nov 2026 14:24 UTC** (naya data nahi; sirf CSV, `.json` nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04. Raw: `shield-result-b165.txt` (`node b165.mjs`, ~105 sec). Baseline pichhle test jaisa (6 saal −$30,876 / Exness $5,659 · DD $3,772) → naya `dm` / `lsf` / `lsf5` option baseline nahi chhedta.
**Source:** Idea Bank B165 (Hsieh arXiv 2303.02613 — DD modulation + restart; Yuhara MQL5 786190 — "kab wapas" ka niyam keemat tay karta) + test 18 naap (v1.13 equity DD ≥ 13.5%: 6 saal 15 episode, Exness 2) + B173 (ES-5% scorecard column).
**Niyam (`b165.mjs`, test se pehle tay — IDEAS B165 line, 26 Dec; koi optimize nahi):** d = equity DD (peak se, har price point), d_max 15%, ε 1.5% (trigger d > 13.5%). Lot scalar s = base × (d_max − d) ÷ (1 − d) ÷ d_max (d = 0 par 1). Nayi basket par lock; L5+ / deep par min(lock, abhi ka s). Lot = max(0.01, round2(lot × s)).
- **D0** (B14 floor, restart nahi): trigger par naya START band jab tak d had ke neeche na aaye.
- **D1 (mukhya, Hsieh):** trigger par peak = abhi ki equity, base × 0.7; asli equity high paar → base 1.
- **D2** (Yuhara samay-wapsi): trigger par 7 din naya START nahi, phir restart (base × 0.7).
- **RANDOM control:** D1 ne har basket ko jo scalar diya (shuru + L5+ par sabse chhota) — wahi jode shuffle karke random basket ko (seed 1651 / 1652 / 1653) → same cut, samay DD se juda nahi.

## Exness 101 din, $10k
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD | ES-5% hafta |
|---|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 | 3,566 / 3,772 | 2,092 / 2,781 | +270 |
| D0 floor | 5,933 | 3,176 | 3,658 / 3,176 | 2,132 / 2,289 | +289 |
| **D1 restart** | **5,933** | **3,176** | **3,658 / 3,176** | **2,132 / 2,289** | +289 |
| D2 +7 din | 5,236 | 3,176 | 3,202 / 3,176 | 1,783 / 2,289 | +71 |
| RAND (3 seed) | 5,622 / 5,615 / 5,633 | 3,772 | ~3,530 / 3,661–3,772 | ~2,080 / 2,781 | +262–270 |
- Exness par D1: net +$274, DD −$596 (−16%), dono WF aadhe me net zyada + DD kam. Random cut (same ginti / maap) ≈ baseline → fayda "DD ke waqt" lot chhota karne se, sirf "kuch lot chhota" se nahi.

## 6 saal (Dukascopy, $10k har saal alag)
| Variant | Kul net (apna) | Saal-DD | hard / blown | Kul net ($0.26) | Saal-DD ($0.26) | hard ($0.26) |
|---|---|---|---|---|---|---|
| **v1.13** | **−30,876** | **11,286** | 19 / 3 | **−8,448** | 11,296 | 14 / 1 |
| D0 floor | −12,235 | 4,075 | 6 / 0 | −10,716 | 4,062 | 6 / 0 |
| **D1 restart** | **−10,639** | **9,016** | **9 / 0** | **−119** | **10,338** | 8 / 0 |
| D2 +7 din | −16,907 | 9,279 | 11 / 0 | −18,454 | 11,155 | 12 / 1 |
| RAND1 | −22,533 | 13,102 | 12 / 1 | −6,058 | 10,314 | 11 / 1 |
| RAND2 | −30,149 | 11,288 | 12 / 2 | **+13,232** | 5,754 | 6 / 0 |
| RAND3 | −21,634 | 13,215 | 12 / 1 | +2,119 | 10,578 | 6 / 1 |
- D1 saal-wise net (apna; v1.13 bracket me): 2021 −2,250 (−3,985) · 2022 +935 (+1,039) · 2023 −1,112 (−9,419) · 2024 +508 (−7,080) · 2025 −3,094 (−22,331) · **2026 −5,626 (+10,900)**.
- D1 saal-wise net ($0.26): 2021 −2,574 (−65) · **2022 −2,732 (+5,412)** · 2023 −768 (−4,363) · 2024 +1,439 (−2,200) · 2025 −6,159 (−12,592) · 2026 +10,675 (+5,360).
- Aadhe: apna 2021–23 −2,427 vs −12,365, 2024–26 −8,212 vs −18,511 (dono behtar); $0.26 2021–23 **−6,074 vs +984 (kharab)**, 2024–26 +5,955 vs −9,432.
- D0 har saal DD ~$4,000 par ruk jaata (trigger ke baad saal bhar band, khuli basket hard tak) → 2026 −3,513 vs +10,900, $0.26 kul −10,716 (baseline se kharab). D2: apna −16.9k, $0.26 −18.5k → kharab.

## B173 ES-5% column (sabse bure 5% ka ausat)
| | Basket ES-5% (sabse bura saal) | Hafta ES-5% (sabse bura saal) |
|---|---|---|
| v1.13 apna / $0.26 | −669 / −476 | −4,120 / −5,166 |
| D1 apna / $0.26 | −340 / −350 | −3,865 / −3,800 |
| RAND apna / $0.26 | −503…−585 / −427…−515 | −3,875…−3,912 / −2,610…−4,937 |

## Faisla
- **B165 D1: ⭐⭐⭐ (README shart: Lab me DD kam + net kam nahi — teeno set me).** Exness DD $3,176 vs $3,772 + net $5,933 vs $5,659 (WF-1 / WF-2 dono behtar); 6 saal apna: saal-DD $9,016 vs $11,286, net +$20.2k, blown 3 → 0, hard 19 → 9, random ausat (−$24.8k) se **+$14.2k** (test 9 shor had ~$10k paar); $0.26: saal-DD $10,338 vs $11,296, net +$8.3k.
- **⭐⭐⭐⭐ nahi:** (1) $0.26 par random control ka ausat (+$3.1k) D1 (−$0.1k) se behtar, aur RAND2 ka saal-DD $5,754 — yahan "DD-time cut" random cut se saaf behtar nahi; (2) $0.26 2021–23 aadha baseline se kharab (−$6.1k vs +$1.0k; 2022 shaant saal me restart ne nuksaan kiya); (3) apne spread par 2026 (GK ka sabse achha saal) −$5.6k vs +$10.9k — chhota lot = recovery dheemi (B14 chetavni sach).
- **Bacha khatra:** D1 me bhi $4,000 hard basket aati hai (worst −$4,011…−$4,092); saal-DD $9–10k = $10k account ka 80–90% → ye account-bachaav nahi, sirf poonch thodi patli. Restart bahut baar (6 saal 145 apna / 155 $0.26; 2025 me 62–103) — ε / d_max par number tike hain, 1 hi setting aazmayi (koi optimize nahi, par pathaar map bhi nahi).
- **Agla (sujhaav):** (a) D1 ka pathaar map (d_max 12 / 15 / 18%, cut 0.6 / 0.7 / 0.8) — padosi setting par bhi same disha ho tabhi bharosa; (b) random control 10 seed (abhi 3 — $0.26 par phailaav bahut); (c) Exness lamba data aane par D1 dobara.

---

# Test 20 — B165 D1 ko pakka karna: pathaar map (9 setting) + 10-seed random control + D1 + W1 (B153) jod + B176 skew-ruin card + B179 run-on card (28 Dec 2026, Lab v0.9.80)

**Data:** (1) Exness — INVESTOR-ID `data/m1/XAUUSDm_M1.csv.gz` 28 Dec 17:15 IST ko dobara li, md5 same `47b75359…` → **10 Aug 2026 20:26 → 19 Nov 2026 14:24 UTC** (naya data nahi; sirf CSV, `.json` nahi). (2) Dukascopy XAUUSD M1 2021-01-03 → 2026-12-04. Raw: `shield-result-b165p.txt` (`node b165p.mjs`, ~245 sec). Baseline pichhle test jaisa (6 saal −$30,876 / Exness $5,659 · DD $3,772). Engine (`shield.mjs`) me koi badlaav nahi.
**Source:** Idea Bank B165 (Hsieh arXiv 2303.02613) + test 19 ka "agla" (pathaar map + 10 seed) + B153 (test 18 W1) + B176 (Whelan skew-ruin) + B179 (Vu run-on).
**Niyam (`b165p.mjs` header me, run se pehle tay; koi optimize nahi):**
- Pathaar: D1 'now', ε 1.5% same; d_max {12, 15, 18}% × cut {0.6, 0.7, 0.8}. Cell PASS = Exness (DD < v1.13 + net ≥ v1.13) + 6 saal apna (saal-DD < v1.13 + net ≥ v1.13) + 6 saal $0.26 (same). **Mazboot = 9 me se ≥ 7.**
- Random 10 seed (1661–1670): beech wale D1 ke scalar shuffle. PASS = dono spread me D1 net > random ausat + saal-DD ≤ random median, apne spread me ≥ 8 / 10 seed se behtar.
- ⭐⭐⭐⭐ = pathaar mazboot + random pass + Exness WF dono + 2024–26 dono spread behtar.
- D1 + W1: B153 ⭐⭐⭐ = combo v1.13 ke khilaaf teeno set paas **aur** D1 se bura nahi (dono spread: net ≥ D1, saal-DD ≤ D1).

## Exness 101 din, $10k (cut ka asar shoonya — 101 din me base 1 par hi wapas)
| Variant | Net $ | Max DD $ | WF-1 net / DD | WF-2 net / DD | Restart |
|---|---|---|---|---|---|
| **v1.13** | **5,659** | 3,772 | 3,566 / 3,772 | 2,092 / 2,781 | — |
| D1 dm12 (c 0.6 / 0.7 / 0.8) | 5,098 | 3,022 | 3,069 / 3,022 | 2,188 / 2,237 | 13 |
| **D1 dm15 (c 0.6 / 0.7 / 0.8)** | **5,933** | **3,176** | 3,658 / 3,176 | 2,132 / 2,289 | 6 |
| D1 dm18 (c 0.6 / 0.7 / 0.8) | 5,474 | 3,493 | 3,398 / 3,493 | 2,399 / 709 | 5 |
| D1 + W1 | 5,933 | 3,176 | same D1 | same D1 | 6 (0 kate) |
| RAND 10 seed | 5,609 – 5,639 | 3,661 – 3,772 | ~3,530 | ~2,075 / 2,781 | — |
- dm12 me DD sabse kam (−20%) par net −10%; dm18 net −3% → **Exness par sirf dm15 PASS** (net shart).

## 6 saal (Dukascopy, $10k har saal alag)
| Variant | Net apna | Saal-DD apna | hard / blown | Net $0.26 | Saal-DD $0.26 | hard ($0.26) | Cell |
|---|---|---|---|---|---|---|---|
| **v1.13** | **−30,876** | **11,286** | 19 / 3 | **−8,448** | **11,296** | 14 | — |
| dm12 c0.6 | −9,232 | 9,387 | 9 / 0 | +7,669 | 10,365 | 7 | Exness ✗ |
| dm12 c0.7 | −9,198 | 9,380 | 9 / 0 | +7,696 | 10,375 | 7 | Exness ✗ |
| dm12 c0.8 | −5,904 | 9,093 | 9 / 0 | +7,301 | 10,604 | 7 | Exness ✗ |
| dm15 c0.6 | −10,807 | 9,036 | 9 / 0 | +2,093 | 10,351 | 8 | **PASS** |
| **dm15 c0.7 (test 19)** | **−10,639** | **9,016** | 9 / 0 | **−119** | **10,338** | 8 | **PASS** |
| dm15 c0.8 | **+9,076** | 9,031 | 7 / 0 | +507 | 10,324 | 9 | **PASS** |
| dm18 c0.6 | −7,206 | 9,092 | 9 / 0 | +7,946 | 10,362 | 7 | Exness ✗ |
| dm18 c0.7 | −6,817 | 9,084 | 9 / 0 | +8,166 | 10,341 | 7 | Exness ✗ |
| dm18 c0.8 | −11,876 | 9,206 | 10 / 0 | +158 | **11,307** | 9 (blown 1) | Exness ✗ + $0.26 DD ✗ |
| **D1 + W1** | −17,129 | **8,836** | **4 / 0** | +2,415 | **7,624** | **1** | (neeche) |
| RAND 10 seed | −8,034 … −24,905 (ausat −18,739) | 9,748 … 13,381 (median 10,572) | 9–12 / 0–2 | −8,779 … +6,212 (ausat −3,221) | 7,865 … 11,867 (median 10,366) | 8–10 | — |
- **Pathaar: 3 / 9 PASS** (sirf dm15) → pehle-se-tay "≥ 7" shart **FAIL**. Par sirf 6 saal dekho to 9 me se 8 cell dono spread me v1.13 se behtar (saal-DD $9.1–9.4k apna, $10.3–10.6k $0.26) — fail Exness net ki wajah se.
- **Naazukta:** dm15 c0.7 → c0.8 par apna net −$10,639 → **+$9,076** ($19.7k jhoola, lagbhag sab 2026 ka: −5,626 → +12,308) — ek setting ka chhota farak bada nateeja = net number par bharosa kam, DD number sthir ($9.0k).
- **Random (10 seed): PASS** — apna D1 −$10,639 vs ausat −$18,739 (+$8.1k), 9 / 10 seed se behtar (s1670 −$8,034 behtar), saal-DD $9,016 vs median $10,572; $0.26 D1 −$119 vs ausat −$3,221 (+$3.1k), saal-DD $10,338 vs median $10,366 (bas barabar). Test 19 ke 3 seed me $0.26 par random aage tha — 10 seed par D1 thoda aage.
- 2024–26 aadha: apna −$8,212 vs −$18,511, $0.26 +$5,955 vs −$9,432 → dono behtar. 2021–23 $0.26: −$6,074 vs +$984 → abhi bhi bura (2022 −$2,732 vs +$5,412).

## D1 + W1 (B153 jod)
- v1.13 ke khilaaf teeno set paas (Exness = D1; apna saal-DD $8,836 / net −$17,129; $0.26 saal-DD **$7,624** / net +$2,415). **Ab tak ke sab test me sabse kam saal-DD** ($0.26) aur hard 19 → 4 (apna), 14 → 1 ($0.26).
- **Par D1 se tulna:** apna net −$17,129 vs D1 −$10,639 (**−$6.5k bura**; 2023 −5,010 vs −1,112, 2025 −7,454 vs −3,094) → pehle-se-tay shart (D1 se bura nahi) **FAIL** → B153 ⭐⭐ hi. $0.26 par saaf behtar (+$2.5k net, DD −26%).

## B176 skew-ruin card (6 saal saari basket, i.i.d. maan ke)
| | p (jeet basket) | W ausat jeet | K (haar ÷ jeet) | μ (÷ W) | Bootstrap ruin ($10k → $6k pehle ya $20k pehle) |
|---|---|---|---|---|---|
| v1.13 apna / $0.26 | 0.814 / 0.823 | $12 / $11 | 7.0 / 5.4 | −0.49 / −0.14 | **94.7% / 78.4%** |
| D1 apna / $0.26 | 0.796 / 0.812 | $10 / $11 | 4.9 / 4.0 | −0.21 / **+0.06** | **83.5% / 57.5%** |
| D1 + W1 apna / $0.26 | 0.775 / 0.792 | $10 / $10 | 5.0 / 3.6 | −0.36 / +0.05 | 99.5% / 54.6% |
- Whelan ka sabak sach: D1 me jeet % **kam** (81 → 80%) phir bhi K 7.0 → 4.9 se ruin 95 → 84% (apna). Win % se GK achha nahi dikhta — K aur μ dikhate. Do-nateeja Markov (stake = W) me μ < 0 par ruin 100%, $0.26 D1 (μ +0.06) par 1.5% — K ko poora number maan ke, mota; bootstrap zyada sachcha.
- Dhyan: basket i.i.d. maani (asal me trend me saath haarti → ruin zyada); D1 ke basket alag lot par, mila ke kheencha.

## B179 run-on card (basket ka aakhri level se)
| | L5 tak pahunchi | run-on L5 → L8 | ES-aage @ L5 (MAE, bure 5%) | ES @ L8 | hard / blown @ L8 |
|---|---|---|---|---|---|
| v1.13 apna / $0.26 | 1,636 / 1,588 | 33.4% / 30.2% | −$2,226 / −$1,887 | −$3,871 / −$3,711 | 4.0% / 3.1% |
| D1 apna / $0.26 | 1,251 / 1,351 | 40.5% / 35.5% | −$1,878 / −$1,616 | −$3,063 / −$2,882 | 1.8% / 1.7% |
| D1 + W1 apna / $0.26 | 1,649 / 1,646 | 41.5% / 35.1% | −$1,286 / −$1,170 | −$2,094 / −$1,935 | 0.6% / 0.2% |
- GK me L5 ki basket ka ~1 / 3 L8 (deep bounce) tak jaata — Vu ke gold grid (29–49%) jaisa hi. L8 ke baad level nahi (max L8) → L8 run-on 0 (naap nahi banta). D1 me run-on % **badha** (chhote lot par gap same, basket der tak khuli) par $ tail ghati — fayda lot se, "gehra na jaana" se nahi.

## Faisla
- **B165 D1: ⭐⭐⭐ hi (⭐⭐⭐⭐ NAHI).** Random 10 seed PASS + WF + 2024–26 paas, **par pathaar 3 / 9** (pehle-se-tay ≥ 7): d_max 12% / 18% Exness ke 101 din me net 3–10% kam. 6 saal me padosi bhi behtar (8 / 9) — DD-side ka fayda tika hai, net-side naazuk (c0.7 → c0.8 par $19.7k jhoola).
- **B153 W1 (D1 ke saath): ⭐⭐ hi.** Sabse kam saal-DD ($7,624 @ $0.26) aur hard 19 → 4, par apne spread par D1 se −$6.5k.
- **B176 / B179:** card bane (process) — scorecard me "bootstrap ruin %" aur "ES @ L5 / L8" column; D1 dono me v1.13 se behtar.
- **Bacha khatra:** saal-DD ab bhi $9k ($10k ka ~90%) — account-bachaav nahi; Exness sirf 101 din (19 Nov ke baad naya data nahi); i.i.d. ruin mota.
- **Agla (sujhaav):** README ke "3 idea ⭐⭐⭐" ke liye doosra-teesra idea chahiye — D1 + W1 ki apne-spread kami (2023 / 2025) kholo; B180 rectangle / B181 Asia kinara structure naap; Exness lamba data aane par d_max pathaar dobara (Exness net shart sirf 101 din par tiki).

# Test 21 — B188 TD REI (DeMark) H4 "zone-duration" freeze: lamba oversold / overbought = taakat → us ke khilaaf basket ka L5+ ruko + count-matched random (samay-khiska) mask + D1 ke upar jod + B191 fold-rate column (29 Dec 2026, Lab v0.9.90)

**Niyam (test se pehle, `b188.mjs` header; ek hi set, koi optimize nahi):** H4 (UTC) REI N 8 (DeMark overlap shart ka aam roop), zone ±60, duration 6 band bar. BUY basket ka level ≥ 5 aur REI 6+ band bar se −60 ke neeche → BUY ka naya level / deep nahi (SELL ulta, +60). Sirf pichhla band H4 bar (lookahead nahi). H1 = doosri jaanch. Random = wahi H4 mask TF-bar index par gol khiska (K/4 … 3K/4, 5 seed 1881–1885; pehle run me seed ka rng garam nahi tha → paanchon offset same aaye, theek karke dobara chalaya — neeche wahi doosra run). PASS (⭐⭐⭐) = Exness + 6 saal apna + $0.26 teeno me DD kam AUR net kam nahi + apne spread me random ausat se zyada net aur saal-DD ≤ random median.

**Data:** Exness XAUUSDm M1 INVESTOR-ID se 29 Dec 17:14 IST ko dobara li (sirf CSV), md5 same → **10 Aug 2026 20:26 → 19 Nov 2026 14:24 UTC** (naya data nahi). Dukascopy 2021-01-03 → 2026-12-04. Raw: `shield-result-b188.txt`.

## Exness 101 din, $10k
| Variant | Net | Max DD | WF-1 net / DD | WF-2 net / DD | L5+ freeze samay |
|---|---|---|---|---|---|
| v1.13 | $5,659 | $3,772 | 3,566 / 3,772 | 2,092 / 2,781 | — |
| REI-H4 | $5,729 | $3,772 | 3,566 / 3,772 | 2,162 / 2,781 | 5.9% |
| REI-H1 | $5,661 | $3,772 | 3,566 / 3,772 | 2,095 / 2,781 | 0.1% |
| D1 (B165) | $5,933 | $3,176 | 3,658 / 3,176 | 2,132 / 2,289 | — |
| D1 + REI-H4 | $6,012 | $3,176 | 3,658 / 3,176 | 2,212 / 2,289 | 5.8% |
| Random 5 seed | $5,624 – 5,804 | $3,772 | — | — | 0 – 10.2% |

## 6 saal (Dukascopy, $10k har saal alag)
| Variant | Apna spread kul net | Sabse bura saal-DD | hard / blown | $0.26 kul net | $0.26 saal-DD |
|---|---|---|---|---|---|
| v1.13 | −$30,876 | $11,286 | 19 / 3 | −$8,448 | $11,296 |
| REI-H4 | −$30,461 | $11,286 | 19 / 3 | −$8,344 | $11,296 |
| REI-H1 | −$26,158 | **$11,799** | 18 / 2 | −$4,478 | $11,296 |
| Random ausat (5 seed) | −$29,928 (median saal-DD $11,286) | | | −$8,341 (median $11,296) | |
| D1 (B165) | −$10,639 | $9,016 | 9 / 0 | −$119 | $10,338 |
| D1 + REI-H4 | −$11,671 | $8,993 | 9 / 0 | −$47 | $10,339 |

- REI-H1 ka fayda lagbhag sirf 2025 (−$17,412 vs −$22,331), par 2025 ka saal-DD $11,799 vs $11,286 (bura); 2021 −$4,194 vs −$3,985.
- D1 + REI-H4: 2026 apna −$6,664 vs D1 −$5,626 (saal-DD $7,200 vs $6,792) — D1 ke upar bhi kuch nahi jodta.
- B191 fold-rate (UTC quarter, v1.13 se zyada basket P/L): REI-H4 apna 2 / 8 badle quarter jeeta, $0.26 2 / 7; random 3 / 3 … 5 / 9 — REI random se kam.

## Naap
- **Zone bahut kam:** 6 saal me zone shuru 60 baar (upar 39, neeche 21); v1.13 ki 1,636 L5 basket me sirf **14** (0.9%) L5 par khilaaf zone me thi — unme L8+ 21.4% / hard 0% / TP 35.7% / ausat +$34 vs baaki 1,622: L8+ 33.5% / hard 1.4% / TP 23.1% / ausat −$33. Yaani jo thodi basket zone me khuli wo **behtar** nikli (ulta — par n 14, kuch saabit nahi). v1.13 ki saari hard / blown basket (19 hard + 3 blown) me ek bhi L5 par zone me nahi thi.
- **Disha:** zone shuru (6th bar) ke baad agle 4 H4 bar me usi disha chaal: upar 21 / 39 (53.8%), neeche 14 / 21 (66.7%); saal-wise aam 4-bar upar % 48.9–58.2. Neeche ka 66.7% chhota sample, random control ke bina saboot nahi.

## Faisla
**B188 FAIL** — REI-H4 freeze se max DD kahin nahi ghata (Exness $3,772, 6 saal $11,286 dono same), net ka farak random samay-khiska mask jitna (apna −$30,461 vs random ausat −$29,928 → random se bhi peeche). H1 roop ne 2025 ka net sudhara par saal-DD badhaya. D1 ke upar bhi jodne layak nahi (apna −$1,032). Wajah: gold H4 par "6+ bar ±60" zone itna kam (L5 basket ka 0.9%) ki hard basket ke raaste me aata hi nahi — hard basket aksar REI zone bane bina gehri hoti (test 10 / 15 / 17 jaisi seekh: dheemi lagaataar chaal, ek jhatke wala oscillator nahi pakadta). B188 ⭐ hi (Lab FAIL). Plan 1 Lab-saabit ⭐⭐⭐ ab bhi 1 (B165 D1).

# Test 22 — B192 / B51 CSCV PBO: B165 D1 ke 9 pathaar cell + v1.13 ki imaandari + B193 zetaStar / SRline + B71 uwDays / uwShufP + B191 foldQ (30 Dec 2026, Lab v0.9.95)

**Script:** `b192.mjs` (niyam header me, run se pehle tay), raw `shield-result-b192.txt`. **Koi naya trading niyam nahi** — sirf naap. Engine me ek naap-hook `eqDay` (har UTC din ke aakhri ghante ka cum P/L, khula float samet); niyam par asar nahi (Exness v1.13 $5,659 / DD $3,772 same, saare `tests/*.test.js` PASS).

**Data:** Exness gold M1 INVESTOR-ID se 30 Dec 17:14 IST ko dobara li (sirf CSV, `.json` nahi), md5 same → **10 Aug 2026 20:26 → 19 Nov 2026 14:24 UTC** (naya data nahi). Dukascopy 2021 → 4 Dec 2026 (har saal $10k alag), din 1,843.

**Imaandari note:** pehla run din-wise P/L ko basket-close (realized) se bana raha tha — Exness par float DD chhup gaya (uwDays 0). Isliye 6 saal ke nateeje dekhe **bina** MTM (`eqDay`) par badla aur barabar-rank ko mid-rank kiya (Exness par 3-3 cell bilkul same the). Upar ke saare number MTM run ke.

## CSCV PBO (S = 16 block, 12,870 jode; metric din-wise Sharpe)
| Data | PBO | P(IS-best OOS me v1.13 se peeche) | median logit | sirf 9 D1 cell ka PBO |
|---|---|---|---|---|
| Exness 88 din | 0.078 | 0.064 | 1.50 | 0.176 |
| 6 saal apna spread | **0.108** | 0.079 | 2.30 | 0.123 |
| 6 saal $0.26 | **0.734** | 0.370 | −1.50 | 0.777 |

- Doosre metric / block bhi same disha: apna S16 net 0.106, S8 Sharpe 0.257; $0.26 S16 net 0.740, S8 Sharpe 0.829.
- Apne spread me IS-best lagbhag hamesha `dm15 c0.8` (11,146 / 12,870) — wahi cell jiska 6 saal net +$9,076 (test 20 ka "naazuk net"). $0.26 par IS-best har jode me badalta (v1.13 khud 1,401 baar) → koi cell tika nahi.

## B193 ζ* + SRline (din-wise MTM; bootstrap 1,000 P5–P95)
| | apna: ζ* | apna: SR saalana | apna: SRline | $0.26: ζ* | $0.26: SRline |
|---|---|---|---|---|---|
| v1.13 | −0.77 (−1.11…−0.41) | −0.63 | −1.15 | −0.50 | −0.65 |
| D1 dm15 c0.7 | −0.51 (−0.85…−0.19) | −0.28 | −0.75 | −0.49 | −0.46 |
| D1 9 cell range | −0.26 … −0.58 | −0.32 … +0.25 | −0.80 … −0.14 | −0.29 … −0.49 | −0.46 … −0.14 |

- 9 / 9 cell dono spread me ζ* v1.13 se kam manfi (ya barabar) aur SRline upar → pehle-se-tay padhaai: **"poonch ke hisaab se behtar"** (sirf net nahi). Par har variant ka SRline ab bhi **manfi** — GK rekha (SR ≈ 1/3 − ζ*/4) ke neeche: kamai poonch-khatre ke kiraye se bhi kam.
- Aam skew (din-wise) v1.13 −5.07 / −6.01 — moment-skew bahut bada (B190 chetavni); ζ* se tulna saaf.

## B71 (6 saal, MTM / basket-kram)
| | apna uwDays | apna basket-kram DD / uwShufP | $0.26 uwDays | $0.26 DD / uwShufP |
|---|---|---|---|---|
| v1.13 | 1,731 / 1,843 | $46,998 / **0.011** | 1,045 | $28,009 / **0.035** |
| D1 dm15 c0.7 | 1,271 | $10,932 / 0.965 | 1,731 | $12,546 / 0.338 |

- v1.13 ka basket-kram DD 2,000 shuffle me se sirf 1.1% / 3.5% me utna bada → nuksaan **jhund me** aate (daur), kismat ka kram nahi. D1 ke baad kram shuffle jaisa (p 0.97 / 0.34) → D1 ka asli kaam = jhund todna (chhote lot se haar ki lagaataar kadi chhoti).
- **foldQ (B191):** D1 cell 11–13 / 24 quarter (apna), 10–11 / 24 ($0.26) — kul fayda kuch bade bachaav se, zyaadatar quarter barabar / thode peeche.

## Faisla
- **Apna spread: PBO 0.108 < 0.2 → pathaar ka chunaav imaandar** (D1 parivaar OOS me v1.13 se sirf 7.9% jode me peeche).
- **$0.26: PBO 0.734 > 0.5 → "achha daur"**: cell ka chunaav OOS me median se neeche; IS-best 37% jode me v1.13 se bhi peeche. Pehle-se-tay shart "PBO < 0.2 **dono** spread" → **FAIL**.
- Isliye **B165 ⭐⭐⭐ hi** (⭐⭐⭐⭐ nahi — test 20 ka Exness pathaar 3 / 9 bhi abhi FAIL). B192 process naap ho gaya. B193 card: D1 = kam manfi poonch (asli sudhaar ka saboot), par GK abhi bhi poonch ke hisaab se ghaate ka sauda. B71: v1.13 ka DD jhund se — D1 jhund todta.
- Agla imaandar kadam: D1 ka cell **pehle se fix** (dm15 c0.7, test 19) — naya Exness data aane par sirf usi cell ka forward naap; "best cell" dobara mat chuno.

# Test 23 — B202 "bar ka raasta" pathaar: v1.13 vs B165 D1 har intrabar raaste par (31 Dec 2026, Lab v0.9.96)

**Script:** `b202.mjs` (niyam header me, run se pehle tay), raw `shield-result-b202.txt`. **Koi naya trading niyam nahi.** Engine me `path` option (`barPath()`): `auto` (purana default — close ki disha se bull O-L-H-C / bear O-H-L-C; Exness v1.13 $5,659 / DD $3,772 same, saare `tests/*.test.js` PASS), `ohlc`, `olhc`, `mc` (MultiCharts: Open High ke paas → O-H-L-C), `adv` (bar ke open par jis basket ka |floating| bada uske khilaaf extreme pehle), `bb` (random kram, P(High pehle) = L-pehle raaste ki lambai ÷ jod; 20 seed 2101–2120). Har raaste par v1.13 aur D1 (dmax 15%, eps 1.5%, cut 0.7) dono usi raaste par.

**Data:** Exness gold M1 INVESTOR-ID se 31 Dec 17:14 IST ko dobara li (sirf CSV, `.json` nahi), md5 same → **10 Aug 2026 20:26 → 19 Nov 2026 14:24 UTC** (naya data nahi). Dukascopy 2021 → 4 Dec 2026 (har saal $10k alag).

**Pehle se tay shart:** raaste ka PASS = Exness D1 max DD < v1.13 AUR net ≥ v1.13, AUR 6 saal apna spread D1 sabse bura saal-DD < v1.13 AUR net ≥ v1.13. Kul 6 (auto / ohlc / olhc / mc / adv / bb; bb = 20 me ≥ 16) me ≥ 5 → "raasta-pakka", warna "raasta-naazuk".

## Nateeja — **RAASTA-NAAZUK (3 / 6)**
| Raasta | Exness v1.13 net / DD | Exness D1 net / DD | 6 saal apna v1.13 net / saal-DD / hard | 6 saal apna D1 | $0.26 v1.13 → D1 net | PASS |
|---|---|---|---|---|---|---|
| auto (purana) | $5,659 / $3,772 | $5,933 / $3,176 | −$30,876 / $11,286 / 19 | −$10,639 / $9,016 / 9 | −$8,448 → −$119 | ✅ |
| ohlc | $2,361 / $4,211 | $1,817 / $4,194 | −$73,799 / $14,227 / 30 | −$22,829 / $10,695 / 12 | −$45,848 → −$12,988 | ❌ (Exness net) |
| olhc | $2,690 / $4,615 | $6,567 / $3,543 | −$56,285 / $11,809 / 24 | −$14,898 / $11,694 / 11 | −$28,356 → −$15,024 | ✅ |
| mc | $5,697 / $3,771 | $5,957 / $3,175 | −$28,805 / $11,328 / 19 | −$15,445 / $10,640 / 10 | −$12,010 → **+$7,577** | ✅ |
| adv | $2,721 / $4,493 | $6,639 / $3,655 | −$77,296 / $12,451 / 29 | −$29,238 / **$14,150** / 14 | −$32,689 → −$21,112 | ❌ (saal-DD) |
| bb 20 seed (median) | $6,025 / $3,924 | $5,733 / $3,585 | −$45,198 | −$23,355 | −$19,632 → −$15,340 | ❌ (4 / 20 PASS) |

**25 raaste (5 + 20 bb) par D1 vs v1.13 ginti:** Exness DD kam 24 / 25, **Exness net kam nahi sirf 10 / 25**; 6 saal apna net behtar 24 / 25, saal-DD kam 20 / 25, hard kam 25 / 25; $0.26 net behtar 18 / 25, saal-DD kam 23 / 25. bb me 16 seed ka FAIL zyadatar Exness net (D1 $100–$800 kam) se; 2102 / 2105 / 2106 / 2118 me 6 saal saal-DD bhi bada (D1 2026 akela −$19.9k … −$26.9k).

**Ghatna kahan:** Exness M1 bar me 94.3% ki range ≥ $0.80 (gap), aur fill + close ghatna ka 98–99.6% aise bar me; Dukascopy 6 saal me 31.1% bar, ghatna ka 63–71%. Yaani Exness 101 din ka har nateeja lagbhag poora intrabar kram par tika.

## Seekh
1. **Purana `auto` raasta v1.13 ke liye sabse meherbaan raaston me se:** 6 saal v1.13 −$30,876 (auto) vs bb median −$45,198, ohlc −$73,799, adv −$77,296; Exness 25 me se 6 raaste par v1.13 net < $2,400 aur ek hard basket. Test 1–22 ke saare v1.13 / variant number isi ek raaste ke the → GK ka asli nateeja upar dikhe se kharab ho sakta (asli tick data ke bina pakka nahi).
2. **D1 ka "6 saal nuksaan aadha" lagbhag har raaste par tika** (24 / 25 net, 25 / 25 hard kam) — ye B165 ka mazboot hissa. **Kamzor hissa:** Exness 101 din par "net kam nahi" sirf 10 / 25, aur kuch raaston par saal-DD bada.
3. Pehle se tay shart → **B165 ⭐⭐⭐ par "raasta-naazuk" jhanda**; "BANA SAKTE HAIN" ki ginti me tabhi jab Exness real-tick khidki par bhi tike (B202 Dhyan c). ⭐⭐⭐⭐ nahi (test 20 / 22 pehle se).
4. Aage ke har Shield test me kam se kam {auto, ohlc, olhc, mc, adv} + bb 10 seed — ek raaste ka FAIL / PASS ab akela faisla nahi.

# Test 24 — B205 "mahine ka reset-farsh" (Elder 6% + Nielsen periodic-reset Kelly): M1 lot + band, M2 sirf band — v1.13 / B165 D1 / count-matched random, 15 raaste (1 Jan 2027, Lab v0.9.97)

**Script:** `b205.mjs` (niyam header me, run se pehle alag commit `7369736`), raw `shield-result-b205.txt`. Engine me naya `mr` hook (`mr: null` par purane number same — Exness v1.13 $5,659 / DD $3,772, saare `tests/*.test.js` PASS).

**Niyam (pehle se tay, IDEAS B205):** har UTC mahine ke pehle bar ke OPEN par farsh F = equity × (1 − 6%) (c ek hi maan, optimize nahi); equity ≤ F → mahine ke ant tak naya START band (khuli basket ka TP / hard / NET / level chalu). **M1** = lot × s, s = clamp((1 − F / equity) ÷ c, 0, 1), basket shuru par lock, L5+ / deep par min(lock, abhi) + band. **M2** = sirf band. Random (5 fixed raaste × 3 seed): M2 ki har band-khidki jitne din kisi random mahine ke aakhri din; M1R = wahi + M1 ke scalar shuffle. Raaste: auto / ohlc / olhc / mc / adv + bb 10 seed. Naya column: sabse bura UTC mahina (din-wise MTM).

**Data:** Exness gold M1 INVESTOR-ID se 1 Jan 17:14 IST ko dobara li (sirf CSV, `.json` nahi), md5 same → **10 Aug 2026 20:26 → 19 Nov 2026 14:24 UTC** (naya data nahi). Dukascopy 2021 → 4 Dec 2026 (har saal $10k alag).

**PASS shart (raasta):** Exness X DD < v1.13 AUR net ≥ v1.13, AUR 6 saal apna saal-DD < v1.13 AUR net ≥ v1.13, AUR sabse bura mahina kam bura. ⭐⭐⭐ = 6 me ≥ 4 raaste (bb = 10 me ≥ 8) AUR random se behtar ≥ 3 / 5.

## Nateeja — **M1 FAIL, M2 FAIL (dono 0 / 6 raaste — har raaste par Exness net shart toota)**
| Raasta | Exness v1.13 net / DD | M1 | M2 | D1 | 6 saal apna v1.13 net / saal-DD / hard / bura mahina | M1 | M2 | D1 |
|---|---|---|---|---|---|---|---|---|
| auto | $5,659 / $3,772 | $3,961 / $3,772 | $4,454 / $3,772 | $5,933 / $3,176 | −$30,876 / $11,286 / 19 / −$3,938 | −$9,172 / $8,095 / 8 / −$3,878 | −$28,640 / $11,974 / 12 / −$4,025 | −$10,639 / $9,016 / 9 / −$3,878 |
| ohlc | $2,361 / $4,211 | −$321 / $4,110 | −$229 / $4,110 | $1,817 / $4,194 | −$73,799 / $14,227 / 30 / −$10,912 | −$25,719 / $10,450 / 11 / −$3,992 | −$23,036 / $10,600 / 10 / −$4,057 | −$22,829 / $10,695 / 12 / −$6,380 |
| olhc | $2,690 / $4,615 | $1,826 / $3,100 | $1,366 / $1,917 | $6,567 / $3,543 | −$56,285 / $11,809 / 24 / −$7,896 | −$25,311 / $10,315 / 10 / −$4,417 | −$35,401 / $11,252 / 12 / −$4,101 | −$14,898 / $11,694 / 11 / −$4,332 |
| mc | $5,697 / $3,771 | $3,857 / $3,771 | $4,217 / $3,771 | $5,957 / $3,175 | −$28,805 / $11,328 / 19 / −$7,294 | −$7,449 / $9,534 / 8 / −$3,942 | −$29,201 / $11,311 / 12 / −$4,025 | −$15,445 / $10,640 / 10 / −$5,550 |
| adv | $2,721 / $4,493 | $1,860 / $1,083 | $1,688 / $1,117 | $6,639 / $3,655 | −$77,296 / $12,451 / 29 / −$10,387 | −$15,830 / $11,493 / 10 / −$3,932 | −$24,689 / $11,163 / 10 / −$4,066 | −$29,238 / $14,150 / 14 / −$7,730 |
| bb 10 seed (median) | $6,028 | $4,664 | $3,143 | $5,733 | −$48,437 / $12,603 / — / −$7,813 | −$19,992 / $10,650 / — / −$4,024 | −$28,159 / $11,653 / — / −$4,032 | −$25,686 / $11,844 / — / −$7,174 |

**15 raaste ginti (vs v1.13):** M1 — Exness net kam nahi **0 / 15** (median 68% of v1.13), Exness DD kam 5 / 15; 6 saal apna net behtar **15 / 15**, saal-DD kam **15 / 15**, bura mahina kam **15 / 15**, hard kam 15 / 15; $0.26 net 11 / 15, saal-DD 13 / 15. **M1 vs D1 (6 saal apna): saal-DD kam 15 / 15, net behtar 12 / 15.** Random se behtar: M1 5 / 5, M2 3 / 5. M2 — Exness net 0 / 15 (median 51%), 6 saal net 14 / 15, par D1 se net sirf 7 / 15.

## Seekh
1. **Pehle se tay shart → B205 FAIL (M1 aur M2).** Exness 101 din (GK ka achha daur) me farsh 2–4 mahine chhua aur 24–91 din START band → kamai ~⅓ (M1) / ~½ (M2) kam; Exness ka max DD zyaadatar raaston par same (DD farsh se PEHLE ek hi basket me — Dhyan b sach).
2. **Par 6 saal me M1 ab tak ka sabse saaf DD-ilaaj:** har raaste par (15 / 15) net, saal-DD, bura mahina aur hard sab behtar, random lot + band se 5 / 5 behtar, aur D1 se bhi saal-DD har raaste par kam. Bura mahina ~−$4,000 par ruka (6% = $600 nahi — ek hard basket ek hi din me farsh ke bahut paar, jaisa pehle se likha tha).
3. M2 (sirf band, lot same) kamzor — auto / mc par v1.13 jitna bura; yaani fayda zyaadatar **farsh ke paas lot ghatane** se, band se kam.
4. D1 ki tarah M1 ka bhi wahi jhagda: bure saal bachata, achhe daur me kamai kaatta. Score badhana nahi (shart FAIL). Agla sawaal (naya test, naye niyam ke saath): "bura mahina / saal-DD" ko README ki mukhya kasauti banana ho to Ankush se poochna — number ke bina nahi.

# Test 25 — B206 CPCV (N 6 saal, k 2 → 15 split, 5 OOS raaste): B165 D1 ke 9 cell ka CHUNAAV har raaste par v1.13 se aage? (2 Jan 2027, Lab v0.9.98)

**Script:** `b206.mjs` (niyam header me, run se pehle alag commit `c5e2858`), raw `shield-result-b206.txt` + per-saal `shield-result-b206.jsonl`. **Koi naya trading niyam nahi, engine nahi badla** (sirf purana `runShield` + `path`).

**Niyam (pehle se tay, IDEAS B206):** Dukascopy 2021 → 4 Dec 2026, har saal $10k alag sim → 6 group (saal). Har split me 2 saal TEST, 4 TRAIN. Har saal alag sim (balance reset, koi basket saal paar nahi) → purge / embargo apne aap poora. Umeedwar = B165 D1 ke 9 cell (dmax 12 / 15 / 18% × cut 0.6 / 0.7 / 0.8). TRAIN chunaav = (4 saal kul net) − (4 saal me sabse bura saal-DD). Raasta PASS = 6-saal net ≥ v1.13 AUR sabse bura saal-DD < v1.13. Intrabar raasta "WF-pakka" = 5 me ≥ 4 PASS, apna AUR $0.26 dono. Faisla: 6 intrabar raaste (auto / ohlc / olhc / mc / adv / bb 3 seed me ≥ 2) me ≥ 4 WF-pakka → "CPCV WF-pakka".

**Data:** Exness gold M1 INVESTOR-ID se 2 Jan 2027 17:14 IST ko dobara li (sirf CSV, `.json` nahi), md5 same (`47b75359…`) → **10 Aug 2026 20:26 → 19 Nov 2026 14:24 UTC** (naya data nahi; CPCV me Exness ka istemaal nahi — 101 din bahut chhota). Dukascopy 2021 → 4 Dec 2026. Jaanch: auto raasta par v1.13 −$30,876 / $11,286 aur FIXED D1 −$10,639 / $9,016 (apna), $0.26 v1.13 −$8,448 / D1 −$119 — test 19 / 23 jaise hi.

## Nateeja — **CPCV WF-PAKKA (4 / 6 intrabar raaste)** — par chunaav se koi fayda nahi
| Intrabar raasta | apna: v1.13 net / saal-DD | apna CPCV PASS | $0.26: v1.13 net / saal-DD | $0.26 CPCV PASS | WF |
|---|---|---|---|---|---|
| auto (purana) | −$30,876 / $11,286 | **5 / 5** (raasta net −$6,021 … +$7,305, saal-DD $9,031) | −$8,448 / $11,296 | **1 / 5** (4 raaste saal-DD $11,307 ≥ v1.13) | ❌ naazuk |
| ohlc | −$73,799 / $14,227 | 5 / 5 | −$45,848 / $12,075 | 5 / 5 | ✅ |
| olhc | −$56,285 / $11,809 | 4 / 5 | −$28,356 / $11,257 | 5 / 5 | ✅ |
| mc | −$28,805 / $11,328 | 5 / 5 | −$12,010 / $11,333 | 5 / 5 | ✅ |
| adv | −$77,296 / $12,451 | 3 / 5 | −$32,689 / $11,700 | 2 / 5 | ❌ naazuk |
| bb 2101 / 2102 / 2103 | −$33,404 / −$39,595 / −$35,663 | 5 / 4 / 5 | −$19,632 / −$21,822 / −$18,240 | 5 / 4 / 5 | ✅ (3 / 3) |

**Kul 80 CPCV raaste (8 intrabar × 2 spread × 5):** PASS 68 / 80. 12 fail me se 12 me saal-DD shart tooti; 4 me net bhi v1.13 se kam ($0.26 auto raasta 2 / 3 / 5: −$10,588 / −$10,514 / −$10,229 vs −$8,448; $0.26 bb 2102 raasta 2).

**Chunaav ka asli sawaal (jaankari line, faisla nahi):** CPCV raaste ka median net vs "random chunaav" (har saal 9 cell ka ausat) → chunaav behtar sirf **7 / 16**; vs FIXED D1 (dm15 c0.7, koi chunaav nahi) → sirf **6 / 16**. $0.26 auto par train-best cell OOS me median −$10,229 vs random +$4,602 / fixed −$119 (test 22 ka PBO 0.734 yahi baat). Raaste 1–4 aksar ek jaise — jab 4 train saal ka best cell same rahe to raaste alag nahi (raaste swatantra nahi).

## Seekh
1. **Pehle se tay shart → B165 "CPCV WF-pakka" (4 / 6)** — D1 **parivaar** ka fayda (6 saal net + saal-DD) alag-alag train / test saal ke jod par bhi tikta; 80 me 68 raaste PASS. README ⭐⭐⭐⭐ ka "walk-forward" hissa ab 60/40 ke ek kate ki jagah 5 raaston par.
2. **Par cell CHUNNE se kuch nahi milta** (7 / 16 random se, 6 / 16 fixed se behtar) → fayda D1 ke dhaanche ka, setting chunne ka nahi. Test 22 ka faisla sahi: cell **fix** (dm15 c0.7), dobara mat chuno.
3. Kamzor jagah wahi purani: **auto + $0.26** (1 / 5) aur **adv** (3 / 5, 2 / 5) — ek bure saal (2025) me chuna cell v1.13 jitna hi gehra (saal-DD $11,307). Test 23 ka "raasta-naazuk" jhanda bana rahega.
4. **Score nahi badla: B165 ⭐⭐⭐** — ⭐⭐⭐⭐ ki baaki shart pehle se FAIL (Exness pathaar 3 / 9, PBO $0.26 0.734) aur CPCV sirf Dukascopy 6 saal par (Exness real-tick khidki baaki). B206 process: ho gaya.
