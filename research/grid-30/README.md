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
