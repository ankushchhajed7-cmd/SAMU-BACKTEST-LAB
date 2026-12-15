# LONG-HOLD GOLD — "ek trade lagao, hafte me ek baar dekho" (15 Dec 2026)

Ankush ka idea (15 Dec 2026, timeline): $2,000 (ya $5,000) khata, 4 hisse, har trade **0.01 lot**, TP **$100** (ya $50), **SL nahi**.
Badi tezi ke baad SELL / badi girawat ke baad BUY. Trade $500 tak atke to agla hissa naya trade. Baaki trades ke profit se atka trade band.
Hafte me ek baar dekhna (set and forget). News se pehle trade profit me ho ($10–15 bhi) to band. Saath me 2 aur idea: **HEDGE** (ulta trade) aur **BOTH** (BUY + SELL saath).

**Ek line me:** Ankush ka "ulta trade" (tezi par SELL, girawat par BUY) dono khaton ko 2025 me khatam kar deta. Jo chala woh **trend ke saath** trade hai (tezi me BUY, mandi me SELL) + **trend palatne par band** — 6 saal +$2,037, 14 saal +$2,756, sabse bura floating −$1,453. Par "kabhi loss nahi" **mumkin nahi**: SL ke bina 2015 ki ek SELL 11 saal atki rahi.

## Data
- **Dukascopy XAUUSD M1** bid + ask, 3 Jan 2021 → 4 Dec 2026 (`data/dukascopy/`, 26 lakh bar). Limit fill, TP, swap minute-wise.
- **Stress:** Alpha Vantage gold daily close, 2 Jan 2012 → 14 Dec 2026 (`data/XAU_D1_close_AV_2012_2026.csv`). Sirf close = TP bhi sirf din ke close par (kada test). Isme 2011–15 ki 45% girawat ka aakhri hissa aur 2026 ki 35% girawat dono hain.
- Swap: Exness XAUUSD ka asli swap pata nahi chala (Exness page par table khaali). Isliye $0 (swap-free), $0.3 aur $0.5 per din per 0.01 lot — dono side kata (kada).

## Backtest niyam (sab variants)
- **Har Monday** (week ka pehla bar): (1) atka trade pool se band? (2) trend exit? (3) pichhla pending hatao, (4) signal ho to **Buy Limit / Sell Limit + TP** (agle Monday tak).
- Signal daily chart se (pichhle band din tak, lookahead nahi): SMA20, SMA100, ATR20.
  - **MR** (Ankush ka idea): price > SMA20 + k·ATR → SELL LIMIT; price < SMA20 − k·ATR → BUY LIMIT (a·ATR door).
  - **MRT**: MR, par sirf trend ki disha me.
  - **TR** (trend pullback): SMA20 > SMA100 → BUY LIMIT; neeche → SELL LIMIT (a = 0 → Monday ke price par).
  - **RND**: sikka (control).
  - **BOTH**: BUY + SELL saath; jo TP par pahunche woh band, doosra apne TP ka wait (koi SL nahi).
- Hisse: naya trade tabhi jab koi khula nahi, ya har khula trade −$500 ya zyada me ho (4 tak).
- Pool: atke trade ke baad khule trades ka TP profit uske pool me; Monday ko pool + floating ≥ 0 → atka band (kul 0).
- Exits (test): **FLIP** = Monday ko trend (SMA20 vs SMA100) trade ke khilaaf ho gaya to band (profit ho ya loss) · **NEWS$10** = NFP (har mahine pehla Friday 12:00 UTC) / FOMC (17:00 UTC) se pehle trade +$10 ya zyada ho to band (loss me kabhi nahi; FOMC tareekhein yaad se, approx) · **SL$500 / SL$1000** = door ka SL.
- **HEDGE@X tpY slZ** (Ankush ka hedge, number main ne maane kyunki message me saaf nahi tha): main trade −$X par ulta 0.01 (stop order), hedge +$Y par band (profit pool me), market $Z wapas palte to hedge hatao (−$Z); agle Monday phir taiyaar.

## Nateeja — 6 saal M1 (2021 → 4 Dec 2026), swap $0.5/din
| Plan | Trade | Net | Sabse bura floating | $2k khata | $5k khata | Pakka loss | Sabse lamba |
|---|---|---|---|---|---|---|---|
| **MR** k1.5 TP $100 (Ankush ka idea) | 22 | **−$3,267** | −$10,172 | khatam Apr 2025 | khatam Oct 2025 | 0 (par khula −$3,428) | 1,139 din |
| MR TP $50 | 19 | −$5,248 | −$11,597 | khatam | khatam | 0 | 1,461 din |
| MR + HEDGE@200 | 25 | −$149 | −$4,964 | min −$783 (khatam) | min $2,217 | 4 (−$3,968) | 623 din |
| **BOTH** TP $100 | 14 | −$5,054 | −$11,283 | khatam | khatam | 0 | 1,090 din |
| RND (sikka) | 17 | −$4,304 | −$10,989 | khatam | khatam | 0 | 1,426 din |
| TR TP $100 (bina exit) | 51 | +$1,863 | −$1,453 | min $1,474 | min $4,474 | 1 (−$996) | 630 din |
| TR TP $50 (bina exit) | 71 | +$2,212 | −$1,061 | min $1,528 | min $4,528 | 2 (−$387) | 396 din |
| **TR + FLIP TP $100** ⭐ | 72 | **+$2,037** | −$1,453 | min $1,357 | min $4,357 | 14 (−$2,561) | 133 din |
| TR + FLIP TP $50 | 106 | +$1,404 | −$905 | min $1,492 | min $4,492 | 15 (−$2,397) | 88 din |
| TR + FLIP + NEWS$10 TP $100 | 85 | +$2,008 | −$1,453 | min $1,428 | min $4,428 | 14 | 96 din |
| TR + HEDGE@300 TP $100 | 52 | +$2,399 | −$1,382 | min $1,263 | min $4,263 | 1 (−$498) | 630 din |
| TR + FLIP + HEDGE@300 TP $100 | 72 | +$2,464 | −$1,382 | min $1,357 | min $4,357 | 14 | 133 din |
| BOTH + FLIP TP $100 | 138 | +$1,633 | −$1,598 | min $1,353 | min $4,353 | 45 (−$4,935) | 133 din |

(Swap $0 par TR + FLIP TP $100 = +$2,897; swap $1 par +$1,178.)

## Stress — 14 saal daily close (2012 → 2026), swap $0.3/din
| Plan | Net | Sabse bura floating | Sabse lamba | Kya hua |
|---|---|---|---|---|
| MR TP $100 | −$7,047 | −$12,818 | 2,681 din | dono khate khatam |
| TR TP $100 (bina exit) | −$2,253 | −$4,421 | **3,920 din** | **SELL 20 Jul 2015 @ $1,098 → 11 saal atki**, Apr 2026 me pool se −$3,661 par band; $2k khata khatam (Mar 2024) |
| TR TP $50 (bina exit) | −$2,582 | −$4,423 | 3,983 din | 2026-03 ki BUY @ $5,013 abhi bhi −$1,349 |
| TR + SL $1000 TP $100 | +$997 | −$972 | 3,150 din | $2k khata min $6 |
| **TR + FLIP TP $100** ⭐ | **+$2,756** | **−$940** | 224 din | 40 chhote loss (−$3,651), dono khate surakshit |
| TR + FLIP TP $50 | +$1,326 | −$664 | 133 din | |
| TR + FLIP + HEDGE@300 | +$2,455 | −$940 | 224 din | hedge se fayda nahi |
| BOTH + FLIP TP $100 | +$954 | −$907 | 224 din | 97 chhote loss |

## Ankush ke sawaal ka seedha jawab
- **TP $100 ya $50?** Trend + FLIP ke saath **$100 behtar**: 6 saal +$2,037 vs +$1,404, 14 saal +$2,756 vs +$1,326. $50 jaldi band hota hai (median 7 vs 11 din) par kamai kam.
- **$2,000 ya $5,000?** 0.01 lot par kamai same, sirf jhatka alag. TR + FLIP me sabse bura floating ~$1,450 (2026-03, ek hafte me gold ~$900 tak chala). $2,000 par yeh 73% DD, $5,000 par 29%. **$5,000 behtar** (neend ke liye).
- **4 hisse?** TR + FLIP me kabhi 2 se zyada trade saath khule nahi. 4 hisse ki zaroorat nahi padi; max 2 rakhna kaafi.
- **Ek hafte me ek baar?** Haan, sab niyam Monday check par chale. Weekly range median $72, P90 $234, sabse bada $917 (2021–2026).
- **+$25 pehle mila ya −$100 pehle?** TR + FLIP: ~81% trade pehle +$25 tak gaye. Haath se jaldi band (+$25) ka option hamesha khula.
- **News se pehle profit me band?** Fayda nahi mila: +$2,037 → +$2,008. Rakh sakte ho, par zaroori nahi.
- **Hedge?** Ulta-trade (MR) me hedge ne nuksan ghataya (−$3,267 → −$149) par fir bhi minus aur $2k khata khatam. Trend plan me hedge@300 ne 6 saal me thoda badhaya (+$2,399) par 14 saal me ghataya (+$934 bina FLIP). Hedge ka swap bhi dugna kat'ta hai. **Hedge = loss lock**, galat time par hatao to dono taraf loss.
- **BUY + SELL saath (BOTH)?** Ek side TP par band hote hi doosri $100 ulti atak jaati hai. Bina exit ke dono khate khatam (−$5,054). FLIP ke saath plus, par 45 pakke loss.
- **Kabhi loss nahi?** Data kehta hai **nahi**. Bina SL ka koi bhi plan kabhi na kabhi saalon atakta hai (2015 SELL 11 saal; 2026 BUY @ $5,013 abhi tak −$1,349). Trend palatne par chhota loss lena (avg −$183, sabse bura −$617) hi badi atkan se bachata hai.
- **Kamai kitni?** TR + FLIP TP $100, 6 saal: ~$345/saal (≈$29/mahina). Saal-wise (swap $0.5): 2021 −$166 · 2022 −$141 · 2023 −$175 · 2024 +$422 · 2025 +$1,524 · 2026 +$721. 15 saal me 7 saal halka minus (sabse bura 2015 −$450, 2021 −$432), kamai badi chaal wale saalon me (2013, 2020, 2024–26).

## Final niyam (sujhaav) — "TR + FLIP, TP $100"
1. **Har Monday subah** daily chart: SMA20 aur SMA100 (close).
2. SMA20 > SMA100 → **BUY** (Monday ke price par / Buy Limit paas me), **TP = entry + $100**. SMA20 < SMA100 → **SELL**, **TP = entry − $100**. Lot 0.01. Broker SL nahi.
3. Naya trade tabhi jab koi khula nahi, ya khula trade −$500 ya zyada me ho. Max 2 trade.
4. **Har Monday trend dekho:** trade ke khilaaf ho gaya (BUY khula aur SMA20 < SMA100, ya ulta) → **band**, profit ho ya loss. Yahi asli bachav hai.
5. Atka trade aur doosre trade ka profit: Monday ko pool + floating ≥ 0 → band.
6. Optional: NFP / FOMC se pehle +$10 ya zyada profit → band.
7. Swap: MT5 me XAUUSDm → Specification se long/short swap dekho; swap-free ho to kamai ~40% zyada.

Is hafte (14 Dec close $3,664, SMA20 $3,675 < SMA100 $4,117) niyam **SELL side** kehta hai.

## Sources (padhe gaye)
1. [WisdomTree / Kitco — gold ke sabse bade jhatke (2013 −9% ek din, 2026 $5,595 → $5,000 se neeche)](https://www.kitco.com/news/article/2026-02-10/golds-most-extreme-drawdowns-signal-tactical-reassessments-not-durable)
2. [World Gold Council — gold ke 5 bear market (2011 → 2015 −42%)](https://www.gold.org/goldhub/research/whats-bear-case-gold-historical-perspective/19836)
3. [ChartRow — gold drawdowns (2011 peak se 8.9 saal paani me; 2026 −34.9% tak)](https://chartrow.com/gold/drawdown)
4. [Market Index — gold crash ke baad wapsi (1990 se 16 baar 5%+ girawat)](https://www.marketindex.com.au/news/do-gold-and-silver-bounce-back-after-crashes-heres-what-the-data-shows)
5. [MQL5 blog — 1,321 gold strategy test (bounce/mean reversion fail, breakout/trend OOS me tika)](https://www.mql5.com/en/blogs/post/782288)
6. [Algomatic — gold mean reversion H2 (trend filter + stop ke saath)](https://algomatictrading.substack.com/p/strategy-7-a-mean-reversion-gold)
7. [FXNX — XAUUSD swap ka hisaab (0.01 lot ≈ $0.33–0.37/raat example, Wednesday triple)](https://fxnx.com/en/blog/xauusd-swap-rates-table-nightly-long-short-cost-per-lot)
8. [Exness commodities page — swap table khaali, swap-free account par nirbhar](https://www.exness.com/commodities/)
9. [Exness Help Center — Islamic countries swap-free status](https://get.exness.help/hc/en-us/articles/18055079599132-Swap-free-status-Islamic-countries)
10. [TradingBeasts — Exness swap-free list me XAUUSD; raat bhar bade trade rakhne par status ja sakta hai (third party, Exness se confirm nahi)](https://tradingbeasts.com/exness-islamic-account-review/)

## Files
`bt.mjs` (engine + `--selftest`), `run.mjs` (grid, exits, start saal, stress → `result.txt`, `results.json`), `variants.mjs` (HEDGE + BOTH → `variants-result.txt`), `data/XAU_D1_close_AV_2012_2026.csv`.

## Seemayein
- M1 path: bar ke andar ek hi bar me TP aur fill nahi gina; hedge wale floating bar close par.
- Stress sirf close par — asli me TP kuch jaldi lagte.
- News tareekhein approx (NFP = pehla Friday, FOMC yaad se).
- 6 saal me 2024–2026 ki badi tezi/mandi hi zyada kamai laayi; aage aisi chaal na mile to kamai kam.
- Swap ka asli number Exness MT5 se lena baaki.


---

# Part 2 — H4/D1 trend + H1 entry + breakeven (15 Dec 2026, Ankush ka call)

**Ek line me:** H4 trend + H1 entry + trend palte to band + door ka SL $500 + TP $100 = 6 saal **+$1,981**, sabse bada DD **$821** (weekly plan: +$2,037, floating −$1,453). **$20–25 par breakeven nuksan karta hai** (+$1,981 → +$1,079 / +$1,169). Par 2021–23 me 144 me se ek bhi setting plus nahi; kamai sirf 2024–26 ki badi chaal se.

## Niyam (`h1.mjs`)
- Disha: **D1** = SMA20 > SMA100 (band din) · **H4** = EMA50 > EMA200 (band H4).
- Entry H1 band par, agle minute me: **rsi** = uptrend me RSI14 40 ke neeche se upar → BUY, downtrend me 60 ke upar se neeche → SELL · **ema** = close EMA20 ke paar.
- Ek waqt ek trade, 0.01 lot, $2,000.
- Exit: TP $100 / $50 · breakeven $20 / $25 (aur $40 / $50 / $60) = SL entry + $0.50 · hard SL $0 / $300 / $500 · **FLIP** = bada trend ulta → band · NEWS (NFP / FOMC se pehle +$10 → band).
- Kharcha: Dukascopy asli bid/ask spread + $0.30 slip per trade + swap $0.5/din.
- Out-of-sample: **IS = 2021–2023**, **OOS = 2024 → 4 Dec 2026**. Control: random disha (wahi RSI timing, wahi exits).

## Nateeja (144 setting, `h1-result.txt`, `h1-results.json`)
| Setting | Trade | Net | 2021–23 | 2024–26 | Bada DD | Sabse kam equity ($2k) | Loss | Sabse lamba |
|---|---|---|---|---|---|---|---|---|
| Weekly TR + FLIP TP $100 (Part 1) | 72 | +$2,037 | −$482 | +$2,519 | floating −$1,453 | $1,357 | 14 | 133 din |
| **H4 rsi TP $100 SL $500 FLIP** ⭐ | 120 (1.7/mahina) | **+$1,981** | −$151 | +$2,136 | **$821** | **$1,617** | 55 (sabse bura −$435) | 57 din |
| H4 rsi TP $100 BE $20 | 256 | +$1,079 | −$262 | +$1,342 | $618 | $1,546 | 172 | 57 din |
| H4 rsi TP $100 BE $25 | 213 | +$1,169 | −$216 | +$1,389 | $697 | $1,592 | 137 | 57 din |
| H4 rsi TP $100 BE $50 | 161 | +$1,829 | −$237 | +$2,070 | $696 | $1,571 | 94 | 57 din |
| H4 rsi TP $100 BE $60 | 150 | +$2,140 | −$224 | +$2,368 | $597 | $1,584 | 82 | 57 din |
| H4 rsi TP $50 SL $500 FLIP | 182 | +$1,606 | −$42 | +$1,653 | $597 | $1,627 | 55 | 51 din |
| D1 rsi TP $100 SL $500 FLIP | 80 | +$1,709 | −$235 | +$1,949 | $1,316 | $1,609 | 19 | 132 din |
| D1 rsi TP $100 BE $20 | 199 | +$557 | −$219 | +$777 | $1,326 | $1,624 | 125 | 87 din |

Saal-wise (H4 rsi TP $100 SL $500 FLIP): 2021 −$309 · 2022 +$35 · 2023 +$120 · 2024 +$100 · 2025 +$1,161 · 2026 +$1,100.

**Ausat (144 setting):** BE $0 +$293 · BE $20 −$184 · BE $25 −$90 · FLIP +$848 vs bina FLIP −$835 · SL nahi −$1,049 · SL $300 +$517 · SL $500 +$551 · rsi +$339 vs ema −$326 · D1 +$40 vs H4 −$27 (par H4 ka DD kam).
**IS aur OOS dono plus: 0 / 144.** Random disha control: 12 me se 10 minus (−$6,755 se +$394).

## Kya seekha
1. **Breakeven $20–25 gold me bahut paas hai.** H1 par gold aksar +$20 jaakar wapas entry aata hai; trade $0 par band ho jaata hai aur badi jeet kat jaati hai. $50–60 par BE nuksan nahi karta (BE $60 +$2,140, par yeh number dekh kar chuna gaya; padosi $50 +$1,829, $40 +$1,491).
2. **Trend palte to band (FLIP)** sabse zaroori niyam: iske bina ausat minus.
3. **Door ka SL $300–500** bina SL se behtar (bina SL ausat −$1,049).
4. **H4 trend + H1 entry** weekly plan jitna kamata hai, par DD aadha ($821 vs $1,453) aur trade 57 din se zyada nahi khula.
5. **Sach:** 2021–2023 me har setting minus ya 0 ke paas. Kamai 2025–26 ki badi chaal se aayi. Shant saal me halka minus maan ke chalo.
6. H1 entry hafte me ek baar dekh kar nahi ho sakti: iske liye VPS par EA ya har ghante ka alert chahiye.
7. News se pehle profit me band: +$175 → +$87 (fayda nahi). Slip $1 par +$63, swap $0 par +$1,047 (H4 TP $50 BE $20 SL $500 bina FLIP, jo 2021–23 par sabse achhi thi).

## Sujhaav (Part 2)
**H4 EMA50/200 trend · H1 RSI14 40/60 pullback entry · TP $100 · SL $500 · H4 trend palte to band · breakeven nahi (ya $50+).** Pehle PAPER, phir 0.01 real.
