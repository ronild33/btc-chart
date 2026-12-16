(()=>{
'use strict';
const LW=window.LightweightCharts,PT=window.BTCPatterns,$=id=>document.getElementById(id);
const DAY=864e5,HIST_T0=Date.UTC(2010,6,18),BIN_START=Date.UTC(2017,7,17),G=Date.UTC(2009,0,3);
const A=-16.456483779094803,B=5.673759833501446;
// rainbow band shape (log10 offsets from the trend line): standard = current public rainbow, classic = tighter original-style bands
const RSHAPE={standard:[-0.70,1.22],classic:[-0.45,0.98]};
let LO=-0.70,BW=(1.22-LO)/9;
function setShape(sh){const v=sh&&sh.style==='custom'?[sh.lo,sh.hi]:RSHAPE[(sh&&sh.style)||'standard']||RSHAPE.standard;LO=v[0];BW=(v[1]-v[0])/9}
const BN=["Fire sale","Strong buy","Accumulate","Still cheap","Fair value","Hold","Heating up","Overheated","Bubble peak"];
const BC=["#2b59c3","#1fa3c9","#2fb36b","#9ccc3d","#f2d43a","#f5a623","#ef6b2b","#d93a2b","#a3162d"];
const mid=t=>A+B*Math.log10(Math.max(30,(t-G)/DAY));
const RBD={'1h':30,'4h':90,'8h':180,'12h':365,'1D':1095,'1W':0,'1M':0,'3M':0};
const barMs=tf=>TF[tf].ms||({D:1,W:7,M:30.44,Q:91.31}[TF[tf].agg])*DAY;
const rbDays=tf=>S.rbWin[tf]!=null?S.rbWin[tf]:RBD[tf];
let RB={long:true,mid,LO,BW,from:-Infinity};
function fitRainbow(){
  const n=bars.length,d=rbDays(S.tf),N=d?Math.round(d*DAY/barMs(S.tf)):0;
  if(!N||n<20||N<20){RB={long:true,mid,LO,BW,from:-Infinity};return}
  const w=bars.slice(Math.max(0,n-N)),t0=w[0].t;
  const X=w.map(b=>(b.t-t0)/DAY),Y=w.map(b=>Math.log10(b.c)),m=X.length,mx=X.reduce((a,b)=>a+b,0)/m,my=Y.reduce((a,b)=>a+b,0)/m;
  let sxy=0,sxx=0;for(let k=0;k<m;k++){sxy+=(X[k]-mx)*(Y[k]-my);sxx+=(X[k]-mx)**2}const sl=sxx?sxy/sxx:0;
  const f=t=>my+sl*((t-t0)/DAY-mx);let lo=Infinity,hi=-Infinity;
  for(const b of w){const rl=Math.log10(b.l)-f(b.t),rh=Math.log10(b.h)-f(b.t);if(rl<lo)lo=rl;if(rh>hi)hi=rh}
  const pad=(hi-lo)*0.04;RB={long:false,mid:f,LO:lo-pad,BW:(hi-lo+2*pad)/9,from:t0};
}
const N0=()=>{const d=rbDays(S.tf);return d?Math.round(d*DAY/barMs(S.tf)):80};
const bandTFraw=(t,p)=>Math.floor((Math.log10(p)-RB.mid(t)-RB.LO)/RB.BW),bandTF=(t,p)=>Math.max(0,Math.min(8,bandTFraw(t,p)));
const bandRaw=(t,p)=>Math.floor((Math.log10(p)-mid(t)-LO)/BW),bandOf=(t,p)=>Math.max(0,Math.min(8,bandRaw(t,p)));
const bandName=(t,p,raw)=>raw<0?'Below the rainbow':raw>8?'Above the rainbow':BN[raw];
const HOSTS=['https://data-api.binance.vision','https://api.binance.com','https://api1.binance.com'];
const TF={'1h':{api:'1h',ms:36e5,init:160},'4h':{api:'4h',ms:144e5,init:160},'8h':{api:'8h',ms:288e5,init:150},'12h':{api:'12h',ms:432e5,init:150},
  '1D':{agg:'D',init:300},'1W':{agg:'W',init:220},'1M':{agg:'M',init:1e4},'3M':{agg:'Q',init:1e4}};
const IND=[['vol','Volume'],['ma','Moving averages'],['rsi','RSI']];
const MOD=[['rain','Rainbow bands'],['pl','Power-law corridor'],['w200','200-week MA'],['bear','Bear-market lines (200/300/400-week)'],['mayer','Mayer Multiple bands'],['grm','Golden Ratio Multiplier'],['pi','Pi Cycle Top'],['halv','Halvings']];
const PAT=[['hs','Head & shoulders (+ inverse)'],['dbl','Double top / bottom'],['wedge','Rising / falling wedge'],['flag','Bull / bear flag'],['pennant','Pennant'],['tri','Triangles (asc / desc / sym)'],['cup','Cup & handle'],['rect','Rectangle (range)'],['diamond','Diamond'],['chan','Channels'],['sr','Support / resistance'],['fib','Fibonacci'],['cross','Golden / death cross'],['div','RSI divergence'],['eng','Engulfing'],['ham','Hammer / shooting star'],['star','Morning / evening star']];
const PF={g:[['sens','Swing sensitivity (× ATR) – higher finds fewer, bigger patterns',1,6,0.1],['recent','Keep broken patterns active for (bars)',3,100,1],['form','Max age of a forming pattern (bars)',10,300,1],['cap','Max target distance (%)',10,200,5],['vol','Breakout must come on rising volume (1.2× average)','chk']],
 dbl:[['tol','Peaks/troughs equal within (× ATR)',0.2,3,0.1],['depth','Min dip between them (× ATR)',1,8,0.1]],hs:[['tol','Shoulders equal within (× ATR)',0.3,4,0.1]],
 tri:[['minLen','Min length (bars)',5,200,1]],wedge:[['minLen','Min length (bars)',5,200,1]],chan:[['minLen','Min length (bars)',5,200,1]],
 flag:[['pole','Min pole height (× ATR)',2,15,0.5],['maxLen','Max flag length (bars)',4,60,1],['retr','Max pullback (% of pole)',20,80,5]],pennant:[['pole','Min pole height (× ATR)',2,15,0.5],['maxLen','Max pennant length (bars)',4,60,1]],
 cup:[['minLen','Min cup length (bars)',10,300,1],['maxDepth','Max cup depth (%)',10,80,1],['handleRetr','Max handle pullback (% of cup)',10,80,5]],
 rect:[['minLen','Min length (bars)',5,300,1],['tol','Flat within (× ATR)',0.3,4,0.1]],diamond:[['minLen','Min length (bars)',10,300,1]],
 sr:[['touches','Min touches per level',2,8,1],['count','Levels shown above and below',1,5,1]],div:[['look','Max bars between the two swings',10,200,5]]};
const SPEC={
 ma:[{id:'ma1',k:'bar',p:50,col:'#2962ff',w:1},{id:'ma2',k:'bar',p:200,col:'#e8b730',w:2}],
 rsi:[{id:'rsi',k:'rsi',p:14,col:'#9c6ade',w:1}],
 pl:[{id:'plS',k:'pls',col:'#26a69a',w:2,dash:2,nm:'Power-law support'},{id:'plT',k:'plt',col:'#ef5350',w:2,dash:2,nm:'Power-law tops'}],
 w200:[{id:'w200',k:'wk',p:200,col:'#c77dff',w:3}],
 bear:[{id:'wk200',k:'wk',p:200,col:'#ef5350',w:2},{id:'wk300',k:'wk',p:300,col:'#b388ff',w:2},{id:'wk400',k:'wk',p:400,col:'#2ecc71',w:2}],
 mayer:[{id:'may08',k:'d',p:200,m:0.8,col:'#26a69a',w:1,dash:1},{id:'may1',k:'d',p:200,m:1,col:'#8a8f99',w:1,dash:1},{id:'may24',k:'d',p:200,m:2.4,col:'#ef5350',w:1,dash:1}],
 grm:[{id:'g16',k:'d',p:350,m:1.6,col:'#f5a623',w:1},{id:'g2',k:'d',p:350,m:2,col:'#ef6b2b',w:1},{id:'g3',k:'d',p:350,m:3,col:'#d93a2b',w:1}],
 pi:[{id:'pi111',k:'d',p:111,m:1,col:'#ff9f43',w:2},{id:'pi350',k:'d',p:350,m:2,col:'#2ecc71',w:2}],
 halv:[{id:'halv',k:'mark',col:'#f5a623',nm:'Halving markers'}]};
const S={rbWin:{},draw:[],hideAuto:[],rainMode:'auto',sty:{},tf:'1D',log:true,hist:0,mod:{pl:0,bear:0,w200:0,mayer:0,grm:0,pi:0,halv:1},ind:{vol:1,ma:1,rsi:1,rain:1},pat:{sr:1,chan:1,tri:1,wedge:1,dbl:1,hs:1,fib:0,cross:1,div:1,eng:1,ham:1,star:1,flag:1,pennant:1,cup:1,rect:1,diamond:1},pcfg:{}};
try{const s=JSON.parse(localStorage.getItem('btcapp.v1')||'{}');if(s.tf&&TF[s.tf])S.tf=s.tf;if(typeof s.log==='boolean')S.log=s.log;S.hist=s.hist?1:0;Object.assign(S.ind,s.ind||{});Object.assign(S.pat,s.pat||{});Object.assign(S.mod,s.mod||{});S.sty=s.sty||{};if(s.rainMode)S.rainMode=s.rainMode;S.rbWin=s.rbWin||{};S.draw=Array.isArray(s.draw)?s.draw:[];S.hideAuto=Array.isArray(s.hideAuto)?s.hideAuto:[];S.pcfg=s.pcfg||{};if(s.rbShape)S.rbShape=s.rbShape}catch(e){}
if(!S.rbShape)S.rbShape={style:'standard',lo:-0.70,hi:1.22};setShape(S.rbShape);
S.theme='dark';try{const _s=JSON.parse(localStorage.getItem('btcapp.v1')||'{}');S.liq=[0,1,2].includes(_s.liq)?_s.liq:0;const t=_s.theme;if(t==='light'||t==='dark'||t==='auto')S.theme=t}catch(e){}
const saveS=()=>{try{localStorage.setItem('btcapp.v1',JSON.stringify(S,(k,v)=>k[0]==='_'?undefined:v))}catch(e){console.warn('save failed',e)}};
const sp=id=>{for(const g in SPEC)for(const x of SPEC[g])if(x.id===id)return{...x,...(S.sty[id]||{})};return null};
const UN=()=>({'1h':'hour','4h':'4-hour','8h':'8-hour','12h':'12-hour','1D':'day','1W':'week','1M':'month','3M':'quarter'}[S.tf]);
function lname(x){if(x.nm)return x.nm;if(x.k==='bar')return x.p+'-'+UN()+' MA';if(x.k==='rsi')return'RSI '+x.p;if(x.k==='wk')return x.p+'-week MA';if(x.k==='d')return x.p+'-day MA'+(x.m!==1?' ×'+x.m:'');return x.id}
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
const sysDark=matchMedia('(prefers-color-scheme: dark)'),dark={get matches(){return S.theme==='auto'?sysDark.matches:S.theme==='dark'},addEventListener(e,f){sysDark.addEventListener(e,()=>{if(S.theme==='auto')f()});dark._f=f}};
function applyTheme(){document.documentElement.style.colorScheme=S.theme==='auto'?'light dark':S.theme;const m=document.querySelector('meta[name=theme-color]');if(m)m.content=dark.matches?'#131722':'#ffffff';const b=document.getElementById('bTheme');if(b){b.textContent=S.theme==='dark'?'☾ Dark':S.theme==='light'?'☀ Light':'◐ Auto';b.title='Theme: '+S.theme+' (click to change)'}}
applyTheme();
const pal=()=>dark.matches?{bg:'#131722',ink:'#d1d4dc',grid:'#1e222d',line:'#2a2e39',mut:'#868b98'}:{bg:'#ffffff',ink:'#131722',grid:'#f0f3fa',line:'#e0e3eb',mut:'#6a6f7d'};
const hx=h=>[1,3,5].map(k=>parseInt(h.slice(k,k+2),16));
const blend=(c,bg,a)=>{const x=hx(c),y=hx(bg);return'rgb('+x.map((v,k)=>Math.round(y[k]+(v-y[k])*a)).join(',')+')'};
const fmtT=(sec,withTime)=>{const d=new Date(sec*1000);return withTime?d.toLocaleString(undefined,{day:'numeric',month:'short',year:'2-digit',hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})};
let drPL=[],drSer=[],LS=[],LEG=[],gs,scOvl=[],scPl=[],alPl=[],SEL=null,chart,cs,vs,m50,m200,rs,bands=[],ovl=[],rsiOvl=[],plines=[],mk,bars=[],idx=new Map(),det=null;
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
  LEG=[];LS=[];
  for(const g of ['pl','w200','bear','mayer','grm','pi','ma']){
    if(!(g==='ma'?S.ind.ma:S.mod[g]))continue;if(g==='w200'&&S.mod.bear)continue;
    for(const d of SPEC[g]){const x=sp(d.id);
      const ser=chart.addSeries(LW.LineSeries,{color:x.col,lineWidth:x.w||1,lineStyle:x.dash||0,priceLineVisible:false,lastValueVisible:true,title:lname(x),crosshairMarkerVisible:false,...(g==='ma'?{}:{autoscaleInfoProvider:()=>null})});
      LS.push({g,id:x.id,s:ser});LEG.push({s:ser,id:x.id})}}
  cs=chart.addSeries(LW.CandlestickSeries,{upColor:'#26a69a',downColor:'#ef5350',borderVisible:false,wickUpColor:'#26a69a',wickDownColor:'#ef5350'});
  mk=LW.createSeriesMarkers(cs,[]);cs.priceScale().applyOptions({scaleMargins:{top:0.06,bottom:0.08}});gs=chart.addSeries(LW.CandlestickSeries,{priceLineVisible:false,lastValueVisible:false,upColor:'rgba(38,166,154,.32)',downColor:'rgba(239,83,80,.32)',borderVisible:false,wickUpColor:'rgba(38,166,154,.45)',wickDownColor:'rgba(239,83,80,.45)'});cs.priceScale().applyOptions({mode:S.log?1:0});
  rs=null;if(S.ind.rsi){rs=chart.addSeries(LW.LineSeries,{color:sp('rsi').col,lineWidth:sp('rsi').w||1,title:lname(sp('rsi')),lineWidth:1,priceLineVisible:false,lastValueVisible:true,autoscaleInfoProvider:()=>({priceRange:{minValue:0,maxValue:100}})},1);
    [70,30].forEach(v=>rs.createPriceLine({price:v,color:p.mut,lineWidth:1,lineStyle:2,axisLabelVisible:false}));
    rs.priceScale().applyOptions({mode:0,scaleMargins:{top:.08,bottom:.08}});const ps=chart.panes();if(ps[1])ps[1].setStretchFactor(.22),ps[0].setStretchFactor(.78)}
  ovl=[];rsiOvl=[];plines=[];scOvl=[];scPl=[];alPl=[];
  chart.subscribeCrosshairMove(legend);chart.subscribeClick(onChartClick);
  chart.timeScale().subscribeVisibleLogicalRangeChange(onRange);
}
const sec=t=>Math.floor(t/1000);
function maTitles(){for(const L of LS){const x=sp(L.id);L.hide=x.k==='bar'&&S.tf==='1W'&&S.mod.bear&&SPEC.bear.some(b=>sp(b.id).p===x.p);L.s.applyOptions({title:lname(x),visible:!L.hide})}
  for(const L of LEG)L.hide=(LS.find(z=>z.s===L.s)||{}).hide}
function setData(){maTitles();
  bars=getBars(S.tf);idx=new Map(bars.map((b,i)=>[sec(b.t),i]));
  const cd=bars.map(b=>({time:sec(b.t),open:b.o,high:b.h,low:b.l,close:b.c}));if(bars.length)for(let k=1;k<=80;k++)cd.push({time:sec(futT(k))});cs.setData(cd);
  if(vs)vs.setData(bars.map(b=>({time:sec(b.t),value:b.v,color:b.c>=b.o?'rgba(38,166,154,.45)':'rgba(239,83,80,.45)'})));
  const c=bars.map(b=>b.c);
  for(const L of LS){const x=sp(L.id);if(x.k!=='bar')continue;const a=PT.sma(c,x.p);L.s.setData(bars.map((b,i)=>a[i]==null?{time:sec(b.t)}:{time:sec(b.t),value:a[i]}))}
  if(rs){const r=PT.rsiOf(c,sp('rsi').p);rs.setData(bars.map((b,i)=>r[i]==null?{time:sec(b.t)}:{time:sec(b.t),value:r[i]}))}
  fitRainbow();
  for(const {b,s} of bands){const e=b<0?0:b+1;const d=bars.map(x=>x.t<RB.from?{time:sec(x.t)}:{time:sec(x.t),value:10**(RB.mid(x.t)+RB.LO+e*RB.BW)});if(bars.length)for(let k=1;k<=(RB.long?80:Math.round(Math.min(80,N0()*0.15)));k++){const t=futT(k);d.push({time:sec(t),value:10**(RB.mid(t)+RB.LO+e*RB.BW)})}s.setData(d)}
  modelData();drawAll();
  patterns();header();
}
// ---------- valuation models (computed on daily closes, shown on any timeframe) ----------
const PLS=[-15.913351386524893,5.438381225280273],PLT=[-9.53904521237013,3.8961659900733334];
let DM={key:''};
function dm(){const key=daily.length+':'+daily[daily.length-1].c;if(DM.key!==key){DM={key,c:daily.map(b=>b.c),t0:daily[0].t,d:{},w:{},wc:null}}return DM}
function smaD(p){const m=dm();return m.d[p]||(m.d[p]=PT.sma(m.c,p))}
function wkD(n){const m=dm();if(m.w[n])return m.w[n];
  if(!m.wc){m.wc=[];m.wi=[];daily.forEach((b,i)=>{if(new Date(b.t).getUTCDay()===0){m.wc.push(b.c);m.wi.push(i)}})}
  const wc=m.wc,wi=m.wi,o=new Array(daily.length).fill(null);let k=-1,run=0;const pre=[0];for(const v of wc)pre.push(pre[pre.length-1]+v);
  for(let i=0;i<daily.length;i++){while(k+1<wi.length&&wi[k+1]<=i)k++;if(k<0)continue;
    if(i===wi[k]){if(k+1>=n)o[i]=(pre[k+1]-pre[k+1-n])/n}else{if(k+2>=n)o[i]=(pre[k+1]-pre[k+2-n]+daily[i].c)/n}}
  return m.w[n]=o}
const dk=t=>{const m=dm();return Math.max(0,Math.min(daily.length-1,Math.floor((t-m.t0)/DAY)))};
function modelAt(t){const k=dk(t);return{s111:smaD(111)[k],s200:smaD(200)[k],s350:smaD(350)[k],s1400:smaD(1400)[k],w200:wkD(200)[k],w300:wkD(300)[k],w400:wkD(400)[k]}}
function lineVal(x,t){const k=dk(t);if(x.k==='d'){const v=smaD(x.p)[k];return v==null?null:v*x.m}if(x.k==='wk')return wkD(x.p)[k];if(x.k==='pls')return plAt(t,PLS);if(x.k==='plt')return plAt(t,PLT);return null}
const plAt=(t,p)=>10**(p[0]+p[1]*Math.log10(Math.max(30,(t-G)/DAY)));
function modelData(){
  if(!bars.length)return;
  const span0=isIntra(S.tf)?0:(TF[S.tf].agg==='W'?6:TF[S.tf].agg==='M'?29:TF[S.tf].agg==='Q'?90:0)*DAY,lt=daily[daily.length-1].t;
  for(const L of LS){const x=sp(L.id);if(x.k==='bar')continue;const pts=[];
    for(const b of bars){const v=lineVal(x,Math.min(b.t+span0,lt));pts.push(v==null||!isFinite(v)?{time:sec(b.t)}:{time:sec(b.t),value:v})}
    if(x.k==='pls'||x.k==='plt')for(let k=1;k<=80;k++){const t=futT(k);pts.push({time:sec(t),value:lineVal(x,t)})}
    L.s.setData(pts)}
}
function modelText(t,p){
  const o=[],k=dk(t),V=id=>lineVal(sp(id),t);
  if(S.mod.pl){const lo=plAt(t,PLS),hi=plAt(t,PLT);o.push('Power law '+Math.round(100*Math.log(p/lo)/Math.log(hi/lo))+'% of corridor')}
  if(S.mod.bear){const nx=SPEC.bear.map(b=>sp(b.id)).map(x=>[lineVal(x,t),x.p+'W']).filter(x=>x[0]).map(x=>x[1]+(p>=x[0]?' ✓':' ✗'));if(nx.length)o.push('Price vs '+nx.join(' / '))}
  else if(S.mod.w200&&V('w200'))o.push('vs '+sp('w200').p+'W MA '+((p/V('w200')-1)*100).toFixed(0)+'%');
  if(S.mod.mayer&&V('may1'))o.push('Mayer '+(p/V('may1')).toFixed(2));
  if(S.mod.grm){const b=smaD(sp('g16').p)[k];if(b)o.push(sp('g16').p+'D×'+(p/b).toFixed(2))}
  if(S.mod.pi&&V('pi111')&&V('pi350'))o.push('Pi gap '+((V('pi111')/V('pi350')-1)*100).toFixed(0)+'%');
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
  clearOvl();det=PT.detect(bars,S.pat,{hist:S.hist,cap:isIntra(S.tf)?0.35:0.6,cfg:S.pcfg});
  const L=det.lines.slice().sort((a,b)=>Math.max(...b.pts.map(p=>p[0]))-Math.max(...a.pts.map(p=>p[0]))).slice(0,S.hist?70:40);
  for(const l of L){const s=lineSeries(l.pts,l);if(s)ovl.push(s)}
  if(rs)for(const l of det.rsiLines.slice(-30)){const s=lineSeries(l.pts,{col:l.col,w:2,dash:2},1);if(s)rsiOvl.push(s)}
  for(const v of det.levels){if(v.title&&/^[RS] ×/.test(v.title)&&S.hideAuto.some(h=>Math.abs(h/v.price-1)<0.006))continue;v.auto=/^[RS] ×/.test(v.title||'');v.pl=cs.createPriceLine({price:v.price,color:v.col,lineWidth:1,lineStyle:v.dash||0,axisLabelVisible:true,title:v.title});plines.push(v.pl)}
  if(0)plines.push(cs.createPriceLine({price:v.price,color:v.col,lineWidth:1,lineStyle:v.dash||0,axisLabelVisible:true,title:v.title}));
  markers();list();drawAlerts();if(SEL)reopen();
}
function markers(){
  if(!det)return;const r=chart.timeScale().getVisibleLogicalRange(),span=r?Math.max(1,r.to-r.from):999,ppb=$('chart').clientWidth/span,showC=ppb>=3.5,showT=ppb>=9;
  const m=det.markers.filter(x=>!x.cdl||showC||!S.hist).filter(x=>bars[x.i]).map(x=>({time:sec(bars[x.i].t),position:x.pos,shape:x.shape,color:x.col,text:(showT||!S.hist)?x.txt:''}));
  if(S.mod.halv)for(const h of [Date.UTC(2012,10,28),Date.UTC(2016,6,9),Date.UTC(2020,4,11),Date.UTC(2024,3,20)]){const i=bars.findIndex(b=>b.t+(isIntra(S.tf)?TF[S.tf].ms:DAY)>h);if(i>0)m.push({time:sec(bars[i].t),position:'belowBar',shape:'square',color:sp('halv').col,text:'Halving'})}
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
  const b=bars[i],pc=i?bars[i-1].c:b.o,ch=(b.c/pc-1)*100,bi=RB.long||b.t>=RB.from?bandTF(b.t,b.c):-1,bir=bi>=0?bandTFraw(b.t,b.c):0,bnm=bir<0?'Below the rainbow':bir>8?'Above the rainbow':BN[bi];
  const r=rs&&param&&param.seriesData?param.seriesData.get(rs):null;
  $('lg').innerHTML=`<b>BTC/USDT · ${esc(S.tf)}</b> <span style="color:var(--mut)">${esc(fmtT(sec(b.t),isIntra(S.tf)))}</span><br>`+
    (b.s?`C <b>${esc(fmt(b.c))}</b> `:`O ${esc(fmt(b.o))} H ${esc(fmt(b.h))} L ${esc(fmt(b.l))} C <b>${esc(fmt(b.c))}</b> `)+
    `<span style="color:${ch>=0?'var(--up)':'var(--dn)'}">${ch>=0?'+':''}${ch.toFixed(2)}%</span>`+(b.v?` · Vol ${esc(fmtV(b.v))}`:'')+
    (S.ind.rain&&bi>=0?`<br>${RB.long?'Long-term trend':S.tf+' channel mid'} ${esc(fmt(10**RB.mid(b.t)))} · <span class="bd" style="background:${bir<0||bir>8?'#555':BC[bi]}">${esc(bnm)}</span>`:'<br>')+(modelText(b.t,b.c)?' '+esc(modelText(b.t,b.c)):'')+legKey(param,i)+(r&&r.value!=null?` · RSI ${r.value.toFixed(1)}`:'');
}
function legKey(param,i){
  if(!LEG.length)return'';const t=sec(bars[i].t);
  const it=LEG.filter(L=>!L.hide).map(L=>{const X=sp(L.id);L.name=lname(X);L.col=X.col;let v=param&&param.seriesData?param.seriesData.get(L.s):null;v=v&&v.value!=null?v.value:null;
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
/* indicator & model rows rendered by panelLines() */
let openPE=null;
const PSW={sr:'<i style="border-top:3px solid #26a69a"></i><i style="border-top:3px solid #ef5350"></i>',fib:'<i style="border-top:3px dashed #9c6ade"></i>',cross:'<i class="sq" style="background:#e8b730;border-radius:50%"></i><i class="sq" style="background:#8a8f99;border-radius:50%"></i>',div:'<i style="border-top:3px dashed #26a69a"></i>',eng:'<i class="sq" style="background:#26a69a"></i><i class="sq" style="background:#ef5350"></i>',ham:'<i class="sq" style="background:#26a69a"></i><i class="sq" style="background:#ef5350"></i>',star:'<i class="sq" style="background:#26a69a"></i><i class="sq" style="background:#ef5350"></i>'};
const pcv=(k,f)=>{const o=S.pcfg[k]||{};return o[f]!=null?o[f]:(PT.PDEF[k]||{})[f]};
function renderPat(){
  const fld=(k,[f,lab,mn,mx,st])=>mn==='chk'?`<label class="pf"><input type="checkbox" data-pk="${k}" data-pf="${f}" ${pcv(k,f)?'checked':''}> ${esc(lab)}</label>`:`<label class="pf">${esc(lab)}<input type="number" data-pk="${k}" data-pf="${f}" min="${mn}" max="${mx}" step="${st}" value="${pcv(k,f)}"></label>`;
  let h=`<div class="lr"><span class="lr0">Detection settings</span><button class="ed" data-pe="g" aria-expanded="${openPE==='g'}" aria-label="Edit detection settings">✎</button></div>`;
  if(openPE==='g')h+=`<div class="edp">${PF.g.map(x=>fld('g',x)).join('')}<button class="rst" data-pr="g">Reset to default</button></div>`;
  for(const [k,n] of PAT){const col=pcv(k,'col'),edit=!!(PF[k]||col);
    h+=`<div class="lr"><label><input type="checkbox" data-p="${k}" ${S.pat[k]?'checked':''}><span class="sws">${col?`<i style="border-top:3px solid ${col}"></i>`:(PSW[k]||'')}</span><span>${esc(n)}</span></label>${edit?`<button class="ed" data-pe="${k}" aria-expanded="${openPE===k}" aria-label="Edit ${esc(n)}">✎</button>`:''}</div>`;
    if(openPE===k)h+=`<div class="edp">${col?`<div class="el" style="grid-template-columns:30px 1fr"><input type="color" data-pk="${k}" data-pf="col" value="${col}" aria-label="Colour"><span>Line colour</span></div>`:''}${(PF[k]||[]).map(x=>fld(k,x)).join('')}<button class="rst" data-pr="${k}">Reset to default</button></div>`}
  $('tp').innerHTML=h;
}
$('tp').addEventListener('change',e=>{const t=e.target;
  if(t.dataset.p){S.pat[t.dataset.p]=t.checked?1:0;saveS();patterns();return}
  if(t.dataset.pk){const k=t.dataset.pk,f=t.dataset.pf,o=S.pcfg[k]||(S.pcfg[k]={});
    if(t.type==='checkbox')o[f]=t.checked?1:0;else if(t.type==='color')o[f]=t.value;else{const v=+t.value;if(!isFinite(v)||v<+t.min||v>+t.max){t.value=pcv(k,f);return}o[f]=v}
    saveS();patterns();renderPat()}});
$('tp').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.pe){openPE=openPE===b.dataset.pe?null:b.dataset.pe;renderPat()}
  if(b.dataset.pr){delete S.pcfg[b.dataset.pr];saveS();patterns();renderPat()}});
renderPat();
const rebuild=()=>{const r=chart.timeScale().getVisibleLogicalRange();build();setData();if(r)chart.timeScale().setVisibleLogicalRange(r);$('bRain').setAttribute('aria-pressed',!!S.ind.rain);panelLines()};
let openEd=null;
function sw(x){const st=x.dash===2?'dashed':x.dash===1?'dotted':'solid';return x.k==='mark'?`<i class="sq" style="background:${x.col}"></i>`:`<i style="border-top:${Math.max(2,x.w||1)+1}px ${st} ${x.col}"></i>`}
function rowHTML(k,name,on,g){
  let sws='';
  if(k==='rain')sws=`<i class="gr"></i>`;else if(k==='vol')sws=`<i class="vb"></i>`;else if(g)sws=SPEC[g].map(d=>sw(sp(d.id))).join('');
  if(k==='ma')name='Moving averages ('+SPEC.ma.map(d=>sp(d.id).p).join(' / ')+')';
  if(k==='rsi')name='RSI '+sp('rsi').p;
  if(k==='bear')name='Bear-market lines ('+SPEC.bear.map(d=>sp(d.id).p).join(' / ')+'-week)';
  if(k==='w200')name=sp('w200').p+'-week MA';
  if(k==='rain'){name='Rainbow bands';const ed2=`<button class="ed" data-e="rain" aria-expanded="${openEd==='rain'}" aria-label="Rainbow settings">✎</button>`;
    const sh=S.rbShape,pct=v=>Math.round((10**v-1)*100);
    const body2=openEd==='rain'?`<div class="edp"><span class="note2"><b>Long-term band shape</b> (1W / 1M / 3M). Charts online use different versions – this changes where the bands sit, not the trend line.</span>
      <div class="el" style="grid-template-columns:1fr"><select data-rs="1">${[['standard','Standard (wide, current public rainbow)'],['classic','Classic (tighter, original-style)'],['custom','Custom']].map(([v,l])=>`<option value="${v}" ${sh.style===v?'selected':''}>${l}</option>`).join('')}</select></div>
      ${sh.style==='custom'?`<div class="el" style="grid-template-columns:1fr 90px"><span>Bottom of rainbow, % vs trend</span><input type="number" step="1" min="-95" max="-1" data-rl="lo" value="${pct(sh.lo)}"></div><div class="el" style="grid-template-columns:1fr 90px"><span>Top of rainbow, % vs trend</span><input type="number" step="10" min="10" max="10000" data-rl="hi" value="${pct(sh.hi)}"></div>`:`<span class="note2">Bottom ${pct(LO)}% · top +${pct(LO+9*BW)}% vs trend</span>`}
      <span class="note2" style="margin-top:8px"><b>Days</b> of history each timeframe's rainbow is fitted to. Leave empty for the long-term Bitcoin rainbow.</span>`+
      Object.keys(TF).map(tf=>`<div class="el" style="grid-template-columns:44px 1fr"><b>${tf}</b><label><input type="number" min="5" max="6000" step="1" data-rw="${tf}" value="${rbDays(tf)||''}" placeholder="long-term"> days</label></div>`).join('')+
      `<button class="rst" data-rr="1">Reset rainbow to default</button></div>`:'';
    return`<div class="lr"><label><input type="checkbox" data-g="rain" ${on?'checked':''}><span class="sws">${sws}</span><span>${esc(name)}</span></label>${ed2}</div>${body2}`}
  const ed=g?`<button class="ed" data-e="${k}" aria-expanded="${openEd===k}" aria-label="Edit ${esc(name)}">✎</button>`:'';
  let body='';
  if(g&&openEd===k){body=`<div class="edp">`+SPEC[g].map(d=>{const x=sp(d.id);return`<div class="el"><input type="color" data-id="${x.id}" data-f="col" value="${x.col}" aria-label="Colour of ${esc(lname(x))}"><span>${esc(lname(x))}</span>`+
    (x.p!=null?`<label>Period<input type="number" min="2" max="2000" step="1" data-id="${x.id}" data-f="p" value="${x.p}"></label>`:'<span></span>')+
    (x.k!=='mark'?`<select data-id="${x.id}" data-f="w" aria-label="Thickness">${[1,2,3,4].map(w=>`<option value="${w}" ${(x.w||1)==w?'selected':''}>${w}px</option>`).join('')}</select>`:'<span></span>')+`</div>`}).join('')+
    `<button class="rst" data-r="${g}">Reset to default</button></div>`}
  return`<div class="lr"><label><input type="checkbox" data-g="${k}" ${on?'checked':''}><span class="sws">${sws}</span><span>${esc(name)}</span></label>${ed}</div>${body}`;
}
function panelLines(){
  $('ti').innerHTML=IND.map(([k,n])=>rowHTML(k,n,!!S.ind[k],k==='ma'?'ma':k==='rsi'?'rsi':null)).join('');
  $('tm').innerHTML=MOD.map(([k,n])=>rowHTML(k,n,!!(k==='rain'?S.ind.rain:S.mod[k]),k==='rain'?null:k)).join('');
}
for(const id of ['ti','tm']){const el=$(id);
  el.addEventListener('change',e=>{const t=e.target;
    if(t.dataset.rs){const st=t.value;S.rbShape=st==='custom'?{style:'custom',lo:LO,hi:LO+9*BW}:{style:st,lo:RSHAPE[st][0],hi:RSHAPE[st][1]};setShape(S.rbShape);saveS();rebuild();return}
    if(t.dataset.rl){const v=+t.value;if(!isFinite(v))return;const sh={...S.rbShape};if(t.dataset.rl==='lo'){if(!(v>-95&&v<0))return;sh.lo=Math.log10(1+v/100)}else{if(!(v>0))return;sh.hi=Math.log10(1+v/100)}if(sh.hi-sh.lo<0.2)return;S.rbShape=sh;setShape(sh);saveS();rebuild();return}
    if(t.dataset.rw){const v=t.value.trim()===''?0:Math.round(+t.value);if(v&&!(v>=5&&v<=6000))return;S.rbWin[t.dataset.rw]=v;saveS();rebuild();return}
    if(t.dataset.g){const k=t.dataset.g;if(id==='ti'||k==='rain')S.ind[k]=t.checked?1:0;else S.mod[k]=t.checked?1:0;saveS();rebuild();return}
    if(t.dataset.id){const o=S.sty[t.dataset.id]||(S.sty[t.dataset.id]={});const f=t.dataset.f;
      if(f==='col')o.col=t.value;else if(f==='w')o.w=+t.value;else if(f==='p'){const v=Math.round(+t.value);if(!(v>=2&&v<=2000))return;o.p=v}
      saveS();rebuild()}});
  el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.e){openEd=openEd===b.dataset.e?null:b.dataset.e;panelLines()}
    if(b.dataset.rr){S.rbWin={};S.rbShape={style:'standard',lo:-0.70,hi:1.22};setShape(S.rbShape);saveS();rebuild();return}
    if(b.dataset.r){for(const d of SPEC[b.dataset.r])delete S.sty[d.id];saveS();rebuild()}});
}
panelLines();
$('bRain').setAttribute('aria-pressed',!!S.ind.rain);$('bRain').onclick=()=>{S.ind.rain=S.ind.rain?0:1;saveS();rebuild()};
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
$('bTheme').onclick=()=>{S.theme=S.theme==='dark'?'light':S.theme==='light'?'auto':'dark';saveS();applyTheme();dark._f&&dark._f()};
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
$('chart').addEventListener('pointermove',e=>{if(!pd||own||dMode)return;const dx=e.clientX-pd.x,dy=e.clientY-pd.y;
  if(Math.abs(dy)>6&&Math.abs(dy)>Math.abs(dx)*0.5&&cs.priceScale().options().autoScale)setAutoY(false)},true);
$('bAuto').onclick=()=>setAutoY(!cs.priceScale().options().autoScale);

// ---------- scenarios & ghost candles ----------
const BASE={'Rectangle (range)':50,'Diamond top':40,'Diamond bottom':60,'Ascending triangle':64,'Descending triangle':36,'Symmetrical triangle':50,'Rising wedge':38,'Falling wedge':66,'Rising channel':58,'Falling channel':42};
const clp=v=>Math.max(15,Math.min(85,Math.round(v)));
function ctx(){const n=bars.length,c=bars.map(b=>b.c),a=PT.sma(c,200),at=PT.atrOf(bars)[n-1];return{n,px:c[n-1],at,tr:a[n-1]==null?0:(c[n-1]>a[n-1]?7:-7)}}
function scenarios(x){
  if(!bars.length)return[];const {px,at,tr}=ctx(),H=x.h||15,sc=(x.scen||[]).filter(s=>s.tgt!=null),out=[];
  const mv=Math.max(at*Math.sqrt(H)*1.2,px*0.01);
  if(['tri','wedge','chan','rect','diamond'].includes(x.cat)&&sc.length===2){const pu=clp((BASE[x.name]??50)+tr),u=sc.find(s=>s.dir>0),d=sc.find(s=>s.dir<0);
    out.push({lab:'Breaks up',dir:1,p:pu,trig:u.trig,tgt:u.tgt},{lab:'Breaks down',dir:-1,p:100-pu,trig:d.trig,tgt:d.tgt})}
  else if(['tri','wedge','chan','rect','diamond','flag','pennant','cup'].includes(x.cat)&&sc.length===1&&sc[0].trig==null){const s=sc[0],p=clp(60+tr*s.dir);
    out.push({lab:'Reaches target',dir:s.dir,p,tgt:s.tgt},{lab:'Breakout fails',dir:-s.dir,p:100-p,tgt:x.inv??px-s.dir*mv})}
  else if(['flag','pennant','cup'].includes(x.cat)&&sc.length){const s=sc[0],p=clp(({flag:67,pennant:60,cup:65})[x.cat]+tr*s.dir);out.push({lab:'Breaks out',dir:s.dir,p,trig:s.trig,tgt:s.tgt},{lab:'Pattern fails',dir:-s.dir,p:100-p,tgt:x.inv??px-s.dir*mv})}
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
const ALLP={sr:1,chan:1,tri:1,wedge:1,dbl:1,hs:1,fib:1,cross:1,div:1,eng:1,ham:1,star:1,flag:1,pennant:1,cup:1,rect:1,diamond:1};
let snapTxt='',snapAt=0,snapBusy=null;
async function buildSnap(){
  if(snapBusy)return snapBusy;
  snapBusy=(async()=>{
    for(const tf of Object.keys(TF))if(isIntra(tf)&&!intra[tf])await loadIntra(tf);
    const d=daily,lp=d[d.length-1].c,pc=d[d.length-2].c,now=new Date();
    const out=[];
    out.push(`BTC Chart snapshot – ${now.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})} (${Intl.DateTimeFormat().resolvedOptions().timeZone})`);
    out.push(`Source: ${live?'Binance BTC/USDT live':'saved data (offline)'}. Price ${fmt(lp)}, today ${((lp/pc-1)*100).toFixed(2)}%.`);
    const bi=bandRaw(d[d.length-1].t,lp),tv=10**mid(d[d.length-1].t);
    out.push(`Rainbow (${(S.rbShape&&S.rbShape.style)||'standard'} bands): "${bandName(0,0,bi)}", trend line ${fmt(tv)} (${((lp/tv-1)*100).toFixed(0)}% vs trend).`);
    {const t=d[d.length-1].t,m=modelAt(t),lo=plAt(t,PLS),hi=plAt(t,PLT);
     out.push(`Models: power-law corridor ${fmt(lo)}–${fmt(hi)} (price at ${Math.round(100*Math.log(lp/lo)/Math.log(hi/lo))}% of it) · weekly-close MAs 200W ${fmt(m.w200)} / 300W ${fmt(m.w300)} / 400W ${fmt(m.w400)} (price ${lp>=m.w300?'above':'below'} 300W, ${lp>=m.w400?'above':'below'} 400W) · Mayer Multiple ${(lp/m.s200).toFixed(2)} · price/350D ${(lp/m.s350).toFixed(2)} · Pi Cycle gap ${((m.s111/(2*m.s350)-1)*100).toFixed(0)}% (top signal at 0%).`)}
    for(const tf of Object.keys(TF)){
      const b=getBars(tf);if(!b||b.length<30){out.push(`\n[${tf}] no data`);continue}
      const c=b.map(x=>x.c),n=b.length,r=PT.rsiOf(c),a50=PT.sma(c,50),a200=PT.sma(c,200),x=b[n-1],ch=(x.c/b[n-2].c-1)*100;
      const hi=Math.max(...b.slice(-50).map(y=>y.h)),lo=Math.min(...b.slice(-50).map(y=>y.l));
      out.push(`\n[${tf}] last candle ${fmtT(sec(x.t),isIntra(tf))}: O ${fmt(x.o)} H ${fmt(x.h)} L ${fmt(x.l)} C ${fmt(x.c)} (${ch>=0?'+':''}${ch.toFixed(2)}%)`);
      out.push(`  RSI14 ${r[n-1]!=null?r[n-1].toFixed(1):'–'} · MA50 ${a50[n-1]?fmt(a50[n-1]):'–'} · MA200 ${a200[n-1]?fmt(a200[n-1]):'–'} · 50-bar range ${fmt(lo)}–${fmt(hi)}`);
      const det=PT.detect(b,ALLP,{hist:false,cfg:S.pcfg}),act=det.list.filter(y=>y.act);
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


// ---------- drawings (TradingView-style): own layer, live preview, handles, drag to edit ----------
const DCOL='#f0b90b';let dMode=null,dSel=null,dTmp=null,dG=null,dDirty=true;
const did=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const saveD=()=>saveS();
function drawAll(){dDirty=true}
const dc=document.createElement('canvas');dc.id='dcv';$('chart').appendChild(dc);
// time <-> logical index (fractional, works between and beyond candles), so drawings keep their place on every timeframe
function t2l(t){const n=bars.length;if(!n)return null;const bm=barMs(S.tf);if(t<=bars[0].t)return(t-bars[0].t)/bm;if(t>=bars[n-1].t)return n-1+(t-bars[n-1].t)/bm;
  let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;bars[m].t<=t?lo=m:hi=m}return lo+(t-bars[lo].t)/((bars[hi].t-bars[lo].t)||1)}
function l2t(l){const n=bars.length,bm=barMs(S.tf);if(l<=0)return bars[0].t+l*bm;if(l>=n-1)return bars[n-1].t+(l-(n-1))*bm;const i=Math.floor(l);return bars[i].t+(l-i)*(bars[i+1].t-bars[i].t)}
const tx=t=>{const l=t2l(t);return l==null?null:chart.timeScale().logicalToCoordinate(l)};
const xt=x=>{const l=chart.timeScale().coordinateToLogical(x);return l==null?null:l2t(l)};
const py=p=>cs.priceToCoordinate(p),yp=y=>cs.coordinateToPrice(y);
function geo(){const w=$('chart').clientWidth,h=$('chart').clientHeight;let ps=56,ph=h-30;try{ps=chart.priceScale('right').width()}catch(e){}try{ph=chart.panes()[0].getHeight()}catch(e){}return{w,h,pw:w-ps,ph}}
function seg(d){if(d.type!=='t')return null;const x1=tx(d.p1.t),y1=py(d.p1.price),x2=tx(d.p2.t),y2=py(d.p2.price);if([x1,y1,x2,y2].some(v=>v==null))return null;
  let a={x:x1,y:y1},b={x:x2,y:y2};const G=geo(),dx=x2-x1,dy=y2-y1;
  if(d.extR&&Math.abs(dx)>0.01){const k=((dx>0?G.pw:0)-x2)/dx;b={x:x2+dx*k,y:y2+dy*k}}
  if(d.extL&&Math.abs(dx)>0.01){const k=((dx>0?0:G.pw)-x1)/dx;a={x:x1+dx*k,y:y1+dy*k}}
  return{a,b,p1:{x:x1,y:y1},p2:{x:x2,y:y2}}}
function chanGeo(d){const S2=seg({...d,type:'t'});if(!S2)return null;const x3=tx(d.p3.t),y3=py(d.p3.price);if(x3==null||y3==null)return null;
  const {p1,p2}=S2,k=(p2.y-p1.y)/((p2.x-p1.x)||1e-6),dy=y3-(p1.y+k*(x3-p1.x)),sh=q=>({x:q.x,y:q.y+dy}),mid=q=>({x:q.x,y:q.y+dy/2});
  return{base:S2,par:{a:sh(S2.a),b:sh(S2.b),p1:sh(p1),p2:sh(p2)},mid:{a:mid(S2.a),b:mid(S2.b)},h3:{x:(p1.x+p2.x)/2,y:(p1.y+p2.y)/2+dy},dy}}
function chanNow(d){const G=chanGeo(d);if(!G||!bars.length)return null;const xl=tx(bars[bars.length-1].t),k=(G.base.p2.y-G.base.p1.y)/((G.base.p2.x-G.base.p1.x)||1e-6),y0=G.base.p1.y+k*(xl-G.base.p1.x);
  const a=yp(y0),b2=yp(y0+G.dy);if(a==null||b2==null)return null;return{up:Math.max(a,b2),lo:Math.min(a,b2)}}
function dash(g,st){g.setLineDash(st==='dashed'?[8,5]:st==='dotted'?[2,4]:[])}
function paint(){
  const G=geo(),dpr=devicePixelRatio||1;if(dc.width!==Math.round(G.w*dpr)||dc.height!==Math.round(G.h*dpr)){dc.width=Math.round(G.w*dpr);dc.height=Math.round(G.h*dpr);dc.style.width=G.w+'px';dc.style.height=G.h+'px'}
  const g=dc.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,G.w,G.h);if(!cs||!bars.length)return;
  const px=bars[bars.length-1].c,list=dTmp?[...S.draw,dTmp]:S.draw;
  for(const d of list){const sel=dSel===d||d===dTmp,col=d.col||DCOL,w=(d.w||2)+(sel?1:0);
    g.save();g.beginPath();g.rect(0,0,G.pw,G.ph);g.clip();g.strokeStyle=col;g.lineWidth=w;dash(g,d.st);
    if(d.type==='h'){const y=py(d.price);if(y==null){g.restore();continue}g.beginPath();g.moveTo(0,Math.round(y)+.5);g.lineTo(G.pw,Math.round(y)+.5);g.stroke();
      const lab=d.label||(d.price<px?'My support':'My resistance');g.setLineDash([]);g.font='600 11px system-ui,sans-serif';g.fillStyle=col;g.textBaseline='bottom';g.fillText(lab,8,y-3);
      if(sel){g.fillStyle='#fff';g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(G.pw/2,y,6,0,7);g.fill();g.stroke()}
      g.restore();
      // price tag on the axis
      g.save();g.font='600 11px system-ui,sans-serif';const tt=fmt(d.price).replace('$','');g.fillStyle=col;g.fillRect(G.pw+1,y-9,G.w-G.pw-1,18);g.fillStyle='#111';g.textBaseline='middle';g.fillText(tt,G.pw+5,y);g.restore();continue}
    if(d.type==='c'){const C=d.p3?chanGeo(d):null;const S3=seg({...d,type:'t'});if(!S3){g.restore();continue}
      if(!C){g.beginPath();g.moveTo(S3.a.x,S3.a.y);g.lineTo(S3.b.x,S3.b.y);g.stroke();g.restore();continue}
      if(d.fill!==false){g.save();g.setLineDash([]);g.globalAlpha=.08;g.fillStyle=col;g.beginPath();g.moveTo(C.base.a.x,C.base.a.y);g.lineTo(C.base.b.x,C.base.b.y);g.lineTo(C.par.b.x,C.par.b.y);g.lineTo(C.par.a.x,C.par.a.y);g.closePath();g.fill();g.restore()}
      for(const L of [C.base,C.par]){g.beginPath();g.moveTo(L.a.x,L.a.y);g.lineTo(L.b.x,L.b.y);g.stroke()}
      if(d.mid!==false){g.save();g.lineWidth=1;g.setLineDash([5,5]);g.globalAlpha=.7;g.beginPath();g.moveTo(C.mid.a.x,C.mid.a.y);g.lineTo(C.mid.b.x,C.mid.b.y);g.stroke();g.restore()}
      g.setLineDash([]);if(d.label){g.font='600 11px system-ui,sans-serif';g.fillStyle=col;g.fillText(d.label,C.base.p2.x+6,C.base.p2.y-6)}
      if(sel&&d!==dTmp){for(const p of [C.base.p1,C.base.p2,C.h3,{x:(C.base.p1.x+C.base.p2.x)/2,y:(C.base.p1.y+C.base.p2.y)/2}]){g.fillStyle='#fff';g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,6,0,7);g.fill();g.stroke()}}
      g.restore();continue}
    const S2=seg(d);if(!S2){g.restore();continue}
    g.beginPath();g.moveTo(S2.a.x,S2.a.y);g.lineTo(S2.b.x,S2.b.y);g.stroke();g.setLineDash([]);
    if(d.label){g.font='600 11px system-ui,sans-serif';g.fillStyle=col;g.fillText(d.label,S2.p2.x+6,S2.p2.y-6)}
    if(sel&&d!==dTmp){for(const p of [S2.p1,S2.p2,{x:(S2.p1.x+S2.p2.x)/2,y:(S2.p1.y+S2.p2.y)/2}]){g.fillStyle='#fff';g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(p.x,p.y,6,0,7);g.fill();g.stroke()}}
    g.restore()}
  if(dMode&&dG&&dG.hover&&!dTmp){const y=dG.hover.y;g.save();g.strokeStyle=DCOL;g.globalAlpha=.6;g.setLineDash([4,4]);g.beginPath();if(dMode==='h'){g.moveTo(0,y);g.lineTo(G.pw,y)}g.stroke();g.restore()}
}
// repaint whenever the view changes (pan, zoom, price-scale drag, resize, data)
let sig='';(function loop(){try{if(chart&&cs&&bars.length){const r=chart.timeScale().getVisibleLogicalRange(),p=bars[bars.length-1].c,ns=(r?r.from.toFixed(3)+','+r.to.toFixed(3):'')+','+py(p)+','+py(p*1.1)+','+$('chart').clientWidth+','+$('chart').clientHeight+','+S.tf;
  if(ns!==sig||dDirty){sig=ns;dDirty=false;paint()}}}catch(e){}requestAnimationFrame(loop)})();
// hit testing
function near(px1,py1,a,b){const dx=b.x-a.x,dy=b.y-a.y,L=dx*dx+dy*dy||1,u=Math.max(0,Math.min(1,((px1-a.x)*dx+(py1-a.y)*dy)/L));return Math.hypot(px1-(a.x+u*dx),py1-(a.y+u*dy))}
function hitD(x,y,touch){const R=touch?16:9;
  if(dSel&&dSel.type==='c'&&dSel.p3){const C=chanGeo(dSel);if(C){if(Math.hypot(x-C.base.p1.x,y-C.base.p1.y)<R+3)return{d:dSel,part:'p1'};if(Math.hypot(x-C.base.p2.x,y-C.base.p2.y)<R+3)return{d:dSel,part:'p2'};if(Math.hypot(x-C.h3.x,y-C.h3.y)<R+3)return{d:dSel,part:'p3'}}}
  if(dSel&&dSel.type==='t'){const S2=seg(dSel);if(S2){if(Math.hypot(x-S2.p1.x,y-S2.p1.y)<R+3)return{d:dSel,part:'p1'};if(Math.hypot(x-S2.p2.x,y-S2.p2.y)<R+3)return{d:dSel,part:'p2'}}}
  for(let k=S.draw.length-1;k>=0;k--){const d=S.draw[k];
    if(d.type==='h'){const yy=py(d.price);if(yy!=null&&Math.abs(yy-y)<R&&x<geo().pw)return{d,part:'body'}}
    else if(d.type==='c'&&d.p3){const C=chanGeo(d);if(C&&(near(x,y,C.base.a,C.base.b)<R||near(x,y,C.par.a,C.par.b)<R||near(x,y,C.mid.a,C.mid.b)<R))return{d,part:'body'}}
    else{const S2=seg(d);if(S2&&near(x,y,S2.a,S2.b)<R)return{d,part:'body'}}}
  return null}
const rel=e=>{const r=$('chart').getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
function lockChart(on){chart.applyOptions(on?{handleScroll:false,handleScale:false}:{handleScroll:{mouseWheel:true,pressedMouseMove:true,horzTouchDrag:true,vertTouchDrag:true},handleScale:true})}
let own=false;
const stopIfOwn=e=>{if(own){e.stopPropagation();e.preventDefault()}};
['mousedown','touchstart'].forEach(ev=>$('chart').addEventListener(ev,stopIfOwn,{capture:true,passive:false}));
$('chart').addEventListener('pointerdown',e=>{
  const p=rel(e),touch=e.pointerType!=='mouse',G=geo();if(p.x>G.pw||p.y>G.ph){return}
  if(dMode){own=true;e.stopPropagation();e.preventDefault();lockChart(true);$('chart').setPointerCapture?.(e.pointerId);
    const t=xt(p.x),pr=yp(p.y);if(t==null||pr==null)return;
    if(dMode==='h'){dG={kind:'newh',start:p};dTmp={id:did(),type:'h',price:+pr.toPrecision(6),col:DCOL,w:2,st:'solid'};dirtyNow();return}
    if(dMode==='c'){if(dTmp&&dTmp.type==='c'&&dTmp._stage===3){dTmp.p3={t,price:pr};finishC();return}
      if(dTmp&&dTmp.type==='c'&&dTmp._wait){dTmp.p2={t,price:pr};delete dTmp._wait;dTmp._stage=3;dTmp.p3={t,price:pr};$('dHint').textContent='Move to place the parallel line, then click / tap';dG={kind:'stage3'};own=false;lockChart(false);return}
      dTmp={id:did(),type:'c',p1:{t,price:pr},p2:{t,price:pr},col:'#42a5f5',w:2,st:'solid',extR:false,extL:false,mid:true,fill:true};dG={kind:'newc',start:p};dirtyNow();return}
    if(dMode==='t'){if(dTmp&&dTmp.type==='t'&&dTmp._wait){dTmp.p2={t,price:pr};finishT();return}
      dTmp={id:did(),type:'t',p1:{t,price:pr},p2:{t,price:pr},col:DCOL,w:2,st:'solid',extR:false,extL:false};dG={kind:'newt',start:p};dirtyNow();return}}
  const h=hitD(p.x,p.y,touch);
  if(h){own=true;e.stopPropagation();e.preventDefault();lockChart(true);$('chart').setPointerCapture?.(e.pointerId);
    if(dSel!==h.d){dSel=h.d;openDEd()}const d=h.d;dG={kind:h.part,start:p,orig:JSON.parse(JSON.stringify({price:d.price,p1:d.p1,p2:d.p2,p3:d.p3})),moved:false};dirtyNow();return}
  if(dSel){dSel=null;$('dEd').hidden=true;dirtyNow()}
},true);
function dirtyNow(){dDirty=true}
$('chart').addEventListener('pointermove',e=>{const p=rel(e);
  if(dMode&&!dG){dG=null}if(dMode){dG=dG||{};dG.hover=p}
  if(dTmp&&dTmp.type==='c'&&dTmp._stage===3){const t=xt(p.x),pr=yp(p.y);if(t!=null&&pr>0)dTmp.p3={t,price:pr};dirtyNow();if(!own)return}
  if(!own){if(e.pointerType==='mouse'&&!e.buttons){const h=hitD(p.x,p.y,false);$('chart').style.cursor=dMode?'crosshair':h?(h.part==='body'?'move':'grab'):''}if(dMode)dirtyNow();return}
  e.stopPropagation();e.preventDefault();if(!dG)return;
  const t=xt(p.x),pr=yp(p.y);if(t==null||pr==null||pr<=0)return;
  if(dG.kind==='newh'){dTmp.price=+pr.toPrecision(6)}
  else if(dG.kind==='newt'||dG.kind==='newc'){dTmp.p2={t,price:pr};if(Math.hypot(p.x-dG.start.x,p.y-dG.start.y)>10)dG.dragged=true}
  else{const d=dSel,o=dG.orig;dG.moved=true;
    if(d.type==='h')d.price=+pr.toPrecision(6);
    else if(dG.kind==='p1')d.p1={t,price:pr};else if(dG.kind==='p2')d.p2={t,price:pr};else if(dG.kind==='p3')d.p3={t,price:pr};
    else{const dx=p.x-dG.start.x,dy=p.y-dG.start.y,mv=q=>{const x=tx(q.t)+dx,y=py(q.price)+dy;return{t:xt(x),price:yp(y)}};const a=mv(o.p1),b=mv(o.p2),c3=o.p3?mv(o.p3):null;if(a.t!=null&&b.t!=null&&a.price>0&&b.price>0){d.p1=a;d.p2=b;if(c3&&c3.t!=null&&c3.price>0)d.p3=c3}}
    if($('deP')&&d.type==='h')$('deP').value=d.price}
  dirtyNow()},true);
function finishT(){const d=dTmp;delete d._wait;dTmp=null;dG=null;if(Math.abs(tx(d.p1.t)-tx(d.p2.t))<3&&Math.abs(py(d.p1.price)-py(d.p2.price))<3){dirtyNow();return}
  S.draw.push(d);saveD();dSel=d;setMode(null);openDEd();dirtyNow()}
function finishC(){const d=dTmp;delete d._stage;delete d._wait;dTmp=null;dG=null;S.draw.push(d);saveD();dSel=d;setMode(null);openDEd();dirtyNow()}
function endG(e){if(!own)return;own=false;lockChart(false);
  if(dG&&dG.kind==='newc'){if(dG.dragged){dTmp._stage=3;dTmp.p3={...dTmp.p2};dG={kind:'stage3'};$('dHint').textContent='Move to place the parallel line, then click / tap'}else{dTmp._wait=true;dG={hover:dG.hover};$('dHint').textContent='Now tap the second point of the first line'}dirtyNow();return}
  if(dG&&dG.kind==='newh'){S.draw.push(dTmp);dSel=dTmp;dTmp=null;dG=null;saveD();setMode(null);openDEd()}
  else if(dG&&dG.kind==='newt'){if(dG.dragged)finishT();else{dTmp._wait=true;dG={hover:dG.hover};$('dHint').textContent='Now tap the second point'}}
  else if(dG){if(dG.moved){saveD();openDEd()}dG=null}
  dirtyNow()}
addEventListener('pointerup',endG,true);addEventListener('pointercancel',endG,true);
function onChartClick(param){if(dMode||own||!param||!param.point||!det)return;const {x,y}=param.point;if(hitD(x,y,false))return;
  for(const v of det.levels){if(!v.auto)continue;const yy=py(v.price);if(yy!=null&&Math.abs(yy-y)<8){dSel=null;dirtyNow();openAutoEd(v);return}}}
function setMode(m){dMode=m;dTmp=null;dG=null;document.querySelectorAll('#dMenu button[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));
  $('dHint').textContent=m==='h'?'Click or tap where the line goes':m==='t'?'Drag from the first point to the second (or tap both points)':m==='c'?'Draw the first line (drag or tap two points), then place the parallel line':'';$('dHint').hidden=!m;dirtyNow()}
function openDEd(){const d=dSel;if(!d)return;const e=$('dEd');e.hidden=false;
  const sel=(id,opts,v)=>`<select id="${id}">${opts.map(([k,n])=>`<option value="${k}" ${String(v)===String(k)?'selected':''}>${n}</option>`).join('')}</select>`;
  const cn=d.type==='c'?chanNow(d):null,pxn=bars.length?bars[bars.length-1].c:0;
  e.innerHTML=`<b>${d.type==='h'?'Horizontal line':d.type==='c'?'Parallel channel':'Trend line'}</b>${cn?`<small>Now: upper ${esc(fmt(cn.up))} · lower ${esc(fmt(cn.lo))} · price ${pxn>cn.up?'<b style="color:var(--up)">above – broke out</b>':pxn<cn.lo?'<b style="color:var(--dn)">below – broke down</b>':'inside'}</small>`:''}
   <label>Name<input id="deL" value="${esc(d.label||'')}" placeholder="${d.type==='h'?'auto: My support / resistance':'optional'}"></label>
   ${d.type==='h'?`<label>Price<input id="deP" type="number" step="any" value="${d.price}"></label>`:`<div class="row2"><label class="ck"><input id="deXL" type="checkbox" ${d.extL?'checked':''}> Extend left</label><label class="ck"><input id="deXR" type="checkbox" ${d.extR?'checked':''}> Extend right</label></div>`}
   ${d.type==='c'?`<div class="row2"><label class="ck"><input id="deM" type="checkbox" ${d.mid!==false?'checked':''}> Middle line</label><label class="ck"><input id="deF" type="checkbox" ${d.fill!==false?'checked':''}> Fill</label></div>`:''}
   <div class="row3"><input id="deC" type="color" value="${d.col||DCOL}" aria-label="Colour">${sel('deW',[[1,'1 px'],[2,'2 px'],[3,'3 px'],[4,'4 px']],d.w||2)}${sel('deS',[['solid','Solid'],['dashed','Dashed'],['dotted','Dotted']],d.st||'solid')}</div>
   <div class="row2"><button id="deDup">Duplicate</button><button id="deD" class="dz">Delete</button></div><button id="deK">Done</button>
   <small>${d.type==='h'?'Drag the line to move it.':d.type==='c'?'Drag the ends of the first line to change length/angle, the handle on the parallel line to change the width, anything else to move it.':'Drag an end point to make it longer, shorter or change the angle. Drag the middle to move it.'}</small>`;
  const up=()=>{saveD();dirtyNow()};
  $('deL').oninput=()=>{d.label=$('deL').value.trim();up()};
  if($('deP'))$('deP').onchange=()=>{const v=+$('deP').value;if(v>0){d.price=v;up()}};
  if($('deXL'))$('deXL').onchange=()=>{d.extL=$('deXL').checked;up()};
  if($('deXR'))$('deXR').onchange=()=>{d.extR=$('deXR').checked;up()};
  if($('deM'))$('deM').onchange=()=>{d.mid=$('deM').checked;up()};if($('deF'))$('deF').onchange=()=>{d.fill=$('deF').checked;up()};
  $('deC').oninput=()=>{d.col=$('deC').value;up()};$('deW').onchange=()=>{d.w=+$('deW').value;up()};$('deS').onchange=()=>{d.st=$('deS').value;up()};
  $('deDup').onclick=()=>{const c=JSON.parse(JSON.stringify(d));c.id=did();const off=d.type==='h'?1.01:1.02;if(c.type==='h')c.price=+(c.price*off).toPrecision(6);else{c.p1.price*=off;c.p2.price*=off;if(c.p3)c.p3.price*=off}S.draw.push(c);dSel=c;up();openDEd()};
  $('deD').onclick=()=>{S.draw=S.draw.filter(z=>z!==d);dSel=null;up();e.hidden=true};
  $('deK').onclick=()=>{dSel=null;dirtyNow();e.hidden=true};
}
function openAutoEd(v){const e=$('dEd');e.hidden=false;
  e.innerHTML=`<b>Detected level ${esc(fmt(v.price))}</b><small>${esc(v.title)} – found automatically from past turning points.</small>
   <button id="aeK">Make it my line (editable)</button><button id="aeH" class="dz">Hide this level</button><button id="aeC">Close</button>`;
  $('aeK').onclick=()=>{S.hideAuto.push(v.price);const d={id:did(),type:'h',price:+v.price.toPrecision(6),col:v.col,w:2,st:'solid',label:''};S.draw.push(d);dSel=d;saveD();patterns();dirtyNow();openDEd()};
  $('aeH').onclick=()=>{S.hideAuto.push(v.price);saveD();patterns();e.hidden=true};
  $('aeC').onclick=()=>{e.hidden=true};
}
$('bDraw').onclick=()=>{const m=$('dMenu');m.hidden=!m.hidden;if(m.hidden)setMode(null);$('bDraw').setAttribute('aria-pressed',!m.hidden)};
$('dMenu').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.m)setMode(dMode===b.dataset.m?null:b.dataset.m);
  if(b.id==='dClr'){if(b.dataset.armed){S.draw=[];S.hideAuto=[];dSel=null;saveD();patterns();dirtyNow();$('dEd').hidden=true;b.textContent='Delete all drawings';delete b.dataset.armed}else{b.dataset.armed=1;b.textContent='Tap again to delete all';setTimeout(()=>{if(b.dataset.armed){delete b.dataset.armed;b.textContent='Delete all drawings'}},3000)}}});
addEventListener('keydown',e=>{const inInput=/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
  if(e.key==='Escape'){setMode(null);$('dEd').hidden=true;dSel=null;dirtyNow()}
  if((e.key==='Delete'||e.key==='Backspace')&&dSel&&!inInput){S.draw=S.draw.filter(z=>z!==dSel);dSel=null;saveD();dirtyNow();$('dEd').hidden=true}});
// migrate drawings saved by the previous version
for(const d of S.draw){if(d.type==='t'&&d.ext!=null&&d.extR==null){d.extR=!!d.ext;delete d.ext}if(!d.w)d.w=2;if(!d.st)d.st='solid'}

// ---------- reset everything ----------
$('bReset').onclick=e=>{const b=e.currentTarget;
  if(!b.dataset.armed){b.dataset.armed=1;b.textContent='Tap again to reset all settings';setTimeout(()=>{if(b.dataset.armed){delete b.dataset.armed;b.textContent='Reset all to defaults'}},4000);return}
  delete b.dataset.armed;b.textContent='Reset all to defaults';
  Object.assign(S,{log:true,hist:0,rainMode:'auto',rbWin:{},rbShape:{style:'standard',lo:-0.70,hi:1.22},sty:{},hideAuto:[],mod:{pl:0,bear:0,w200:0,mayer:0,grm:0,pi:0,halv:1},ind:{vol:1,ma:1,rsi:1,rain:1},pat:{sr:1,chan:1,tri:1,wedge:1,dbl:1,hs:1,fib:0,cross:1,div:1,eng:1,ham:1,star:1,flag:1,pennant:1,cup:1,rect:1,diamond:1},pcfg:{}});setShape(S.rbShape);
  saveS();$('bLog').setAttribute('aria-pressed',true);renderPat();$('hist').checked=false;
  rebuild();view();setAutoY(true)};

// ---------- start ----------
(async()=>{
  build();msg('Loading BTC history…');
  await loadDaily();msg('');
  if(isIntra(S.tf))await setTf(S.tf);else{setData();view()}
  setTimeout(()=>buildSnap().catch(()=>{}),1500);loadAlerts();
})();

// ===== Liquidity: live order-book depth (profile on the right) + heatmap of resting orders over time =====
(function(){
  const lc=document.createElement('canvas');lc.id='lqcv';$('chart').appendChild(lc);
  let book=null,bookT=0,busy=false,lsig='',hist=[];const LK='btcapp.liqh',STEP=Math.log(1.001),KEEP=6*3600e3;
  try{hist=JSON.parse(localStorage.getItem(LK)||'[]').filter(s=>Date.now()-s.t<KEEP)}catch(e){hist=[]}
  if(S.liq==null)S.liq=0;
  async function getJ(u){for(const h of HOSTS){try{const r=await fetch(h+u,{cache:'no-store'});if(r.ok)return await r.json()}catch(e){}}return null}
  let near=null,deep=null,deepT=0,nearSrc='',deepSrc='';
  const pj=u=>fetch(u,{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null);
  const conv=(b,lo,hi)=>{const bi=[],as=[];if(b){for(const x of b.bids){const p=+x[0];if(p>lo)bi.push([p,p*+x[1]])}for(const x of b.asks){const p=+x[0];if(p<hi)as.push([p,p*+x[1]])}}return[bi,as]};
  async function load(){if(busy||!S.liq||document.hidden)return;busy=true;try{
    const px=bars.length?bars[bars.length-1].c:0,lo=px*.25,hi=px*4,wantDeep=Date.now()-deepT>60e3;
    const [sp,fu,cb,bs]=await Promise.all([getJ('/api/v3/depth?symbol=BTCUSDT&limit=5000'),pj('https://fapi.binance.com/fapi/v1/depth?symbol=BTCUSDT&limit=1000'),
      wantDeep?pj('https://api.exchange.coinbase.com/products/BTC-USD/book?level=2'):null,wantDeep?pj('https://www.bitstamp.net/api/v2/order_book/btcusd/'):null]);
    if(sp||fu){const a=conv(sp,lo,hi),b=conv(fu,lo,hi);near={bids:a[0].concat(b[0]),asks:a[1].concat(b[1])};nearSrc=[sp&&'Binance',fu&&'Binance futures'].filter(Boolean).join(' + ')}
    if(cb||bs){const a=conv(cb,lo,hi),b=conv(bs,lo,hi);deep={bids:a[0].concat(b[0]),asks:a[1].concat(b[1])};deepT=Date.now();deepSrc=[cb&&'Coinbase',bs&&'Bitstamp'].filter(Boolean).join(' + ')+' (full book)'}
    if(!near&&!deep){setLqMsg('Order book not reachable right now');return}
    const bids=[...(near?near.bids:[]),...(deep?deep.bids:[])],asks=[...(near?near.asks:[]),...(deep?deep.asks:[])];
    book={bids,asks,src:[nearSrc,deepSrc].filter(Boolean).join(' + ')};bookT=Date.now();setLqMsg('');
    // snapshot for the heatmap, once a minute
    if(!hist.length||bookT-hist[hist.length-1].t>=55e3){const m=new Map();for(const [p,u] of bids.concat(asks)){const k=Math.round(Math.log(p)/STEP);m.set(k,(m.get(k)||0)+u)}
      const top=[...m].sort((a,b)=>b[1]-a[1]).slice(0,160).map(([k,u])=>[k,Math.round(u)]);hist.push({t:bookT,b:top});
      hist=hist.filter(s=>bookT-s.t<KEEP);try{localStorage.setItem(LK,JSON.stringify(hist))}catch(e){hist=hist.slice(-120)}}
    lsig='';}finally{busy=false}}
  function setLqMsg(t){const b=$('bLiq');if(b)b.title=t||'Liquidity: live order book (right) and resting orders over time (heatmap). Click to change.'}
  const money=u=>u>=1e9?(u/1e9).toFixed(2)+'B':u>=1e6?(u/1e6).toFixed(2)+'M':(u/1e3).toFixed(0)+'K';
  function heat(v){// 0..1 -> dark purple .. yellow
    const s=[[40,20,90],[120,40,160],[220,70,120],[250,170,40],[255,240,120]],x=Math.min(.999,Math.max(0,v))*(s.length-1),i=Math.floor(x),f=x-i,a=s[i],b=s[i+1];
    return `rgb(${a.map((c,j)=>Math.round(c+(b[j]-c)*f)).join(',')})`}
  function draw(){const G=geo(),dpr=devicePixelRatio||1;if(lc.width!==Math.round(G.w*dpr)||lc.height!==Math.round(G.h*dpr)){lc.width=Math.round(G.w*dpr);lc.height=Math.round(G.h*dpr);lc.style.width=G.w+'px';lc.style.height=G.h+'px'}
    const g=lc.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,G.w,G.h);if(!S.liq||!cs||!bars.length)return;
    g.save();g.beginPath();g.rect(0,0,G.pw,G.ph);g.clip();const P=pal();
    // heatmap (mode 2 = profile + heatmap)
    if(S.liq===2&&hist.length){let mx=0;for(const s of hist)for(const [,u] of s.b)if(u>mx)mx=u;
      for(let i=0;i<hist.length;i++){const s=hist[i],x0=tx(s.t),x1=tx(i+1<hist.length?hist[i+1].t:Date.now());if(x0==null||x1==null||x1<0||x0>G.pw)continue;const w=Math.max(1,x1-x0);
        for(const [k,u] of s.b){const pa=Math.exp(k*STEP-STEP/2),pb=Math.exp(k*STEP+STEP/2),ya=py(pa),yb=py(pb);if(ya==null||yb==null)continue;const v=Math.sqrt(u/mx);if(v<.12)continue;
          g.globalAlpha=.25+.6*v;g.fillStyle=heat(v);g.fillRect(x0,Math.min(ya,yb),w,Math.max(1.5,Math.abs(ya-yb)))}}
      g.globalAlpha=1}
    // depth profile on the right edge
    if(book){const RH=4,rows=new Map(),px=bars[bars.length-1].c;let mx=0;
      for(const [side,arr] of [['b',book.bids],['a',book.asks]])for(const [p,u] of arr){const y=py(p);if(y==null||y<0||y>G.ph)continue;const r=Math.floor(y/RH),key=side+r,o=rows.get(key)||{side,r,u:0,p:0};o.u+=u;o.p=p;rows.set(key,o);if(o.u>mx)mx=o.u}
      const L=G.pw*.34,list=[...rows.values()];let tb=0,ta=0;for(const o of list)o.side==='b'?tb+=o.u:ta+=o.u;
      for(const o of list){const w=Math.max(1,L*Math.sqrt(o.u/mx));const gr=g.createLinearGradient(G.pw-w,0,G.pw,0),col=o.side==='b'?'38,166,154':'239,83,80';gr.addColorStop(0,`rgba(${col},.95)`);gr.addColorStop(1,`rgba(${col},.25)`);g.fillStyle=gr;g.fillRect(G.pw-w,o.r*RH,w,RH-1)}
      g.font='600 11px system-ui,sans-serif';g.textBaseline='middle';const usedY=[],nLab=G.pw<500?2:3;
      for(const side of ['b','a']){const top=list.filter(o=>o.side===side).sort((a,b)=>b.u-a.u);let k=0;
        for(const o of top){if(k>=nLab)break;const w=L*Math.sqrt(o.u/mx),y=o.r*RH+RH/2;if(usedY.some(v=>Math.abs(v-y)<17))continue;usedY.push(y);k++;const t='$'+money(o.u)+' @ '+fmt(o.p).replace('$','');const tw=g.measureText(t).width,lx=Math.max(4,G.pw-w-tw-8);g.fillStyle=P.bg;g.globalAlpha=.85;g.fillRect(lx-3,y-8,tw+6,16);g.globalAlpha=1;g.fillStyle=side==='b'?'#26a69a':'#ef5350';g.fillText(t,lx,y);
          g.save();g.strokeStyle=side==='b'?'#26a69a':'#ef5350';g.globalAlpha=.5;g.setLineDash([3,4]);g.beginPath();g.moveTo(0,y);g.lineTo(G.pw-w,y);g.stroke();g.restore()}}
      g.fillStyle=P.mut;g.font='10px system-ui,sans-serif';g.textBaseline='bottom';const age=Math.round((Date.now()-bookT)/1000);
      g.textAlign='left';g.fillText('On screen: bids $'+money(tb)+' · asks $'+money(ta)+' · '+(G.pw<500?'':book.src+' · ')+age+'s ago'+(S.liq===2?' · heatmap: last '+Math.max(1,Math.round(hist.length))+' min':''),4,G.ph-4)}
    g.restore()}
  (function loop(){try{if(chart&&cs&&bars.length){const r=chart.timeScale().getVisibleLogicalRange(),p=bars[bars.length-1].c,ns=S.liq+','+bookT+','+(r?r.from.toFixed(3)+','+r.to.toFixed(3):'')+','+py(p)+','+py(p*1.1)+','+$('chart').clientWidth+','+$('chart').clientHeight+','+S.tf+','+Math.floor(Date.now()/5000);
    if(ns!==lsig){lsig=ns;draw()}}}catch(e){}requestAnimationFrame(loop)})();
  const lbl=()=>{const b=$('bLiq');if(!b)return;b.textContent=S.liq===2?'Liquidity + heatmap':'Liquidity';b.setAttribute('aria-pressed',!!S.liq);setLqMsg('')};
  $('bLiq').onclick=()=>{S.liq=S.liq===0?1:S.liq===1?2:0;saveS();lbl();lsig='';if(S.liq)load()};
  lbl();load();setInterval(load,10000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});
})();
})();
