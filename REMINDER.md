# 📌 REMINDER — आगे देखने वाले idea

यह सिर्फ याद रखने की list है। **अंकुश के कहने से पहले इनमें से कुछ build नहीं करना।**
जब किसी idea पर काम शुरू हो: पहले plan दिखाना, फिर confirm, फिर build।

**कहाँ से आए:** [HKUDS/Vibe-Trading](https://github.com/HKUDS/Vibe-Trading) (MIT, commit `30accc2`), 29 दिसंबर 2026 को कोड पढ़कर।
Repo install नहीं करना है, सिर्फ idea लेने हैं। अंकुश ने R01, R02, R03 खुद चुने; बाकी "जो काम का है वो सब जोड़ लेना" पर Claude ने चुने।

हालत: ⬜ देखना बाकी · 🟡 plan चल रहा · ✅ हो गया · ❌ छोड़ दिया

---

## ⭐ अंकुश के चुने हुए 3

### ✅ R01 — Out-of-sample test (सबके लिए एक पक्का नियम)
- **क्या:** settings सिर्फ पुराने data पर चुनो, फिर अगले अनदेखे data पर परखो। यह खिड़की आगे खिसकाते जाओ (walk-forward)। आख़िर का एक हिस्सा ताला लगाकर रखो (holdout) और उसे सिर्फ एक बार खोलो।
- **Lab में आज:** कई research में पहले/बाद का बँटवारा है (OTT, GRID 30, LONG-HOLD, QUAD Set B), पर हर जगह अलग तरीका है। ताला (LOCK) GRID 30 में पहले से है: gold / forex 1 जुलाई 2026 से, US OIL 1 अक्टूबर 2026 से (EMA 9/21/50 ने भी माना)। जो सच में बाकी है: खिसकती खिड़की वाला test और सबके लिए एक ही नियम।
- **ध्यान:** settings की गिनती कम रखनी है। Vibe-Trading 12 settings और 12 खिड़की से ज़्यादा नहीं लेने देता।
- **पहला कदम:** एक साझा नियम `docs/OOS-RULES.md` में लिखना, फिर एक पुरानी strategy पर चलाना। **हो गया, 29 दिसंबर 2026:** नियम `docs/OOS-RULES.md`, पहला test US OIL EMA 4h (`research/oos/REPORT.md`)। अगली हर strategy इसी से परखनी है।

### ⬜ R02 — Shadow Account
- **क्या:** अंकुश के असली trade और "नियम से चलते तो क्या होता" वाले trade, दोनों साथ-साथ। पहली जगह दिखे जहाँ दोनों अलग हुए।
- **काम का क्यों:** पता चलेगा कि नुकसान strategy से हुआ या नियम तोड़ने से।
- **ध्यान:** एक बार में सिर्फ एक नियम बदलकर दोबारा चलाना (जैसे SL या hold का समय)। सिर्फ trade देखकर वजह का अंदाज़ा नहीं लगाना।
- **चाहिए:** MT5 की trade history (Investor Watch से मिल सकती है या नहीं, यह देखना है)। Vibe-Trading खुद MT5 history की file नहीं पहचानता।
- **पहला कदम:** अंकुश के US OIL वाले demo trade (100 trade का नियम) पर कोशिश।

### ⬜ R03 — Live सुरक्षा
हर live EA के लिए एक जैसी सीमाएँ:
- [ ] सिर्फ तय symbols (suffix के साथ, जैसे XAUUSDm)
- [ ] एक order की सबसे बड़ी lot
- [ ] सारे खुले trade मिलाकर सबसे बड़ी हद
- [ ] रोज़ के order की गिनती, जो EA restart होने पर भी याद रहे
- [ ] Kill switch: एक निशान बनते ही नए order बंद, pending order रद्द
- [ ] Order से पहले account number + server का मिलान (VPS पर कई MT5 हैं)
- [ ] जवाब साफ न आए तो order **दोबारा नहीं भेजना**, पहले MT5 में जाँचना (double order से बचाव)
- [ ] अनुमति की आख़िरी तारीख, उसके बाद नए order बंद
- **पहला कदम:** देखना कि PERSONAL FX और AMCBTC में इनमें से क्या पहले से है।

---

## 🟨 बाकी काम के idea (Gold / US OIL / BTC / EA)

### ⬜ R04 — खर्च का दबाव test
वही backtest खर्च 1×, 2×, 3× और ज़्यादा slippage पर। जो strategy 2× पर ही minus हो जाए, वह live के लायक नहीं। $0.25–0.50 वाली scalping के लिए सबसे ज़रूरी।
*Lab में आज:* spread / slippage कई research में है, पर हर report में एक जैसी table नहीं।

### ⬜ R05 — भविष्य झाँकने की जाँच
हर signal को सिर्फ उस समय तक के data पर दोबारा निकालना। पुराना signal बदल जाए तो strategy आगे का data देख रही है (repaint)। ख़रीदे हुए indicator और YouTube वाली strategy पर भी।

### ⬜ R06 — Trade का क्रम बदलकर DD
उन्हीं trade को 1000 बार अलग क्रम में चलाना। इससे पता चलता है कि DD किस्मत से कम दिखा या सच में कम है।
*ध्यान:* grid / basket में trade आपस में जुड़े होते हैं, इसलिए पूरे basket को एक trade मानना होगा।

### ⬜ R07 — Report की पक्की पहचान
हर नतीजे के साथ settings, data की तारीख और data का md5 सहेजना, ताकि बाद में वही नतीजा दोबारा निकले।
*Lab में आज:* GOLD KILLER में md5 लिखा जाता है, बाकी जगह हमेशा नहीं।

### ⬜ R08 — अजीब backtest की जल्दी जाँच
0 trade · पहला trade बहुत देर से · आख़िर में खुला trade छूटा · ज़्यादा समय पैसा खाली · नतीजा सिर्फ एक-दो trade से। इनमें से कुछ दिखे तो पहले code जाँचना, फिर नतीजा बताना।

### ⬜ R09 — एक साथ चलने वाले pair का जोखिम
EURUSD + GBPUSD जैसे pair साथ चलते हैं, तो दो trade असल में एक बड़ा trade है। SAMU FX PRIME Screener में चेतावनी के काम आ सकता है।
*ध्यान:* यह सिर्फ जोखिम बताता है, BUY / SELL signal नहीं।

---

## 🇮🇳 Indian market (आगे के लिए)

अंकुश, 29 दिसंबर 2026: आगे Indian market के लिए भी कुछ बनाना है।
**पुरानी बात (अगस्त 2026):** अंकुश ने Stock Futures, indianapi.in और SamuSignal से अलग app चुना था। उसी बातचीत में Claude ने बताया था कि indianapi.in अकेले signal के लिए काफी नहीं है और Dhan का data ज़्यादा ठीक बैठता है। शुरू करने से पहले यह दोबारा तय करना है।

### ⬜ IN01 — भारत का असली खर्च
हर trade में brokerage, STT, exchange charge, SEBI fee, stamp duty (सिर्फ BUY पर) और GST जोड़ना। ढाँचा `india_equity.py` में है।
*ध्यान:* वह सिर्फ शेयर delivery का है, Futures / Options का नहीं। दरें बदलती रहती हैं, build के समय नई दर देखनी है।

### ⬜ IN02 — भारत के नियम backtest में
Delivery में आज ख़रीदा शेयर आज नहीं बिकता (T+1) · circuit लगने पर order नहीं भरता · delivery में short नहीं · market 9:15 से 3:30।

### ⬜ IN03 — Data कहाँ से
- Yahoo: मुफ्त, NSE `.NS`, BSE `.BO`
- Zerodha, Dhan, Shoonya: broker login से, 1m से 1D
- *ध्यान:* Zerodha और Dhan के इस रास्ते से सिर्फ हाल के bar मिलते हैं (एक बार में 2000 तक)। लंबे इतिहास के लिए अलग तरीका चाहिए।

### ⬜ IN04 — NIFTY 100 screener
NSE की अपनी list से 100 शेयर, फिर SAMU FX PRIME Screener जैसा काम।
*ध्यान:* आज की list से पुराना backtest करो तो नतीजा असल से अच्छा दिखता है, क्योंकि बाहर हो चुके शेयर उसमें नहीं होते।

### ⬜ IN05 — OpenAlgo
[OpenAlgo](https://github.com/marketcalls/openalgo): अपने server पर चलने वाला program, जो Indian broker को एक ही तरीके से जोड़ता है (NSE, BSE, NFO, MCX)। इसमें नकली trade वाला "analyzer" mode भी है।
**MCX की वजह से** crude oil और gold भी आ सकते हैं, जिन पर अंकुश पहले से काम करता है।
*ध्यान:* install से पहले SkillSpector scan।

### ⬜ IN06 — Options का हिसाब
Iron condor, covered call, protective put जैसी strategy का नफा-नुकसान chart।
*ध्यान:* Vibe-Trading में option के भाव formula से बने हैं, असली premium नहीं, और NIFTY का lot size भी नहीं। समझने के लिए ठीक, backtest पर भरोसा नहीं।

### ⬜ IN07 — Auto trading के नियम
SEBI के retail algo नियम (Algo-ID, static IP) build से पहले **नए सिरे से** देखने हैं। Vibe-Trading Zerodha / Dhan / Shoonya पर live order भेजता ही नहीं, सिर्फ data और paper।

---

## 🚫 Vibe-Trading से क्या नहीं लेना
- पूरी app install नहीं करनी, VPS या real account पर बिल्कुल नहीं। SkillSpector: skills LOW, app के 13 folder DO NOT INSTALL।
- उसका MT5 order वाला हिस्सा: SL / TP नहीं भेजता।
- उसका forex backtest: एक symbol पर एक ही position, इसलिए grid / hedge / basket नहीं चलते। SAMU Lab का engine इसके लिए बेहतर है।
