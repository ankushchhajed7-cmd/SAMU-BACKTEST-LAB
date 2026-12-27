# 7 MT4 indicator ki jaanch + SAMU Levels v1.00 (27 Dec 2026)

**Ankush, 27 Dec 2026:** 7 MT4 file bheji (3DMA, AFStar, ATR_Bands, Auto_Targets, Auto_Recommendations, Best_Indicator_Forever, Calculate_Trendline), phir "सबको मिला के एक अच्छा सा इंडिकेटर ... कहाँ बाय करना है, कहाँ सेल करना है", phir "पहले इंडिकेटर बना देना ... मोबाइल से पेस्ट करूँगा".

## Kya mila
1. **AFStar**: zyadatar teer agli candle dekh kar ek candle peeche lagte hain. H1 1:1 par dikhne wali jeet 58–59%, asli 46–50%.
2. **Best_Indicator_Forever**: apne hisaab se 85–89% jeet (signal candle se zara bhi aage gaya = jeet, dohraye haare signal gine nahi jaate). Asli 1:1 par 44–49%.
3. **ATR Bands** par limit / stop entry: 30 me 29 jaanch minus.
4. **Auto_Targets** (31.8% stop) akela har jagah minus; + 3DMA ribbon + H4 trend: gold / BTC plus par bahut kam trade, US OIL 2014 se ~0 ya minus.
5. **Bollinger-Stop H4** (Auto_Recommendations): gold SL + TP 1:2 226 trade 40% jeet (33% chahiye), dono hisse plus, par poori kamai BUY se.
6. Calculate_Trendline: koi niyam nahi (chart refresh, DLL).

Alag-alag idea: `ind7.py`, padosi aur doosre bazaar: `rob.py`, mila kar 4 entry tarike: `combo.py`. 170+ jaanch hui, isliye ek-do achhe nateeje kismat se bhi aa sakte hain.

## SAMU Levels v1.00 ke niyam (`indicators/SAMU Levels v1.00.pine`)
- Trend = H4 Bollinger 20/2 toote to palta, line sirf ek taraf khisakti hai; sirf band H4 candle.
- **Normal:** pichhli 20 band H1 candle ka upar = BUY stop, neeche = SELL stop. SL = box ka doosra sira, 1–3 ATR14 ke beech. Target = SL x 2. Score me sirf trend wali side.
- **Strong:** ZigZag(15) A-B-C, C se 31.8% AB par stop, SL C ke paar 0.05 ATR, target 1.618; H4 trend + MA 10…100 line me hon. Har C par ek trade.
- Ek waqt me har type ka ek trade; ek candle me SL + target = SL; spread kaata hua (gold 0.25, BTC 18, OIL 0.014, baaki 15 mintick).

## Nateeja (`levels.py`, M1 par bhara; GRID 30 LOCK maana)
| | Trade | Jeet / chahiye | avg R | Pehla / doosra hissa |
|---|---|---|---|---|
| GOLD Normal 2021 → Jun 2026 | 605 | 36.2 / 33.4 | +0.084 | +0.014 / +0.164 |
| BTC Normal 2021 → Nov 2026 | 857 | 35.1 / 33.3 | +0.054 | +0.024 / +0.083 |
| US OIL Normal 2014 → Sep 2026 | 1,403 | 33.9 / 35.1 | −0.038 | −0.017 / −0.064 |
| EURGBP / AUDCAD Normal | 555 / 557 | 26.1 / 26.6 | −0.218 / −0.203 | dono minus |
| GOLD Strong | 32 | 34.4 / 20.5 | +0.662 | +0.574 / +0.776 |
| BTC Strong | 53 | 26.4 / 20.8 | +0.273 | +0.295 / +0.251 |
| US OIL Strong 2014 → | 109 | 21.1 / 21.6 | −0.023 | −0.005 / −0.046 |

Box 10 (Best_Indicator ka apna) bhi dekha: gold +0.058 par pehla hissa −0.001; 20 chuna gaya (nateeja dekh kar). **Fayda patla hai: signal ko akela paisa lagane ka saboot na maanein. Forex cross par na lagayein.**

## Jaanch
- Pine code asal me chalaya (PineTS 0.13.2) 12,000 H1 candle x 4 bazaar: band trade Python jaise hi (222 / 217 / 216 / 185 normal, 12 / 7 / 16 / 28 strong), score table ke ank bhi same (`pine-check-output.txt`; `pine-data.py`, `pine-run.cjs`).
- TextToQuant compile check 0 error; pynescript parse OK. TradingView par asli compile Ankush karega.
- Mobile paste: 177 line, sirf ASCII, ek bhi line indent nahi, `if` / function / khali line nahi, aakhri line pehchaan ke liye.

## Seema
TradingView ka H4 candle broker ke samay se shuru hota hai (Lab me 00:00 UTC), isliye level / score thode alag honge. Dukascopy / Binance bhaav, Exness nahi.
