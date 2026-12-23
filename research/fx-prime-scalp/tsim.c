#include <math.h>
/* tick sim. sig sorted by time. ty 0 market,1 limit. mode 0 fixed tp/sl, 1 trail (start,lock,step). busy: ek samay ek trade. gapms: 30 min se bada gap -> band */
int trun(int ns,const long long*st,const int*sd,const int*sty,const double*spx,int nt,const long long*T,const double*M,double sp,int mode,double tp,double sl,double start,double lock,double step,long long hold,long long limMs,long long cool,double K,int*ri,double*rp,int*rk,long long*rt,int*nofill){
  int m=0,p=0; long long busy=-1; *nofill=0;
  for(int s=0;s<ns;s++){ if(st[s]<=busy)continue; while(p<nt&&T[p]<st[s])p++; if(p>=nt)break; int d=sd[s]; int q=p; double ent;
    if(T[q]-st[s]>60000)continue;
    if(sty[s]==0) ent=M[q]+d*sp/2;
    else{ int f=0; for(;q<nt&&T[q]<=st[s]+limMs;q++){ double a=M[q]+d*sp/2; if(d>0?a<=spx[s]:a>=spx[s]){f=1;break;} } if(!f){(*nofill)++;busy=st[s]+limMs;continue;} ent=spx[s]; }
    double stop=-1e9,pl=0; int kd=3; long long t0=T[q]; int j;
    for(j=q+1;j<nt;j++){ if(T[j]-T[j-1]>1800000){j--;break;} pl=d*(M[j]-d*sp/2-ent)*K;
      if(pl<=-sl){kd=0;break;}
      if(mode==0){if(pl>=tp){pl=tp;kd=1;break;}}
      else{ if(pl<=stop+1e-9){kd=2;break;} if(pl>=start-1e-9){double lk=lock+floor((pl-start)/step+1e-6)*step; if(lk>stop)stop=lk;} }
      if(T[j]-t0>hold)break; }
    if(j>=nt)break;
    ri[m]=s;rp[m]=pl;rk[m]=kd;rt[m]=T[j];m++; busy=T[j]+cool; }
  return m; }
