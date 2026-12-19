# HEDGE GRID — choppy market me DD kam karne ke 4 idea (15 Dec 2026)

Ankush ka sawaal (15 Dec 2026, timeline): "1 BUY / 1 SELL ulta-pulta hedge (GRIDHEDGEEA jaisa) choppy market me bahut bada DD bana deta hai — ATR gap ya aisa kuch kare to?"
Claude ne 4 idea diye: (1) badhta ATR gap ×1 / ×1.5 / ×2, (2) ADX < 20 par naya hedge nahi, (3) 1:1 lock (martingale nahi) + jeet ke paise se haar ka hissa kaatna, (4) max 4 level + 25–30% equity stop. Ankush: "Backtest shuru karo".

**Ek line me:** charon idea milkar DD **$6,500 → $2,750** aur khata khatam **6 baar → 0** karte hain, par system phir bhi **minus** hai (−$2,622 / 6 saal). 432 aas-paas ki setting me **ek bhi 2021–23 aur 2024–26 dono me plus nahi**. Sabse bada fayda **1:1 lock** (martingale band) se, doosra **ATR gap** se. **ADX filter se lagbhag koi fayda nahi.** → **EA abhi nahi.**

## Data aur kharcha
- **Dukascopy XAUUSD M1** bid + ask, 3 Jan 2021 → 4 Dec 2026 (26 lakh bar, `data/dukascopy/`). Gold 2021 me $1,670–1,960, 2026 me $3,426–5,597 (isliye fixed $5 gap 2026 me bahut chhota).
- Spread: **Dukascopy asli** (avg $0.41 2021 → $0.96 2026) aur **fixed $0.26** (Exness jaisa) — dono.
- Swap: $0.3 per 0.01 lot per raat, dono side, Wednesday ×3. Swap 0 (swap-free khata) alag dikhaya.
- Khata $5,000, lot 0.01 base. Khata 0 hua to "blown" gina aur naya $5,000 (net me ghata diya).

## Model (GRIDHEDGEEA v3.1 jaisa) — `bt.mjs`
- Pehla trade: Supertrend (H1, 10, 3) ki disha, ADX(14 H1) ≥ 22 (pichhla band H1, lookahead nahi), market par.
- Har trade ke baad ulta STOP: BUY @P → SELL STOP P − gap; SELL @P → BUY STOP P + gap.
- Lot 1.5x: 0.01, 0.02, 0.03, 0.05, 0.08, 0.12, 0.18, 0.27, 0.41, 0.50 max. Max 12 leg.
- Exit: **average TP** (net disha me breakeven + $5), **DD $1,000** (live setting) par sab band, **120 ghante** time stop.
- Weekend: Friday 08:30 UTC (2 PM IST) → Monday 01:30 UTC (7 AM IST) naya chain nahi.
- M1 bar ka raasta O → paas wala sira → doosra sira → C; level paar = usi level par bhare (open pehle se paar ho to open par = slippage). TP / stop ka price exact hal.
- News filter nahi (pichhle test me news-close se khaas fayda nahi tha).

### 4 idea ka model
- **ATR gap:** gap = ATR(14) × 1 (pehla hedge), × 1.5 (doosra), × 2 (uske baad). ATR **H1** (gold H1 ATR ~$5 2021 → ~$20–30 2026). M15 bhi jaancha (C2) — bura.
- **ADX filter:** ADX(14 H1) < 20 ho to pending STOP nahi bharta ("ruko"); ADX upar aaye aur price paar ho to market par.
- **1:1 lock:** har leg 0.01. **Pair close:** jeetne wale legs + sabse bura harne wala leg milkar ≥ +$0.50 ho to un sab ko band; bache legs se chain chalti rahe.
- **Hadd:** max 4 leg, chain floating ≤ −25% (ya 30%) of $5,000 par sab band (DD $1,000 ki jagah).

## Nateeja — 6 saal (`run.mjs`, raw `result.txt`)
| Version | Spread | Net | Max DD | Bura saal | IS 21–23 | OOS 24–26 | Legs | Blown |
|---|---|---|---|---|---|---|---|---|
| A plain fixed $5 gap | DK | −$324,442 | $9,816 | −$268,765 (2026) | −$17,913 | −$304,442 | 28,246 | 64 |
| A plain fixed $5 gap | $0.26 | −$23,037 | $14,427 | −$6,392 | −$15,021 | −$11,673 | 27,729 | 5 |
| **B GRIDHEDGEEA v3.1** (gap 5+2) | DK | **−$30,990** | **$6,487** | −$18,117 | −$5,054 | −$25,995 | 15,897 | **6** |
| B GRIDHEDGEEA v3.1 | $0.26 | −$8,034 | $7,595 | −$5,307 | −$2,999 | −$4,992 | 17,547 | 2 |
| C A + ATR H1 gap | DK | −$24,697 | $6,405 | −$7,662 | −$13,878 | −$12,282 | 7,717 | 5 |
| C A + ATR H1 gap | $0.26 | −$16,872 | $5,723 | −$4,979 | −$8,392 | −$7,192 | 8,141 | 3 |
| D A + ADX < 20 ruko | DK | −$319,425 | $9,816 | −$268,630 | −$16,943 | −$301,958 | 27,796 | 63 |
| D A + ADX < 20 ruko | $0.26 | −$18,618 | $14,178 | −$6,576 | −$13,220 | −$8,603 | 27,237 | 4 |
| E A + 1:1 lock + pair close | DK | −$10,358 | $5,034 | −$3,780 | −$1,992 | −$6,679 | 11,029 | 2 |
| E A + 1:1 lock + pair close | $0.26 | −$2,190 | $4,036 | −$732 | −$1,821 | −$368 | 10,210 | 0 |
| F A + max 4 + eq 25% | DK | −$18,531 | $5,446 | −$8,112 | −$4,745 | −$15,111 | 6,787 | 3 |
| F A + max 4 + eq 25% | $0.26 | −$14,312 | $5,450 | −$4,752 | −$7,606 | −$10,677 | 7,618 | 2 |
| **G SAB (ATR + ADX + lock + max 4 + eq 25%)** | DK | **−$2,622** | **$2,746** | −$721 | −$1,178 | −$1,443 | 3,515 | **0** |
| **G SAB** | $0.26 | **−$2,211** | **$2,329** | −$479 | −$1,014 | −$1,197 | 3,551 | 0 |
| G2 SAB par lot 1.5x (lock nahi) | DK | −$13,229 | $5,132 | −$6,155 | −$9,860 | −$8,730 | 5,505 | 2 |
| G3 SAB bina ADX | DK | −$3,000 | $3,105 | −$776 | −$1,513 | −$1,486 | 3,648 | 0 |
| G3 SAB bina ADX | $0.26 | −$1,850 | $2,113 | −$545 | −$1,212 | −$637 | 3,753 | 0 |
| B+ GRIDHEDGEEA + max 4 + eq 25% | DK | −$15,991 | $5,165 | −$7,094 | −$4,688 | −$10,969 | 6,554 | 3 |

(F2 = eq stop 30%: F jaisa hi, −$18,729 / DD $5,438. "Max DD" ek khate ki zindagi ka sabse bada gira; blown ke baad naye khate se dobara gina.)

### Har idea ka asar (A se tulna)
1. **ATR gap (C):** flip kam (legs 28k → 8k), DK par −$324k → −$25k. Akela phir bhi minus. Fixed $ gap 2026 jaise tez saal me bekaar; ATR se gap apne aap bada hota hai. **M15 ATR bura** (C2 −$56k) — H1 rakho.
2. **ADX < 20 ruko (D):** lagbhag **koi farak nahi** (−$319k vs −$324k). G3 (bina ADX) G jaisa hi. Wajah: chop me pending rokne se haarne wala leg bina hedge ke khula rehta hai, aur jab ADX upar aata hai tab tak price aage ja chuka hota hai.
3. **1:1 lock (E):** sabse bada akela fayda (−$324k → −$10k DK; $0.26 par −$2,190, blown 0). Martingale ke bina koi chain DD hadd tak nahi pahunchti. Par chain aksar 120 ghante tak atki rehti hai (E me 243 time stop) — yahi asli loss.
4. **Max 4 + eq stop (F):** blown 64 → 3, par akela minus. Lock ke saath eq stop **kabhi lagta hi nahi** (10% aur 25% ka nateeja same).
5. **Sab saath (G):** sabse kam DD ($2,329–2,746), 0 blown, har saal chhota minus (−$213 se −$721). Swap ($1,645) bada hissa: swap 0 par G = −$976 (DK) / −$564 ($0.26).

## Aas-paas ki 432 setting (`grid.mjs`, raw `grid-DK.txt`, `grid-0.26.txt`)
G ke aas-paas: time stop 24 / 72 / 120 / nahi × TP $5 / $10 / $20 × ATR mults (1/1.5/2, 1.5/2/2.5, 2/3/4) × max leg 2 / 3 / 4 × ADX 0 / 20 × eq 10% / 25% — sab 1:1 lock.
| Spread | Net plus | IS + OOS dono plus | 6/6 saal plus |
|---|---|---|---|
| Dukascopy | **0 / 432** | **0** | 0 |
| $0.26 | 18 / 432 | **0** | 0 |

Sabse achhi: **ATR × 2 / 3 / 4, TP $20, max 3 leg, 120 ghante** — $0.26: +$574, DD $951 (IS −$796 / OOS +$1,364); DK: −$45, DD $1,233. Swap 0 par $0.26 +$2,117 (DD $723), DK +$1,508 — **par 2021–23 phir bhi minus**, plus sirf 2024–26 ki gold tezi me. Yeh asal me hedge grid kam, "wide breakout" zyada hai (pair close 0 baar, 264 / 691 chain time stop par band). (`swap0.mjs`, raw `swap0-result.txt`.)

## Faisla
- **EA abhi nahi.** Charon idea DD kaafi ghataate hain (B $6,487 → G $2,746, blown 6 → 0), par koi bhi rup 6 saal plus nahi, aur koi bhi setting dono hisson (2021–23, 2024–26) me plus nahi.
- GRIDHEDGEEA v3.1 me agar kuch badalna hai to sabse bada fayda: **martingale band (sab 0.01)** + **ATR H1 gap** + **max 3–4 leg**. ADX "ruko" filter mat jodo.
- Swap-free khata ho to nuksan aadha se kam, par phir bhi plus nahi.
- Agar aage test karna ho: wide ATR gap (× 2/3/4) + TP $20 wala rup sirf PAPER par, kyunki plus sirf 2024–26 me hai.

## Seemayein
- Model GRIDHEDGEEA v3.1 ke likhe hue niyam se bana hai, EA ka code line-by-line nahi chalaya (MetaTrader yahan nahi). Supertrend (10, 3) maana gaya.
- Pair close bar close par jaancha (bar ke andar nahi). Stop order ka slippage sirf bar open gap par.
- Swap asli Exness table nahi (pata nahi chala); $0.3 aur $0 dono dikhaye.

---

# Part 2 — gold ka bada ek-tarfa move (19 Dec 2026)

Ankush (19 Dec 2026, timeline): GRIDHEDGEEA kuch mahine achha chala, par jab gold kuch dino me ek taraf bahut bada move karta hai to bada DD leta hai. **Sabse zaroori: DD ki pakki hadd, profit kam chalega.** Ulta trap kab khule, kya naya niyam lage?

**Ek line me:** bade move ka DD sabse zyada **"tez trend me ulta trap mat kholo"** niyam se ghatta hai (v3.1 ka sabse bura $6,253 → $1,005). Saath me 1:1 lot, ATR gap, chain stop $150 + 24 ghante ruko, aur khata stop $750 + 7 din ruko lagaane par **10 sabse bade move me sabse bura DD sirf $229–230**, 6 saal ka max DD **$6,487 → $1,744**, khata kabhi khatam nahi. Par 6 saal ka net **phir bhi lagbhag zero / minus** (DK −$473, $0.26 +$183), aur 2021–23 teeno saal minus. → DD ki hadd ho gayi, kamai pakki nahi. **EA badalna hai to PAPER pehle.**

## Sabse bade 10 ek-tarfa move (5 din, %)
Sab 2025–26 ke (gold $3,000–5,600, bahut tez). `trend.mjs`
| # | Tareekh (UTC) | Move |
|---|---|---|
| E1 | 8 → 13 Apr 2025 | +8.1% (+$243) |
| E2 | 12 → 16 Oct 2025 | +8.8% (+$353) |
| E3 | 23 → 28 Jan 2026 | +11.2% (+$553) |
| E4 | 29 Jan → 3 Feb 2026 | −10.3% (−$566) |
| E5 | 18 → 23 Mar 2026 | −11.2% (−$562) |
| E6 | 27 Mar → 1 Apr 2026 | +8.6% (+$379) |
| E7 | 5 → 10 Jun 2026 | −9.3% (−$415) |
| E8 | 5 → 10 Aug 2026 | +8.1% (+$330) |
| E9 | 19 → 24 Aug 2026 | +8.0% (+$347) |
| E10 | 16 → 20 Nov 2026 | −9.3% (−$362) |

## Naye niyam (`bt.mjs` options, sab ek-ek karke v3.1 par)
- **T1 tez trend me ulta trap band** (`trendBlock`): agla leg Supertrend (H1) ke khilaaf ho aur ADX(14 H1) ≥ 25 ho to pending STOP nahi bharta. Aakhri leg trend ki disha me hai, use chalne do. ADX gire ya ST palte, tab trap phir chalu (price paar ho to market par).
- **T2 lot hadd 0.05** (1.5x seedhi 0.05 par ruk jaati).
- **T3 chain stop $300 + 24 ghante ruko** (`ddUsd`, `cooldownH`).
- **T4 tez market break**: ATR(H1) ≥ 1.8 × pichhle 20 din ka ausat → naya chain nahi, ghaate wala chain band.
- **T5 din ka nuksan $200** → us din naya chain nahi.
- **T6 khata stop**: khata peak se $750 (15%) neeche → sab band + 7 din ruko (`acctDD`, bar ke andar exact price par).
- **T7 ATR(H1) gap** ×1 / ×1.5 / ×2.

## Nateeja — Dukascopy asli spread, $5,000, 6 saal (`trend-result.txt`, `trend-R-result.txt`)
| Version | Net | Max DD | Sabse bura chain | Bade move me sabse bura DD | Blown |
|---|---|---|---|---|---|
| **B GRIDHEDGEEA v3.1** | **−$30,990** | **$6,487** | −$1,267 | **$6,253** (E4) | 6 |
| T1 ulta trap band (ADX ≥ 25) | −$12,748 | $5,363 | −$1,073 | $1,005 | 2 |
| T2 lot hadd 0.05 | −$20,193 | $5,316 | −$1,069 | $2,161 | 4 |
| T3 chain stop $300 + 24h | −$20,952 | $5,120 | −$446 | $1,077 | 4 |
| T4 tez market break | −$26,667 | $6,655 | −$1,267 | $1,544 | 5 |
| T5 din ka nuksan $200 | −$23,341 | $7,488 | −$1,267 | $2,721 | 4 |
| T6 khata stop $750 + 7 din | −$14,414 | $6,196 | −$780 | $781 | 3 |
| T7 ATR gap | −$24,697 | $6,405 | −$1,206 | $1,482 | 5 |
| C1 T1 + T2 + T3 | −$12,433 | $5,037 | −$387 | $478 | 2 |
| C2 C1 + T6 | −$10,035 | $5,333 | −$360 | $410 | 2 |
| C3 1:1 lock + ATR gap + T1 + stop $300 + T6 | −$3,537 | $3,682 | −$300 | $478 | 0 |
| C4 C3 + ATR ×2/×3/×4, TP $20, max 3 leg | −$1,126 | $2,002 | −$304 | $379 | 0 |
| **R C4 par chain stop $150** ⭐ | **−$473** | **$1,744** | **−$163** | **$229** | **0** |

Fixed spread $0.26: B −$8,034 / DD $7,595 / bade move $2,474 · C4 −$915 / $2,180 / $380 · **R +$183 / DD $1,934 / bade move $230**.
R saal-dar-saal (DK): 2021 −$660 · 2022 −$608 · 2023 −$174 · 2024 +$193 · 2025 +$104 · 2026 +$672.

## Aas-paas ki 216 setting (`trend-grid.mjs`, raw `trend-grid.txt`)
trend ADX 20 / 25 / 30 × chain stop $150 / 300 / 500 × lot (1:1 ya hadd 0.03) × gap (5+2, ATR ×1/1.5/2, ATR ×2/3/4 max 3) × TP $5 / $20, sab me 24h ruko + khata stop $750.
| Spread | Net plus | IS + OOS dono plus | 6/6 saal plus |
|---|---|---|---|
| Dukascopy | 0 / 108 | **0** | 0 |
| $0.26 | 3 / 108 | **0** | 0 |
1:1 lock har baar lot hadd 0.03 se behtar. Plus wali setting sirf 2024–26 me plus.

## Ankush ke sawaal ka jawab
- **Ulta trap kab khule?** Jab trend tez na ho. Supertrend (H1) agle leg ke khilaaf aur ADX ≥ 25 ho to trap mat bharo — aakhri leg trend ke saath hai, use TP tak jaane do. Yeh akela niyam bade move ka DD 6× kam karta hai. (15 Dec ka "ADX < 20 par ruko" ulta tha aur bekaar nikla; yeh "tez trend me ruko" hai.)
- **DD ki pakki hadd kaise?** Teen parat: (1) har chain ka stop $150 (lot 1:1 hone se gap me bhi ~$163 se zyada nahi gaya), (2) stop ke baad 24 ghante naya chain nahi, (3) khata peak se $750 gire to sab band + 7 din ruko. Isse 10 sabse bade move me sabse bura DD $230.
- **Martingale (1.5x)** hi bade DD ki jad hai: lot 0.41 tak jaata hai. 1:1 rakho.
- **Kya kaam nahi aaya:** din ka nuksan limit (T5), tez market break (T4) — akele kamzor.

## Faisla
- Bade move ka DD **hal ho gaya** (R: $229 vs v3.1 $6,253), poore 6 saal ka max DD $1,744 (v3.1 $6,487).
- Par kamai **pakki nahi**: 6 saal net DK −$473 / $0.26 +$183, 2021–23 minus, koi setting dono hisson me plus nahi. Bacha DD dheere-dheere ka ghaata hai (2021–22), bada move nahi.
- Agar GRIDHEDGEEA me lagana hai: **R wale niyam** (1:1 lot, ATR H1 gap ×2/×3/×4, max 3 leg, TP $20, tez trend me ulta trap band ADX 25, chain stop $150 + 24h, khata stop $750 + 7 din) — **pehle demo / PAPER**.

## Seemayein (Part 2)
- "Khata stop" ke baad naya ginti shuru hoti hai, isliye do stop lagaataar = $1,500 tak gir sakta hai (6 saal me R me 3 khata-stop).
- Daily target (v3.1 ka $50 option) model me nahi.
- Baaki seemayein Part 1 jaisi (model niyam se, EA code nahi; swap $0.3).

---

# Part 3 — DD bhi kam, kamai bhi (19 Dec 2026)

Ankush (19 Dec 2026): "DD ki shart poori ho gayi, lekin kamai bhi to honi chahiye. Aisa raasta banao ki DD bhi kam rahe aur kamai bhi ho."

**Ek line me:** kamai **hedge se nahi, trend wale trade ko trailing se daudaane se** aati hai. Sabse achha rup **P** = hedge band, sirf ek 0.01 trend trade (Supertrend H1 + ADX ≥ 22, 7–17 UTC), fixed TP nahi, ATR trailing (1.5 ATR aage jaaye to chalu, 0.5 ATR wapas aaye to band), stop $150: **6 saal +$1,961, max DD $578, bade move me sabse bura DD $344** ($0.26: +$2,418, DD $483). Par 2021–23 sirf **+$60** aur aas-paas ki setting (ADX 25 / 30, ya session ke bina) 2021–23 me minus. → kaagaz par dono shart poori, par **kamzor / curve-fit ka khatra**, aur jaisa hi hedge leg (2–3) jodo, koi bhi setting dono hisson me plus nahi.

## Naye options (`bt.mjs`)
- `trailStart`, `trailGap`: basket net disha me trailStart aage jaaye to trailing chalu, sabse achhe price se trailGap wapas = sab band (bar ke andar exact). Har naye leg par trailing nayi.
- `atrUnits`: dist / trailStart / trailGap = ATR(H1, chain shuru par) ke guna (2021 me ATR ~$5, 2026 me ~$20–30).
- `noTP`: fixed avg TP band, sirf trailing / stop.
- `sess`: naya chain sirf [from, to) UTC ghante me.

## 864 setting (`profit-grid.mjs`, raw `profit-grid.txt`)
R (Part 2) ke upar: ADX 22 / 25 / 30 × max leg 1 / 2 / 3 × trailing shuru 0.5 / 1 / 1.5 ATR × trailing gap 0.5 / 1 / 1.5 / 2 ATR × gap ATR ×1/1.5/2 ya ×2/3/4 × session 7–17 UTC ya poora din × spread DK / $0.26. (max leg 1 par gap ka farak nahi, isliye wahan har setting do baar.)
| Max leg | Spread | Net plus | 2021–23 aur 2024–26 dono plus | Sabse achha net |
|---|---|---|---|---|
| **1 (hedge nahi)** | DK | 37 / 72 | **5** | +$1,961 |
| 1 | $0.26 | 42 / 72 | 8 | +$2,418 |
| 2 | DK | 2 / 144 | **0** | +$96 |
| 2 | $0.26 | 13 / 144 | 0 | +$358 |
| 3 | DK | 17 / 144 | **0** | +$697 |
| 3 | $0.26 | 46 / 144 | 0 | +$1,242 |
Dono spread par dono hisse plus: sirf 5 alag setting, **sab ADX 22 + session 7–17 UTC + max 1 leg**. ADX 25 par 0/12, ADX 30 par 0/12, session ke bina 0/36.

## Mukhya rup — DK, $5,000, 6 saal (`trend-P-result.txt`, `trend-P3-result.txt`)
| Rup | Net | Max DD | Bade move me sabse bura DD | Saal-dar-saal |
|---|---|---|---|---|
| B GRIDHEDGEEA v3.1 | −$30,990 | $6,487 | $6,253 | 6/6 minus |
| R (Part 2, DD wala) | −$473 | $1,744 | $229 | 3 minus (21–23) |
| **P 1 trend trade + trailing** ⭐ | **+$1,961** | **$578** | $344 | 21 +141 · 22 +81 · 23 −161 · 24 −153 · 25 +495 · 26 +1,558 |
| P3 max 3 leg hedge + trailing | +$672 | $781 | $344 | 21–24 minus, 25–26 plus |
$0.26 par: P +$2,418 / DD $483 (2021–23 +$224) · P3 +$1,242 / DD $685 (2021–23 −$399).

## Ankush ke sawaal ka jawab
- **Hedge grid se DD kam + kamai?** Is data par **nahi mila**. Har bar hedge leg jodne par 2021–23 minus.
- **Kamai kahaan se aati hai?** Trend wale trade ko jaldi band na karke trailing se daudaane se (fixed TP $5–20 hata kar). Gold ke 2025–26 ke bade trend me isi se kamai.
- **Sabse achha rup (P):** ek 0.01 trade, Supertrend H1 ki disha, ADX ≥ 22, sirf 12:30 PM – 10:30 PM IST, 1.5 ATR profit par trailing chalu, 0.5 ATR wapas = band, stop $150, $750 khata stop.
- **Khatra:** 2021–23 lagbhag barabar (+$60); poori kamai 2025–26 se (+$2,053), baaki 4 saal mila kar −$92. ADX 22 → 25 badalte hi 2021–23 minus. Gold ka bada trend na rahe to yeh bhi lagbhag zero ho sakta hai. Trailing tez market me slippage le sakta hai (model me bar ke andar exact maana).

## Faisla
- DD + kamai dono ka sabse paas wala rup **P** hai, par woh hedge grid nahi, trend trade hai, aur 2021–23 ka nateeja kamzor hai.
- GRIDHEDGEEA me hedge chain rakhte hue koi setting dono hisson me plus nahi.
- Agla kadam (Ankush chune to): P ko EA me PAPER / demo par 1–2 mahine, phir faisla. Live nahi.
