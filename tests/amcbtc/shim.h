// AMCBTC EA ka LOGIC hissa C++ me chalane ke liye chhota MT5 + nakli broker (sirf jaanch ke liye)
#include <vector>
#include <string>
#include <map>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <cstdint>
#include <cstring>
#include <algorithm>
using std::vector; typedef std::string string; typedef unsigned long ulong; typedef long long datetime;
enum { PERIOD_M1 = 60, PERIOD_M15 = 900, PERIOD_M30 = 1800, PERIOD_H1 = 3600 };
typedef int ENUM_TIMEFRAMES; typedef int ENUM_ORDER_TYPE_TIME;
enum { SYMBOL_POINT, SYMBOL_ASK, SYMBOL_BID, SYMBOL_TRADE_TICK_SIZE, SYMBOL_DIGITS, SYMBOL_TRADE_STOPS_LEVEL, SYMBOL_TRADE_FREEZE_LEVEL, SYMBOL_EXPIRATION_MODE };
enum { SYMBOL_EXPIRATION_SPECIFIED = 4, ORDER_TIME_GTC = 0, ORDER_TIME_SPECIFIED = 2, TRADE_RETCODE_INVALID_EXPIRATION = 10022, TRADE_RETCODE_NO_CHANGES = 10025, TRADE_RETCODE_MARKET_CLOSED = 10018 };
enum { ORDER_MAGIC, ORDER_SYMBOL, ORDER_TYPE, ORDER_PRICE_OPEN, ORDER_TYPE_BUY_STOP = 4, ORDER_TYPE_SELL_STOP = 5 };
enum { POSITION_MAGIC, POSITION_SYMBOL, POSITION_TYPE, POSITION_PRICE_OPEN, POSITION_SL, POSITION_PROFIT, POSITION_SWAP, POSITION_IDENTIFIER, POSITION_TYPE_BUY = 0, POSITION_TYPE_SELL = 1 };
enum { DEAL_SYMBOL, DEAL_MAGIC, DEAL_TIME, DEAL_PROFIT, DEAL_SWAP, DEAL_COMMISSION, DEAL_ENTRY, DEAL_TYPE, DEAL_PRICE, DEAL_ORDER, DEAL_REASON, DEAL_SL, DEAL_ENTRY_IN = 0, DEAL_ENTRY_OUT = 1, DEAL_TYPE_BUY = 0, DEAL_REASON_SL = 4 };
struct MqlRates { datetime time; double open, high, low, close; };
static const string _Symbol = "BTCUSDm";
template <class A, class B> static double MathMax(A a, B b) { return a > b ? (double)a : (double)b; }
template <class A, class B> static double MathMin(A a, B b) { return a < b ? (double)a : (double)b; }
static double MathAbs(double x) { return fabs(x); } static double MathRound(double x) { return round(x); }
static double NormalizeDouble(double p, int d) { double m = pow(10, d); return round(p * m) / m; }
template <class T> static void ArrayResize(vector<T> &v, int n) { v.resize(n); }
static int PeriodSeconds(int tf) { return tf; }
template <class T> static T cv(T x) { return x; } static const char *cv(const string &s) { return s.c_str(); }
template <class... A> static string StringFormat(const char *f, A... a) { char b[600]; snprintf(b, sizeof b, f, cv(a)...); return b; }
// ---- bazaar ----
static double SP = 7, gBid, gAsk; static datetime gNow; static int64_t gMs;
static double SymbolInfoDouble(const string &, int w) { return w == SYMBOL_ASK ? gAsk : w == SYMBOL_BID ? gBid : 0.01; }
static long SymbolInfoInteger(const string &, int w) { return w == SYMBOL_DIGITS ? 2 : w == SYMBOL_EXPIRATION_MODE ? 15 : 0; }
static datetime TimeCurrent() { return gNow; } static ulong GetTickCount64() { return (ulong)gMs; }
struct Ser { int tf; vector<MqlRates> b; long cur = -1; };
static Ser SM1{60}, S15{900}, S30{1800}, S60{3600};
static Ser &ser(int tf) { return tf == 60 ? SM1 : tf == 900 ? S15 : tf == 1800 ? S30 : S60; }
static void feed(Ser &s) { datetime t = gNow / s.tf * s.tf; if (s.b.empty() || s.b.back().time != t) s.b.push_back({t, gBid, gBid, gBid, gBid}); MqlRates &r = s.b.back(); r.high = std::max(r.high, gBid); r.low = std::min(r.low, gBid); r.close = gBid; }
static datetime iTime(const string &, int tf, int sh) { Ser &s = ser(tf); return (long)s.b.size() > sh ? s.b[s.b.size() - 1 - sh].time : 0; }
static double iHigh(const string &, int tf, int sh) { Ser &s = ser(tf); return s.b[s.b.size() - 1 - sh].high; }
static double iLow(const string &, int tf, int sh) { Ser &s = ser(tf); return s.b[s.b.size() - 1 - sh].low; }
static int CopyRates(const string &, int tf, int start, int cnt, vector<MqlRates> &o) { Ser &s = ser(tf); long e = (long)s.b.size() - start, a = std::max(0L, e - cnt); if (e <= 0) return -1; o.assign(s.b.begin() + a, s.b.begin() + e); return (int)o.size(); }
static int CopyRates(const string &, int tf, datetime f, datetime t, vector<MqlRates> &o) { Ser &s = ser(tf); o.clear(); long i = (long)s.b.size(); while (i > 0 && s.b[i - 1].time >= f) i--; for (; i < (long)s.b.size() && s.b[i].time <= t; i++) o.push_back(s.b[i]); return (int)o.size(); }
// ---- broker ----
struct Ord { ulong tk; long mg, ty; double px, sl; datetime ex; }; struct PosT { ulong tk; long mg, ty; double op, sl; datetime ot; double lv; ulong id; };
struct Deal { datetime t; long mg, en, ty, rs; double pr, pl, sl; ulong ord; }; struct Tr { datetime a, b; long mg; bool buy; double op, cl, pl; };
static vector<Ord> OR; static vector<PosT> PS; static vector<Deal> DL; static vector<Tr> TR_; static std::map<ulong, double> HO; static ulong TK = 1; static long nReq = 0, nMod = 0, nPl = 0, nDel = 0;
static Ord *so; static PosT *sp_; static size_t hFrom = 0;
static int OrdersTotal() { return (int)OR.size(); } static ulong OrderGetTicket(int i) { so = &OR[i]; return so->tk; }
static long OrderGetInteger(int w) { return w == ORDER_MAGIC ? so->mg : so->ty; } static double OrderGetDouble(int) { return so->px; } static string OrderGetString(int) { return _Symbol; }
static int PositionsTotal() { return (int)PS.size(); } static ulong PositionGetTicket(int i) { sp_ = &PS[i]; return sp_->tk; }
static long PositionGetInteger(int w) { return w == POSITION_MAGIC ? sp_->mg : w == POSITION_IDENTIFIER ? (long)sp_->id : sp_->ty; } static string PositionGetString(int) { return _Symbol; }
static double PositionGetDouble(int w) { switch (w) { case POSITION_PRICE_OPEN: return sp_->op; case POSITION_SL: return sp_->sl; case POSITION_PROFIT: return (sp_->ty == 0 ? gBid - sp_->op : sp_->op - gAsk) * 0.01; } return 0; }
static bool HistorySelect(datetime f, datetime) { hFrom = DL.size(); while (hFrom > 0 && DL[hFrom - 1].t >= f) hFrom--; return true; }
static int HistoryDealsTotal() { return (int)(DL.size() - hFrom); } static ulong HistoryDealGetTicket(int i) { return hFrom + i + 1; }
static string HistoryDealGetString(ulong, int) { return _Symbol; }
static long HistoryDealGetInteger(ulong d, int w) { Deal &x = DL[d - 1]; switch (w) { case DEAL_MAGIC: return x.mg; case DEAL_TIME: return x.t; case DEAL_ENTRY: return x.en; case DEAL_TYPE: return x.ty; case DEAL_ORDER: return (long)x.ord; case DEAL_REASON: return x.rs; } return 0; }
static double HistoryDealGetDouble(ulong d, int w) { Deal &x = DL[d - 1]; return w == DEAL_PROFIT ? x.pl : w == DEAL_PRICE ? x.pr : w == DEAL_SL ? x.sl : 0; }
static double HistoryOrderGetDouble(ulong o, int) { return HO.count(o) ? HO[o] : 0; } static bool HistoryOrderSelect(ulong o) { return HO.count(o) > 0; }
static void bClose(size_t i, double px, long why) { PosT p = PS[i]; double pl = (p.ty == 0 ? px - p.op : p.op - px) * 0.01; DL.push_back({gNow, p.mg, 1, p.ty == 0 ? 1 : 0, why, px, pl, p.sl, 0}); TR_.push_back({p.ot, gNow, p.mg, p.ty == 0, p.op, px, pl}); PS.erase(PS.begin() + i); }
static void OnFill(long mg, bool buy, double lv);
static void broker() {
  for (size_t i = PS.size(); i-- > 0;) { if (PS[i].ty == 0 ? gBid <= PS[i].sl : gAsk >= PS[i].sl) bClose(i, PS[i].ty == 0 ? gBid : gAsk, DEAL_REASON_SL); }
  for (size_t i = 0; i < OR.size();) { Ord o = OR[i]; if (o.ex && o.ex <= gNow) { OR.erase(OR.begin() + i); continue; }
    bool buy = o.ty == ORDER_TYPE_BUY_STOP; if (buy ? gAsk < o.px : gBid > o.px) { i++; continue; }
    OR.erase(OR.begin() + i); double f = buy ? gAsk : gBid; HO[o.tk] = o.px; PS.push_back({TK++, o.mg, buy ? 0 : 1, f, o.sl, gNow, o.px, o.tk}); DL.push_back({gNow, o.mg, 0, buy ? 0 : 1, 3, f, 0, 0, o.tk}); OnFill(o.mg, buy, o.px); }
}
struct CTrade { long mg = 0; long rc = 10009; void SetExpertMagicNumber(ulong m) { mg = m; } void SetTypeFillingBySymbol(const string &) {} long ResultRetcode() { return rc; } string ResultRetcodeDescription() { return "x"; }
  bool put(bool buy, double px, double sl, datetime ex) { nReq++; nPl++; if (buy ? px <= gAsk : px >= gBid) { rc = 10015; return false; } OR.push_back({TK++, mg, buy ? 4 : 5, px, sl, ex}); return true; }
  bool BuyStop(double, double px, const string &, double sl, double, int, datetime ex, const string &) { return put(true, px, sl, ex); } bool SellStop(double, double px, const string &, double sl, double, int, datetime ex, const string &) { return put(false, px, sl, ex); }
  bool OrderDelete(ulong t) { nReq++; nDel++; for (size_t i = 0; i < OR.size(); i++) if (OR[i].tk == t) { OR.erase(OR.begin() + i); return true; } return false; }
  bool PositionModify(ulong t, double sl, double) { nReq++; nMod++; for (auto &p : PS) if (p.tk == t) { if (p.ty == 0 ? sl >= gBid : sl <= gAsk) { rc = 10016; return false; } p.sl = sl; return true; } return false; }
  bool PositionClose(ulong t) { nReq++; for (size_t i = 0; i < PS.size(); i++) if (PS[i].tk == t) { bClose(i, PS[i].ty == 0 ? gBid : gAsk, 3); return true; } return false; } };
static CTrade trade;
static bool TradeAllowed() { return true; } static bool IsDemo() { return true; } static double LotNow() { return 0.01; } static void GVSet(const string &, double) {}
static long nErr = 0; static string lastE; static void SetErr(const string &e) { if (nErr++ < 8) fprintf(stderr, "ERR %lld %s\n", gNow, e.c_str()); }
