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
