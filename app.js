(()=>{
'use strict';
const LW=window.LightweightCharts,PT=window.BTCPatterns,$=id=>document.getElementById(id);
const DAY=864e5,HIST_T0=Date.UTC(2010,6,18),BIN_START=Date.UTC(2017,7,17),G=Date.UTC(2009,0,3);
const A=-16.456483779094803,B=5.673759833501446,LO=-0.70,BW=(1.22-LO)/9;
const BN=["Fire sale","Strong buy","Accumulate","Still cheap","Fair value","Hold","Heating up","Overheated","Bubble peak"];
const BC=["#2b59c3","#1fa3c9","#2fb36b","#9ccc3d","#f2d43a","#f5a623","#ef6b2b","#d93a2b","#a3162d"];
const mid=t=>A+B*Math.log10(Math.max(30,(t-G)/DAY));
const bandOf=(t,p)=>Math.max(0,Math.min(8,Math.floor((Math.log10(p)-mid(t)-LO)/BW)));
const HOSTS=['https://data-api.binance.vision','https://api.binance.com','https://api1.binance.com'];
const TF={'1h':{api:'1h',ms:36e5,init:160},'4h':{api:'4h',ms:144e5,init:160},'8h':{api:'8h',ms:288e5,init:150},'12h':{api:'12h',ms:432e5,init:150},
  '1D':{agg:'D',init:300},'1W':{agg:'W',init:220},'1M':{agg:'M',init:1e4},'3M':{agg:'Q',init:1e4}};
const IND=[['vol','Volume'],['ma','MA 50 / 200'],['rsi','RSI 14']];
const MOD=[['rain','Rainbow bands'],['pl','Power-law corridor'],['w200','200-week MA'],['bear','Bear-market lines (200/300/400-week)'],['mayer','Mayer Multiple bands'],['grm','Golden Ratio Multiplier'],['pi','Pi Cycle Top'],['halv','Halvings']];
const PAT=[['sr','Support / resistance'],['chan','Channels'],['tri','Triangles'],['wedge','Wedges'],['dbl','Double top / bottom'],['hs','Head & shoulders'],['fib','Fibonacci'],['cross','Golden / death cross'],['div','RSI divergence'],['eng','Engulfing'],['ham','Hammer / shooting star'],['star','Morning / evening star']];
const S={tf:'1D',log:true,hist:0,mod:{pl:0,bear:0,w200:0,mayer:0,grm:0,pi:0,halv:1},ind:{vol:1,ma:1,rsi:1,rain:1},pat:{sr:1,chan:1,tri:1,wedge:1,dbl:1,hs:1,fib:0,cross:1,div:1,eng:1,ham:1,star:1}};
try{const s=JSON.parse(localStorage.getItem('btcapp.v1')||'{}');if(s.tf&&TF[s.tf])S.tf=s.tf;if(typeof s.log==='boolean')S.log=s.log;S.hist=s.hist?1:0;Object.assign(S.ind,s.ind||{});Object.assign(S.pat,s.pat||{});Object.assign(S.mod,s.mod||{})}catch(e){}
const saveS=()=>{try{localStorage.setItem('btcapp.v1',JSON.stringify(S))}catch(e){}};
const fmt=PT.fmt,fmtV=v=>v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(2)+'M':v>=1e3?(v/1e3).toFixed(1)+'K':v.toFixed(0);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const isIntra=tf=>!!TF[tf].api;

// ---------- data ----------
const histBars=()=>window.BTC_HIST.map((c,i,a)=>{const p=i?a[i-1]:c;return{t:HIST_T0+i*DAY,o:p,h:Math.max(p,c),l:Math.min(p,c),c,v:0,s:1}});
let host=0,live=false,daily=[],intra={},done={},lastOk=0;
async function fetchK(interval,q){
  const qs=new URLSearchParams({symbol:'BTCUSDT',interval,...q}).toString();let err;
  for(let k=0;k<HOSTS.length;k++){const h=HOSTS[(host+k)%HOSTS.length];
    try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),9000);
      const r=await fetch(h+'/api/v3/klines?'+qs,{signal:ac.signal,cache:'no-store'});clearTimeout(to);
      if(!r.ok)throw new Error('HTTP '+r.status);const j=await r.json();if(!Array.isArray(j))throw new Error('bad');
      host=(host+k)%HOSTS.length;lastOk=Date.now();
      return j.map(x=>({t:+x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}));
    }catch(e){err=e}}
  throw err||new Error('fetch failed');
}
const merge=(a,b)=>{const m=new Map();for(const x of a)m.set(x.t,x);for(const x of b)m.set(x.t,x);return[...m.values()].sort((x,y)=>x.t-y.t)};
function readCache(){try{return JSON.parse(localStorage.getItem('btcapp.1d')||'null')}catch(e){return null}}
function writeCache(a){try{localStorage.setItem('btcapp.1d',JSON.stringify(a.map(x=>[x.t,x.o,x.h,x.l,x.c,Math.round(x.v)])))}catch(e){}}
async function loadDaily(){
  const pre=histBars().filter(b=>b.t<BIN_START);
  let cache=(readCache()||[]).map(x=>({t:x[0],o:x[1],h:x[2],l:x[3],c:x[4],v:x[5]}));
  try{let out=cache.slice(0,-2),since=out.length?out[out.length-1].t+DAY:BIN_START;
    for(let g=0;g<10;g++){const k=await fetchK('1d',{startTime:since,limit:1000});out=merge(out,k);if(k.length<1000)break;since=k[k.length-1].t+DAY}
    writeCache(out);live=true;daily=pre.concat(out);
  }catch(e){live=false;daily=cache.length?pre.concat(cache):histBars()}
}
async function loadIntra(tf){
  if(intra[tf])return;try{intra[tf]=await fetchK(TF[tf].api,{limit:1000});live=true}catch(e){intra[tf]=null;live=false}
}
async function loadOlder(tf){
  const a=intra[tf];if(!a||done[tf]||a[0].t<=BIN_START)return 0;
  try{const k=await fetchK(TF[tf].api,{endTime:a[0].t-1,limit:1000});if(k.length<1000)done[tf]=1;intra[tf]=merge(k,a);return intra[tf].length-a.length}catch(e){return 0}
}
function agg(src,kind){
  if(kind==='D')return src;const out=[];let cur=null,key=null;
  for(const b of src){const d=new Date(b.t);let k,ts;
    if(kind==='W'){ts=b.t-((d.getUTCDay()+6)%7)*DAY;k=ts}
    else if(kind==='M'){k=d.getUTCFullYear()*12+d.getUTCMonth();ts=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),1)}
    else{const q=Math.floor(d.getUTCMonth()/3);k=d.getUTCFullYear()*4+q;ts=Date.UTC(d.getUTCFullYear(),q*3,1)}
    if(k!==key){cur={t:ts,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v,s:b.s};out.push(cur);key=k}
    else{cur.h=Math.max(cur.h,b.h);cur.l=Math.min(cur.l,b.l);cur.c=b.c;cur.v+=b.v;if(b.s)cur.s=1}}
  return out;
}
function futT(k){const lt=bars[bars.length-1].t,tf=TF[S.tf];if(tf.ms)return lt+k*tf.ms;if(tf.agg==='D')return lt+k*DAY;if(tf.agg==='W')return lt+k*7*DAY;const d=new Date(lt),m=tf.agg==='M'?k:3*k;return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+m,1)}
const getBars=tf=>isIntra(tf)?(intra[tf]||[]):agg(daily,TF[tf].agg);

// ---------- chart ----------
const dark=matchMedia('(prefers-color-scheme: dark)');
const pal=()=>dark.matches?{bg:'#131722',ink:'#d1d4dc',grid:'#1e222d',line:'#2a2e39',mut:'#868b98'}:{bg:'#ffffff',ink:'#131722',grid:'#f0f3fa',line:'#e0e3eb',mut:'#6a6f7d'};
const hx=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));
const blend=(c,bg,a)=>{const x=hx(c),y=hx(bg);return'rgb('+x.map((v,k)=>Math.round(y[k]+(v-y[k])*a)).join(',')+')'};
const fmtT=(sec,withTime)=>{const d=new Date(sec*1000);return withTime?d.toLocaleString(undefined,{day:'numeric',month:'short',year:'2-digit',hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})};
let LEG=[],mods=[],gs,scOvl=[],scPl=[],alPl=[],SEL=null,chart,cs,vs,m50,m200,rs,bands=[],ovl=[],rsiOvl=[],plines=[],mk,bars=[],idx=new Map(),det=null;
function build(){
  const p=pal();if(chart)chart.remove();
  chart=LW.createChart($('chart'),{autoSize:true,
    layout:{background:{type:'solid',color:p.bg},textColor:p.ink,fontSize:12,attributionLogo:true,panes:{separatorColor:p.line,enableResize:true}},
    grid:{vertLines:{color:p.grid},horzLines:{color:p.grid}},
    rightPriceScale:{borderColor:p.line},
    timeScale:{borderColor:p.line,timeVisible:true,secondsVisible:false,rightOffset:6,shiftVisibleRangeOnNewBar:true,
      tickMarkFormatter:(t,type)=>{const d=new Date(t*1000),intr=isIntra(S.tf);
        if(type===0)return String(intr?d.getFullYear():d.getUTCFullYear());
        if(type===1)return d.toLocaleDateString(undefined,{month:'short',timeZone:intr?undefined:'UTC'});
        if(type===2)return String(intr?d.getDate():d.getUTCDate());
        return d.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})}},
    localization:{timeFormatter:t=>fmtT(t,isIntra(S.tf)),priceFormatter:v=>v>=1000?Math.round(v).toLocaleString('en-US'):(+v.toPrecision(5)).toString()},
    crosshair:{mode:0},kineticScroll:{touch:true,mouse:false},handleScroll:{mouseWheel:true,pressedMouseMove:true,horzTouchDrag:true,vertTouchDrag:true},handleScale:{axisPressedMouseMove:{time:true,price:true}}});
  bands=[];
  if(S.ind.rain){
    for(let b=8;b>=-1;b--){const col=b<0?p.bg:blend(BC[b],p.bg,dark.matches?.34:.42);
      bands.push({b,s:chart.addSeries(LW.AreaSeries,{topColor:col,bottomColor:col,lineVisible:false,lineWidth:1,lineColor:col,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false,autoscaleInfoProvider:()=>null})})}
  }
  vs=S.ind.vol?chart.addSeries(LW.HistogramSeries,{priceScaleId:'vol',priceFormat:{type:'volume'},priceLineVisible:false,lastValueVisible:false}):null;
  if(vs)chart.priceScale('vol').applyOptions({scaleMargins:{top:.82,bottom:0}});
  LEG=[];const U={'1h':'hour','4h':'4-hour','8h':'8-hour','12h':'12-hour','1D':'day','1W':'week','1M':'month','3M':'quarter'}[S.tf];
  m200=S.ind.ma?chart.addSeries(LW.LineSeries,{color:'#e8b730',lineWidth:2,priceLineVisible:false,lastValueVisible:true,title:'200-'+U+' MA',crosshairMarkerVisible:false}):null;
  m50=S.ind.ma?chart.addSeries(LW.LineSeries,{color:'#2962ff',lineWidth:1,priceLineVisible:false,lastValueVisible:true,title:'50-'+U+' MA',crosshairMarkerVisible:false}):null;
  if(m50){LEG.push({s:m50,name:'',col:'#2962ff',ma:50},{s:m200,name:'',col:'#e8b730',ma:200})}
  mods=[];const ml=(key,col,w,dash,title)=>{const x=chart.addSeries(LW.LineSeries,{color:col,lineWidth:w,lineStyle:dash||0,priceLineVisible:false,lastValueVisible:!!title,title:title||'',crosshairMarkerVisible:false,autoscaleInfoProvider:()=>null});mods.push({key,s:x});if(title)LEG.push({s:x,name:title,col});return x};
  if(S.mod.pl){ml('plS','#26a69a',2,2,'Power-law support');ml('plT','#ef5350',2,2,'Power-law tops')}
  if(S.mod.w200&&!S.mod.bear)ml('w200','#c77dff',3,0,'200-week MA');
  if(S.mod.bear){ml('wk200','#ef5350',2,0,'200-week MA');ml('wk300','#b388ff',2,0,'300-week MA');ml('wk400','#2ecc71',2,0,'400-week MA')}
  if(S.mod.mayer){ml('may08','#26a69a',1,1,'Mayer 0.8× (200-day MA)');ml('may1','#8a8f99',1,1,'200-day MA');ml('may24','#ef5350',1,1,'Mayer 2.4× (200-day MA)')}
  if(S.mod.grm){ml('g16','#f5a623',1,0,'350-day MA ×1.6');ml('g2','#ef6b2b',1,0,'350-day MA ×2');ml('g3','#d93a2b',1,0,'350-day MA ×3')}
  if(S.mod.pi){ml('pi111','#ff9f43',2,0,'Pi Cycle: 111-day MA');ml('pi350','#2ecc71',2,0,'Pi Cycle: 350-day MA ×2')}
  cs=chart.addSeries(LW.CandlestickSeries,{upColor:'#26a69a',downColor:'#ef5350',borderVisible:false,wickUpColor:'#26a69a',wickDownColor:'#ef5350'});
  mk=LW.createSeriesMarkers(cs,[]);cs.priceScale().applyOptions({scaleMargins:{top:0.06,bottom:0.08}});gs=chart.addSeries(LW.CandlestickSeries,{priceLineVisible:false,lastValueVisible:false,upColor:'rgba(38,166,154,.32)',downColor:'rgba(239,83,80,.32)',borderVisible:false,wickUpColor:'rgba(38,166,154,.45)',wickDownColor:'rgba(239,83,80,.45)'});cs.priceScale().applyOptions({mode:S.log?1:0});
  rs=null;if(S.ind.rsi){rs=chart.addSeries(LW.LineSeries,{color:'#9c6ade',lineWidth:1,priceLineVisible:false,lastValueVisible:true,autoscaleInfoProvider:()=>({priceRange:{minValue:0,maxValue:100}})},1);
    [70,30].forEach(v=>rs.createPriceLine({price:v,color:p.mut,lineWidth:1,lineStyle:2,axisLabelVisible:false}));
    rs.priceScale().applyOptions({mode:0,scaleMargins:{top:.08,bottom:.08}});const ps=chart.panes();if(ps[1])ps[1].setStretchFactor(.22),ps[0].setStretchFactor(.78)}
  ovl=[];rsiOvl=[];plines=[];scOvl=[];scPl=[];alPl=[];
  chart.subscribeCrosshairMove(legend);
  chart.timeScale().subscribeVisibleLogicalRangeChange(onRange);
}
const sec=t=>Math.floor(t/1000);
function maTitles(){const U={'1h':'hour','4h':'4-hour','8h':'8-hour','12h':'12-hour','1D':'day','1W':'week','1M':'month','3M':'quarter'}[S.tf];
  for(const L of LEG)if(L.ma){L.name=L.ma+'-'+U+' MA';L.hide=L.ma===200&&S.tf==='1W'&&S.mod.bear;L.s.applyOptions({title:L.name,visible:!L.hide})}}
function setData(){maTitles();
  bars=getBars(S.tf);idx=new Map(bars.map((b,i)=>[sec(b.t),i]));
  const cd=bars.map(b=>({time:sec(b.t),open:b.o,high:b.h,low:b.l,close:b.c}));if(bars.length)for(let k=1;k<=80;k++)cd.push({time:sec(futT(k))});cs.setData(cd);
  if(vs)vs.setData(bars.map(b=>({time:sec(b.t),value:b.v,color:b.c>=b.o?'rgba(38,166,154,.45)':'rgba(239,83,80,.45)'})));
  const c=bars.map(b=>b.c);
  if(m50){const a=PT.sma(c,50),z=PT.sma(c,200);m50.setData(bars.map((b,i)=>a[i]==null?{time:sec(b.t)}:{time:sec(b.t),value:a[i]}));m200.setData(bars.map((b,i)=>z[i]==null?{time:sec(b.t)}:{time:sec(b.t),value:z[i]}))}
  if(rs){const r=PT.rsiOf(c);rs.setData(bars.map((b,i)=>r[i]==null?{time:sec(b.t)}:{time:sec(b.t),value:r[i]}))}
  for(const {b,s} of bands){const e=b<0?0:b+1;const d=bars.map(x=>({time:sec(x.t),value:10**(mid(x.t)+LO+e*BW)}));if(bars.length)for(let k=1;k<=80;k++){const t=futT(k);d.push({time:sec(t),value:10**(mid(t)+LO+e*BW)})}s.setData(d)}
  modelData();
  patterns();header();
}
// ---------- valuation models (computed on daily closes, shown on any timeframe) ----------
const PLS=[-15.913351386524893,5.438381225280273],PLT=[-9.53904521237013,3.8961659900733334];
let DM=null;
function dailyModels(){
  if(DM&&DM.n===daily.length&&DM.last===daily[daily.length-1].c)return DM;
  const c=daily.map(b=>b.c);DM={n:daily.length,last:c[c.length-1],t0:daily[0].t,s111:PT.sma(c,111),s200:PT.sma(c,200),s350:PT.sma(c,350),s1400:PT.sma(c,1400)};
  // weekly-close (Sunday) moving averages, held through the following week
  const wc=[],wi=[];daily.forEach((b,i)=>{if(new Date(b.t).getUTCDay()===0){wc.push(b.c);wi.push(i)}});
  for(const n of [200,300,400]){const w=PT.sma(wc,n),o=new Array(daily.length).fill(null);let k=-1;
    for(let i=0;i<daily.length;i++){while(k+1<wi.length&&wi[k+1]<=i)k++;
      if(k>=0){const cur=i===wi[k]?w[k]:(k+1<wc.length+1?(()=>{const a=wc.slice(Math.max(0,k-n+2),k+1);return a.length===n-1?(a.reduce((x,y)=>x+y,0)+daily[i].c)/n:null})():null);o[i]=cur}}
    DM['w'+n]=o}
  return DM;
}
function modelAt(t){const m=dailyModels(),k=Math.max(0,Math.min(m.n-1,Math.floor((t-m.t0)/DAY)));return{s111:m.s111[k],s200:m.s200[k],s350:m.s350[k],s1400:m.s1400[k],w200:m.w200[k],w300:m.w300[k],w400:m.w400[k]}}
const plAt=(t,p)=>10**(p[0]+p[1]*Math.log10(Math.max(30,(t-G)/DAY)));
function modelData(){
  if(!mods.length||!bars.length)return;
  const span0=isIntra(S.tf)?0:(TF[S.tf].agg==='W'?6:TF[S.tf].agg==='M'?29:TF[S.tf].agg==='Q'?90:0)*DAY;
  const fut=[];for(let k=1;k<=80;k++)fut.push(futT(k));
  for(const {key,s} of mods){
    const pts=[];
    const add=(t,v)=>pts.push(v==null||!isFinite(v)?{time:sec(t)}:{time:sec(t),value:v});
    for(const b of bars){const t=Math.min(b.t+span0,daily[daily.length-1].t),m=modelAt(t);
      const v={plS:plAt(t,PLS),plT:plAt(t,PLT),w200:m.s1400,may08:m.s200&&m.s200*0.8,may1:m.s200,may24:m.s200&&m.s200*2.4,g16:m.s350&&m.s350*1.6,g2:m.s350&&m.s350*2,g3:m.s350&&m.s350*3,pi111:m.s111,pi350:m.s350&&m.s350*2,wk200:m.w200,wk300:m.w300,wk400:m.w400}[key];add(b.t,v)}
    if(key==='plS'||key==='plT')for(const t of fut)add(t,plAt(t,key==='plS'?PLS:PLT));
    s.setData(pts);
  }
}
function modelText(t,p){
  const m=modelAt(t),o=[];
  if(S.mod.pl){const lo=plAt(t,PLS),hi=plAt(t,PLT);o.push('Power law '+Math.round(100*Math.log(p/lo)/Math.log(hi/lo))+'% of corridor')}
  if(S.mod.w200&&m.s1400)o.push('200W MA '+fmt(m.s1400)+' ('+((p/m.s1400-1)*100).toFixed(0)+'%)');
  if(S.mod.bear&&m.w300){const nx=[[m.w200,'200W'],[m.w300,'300W'],[m.w400,'400W']].filter(x=>x[0]).map(x=>x[1]+' '+fmt(x[0])+(p>=x[0]?' ✓':' ✗'));o.push(nx.join(' / '))}
  if(S.mod.mayer&&m.s200)o.push('Mayer '+(p/m.s200).toFixed(2));
  if(S.mod.grm&&m.s350)o.push('350D×'+(p/m.s350).toFixed(2));
  if(S.mod.pi&&m.s111&&m.s350)o.push('Pi gap '+((m.s111/(2*m.s350)-1)*100).toFixed(0)+'%');
  return o.join(' · ');
}
function clearOvl(){for(const s of ovl)chart.removeSeries(s);for(const s of rsiOvl)chart.removeSeries(s);for(const l of plines)cs.removePriceLine(l);ovl=[];rsiOvl=[];plines=[]}
function lineSeries(pts,o,pane){
  const seen=new Set(),data=[],L1=bars.length-1;for(const [i,v] of pts){const r=Math.round(i);let t;if(r>L1)t=sec(futT(Math.min(80,r-L1)));else{const b=bars[Math.max(0,r)];if(!b)continue;t=sec(b.t)}if(seen.has(t))continue;seen.add(t);data.push({time:t,value:v})}
  if(data.length<2)return null;data.sort((a,b)=>a.time-b.time);
  const s=chart.addSeries(LW.LineSeries,{color:o.col,lineWidth:o.w||1,lineStyle:o.dash||0,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false,autoscaleInfoProvider:()=>null,pointMarkersVisible:false},pane||0);
  s.setData(data);return s;
}
function patterns(){
  clearOvl();det=PT.detect(bars,S.pat,{hist:S.hist,cap:isIntra(S.tf)?0.35:0.6});
  const L=det.lines.slice().sort((a,b)=>Math.max(...b.pts.map(p=>p[0]))-Math.max(...a.pts.map(p=>p[0]))).slice(0,S.hist?70:40);
  for(const l of L){const s=lineSeries(l.pts,l);if(s)ovl.push(s)}
  if(rs)for(const l of det.rsiLines.slice(-30)){const s=lineSeries(l.pts,{col:l.col,w:2,dash:2},1);if(s)rsiOvl.push(s)}
  for(const v of det.levels)plines.push(cs.createPriceLine({price:v.price,color:v.col,lineWidth:1,lineStyle:v.dash||0,axisLabelVisible:true,title:v.title}));
  markers();list();drawAlerts();if(SEL)reopen();
}
function markers(){
  if(!det)return;const r=chart.timeScale().getVisibleLogicalRange(),span=r?Math.max(1,r.to-r.from):999,ppb=$('chart').clientWidth/span,showC=ppb>=3.5,showT=ppb>=9;
  const m=det.markers.filter(x=>!x.cdl||showC||!S.hist).filter(x=>bars[x.i]).map(x=>({time:sec(bars[x.i].t),position:x.pos,shape:x.shape,color:x.col,text:(showT||!S.hist)?x.txt:''}));
  if(S.mod.halv)for(const h of [Date.UTC(2012,10,28),Date.UTC(2016,6,9),Date.UTC(2020,4,11),Date.UTC(2024,3,20)]){const i=bars.findIndex(b=>b.t+(isIntra(S.tf)?TF[S.tf].ms:DAY)>h);if(i>0)m.push({time:sec(bars[i].t),position:'belowBar',shape:'square',color:'#f5a623',text:'Halving'})}
  m.sort((a,b)=>a.time-b.time);mk.setMarkers(m);
}
let rq=0,older=false;
function onRange(r){
  if(!rq)rq=requestAnimationFrame(()=>{rq=0;markers()});
  if(r&&isIntra(S.tf)&&r.from<25&&!older&&!done[S.tf]){older=true;const tf=S.tf;
    loadOlder(tf).then(add=>{older=false;if(add&&tf===S.tf){const cur=chart.timeScale().getVisibleLogicalRange();setData();if(cur)chart.timeScale().setVisibleLogicalRange({from:cur.from+add,to:cur.to+add})}})}
}
function legend(param){
  if(!bars.length){$('lg').innerHTML='';return}
  let i=bars.length-1;if(param&&param.time!=null&&idx.has(param.time))i=idx.get(param.time);
  const b=bars[i],pc=i?bars[i-1].c:b.o,ch=(b.c/pc-1)*100,bi=bandOf(b.t,b.c);
  const r=rs&&param&&param.seriesData?param.seriesData.get(rs):null;
  $('lg').innerHTML=`<b>BTC/USDT · ${esc(S.tf)}</b> <span style="color:var(--mut)">${esc(fmtT(sec(b.t),isIntra(S.tf)))}</span><br>`+
    (b.s?`C <b>${esc(fmt(b.c))}</b> `:`O ${esc(fmt(b.o))} H ${esc(fmt(b.h))} L ${esc(fmt(b.l))} C <b>${esc(fmt(b.c))}</b> `)+
    `<span style="color:${ch>=0?'var(--up)':'var(--dn)'}">${ch>=0?'+':''}${ch.toFixed(2)}%</span>`+(b.v?` · Vol ${esc(fmtV(b.v))}`:'')+
    (S.ind.rain?`<br>Trend ${esc(fmt(10**mid(b.t)))} · <span class="bd" style="background:${BC[bi]}">${esc(BN[bi])}</span>`:'<br>')+(modelText(b.t,b.c)?' '+esc(modelText(b.t,b.c)):'')+legKey(param,i)+(r&&r.value!=null?` · RSI ${r.value.toFixed(1)}`:'');
}
function legKey(param,i){
  if(!LEG.length)return'';const t=sec(bars[i].t);
  const it=LEG.filter(L=>!L.hide).map(L=>{let v=param&&param.seriesData?param.seriesData.get(L.s):null;v=v&&v.value!=null?v.value:null;
    if(v==null){const d=L.s.data();for(let k=d.length-1;k>=0;k--){if(d[k].time<=t&&d[k].value!=null){v=d[k].value;break}}}
    return v==null?'':`<span style="white-space:nowrap"><i style="display:inline-block;width:10px;height:3px;background:${L.col};vertical-align:middle;margin-right:4px"></i>${esc(L.name)} ${esc(fmt(v))}</span>`}).filter(Boolean);
  return it.length?'<br>'+it.join(' &nbsp; '):'';
}
function header(){
  const d=daily,last=d[d.length-1],prev=d[d.length-2];if(!last)return;
  const lp=(isIntra(S.tf)&&bars.length)?bars[bars.length-1].c:last.c;
  $('px').textContent=fmt(lp);const ch=(lp/prev.c-1)*100;$('chg').textContent=(ch>=0?'+':'')+ch.toFixed(2)+'%';$('chg').style.color=ch>=0?'var(--up)':'var(--dn)';
  $('st').className=live?'on':'';
  $('stt').textContent=live?(innerWidth<520?'Live ':'Live · ')+new Date(lastOk).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}):(innerWidth<520?'Offline · to ':'Offline · saved data to ')+new Date(last.t).toLocaleDateString(undefined,{day:'numeric',month:'short',timeZone:'UTC'});
  document.title=fmt(lp)+' · BTC Chart';legend();
}
function list(){
  const act=det.list.filter(x=>x.act),bu=act.filter(x=>x.dir>0&&x.cat!=='sr').length,be=act.filter(x=>x.dir<0&&x.cat!=='sr').length;
  $('bias').innerHTML=`Active now on ${esc(S.tf)}: <b style="color:var(--up)">${bu} bullish</b> · <b style="color:var(--dn)">${be} bearish</b>`;
  const sc=x=>(x.scen||[]).filter(s=>s.tgt!=null).map(s=>`<span style="color:${s.dir>0?'var(--up)':'var(--dn)'}">${s.dir>0?'▲':'▼'} ${s.trig!=null?(s.dir>0?'close above ':'close below ')+esc(fmt(s.trig))+' → ':''}target ${esc(fmt(s.tgt))} (${((s.tgt/bars[bars.length-1].c-1)*100).toFixed(0)}%)</span>`).join('<br>');
  const row=x=>{x._sc=x.act?scenarios(x):[];const b=bars[Math.min(x.i,bars.length-1)];return`<li data-i="${x.i}" data-k="${det.list.indexOf(x)}"${x.act?'':' class="old"'} title="${x.act?'Tap to see scenarios':''}"><i style="background:${x.dir>0?'var(--up)':x.dir<0?'var(--dn)':'#f5a623'}"></i><span><b>${esc(x.name)}</b><small>${esc(x.status)}${x.note?' · '+esc(x.note):''}</small>${sc(x)?'<small>'+sc(x)+'</small>':''}${x._sc.length?'<small style="color:var(--acc)">▸ '+x._sc.map(z=>z.p+'% '+(z.dir>0?'▲':'▼')).join(' · ')+' – tap for scenarios</small>':''}</span><time>${b?esc(fmtT(sec(b.t),isIntra(S.tf))):''}</time></li>`};
  const old=det.list.filter(x=>!x.act);
  $('pl').innerHTML=(act.length?act.map(row).join(''):'<li><span>No pattern is active at the latest candle on this timeframe. Try another timeframe.</span></li>')+
    (S.hist&&old.length?'<li class="hd"><span>Past patterns</span></li>'+old.slice(0,40).map(row).join(''):'');
}
function view(){const n=bars.length,k=Math.min(TF[S.tf].init,n),f=Math.min(60,Math.max(8,Math.round(k*.22)));chart.timeScale().setVisibleLogicalRange({from:n-k,to:n+f})}

// ---------- UI ----------
$('tfs').innerHTML=Object.keys(TF).map(k=>`<button data-tf="${k}" aria-pressed="${k===S.tf}">${k}</button>`).join('');
const togs=(el,arr,obj,fn)=>{$(el).innerHTML=arr.map(([k,n])=>`<label><input type="checkbox" data-k="${k}" ${obj[k]?'checked':''}>${esc(n)}</label>`).join('');
  $(el).addEventListener('change',e=>{const k=e.target.dataset.k;if(!k)return;obj[k]=e.target.checked?1:0;saveS();fn()})};
togs('ti',IND,S.ind,()=>{const r=chart.timeScale().getVisibleLogicalRange();build();setData();if(r)chart.timeScale().setVisibleLogicalRange(r)});
togs('tp',PAT,S.pat,()=>patterns());
const rebuild=()=>{const r=chart.timeScale().getVisibleLogicalRange();build();setData();if(r)chart.timeScale().setVisibleLogicalRange(r);$('bRain').setAttribute('aria-pressed',!!S.ind.rain)};
$('tm').innerHTML=MOD.map(([k,n])=>`<label><input type="checkbox" data-k="${k}" ${(k==='rain'?S.ind.rain:S.mod[k])?'checked':''}>${esc(n)}</label>`).join('');
$('tm').addEventListener('change',e=>{const k=e.target.dataset.k;if(!k)return;if(k==='rain')S.ind.rain=e.target.checked?1:0;else S.mod[k]=e.target.checked?1:0;saveS();rebuild()});
$('bRain').setAttribute('aria-pressed',!!S.ind.rain);$('bRain').onclick=()=>{S.ind.rain=S.ind.rain?0:1;saveS();const cb=document.querySelector('#tm input[data-k=rain]');if(cb)cb.checked=!!S.ind.rain;rebuild()};
$('hist').checked=!!S.hist;$('hist').onchange=e=>{S.hist=e.target.checked?1:0;saveS();patterns()};
const msg=t=>{$('msg').textContent=t||'';$('msg').style.display=t?'block':'none'};
async function setTf(tf){
  S.tf=tf;saveS();document.querySelectorAll('#tfs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tf===tf));
  if(isIntra(tf)){msg(intra[tf]?'':'Loading '+tf+' candles…');await loadIntra(tf);
    if(!intra[tf]){msg('Live data is unavailable here, so '+tf+' candles can’t load. Install or open the app online; daily and longer timeframes still work from saved data.');bars=[];cs.setData([]);header();return}}
  msg('');setData();view();
}
$('tfs').addEventListener('click',e=>{const t=e.target.closest('button');if(t)setTf(t.dataset.tf)});
$('bLog').setAttribute('aria-pressed',S.log);
$('bLog').onclick=()=>{S.log=!S.log;saveS();$('bLog').setAttribute('aria-pressed',S.log);cs.priceScale().applyOptions({mode:S.log?1:0})};
$('bFit').onclick=()=>{chart.timeScale().fitContent();setAutoY(true)};
$('bNow').onclick=()=>{view();setAutoY(true)};
$('pbtn').onclick=()=>{const o=$('panel').classList.toggle('open');$('pbtn').setAttribute('aria-expanded',o)};
$('pl').addEventListener('click',e=>{const li=e.target.closest('li[data-i]');if(!li)return;const i=+li.dataset.i,it=det.list[+li.dataset.k];if(it&&it.act){openScen(it,0,true)}else{chart.timeScale().setVisibleLogicalRange({from:i-70,to:i+25})}if(innerWidth<900){$('panel').classList.remove('open');$('pbtn').setAttribute('aria-expanded',false)}});
dark.addEventListener('change',()=>{const r=chart.timeScale().getVisibleLogicalRange();build();setData();if(r)chart.timeScale().setVisibleLogicalRange(r)});

// ---------- live refresh ----------
async function tick(){
  try{
    if(isIntra(S.tf)&&intra[S.tf]){const k=await fetchK(TF[S.tf].api,{limit:3});const n0=intra[S.tf].length;intra[S.tf]=merge(intra[S.tf],k);upd(intra[S.tf].length-n0)}
    const k=await fetchK('1d',{limit:3});const n0=daily.length;daily=merge(daily,k);writeCache(daily.filter(b=>!b.s&&b.t>=BIN_START));live=true;
    if(!isIntra(S.tf))upd(getBars(S.tf).length-bars.length);else header();
  }catch(e){live=false;header()}
}
function upd(added){
  const ts=chart.timeScale(),r=ts.getVisibleLogicalRange(),atEnd=r&&r.to>=bars.length-2;
  setData();if(r){const s=atEnd?added:0;ts.setVisibleLogicalRange({from:r.from+s,to:r.to+s})}
}
setInterval(()=>{if(!document.hidden)tick()},60000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastOk>55000)tick()});




// ---------- free vertical panning (TradingView-style: dragging up/down turns auto-scale off) ----------
function setAutoY(on){cs.priceScale().applyOptions({autoScale:on});$('bAuto').setAttribute('aria-pressed',on)}
let pd=null;
$('chart').addEventListener('pointerdown',e=>{pd={x:e.clientX,y:e.clientY}},true);
addEventListener('pointerup',()=>{pd=null},true);addEventListener('pointercancel',()=>{pd=null},true);
$('chart').addEventListener('pointermove',e=>{if(!pd)return;const dx=e.clientX-pd.x,dy=e.clientY-pd.y;
  if(Math.abs(dy)>6&&Math.abs(dy)>Math.abs(dx)*0.5&&cs.priceScale().options().autoScale)setAutoY(false)},true);
$('bAuto').onclick=()=>setAutoY(!cs.priceScale().options().autoScale);

// ---------- scenarios & ghost candles ----------
const BASE={'Ascending triangle':64,'Descending triangle':36,'Symmetrical triangle':50,'Rising wedge':38,'Falling wedge':66,'Rising channel':58,'Falling channel':42};
const clp=v=>Math.max(15,Math.min(85,Math.round(v)));
function ctx(){const n=bars.length,c=bars.map(b=>b.c),a=PT.sma(c,200),at=PT.atrOf(bars)[n-1];return{n,px:c[n-1],at,tr:a[n-1]==null?0:(c[n-1]>a[n-1]?7:-7)}}
function scenarios(x){
  if(!bars.length)return[];const {px,at,tr}=ctx(),H=x.h||15,sc=(x.scen||[]).filter(s=>s.tgt!=null),out=[];
  const mv=Math.max(at*Math.sqrt(H)*1.2,px*0.01);
  if(['tri','wedge','chan'].includes(x.cat)&&sc.length===2){const pu=clp((BASE[x.name]??50)+tr),u=sc.find(s=>s.dir>0),d=sc.find(s=>s.dir<0);
    out.push({lab:'Breaks up',dir:1,p:pu,trig:u.trig,tgt:u.tgt},{lab:'Breaks down',dir:-1,p:100-pu,trig:d.trig,tgt:d.tgt})}
  else if(['tri','wedge','chan'].includes(x.cat)&&sc.length===1){const s=sc[0],p=clp(60+tr*s.dir);
    out.push({lab:'Reaches target',dir:s.dir,p,tgt:s.tgt},{lab:'Breakout fails',dir:-s.dir,p:100-p,tgt:x.inv??px-s.dir*mv})}
  else if((x.cat==='dbl'||x.cat==='hs')&&sc.length){const s=sc[0];
    if(s.trig!=null){const p=clp(50+tr*s.dir+(x.cat==='hs'?3:0));out.push({lab:'Neckline breaks',dir:s.dir,p,trig:s.trig,tgt:s.tgt},{lab:'Pattern fails',dir:-s.dir,p:100-p,tgt:x.inv})}
    else{const p=clp(62+tr*s.dir);out.push({lab:'Reaches target',dir:s.dir,p,tgt:s.tgt},{lab:'Fails, back past neckline',dir:-s.dir,p:100-p,tgt:x.neck!=null?x.neck+(x.neck-px)*0.4:px-s.dir*mv})}}
  else if(x.cat==='sr'&&x.lv){const r1=x.lv.r[0],s1=x.lv.s[0];
    if(s1!=null){const ph=clp(50+Math.min(10,2*x.lv.st)+tr);out.push({lab:'Support '+fmt(s1)+' holds',dir:1,p:ph,tgt:r1??px+mv},{lab:'Support breaks',dir:-1,p:100-ph,trig:s1,tgt:x.lv.s[1]??s1-(r1!=null?r1-s1:mv)})}
    else if(r1!=null){const pr=clp(50+Math.min(10,2*x.lv.rt)-tr);out.push({lab:'Resistance '+fmt(r1)+' holds',dir:-1,p:pr,tgt:px-mv},{lab:'Resistance breaks',dir:1,p:100-pr,trig:r1,tgt:x.lv.r[1]??r1+mv})}}
  else if(['div','eng','ham','star','cross'].includes(x.cat)&&x.dir&&!/MA200$/.test(x.name)){const p=clp(55+tr*x.dir*0.7);
    out.push({lab:x.dir>0?'Bounce plays out':'Drop plays out',dir:x.dir,p,tgt:px+x.dir*mv},{lab:'Signal fails',dir:-x.dir,p:100-p,tgt:px-x.dir*mv*0.8})}
  return out.filter(o=>o.tgt!=null&&isFinite(o.tgt)).sort((a,b)=>b.p-a.p);
}
function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
function ghost(z,H){
  const {px,at}=ctx(),r=rng(Math.round(z.tgt)+H*7),k1=z.trig!=null?Math.max(2,Math.round(H*0.3)):0,start=z.trig??px,out=[];let prev=px;
  for(let k=1;k<=H;k++){
    let base;if(k1&&k<=k1)base=px+(z.trig-px)*(k/k1);else{const f=(k-k1)/(H-k1||1),e=f<.5?2*f*f:1-((-2*f+2)**2)/2;base=start+(z.tgt-start)*e}
    const c=k===H?z.tgt:base+(r()-.5)*0.7*at,o=prev,hi=Math.max(o,c)+r()*0.45*at,lo=Math.min(o,c)-r()*0.45*at;
    out.push({time:sec(futT(k)),open:o,high:hi,low:Math.max(lo,1),close:c});prev=c}
  return out;
}
function clearScen(){gs.setData([]);for(const s of scOvl)chart.removeSeries(s);for(const p of scPl)cs.removePriceLine(p);scOvl=[];scPl=[]}
function openScen(it,pick,move){
  const zs=scenarios(it);clearScen();
  if(!zs.length){$('sc').hidden=false;$('scT').textContent=it.name;$('scB').innerHTML='<span style="font-size:13px;color:var(--mut)">No price scenarios for this item.</span>';SEL=null;return}
  SEL={name:it.name,cat:it.cat,pick:Math.min(pick||0,zs.length-1)};
  const H=Math.min(70,it.h||15),{n,px}=ctx(),z=zs[SEL.pick];
  gs.setData(ghost(z,H));
  zs.forEach((o,k)=>{if(k===SEL.pick)return;const s=lineSeries([[n-1,px],[n-1+H,o.tgt]],{col:o.dir>0?'rgba(38,166,154,.6)':'rgba(239,83,80,.6)',w:1,dash:2});if(s)scOvl.push(s)});
  zs.forEach(o=>scPl.push(cs.createPriceLine({price:o.tgt,color:o.dir>0?'#26a69a':'#ef5350',lineWidth:1,lineStyle:3,axisLabelVisible:true,title:o.p+'% '+(o.dir>0?'▲':'▼')})));
  $('sc').hidden=false;$('scT').textContent=it.name+' · '+S.tf;
  $('scB').innerHTML=zs.map((o,k)=>`<button data-k="${k}" aria-pressed="${k===SEL.pick}"><span style="color:${o.dir>0?'var(--up)':'var(--dn)'}">${o.dir>0?'▲':'▼'}</span><span>${esc(o.lab)}<br><small style="margin:0;font-size:12px">${o.trig!=null?'after a close '+(o.dir>0?'above ':'below ')+esc(fmt(o.trig))+' · ':''}target ${esc(fmt(o.tgt))} (${((o.tgt/px-1)*100).toFixed(1)}%)</small></span><span class="pc">${o.p}%</span><span class="bar"><i style="width:${o.p}%;background:${o.dir>0?'var(--up)':'var(--dn)'}"></i></span></button>`).join('');
  if(move){chart.timeScale().setVisibleLogicalRange({from:n-Math.max(60,H*3),to:n+H+6});setAutoY(true)}
  if(innerWidth<900){$('panel').classList.remove('open');$('pbtn').setAttribute('aria-expanded',false)}
}
function reopen(){const it=det&&det.list.find(x=>x.act&&x.name===SEL.name&&x.cat===SEL.cat);if(it)openScen(it,SEL.pick,false);else{clearScen();$('sc').hidden=true;SEL=null}}
$('scB').addEventListener('click',e=>{const b=e.target.closest('button[data-k]');if(!b||!SEL)return;const it=det.list.find(x=>x.act&&x.name===SEL.name&&x.cat===SEL.cat);if(it)openScen(it,+b.dataset.k,false)});
$('scX').onclick=()=>{clearScen();$('sc').hidden=true;SEL=null};

// ---------- price alerts (stored in GitHub, checked by GitHub Actions, pushed via ntfy) ----------
const CF={repo:'',tok:'',top:''};
try{Object.assign(CF,JSON.parse(localStorage.getItem('btcapp.alerts')||'{}'))}catch(e){}
if(!CF.repo){const m=location.hostname.match(/^([^.]+)\.github\.io$/);CF.repo=m?m[1]+'/'+(location.pathname.split('/')[1]||''):'ronild33/btc-chart'}
const saveCF=()=>{try{localStorage.setItem('btcapp.alerts',JSON.stringify(CF))}catch(e){}};
let AL={ok:false,alerts:[],sha:null,err:''};
const b64e=s=>btoa(unescape(encodeURIComponent(s))),b64d=s=>decodeURIComponent(escape(atob(s.replace(/\n/g,''))));
async function gh(method,body){
  const r=await fetch(`https://api.github.com/repos/${CF.repo}/contents/alerts.json`+(method==='GET'?'?t='+Date.now():''),{method,cache:'no-store',
    headers:{Accept:'application/vnd.github+json',...(CF.tok?{Authorization:'Bearer '+CF.tok}:{}),...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined});
  if(!r.ok){const t=await r.text().catch(()=>'');throw new Error(r.status+(r.status===401?' – token invalid':r.status===403?' – token lacks permission':r.status===404?' – repository or alerts.json not found':'')+(t&&r.status>=500?'':''))}
  return r.json();
}
async function loadAlerts(){
  if(!CF.repo||!CF.tok){renderAlerts();return}
  try{const j=await gh('GET');const d=JSON.parse(b64d(j.content));AL={ok:true,alerts:d.alerts||[],sha:j.sha,lastCheck:d.lastCheck,lastPrice:d.lastPrice,err:''}}
  catch(e){AL.ok=false;AL.err=e.message}
  renderAlerts();drawAlerts();
}
async function editAlerts(fn){
  if(!CF.tok){AL.err='Add your GitHub token in Setup first.';renderAlerts();$('aSet').open=true;return}
  for(let k=0;k<3;k++){
    try{const j=await gh('GET');const d=JSON.parse(b64d(j.content));d.alerts=fn(d.alerts||[]);
      const r=await gh('PUT',{message:'Update price alerts [skip ci]',content:b64e(JSON.stringify(d,null,1)),sha:j.sha});
      AL={ok:true,alerts:d.alerts,sha:r.content.sha,lastCheck:d.lastCheck,lastPrice:d.lastPrice,err:''};break}
    catch(e){AL.err=e.message;if(!/^409|^422/.test(e.message))break}
  }
  renderAlerts();drawAlerts();
}
function renderAlerts(){
  const ready=!!(CF.tok&&CF.repo);['aP','aM','aAdd'].forEach(id=>$(id).disabled=!ready);
  $('aS').textContent=AL.err?'⚠ '+AL.err:!ready?'Finish Setup below to add alerts (once per device).':
    `Cloud alerts · GitHub checked ${AL.lastCheck?new Date(AL.lastCheck).toLocaleString(undefined,{hour:'2-digit',minute:'2-digit',day:'numeric',month:'short'}):'– (not yet)'}${AL.lastPrice?' at '+fmt(AL.lastPrice):''}`;
  $('aL').innerHTML=(AL.alerts||[]).slice().sort((a,b)=>b.price-a.price).map(a=>`<li class="${a.done?'done':''}"><span>🔔 <b>${esc(fmt(a.price))}</b> · ${a.mode==='every'?'every touch':'once'}${a.fired?' · fired '+a.fired+'×':''}${a.done?' · done':''}</span><button data-id="${esc(a.id)}" aria-label="Delete alert">✕</button></li>`).join('')||(AL.ok?'<li><span style="color:var(--mut)">No alerts yet.</span></li>':'');
  $('sTop').value=CF.top||'';$('sRepo').value=CF.repo||'';$('sTok').value=CF.tok?'••••••••':'';
}
function drawAlerts(){if(!cs)return;for(const p of alPl)cs.removePriceLine(p);alPl=[];for(const a of AL.alerts||[])if(!a.done)alPl.push(cs.createPriceLine({price:a.price,color:'#d97757',lineWidth:1,lineStyle:1,axisLabelVisible:true,title:'🔔'}))}
$('aAdd').onclick=()=>{const p=parseFloat($('aP').value);if(!(p>0))return;$('aP').value='';const cur=daily.length?daily[daily.length-1].c:p,now=new Date().toISOString();
  editAlerts(l=>[...l,{id:Date.now().toString(36),price:p,mode:$('aM').value,created:now,since:Date.now(),side:p>cur?'up':'down',armed:true,done:false,fired:0}])};
$('aP').addEventListener('keydown',e=>{if(e.key==='Enter')$('aAdd').click()});
$('aL').addEventListener('click',e=>{const b=e.target.closest('button[data-id]');if(b){const id=b.dataset.id;editAlerts(l=>l.filter(a=>a.id!==id))}});
$('sGen').onclick=()=>{const c='abcdefghijkmnpqrstuvwxyz23456789';$('sTop').value='btc-chart-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),x=>c[x%c.length]).join('')};
$('sSave').onclick=()=>{CF.top=$('sTop').value.trim();CF.repo=$('sRepo').value.trim().replace(/^https:\/\/github\.com\//,'').replace(/\/$/,'');const t=$('sTok').value.trim();if(t&&!t.startsWith('••'))CF.tok=t;saveCF();AL.err='';loadAlerts();$('aS').textContent='Saved.'};
$('aTest').onclick=async()=>{const t=($('sTop').value||CF.top).trim();if(!t){$('aS').textContent='Enter your ntfy topic first.';return}
  try{const r=await fetch('https://ntfy.sh/'+encodeURIComponent(t),{method:'POST',body:'Test from BTC Chart – notifications work.',headers:{Title:'BTC Chart'}});$('aS').textContent=r.ok?'Test sent – check your phone.':'Test failed: HTTP '+r.status}catch(e){$('aS').textContent='Test failed: '+e.message}};
// prefill topic from the laptop service if this is the laptop app
if(!CF.top)fetch('api/alerts',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.topic&&!CF.top){CF.top=j.topic;saveCF();renderAlerts()}}).catch(()=>{});
setInterval(()=>{if(!document.hidden&&$('panel').offsetParent!==null)loadAlerts()},120000);

// ---------- Analyse with Claude ----------
const ALLP={sr:1,chan:1,tri:1,wedge:1,dbl:1,hs:1,fib:1,cross:1,div:1,eng:1,ham:1,star:1};
let snapTxt='',snapAt=0,snapBusy=null;
async function buildSnap(){
  if(snapBusy)return snapBusy;
  snapBusy=(async()=>{
    for(const tf of Object.keys(TF))if(isIntra(tf)&&!intra[tf])await loadIntra(tf);
    const d=daily,lp=d[d.length-1].c,pc=d[d.length-2].c,now=new Date();
    const out=[];
    out.push(`BTC Chart snapshot – ${now.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})} (${Intl.DateTimeFormat().resolvedOptions().timeZone})`);
    out.push(`Source: ${live?'Binance BTC/USDT live':'saved data (offline)'}. Price ${fmt(lp)}, today ${((lp/pc-1)*100).toFixed(2)}%.`);
    const bi=bandOf(d[d.length-1].t,lp),tv=10**mid(d[d.length-1].t);
    out.push(`Rainbow: "${BN[bi]}" band, trend line ${fmt(tv)} (${((lp/tv-1)*100).toFixed(0)}% vs trend).`);
    {const t=d[d.length-1].t,m=modelAt(t),lo=plAt(t,PLS),hi=plAt(t,PLT);
     out.push(`Models: power-law corridor ${fmt(lo)}–${fmt(hi)} (price at ${Math.round(100*Math.log(lp/lo)/Math.log(hi/lo))}% of it) · weekly-close MAs 200W ${fmt(m.w200)} / 300W ${fmt(m.w300)} / 400W ${fmt(m.w400)} (price ${lp>=m.w300?'above':'below'} 300W, ${lp>=m.w400?'above':'below'} 400W) · Mayer Multiple ${(lp/m.s200).toFixed(2)} · price/350D ${(lp/m.s350).toFixed(2)} · Pi Cycle gap ${((m.s111/(2*m.s350)-1)*100).toFixed(0)}% (top signal at 0%).`)}
    for(const tf of Object.keys(TF)){
      const b=getBars(tf);if(!b||b.length<30){out.push(`\n[${tf}] no data`);continue}
      const c=b.map(x=>x.c),n=b.length,r=PT.rsiOf(c),a50=PT.sma(c,50),a200=PT.sma(c,200),x=b[n-1],ch=(x.c/b[n-2].c-1)*100;
      const hi=Math.max(...b.slice(-50).map(y=>y.h)),lo=Math.min(...b.slice(-50).map(y=>y.l));
      out.push(`\n[${tf}] last candle ${fmtT(sec(x.t),isIntra(tf))}: O ${fmt(x.o)} H ${fmt(x.h)} L ${fmt(x.l)} C ${fmt(x.c)} (${ch>=0?'+':''}${ch.toFixed(2)}%)`);
      out.push(`  RSI14 ${r[n-1]!=null?r[n-1].toFixed(1):'–'} · MA50 ${a50[n-1]?fmt(a50[n-1]):'–'} · MA200 ${a200[n-1]?fmt(a200[n-1]):'–'} · 50-bar range ${fmt(lo)}–${fmt(hi)}`);
      const det=PT.detect(b,ALLP,{hist:false}),act=det.list.filter(y=>y.act);
      if(!act.length)out.push('  No active patterns.');
      for(const y of act){
        let line=`  • ${y.name}${y.dir>0?' (bullish)':y.dir<0?' (bearish)':''} – ${y.status}${y.note?'; '+y.note:''}`;
        const sc=(y.scen||[]).filter(s=>s.tgt!=null).map(s=>`${s.dir>0?'▲':'▼'} ${s.trig!=null?(s.dir>0?'close above ':'close below ')+fmt(s.trig)+' → ':''}target ${fmt(s.tgt)}`);
        if(sc.length)line+=` | ${sc.join(' | ')}`;out.push(line);
      }
      if(tf==='1D'||tf==='4h'){const fib=det.levels.filter(l=>l.title&&l.title.startsWith('Fib'));if(fib.length)out.push('  Fib: '+fib.map(l=>l.title.slice(4)+' '+fmt(l.price)).join(', '))}
    }
    out.push('\nPlease analyse this across all timeframes: overall bias, which patterns agree or conflict, the key levels to watch, likely scenarios with triggers and targets, and what would invalidate each.');
    snapTxt=out.join('\n');snapAt=Date.now();snapBusy=null;return snapTxt;
  })();
  return snapBusy;
}
const dlg=$('dlg');
try{$('clink').value=localStorage.getItem('btcapp.chat')||''}catch(e){}
$('clink').addEventListener('change',()=>{try{localStorage.setItem('btcapp.chat',$('clink').value.trim())}catch(e){}});
async function copySnap(){try{await navigator.clipboard.writeText(snapTxt);$('dst').textContent='Copied – paste it in the chat (Ctrl+V or long-press → Paste).';return true}catch(e){$('snap').focus();$('snap').select();try{document.execCommand('copy');$('dst').textContent='Copied.';return true}catch(_){} $('dst').textContent='Select the text above and copy it.';return false}}
$('abtn').onclick=async()=>{
  dlg.classList.add('open');$('dst').textContent='';
  if(!snapTxt||Date.now()-snapAt>120000){$('snap').value='Reading all timeframes…';await buildSnap()}
  $('snap').value=snapTxt;
};
$('cpy').onclick=()=>copySnap();
$('cls').onclick=()=>dlg.classList.remove('open');
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.classList.remove('open')});
$('goChat').onclick=async()=>{const u=$('clink').value.trim();
  if(!/^https:\/\/claude\.ai\//.test(u)){$('dst').textContent='Paste your Claude chat link first (it starts with https://claude.ai/).';$('clink').focus();return}
  try{localStorage.setItem('btcapp.chat',u)}catch(e){}
  await copySnap();window.open(u,'_blank')};
$('goNew').onclick=async()=>{await copySnap();const q=snapTxt.length<6000?'?q='+encodeURIComponent(snapTxt):'';window.open('https://claude.ai/new'+q,'_blank')};
setInterval(()=>{if(!document.hidden&&live)buildSnap()},300000);

// ---------- install ----------
let dp=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dp=e;const b=document.createElement('button');b.id='ibtn';b.textContent='Install';b.style.cssText='min-height:40px;padding:0 12px;border-radius:6px;background:var(--acc);color:#fff;font-weight:600';b.onclick=async()=>{dp.prompt();await dp.userChoice;b.remove()};$('top').appendChild(b)});
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}

// ---------- start ----------
(async()=>{
  build();msg('Loading BTC history…');
  await loadDaily();msg('');
  if(isIntra(S.tf))await setTf(S.tf);else{setData();view()}
  setTimeout(()=>buildSnap().catch(()=>{}),1500);loadAlerts();
})();
})();
