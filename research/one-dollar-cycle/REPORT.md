# $1 CYCLE (BUY + SELL scalp) — Backtest Report

**SAMU Backtest Lab v0.9.23 · 10 Dec 2026** · Script: `research/one-dollar-cycle/bt.mjs`

## Faisla: ❌ FAIL — live ke laayak nahi

Chhote samay mein (Exness 101 din) har din kuch dollar aate hain. Par lambe data par ek atka cycle mahino tak khula rehta hai. Gold ki badi rally mein atki SELLs ka loss **−$1,000 se −$6,800 tak** jaata hai (0.01 lot par). Saal bhar ka kamaaya sirf $0–$900 hai.

## Rules (Ankush, 10 Dec 2026)

1. Cycle manually lagta hai: BUY 0.01 (example 100). Backtest mein 24 ghante chala, cycle band hote hi turant naya.
2. Akeli BUY par +$1 (101) aate hi cycle TP.
3. 98 tak sirf dekhna. Phir har $1 par SELL: 97, 96, 95… (0.01 lot). Kisi level ki SELL tab khulti hai jab price us level tak neeche aaye aur us level ki SELL pehle se khuli na ho.
4. SELL close: akeli, jodi, tikdi ya chaukdi, jo bhi SELLs milkar **≥ +$1** ho jaayein, woh saath band. Atki loss wali SELL bhi jod mein nikal sakti hai.
5. Cycle net (band SELL ka kamaaya + BUY + khuli SELLs) ≥ +$1 hote hi sab band.
6. **Daily TP $15:** din ka profit $15 hote hi us din naya cycle nahi. Din 00:00 IST se badalta hai.
7. Koi SL nahi, aur koi news ya time filter nahi.

**Data:** Dukascopy XAUUSD M1 2021 → 4 Dec 2026 (bid + ask) aur Exness XAUUSDm M1 (10 Aug → 19 Nov 2026, spread column). Har M1 bar ke andar price ka raasta $0.05 ke kadam mein chalaya.

## Natije (0.01 lot, $ mein)

### Exness 101 din (10 Aug → 19 Nov 2026)

| Variant | Cycles | Kamaaya | $/din | $15 wale din | Sabse bura floating | Sabse lamba cycle |
|---|---|---|---|---|---|---|
| **A Owner** | 565 | **+$593** | 6.8 | 29 / 87 | **−$746** | 15 din |
| A, spread $0.26 | 623 | +$646 | 7.4 | 33 | −$247 | 15 din |
| E, atki SELL pehle | 489 | +$556 | 6.4 | 26 | −$419 | 11 din |

Isi khidki par Dukascopy data se Owner rule: **+$204**, floating **−$1,483**. Yaani natija spread aur raaste par bahut nirbhar hai.

### Har saal naye sire se (Dukascopy, Owner rule)

| Saal | Kamaaya | Saal ke end par khula atka cycle | Sabse bura floating |
|---|---|---|---|
| 2021 | +$106 | −$785 (8 Mar se atka) | −$1,022 |
| 2022 | +$165 | −$211 | −$578 |
| 2023 | +$45 | −$256 | −$1,077 |
| 2024 | +$94 | −$644 (14 Feb se atka) | −$809 |
| 2025 | **$0** | **−$6,806** (1 Jan se atka, poora saal ek bhi cycle band nahi) | −$7,735 |
| 2026 | +$481 | −$1,077 | −$1,086 |

Lagataar 2021–2026 (bina reset): 6 saal mein sirf **147 cycle (+$147)**. 28 Sep 2022 ka cycle aaj tak band nahi hua: −$2,187, aur max DD −$3,990.

## Kyon fail hua

1. **Atki SELL BUY ko lock kar deti hai.** Price 95 par SELL khuli, phir upar chala gaya. Ab BUY ka plus aur SELL ka minus saath-saath badhte hain, isliye cycle net vahi ka vahi rehta hai. Nayi SELL sirf entry se $3 neeche khulti hai, to price wapas neeche na aaye tab tak cycle kabhi band nahi hota.
2. **2 ya zyada SELL atak gayi to account net SHORT ho jaata hai.** 1 BUY ke saamne 2–19 SELL khuli raheen (max 19). Gold ki rally (2025: +60%) mein har $1 upar par $1–18 ka loss hota hai.
3. **Jodi rule lagta hi nahi.** SELL ka gap $1 hai aur TP bhi $1, isliye jab ek SELL +$1 par hoti hai tab agli taaza SELL lagbhag $0 par hoti hai. 6 saal mein jodi close sirf 2 baar hua. Variant E (atki SELL ke saath hi band) mein 125 baar laga, par loss phir bhi −$1,597 tak gaya.
4. **Kamai aur risk ka balance ulta hai.** Har cycle +$1 deta hai, jabki ek atka cycle −$500 se −$6,800 tak le jaata hai. Ek bura cycle 500 se 6,800 achhe cycles ka kamaaya kha jaata hai.
5. $15 daily TP se kuch nahi bachta. Daily TP band karne (C) par bhi natija lagbhag same raha (+$166 / 6 saal).

## Variants (Dukascopy 2021–2026, lagataar)

| Variant | Cycles / kamaaya | Max DD | Note |
|---|---|---|---|
| A Owner | 147 / +$147 | −$3,990 | Sep 2022 se atka |
| A, spread $0.26 | 159 / +$159 | −$3,983 | |
| B, jodi rule OFF | 145 / +$145 | −$1,989 | Jodi rule ka asar nahi ke barabar |
| C, daily TP OFF | 166 / +$166 | −$3,990 | |
| D, pehli SELL 98 par | 123 / +$123 | −$1,991 | |
| E, atki SELL pehle | 170 / +$170 | −$1,597 | |

## Agla kadam (Ankush decide kare)

Isse bachane ke liye ek hard rule chahiye, jaise:

- **Cycle SL** (net −$X par sab band), ya
- **Max khuli SELL** (jaise 2), ya
- Atki SELL ko kuch ghante baad band karna.

Inke bina ye strategy live par nahi chalani chahiye. Aap jo rule chuno, uska backtest isi Lab mein `bt.mjs` se ho jaayega.

Raw: `result.txt` / `results.json` (lagataar), `fresh-result.txt` / `fresh-results.json` (har saal naya). Selftest: `node research/one-dollar-cycle/bt.mjs --selftest`.
