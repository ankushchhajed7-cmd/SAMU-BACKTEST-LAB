// npm i pinets (repo ke bahar), phir: NODE_PATH=<node_modules> node pine-run.cjs "indicators/SAMU Levels v1.00.pine"
const {PineTS}=require('pinets');const fs=require('fs');
const src=fs.readFileSync(process.argv[2],'utf8');
(async()=>{for(const inst of ['GOLD','BTC','OILH1','EURGBP']){
 const d=JSON.parse(fs.readFileSync(`/tmp/d-${inst}.json`));
 const prov={async getMarketData(id,tf,limit,s,e){let a=(tf==='240'||tf==='4h')?d.h4:d.h1;if(s)a=a.filter(x=>x.openTime>=s);if(e)a=a.filter(x=>x.openTime<=e);return a},
  async getSymbolInfo(){return{ticker:d.tick,tickerid:'X:'+d.tick,prefix:'X',root:d.tick,type:'forex',session:'24x7',timezone:'Etc/UTC',currency:'USD',mintick:d.mint,minmove:1,pricescale:1/d.mint,pointvalue:1}},configure(){}};
 const p=new PineTS(prov,'X:'+d.tick,'60',undefined,d.h1[0].openTime,d.h1.at(-1).openTime);
 const r=await p.run(src);
 const P=r.plots;const cnt=n=>P[n]?.data?.filter(x=>x.value===true||x.value===1||(x.value&&typeof x.value!=='object')).map(x=>x.time/1000)??null;
 const tim=(n)=>cnt(n)||[];
 const n=[...tim('BUY').map(t=>[t,1]),...tim('SELL').map(t=>[t,-1])].sort((a,b)=>a[0]-b[0]);
 const q=[...tim('STRONG BUY').map(t=>[t,1]),...tim('STRONG SELL').map(t=>[t,-1])].sort((a,b)=>a[0]-b[0]);
 const same=(a,b)=>{const A=new Set(a.map(x=>x[0]+'|'+x[1]));return b.filter(x=>A.has(x[0]+'|'+x[1])).length};
 const val=n=>{const v=r.context?.[n];return v};
 console.log(inst,'Pine normal',n.length,'py',d.py.norm.length,'same',same(n,d.py.norm),'| strong',q.length,'py',d.py.strong.length,'same',same(q,d.py.strong));
 const pr=Object.keys(P);if(inst==='GOLD')console.log(pr);
 const t=P['__tables__']||P['tables'];
 try{const T=JSON.stringify(P,(k,v)=>k==='data'&&Array.isArray(v)&&v.length>50?v.slice(-1):v);const m=T.match(/\d+ trade[^"]*/g);console.log(' table:',[...new Set(m||[])].slice(-4));const l=T.match(/(STRONG )?(BUY|SELL) [<>][^"]*/g);console.log(' label:',[...new Set(l||[])].slice(-4))}catch(e){console.log(e.message)}
 console.log(' py R',d.py.norm.reduce((a,x)=>a+x[2],0).toFixed(1),d.py.strong.reduce((a,x)=>a+x[2],0).toFixed(1));
}})().catch(e=>{console.error('ERR',e.stack?.slice(0,1500));process.exit(1)});
