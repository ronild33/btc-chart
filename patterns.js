// Pattern detection for BTC chart. Bars: [{t,o,h,l,c,v,s}] (s = close-only bar).
// Returns only patterns that are live at the latest bar (forming, or recently broken with target not reached),
// each with forward projections. opts.hist=true also returns past patterns.
(function(){
'use strict';
const sma=(a,n)=>{const o=new Array(a.length).fill(null);let s=0;for(let i=0;i<a.length;i++){s+=a[i];if(i>=n)s-=a[i-n];if(i>=n-1)o[i]=s/n}return o};
function atrOf(b,n=14){const o=new Array(b.length).fill(0);let v=0;for(let i=0;i<b.length;i++){const pc=i?b[i-1].c:b[i].o;const tr=Math.max(b[i].h-b[i].l,Math.abs(b[i].h-pc),Math.abs(b[i].l-pc))||b[i].c*0.001;v=i<n?(v*i+tr)/(i+1):(v*(n-1)+tr)/n;o[i]=v}return o}
function rsiOf(c,n=14){const o=new Array(c.length).fill(null);let g=0,l=0;for(let i=1;i<c.length;i++){const d=c[i]-c[i-1],up=Math.max(d,0),dn=Math.max(-d,0);if(i<=n){g+=up/n;l+=dn/n;if(i===n)o[i]=l===0?100:100-100/(1+g/l)}else{g=(g*(n-1)+up)/n;l=(l*(n-1)+dn)/n;o[i]=l===0?100:100-100/(1+g/l)}}return o}
function zigzag(b,atr,mult){
  const P=[];const n=b.length;if(n<3)return P;let t=0,hiI=0,loI=0;
  for(let i=1;i<n;i++){const th=mult*atr[i];
    if(t!==-1){if(b[i].h>=b[hiI].h)hiI=i;if(b[hiI].h-b[i].l>th&&i>hiI){P.push({i:hiI,p:b[hiI].h,k:'H'});t=-1;loI=i;continue}}
    if(t!==1){if(b[i].l<=b[loI].l)loI=i;if(b[i].h-b[loI].l>th&&i>loI){P.push({i:loI,p:b[loI].l,k:'L'});t=1;hiI=i;continue}}
  }
  if(t===1)P.push({i:hiI,p:b[hiI].h,k:'H',tent:true});else if(t===-1)P.push({i:loI,p:b[loI].l,k:'L',tent:true});
  return P;
}
const COL={bull:'#26a69a',bear:'#ef5350',neu:'#f5a623',fib:'#9c6ade',gold:'#e8b730',gray:'#8a8f99'};
function fit(pts){const n=pts.length,mx=pts.reduce((s,p)=>s+p[0],0)/n,my=pts.reduce((s,p)=>s+p[1],0)/n;let a=0,d=0;for(const[x,y]of pts){a+=(x-mx)*(y-my);d+=(x-mx)**2}const m=d?a/d:0;return{m,at:x=>my+m*(x-mx)}}
function median(a){const s=a.filter(x=>isFinite(x)).sort((x,y)=>x-y);return s.length?s[s.length>>1]:0.02}
function fmt(p){return p>=1000?'$'+Math.round(p).toLocaleString('en-US'):'$'+(+p.toPrecision(4))}

function detect(b,on,opts){
  opts=opts||{};const hist=!!opts.hist;
  const n=b.length,last=n-1,R={markers:[],lines:[],levels:[],list:[],rsiLines:[]};if(n<30)return R;
  const c=b.map(x=>x.c),atr=atrOf(b),rsi=rsiOf(c),s50=sma(c,50),s200=sma(c,200);
  const P=zigzag(b,atr,2.2),real=P.filter(p=>!p.tent),A=atr[last],px=c[last];
  const items=[];
  const firstClose=(from,to,test)=>{for(let i=from;i<=Math.min(to,last);i++)if(test(i))return i;return -1};
  const reached=(from,tgt,dir)=>{for(let i=from;i<=last;i++){if(dir>0&&b[i].h>=tgt)return true;if(dir<0&&b[i].l<=tgt)return true}return false};
  const RECENT=15,FORM=60,CDL=2;
  // item: {i,name,dir,cat,status,act,scen:[{dir,trig,tgt,label}],lines,markers,levels,rsiLines,note}
  const mkItem=o=>Object.assign({lines:[],markers:[],levels:[],rsiLines:[],scen:[],note:''},o);
  // projection of a scenario from the last bar
  const proj=(it,len)=>{const L=Math.max(8,Math.round(len));for(const s of it.scen){if(s.tgt==null)continue;const col=s.dir>0?COL.bull:COL.bear;
    it.lines.push({pts:[[last,s.trig??px],[last+L,s.tgt]],col,w:2,dash:2});
    it.levels.push({price:s.tgt,col,title:(s.dir>0?'▲ ':'▼ ')+'target',dash:2});
    if(s.trig!=null&&Math.abs(s.trig-px)>0.05*A)it.levels.push({price:s.trig,col,title:(s.dir>0?'▲ ':'▼ ')+'trigger',dash:1})}};

  // 1 Double top / bottom
  if(on.dbl)for(let j=0;j+2<P.length;j++){
    const a=P[j],m=P[j+1],z=P[j+2];if(z.i-a.i<6)continue;const at=atr[z.i],w=z.i-a.i;
    for(const top of [true,false]){
      if(top?!(a.k==='H'&&Math.abs(z.p-a.p)<=0.7*at&&Math.min(a.p,z.p)-m.p>=2.2*at):!(a.k==='L'&&Math.abs(z.p-a.p)<=0.7*at&&m.p-Math.max(a.p,z.p)>=2.2*at))continue;
      const ex=top?Math.max(a.p,z.p):Math.min(a.p,z.p),d=top?-1:1,h=Math.abs(ex-m.p),tgt=m.p+d*h,lim=z.i+2*w;
      const brk=firstClose(z.i+1,lim,i=>top?c[i]<m.p:c[i]>m.p),inv=firstClose(z.i+1,lim,i=>top?c[i]>ex+0.3*at:c[i]<ex-0.3*at);
      const ok=brk>0&&(inv<0||brk<inv),forming=brk<0&&inv<0&&lim>=last;
      if(!ok&&!forming)continue;
      const name=top?'Double top':'Double bottom',col=top?COL.bear:COL.bull;
      let act,status;
      if(ok){const hit=reached(brk,tgt,d),fail=firstClose(brk+1,last,i=>top?c[i]>ex:c[i]<ex)>0;act=brk>=last-RECENT&&!hit&&!fail;status=hit?'target reached':fail?'failed':'confirmed '+(last-brk)+' bars ago'}
      else{act=z.i>=last-FORM;status='forming – waiting for neckline break'}
      const it=mkItem({i:ok?brk:z.i,name,dir:d,cat:'dbl',status,act,inv:ex,neck:m.p,h:w,note:'Neckline '+fmt(m.p)+' · invalid '+(top?'above ':'below ')+fmt(ex)});
      it.lines.push({pts:[[a.i,a.p],[m.i,m.p],[z.i,z.p]],col,w:2},{pts:[[m.i,m.p],[ok?brk:last,m.p]],col,w:1,dash:1});
      it.scen.push({dir:d,trig:ok?null:m.p,tgt});
      if(ok)it.markers.push({i:brk,pos:top?'aboveBar':'belowBar',shape:top?'arrowDown':'arrowUp',col,txt:top?'2-Top':'2-Bot'});
      items.push(it);
    }
  }
  // 2 Head & shoulders / inverse
  if(on.hs)for(let j=0;j+4<P.length;j++){
    const [s1,n1,h,n2,s2]=P.slice(j,j+5),at=atr[h.i],w=s2.i-s1.i;
    const neck=x=>n1.p+(n2.p-n1.p)*(x-n1.i)/((n2.i-n1.i)||1);
    for(const inv0 of [false,true]){
      const ok0=!inv0?(s1.k==='H'&&h.p-Math.max(s1.p,s2.p)>=0.8*at&&Math.abs(s1.p-s2.p)<=1.5*at&&Math.min(s1.p,s2.p)-Math.max(n1.p,n2.p)>=1.2*at)
                    :(s1.k==='L'&&Math.min(s1.p,s2.p)-h.p>=0.8*at&&Math.abs(s1.p-s2.p)<=1.5*at&&Math.min(n1.p,n2.p)-Math.max(s1.p,s2.p)>=1.2*at);
      if(!ok0)continue;
      const d=inv0?1:-1,col=inv0?COL.bull:COL.bear,ht=Math.abs(h.p-neck(h.i)),lim=s2.i+w;
      const brk=firstClose(s2.i+1,lim,i=>inv0?c[i]>neck(i):c[i]<neck(i)),bad=firstClose(s2.i+1,lim,i=>inv0?c[i]<h.p:c[i]>h.p);
      const ok=brk>0&&(bad<0||brk<bad),forming=brk<0&&bad<0&&lim>=last;
      if(!ok&&!forming)continue;
      const tgt=(ok?neck(brk):neck(last))+d*ht;
      let act,status;
      if(ok){const hit=reached(brk,tgt,d);act=brk>=last-RECENT&&!hit;status=hit?'target reached':'confirmed '+(last-brk)+' bars ago'}
      else{act=s2.i>=last-FORM;status='forming – waiting for neckline break'}
      const it=mkItem({i:ok?brk:s2.i,name:inv0?'Inverse head & shoulders':'Head & shoulders',dir:d,cat:'hs',status,act,inv:h.p,neck:neck(last),h:w*0.6,note:'Neckline ~'+fmt(neck(last))+' · invalid '+(inv0?'below ':'above ')+fmt(h.p)});
      it.lines.push({pts:[[s1.i,s1.p],[n1.i,n1.p],[h.i,h.p],[n2.i,n2.p],[s2.i,s2.p]],col,w:2},{pts:[[n1.i,n1.p],[ok?brk:last+8,neck(ok?brk:last+8)]],col,w:1,dash:1});
      it.scen.push({dir:d,trig:ok?null:neck(last),tgt});
      if(ok)it.markers.push({i:brk,pos:inv0?'belowBar':'aboveBar',shape:inv0?'arrowUp':'arrowDown',col,txt:inv0?'iH&S':'H&S'});
      items.push(it);
    }
  }
  // 3 Triangles, wedges, channels (5-pivot windows, tentative last pivot allowed)
  if(on.tri||on.wedge||on.chan){
    for(let j=0;j+4<P.length;){
      const w=P.slice(j,j+5),s=w[0].i,e=w[4].i,len=e-s,at=atr[e];let found=false;
      const H=w.filter(p=>p.k==='H').map(p=>[p.i,p.p]),L=w.filter(p=>p.k==='L').map(p=>[p.i,p.p]);
      if(len>=10){
        const U=fit(H),D=fit(L),g0=U.at(s)-D.at(s),g1=U.at(e)-D.at(e);
        let inside=g0>=2*at&&g1>0;
        for(let i=s;i<=e&&inside;i++)if(b[i].h>U.at(i)+0.5*atr[i]||b[i].l<D.at(i)-0.5*atr[i])inside=false;
        if(inside){
          const du=U.m*len/at,dd=D.m*len/at,conv=g1<0.75*g0,par=g1>0.8*g0&&g1<1.25*g0,fl=x=>Math.abs(x)<1.2;let k=null,dir=0,cat='tri';
          if(conv&&fl(du)&&dd>1.2){k='Ascending triangle';dir=1}
          else if(conv&&du<-1.2&&fl(dd)){k='Descending triangle';dir=-1}
          else if(conv&&du<-1.2&&dd>1.2){k='Symmetrical triangle';dir=0}
          else if(conv&&du>1.2&&dd>1.2){k='Rising wedge';dir=-1;cat='wedge'}
          else if(conv&&du<-1.2&&dd<-1.2){k='Falling wedge';dir=1;cat='wedge'}
          else if(par&&du>1.5&&dd>1.5){k='Rising channel';dir=1;cat='chan'}
          else if(par&&du<-1.5&&dd<-1.5){k='Falling channel';dir=-1;cat='chan'}
          if(k&&on[cat]){
            const lim=e+Math.max(5,Math.round(len*0.8));
            const up=firstClose(e+1,lim,i=>c[i]>U.at(i)+0.25*atr[i]),dn=firstClose(e+1,lim,i=>c[i]<D.at(i)-0.25*atr[i]);
            let brk=-1,bd=0;if(up>0&&(dn<0||up<dn)){brk=up;bd=1}else if(dn>0){brk=dn;bd=-1}
            const live=brk<0&&lim>=last;
            if(brk>0||live){
              const col=dir>0?COL.bull:dir<0?COL.bear:COL.neu;let it;
              if(brk>0){const tgt=bd>0?U.at(brk)+g0:D.at(brk)-g0,hit=reached(brk,tgt,bd);
                it=mkItem({i:brk,name:k,dir:bd,cat,inv:bd>0?D.at(last):U.at(last),neck:bd>0?U.at(last):D.at(last),h:len*0.5,act:brk>=last-RECENT&&!hit,status:hit?'target reached':(bd>0?'broke up ':'broke down ')+(last-brk)+' bars ago',note:''});
                it.lines.push({pts:[[s,U.at(s)],[brk,U.at(brk)]],col,w:2},{pts:[[s,D.at(s)],[brk,D.at(brk)]],col,w:2});
                it.markers.push({i:brk,pos:bd>0?'belowBar':'aboveBar',shape:bd>0?'arrowUp':'arrowDown',col:bd>0?COL.bull:COL.bear,txt:k.split(' ').map(x=>x[0].toUpperCase()).join('')});
                it.scen.push({dir:bd,trig:null,tgt});
              }else{
                const ext=last+Math.max(8,Math.round(len*0.4));
                it=mkItem({i:e,name:k,dir,cat,hi:U.at(last),lo:D.at(last),h:len*0.5,act:e>=last-FORM,status:'forming – price inside the pattern',note:'Upper '+fmt(U.at(last))+' · lower '+fmt(D.at(last))+(dir?' · usual break '+(dir>0?'up':'down'):'')});
                it.lines.push({pts:[[s,U.at(s)],[last,U.at(last)],[ext,U.at(ext)]],col,w:2},{pts:[[s,D.at(s)],[last,D.at(last)],[ext,D.at(ext)]],col,w:2});
                it.scen.push({dir:1,trig:U.at(last),tgt:U.at(last)+g0},{dir:-1,trig:D.at(last),tgt:D.at(last)-g0});

              }
              items.push(it);found=true;
            }
          }
        }
      }
      j+=found?4:1;
    }
  }
  // 4 Support & resistance nearest to the current price
  if(on.sr&&real.length>3){
    const rel=Math.max(0.006,1.1*median(atr.slice(-200).map((a,k)=>a/c[n-Math.min(200,n)+k])));
    const pts=real.map(p=>({p:p.p,i:p.i})).sort((x,y)=>x.p-y.p),cl=[];
    for(const p of pts){const g=cl[cl.length-1];if(g&&p.p<=g.lo*(1+rel)){g.m.push(p);g.lo=Math.min(g.lo,p.p)}else cl.push({lo:p.p,m:[p]})}
    const lv=cl.filter(g=>g.m.length>=2).map(g=>({pr:g.m.reduce((s,x)=>s+x.p,0)/g.m.length,t:g.m.length}));
    const up=lv.filter(x=>x.pr>px).sort((x,y)=>x.pr-y.pr).slice(0,2),dn=lv.filter(x=>x.pr<=px).sort((x,y)=>y.pr-x.pr).slice(0,2);
    const it=mkItem({i:last,name:'Support & resistance',dir:0,cat:'sr',act:true,status:'nearest levels',lv:{r:up.map(x=>x.pr),s:dn.map(x=>x.pr),rt:up[0]?up[0].t:0,st:dn[0]?dn[0].t:0},h:20,
      note:(up[0]?'R '+fmt(up[0].pr)+' ('+up[0].t+'×)':'no resistance above')+' · '+(dn[0]?'S '+fmt(dn[0].pr)+' ('+dn[0].t+'×)':'no support below')});
    for(const x of up)it.levels.push({price:x.pr,col:COL.bear,title:'R ×'+x.t});
    for(const x of dn)it.levels.push({price:x.pr,col:COL.bull,title:'S ×'+x.t});
    items.push(it);
  }
  // 5 Fibonacci of the latest major swing
  if(on.fib&&P.length>2){
    let best=null;for(let j=Math.max(0,P.length-8);j+1<P.length;j++){const a=P[j],z=P[j+1];const d=Math.abs(z.p-a.p);if(!best||d>best.d)best={a,z,d}}
    if(best){const {a,z}=best,up=z.p>a.p,it=mkItem({i:z.i,name:'Fibonacci retracement',dir:0,cat:'fib',act:true,status:up?'of the last up-swing':'of the last down-swing',note:fmt(a.p)+' → '+fmt(z.p)});
      [0,.236,.382,.5,.618,.786,1].forEach(f=>it.levels.push({price:z.p-(z.p-a.p)*f,col:COL.fib,title:'Fib '+f,dash:2}));items.push(it)}
  }
  // 6 Golden / death cross (most recent one, active if recent) + current MA regime
  if(on.cross){let lastX=null;
    for(let i=1;i<n;i++){if(s200[i-1]==null)continue;const d0=s50[i-1]-s200[i-1],d1=s50[i]-s200[i];
      if(d0<=0&&d1>0||d0>=0&&d1<0){const g=d1>0;const it=mkItem({i,name:g?'Golden cross':'Death cross',dir:g?1:-1,cat:'cross',act:false,status:(g?'MA50 crossed above MA200 ':'MA50 crossed below MA200 ')+(last-i)+' bars ago'});
        it.markers.push({i,pos:g?'belowBar':'aboveBar',shape:'circle',col:g?COL.gold:COL.gray,txt:g?'Golden ✕':'Death ✕'});items.push(it);lastX=it}}
    if(lastX&&lastX.i>=last-30)lastX.act=true;
    if(s200[last]!=null){const ab=px>s200[last];items.push(mkItem({i:last,name:ab?'Above MA200':'Below MA200',dir:ab?1:-1,cat:'cross',act:true,status:'price vs 200-bar average',note:'MA200 '+fmt(s200[last])+' · MA50 '+fmt(s50[last])}))}}
  // 7 RSI divergence (latest pivots; tentative pivot = unconfirmed)
  if(on.div){for(const kind of ['L','H']){const pv=P.filter(p=>p.k===kind);
    for(let j=1;j<pv.length;j++){const a=pv[j-1],z=pv[j];if(z.i-a.i>80||rsi[a.i]==null||rsi[z.i]==null)continue;
      const bull=kind==='L'&&z.p<a.p&&rsi[z.i]>rsi[a.i]+3&&rsi[a.i]<45,bear=kind==='H'&&z.p>a.p&&rsi[z.i]<rsi[a.i]-3&&rsi[a.i]>55;
      if(!bull&&!bear)continue;const col=bull?COL.bull:COL.bear;
      const it=mkItem({i:z.i,name:bull?'Bullish RSI divergence':'Bearish RSI divergence',dir:bull?1:-1,cat:'div',act:z.i>=last-RECENT,
        status:(z.tent?'unconfirmed – swing still running':(bull?'lower low, higher RSI':'higher high, lower RSI'))+' · '+(last-z.i)+' bars ago',note:'RSI '+rsi[a.i].toFixed(0)+' → '+rsi[z.i].toFixed(0)});
      it.lines.push({pts:[[a.i,a.p],[z.i,z.p]],col,w:2,dash:2});it.rsiLines.push({pts:[[a.i,rsi[a.i]],[z.i,rsi[z.i]]],col});
      it.markers.push({i:z.i,pos:bull?'belowBar':'aboveBar',shape:bull?'arrowUp':'arrowDown',col,txt:bull?'Bull div':'Bear div'});items.push(it)}}}
  // 8-10 Candlesticks (active = last 3 bars)
  const body=i=>Math.abs(b[i].c-b[i].o),dnT=i=>i>=6&&c[i-1]<c[i-6],upT=i=>i>=6&&c[i-1]>c[i-6];
  const cd=(i,name,dir,cat,txt)=>{const it=mkItem({i,name,dir,cat,act:i>=last-CDL,status:i===last?'current candle – not closed yet':(last-i)+' bar'+(last-i>1?'s':'')+' ago',note:''});
    it.markers.push({i,pos:dir>0?'belowBar':'aboveBar',shape:dir>0?'arrowUp':'arrowDown',col:dir>0?COL.bull:COL.bear,txt,cdl:1});items.push(it)};
  for(let i=hist?6:Math.max(6,last-CDL);i<n;i++){
    if(b[i].s||b[i-1].s||b[i-2].s)continue;const x=b[i],p=b[i-1],r=x.h-x.l,at=atr[i],bd=body(i);
    if(on.eng){
      if(p.c<p.o&&x.c>x.o&&x.o<=p.c&&x.c>=p.o&&bd>=1.1*body(i-1)&&bd>=0.5*at&&dnT(i))cd(i,'Bullish engulfing',1,'eng','Engulf');
      if(p.c>p.o&&x.c<x.o&&x.o>=p.c&&x.c<=p.o&&bd>=1.1*body(i-1)&&bd>=0.5*at&&upT(i))cd(i,'Bearish engulfing',-1,'eng','Engulf');
    }
    if(on.ham&&r>=0.8*at){const lw=Math.min(x.o,x.c)-x.l,uw=x.h-Math.max(x.o,x.c);
      if(bd<=0.35*r&&lw>=2*bd&&lw>=0.55*r&&uw<=0.2*r&&dnT(i))cd(i,'Hammer',1,'ham','Hammer');
      if(bd<=0.35*r&&uw>=2*bd&&uw>=0.55*r&&lw<=0.2*r&&upT(i))cd(i,'Shooting star',-1,'ham','Shooting star')}
    if(on.star&&i>=8){const a=b[i-2],b1=body(i-2),b2=body(i-1);
      if(a.c<a.o&&b1>=0.7*at&&b2<=0.4*b1&&x.c>x.o&&bd>=0.4*at&&x.c>(a.o+a.c)/2&&c[i-3]<c[i-8])cd(i,'Morning star',1,'star','M-Star');
      if(a.c>a.o&&b1>=0.7*at&&b2<=0.4*b1&&x.c<x.o&&bd>=0.4*at&&x.c<(a.o+a.c)/2&&c[i-3]>c[i-8])cd(i,'Evening star',-1,'star','E-Star')}
  }
  // cap targets, hide patterns whose trigger is far from price, then project
  const cap=opts.cap||0.6;
  for(const it of items){
    for(const sc of it.scen){if(sc.trig!=null&&Math.abs(sc.trig/px-1)>0.5)it.act=false;
      if(sc.tgt!=null){const lo=px*(1-cap*0.85),hi=px*(1+cap);if(sc.tgt>hi){sc.tgt=hi;sc.capped=1}if(sc.tgt<lo){sc.tgt=lo;sc.capped=1}}}
    if(it.act&&it.scen.length)proj(it,it.h||15);
  }
  const keep=items.filter(it=>it.act||hist);
  for(const it of keep){R.lines.push(...it.lines.filter(l=>hist||true));R.markers.push(...it.markers);R.levels.push(...it.levels);R.rsiLines.push(...it.rsiLines)}
  R.list=keep.map(it=>({i:it.i,name:it.name,dir:it.dir,cat:it.cat,status:it.status,note:it.note,act:it.act,scen:it.scen,inv:it.inv,neck:it.neck,hi:it.hi,lo:it.lo,lv:it.lv,h:Math.min(70,Math.max(8,Math.round(it.h||15)))})).sort((x,y)=>(y.act-x.act)||(y.i-x.i));
  return R;
}
window.BTCPatterns={detect,zigzag,sma,rsiOf,atrOf,fmt};
})();
