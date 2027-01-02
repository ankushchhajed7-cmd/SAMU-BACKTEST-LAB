# GRID 30 — 30 din, roz 4 grid idea, ant me ek FINAL

**Ankush, 23 Dec 2026:** "मुझे एक ग्रिड ए बनाना है ... डीडी कम रहे, मार्केट में रिस्क कम रहे और प्रॉफिट भी अच्छा निकले ... डेली मुझे 4 आइडिया ... नेक्स्ट 30 डेज। उसके बाद एक फाइनल करेंगे ... बैक टेस्ट के साथ मुझे पूरा रिपोर्ट देना।"
Usi raat: "ग्रिड ये सिर्फ गोल्ड के लिए बनाना है, यानी सब pair पे चलाएंगे लेकिन मेन गोल्ड पे फोकस करना।"
→ Har idea ka **mukhya symbol XAUUSD**, wahi niyam baaki 6 pair par jaanch ke liye.

- Phone par report: https://ankushchhajed7-cmd.github.io/samu-backtest-lab/research/grid-30/
- Day 1 = 23 Dec 2026, Day 30 = 21 Jan 2027 (120 idea), FINAL = uske agle din.

## Files
| File | Kaam |
|---|---|
| `engine.mjs` | simulator + indicator (upar comment me niyam). Badlo to `selftest.mjs` pass hona zaroori, aur purane idea ke number same rehne chahiye (G003 = $2,559.34, 270 basket) |
| `ideas/G0XX.mjs` | ek idea = ek file: `id, day, name, symbol, others, soch, plan, sabak, params, vary, make(P)` |
| `run.mjs G0XX` | backtest → `results/G0XX.json` |
| `build-report.mjs` | `index.html` + `TRACKER.md` (haath se number kabhi nahi) |
| `selftest.mjs` | engine ka haath se nikala hisaab + lookahead jaanch |
| `check-g012.py` | G012 ki alag Python ginti + hamesha BUY se tulna → `results/G012-check.json` |
| `check-day04.py` | G016 aur G013 ki alag Python ginti + G013 ki hamesha BUY / ek hi ghante se tulna → `results/G016-check.json`, `results/G013-check.json` |
| `check-day05.py` | G017 aur G018 ki alag Python ginti + akela engine / hamesha BUY / faisla ka ghanta / bina deewar se tulna → `results/G017-check.json`, `results/G018-check.json` |
| `check-day05.mjs` | G019 hedge ke saath vs bina hedge, G020 core vs line wale trade → `results/G019-check.json`, `results/G020-check.json` |
| `check-day06.py` | G021 ki alag Python ginti + akela engine / hamesha BUY / poora lot ek saath / faisle ka ghanta se tulna → `results/G021-check.json` |
| `check-day06.mjs` | G022 trend grid vs range grid, G023 har channel ka hissa, G024 katai vs bina katai → `results/G022-check.json`, `G023-check.json`, `G024-check.json` |
| `check-day07.py` | G025 ki alag Python ginti + sirf NY / har din same lot / hamesha BUY / faisle ka ghanta se tulna, NY daayre aur lot ka saal-wise hisaab → `results/G025-check.json` |
| `check-day07.mjs` | G026 report card ke saath vs bina, G027 pareeksha ke saath vs bina, G028 kaagazi level ke saath vs bina → `results/G026-check.json`, `G027-check.json`, `G028-check.json` |
| `check-day08.py` | G029, G031 aur G032 ki alag Python ginti (LIMIT order bhi) + G029 bina teesra engine / G025 ka daanv 1.5 guna, G031 sab SL 2 ATR, G032 chhote din / sirf BUY / sirf SELL se tulna → `results/G029-check.json`, `G031-check.json`, `G032-check.json` |
| `check-day08.mjs` | G030 ka BUY aur SELL hissa, 1 hi level → `results/G030-check.json` |
| `kit.mjs` | G033 se aage ke saanjhe purze (profit side seedhi, roz wali BUY seedhi, hafte ki candle, London ki ghadi). Badlo to G033–G063 ke ank same rehne chahiye |
| `check-day08b.py` | G059, G060, G062, G063, G064 ki alag Python ginti (TP, LIMIT aur poore khaate ka stop bhi) → `results/khep2-python.json` |
| `check-day08b.mjs` | G060 kitni basket par tika, kasta SL vs fix SL, hamesha BUY, faisle ka ghanta, spread, aadha lot; G059 / G062 / G063 / G064 ki tulna → `results/G0XX-check.json` |
| `check-day09.py` | G065–G068 ki alag Python ginti → `results/day09-python.json` |
| `check-day09.mjs` | G065 vs G060 basket-dar-basket + faisle ka ghanta + spread, G066 ke hisse aur mahine ka rishta, G067 BUY / SELL / ulti ghadi, G068 pehli toot aur daanv → `results/G065-check.json` … `G068-check.json` |
| `check-day10.py` | G069–G072 ki alag Python ginti → `results/day10-python.json` |
| `check-day10.mjs` | G069 ke teeno hisse (teesra engine kaam ka?), G070 vs G065 + faisle ka ghanta, G071 BUY / SELL / trend filter, G072 R² filter aur line ki lambai → `results/G069-check.json` … `G072-check.json` |
| `check-day11.py` | G073–G076 ki alag Python ginti → `results/day11-python.json` |
| `check-day11.mjs` | G073 ke teeno hisse + G066 se tulna + faisle ka ghanta, G074 ghadi ke saath vs bina, G075 BUY / SELL / ulta, G076 har line ka hissa → `results/G073-check.json` … `G076-check.json` |
| `check-data.mjs` | sirf jaanch: purana data (nakli candle ke saath) vs saaf data (results/ nahi badalta) |

## Pakke niyam (23 Dec 2026, badalna mana)
1. **6 jaanch** (`judge` in run.mjs): dono hisse plus · dugne spread par plus · PF ≥ 1.15 · saal ÷ DD ≥ 0.5 · 60%+ saal plus · ±25% setting me 70%+ plus. 6/6 = PASS, pehli + kul 4 = WATCH, baaki FAIL.
2. **Idea ke niyam test se PEHLE likho.** Nateeja dekhkar setting mat badlo. Sudhaar karna ho to wo agle din ka NAYA idea hai (naya ID), taaki ginti imaandaar rahe.
3. **LOCK:** XAUUSD / forex 1 Jul 2026 se, US OIL 1 Oct 2026 se aage ka data 30 din tak nahi dekhna. Sirf FINAL wale din `run.mjs --final`. 120 idea me se kuch sirf kismat se achhe dikhte hain; LOCK hi asli pareeksha hai.
4. Har idea me **DD ki likhi hui hadd** (SL ya basket stop) aur max level zaroori. Bina hadd ka grid / martingale (lot guna) nahi: Lab me sab fail (`../grid-ai`, `../hedge-grid`, `../gold-killer`).
5. Fail bhi poora report hoga. Koi vaada nahi ki profit pakka hai.

## Maanyataaein
Gold 0.01 lot = 1 oz, spread 0.20 (stress 0.40), swap −$0.30 / raat dono taraf (andaza; Exness swap-free ho to nateeja thoda behtar). US OIL Exness swap. Forex pair (Dukascopy M5, `data/dukascopy-fx/`) ka spread, swap aur $ value andaza hai. Slippage aur news ke samay ka bada spread nahi gina.

## Saaf data (Ankush "Yes", 25 Dec 2026)
Dukascopy bazaar band hone par bhi 00:00 UTC par ek sapaat candle deta hai (har Ravivaar + chhuttiyan). Gold me 291, US OIL me 93, har forex pair me ~285. Isse D1 me hafte ki 6 candle ban jaati thi (gold 1,709, ab 1,418), yaani D1 ATR / EMA / high-low galat.
Ab `loadBars` inhe **saaton pair se** hatata hai (`isFake`: sapaat + 00 UTC + aage 6 ghante khaali) aur G001–G012 unhi niyamon se dobara gine gaye. Koi niyam / setting nahi badli.

**Engine ka pakka ank ab: G003 saaf data par $2,559.34, 270 basket.** Purana ank $2,767.48 / 287 basket (jo roz ke task ke prompt me bhi likha hai) ab `loadBars('XAUUSD', { raw: true })` par hi aata hai. Dono `selftest.mjs` me jaanche jaate hain. Is farq ko bug samajhkar engine wapas mat badalna.

| ID | Purana data: jaanch, net (21–23), DD | Saaf data (official) |
|---|---|---|
| G001 | 0/6, −$2,326 (−$1,229), $3,953 | 0/6, −$4,031 (−$188), $4,368 |
| G002 | 1/6, $272 (−$787), $2,249 | 1/6, $462 (−$1,084), $2,252 |
| G003 | 4/6, $2,767 (−$211), $1,161 | 4/6, $2,559 (−$354), $1,151 |
| G004 | 0/6, −$990 (−$306), $1,274 | 0/6, −$1,589 (−$773), $1,966 |
| G005 | 3/6, $800 (−$486), $763 | 3/6, $1,082 (−$438), $556 |
| **G006** | **FAIL 0/6, $34 (−$73), $1,055** | **WATCH 4/6, $664 (+$150), $1,136** |
| G007 | 1/6, −$319 (−$127), $1,683 | 1/6, $271 (−$264), $1,667 |
| G008 | 2/6, $1,213 (−$746), $1,492 | 2/6, $873 (−$363), $1,627 |
| G009 | 5/6, $1,797 (+$253), $1,256 | 5/6, $1,904 (+$536), $1,264 |
| G010 | 5/6, $1,083 (+$596), $906 | 5/6, $1,310 (+$650), $760 |
| G011 | 2/6, $385 (−$432), $1,676 | 2/6, $146 (−$172), $2,133 |
| **G012** | **PASS 6/6, $10,750 (+$1,269), $1,865** | **PASS 6/6, $6,658 (+$325), $1,782** |

Tulna dobara: `node research/grid-30/check-data.mjs [G0XX]`. G008 me 10 chhutti wale hafte: Shukravaar 20:00 UTC ka data nahi, basket agle hafte ke khulne par band.

## Doosri jaanch (engine ke bina, alag Python code)
Purane data par: G001 (AUDCAD, EURCHF) same · G003 $2,763 vs $2,767 (287 basket) · G006 same ($33.83). Saaf data par: G006 same ($664.31, 1,303 basket) · **G012 same ($6,658.49, 91 basket, DD $1,782.34)**.

**Day 4 (saaf data):** G016 same ($912.81, 288 basket, DD $2,758.83) · G013 same ($7,621.02, 490 trade, DD $2,026.22). G013 ki tulna: hamesha BUY usi seedhi par +$7,953 (21–23 −$121, DD $3,164); roz ek hi ghante par faisla (07 / 13 / 19 UTC) me bhi 21–23 minus (−$512 / −$422 / −$802). Yaani 21–23 ka loss ghante ka nahi, sapaat bazaar ka hai.

`check-g012.py` → `results/G012-check.json`, sawaal "G012 ki kamai idea ki hai ya gold ki tezi ki?" (saaf data, 2021 → Jun 2026):

| | Net | 21–23 | 24–26 | Max DD |
|---|---|---|---|---|
| G012 | $6,658 | $325 | $6,334 | $1,782 |
| Hamesha BUY, wahi lot aur SL (vote nahi) | **$9,452** | $1,027 | $8,425 | $2,778 |
| Hamesha BUY, wahi lot, SL nahi | $8,532 | $26 | $8,507 | $2,987 |
| Sirf BUY vote | $6,606 | $179 | $6,427 | $1,360 |
| Sirf SELL vote | −$360 | −$260 | −$100 | $1,076 |
| Faisla 16 UTC / 19 UTC | $5,075 / $4,904 | −$1,112 / −$1,166 | $6,187 / $6,070 | $2,110 / $2,273 |

**G012 ka PASS kamzor hai:** (1) hamesha BUY zyada kamata hai, vote sirf DD ghatata hai (aur profit bhi); (2) 21–23 ka +$325 naazuk hai: 6 me se 3 padosi setting (n1 15 / 25, trail 3.75) aur faisla 16 / 19 UTC par yeh hissa minus; (3) SELL side minus. 25 Dec ki pehli report me "vote DD aadha karta hai" purane data ($4,071 vs $1,865) ka tha; saaf data par sahi nahi. Judge ki 6 shartein phir bhi nahi badli (pakka niyam); FINAL me G012 ko "hamesha BUY" se zaroor tolna.

**Day 5:** engine me `combine([[id, strat], ...])` juda = kai chhote system ek khaate me, har ek ki apni basket / order. Selftest: G010 + G012 saath = dono ka alag-alag jod (net, basket, swap). G003 ka ank wahi.

G017 (alag Python) same: $4,532.34, 820 basket, DD $1,028.09. G018 same: $5,086.64, 72 basket, DD $915.86.

| G017 ka sawaal | Net | 21–23 | 24–26 | Max DD |
|---|---|---|---|---|
| G017 | $4,532 | $824 | $3,709 | $1,028 |
| Sirf Trend engine ($75) | $3,222 | $174 | $3,049 | $955 |
| Sirf New York engine | $1,310 | $650 | $660 | $760 |
| Hamesha BUY ($75) + New York | $4,650 | $1,066 | $3,584 | $2,128 |
| Trend ka faisla 10 / 13 UTC | $4,757 / $4,421 | $1,007 / $1,014 | $3,749 / $3,407 | $1,076 / $1,159 |
| Trend ka faisla 16 / 19 UTC | $3,634 / $3,733 | $54 / $71 | $3,580 / $3,662 | $1,229 / $1,237 |

**G017 ka PASS G012 se mazboot hai, par pakka nahi:** (1) 12 me se 12 padosi setting me dono hisse plus (G012 me 6 me se 3 nahi the); (2) hamesha BUY se net lagbhag barabar par DD aadha; (3) kamzori: faisla 16 / 19 UTC par 21–23 lagbhag zero, 2021 −$605, 666 din tak naya high nahi; (4) dono engine purana nateeja dekhkar chune gaye (selection bias), isliye LOCK hi asli jaanch.

G018: bina deewar, wahi seedhi (lot = $150 ÷ ATR) +$7,233, 21–23 +$79, DD $1,104. Yaani kamai 100-din filter + profit-side seedhi ki hai, deewar ki nahi. **Agle kisi din ka naya idea** (aaj G018 nahi badla). G019: bina hedge +$3,352 vs hedge ke saath +$2,635, DD dono me $3,083. G020: line wale 728 trade +$15, core 98 trade +$2,035.

**Dhyan (Day 5 research):** padhe gaye do MQL5 blog (gold kab trend karta hai; Asia / London / NY ki chaal) ke ank Nov–Dec 2026 tak ke the, yaani LOCK ke samay ki gold ki disha ka ishaara dete hain. Unka koi ank, setting ya disha nahi liya gaya; Day 5 ke chaaron ideas ki disha purane IDs (G010, G012, G013, G003) ke niyam se hi hai. FINAL likhte waqt yeh baat batani hai. Aage research me 2026 ke doosre aadhe ke ank wale page se bacho.

**Dhyan (Day 3 research):** padhe gaye do web page (gold ORB, trade management) ke kul ank Jul 2026 ke baad tak ke the. Unka koi ank ya setting nahi liya gaya, sirf G010 ki disha ka vichaar.

**Day 6:** G021 (alag Python) bilkul same: $5,297.28, 795 basket, DD $1,102.26. engine.mjs nahi badla.

| G021 ka sawaal | Net | 21–23 | 24–26 | Max DD |
|---|---|---|---|---|
| G021 | $5,297 | $891 | $4,407 | $1,102 |
| Sirf dheemi seedhi | $3,987 | $241 | $3,746 | $651 |
| Sirf New York engine | $1,310 | $650 | $660 | $760 |
| Hamesha BUY (100 din filter nahi) + New York | $4,916 | $936 | $3,980 | $1,642 |
| Poora lot ek saath (dheemi shuruaat nahi) + New York | $5,473 | $905 | $4,568 | $1,102 |
| Seedhi ka faisla 10 / 13 UTC | $5,328 / $5,236 | $985 / $993 | $4,343 / $4,243 | $1,076 / $1,116 |
| Seedhi ka faisla 16 / 19 UTC | $4,746 / $4,898 | $679 / $704 | $4,067 / $4,194 | $1,078 / $1,037 |

**G021 ka PASS ab tak sabse mazboot, par pakka nahi:** (1) 12 / 12 padosi aur 4 / 4 alag ghante par dono hisse plus (G017 me 16 / 19 UTC par 21–23 lagbhag zero tha); (2) hamesha BUY se net zyada aur DD ek tihai kam; (3) **idea ki soch galat nikli:** fayda dheemi shuruaat ka nahi, 100-din filter + 2 ATR trail ka hai; (4) kami: 2021 −$323, Max DD data ke aakhri hafte (26 Jun 2026) me bana, Mar–Jun 2026 chaaron mahine minus, baaki chhahon pair minus; (5) dono hisse (G018 bina deewar, G010) pehle se dekhe hue nateeje se chune, yaani PASS ki ummeed pehle se thi (selection bias). LOCK hi asli jaanch.

G022: tez wali trend grid +$5,178 (21–23 −$934), shaant wali range grid −$299 (21–23 −$444). G023: 21–23 me 10 / 20 / 40 din channel +$236 / +$51 / +$71, 80 / 160 din −$192 / −$287. G024: katai ke saath +$925 DD $1,186, bina katai +$520 DD $1,632.

**Day 6 research (6 web call):** sirf do saar padhe: Zarattini aur saathi (2025, kai lambai ke Donchian channel ek saath, crypto) → G023 ka vichaar; CBS thesis (2019, gold Asia ke samay chadhta hai, kharch ke baad fayda bahut kam) → G024 me Asia daayra sirf naapne ke liye. Dono ka data Jun 2026 se pehle ka; koi ank ya setting nahi li gayi.

**Day 7:** G025 (alag Python) bilkul same: $6,444.50, 773 basket, DD $1,048.18. engine.mjs nahi badla.

| G025 ka sawaal | Net | 21–23 | 24–26 | Max DD |
|---|---|---|---|---|
| G025 | $6,445 | $2,151 | $4,293 | $1,048 |
| G021 (NY har din 0.01) | $5,297 | $891 | $4,407 | $1,102 |
| NY har din 0.02 | $6,607 | $1,541 | $5,067 | $1,840 |
| NY har din 0.03 | $7,917 | $2,191 | $5,727 | $2,578 |
| Sirf NY engine, barabar daanv $20 | $2,457 | $1,911 | $547 | $868 |
| Hamesha BUY (100 din filter nahi) + NY $20 | $6,063 | $2,196 | $3,867 | $1,466 |
| Seedhi ka faisla 10 / 13 UTC | $6,476 / $6,383 | $2,246 / $2,254 | $4,230 / $4,129 | $1,011 / $1,013 |
| Seedhi ka faisla 16 / 19 UTC | $5,893 / $6,045 | $1,940 / $1,965 | $3,953 / $4,080 | $992 / $982 |

NY daayre ka beech: 2021 $8.35, 2023 $8.35, 2025 $16.80, 2026 $30.72. NY ka ausat lot 2021 me 0.026, 2026 me 0.007 (2026 me 123 me se 36 din daayra $40 se bada = chhutti).

**G025 ka PASS ab tak sabse achha ratio (1.12), par pakka nahi:** (1) 14 / 14 padosi aur 4 / 4 alag ghante par dono hisse plus; (2) sudhaar barabar daanv ka hai: usi net par 0.02 fix lot ka DD $1,840; (3) **DD kam nahi hua, jagah badli:** 2026 ka DD $1,102 → $918, par 2021 ka $625 → $1,016, aur sabse bada DD ab 17 May 2021 → 11 Jan 2022; bina naye high 603 din (G021 me 311); 2021 phir bhi −$291; (4) 24–26 me NY engine barabar daanv se thoda kam kamata hai (+$547 vs +$660), fayda 21–23 me bade lot se aaya aur woh saal NY engine ke liye achhe the, yeh pehle se pata tha (selection bias); (5) baaki chhahon pair minus; (6) Mar–Jun 2026 chaaron mahine minus. LOCK hi asli jaanch.

G026: chaaron grid hamesha chalu +$4,716 (21–23 +$805, DD $1,382), report card ke saath +$2,983 (+$499, $1,385). Bina card wala jod G017 / G021 jaisa majboot nahi (PF 1.18), par **agle kisi din** barabar daanv ke saath naya idea ban sakta hai. G027: bina 8 ghante ki pareeksha +$6,725 (21–23 −$508), DD $1,977. G028: high se 1 ATR par hi BUY (1 / 1.5 / 2, target poora high) +$502 (21–23 −$271), DD $639.

**Engine ki chhoti baat (nahi badli):** gap ek saath do STOP level paar kar jaaye to pehla level bharta hai, doosra tabhi jab bhaav wapas aakar use dobara paar kare. G003 se ab tak sab ideas par yahi niyam hai. Python jaanch me pehle ek hi order ke tukde alag order maane the, isliye 6 din ka farq ($16.61) aaya tha; ek order = ek saath poora bharna karne par bilkul same.

**Day 7 research (6 web call, poore):** ek hi page padha gaya: Alpha Architect (Mar 2024) par Baur aur Dimpfl ka kaam (US shares, 2000–2021): ghate wale jaldi kaatne se nateeja behtar nahi hua → G027 me yahi baat gold par naapi, wahi nikla. Equity curve se system on / off wala page (Robert Carver, 2015) nahi khul paya, G026 ka vichaar sirf khoj ke sheershakon se. MQL5 ke gold blog Jul 2026 ke baad ke ank rakhte hain, isliye nahi khole. Koi ank ya setting nahi li gayi.

**Day 8:** teen idea alag Python se bilkul same: G029 $9,902.67 (993 basket, DD $1,531.43), G031 $4,916.45 (274, $1,022.86), G032 $1,147.54 (94, $459.25). engine.mjs nahi badla. G025.mjs me sirf `export` juda (G029 usi seedhi ko istemaal karta hai; G025 Python me phir $6,444.50).

| G029 ka sawaal | Net | 21–23 | 24–26 | Max DD | Ratio |
|---|---|---|---|---|---|
| G029 | $9,903 | $3,432 | $6,470 | $1,531 | 1.18 |
| G025 (bina teesra engine) | $6,445 | $2,151 | $4,293 | $1,048 | 1.12 |
| **G025, daanv 1.5 guna ($112 / $30)** | $9,673 | $3,105 | $6,568 | **$1,392** | **1.27** |
| Sirf Retest engine, $20 | $3,458 | $1,281 | $2,177 | $1,648 | 0.38 |
| Retest sirf BUY / sirf SELL | $8,948 / $7,399 | $2,232 / $3,352 | $6,717 / $4,047 | $1,366 / $1,252 | 1.19 / 1.08 |
| Hamesha BUY (100 din filter nahi) + NY + Retest | $9,522 | $3,478 | $6,044 | $1,744 | 0.99 |
| Seedhi ka faisla 10 / 13 / 16 / 19 UTC | $9,934 / $9,841 / $9,351 / $9,504 | $3,527 / $3,535 / $3,221 / $3,246 | $6,407 / $6,306 / $6,130 / $6,257 | $1,454 / $1,504 / $1,574 / $1,563 | 1.24 / 1.19 / 1.08 / 1.11 |

**G029 ka PASS G025 se asli sudhaar NAHI hai:** (1) 2021 sudhra (−$291 → +$532) par 2022 bigda (+$594 → −$253); (2) DD 46% badha; (3) naya high na banne ka daur wahi 604 din; (4) sirf lot badhane se (G025 x 1.5) lagbhag wahi net kam DD me milta hai. Tracker me ratio 1.18 sabse upar dikhega, FINAL me **G025 ko hi aage maano** jab tak LOCK kuch aur na kahe. "G025 x 1.5" naya idea nahi hai, sirf lot ka hisaab (ratio 1.12 → 1.27 ka farq shayad lot ke gol hone aur 0.05 ki had se; alag se nahi jaancha).

G031: sab paanch ka SL 2 ATR → +$5,771 DD $1,035 (alag nikaas se behtar), bina 100 din filter +$4,850. Faisla 10 / 13 / 16 / 19 UTC par 21–23 sirf +$40 / +$136 / +$5 / +$48, yaani yeh PASS naazuk hai. G030: BUY +$1,680 (21–23 −$196), SELL +$156 (21–23 −$332), 1 hi level +$797 DD $787.

G032 (94 trade): BUY +$492, SELL +$656, 1 hi level +$499 DD $226; 1 SD wale din +$177 (PF 1.01), 0.5 SD wale din +$1,355 par DD $3,007. 102 signal me se 8 par 0.01 bhi bada tha (chhutti); un par bhi 0.01 lagate to DD $1,438. **Agle kisi din:** G032 ko barabar daanv wale jod me saathi engine banakar dekho (naya ID).

**Day 8 research (3 khoj + 3 page = 6; ek page ne ek redirect diya):** Caporale aur Plastun (CESifo WP 8445, gold 2009–2020): bahut badi chaal wale din, din ke ant tak chaal usi taraf; agle din ka ulta trade random se alag nahi → G032 (2 SD ki had wahin se, 50 din aur lot hamare). Unki ginti me kharch nahi tha aur 59 / 74 trade hi the. CXO Advisory (2020, aadha page band) aur arXiv 2510.23150 (Oct 2025): kai lambai ke trend saath rakhna; nikaas ki seedhi par kuch nahi, G031 hamara apna vichaar. Khoj me MQL5 ke blog dikhe, Jul 2026 ke baad ke ank ho sakte hain isliye nahi khole.

Day 8 me chaaron ke niyam nateeje se pehle likhe gaye (nateeja dekhkar koi niyam / setting nahi badli), par unka alag commit pehle nahi bana (Day 7 me bana tha). Pehle run se pehle ek code ki galti theek hui: portfolio ke andar portfolio engine me nahi chalta, isliye G029 me teeno engine seedhe jode; niyam wahi.

**Day 8 ki badi khep (30 Dec 2026, raat):** Ankush ne kaha "88 आइडिया में से आज कम से कम 30 आइडिया आज ही चेक कर लेना, नए आइडिया" → **32 naye idea G033–G064 ek hi raat me** (`khep: 2`, day 8 me hi). Niyam pehle commit hue (`ec39849`), backtest uske baad. Pehle sirf dhaancha jaancha (basket ginti, SL, lot), profit dekhe bina.
- **Aage ki ginti:** ab 64/120. Roz 4 ke hisaab se 120 pure honge Day 22 (13 Jan 2027) ko, FINAL uske agle run me. **Agla run = Day 9, ID G065 se.**
- **Bug (niyam nahi badla):** G064 me jis din Asia grid ka 0.01 bhi bada tha, pehla level chhoot jaata par doosra lag jaata tha. Alag Python ne pakda (−6%). Theek karke dobara: +$10,428.88 → **+$10,350.93**, DD $2,327.81 → $2,160.71.
- Paanchon PASS alag Python se bilkul same: G059 $2,499.16 / 43 · G060 $9,386.89 / 46 · G062 $4,677.21 / 69 · G063 $6,654.74 / 766 · G064 $10,350.93 / 2,501 basket (DD bhi same).
- **Kismat ka hissa:** ek raat me 32 test ka matlab 1-2 idea sirf kismat se bhi achhe dikh sakte hain, aur ab 64 me se sabse upar wala chuna ja raha hai. Isliye G060 par bhi LOCK se pehle bharosa nahi.
- Dollar (EURUSD, USDJPY, USDCHF) aur US30 ka saath wala filter nahi ban paaya: Lab me unka data Jul 2024 se hai. Uski jagah EURCHF (G033).

| G060 ka sawaal | Net | 21–23 | 24–26 | Max DD | Ratio |
|---|---|---|---|---|---|
| G060 (kasta SL) | $9,387 | $1,941 | $7,446 | $1,116 | 1.53 |
| SL hamesha 3 ATR | $9,040 | −$460 | $9,500 | $1,673 | 0.98 |
| SL hamesha 2 ATR (lot bhi bada) | $13,498 | $2,471 | $11,027 | $1,511 | 1.63 |
| 1 hi level | $2,085 | $317 | $1,768 | $518 | 0.73 |
| Hamesha BUY (koi filter nahi) | $9,459 | −$615 | $10,073 | $3,209 | 0.54 |
| Bina 100 din filter | $9,169 | $1,723 | $7,446 | $1,394 | 1.20 |
| Lot aadha ($75) | $2,767 | $916 | $1,851 | $761 | 0.66 |
| Faisla 1 / 4 / 10 / 13 UTC | $10,410 / $9,502 / $9,514 / $10,242 | $1,784 / $2,045 / $1,425 / $1,251 | | $1,054 / $1,089 / $1,135 / $1,228 | 1.80 / 1.59 / 1.53 / 1.52 |
| Faisla 16 / 19 UTC | $8,526 / $7,329 | $415 / −$243 | | $1,272 / $1,563 | 1.22 / 0.85 |

**G060 ab tak sabse achha, par pakka nahi:** (1) 12 / 12 padosi aur 6 me se 5 alag ghante par dono hisse plus; (2) hamesha BUY jitna hi net, DD ek tihai; (3) kasta SL ka asar asli dikhta hai (21–23 minus se plus); (4) kami: sirf 46 basket, sabse badi 1 basket (Jan 2026) = 26% kamai, sabse badi 5 hatao to +$3,017; 2021 −$293; (5) **Feb–Jun 2026 me ek bhi trade nahi**, isliye 2026 ka chhota DD kuch had tak chhutti ki wajah se hai aur LOCK me bhi trade kam ho sakte hain (Day 9 me theek kiya: wajah zyada tar signal na aana hai; 0.01 bada padne se poore samay me sirf 4 signal ruke: 27, 28 Jan, 27 Feb, 2 Mar 2026); (6) lot aadha karne par kamai aadhi nahi, 29% rah jaati hai (0.01 ke tukde), isliye chhote khaate par yahi nateeja mat maano; (7) sirf BUY, baaki chhahon pair me ⭐ nahi. "SL 2 ATR" ka behtar ank test ke BAAD dikha, isliye G060 nahi badla.

G062: mausam filter hatao to +$4,839 DD $862, yaani filter bekaar; sabse badi 5 basket hatao to −$183. G063: deewar sirf 2 baar lagi (15 Jun 2021, 14 May 2026). G059: faisla 13 / 16 / 19 UTC par ratio 0.49 / 0.47 / 0.37 (0.5 se neeche), kamzor PASS. G064 ke hisse: Retest +$5,595, New York +$4,132, Asia +$962, London −$338.

**Agle dino ke liye disha (naya ID, naya din):** G060 + New York ($20) ek khaate me; G060 ka lot D1 ATR bada hone par bhi chalta rahe aisa SL; saathi engine G032 / G041 / G052 (chhota DD, alag tarah ke signal); G057 (Cloud) barabar daanv aur kasta SL ke saath.

**Day 9 (31 Dec 2026):** G065–G068, niyam pehle commit hue (`c550284`), backtest uske baad. engine.mjs aur kit.mjs nahi badle. Chaaron alag Python se bilkul same: G065 $9,013.74 / 50 · G066 $11,844.21 / 749 · G067 $1,786.80 / 1,249 · G068 $3,236.40 / 32 basket (DD bhi same).

| Day 9 ka sawaal | Net | 21–23 | 24–26 | Max DD | Ratio |
|---|---|---|---|---|---|
| **G066** (G060 + New York $20) | $11,844 | $3,851 | $7,993 | $1,200 | 1.80 |
| G060 akela | $9,387 | $1,941 | $7,446 | $1,116 | 1.53 |
| New York $20 akela | $2,457 | $1,911 | $547 | $868 | 0.52 |
| G060, daanv 1.25 / 1.33 guna | $9,865 / $10,467 | $2,334 / $2,311 | $7,531 / $8,157 | $1,521 / $1,521 | 1.18 / 1.25 |
| G066, New York ka daanv $30 / $40 | $13,402 / $13,403 | $4,975 / $4,937 | $8,427 / $8,465 | $1,446 / $1,635 | 1.69 / 1.49 |
| **G065** (pehla SL $150 se bada nahi) | $9,014 | $1,941 | $7,073 | $970 | 1.69 |
| G065, faisla 1 / 4 / 10 / 13 UTC | $10,337 / $9,508 / $9,284 / $8,972 | $1,784 / $2,045 / $1,425 / $1,251 | | $1,029 / $945 / $1,110 / $1,228 | 1.83 / 1.83 / 1.52 / 1.33 |
| G065, faisla 16 / 19 UTC | $8,473 / $8,032 | $415 / −$243 | | $1,272 / $1,563 | 1.21 / 0.94 |
| G065, lot aadha ($75) | $2,038 | $366 | $1,671 | $524 | 0.71 |

**G066 ab tak sabse aage, par pakka nahi:** (1) jod ka fayda asli dikhta hai: dono engine ke mahine alag chale (rishta −0.1), aur sirf lot badhane se DD zyada badhta; (2) kami: 2021 −$304, sabse badi 5 basket = $6,370 (kul ka 54%), New York ne 24–26 me sirf +$547 diya aur uska apna sabse bada DD ($868) data ke aakhri hafte me bana; (3) dono hisse pehle se dekhe hue nateeje se chune gaye, yaani PASS ki ummeed pehle se thi (selection bias); (4) Feb–Jun 2026 me Noose khaali, sirf New York chala; (5) US OIL aur paanchon forex pair minus.

**G065:** 50 me se 39 basket G060 jaisi hi; farq 11 basket ka, sab 2025–26 me. Itne kam trade par ratio 1.53 → 1.69 ko chhota sudhaar maano. Spread 0.20 se 0.30 karne par net UPAR jaata hai (+$10,187), yaani 1 trade ke idhar-udhar hone se $1,000 ka farq: anko ko itna hi pakka samjho. **Asli hadd:** "pehla SL $150" ek level ka hai; chaaron level bharkar seedha palte to poori basket $450 tak (sabse buri −$456). Yeh G060 par bhi laagu hai.

**G067:** raat ka BUY +$978 (21–23 −$495), din ka SELL +$809 (+$221 / +$588, DD $723), ulti ghadi +$898 (21–23 −$1,189, DD $2,172), bina trend filter +$694. Ghadi ka asar hai par patla. 1 chhutti wala din (19 Jun 2026) weekend ke paar gaya, isliye swap −$11. **G068:** pehli toot par hi +$4,406 DD $672; daanv $90 / $100 / $150 par +$5,816 / +$6,308 / +$8,101 (0.01 ke tukde ka asar, sirf 32–33 basket). Yeh ank test ke BAAD dikhe, isliye G068 nahi badla.

**Day 9 research (5 web call: 2 khoj, 3 page):** Blose, Gondhalekar aur Kort (2018, sirf saaraansh khula): gold ka raat ka hissa plus, din ka minus, tezi aur mandi dono me → G067. CBS thesis (2019) ka page bhi yahi kehta hai, kharch ke baad fayda bahut kam. Clare aur saathi wala trend + stop loss paper nahi khul paaya. MQL5 blog Jul 2026 ke baad ke ank rakhte hain, nahi khole. Koi ank ya setting nahi li gayi.

**Report ki galti theek (Day 9):** Day 8 ki badi khep (G033–G064) ki results file me "doosre pair" ke ank gayab the (save karte waqt list ne unhe mita diya tha). Wahi niyam dobara chalaye: mukhya ank, padosi, faisla sab bilkul same, sirf doosre pair ki table wapas bhari.

**Agle dino ke liye disha (naya ID, naya din):** G065 + New York ($20) ek khaate me; G066 + chhote DD wala saathi (G032 / G068); din ka SELL (G067 ka SELL hissa) sirf girte trend me, kaste SL ke saath, BUY wale system ke saathi ki tarah; 2021 ka minus ab bhi sab trend ideas me hai.

**Day 10 (1 Jan 2027):** G069–G072, niyam pehle commit hue (`2f20eb0`), backtest uske baad. engine.mjs aur kit.mjs nahi badle. Chaaron alag Python se bilkul same: G069 $12,280.34 / 1,089 · G070 $4,161.47 / 50 · G071 $9,350.56 / 175 · G072 $942.30 / 37 basket (DD bhi same).

| Day 10 ka sawaal | Net | 21–23 | 24–26 | Max DD | Ratio |
|---|---|---|---|---|---|
| **G069** (G065 + New York $20 + din ka SELL $30) | $12,280 | $4,073 | $8,208 | $1,472 | 1.52 |
| G065 + New York $20 (bina SELL) | $11,471 | $3,851 | $7,620 | $1,200 | 1.74 |
| G066 (G060 + New York $20) | $11,844 | $3,851 | $7,993 | $1,200 | 1.80 |
| Sirf din ka SELL | $809 | $221 | $588 | $723 | 0.20 |
| **G070** (poori basket ka batua $150) | $4,161 | $1,225 | $2,937 | $776 | 0.98 |
| G070, batua $300 | $7,950 | $2,432 | $5,519 | $1,134 | 1.28 |
| G065 (har level $150) | $9,014 | $1,941 | $7,073 | $970 | 1.69 |
| G065, 2 hi level | $4,650 | $892 | $3,758 | $695 | 1.22 |
| G070, faisla 1 / 4 / 10 / 13 UTC | $6,187 / $4,439 / $4,832 / $4,781 | $1,238 / $1,282 / $1,011 / $895 | | $723 / $788 / $728 / $895 | 1.56 / 1.03 / 1.21 / 0.97 |
| G070, faisla 16 / 19 UTC | $4,754 / $4,596 | $335 / $415 | | $959 / $930 | 0.90 / 0.90 |
| **G071** (eent) | $9,351 | $64 | $9,286 | $1,739 | 0.98 |
| G071 sirf BUY / sirf SELL | $9,391 / −$41 | $105 / −$41 | $9,286 / $0 | $1,372 / $1,083 | 1.25 / −0.01 |
| **G072** (seedhi line) | $942 | −$582 | $1,524 | $1,504 | 0.11 |
| G072 bina R² filter | $5,697 | $2,303 | $3,394 | $1,678 | 0.62 |
| G072, line 40 / 50 / 70 / 80 / 100 din | $7,816 / $4,561 / $4,535 / $4,972 / $3,061 | $166 / −$248 / $184 / −$39 / −$936 | | $1,141 / $947 / $1,378 / $1,446 / $2,228 | 1.25 / 0.88 / 0.60 / 0.63 / 0.25 |

**Nateeja:** G066 hi sabse aage. (1) G069 me SELL engine ne 2021 ko sudhara nahi, bigaada (−$304 → −$573); din ka SELL ab band disha samjho. Engine 2 / 3 ke signal pehle dekhe hue the (selection bias). (2) **G070 kaam ki cheez deta hai:** poori basket ki sachchi hadd ($150), aur 6 / 6 alag ghante par dono hisse plus (G065 me 19 UTC par minus tha). Keemat: profit aadhe se kam, isliye profit ÷ DD me G065 se peeche. "Batua $300" ka ank test ke BAAD dikha, isliye G070 nahi badla. (3) G071 ka PASS kamzor: 21–23 me sirf +$64, spread 0.50 par −$100; sabse badi 5 basket = 72% kamai. (4) G072: R² filter ulta pada; line ki lambai badalne se nateeja bahut hilta hai.

**Basket ki asli hadd (G065 / G066 / G069):** chaaron level bharkar seedha palte to ek basket me $450 nahi, lot gol hone se $500 tak (SL par ginti; asal me sabse buri −$456).

**Day 10 research (4 web call: 2 khoj, 2 page):** Baltas aur Kosowski (2013, 75 futures, 1974–2013): trend tabhi jab dhalaan ank ke hisaab se pakki ho, warna chhutti; trade do tihai kam, nateeja lagbhag wahi → G072 (unka 12 mahine / t-stat tha, 60 din aur R² hamare). Gold futures wala paper (arXiv 2511.08571, 2015–2025): uske ank (Sharpe 2.88, DD 0.52%) bharose layak nahi lage, kuch nahi liya. MQL5 ke page nahi khole. Koi ank ya setting nahi li gayi.

**Agle dino ke liye disha (naya ID, naya din):** G070 ka batua + New York ($20) ek khaate me; 2021 ka minus (G066 me −$304) ab bhi khula sawaal, par SELL se nahi; G072 ka "line ke paas khareedna" bina R² filter ke, alag bazaar jaanch ke saath.

**Day 11 (2 Jan 2027):** G073–G076, niyam pehle commit hue (`23932df`), backtest uske baad. engine.mjs aur kit.mjs nahi badle. Chaaron alag Python se bilkul same: G073 $7,766.33 / 847 · G074 $6,366.30 / 52 · G075 −$30.98 / 79 · G076 $5,306.19 / 66 basket (DD bhi same).

**Bug (niyam nahi badla):** G074 me SL lagne ke agle hi minute purani H4 candle par dobara entry ho jaati thi (2 baar: 24 Feb 2022, 4 Dec 2023), jabki likha niyam "H4 candle band ho tab" hai. Theek karke dobara: +$6,656.64 → **+$6,366.30** (21–23 +$944 → +$654), DD wahi $1,020.75.

| Day 11 ka sawaal | Net | 21–23 | 24–26 | Max DD | Ratio |
|---|---|---|---|---|---|
| **G073** (G070 batua + New York $20 + dhamaaka $40) | $7,766 | $3,561 | $4,205 | $982 | 1.44 |
| G066 (ab tak sabse aage) | $11,844 | $3,851 | $7,993 | $1,200 | 1.80 |
| Bina dhamaaka engine (batua + New York) | $6,619 | $3,135 | $3,483 | $945 | 1.28 |
| Bina New York (batua + dhamaaka) | $5,309 | $1,651 | $3,658 | $771 | 1.26 |
| Sirf New York + dhamaaka | $3,605 | $2,336 | $1,269 | $822 | 0.80 |
| G073, batua $300 | $11,555 | $4,768 | $6,788 | $1,346 | 1.56 |
| G073, teeno daanv 1.22 guna | $9,688 | $4,197 | $5,491 | $1,183 | 1.49 |
| G073, batua ka faisla 1 / 4 / 10 UTC | $9,792 / $8,043 / $8,437 | $3,574 / $3,618 / $3,347 | | $1,053 / $975 / $991 | 1.69 / 1.50 / 1.55 |
| G073, batua ka faisla 13 / 16 / 19 UTC | $8,386 / $8,359 / $8,201 | $3,232 / $2,671 / $2,751 | | $961 / $977 / $990 | 1.59 / 1.56 / 1.51 |
| **G074** (SL samay se kasta) | $6,366 | $654 | $5,713 | $1,021 | 1.14 |
| G074 bina ghadi (SL hamesha 2.5 ATR) | $7,065 | $352 | $6,713 | $1,202 | 1.07 |
| G074, ghadi ka check 1 / 4 / 10 / 13 / 16 / 19 UTC | $6,435 se $7,426 | $644 se $908 | | $1,016 se $1,066 | 1.15 se 1.33 |
| **G075** (weekend gap bharna) | −$31 | $109 | −$140 | $500 | −0.01 |
| G075 sirf BUY / sirf SELL | $492 / −$523 | $297 / −$188 | $195 / −$335 | $238 / $610 | 0.38 / −0.16 |
| **G076** (saal ka high) | $5,306 | −$183 | $5,490 | $1,170 | 0.83 |

**Nateeja:** G066 hi sabse aage (ratio). (1) **G073 surakshit roop hai:** sabse buri basket −$150 (G066 −$456), sabse badi 5 basket = kul ka 39% (G066 me 54%), 6 / 6 alag ghante par ratio 1.50+ aur dono hisse plus. Par barabar DD par bhi G066 se kam kamata hai. Dhamaaka (G032) achha saathi: DD +$37, net +$1,148. Selection bias: teeno engine dekhe hue nateeje se chune; spread 0.50 par net $6,108. 2021 ab bhi −$256 (batua −$219, dhamaaka −$61). "Batua $300" ka ank test ke BAAD dikha, isliye G073 nahi badla. (2) G074: ghadi 2021 ko −$448 se −$196 karti hai aur DD 15% ghatati hai, par profit 10% bhi; `min` setting ka koi asar hi nahi (padosi dono same), top 5 basket hatao to +$586. (3) G075: gold me upar wala gap bharta nahi, neeche wala zyada bharta hai (71% jeet, par sirf 35 basket; yeh ank test ke baad dikha). (4) G076: 21–23 me teeno line minus; faisla 10 / 13 UTC par woh hissa sirf +$13 / +$27, baaki ghanton me minus.

**Day 11 research (6 web call, poore: 3 khoj, 3 page):** Bianchi, Drew aur Fan (2016, commodity futures, sirf saaraansh): 52 hafte ke high wala momentum kharch ke baad bhi plus aur aam momentum se behtar → G076. Nam Nguyen ka blog (Mar 2025) Janse van Rensburg aur Van Zyl ke paper par (DJIA, NASDAQ 100, DAX; gold nahi): chhote-mazhle gap hamesha nahi bharte → G075 me loss ki hadd chhoti aur bade gap chhode. CXO Advisory (2013, 39 futures, 2000–2012): roz ke signal hafte wale se khaas behtar nahi; stop-loss wala hissa band tha. MQL5 ke weekend gap aur time stop wale blog khoj me dikhe, LOCK ke samay ke ank ho sakte hain isliye nahi khole. Koi ank ya setting nahi li gayi.

**Agle dino ke liye disha (naya ID, naya din):** G065 / G070 wale SL me profit + samay dono ki ghadi; G066 + dhamaaka engine (G032); neeche wale weekend gap ka BUY (G075 ka BUY hissa) saathi ki tarah, par trade bahut kam; 2021 ka minus ab bhi khula.
