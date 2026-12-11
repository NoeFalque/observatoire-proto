function draw(){
 // largeur réelle du conteneur (pleine largeur ou moitié de card côte à côte) : textes à taille constante
 const sw=svg.getBoundingClientRect().width,W=sw>0?Math.round(sw):1320,H=W<900?400:470;svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const D=ALL.slice(i0,i1+1),n=D.length,L=64,R=8,T=8,AX=34,base=H-AX,lim=80,pb=46;
 const zoom=n<=6;
 const P=D.map(d=>d['parc_'+unit]),F=D.map(d=>d['fa_'+unit]),I=D.map(d=>d['in_'+unit]);
 const FL=D.map((_,i)=>G(i0+i)||{ok:0,ab:0});
 const showP=vis('parc'),showF=vis('fa'),cols=showP||showF;
 document.getElementById('yt').textContent=unit==='mw'?'Puissance (MW)':'Nombre d’installations';
 const slot=(W-L-R)/n,cw=Math.min(64,slot*.5),X=i=>L+slot*i+slot/2;
 const fl=[];for(let i=1;i<n;i++)fl.push(I[i],FL[i].ab,FL[i].ok);fl.push(I[0]);
 const vmax=Math.max(...fl),rad=v=>Math.max(4,Math.min(18,18*Math.sqrt(v/vmax)));
 let s=`<defs><linearGradient id="gR" x1="0" x2="1"><stop offset="0" stop-color="#1423dc"/><stop offset="1" stop-color="#4bc3c3"/></linearGradient><filter id="sh" x="-50%" y="-20%" width="200%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#aeb1b7" flood-opacity=".5"/></filter></defs>`;
 s+=`<rect id="hbg" x="0" y="${T}" width="0" height="${base-T}" fill="none" rx="6"/>`;
 const links=[],dots=[],labs=[];
 const q=i=>ql(D[i].q);
 const addDot=(o)=>{dots.push(o);if(zoom&&vis(o.s))labs.push({x:o.x,y:o.down?o.y+o.r+13:o.y-o.r-5,v:o.lab})};
 // tige montante/descendante entre un bord vertical (x, y1..y2) et un point (ox,oy)
 const stem=(x,y1,y2,ox,oy)=>{const mx=(x+ox)/2;return `M${x},${y1}C${mx},${y1} ${ox},${(y1+oy)/2} ${ox},${oy}C${ox},${(y2+oy)/2} ${mx},${y2} ${x},${y2}Z`};
 let Y,ticks=[],cut=0;
 if(cols){
  const p=P.map(v=>showP?v:0),f=F.map(v=>showF?v:0),tot=p.map((v,i)=>v+f[i]);
  const maxTop=Math.max(...tot);
  const topPad=T+lim+52;
  if(showP){const step0=nice((maxTop-Math.min(...P))/3);cut=Math.floor(Math.min(...P)/step0)*step0;}
  const lo=cut?pb:0,k=(base-lo-topPad)/(maxTop-cut);
  Y=v=>cut&&v<=cut? base-pb*(v/cut) : base-lo-(v-cut)*k;
  const step=nice((maxTop-cut)/3);
  ticks.push(0);for(let v=cut?cut:step;Y(v)>=T+14;v+=step)ticks.push(v);
  if(showF){const xt=X(0)-cw/2,w=slot-cw,fT0=Y(tot[0]),ox3=xt-w*.28,oy3=fT0-lim;
   links.push({s:'in',d:stem(xt,fT0,fT0+I[0]*k,ox3,oy3),f:C.in,o:1,g:'in0'});
   addDot({ci:0,s:'in',r:rad(I[0]),x:ox3,y:oy3,c:C.in,stroke:'#5a7b1e',t:ttable(i0,['in']),g:'in0',lab:'+'+sp(I[0])});}
  for(let i=1;i<n;i++){
   const a=i-1,xs=X(a)+cw/2,xt=X(i)-cw/2,w=xt-xs,{ok,ab}=FL[i],j=i0+i;
   if(showP)links.push({s:'parc',d:band(xs,Y(p[a]),base,xt,base-(base-Y(p[a])),base),f:C.parc,o:.2});
   if(showF){
    const fTa=Y(tot[a]),fTi=Y(tot[i]);let y=fTa;
    const ox=xs+w*.28,oy=fTa-lim;
    links.push({s:'ab',d:stem(xs,y,y+ab*k,ox,oy),f:C.ab,o:1,g:'ab'+i});
    addDot({ci:a,s:'ab',r:rad(ab),x:ox,y:oy,c:C.ab,t:ttable(j,['ab'],'Estimation : sorties publiées − raccordés'),g:'ab'+i,lab:ab>=.5?'−'+sp(ab):'0'});y+=ab*k;
    if(!showP){const ox2=xs+w*.5,oy2=fTa-lim+24;links.push({s:'ok',d:stem(xs,y,y+ok*k,ox2,oy2),f:C.ok,o:1,g:'ok'+i});
     addDot({ci:a,s:'ok',r:rad(ok),x:ox2,y:oy2,c:C.ok,t:ttable(j,['ok'],'Estimation : hausse du parc raccordé'),g:'ok'+i,lab:'+'+sp(ok)});y+=ok*k;}
    const remOut=Math.max(0,F[a]-(ok+ab)),remIn=Math.max(0,F[i]-I[i]);
    links.push({s:'fa',d:band(xs,y,y+remOut*k,xt,fTi+I[i]*k,fTi+I[i]*k+remIn*k),f:C.fa,o:.2});y+=remOut*k;
    if(showP){const yR=Y(p[i]);links.push({s:'ok',d:band(xs,y,y+ok*k,xt,yR,yR+ok*k),f:'url(#gR)',o:1,g:'okb'+i,okb:{a,i,xs,xt,t:ttable(j,['ok'],'Estimation : hausse du parc raccordé')}});if(zoom&&vis('ok'))labs.push({pill:1,x:(xs+xt)/2,y:(y+yR)/2+ok*k/2+22,v:'+'+sp(ok)});}
    const ox3=xt-w*.28,oy3=fTi-lim;
    links.push({s:'in',d:stem(xt,fTi,fTi+I[i]*k,ox3,oy3),f:C.in,o:1,g:'in'+i});
    addDot({ci:i,s:'in',r:rad(I[i]),x:ox3,y:oy3,c:C.in,stroke:'#5a7b1e',t:ttable(j,['in']),g:'in'+i,lab:'+'+sp(I[i])});
   }else{ // parc seul : les raccordés arrivent d'en haut dans le parc
    const yR=Y(p[i]),ox3=xt-w*.28,oy3=yR-lim;
    links.push({s:'ok',d:stem(xt,yR,yR+ok*k,ox3,oy3),f:C.ok,o:1,g:'ok'+i});
    addDot({ci:i,s:'ok',r:rad(ok),x:ox3,y:oy3,c:C.ok,t:ttable(j,['ok'],'Estimation : hausse du parc raccordé'),g:'ok'+i,lab:'+'+sp(ok)});
   }
  }
 }else{ // pas de colonnes : entrées et sorties s'enchaînent sur un nœud par trimestre
  const nodes=D.map((_,i)=>{const o=i<n-1?FL[i+1]:{ok:0,ab:0};return {in:vis('in')?I[i]:0,ab:vis('ab')?o.ab:0,ok:vis('ok')?o.ok:0}});
  const mx=Math.max(...nodes.map(d=>Math.max(d.in,d.ab+d.ok)))||1;
  const avail=base-T-2*lim-110,k=avail/mx,ym=(T+base)/2;
  nodes.forEach((d,i)=>{const h=Math.max(d.in,d.ab+d.ok)*k,top=ym-h/2,x=X(i),w=slot-8,j=i0+i;
   s+=`<rect x="${x-2}" y="${top}" width="4" height="${Math.max(h,2)}" rx="2" fill="#dadcfc"/>`;
   if(d.in){const ox=x-w*.3,oy=top-lim;links.push({s:'in',d:stem(x-2,top,top+d.in*k,ox,oy),f:C.in,o:1,g:'in'+i});
    addDot({ci:-1,s:'in',r:rad(I[i]),x:ox,y:oy,c:C.in,stroke:'#5a7b1e',t:ttable(j,['in']),g:'in'+i,lab:'+'+sp(I[i])});}
   if(i<n-1){const o=FL[i+1],jj=i0+i+1;
    if(d.ab){const ox=x+w*.3,oy=top-lim;links.push({s:'ab',d:stem(x+2,top,top+d.ab*k,ox,oy),f:C.ab,o:1,g:'ab'+(i+1)});
     addDot({ci:-1,s:'ab',r:rad(o.ab),x:ox,y:oy,c:C.ab,t:ttable(jj,['ab'],'Estimation : sorties publiées − raccordés'),g:'ab'+(i+1),lab:o.ab>=.5?'−'+sp(o.ab):'0'});}
    if(d.ok){const yb=top+h,ox=x+w*.3,oy=yb+lim;links.push({s:'ok',d:stem(x+2,yb-d.ok*k,yb,ox,oy),f:C.ok,o:1,g:'ok'+(i+1)});
     addDot({ci:-1,s:'ok',r:rad(o.ok),x:ox,y:oy,c:C.ok,down:1,t:ttable(jj,['ok'],'Estimation : hausse du parc raccordé'),g:'ok'+(i+1),lab:'+'+sp(o.ok)});}
   }});
 }
 // grille et axe Y
 let g='';
 if(cols){ticks.forEach(v=>{const y=Y(v);g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="${C.grid}"/><text x="${L-8}" y="${y+4}" text-anchor="end" font-size="11" fill="${C.ax}">${sp(v)}</text>`});
  if(cut){const yb=base-pb/2;g+=`<path d="M${L-14},${yb+4} l8,-8 M${L-10},${yb+8} l8,-8" stroke="${C.ax}" stroke-width="1.2"/>`;}}
 else g+=`<line x1="${L}" x2="${W-R}" y1="${base}" y2="${base}" stroke="${C.grid}"/>`;
 s=g+s;
 s+=links.filter(l=>vis(l.s)).map(l=>`<path class="lk" ${l.g?`data-g="${l.g}"`:''} ${l.okb?`data-okb="${l.g}"`:''} d="${l.d}" fill="${l.f}" fill-opacity="${l.o}"/>`).join('');
 const every=Math.ceil(n/Math.max(2,Math.floor((W-L)/110))),lab=i=>i===n-1||(i%every===0&&n-1-i>=every);
 if(cols)D.forEach((d,i)=>{const x=X(i)-cw/2,yP=showP?Y(P[i]):base,yT=Y((showP?P[i]:0)+(showF?F[i]:0)),r=Math.min(6,cw/4);
  const top=`M${x},${yT+r}Q${x},${yT} ${x+r},${yT}L${x+cw-r},${yT}Q${x+cw},${yT} ${x+cw},${yT+r}`;
  s+=`<g class="col" data-i="${i}"><path class="ol" d="M${x},${base}L${x},${yT+r}Q${x},${yT} ${x+r},${yT}L${x+cw-r},${yT}Q${x+cw},${yT} ${x+cw},${yT+r}L${x+cw},${base}" fill="#fff" stroke="#fff" stroke-width="6" filter="url(#sh)"/>`;
  if(showF)s+=`<path d="${top}L${x+cw},${yP}L${x},${yP}Z" fill="${C.fa}"/>`;
  if(showP)s+=showF?`<rect x="${x}" y="${yP}" width="${cw}" height="${base-yP}" fill="${C.parc}"/>`:`<path d="${top}L${x+cw},${base}L${x},${base}Z" fill="${C.parc}"/>`;
  s+=`</g>`;
  if(lab(i))s+=pill(X(i),yT-24,sp(showP?P[i]:F[i]));
});
 D.forEach((d,i)=>{if(lab(i))s+=`<text x="${X(i)}" y="${base+20}" text-anchor="middle" font-size="12" font-weight="600" fill="${C.ax}">${q(i)}</text>`});
 if(cols&&cut){const yb=base-pb/2;D.forEach((_,i)=>{const x=X(i)-cw/2-1,w=cw+2;s+=`<path d="M${x},${yb+3} L${x+w},${yb-9} L${x+w},${yb-3} L${x},${yb+9}Z" fill="#fff"/>`});}
 const vd=dots.map((d,k)=>({...d,k})).filter(d=>vis(d.s));
 s+=vd.map(d=>`<circle class="dot" data-g="${d.g}" cx="${d.x}" cy="${d.y}" r="${d.r}" fill="${d.c}"/>`).join('');
 s+=labs.map(l=>l.pill?pill(l.x,l.y,l.v):`<text x="${l.x}" y="${l.y}" text-anchor="middle" font-size="11" font-weight="400" fill="#3b3c45" paint-order="stroke" stroke="#fff" stroke-width="3">${l.v}</text>`).join('');
 vd.sort((a,b)=>a.x-b.x).forEach((d,m)=>{const x0=m===0?L:(vd[m-1].x+d.x)/2,x1=m===vd.length-1?W-R:(d.x+vd[m+1].x)/2;d.x0=x0;d.x1=x1;
  s+=`<rect class="hz" data-m="${m}" x="${x0}" y="${T}" width="${x1-x0}" height="${base-T}" fill="transparent"/>`;});
 if(cols&&!vd.length)s+=`<rect class="hz" data-m="-1" x="${L}" y="${T}" width="${W-L-R}" height="${base-T}" fill="transparent"/>`;
 svg.innerHTML=s;
 svg.querySelectorAll('.pill').forEach(g=>{const t=g.querySelector('text'),r=g.querySelector('rect');const bb=t.getBBox();const w=bb.width+12,h=29,x=+g.dataset.x,y=+g.dataset.y;
  r.setAttribute('x',x-w/2);r.setAttribute('y',y-h/2);r.setAttribute('width',w);r.setAttribute('height',h);t.setAttribute('x',x-bb.width/2);t.setAttribute('y',y+5.5);});
 const show=(e,h)=>{if(!h)return;tip.innerHTML=h;tip.style.display='block';const w=tip.offsetWidth,hh=tip.offsetHeight;let x=e.clientX+14,y=e.clientY+14;if(x+w>innerWidth-8)x=e.clientX-14-w;if(y+hh>innerHeight-8)y=e.clientY-14-hh;tip.style.left=x+'px';tip.style.top=y+'px'};
 const hbg=svg.querySelector('#hbg');
 const reset=()=>{svg.querySelectorAll('.col').forEach(c=>c.classList.remove('muted','hov'));svg.classList.remove('dim');svg.querySelectorAll('.hl').forEach(n=>n.classList.remove('hl'));hbg.setAttribute('fill','none')};
 const colState=(hov,keep)=>svg.querySelectorAll('.col').forEach(c=>{const i=+c.dataset.i;c.classList.toggle('hov',i===hov);c.classList.toggle('muted',i!==hov&&i!==keep)});
 const toSvg=e=>{const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(svg.getScreenCTM().inverse())};
 const colAt=(x,y)=>!cols?-1:D.findIndex((_,i)=>x>=X(i)-cw/2&&x<=X(i)+cw/2&&y>=Y((showP?P[i]:0)+(showF?F[i]:0))&&y<=base);
 const colKeys=[showF&&'fa',showP&&'parc'].filter(Boolean);
 svg.querySelectorAll('.hz').forEach(z=>{const m=+z.dataset.m,d=vd[m];
  z.onmousemove=e=>{const p=toSvg(e),ci=colAt(p.x,p.y);reset();
   if(ci>=0){colState(ci,-1);show(e,ttable(i0+ci,colKeys));return;}
   let okp=null;if(showP&&showF&&vis('ok'))for(const l of links){if(!l.okb)continue;const o=l.okb;if(p.x>=o.xs&&p.x<=o.xt){const yA=Y((showP?P[o.a]:0)+F[o.a]),yI=Y((showP?P[o.i]:0)+F[o.i]),yl=yA+(yI-yA)*(p.x-o.xs)/(o.xt-o.xs);if(p.y>yl&&p.y<=base)okp=svg.querySelector(`[data-okb="${l.g}"]`);}}
   if(okp){const o=links.find(l=>l.g===okp.dataset.okb).okb;svg.querySelectorAll('.col').forEach(c=>{const i=+c.dataset.i;c.classList.toggle('muted',i!==o.a&&i!==o.i)});
    svg.classList.add('dim');okp.classList.add('hl');hbg.setAttribute('x',o.xs+2);hbg.setAttribute('width',o.xt-o.xs-4);show(e,o.t);return;}
   if(!d){tip.style.display='none';return;}
   if(cols)colState(-1,d.ci);svg.classList.add('dim');svg.querySelectorAll(`[data-g="${d.g}"]`).forEach(x=>x.classList.add('hl'));
   hbg.setAttribute('x',d.x0+2);hbg.setAttribute('width',d.x1-d.x0-4);show(e,d.t)};
  z.onmouseleave=()=>{reset();tip.style.display='none'}});
 drawSlider();
 kf();
}
