/* Exness tick history CSV ("Exness","Symbol","Timestamp","Bid","Ask") -> M1: t,o,h,l,c(bid),ticks,spread(ausat). stdin -> stdout */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static long days(int y,int m,int d){ y-=m<=2; long era=(y>=0?y:y-399)/400; unsigned yoe=(unsigned)(y-era*400),doy=(153*(m+(m>2?-3:9))+2)/5+d-1,doe=yoe*365+yoe/4-yoe/100+doy; return era*146097+(long)doe-719468; }
static char L[512];
int main(int ac,char**av){ int dg=ac>1?atoi(av[1]):2; long cur=-1,n=0,tot=0,bad=0,back=0; double o=0,h=0,l=0,c=0,sp=0;
 while(fgets(L,sizeof L,stdin)){ char*p=L; char*f[8]; int k=0; for(char*q=strtok(p,",\r\n");q&&k<8;q=strtok(NULL,",\r\n")){ if(*q=='"'){q++; size_t z=strlen(q); if(z&&q[z-1]=='"')q[z-1]=0;} f[k++]=q; }
  int Y,M,D,H,I; double S; if(k<5||sscanf(f[2],"%d-%d-%d%*c%d:%d:%lf",&Y,&M,&D,&H,&I,&S)!=6){bad++;continue;}
  double b=atof(f[3]),a=atof(f[4]); if(b<=0){bad++;continue;} long t=days(Y,M,D)*86400L+H*3600L+I*60L;
  if(t<cur){back++;continue;} if(t!=cur){ if(cur>=0)printf("%ld,%.*f,%.*f,%.*f,%.*f,%ld,%.3f\n",cur,dg,o,dg,h,dg,l,dg,c,n,sp/n); cur=t;o=h=l=c=b;n=0;sp=0; }
  if(b>h)h=b; if(b<l)l=b; c=b; n++; sp+=a>b?a-b:0; tot++; }
 if(cur>=0)printf("%ld,%.*f,%.*f,%.*f,%.*f,%ld,%.3f\n",cur,dg,o,dg,h,dg,l,dg,c,n,sp/n);
 fprintf(stderr,"ticks %ld bad %ld ulta-samay %ld\n",tot,bad,back); return 0; }
