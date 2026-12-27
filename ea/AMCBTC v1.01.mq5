//+------------------------------------------------------------------+
//|                                                 AMCBTC v1.01.mq5  |
//|  BTC swing breakout: server par BUY STOP / SELL STOP, SL $1,     |
//|  fixed TP nahi (sirf trailing). M15 + M30 + H1, lot 0.01.        |
//|  Niyam = SAMU Backtest Lab: research/btc-swing-trail             |
//+------------------------------------------------------------------+
// v1.01 (28 Dec 2026) — EK BHAAV PAR EK HI ORDER (Ankush 27 Dec: "एक प्राइस पे सिर्फ एक ही रहे")
//  - Pehle: M15, M30 aur H1 teeno ko aksar WAHI swing high / low milta tha (ek hi candle ka high teeno timeframe par swing),
//    aur har timeframe apna alag order lagata tha. Isliye 50,672.46 par 3 BUY STOP, aur 49,701.26 par 3 trade ek saath bhare.
//  - Ab: kisi bhaav ke InpSamePx (50 BTC = 0.01 lot par $0.50, aadha SL) ke andar pehle se AMCBTC ka order (pending) ya khula trade ho,
//    to doosra timeframe wahan order NAHI lagata. Wo timeframe apne level par chup rehta hai (level waisa hi zinda, chhua gaya to khatam).
//    (20 par 4 mahine me 5 baar tez jhatke me 20-40 door ke 2 level ek hi pal me bhare; 50 par 0 baar. Isliye 50.)
//  - Purane do order ek hi bhaav par mile (v1.00 ke chhode hue) to chhote timeframe (M15 > M30 > H1) wala rehta hai, baaki hat jaate hain.
//  - Baaki sab niyam v1.00 jaise: har timeframe 1 trade (kul 3 BUY STOP + 3 SELL STOP tak), SL 100, trailing 50/50, $5 din, $60 kul, news, spread.
// v1.00 (26 Dec 2026) — pehla version
//  - ZigZag (12, 5, 3) ke PAKKE swing high par BUY STOP, swing low par SELL STOP (M15, M30, H1 alag alag)
//  - Order broker ke server par rehta hai (EA bhaav dekh ke market order nahi lagata): kamai level tootne ke pehle pal me hai
//  - Har timeframe par 1 trade, kul 3. Trade khula ho to us timeframe ke baaki order hata deta hai, band hone par nazdeek wala phir lagata hai
//  - Level ek hi baar: chhua gaya to khatam. 72 ghante purana level bhi khatam
//  - SL = asli fill se 100 BTC (0.01 lot = $1). Fill fisle to SL turant fill ke hisaab se theek
//  - Trailing: 50 ke fayde par chalu, 50 peeche. Fixed TP nahi
//  - Din ka band nuksaan $5 = us din naya trade nahi. Kul girawat $60 (backtest ki sabse badi $29 ki dugni) = ruk jao, RESET LIMIT tak
//  - USD High news se 15 min pehle se 15 min baad tak pending nahi (button se ON / OFF). Backtest me news rok nahi thi
//  - Spread 30 se zyada ho to pending hata ke ruko
//  - Har order kitna fisla: dashboard + CSV log (MQL5\Files\AMCBTC_log.csv)
//  - Sirf DEMO: InpDemoOnly = true par real account me koi order nahi
//  - Full-screen Gold Luxe dashboard. Koi popup nahi (MT5 jamne se bachne ke liye), CLOSE ALL / DEL PENDING do baar dabane par
#property copyright   "Ankush New Vision"
#property link        "https://github.com/ankushchhajed7-cmd"
#property version     "1.01"
#property description "AMCBTC v1.01: BTC swing breakout, ek bhaav par ek hi order. M15 + M30 + H1 ZigZag 12 par server stop order, SL 100 BTC ($1 / 0.01 lot), trailing 50 / 50, fixed TP nahi. Pehle DEMO."

#include <Trade\Trade.mqh>
CTrade trade;

input group "Mode"
input bool   InpDemoOnly     = true;       // true = real account par koi order nahi (sirf DEMO)
input long   InpMagic        = 271226;     // Magic (M15 = +1, M30 = +2, H1 = +3)
input group "Entry (ZigZag swing)"
input bool   InpM15          = true;       // M15 chalu
input bool   InpM30          = true;       // M30 chalu
input bool   InpH1           = true;       // H1 chalu
input int    InpDepth        = 12;         // ZigZag Depth
input int    InpDeviation    = 5;          // ZigZag Deviation (points)
input int    InpBackstep     = 3;          // ZigZag Backstep
input int    InpExpiryHours  = 72;         // Level kitne ghante chalega
input double InpSamePx       = 50;         // Ek hi bhaav = itne paas (BTC bhaav, 50 = 0.01 lot par $0.50, aadha SL): yahan doosra order / trade nahi
input group "Lot, SL, Trailing (BTC bhaav me: 100 = 0.01 lot par $1)"
input double InpLot          = 0.01;       // Lot
input double InpMaxLot       = 0.01;       // Isse bada lot kabhi nahi
input double InpSL           = 100;        // SL doori (100 = 0.01 lot par $1)
input double InpTrailStart   = 50;         // Trailing kitne fayde par chalu
input double InpTrailDist    = 50;         // Trailing kitna peeche
input double InpTrailStep    = 1;          // SL kam se kam itna khiske tabhi bhejo
input group "Suraksha"
input double InpDayLossUsd   = 5;          // Din ka band nuksaan $ (0 = off)
input double InpMaxDDUsd     = 60;         // Kul girawat $ par ruk jao (0 = off)
input double InpMaxSpread    = 30;         // Max spread, BTC bhaav me (0 = off)
input bool   InpNews         = true;       // USD High news par pending rok (shuruaati)
input int    InpNewsBefore   = 15;         // News se kitne min pehle
input int    InpNewsAfter    = 15;         // News ke kitne min baad
input double InpSlipWarn     = 20;         // Ausat fisalan isse upar = chetavni (BTC bhaav)
input group "Dashboard"
input bool   InpDashboard    = true;       // Gold Luxe dashboard (full screen)
input bool   InpHidePrice    = true;       // Price chart chhupao
input bool   InpLog          = true;       // CSV log

#define EA_NAME    "AMCBTC"
#define EA_VERSION "v1.01"
#define PFX        "AMCB_"
#define IST_SEC    19800
#define NT         3
#define LMAX       80
#define ZWIN       700

ENUM_TIMEFRAMES TF[NT]  = {PERIOD_M15, PERIOD_M30, PERIOD_H1};
string          TFN[NT] = {"M15", "M30", "H1"};
bool            g_on[NT];

// <LOGIC>
struct Lvl
  {
   double            px;      // swing ka bhaav
   bool              hi;      // true = high (BUY STOP), false = low (SELL STOP)
   datetime          at;      // is waqt pakka hua
   datetime          exp;     // is waqt khatam
   bool              dead;    // chhua gaya / hataya gaya
   datetime          deadAt;
  };
Lvl      g_lv[NT][LMAX];
int      g_nl[NT];
datetime g_bar[NT];           // is timeframe ki aakhri dekhi khuli candle
datetime g_seenH[NT], g_seenL[NT];
int      g_leg[NT];           // +1 = chaal upar, -1 = neeche
string   g_stTf[NT];
ulong    g_nextTry[NT][2], g_nextMod[NT];
double   g_rPx[NT][2];         // abhi abhi lagaya order (server ki list me dikhne se pehle bhi gina jaye)
ulong    g_rT[NT][2];

bool     g_ready = false, g_paused = false, g_halted = false, g_dayStop = false, g_newsOn = true, g_dirty = true, g_dup = false;
string   g_cfgErr = "", g_lastErr = "", g_newsNow = "";
datetime g_lastErrT = 0, g_spBadTill = 0, g_skipBefore = 0, g_ddStart = 0;
long     g_day = -1;
int      g_lastPT = -1;
ulong    g_t0 = 0;             // chalu hone ka waqt (history load ka intezaar max 60 second)
double   g_cent = 1;          // cent account par $1 = 100 USC
// history se gine ank (HistRecalc)
double   g_dPL = 0, g_mPL = 0, g_cum = 0, g_peak = 0, g_slSum = 0, g_slMax = 0, g_xsSum = 0;
int      g_dN = 0, g_dW = 0, g_mN = 0, g_mW = 0, g_slN = 0, g_xsN = 0;

long     MagicOf(const int k) { return InpMagic + 1 + k; }
int      TfOfMagic(const long m) { long d = m - InpMagic - 1; return (d >= 0 && d < NT) ? (int)d : -1; }
double   Pt() { return SymbolInfoDouble(_Symbol, SYMBOL_POINT); }
double   Ask() { return SymbolInfoDouble(_Symbol, SYMBOL_ASK); }
double   Bid() { return SymbolInfoDouble(_Symbol, SYMBOL_BID); }
double   NP(const double p)
  {
   double ts = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
   int dg = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   if(ts <= 0) return NormalizeDouble(p, dg);
   return NormalizeDouble(MathRound(p / ts) * ts, dg);
  }
double   StopGap() { return MathMax((double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL), (double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_FREEZE_LEVEL)) * Pt(); }

//--- MT5 ka ZigZag (Examples\ZigZag.mq5) band candles par, purani -> nayi. Lab ke bt.c / check.py jaisa.
//--- lautata hai: 1 = aakhri pivot LOW (pichhla HIGH pakka), -1 = aakhri pivot HIGH (pichhla LOW pakka), 0 = kuch nahi
int Zz(const double &H[], const double &L[], const int from, const int n, int &hp, int &lp)
  {
   static double hm[], lm[];
   ArrayResize(hm, n);
   ArrayResize(lm, n);
   double dev = InpDeviation * Pt(), ll = 0, lh = 0;
   for(int i = 0; i < n; i++) { hm[i] = 0; lm[i] = 0; }
   for(int i = InpDepth - 1; i < n; i++)
     {
      double lo = L[from + i], hi = H[from + i];
      for(int j = 1; j < InpDepth; j++) { if(L[from + i - j] < lo) lo = L[from + i - j]; if(H[from + i - j] > hi) hi = H[from + i - j]; }
      double v = lo;
      if(v == ll) v = 0;
      else
        {
         ll = v;
         if(L[from + i] - v > dev) v = 0;
         else for(int j = 1; j <= InpBackstep && i - j >= 0; j++) if(lm[i - j] != 0 && lm[i - j] > v) lm[i - j] = 0;
        }
      lm[i] = (v != 0 && L[from + i] == v) ? v : 0;
      v = hi;
      if(v == lh) v = 0;
      else
        {
         lh = v;
         if(v - H[from + i] > dev) v = 0;
         else for(int j = 1; j <= InpBackstep && i - j >= 0; j++) if(hm[i - j] != 0 && hm[i - j] < v) hm[i - j] = 0;
        }
      hm[i] = (v != 0 && H[from + i] == v) ? v : 0;
     }
   int st = 0;
   hp = -1; lp = -1;
   double vh = 0, vl = 0;
   for(int i = InpDepth - 1; i < n; i++)
     {
      if(st == 0)
        {
         if(hm[i] != 0) { vh = hm[i]; hp = i; st = -1; }
         if(lm[i] != 0) { vl = lm[i]; lp = i; st = 1; }
        }
      else if(st == 1)
        {
         if(lm[i] != 0 && lm[i] < vl && hm[i] == 0) { vl = lm[i]; lp = i; }
         if(hm[i] != 0 && lm[i] == 0) { vh = hm[i]; hp = i; st = -1; }
        }
      else
        {
         if(hm[i] != 0 && hm[i] > vh && lm[i] == 0) { vh = hm[i]; hp = i; }
         if(lm[i] != 0 && hm[i] == 0) { vl = lm[i]; lp = i; st = 1; }
        }
     }
   if(hp >= 0) hp += from;
   if(lp >= 0) lp += from;
   return st;
  }

bool OrderAt(const int k, const bool hi, const double px)
  {
   for(int i = OrdersTotal() - 1; i >= 0; i--)
     {
      ulong tk = OrderGetTicket(i);
      if(tk == 0 || OrderGetInteger(ORDER_MAGIC) != MagicOf(k) || OrderGetString(ORDER_SYMBOL) != _Symbol) continue;
      if((OrderGetInteger(ORDER_TYPE) == ORDER_TYPE_BUY_STOP) == hi && MathAbs(OrderGetDouble(ORDER_PRICE_OPEN) - px) < 1.5 * Pt()) return true;
     }
   return false;
  }
// 'at' ke baad se bhaav is level tak pahunch chuka? (EA band tha / abhi chalu hua)
bool Broken(const bool hi, const double px, const datetime at)
  {
   MqlRates m[];
   int n = CopyRates(_Symbol, PERIOD_M1, at, TimeCurrent(), m);
   if(n <= 0) return true;                                      // pata nahi = is level par trade nahi
   double sp = Ask() - Bid();
   for(int i = 0; i < n; i++)
     {
      if(m[i].time < at) continue;
      if(hi ? m[i].high + sp >= px : m[i].low <= px) return true;
     }
   return false;
  }
void AddLevel(const int k, const bool hi, const double px, const datetime at)
  {
   datetime now = TimeCurrent(), exp = (datetime)((long)at + (long)InpExpiryHours * 3600);
   if(exp <= now || at <= g_skipBefore) return;
   if(hi ? px <= Ask() : px >= Bid()) return;
   if((long)now - (long)at > 60 && !OrderAt(k, hi, px) && Broken(hi, px, at)) return;
   if(g_nl[k] >= LMAX) { for(int i = 1; i < g_nl[k]; i++) g_lv[k][i - 1] = g_lv[k][i]; g_nl[k]--; }
   int j = g_nl[k];
   g_lv[k][j].px = NP(px); g_lv[k][j].hi = hi; g_lv[k][j].at = at; g_lv[k][j].exp = exp; g_lv[k][j].dead = false; g_lv[k][j].deadAt = 0;
   g_nl[k]++;
  }

// nayi candle khulte hi: pichhli band candle(s) par swing pakka hua?
void ScanTf(const int k)
  {
   datetime t0 = iTime(_Symbol, TF[k], 0);
   if(t0 == 0) { g_stTf[k] = "history load ho rahi hai"; return; }
   if(t0 == g_bar[k]) return;
   int sec = PeriodSeconds(TF[k]);
   int back = InpExpiryHours * 3600 / sec + 40;                 // pehli baar / lamba gap: itni candle dobara dekho
   int todo = g_bar[k] == 0 ? back : (int)MathMin((double)back, (double)(((long)t0 - (long)g_bar[k]) / sec));
   if(todo < 1) todo = 1;
   MqlRates r[];
   int got = CopyRates(_Symbol, TF[k], 1, ZWIN + todo, r);
   bool wait = g_bar[k] == 0 && GetTickCount64() < g_t0 + 60000;
   if(got < 150 || (wait && got < ZWIN)) { g_stTf[k] = "history load ho rahi hai"; return; }
   if(g_bar[k] == 0)                                            // purane level toote ya nahi, iske liye M1 chahiye
     {
      MqlRates m[];
      int nm = CopyRates(_Symbol, PERIOD_M1, (datetime)((long)TimeCurrent() - (long)InpExpiryHours * 3600), TimeCurrent(), m);
      if(wait && nm < InpExpiryHours * 40) { g_stTf[k] = "M1 history load ho rahi hai"; return; }
     }
   double H[], L[];
   ArrayResize(H, got);
   ArrayResize(L, got);
   for(int i = 0; i < got; i++) { H[i] = r[i].high; L[i] = r[i].low; }
   bool first = g_bar[k] == 0;
   int i0 = got;
   if(first) i0 = (int)MathMax(130, got - todo);
   else while(i0 > 0 && r[i0 - 1].time >= g_bar[k]) i0--;       // jo candle pichhli baar khuli thi, wahi se
   if(got - i0 > todo) i0 = got - todo;
   for(int i = i0; i < got; i++)
     {
      int from = (int)MathMax(0, i - ZWIN + 1), hp, lp;
      int st = Zz(H, L, from, i - from + 1, hp, lp);
      datetime at = i + 1 < got ? r[i + 1].time : t0;
      g_leg[k] = st;
      if(st == 1 && hp >= 0 && r[hp].time > g_seenH[k]) { g_seenH[k] = r[hp].time; if(!first || i > i0) AddLevel(k, true, H[hp], at); }
      if(st == -1 && lp >= 0 && r[lp].time > g_seenL[k]) { g_seenL[k] = r[lp].time; if(!first || i > i0) AddLevel(k, false, L[lp], at); }
     }
   g_bar[k] = t0;
   g_stTf[k] = "";
  }

// level chhua gaya = khatam (trade khula ho, ruka ho, kuch bhi ho)
void Touch(const double ask, const double bid)
  {
   datetime now = TimeCurrent();
   for(int k = 0; k < NT; k++)
     {
      int w = 0;
      for(int j = 0; j < g_nl[k]; j++)
        {
         if(!g_lv[k][j].dead && (g_lv[k][j].hi ? ask >= g_lv[k][j].px : bid <= g_lv[k][j].px)) { g_lv[k][j].dead = true; g_lv[k][j].deadAt = now; }
         if(g_lv[k][j].exp <= now) continue;
         if(g_lv[k][j].dead && (long)now - (long)g_lv[k][j].deadAt > 60) continue;
         if(w != j) g_lv[k][w] = g_lv[k][j];
         w++;
        }
      g_nl[k] = w;
     }
  }
// fill ho gaya: us level tak ke saare khatam (tick chhoot gaya ho tab bhi)
void KillUpTo(const int k, const bool hi, const double px)
  {
   for(int j = 0; j < g_nl[k]; j++)
      if(!g_lv[k][j].dead && g_lv[k][j].hi == hi && (hi ? g_lv[k][j].px <= px + Pt() : g_lv[k][j].px >= px - Pt())) { g_lv[k][j].dead = true; g_lv[k][j].deadAt = TimeCurrent(); }
  }
// EA ke tick me na dikha spike: M1 candle ka bid high / low
void SweepM1()
  {
   datetime b0 = iTime(_Symbol, PERIOD_M1, 0);
   if(b0 == 0) return;
   double hh = iHigh(_Symbol, PERIOD_M1, 0), l0 = iLow(_Symbol, PERIOD_M1, 0);
   for(int k = 0; k < NT; k++)
      for(int j = 0; j < g_nl[k]; j++)
         if(!g_lv[k][j].dead && g_lv[k][j].at <= b0 && (g_lv[k][j].hi ? hh >= g_lv[k][j].px : (l0 > 0 && l0 <= g_lv[k][j].px))) { g_lv[k][j].dead = true; g_lv[k][j].deadAt = TimeCurrent(); }
  }

int CountPos(const int k)
  {
   int n = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk != 0 && PositionGetString(POSITION_SYMBOL) == _Symbol && PositionGetInteger(POSITION_MAGIC) == MagicOf(k)) n++;
     }
   return n;
  }
double FloatPL()
  {
   double s = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk != 0 && PositionGetString(POSITION_SYMBOL) == _Symbol && TfOfMagic(PositionGetInteger(POSITION_MAGIC)) >= 0) s += PositionGetDouble(POSITION_PROFIT) + PositionGetDouble(POSITION_SWAP);
     }
   return s;
  }

bool CanTrade()
  {
   return g_ready && !g_dup && TradeAllowed() && (!InpDemoOnly || IsDemo());
  }
bool AllowNew() { return CanTrade() && !g_paused && !g_halted && !g_dayStop && g_newsNow == "" && TimeCurrent() >= g_spBadTill; }

void SetK(const int k)
  {
   trade.SetExpertMagicNumber((ulong)MagicOf(k));
   trade.SetTypeFillingBySymbol(_Symbol);
  }
bool PlaceStop(const int k, const bool hi, const double px, const datetime exp)
  {
   double a = Ask(), b = Bid(), gap = StopGap() + Pt();
   if(hi ? px - a < gap : b - px < gap) return false;           // bahut paas: broker nahi lega
   if((long)exp - (long)TimeCurrent() < 60) return false;
   int side = hi ? 0 : 1;
   if(GetTickCount64() < g_nextTry[k][side]) return false;
   double lot = LotNow();
   if(lot <= 0) return false;
   SetK(k);
   long em = SymbolInfoInteger(_Symbol, SYMBOL_EXPIRATION_MODE);
   ENUM_ORDER_TYPE_TIME tt = (em & SYMBOL_EXPIRATION_SPECIFIED) != 0 ? ORDER_TIME_SPECIFIED : ORDER_TIME_GTC;
   datetime ex = tt == ORDER_TIME_SPECIFIED ? exp : 0;
   string cm = "AMCBTC " + TFN[k];
   bool ok = false;
   for(int t = 0; t < 2 && !ok; t++)
     {
      if(hi) ok = trade.BuyStop(lot, px, _Symbol, NP(px - InpSL), 0, tt, ex, cm);
      else   ok = trade.SellStop(lot, px, _Symbol, NP(px + InpSL), 0, tt, ex, cm);
      if(ok || tt == ORDER_TIME_GTC || trade.ResultRetcode() != TRADE_RETCODE_INVALID_EXPIRATION) break;
      tt = ORDER_TIME_GTC; ex = 0;                              // broker expiry na le to EA khud hatata hai
     }
   if(ok) { g_rPx[k][side] = px; g_rT[k][side] = GetTickCount64(); }
   if(!ok)
     {
      g_nextTry[k][side] = GetTickCount64() + (trade.ResultRetcode() == TRADE_RETCODE_MARKET_CLOSED ? 60000 : 5000);
      SetErr(StringFormat("%s %s pending nahi laga: %d %s", TFN[k], hi ? "BUY STOP" : "SELL STOP", (int)trade.ResultRetcode(), trade.ResultRetcodeDescription()));
     }
   return ok;
  }

// v1.01: is bhaav par (InpSamePx ke andar) AMCBTC ka koi AUR order ya khula trade pehle se hai?
// lowerOnly = true: pending me sirf apne se chhote timeframe (pehle wale k) ke gine (purana double order kaun rakhe, ye tay karne ke liye).
// Khula trade hamesha gina jata hai (uska asli level = jis order se bhara, wo bhi aur fill bhaav bhi).
bool Taken(const int k, const bool hi, const double px, const bool lowerOnly)
  {
   double tol = MathMax(InpSamePx, 1.5 * Pt());
   for(int i = OrdersTotal() - 1; i >= 0; i--)
     {
      ulong tk = OrderGetTicket(i);
      if(tk == 0 || OrderGetString(ORDER_SYMBOL) != _Symbol) continue;
      int j = TfOfMagic(OrderGetInteger(ORDER_MAGIC));
      if(j < 0 || j == k || (lowerOnly && j > k)) continue;
      long ty = OrderGetInteger(ORDER_TYPE);
      if(ty != ORDER_TYPE_BUY_STOP && ty != ORDER_TYPE_SELL_STOP) continue;
      if((ty == ORDER_TYPE_BUY_STOP) == hi && MathAbs(OrderGetDouble(ORDER_PRICE_OPEN) - px) < tol) return true;
     }
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0 || PositionGetString(POSITION_SYMBOL) != _Symbol || TfOfMagic(PositionGetInteger(POSITION_MAGIC)) < 0) continue;
      if((PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY) != hi) continue;
      if(MathAbs(PositionGetDouble(POSITION_PRICE_OPEN) - px) < tol) return true;
      ulong id = (ulong)PositionGetInteger(POSITION_IDENTIFIER);
      if(id > 0 && HistoryOrderSelect(id) && MathAbs(HistoryOrderGetDouble(id, ORDER_PRICE_OPEN) - px) < tol) return true;
     }
   if(lowerOnly) return false;
   int side = hi ? 0 : 1;
   for(int j = 0; j < NT; j++)
      if(j != k && g_rT[j][side] > 0 && GetTickCount64() < g_rT[j][side] + 10000 && MathAbs(g_rPx[j][side] - px) < tol) return true;
   return false;
  }

// server par wahi order rakho jo chahiye: is timeframe ka sabse nazdeek high + sabse nazdeek low.
// (door wala level hamesha nazdeek wale ke baad aata hai, isliye nazdeek wala kaafi hai aur ek hi timeframe par 2 trade nahi khulte)
void Sync(const int k)
  {
   bool allow = g_on[k] && AllowNew() && CountPos(k) == 0;
   int jb = -1, js = -1;
   if(allow)
      for(int j = 0; j < g_nl[k]; j++)
        {
         if(g_lv[k][j].dead) continue;
         if(g_lv[k][j].hi) { if(jb < 0 || g_lv[k][j].px < g_lv[k][jb].px) jb = j; }
         else if(js < 0 || g_lv[k][j].px > g_lv[k][js].px) js = j;
        }
   bool haveB = false, haveS = false;
   double a = Ask(), b = Bid();
   datetime now = TimeCurrent();
   for(int i = OrdersTotal() - 1; i >= 0; i--)
     {
      ulong tk = OrderGetTicket(i);
      if(tk == 0 || OrderGetInteger(ORDER_MAGIC) != MagicOf(k) || OrderGetString(ORDER_SYMBOL) != _Symbol) continue;
      long ty = OrderGetInteger(ORDER_TYPE);
      if(ty != ORDER_TYPE_BUY_STOP && ty != ORDER_TYPE_SELL_STOP) continue;
      bool hi = ty == ORDER_TYPE_BUY_STOP;
      double px = OrderGetDouble(ORDER_PRICE_OPEN);
      int jj = hi ? jb : js;
      if(jj >= 0 && MathAbs(px - g_lv[k][jj].px) < 1.5 * Pt() && !(hi ? haveB : haveS) && !Taken(k, hi, px, true)) { if(hi) haveB = true; else haveS = true; continue; }
      // bhaav level par pahunch gaya hai: server abhi bhar raha ho sakta hai, 10 second mat chhedo
      bool hot = hi ? a >= px : b <= px;
      for(int j = 0; j < g_nl[k] && !hot; j++)
         if(g_lv[k][j].dead && g_lv[k][j].hi == hi && MathAbs(g_lv[k][j].px - px) < 1.5 * Pt() && (long)now - (long)g_lv[k][j].deadAt < 10) hot = true;
      if(hot) { if(hi) haveB = true; else haveS = true; continue; }
      if(!TradeAllowed() || GetTickCount64() < g_nextMod[k]) continue;
      SetK(k);
      if(!trade.OrderDelete(tk)) g_nextMod[k] = GetTickCount64() + 1000;
     }
   if(!allow) return;
   if(jb >= 0 && !haveB && !Taken(k, true, g_lv[k][jb].px, false)) PlaceStop(k, true, g_lv[k][jb].px, g_lv[k][jb].exp);      // v1.01: bhaav khaali ho tabhi
   if(js >= 0 && !haveS && !Taken(k, false, g_lv[k][js].px, false)) PlaceStop(k, false, g_lv[k][js].px, g_lv[k][js].exp);
  }

// SL asli fill se, phir trailing
void Manage(const double ask, const double bid)
  {
   if(!TradeAllowed()) return;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0 || PositionGetString(POSITION_SYMBOL) != _Symbol) continue;
      int k = TfOfMagic(PositionGetInteger(POSITION_MAGIC));
      if(k < 0) continue;
      bool buy = PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY;
      double op = PositionGetDouble(POSITION_PRICE_OPEN), sl = PositionGetDouble(POSITION_SL), want;
      if(buy) { want = op - InpSL; if(bid - op >= InpTrailStart) want = MathMax(want, bid - InpTrailDist); }
      else    { want = op + InpSL; if(op - ask >= InpTrailStart) want = MathMin(want, ask + InpTrailDist); }
      want = NP(want);
      if(sl > 0 && (buy ? want - sl : sl - want) < MathMax(InpTrailStep, Pt()) - 0.1 * Pt()) continue;
      if(GetTickCount64() < g_nextMod[k]) continue;
      SetK(k);
      if(buy ? bid <= want : ask >= want)                       // naye SL ke paar ja chuka (tez fisalan): market par band
        {
         if(!trade.PositionClose(tk)) { g_nextMod[k] = GetTickCount64() + 500; SetErr(StringFormat("%s close fail: %d", TFN[k], (int)trade.ResultRetcode())); }
         continue;
        }
      double gap = StopGap();
      if(gap > 0)
        {
         if(buy && bid - want < gap) want = NP(bid - gap - Pt());
         if(!buy && want - ask < gap) want = NP(ask + gap + Pt());
         if(sl > 0 && (buy ? want <= sl : want >= sl)) continue;
        }
      if(!trade.PositionModify(tk, want, 0)) { g_nextMod[k] = GetTickCount64() + 300; if(trade.ResultRetcode() != TRADE_RETCODE_NO_CHANGES) SetErr(StringFormat("%s SL nahi badla: %d %s", TFN[k], (int)trade.ResultRetcode(), trade.ResultRetcodeDescription())); }
     }
  }

// account history se: aaj, 30 din, kul girawat, fisalan (kuch bhi yaad rakhna nahi padta, restart safe)
void HistRecalc()
  {
   datetime now = TimeCurrent();
   datetime d0 = (datetime)((long)now / 86400 * 86400), m0 = (datetime)((long)now - 30 * 86400);
   datetime from = g_ddStart < m0 ? g_ddStart : m0;
   if(!HistorySelect(from, (datetime)((long)now + 86400))) return;
   g_dPL = 0; g_mPL = 0; g_cum = 0; g_peak = 0; g_slSum = 0; g_slMax = 0; g_xsSum = 0;
   g_dN = 0; g_dW = 0; g_mN = 0; g_mW = 0; g_slN = 0; g_xsN = 0;
   int n = HistoryDealsTotal();
   for(int i = 0; i < n; i++)
     {
      ulong d = HistoryDealGetTicket(i);
      if(d == 0 || HistoryDealGetString(d, DEAL_SYMBOL) != _Symbol || TfOfMagic(HistoryDealGetInteger(d, DEAL_MAGIC)) < 0) continue;
      datetime t = (datetime)HistoryDealGetInteger(d, DEAL_TIME);
      double pl = HistoryDealGetDouble(d, DEAL_PROFIT) + HistoryDealGetDouble(d, DEAL_SWAP) + HistoryDealGetDouble(d, DEAL_COMMISSION);
      bool isIn = HistoryDealGetInteger(d, DEAL_ENTRY) == DEAL_ENTRY_IN;
      bool buy = HistoryDealGetInteger(d, DEAL_TYPE) == DEAL_TYPE_BUY;
      double fp = HistoryDealGetDouble(d, DEAL_PRICE);
      if(t >= g_ddStart) { g_cum += pl; if(g_cum > g_peak) g_peak = g_cum; }
      if(t >= d0) { g_dPL += pl; if(!isIn) { g_dN++; if(pl > 0) g_dW++; } }
      if(t >= m0)
        {
         g_mPL += pl;
         if(!isIn) { g_mN++; if(pl > 0) g_mW++; }
         if(isIn)
           {
            double lv = HistoryOrderGetDouble((ulong)HistoryDealGetInteger(d, DEAL_ORDER), ORDER_PRICE_OPEN);
            if(lv > 0) { double s = buy ? fp - lv : lv - fp; g_slSum += s; g_slN++; if(s > g_slMax) g_slMax = s; }
           }
         else if(HistoryDealGetInteger(d, DEAL_REASON) == DEAL_REASON_SL)
           {
            double lv = HistoryDealGetDouble(d, DEAL_SL);
            if(lv > 0) { g_xsSum += buy ? fp - lv : lv - fp; g_xsN++; }   // SL se band hone wala BUY deal = SELL trade
           }
        }
     }
   g_dayStop = InpDayLossUsd > 0 && g_dPL <= -InpDayLossUsd * g_cent + 0.005;
  }
double DDNow() { return MathMax(0, g_peak - g_cum - FloatPL()); }

void Engine()
  {
   if(!g_ready) return;
   double ask = Ask(), bid = Bid();
   if(ask <= 0 || bid <= 0) return;
   long dn = (long)TimeCurrent() / 86400;
   int pt = PositionsTotal();
   if(dn != g_day || pt != g_lastPT || g_dirty) { g_day = dn; g_lastPT = pt; g_dirty = false; HistRecalc(); }
   if(InpMaxDDUsd > 0 && !g_halted && DDNow() >= InpMaxDDUsd * g_cent)
     {
      g_halted = true; GVSet("halted", 1);
      SetErr(StringFormat("KUL GIRAWAT LIMIT: %.2f. Naya trade band, RESET LIMIT tak", DDNow()));
     }
   if(InpMaxSpread > 0 && ask - bid > InpMaxSpread) g_spBadTill = (datetime)((long)TimeCurrent() + 10);
   for(int k = 0; k < NT; k++) if(g_on[k]) ScanTf(k);
   Touch(ask, bid);
   if(g_dup) return;                                            // doosre chart wala EA sambhal raha hai
   Manage(ask, bid);
   for(int k = 0; k < NT; k++) Sync(k);
  }
// </LOGIC>

//====================================================================
//  CHHOTE KAAM
//====================================================================
string GVN(const string k) { return PFX + (string)AccountInfoInteger(ACCOUNT_LOGIN) + "_" + (string)InpMagic + "_" + k; }
void   GVSet(const string k, const double v) { GlobalVariableSet(GVN(k), v); }
double GVGet(const string k, const double d) { return GlobalVariableCheck(GVN(k)) ? GlobalVariableGet(GVN(k)) : d; }
void   SetErr(const string e) { g_lastErr = e; g_lastErrT = TimeCurrent(); Print(EA_NAME, ": ", e); }
bool   InTester() { return MQLInfoInteger(MQL_TESTER) != 0; }
bool   IsDemo() { return InTester() || AccountInfoInteger(ACCOUNT_TRADE_MODE) == ACCOUNT_TRADE_MODE_DEMO; }
bool   TradeAllowed() { return TerminalInfoInteger(TERMINAL_TRADE_ALLOWED) != 0 && MQLInfoInteger(MQL_TRADE_ALLOWED) != 0 && AccountInfoInteger(ACCOUNT_TRADE_ALLOWED) != 0 && AccountInfoInteger(ACCOUNT_TRADE_EXPERT) != 0; }
double LotNow()
  {
   double mn = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN), st = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP), v = MathMin(InpLot, InpMaxLot);
   if(st <= 0) st = 0.01;
   v = NormalizeDouble(MathFloor(v / st + 1e-9) * st, 2);
   if(v < mn - 1e-9) { SetErr(StringFormat("Lot %.2f broker ke min %.2f se chhota", v, mn)); return 0; }
   return v;
  }
double MoveMoney(const double dist, const double lot)          // BTC doori -> account ka paisa
  {
   double p = 0, b = Bid();
   if(b <= dist || !OrderCalcProfit(ORDER_TYPE_BUY, _Symbol, lot, b - dist, b, p)) return 0;
   return p;
  }
datetime ToIst(const datetime srv)
  {
   long off = InTester() ? 0 : (long)MathRound((double)((long)TimeTradeServer() - (long)TimeGMT()) / 900.0) * 900;
   return (datetime)((long)srv - off + IST_SEC);
  }
string IstHM(const datetime srv) { return TimeToString(ToIst(srv), TIME_MINUTES); }
string DayIst() { return IstHM((datetime)((long)TimeCurrent() / 86400 * 86400)); }   // server ka din IST me kab shuru

//--- CSV log: har fill / band hona, fisalan ke saath
void LogLine(const string s)
  {
   if(!InpLog || (MQLInfoInteger(MQL_OPTIMIZATION) != 0)) return;
   bool fresh = !FileIsExist("AMCBTC_log.csv");
   int h = FileOpen("AMCBTC_log.csv", FILE_READ | FILE_WRITE | FILE_TXT | FILE_ANSI | FILE_SHARE_READ | FILE_SHARE_WRITE);
   if(h == INVALID_HANDLE) return;
   FileSeek(h, 0, SEEK_END);
   if(fresh) FileWriteString(h, "server_time,account,event,tf,side,lot,level,fill,fisalan,spread,pl,ping_ms\r\n");
   FileWriteString(h, TimeToString(TimeCurrent(), TIME_DATE | TIME_SECONDS) + "," + (string)AccountInfoInteger(ACCOUNT_LOGIN) + "," + s + "," + (string)(int)(TerminalInfoInteger(TERMINAL_PING_LAST) / 1000) + "\r\n");
   FileClose(h);
  }

//--- USD High news (MT5 calendar). Strategy Tester me calendar nahi hota, wahan rok nahi lagti
datetime g_nT[];
string   g_nN[];
datetime g_nLoad = 0;
string   g_nNext = "";
void LoadNews()
  {
   ArrayResize(g_nT, 0);
   ArrayResize(g_nN, 0);
   datetime now = TimeTradeServer();
   MqlCalendarValue v[];
   int n = CalendarValueHistory(v, (datetime)((long)now - 6 * 3600), (datetime)((long)now + 48 * 3600), NULL, "USD");
   for(int i = 0; i < n; i++)
     {
      MqlCalendarEvent ev;
      if(!CalendarEventById(v[i].event_id, ev) || ev.importance != CALENDAR_IMPORTANCE_HIGH) continue;
      int k = ArraySize(g_nT);
      ArrayResize(g_nT, k + 1);
      ArrayResize(g_nN, k + 1);
      g_nT[k] = v[i].time;
      g_nN[k] = ev.name;
     }
   g_nLoad = TimeLocal();
  }
void UpdateNews()
  {
   g_newsNow = "";
   g_nNext = "";
   if(InTester()) return;
   if(g_nLoad == 0 || (long)TimeLocal() - (long)g_nLoad > 900) LoadNews();
   long now = (long)TimeTradeServer(), best = 0;
   for(int i = 0; i < ArraySize(g_nT); i++)
     {
      long t = (long)g_nT[i];
      if(g_newsOn && now >= t - InpNewsBefore * 60 && now <= t + InpNewsAfter * 60) g_newsNow = g_nN[i] + " " + IstHM(g_nT[i]) + " IST";
      if(t > now && (best == 0 || t < best)) { best = t; g_nNext = g_nN[i] + " " + (t - now > 86400 ? "kal+ " : "") + IstHM(g_nT[i]) + " IST"; }
     }
  }

//--- ek hi account par ek hi chart se chale
void Lock()
  {
   if(InTester()) return;
   double me = (double)(ChartID() % 1000000007), id = GVGet("lock", 0), hb = GVGet("hb", 0);
   if(id != me && (double)(long)TimeLocal() - hb < 6) { g_dup = true; return; }
   g_dup = false;
   GVSet("lock", me);
   GVSet("hb", (double)(long)TimeLocal());
  }

void CloseAll()
  {
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0 || PositionGetString(POSITION_SYMBOL) != _Symbol) continue;
      int k = TfOfMagic(PositionGetInteger(POSITION_MAGIC));
      if(k < 0) continue;
      SetK(k);
      if(!trade.PositionClose(tk)) SetErr(StringFormat("%s close fail: %d", TFN[k], (int)trade.ResultRetcode()));
     }
  }
void DeletePending()
  {
   for(int i = OrdersTotal() - 1; i >= 0; i--)
     {
      ulong tk = OrderGetTicket(i);
      if(tk == 0 || OrderGetString(ORDER_SYMBOL) != _Symbol) continue;
      int k = TfOfMagic(OrderGetInteger(ORDER_MAGIC));
      if(k < 0) continue;
      SetK(k);
      if(!trade.OrderDelete(tk)) SetErr(StringFormat("%s pending nahi hata: %d", TFN[k], (int)trade.ResultRetcode()));
     }
  }

//====================================================================
//  DASHBOARD (Gold Luxe, full screen)
//====================================================================
#define C_BG     C'0,0,0'
#define C_PANEL  C'20,18,11'
#define C_LINE   C'74,61,26'
#define C_GOLD   C'212,175,55'
#define C_GOLD2  C'243,215,122'
#define C_TXT    C'233,228,212'
#define C_MUT    C'150,143,128'
#define C_OK     C'79,209,139'
#define C_BAD    C'255,93,93'
#define C_WARN   C'255,181,71'
#define F_SERIF  "Georgia"
#define F_SANS   "Segoe UI"
#define F_MONO   "Consolas"
#define ROWS     9

double g_s = 1.0, g_k = 1.0;
string g_sig = "", g_cf = "";
ulong  g_cfT = 0, g_lastDash = 0;
int    P(const double v) { return (int)MathRound(v * g_s * g_k); }
int    FontPt(const double px) { return (int)MathMax(6, MathRound(px * g_s * 0.75)); }
void   Del(const string nm) { ObjectDelete(0, PFX + nm); }
string Dot() { return "  " + ShortToString(0x00B7) + "  "; }
string Spaced(const string s) { string o = ""; int n = StringLen(s); for(int i = 0; i < n; i++) o += StringSubstr(s, i, 1) + (i < n - 1 ? " " : ""); return o; }
string Cut(const string s, const int n) { return StringLen(s) <= n ? s : StringSubstr(s, 0, n - 2) + ".."; }
string Money(double v)
  {
   string sg = v < -0.004 ? "-" : "";
   v = MathAbs(v);
   string s = DoubleToString(v, 2), o = "";
   int dot = StringFind(s, "."), c = 0;
   string ip = StringSubstr(s, 0, dot), fp = StringSubstr(s, dot);
   for(int i = StringLen(ip) - 1; i >= 0; i--) { o = StringSubstr(ip, i, 1) + o; c++; if(c % 3 == 0 && i > 0) o = "," + o; }
   return sg + (AccountInfoString(ACCOUNT_CURRENCY) == "USD" ? "$" + o + fp : o + fp + " " + AccountInfoString(ACCOUNT_CURRENCY));
  }
string Sgn(const double v) { return (v > 0.004 ? "+" : "") + Money(v); }
void Rect(const string nm, const int x, const int y, const int w, const int h, const color bg, const color bd, const int z = 0)
  {
   string n = PFX + nm;
   if(ObjectFind(0, n) < 0)
     {
      ObjectCreate(0, n, OBJ_RECTANGLE_LABEL, 0, 0, 0);
      ObjectSetInteger(0, n, OBJPROP_CORNER, CORNER_LEFT_UPPER);
      ObjectSetInteger(0, n, OBJPROP_BORDER_TYPE, BORDER_FLAT);
      ObjectSetInteger(0, n, OBJPROP_SELECTABLE, false);
      ObjectSetInteger(0, n, OBJPROP_HIDDEN, true);
      ObjectSetInteger(0, n, OBJPROP_BACK, false);
      ObjectSetInteger(0, n, OBJPROP_ZORDER, z);
     }
   ObjectSetInteger(0, n, OBJPROP_XDISTANCE, x);
   ObjectSetInteger(0, n, OBJPROP_YDISTANCE, y);
   ObjectSetInteger(0, n, OBJPROP_XSIZE, (int)MathMax(1, w));
   ObjectSetInteger(0, n, OBJPROP_YSIZE, (int)MathMax(1, h));
   ObjectSetInteger(0, n, OBJPROP_BGCOLOR, bg);
   ObjectSetInteger(0, n, OBJPROP_COLOR, bd);
  }
void Lbl(const string nm, const string txt, const int x, const int y, const double px, const color c, const string font = F_SANS, const bool right = false)
  {
   string n = PFX + nm;
   if(ObjectFind(0, n) < 0)
     {
      ObjectCreate(0, n, OBJ_LABEL, 0, 0, 0);
      ObjectSetInteger(0, n, OBJPROP_CORNER, CORNER_LEFT_UPPER);
      ObjectSetInteger(0, n, OBJPROP_SELECTABLE, false);
      ObjectSetInteger(0, n, OBJPROP_HIDDEN, true);
      ObjectSetInteger(0, n, OBJPROP_BACK, false);
      ObjectSetInteger(0, n, OBJPROP_ZORDER, 5);
      ObjectSetInteger(0, n, OBJPROP_ANCHOR, right ? ANCHOR_RIGHT_UPPER : ANCHOR_LEFT_UPPER);
      ObjectSetString(0, n, OBJPROP_FONT, font);
     }
   ObjectSetInteger(0, n, OBJPROP_XDISTANCE, x);
   ObjectSetInteger(0, n, OBJPROP_YDISTANCE, y);
   ObjectSetString(0, n, OBJPROP_TEXT, txt == "" ? " " : txt);
   ObjectSetInteger(0, n, OBJPROP_FONTSIZE, FontPt(px));
   ObjectSetInteger(0, n, OBJPROP_COLOR, c);
  }
void Btn(const string nm, const string txt, const int x, const int y, const int w, const int h, const color bg, const color fg)
  {
   string n = PFX + nm;
   if(ObjectFind(0, n) < 0)
     {
      ObjectCreate(0, n, OBJ_BUTTON, 0, 0, 0);
      ObjectSetInteger(0, n, OBJPROP_CORNER, CORNER_LEFT_UPPER);
      ObjectSetInteger(0, n, OBJPROP_SELECTABLE, false);
      ObjectSetInteger(0, n, OBJPROP_HIDDEN, true);
      ObjectSetInteger(0, n, OBJPROP_ZORDER, 10);
      ObjectSetString(0, n, OBJPROP_FONT, F_SANS);
     }
   ObjectSetInteger(0, n, OBJPROP_XDISTANCE, x);
   ObjectSetInteger(0, n, OBJPROP_YDISTANCE, y);
   ObjectSetInteger(0, n, OBJPROP_XSIZE, w);
   ObjectSetInteger(0, n, OBJPROP_YSIZE, h);
   ObjectSetString(0, n, OBJPROP_TEXT, txt);
   ObjectSetInteger(0, n, OBJPROP_FONTSIZE, FontPt(11));
   ObjectSetInteger(0, n, OBJPROP_BGCOLOR, bg);
   ObjectSetInteger(0, n, OBJPROP_COLOR, fg);
   ObjectSetInteger(0, n, OBJPROP_BORDER_COLOR, C_GOLD);
   ObjectSetInteger(0, n, OBJPROP_STATE, false);
  }
void BarUi(const string nm, const string title, const string valTxt, double frac, const color fill, const int x, const int y, const int w)
  {
   frac = MathMax(0, MathMin(1, frac));
   Lbl(nm + "_t", Spaced(title), x, y, 9, C_GOLD);
   Lbl(nm + "_v", valTxt, x + w, y, 10, C_TXT, F_MONO, true);
   Rect(nm + "_tr", x, y + P(18), w, (int)MathMax(3, P(7)), C'48,41,20', C'48,41,20', 1);
   Rect(nm + "_f", x, y + P(18), (int)MathMax(1, w * frac), (int)MathMax(3, P(7)), fill, fill, 2);
  }
void Card(const string nm, const int x, const int y, const int w, const int h, const string title, const string val, const color vc, const string s1, const string s2)
  {
   Rect(nm, x, y, w, h, C_PANEL, C_LINE, 1);
   Lbl(nm + "_t", Spaced(title), x + P(10), y + P(8), 9, C_GOLD);
   Lbl(nm + "_v", val, x + P(10), y + P(23), 18, vc, F_SERIF);
   Lbl(nm + "_1", s1, x + P(10), y + P(54), 9, C_TXT);
   Lbl(nm + "_2", s2, x + P(10), y + P(70), 9, C_MUT);
  }
bool DashOn() { return InpDashboard && !(InTester() && MQLInfoInteger(MQL_VISUAL_MODE) == 0); }
string LegTxt(const int k) { return !g_on[k] ? "off" : (g_leg[k] > 0 ? "UP" : (g_leg[k] < 0 ? "DOWN" : "-")); }

void Dash(const bool force = false)
  {
   if(!DashOn()) return;
   int W = (int)ChartGetInteger(0, CHART_WIDTH_IN_PIXELS), H = (int)ChartGetInteger(0, CHART_HEIGHT_IN_PIXELS, 0);
   if(W < 50 || H < 50) return;
   int dpi = (int)TerminalInfoInteger(TERMINAL_SCREEN_DPI);
   if(dpi <= 0) dpi = 96;
   g_k = dpi / 96.0;
   double Wl = W / g_k, Hl = H / g_k;
   g_s = MathMax(0.7, MathMin(2.2, MathMin(Wl / 1000.0, Hl / 440.0)));
   double LW = Wl / g_s, LH = Hl / g_s, M = 18, IW = LW - 2 * M;
   datetime srv = TimeTradeServer();
   if(InTester() || srv == 0) srv = TimeCurrent();
   double ask = Ask(), bid = Bid(), sp = ask - bid, eq = AccountInfoDouble(ACCOUNT_EQUITY), bal = AccountInfoDouble(ACCOUNT_BALANCE), fl = FloatPL(), dd = DDNow();
   if(g_cf != "" && GetTickCount64() > g_cfT) g_cf = "";

   // khule trade + pending
   int nPos = 0, nPend = 0;
   double lockM = 0, riskM = 0;
   string posSig = "";
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0 || PositionGetString(POSITION_SYMBOL) != _Symbol || TfOfMagic(PositionGetInteger(POSITION_MAGIC)) < 0) continue;
      nPos++;
      double op = PositionGetDouble(POSITION_PRICE_OPEN), sl = PositionGetDouble(POSITION_SL), lk = PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY ? sl - op : op - sl;
      double mm = MoveMoney(MathAbs(lk), PositionGetDouble(POSITION_VOLUME));
      if(lk > 0) lockM += mm; else riskM += mm;
      posSig += (string)tk + DoubleToString(sl, 2);
     }
   for(int i = OrdersTotal() - 1; i >= 0; i--)
     {
      ulong tk = OrderGetTicket(i);
      if(tk == 0 || OrderGetString(ORDER_SYMBOL) != _Symbol || TfOfMagic(OrderGetInteger(ORDER_MAGIC)) < 0) continue;
      nPend++;
      posSig += (string)tk;
     }

   // banner
   string al;
   color ac = C_OK, ab = C'8,22,14';
   bool real = !IsDemo();
   if(!g_ready) { al = "EA NAHI CHALEGA: " + g_cfgErr; ac = C_BAD; ab = C'34,8,8'; }
   else if(g_dup) { al = "EA doosre chart par pehle se chal raha hai. Ye chart sirf dikha raha hai, order nahi lagayega"; ac = C_BAD; ab = C'34,8,8'; }
   else if(real && InpDemoOnly) { al = "REAL ACCOUNT: ye EA abhi sirf DEMO ke liye hai, koi order nahi lagega (InpDemoOnly)"; ac = C_BAD; ab = C'34,8,8'; }
   else if(!TradeAllowed()) { al = "ALGO TRADING BAND: MT5 me Algo Trading ON karo. Server par pade order aur SL chalte rahenge, trailing nahi"; ac = C_BAD; ab = C'34,8,8'; }
   else if(g_halted) { al = "KUL GIRAWAT LIMIT " + Money(InpMaxDDUsd * g_cent) + ": naya trade band. Jaanch ke baad RESET LIMIT dabao"; ac = C_BAD; ab = C'34,8,8'; }
   else if(g_lastErr != "" && (long)TimeCurrent() - (long)g_lastErrT < 30) { al = g_lastErr; ac = C_BAD; ab = C'34,8,8'; }
   else if(g_paused) { al = "PAUSE: naya trade band, khule trade ka SL / trailing chal raha hai"; ac = C_WARN; ab = C'34,24,6'; }
   else if(g_dayStop) { al = "AAJ KI LIMIT " + Money(InpDayLossUsd * g_cent) + " poori: agle din " + DayIst() + " IST se phir chalega"; ac = C_WARN; ab = C'34,24,6'; }
   else if(g_newsNow != "") { al = "NEWS ROK: " + g_newsNow + ". Pending hataye, khule trade chal rahe hain"; ac = C_WARN; ab = C'34,24,6'; }
   else if(TimeCurrent() < g_spBadTill) { al = StringFormat("SPREAD ZYADA: %.2f (max %.0f). Pending hataye, theek hote hi phir lagenge", sp, InpMaxSpread); ac = C_WARN; ab = C'34,24,6'; }
   else if(g_slN >= 20 && g_slSum / g_slN > InpSlipWarn) { al = StringFormat("FISALAN ZYADA: ausat %.1f BTC (%d order). Backtest 10 par tha, is broker par ruk kar sochein", g_slSum / g_slN, g_slN); ac = C_WARN; ab = C'34,24,6'; }
   else
     {
      al = "EA CHALU: " + (nPos > 0 ? (string)nPos + " trade khula, trailing chal rahi" : (nPend > 0 ? "level tootne ka intezaar" : "naye swing ka intezaar"));
      for(int k = 0; k < NT; k++) if(g_on[k] && g_stTf[k] != "") { al = TFN[k] + ": " + g_stTf[k]; ac = C_WARN; ab = C'34,24,6'; }
     }

   // ghadi har second, baaki sirf kuch badle tab (VPS par bojh kam)
   Lbl("ist", "IST  " + TimeToString(ToIst(srv), TIME_SECONDS), P(M + IW), P(9), 13, C_GOLD2, F_MONO, true);
   Lbl("srv", "SERVER  " + TimeToString(srv, TIME_SECONDS), P(M + IW), P(28), 10, C_MUT, F_MONO, true);
   string sig = StringFormat("%d|%d|%d|%.2f|%.2f|%.2f|%.1f|%d|%d|%d|%d|%d|%d|%.2f|%d|%d|%d|%d|", W, H, dpi, eq, bal, fl, sp, nPos, nPend, (int)g_paused, (int)g_halted, (int)g_newsOn, (int)g_dayStop, g_dPL, g_slN, g_leg[0], g_leg[1], g_leg[2]) + al + posSig + g_cf + g_nNext + TimeToString(srv, TIME_MINUTES);
   if(!force && sig == g_sig) { ChartRedraw(0); return; }
   g_sig = sig;

   Rect("bg", 0, 0, W, H, C_BG, C_BG, 0);
   Lbl("brand", Spaced("AMCBTC") + "   " + EA_VERSION, P(M), P(9), 14, C_GOLD, F_SERIF);
   Lbl("sub", "BTC swing breakout" + Dot() + "M15 + M30 + H1" + Dot() + _Symbol + Dot() + "Magic " + (string)InpMagic, P(M), P(30), 10, C_MUT);
   Lbl("eqT", Spaced(real ? "EQUITY  (REAL)" : "EQUITY  (DEMO)"), P(M), P(52), 10, C_GOLD);
   Lbl("eq", Money(eq), P(M), P(64), 36, C_GOLD, F_SERIF);
   Lbl("eqS", "Balance " + Money(bal) + "     Aaj " + Sgn(g_dPL) + "     Khula " + Sgn(fl), P(M), P(112), 10, C_MUT);

   int bw = P(96), bh = P(30), bx = P(M + IW) - bw, by = P(66), bg = P(7);
   Btn("btnClose", g_cf == "close" ? "PAKKA? DOBARA" : "CLOSE ALL", bx, by, bw, bh, g_cf == "close" ? C_BAD : C'48,10,10', g_cf == "close" ? C_BG : C_BAD);
   Btn("btnDel", g_cf == "del" ? "PAKKA? DOBARA" : "DEL PENDING", bx - (bw + bg), by, bw, bh, g_cf == "del" ? C_WARN : C_PANEL, g_cf == "del" ? C_BG : C_GOLD);
   Btn("btnPause", g_paused ? "RESUME" : "PAUSE", bx - 2 * (bw + bg), by, bw, bh, g_paused ? C_GOLD : C_PANEL, g_paused ? C_BG : C_GOLD);
   Btn("btnNews", g_newsOn ? "NEWS: ON" : "NEWS: OFF", bx - 3 * (bw + bg), by, bw, bh, C_PANEL, g_newsOn ? C_OK : C_MUT);
   if(g_halted) Btn("btnReset", g_cf == "reset" ? "PAKKA? DOBARA" : "RESET LIMIT", bx, by + bh + P(5), bw, P(24), C_WARN, C_BG); else Del("btnReset");

   Rect("al", P(M), P(136), P(IW), P(28), ab, ac, 1);
   Lbl("alT", Cut(al, 135), P(M + 12), P(142), 11, ac);

   // cards
   double gap = 8, cw = (IW - 4 * gap) / 5.0;
   int up = 0, dn = 0, rowY = P(172), ch = P(90);
   for(int k = 0; k < NT; k++) if(g_on[k]) { if(g_leg[k] > 0) up++; if(g_leg[k] < 0) dn++; }
   Card("cT", P(M), rowY, P(cw), ch, "TREND", up > 0 && dn == 0 ? "UP" : (dn > 0 && up == 0 ? "DOWN" : "MIXED"), up > 0 && dn == 0 ? C_OK : (dn > 0 && up == 0 ? C_BAD : C_GOLD2), "M15 " + LegTxt(0) + "  M30 " + LegTxt(1), "H1 " + LegTxt(2) + "  (ZigZag chaal)");
   Card("cB", P(M + cw + gap), rowY, P(cw), ch, "BASKET", Sgn(fl), fl > 0.004 ? C_OK : (fl < -0.004 ? C_BAD : C_GOLD2), StringFormat("Khule %d / 3   Pending %d", nPos, nPend), "Lock " + Sgn(lockM) + "   Risk " + Money(riskM));
   Card("cD", P(M + 2 * (cw + gap)), rowY, P(cw), ch, "TODAY", Sgn(g_dPL), g_dPL > 0.004 ? C_OK : (g_dPL < -0.004 ? C_BAD : C_GOLD2), StringFormat("%d trade, %d jeet", g_dN, g_dW), "Din " + DayIst() + " IST se");
   Card("cC", P(M + 3 * (cw + gap)), rowY, P(cw), ch, "CYCLE 30 DIN", Sgn(g_mPL), g_mPL > 0.004 ? C_OK : (g_mPL < -0.004 ? C_BAD : C_GOLD2), StringFormat("%d trade, jeet %.0f%%", g_mN, g_mN > 0 ? 100.0 * g_mW / g_mN : 0.0), "Backtest me jeet 72%");
   double av = g_slN > 0 ? g_slSum / g_slN : 0;
   Card("cS", P(M + 4 * (cw + gap)), rowY, P(cw), ch, "FISALAN", g_slN > 0 ? StringFormat("%.1f BTC", av) : "-", g_slN == 0 ? C_GOLD2 : (av > InpSlipWarn ? C_BAD : (av > 12 ? C_WARN : C_OK)), StringFormat("%d order, max %.0f", g_slN, g_slMax), StringFormat("SL %.1f  Backtest 10", g_xsN > 0 ? g_xsSum / g_xsN : 0.0));

   // bars
   double bgp = 26, bwl = (IW - 2 * bgp) / 3.0;
   double dl = InpDayLossUsd * g_cent, dm = InpMaxDDUsd * g_cent, used = MathMax(0, -g_dPL), rf = MoveMoney(InpSL, MathMin(InpLot, InpMaxLot)) * 3;
   BarUi("pD", "DAILY LOSS", dl > 0 ? Money(used) + " / " + Money(dl) : "off", dl > 0 ? used / dl : 0, used > dl * 0.7 ? C_BAD : C_GOLD, P(M), P(272), P(bwl));
   BarUi("pM", "DRAWDOWN", dm > 0 ? Money(dd) + " / " + Money(dm) : Money(dd), dm > 0 ? dd / dm : 0, dd > dm * 0.7 ? C_BAD : C_GOLD, P(M + bwl + bgp), P(272), P(bwl));
   BarUi("pR", "KHULA RISK", Money(riskM) + " / " + Money(rf), rf > 0 ? riskM / rf : 0, C_WARN, P(M + 2 * (bwl + bgp)), P(272), P(bwl));

   double lot = MathMin(InpLot, InpMaxLot);
   Lbl("info", StringFormat("Lot %.2f", lot) + Dot() + StringFormat("SL %.0f = ", InpSL) + Money(MoveMoney(InpSL, lot)) + Dot() + StringFormat("Trail %.0f / %.0f", InpTrailStart, InpTrailDist) + Dot() + StringFormat("Spread %.2f", sp) + Dot() + "News: " + (InTester() ? "tester me nahi" : (g_nNext == "" ? "48 ghante me USD High nahi" : Cut(g_nNext, 46))), P(M), P(307), 10, C_MUT);

   // table: khule trade, phir pending (bhaav ke paas wala upar)
   double cx[7];
   cx[0] = M; cx[1] = M + 60; cx[2] = M + 175; cx[3] = M + 250; cx[4] = M + 390; cx[5] = M + 530; cx[6] = M + IW;
   string hd[7] = {"TF", "TYPE", "LOT", "ENTRY", "SL", "HAAL", "P/L"};
   bool showT = LH >= 372;
   int maxR = showT ? (int)MathMax(0, MathMin(ROWS, MathFloor((LH - 352) / 18.0))) : 0;
   if(showT) { for(int c = 0; c < 7; c++) Lbl("th" + (string)c, hd[c], P(cx[c]), P(328), 9, C_GOLD, F_SANS, c == 6); Rect("thl", P(M), P(343), P(IW), 1, C_LINE, C_LINE, 1); }
   else { for(int c = 0; c < 7; c++) Del("th" + (string)c); Del("thl"); }
   int row = 0, dg = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   for(int i = PositionsTotal() - 1; i >= 0 && row < maxR; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0 || PositionGetString(POSITION_SYMBOL) != _Symbol) continue;
      int k = TfOfMagic(PositionGetInteger(POSITION_MAGIC));
      if(k < 0) continue;
      bool buy = PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY;
      double op = PositionGetDouble(POSITION_PRICE_OPEN), sl = PositionGetDouble(POSITION_SL), pl = PositionGetDouble(POSITION_PROFIT) + PositionGetDouble(POSITION_SWAP), lk = buy ? sl - op : op - sl;
      string r = "r" + (string)row + "_";
      double y = 348 + row * 18;
      Lbl(r + "0", TFN[k], P(cx[0]), P(y), 10, C_GOLD2, F_MONO);
      Lbl(r + "1", buy ? "BUY" : "SELL", P(cx[1]), P(y), 10, buy ? C_OK : C_BAD, F_MONO);
      Lbl(r + "2", DoubleToString(PositionGetDouble(POSITION_VOLUME), 2), P(cx[2]), P(y), 10, C_TXT, F_MONO);
      Lbl(r + "3", DoubleToString(op, dg), P(cx[3]), P(y), 10, C_TXT, F_MONO);
      Lbl(r + "4", DoubleToString(sl, dg), P(cx[4]), P(y), 10, C_TXT, F_MONO);
      Lbl(r + "5", lk >= 0 ? "lock " + Sgn(MoveMoney(lk, PositionGetDouble(POSITION_VOLUME))) : "trailing abhi nahi", P(cx[5]), P(y), 10, lk >= 0 ? C_OK : C_MUT, F_MONO);
      Lbl(r + "6", Sgn(pl), P(cx[6]), P(y), 10, pl >= 0 ? C_OK : C_BAD, F_MONO, true);
      row++;
     }
   for(int i = OrdersTotal() - 1; i >= 0 && row < maxR; i--)
     {
      ulong tk = OrderGetTicket(i);
      if(tk == 0 || OrderGetString(ORDER_SYMBOL) != _Symbol) continue;
      int k = TfOfMagic(OrderGetInteger(ORDER_MAGIC));
      if(k < 0) continue;
      bool buy = OrderGetInteger(ORDER_TYPE) == ORDER_TYPE_BUY_STOP;
      double op = OrderGetDouble(ORDER_PRICE_OPEN), away = buy ? op - ask : bid - op;
      long left = 0;
      for(int j = 0; j < g_nl[k]; j++) if(g_lv[k][j].hi == buy && MathAbs(g_lv[k][j].px - op) < 1.5 * Pt()) left = (long)g_lv[k][j].exp - (long)TimeCurrent();
      string r = "r" + (string)row + "_";
      double y = 348 + row * 18;
      Lbl(r + "0", TFN[k], P(cx[0]), P(y), 10, C_MUT, F_MONO);
      Lbl(r + "1", buy ? "BUY STOP" : "SELL STOP", P(cx[1]), P(y), 10, C_MUT, F_MONO);
      Lbl(r + "2", DoubleToString(OrderGetDouble(ORDER_VOLUME_CURRENT), 2), P(cx[2]), P(y), 10, C_MUT, F_MONO);
      Lbl(r + "3", DoubleToString(op, dg), P(cx[3]), P(y), 10, C_MUT, F_MONO);
      Lbl(r + "4", DoubleToString(OrderGetDouble(ORDER_SL), dg), P(cx[4]), P(y), 10, C_MUT, F_MONO);
      Lbl(r + "5", StringFormat("%.0f door", away) + (left > 0 ? StringFormat(", %d gh bache", (int)(left / 3600)) : ""), P(cx[5]), P(y), 10, C_MUT, F_MONO);
      Lbl(r + "6", "-", P(cx[6]), P(y), 10, C_MUT, F_MONO, true);
      row++;
     }
   for(int r = row; r < ROWS; r++) for(int c = 0; c < 7; c++) Del("r" + (string)r + "_" + (string)c);
   if(showT && row == 0) Lbl("empty", "Abhi koi trade ya pending nahi", P(M), P(350), 10, C_MUT); else Del("empty");
   ChartRedraw(0);
  }

//====================================================================
//  EVENTS
//====================================================================
bool CheckInputs(string &err)
  {
   err = "";
   string s = _Symbol;
   StringToUpper(s);
   if(StringFind(s, "BTC") < 0) err += "BTC chart par lagao (abhi " + _Symbol + "); ";
   if(!g_on[0] && !g_on[1] && !g_on[2]) err += "koi timeframe chalu nahi; ";
   if(InpDepth < 3 || InpDepth > 100 || InpBackstep < 1 || InpBackstep >= InpDepth || InpDeviation < 0) err += "ZigZag inputs galat; ";
   if(InpExpiryHours < 1 || InpExpiryHours > 240) err += "Expiry 1-240 ghante; ";
   if(InpSamePx < 0) err += "InpSamePx minus nahi; ";
   if(InpLot <= 0 || InpMaxLot <= 0) err += "Lot 0 se bada ho; ";
   if(InpSL <= 0 || InpTrailDist <= 0 || InpTrailStart < InpTrailDist || InpTrailStep < 0) err += "SL > 0, Trail start >= Trail doori ho; ";
   if(InpDayLossUsd < 0 || InpMaxDDUsd < 0 || InpMaxSpread < 0) err += "limit minus nahi ho sakti; ";
   if(AccountInfoInteger(ACCOUNT_MARGIN_MODE) != ACCOUNT_MARGIN_MODE_RETAIL_HEDGING) err += "Hedging account chahiye; ";
   return err == "";
  }

int OnInit()
  {
   g_on[0] = InpM15; g_on[1] = InpM30; g_on[2] = InpH1;
   for(int k = 0; k < NT; k++)
     {
      g_nl[k] = 0; g_bar[k] = 0; g_seenH[k] = 0; g_seenL[k] = 0; g_leg[k] = 0; g_stTf[k] = ""; g_nextMod[k] = 0;
      g_nextTry[k][0] = 0; g_nextTry[k][1] = 0;
      g_rT[k][0] = 0; g_rT[k][1] = 0; g_rPx[k][0] = 0; g_rPx[k][1] = 0;
     }
   g_day = -1; g_lastPT = -1; g_dirty = true; g_sig = ""; g_cf = ""; g_lastErr = ""; g_nLoad = 0; g_t0 = GetTickCount64();
   string cur = AccountInfoString(ACCOUNT_CURRENCY);
   StringToUpper(cur);
   g_cent = cur == "USC" ? 100 : 1;
   g_ready = CheckInputs(g_cfgErr);
   if(!g_ready)
     {
      Print(EA_NAME, ": ", g_cfgErr);                           // popup nahi, dashboard me dikhega
      if(InTester()) return INIT_PARAMETERS_INCORRECT;
     }
   if(!GlobalVariableCheck(GVN("ddStart"))) GVSet("ddStart", (double)(long)TimeCurrent());
   g_ddStart = (datetime)(long)GVGet("ddStart", 0);
   g_skipBefore = (datetime)(long)GVGet("skip", 0);
   g_paused = GVGet("paused", 0) == 1;
   g_halted = GVGet("halted", 0) == 1;
   g_newsOn = GVGet("news", InpNews ? 1 : 0) == 1;
   Lock();
   UpdateNews();
   if(DashOn() && InpHidePrice) ChartSetInteger(0, CHART_SHOW, false);
   Dash(true);
   EventSetTimer(1);
   PrintFormat("%s %s chalu | %s | %s | magic %I64d | lot %.2f | SL %.0f | trail %.0f/%.0f | news %s", EA_NAME, EA_VERSION, _Symbol, IsDemo() ? "DEMO" : "REAL", InpMagic, MathMin(InpLot, InpMaxLot), InpSL, InpTrailStart, InpTrailDist, g_newsOn ? "ON" : "OFF");
   return INIT_SUCCEEDED;
  }

void OnDeinit(const int reason)
  {
   EventKillTimer();
   if(!g_dup && !InTester()) GVSet("hb", 0);
   ObjectsDeleteAll(0, PFX);
   ChartSetInteger(0, CHART_SHOW, true);
   ChartRedraw(0);
  }

void OnTick() { Engine(); }

void OnTimer()
  {
   Lock();
   UpdateNews();
   if(g_ready) SweepM1();
   Engine();
   Dash();
  }

void OnTradeTransaction(const MqlTradeTransaction &trans, const MqlTradeRequest &request, const MqlTradeResult &result)
  {
   if(trans.type != TRADE_TRANSACTION_DEAL_ADD || trans.symbol != _Symbol) return;
   if(!HistoryDealSelect(trans.deal)) { g_dirty = true; return; }
   int k = TfOfMagic(HistoryDealGetInteger(trans.deal, DEAL_MAGIC));
   if(k < 0) return;
   g_dirty = true;
   if(g_dup) return;
   bool buy = HistoryDealGetInteger(trans.deal, DEAL_TYPE) == DEAL_TYPE_BUY, isIn = HistoryDealGetInteger(trans.deal, DEAL_ENTRY) == DEAL_ENTRY_IN;
   double fp = HistoryDealGetDouble(trans.deal, DEAL_PRICE), lot = HistoryDealGetDouble(trans.deal, DEAL_VOLUME);
   double pl = HistoryDealGetDouble(trans.deal, DEAL_PROFIT) + HistoryDealGetDouble(trans.deal, DEAL_SWAP) + HistoryDealGetDouble(trans.deal, DEAL_COMMISSION);
   double lv = 0;
   string ev = "OUT";
   if(isIn)
     {
      ulong od = (ulong)HistoryDealGetInteger(trans.deal, DEAL_ORDER);
      if(HistoryOrderSelect(od)) lv = HistoryOrderGetDouble(od, ORDER_PRICE_OPEN);
      ev = "IN";
      if(lv > 0) KillUpTo(k, buy, lv);
     }
   else if(HistoryDealGetInteger(trans.deal, DEAL_REASON) == DEAL_REASON_SL) { lv = HistoryDealGetDouble(trans.deal, DEAL_SL); ev = "SL"; }
   double slip = lv > 0 ? (buy ? fp - lv : lv - fp) : 0;
   LogLine(StringFormat("%s,%s,%s,%.2f,%.2f,%.2f,%.2f,%.2f,%.2f", ev, TFN[k], isIn ? (buy ? "BUY" : "SELL") : (buy ? "SELL" : "BUY"), lot, lv, fp, slip, Ask() - Bid(), pl));
  }

bool Confirm(const string what)                                 // popup nahi: 5 second me dobara dabao
  {
   if(g_cf == what && GetTickCount64() <= g_cfT) { g_cf = ""; return true; }
   g_cf = what;
   g_cfT = GetTickCount64() + 5000;
   return false;
  }
void OnChartEvent(const int id, const long &lparam, const double &dparam, const string &sparam)
  {
   if(id == CHARTEVENT_CHART_CHANGE) { Dash(); return; }
   if(id != CHARTEVENT_OBJECT_CLICK || StringFind(sparam, PFX + "btn") != 0) return;
   ObjectSetInteger(0, sparam, OBJPROP_STATE, false);
   if(sparam == PFX + "btnPause") { g_paused = !g_paused; GVSet("paused", g_paused ? 1 : 0); Print(EA_NAME, g_paused ? ": PAUSE" : ": RESUME"); }
   else if(sparam == PFX + "btnNews") { g_newsOn = !g_newsOn; GVSet("news", g_newsOn ? 1 : 0); UpdateNews(); Print(EA_NAME, g_newsOn ? ": NEWS ON" : ": NEWS OFF"); }
   else if(!g_dup && sparam == PFX + "btnClose" && Confirm("close"))
     {
      g_paused = true; GVSet("paused", 1);                      // dobara apne aap na khule
      CloseAll();
      DeletePending();
      Print(EA_NAME, ": CLOSE ALL, ab PAUSE par");
     }
   else if(!g_dup && sparam == PFX + "btnDel" && Confirm("del"))
     {
      g_skipBefore = TimeCurrent(); GVSet("skip", (double)(long)g_skipBefore);
      for(int k = 0; k < NT; k++) g_nl[k] = 0;                  // purane level chhodo, naye swing se phir shuru
      DeletePending();
      Print(EA_NAME, ": DEL PENDING, ab naye swing ka intezaar");
     }
   else if(!g_dup && sparam == PFX + "btnReset" && g_halted && Confirm("reset"))
     {
      g_halted = false; GVSet("halted", 0);
      g_ddStart = TimeCurrent(); GVSet("ddStart", (double)(long)g_ddStart);
      g_dirty = true;
      Print(EA_NAME, ": RESET LIMIT, girawat ki ginti nayi");
     }
   Engine();
   Dash(true);
  }
//+------------------------------------------------------------------+
