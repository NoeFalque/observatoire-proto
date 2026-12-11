(async()=>{
/* ---------- données (fichiers de l’artefact) ---------- */
const [CUBE,GEO,PL]=await Promise.all(['data/cube_dep.json','data/geo.json','data/places.json'].map(u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json()})));
const Q=CUBE.q,NQ=Q.length;
const FIL=[['pv','Photovoltaïque','#ffc328'],['eo','Éolien','#96cd32'],['hy','Hydraulique','#2382d2'],['bi','Bioénergies','#41a57d'],['co','Cogénération','#1d4938'],['st','Stockage','#eeb4e1'],['au','Autres','#aeb1b7']];
const INJ=[['t','Injection totale'],['s','Injection du surplus'],['a','Autoconsommation sans injection']];
const TRL=['Moins de 36 kVA','36 à 100 kVA','100 à 250 kVA','Plus de 250 kVA'];
const M={parc:6,fa:8,in:10,out:12},INJK=['t','s','a'];
const ST={synthese:{unit:'mw',fil:null,inj:null,tr:null,sto:null},installations:{ms:'parc',unit:'mw',fil:null,inj:null,tr:null,sto:null,view:'hist',sel:new Set(),a:0,b:NQ-1,rep:'evo',mq:NQ-1},projets:{st:'fa',unit:'mw',fil:null,inj:null,tr:null,sto:null,view:'hist',sel:new Set(),a:0,b:NQ-1,rep:'evo',mq:NQ-1}};
// ligne du cube : [trimestre, département, filière, modalité, tranche, stockage (0 oui / 1 non / 2 n.d.), parc MW, parc nb, attente MW, attente nb, entrées MW, entrées nb, sorties MW, sorties nb]
// dimension représentée sur le graphique (séries) : son select est masqué et son filtre ignoré
const DIMV={hist:'fil',power:'tr',inj:'inj',sto:'sto'};
const pass=(r,s)=>{const d=DIMV[s.view];return !(d!=='fil'&&s.fil&&!s.fil.has(String(r[2])))&&!(d!=='inj'&&s.inj&&!s.inj.has(INJK[r[3]]))&&(d==='tr'||!s.tr||s.tr.has(String(r[4])))&&(d==='sto'||!s.sto||(r[5]===0&&s.sto.has('o'))||(r[5]===1&&s.sto.has('n')))};
// agrégat : m = clé de mesure, by = null | 1 (filière) | 2 (modalité) | 3 (tranche)
function agg(s,m,by){const n=by===1?7:by===2?3:by===3?4:by===4?3:1,o=Q.map(()=>new Array(n).fill(0)),c=M[m]+(s.unit==='mw'?0:1);
 for(const r of ROWS){if(!pass(r,s))continue;o[r[0]][by?r[by+1]:0]+=r[c];}return o}
/* ---------- territoires ---------- */
const DEPI={},REGD={};CUBE.dep.forEach((c,i)=>{DEPI[c]=i;(REGD[CUBE.reg[i]]=REGD[CUBE.reg[i]]||[]).push(i)});
const NOM={reg:Object.fromEntries(PL.reg),dep:Object.fromEntries(PL.dep.map(d=>[d[0],d[1]]))},DEPREG=Object.fromEntries(PL.dep.map(d=>[d[0],d[2]]));
const AV=['dep','reg','fr'],MAILLE={fr:'France',reg:'Région',dep:'Département',epci:'EPCI',com:'Commune'};
const FR={t:'fr',code:'FR',nom:'France'},tk=t=>t.t+':'+t.code;
const avail=t=>t.t==='fr'||(t.t==='reg'&&!!REGD[t.code])||(t.t==='dep'&&DEPI[t.code]!=null);
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(_){return null}};
let TERR=store('obs.territoire')||FR,RECENTS=(store('obs.recents')||[]).slice(0,3),ROWS=CUBE.r;
const setRows=()=>{if(!avail(TERR)){ROWS=[];return}const ix=TERR.t==='dep'?new Set([DEPI[TERR.code]]):TERR.t==='reg'?new Set(REGD[TERR.code]):null;ROWS=ix?CUBE.r.filter(r=>ix.has(r[1])):CUBE.r};
/* ---------- état dans l'URL : ?terr=…&view=…&fil=…#onglet ----------
   L'onglet de page reste dans le hash ; la requête décrit l'onglet affiché (territoire, onglet graphique, filtres, période, zoom).
   Valeurs par défaut omises ; URL réécrite (replaceState) à chaque interaction, sans entrée d'historique. */
const FILC=FIL.map(f=>f[0]),DEF=Object.fromEntries(Object.entries(ST).map(([k,o])=>[k,{...o}]));
const ENUM={unit:['mw','nb'],ms:['parc','new'],st:['fa','in','ok','ab'],view:['hist','power','inj','sto','es'],rep:['evo','map','stk','flux']},
 SETS={fil:FILC,inj:INJK,tr:['0','1','2','3'],sto:['o','n']};
const qi=x=>{const i=Q.indexOf(x);return i<0?null:i};
const curTab=()=>{const t=(location.hash||'#synthese').slice(1);return ST[t]?t:'synthese'};
function urlParams(tab){const o=ST[tab],d=DEF[tab],p=new URLSearchParams();
 if(TERR.t!=='fr')p.set('terr',TERR.t+':'+TERR.code);
 for(const k in ENUM)if(k in o&&o[k]!==d[k])p.set(k,o[k]);
 for(const k in SETS)if(o[k]&&o[k].size)p.set(k,[...o[k]].map(v=>k==='fil'?FILC[v]:v).join(','));
 if(o.sel&&o.sel.size)p.set('sel',[...o.sel].join(','));
 if('a' in o&&(o.a!==d.a||o.b!==d.b))p.set('per',Q[o.a]+'_'+Q[o.b]);
 if('mq' in o&&o.mq!==d.mq)p.set('trim',Q[o.mq]);
 if(o.xb!=null&&!(o.xb===NQ-1&&o.xa===Math.max(0,NQ-3)))p.set('zoom',Q[o.xa]+'_'+Q[o.xb]);
 if(o.fk&&o.fk!=='all')p.set('flux',o.fk);
 return p}
const syncURL=()=>{const tab=curTab(),q=urlParams(tab).toString().replace(/%2C/g,',').replace(/%3A/g,':'),u=location.pathname+(q?'?'+q:'')+'#'+tab;
 if(u!==location.pathname+location.search+location.hash)history.replaceState(null,'',u)};
(function readURL(){const p=new URLSearchParams(location.search),tab=curTab(),o=ST[tab];
 const t=p.get('terr');if(t){const[tt,c]=t.split(':'),nom=tt==='reg'?NOM.reg[c]:tt==='dep'?NOM.dep[c]:null,x=nom?{t:tt,code:c,nom}:tt==='fr'?FR:null;
  if(x&&avail(x)){TERR=x;store('obs.territoire',TERR)}}
 for(const k in ENUM){const v=p.get(k);if(v&&k in o&&ENUM[k].includes(v))o[k]=v}
 for(const k in SETS){const v=p.get(k);if(!v||!(k in o))continue;const l=v.split(',').filter(x=>SETS[k].includes(x)).map(x=>k==='fil'?String(FILC.indexOf(x)):x);if(l.length)o[k]=new Set(l)}
 if(p.get('sel')&&o.sel)o.sel=new Set(p.get('sel').split(','));
 const rg=(k,fa,fb)=>{const v=p.get(k);if(!v)return;const[a,b]=v.split('_').map(qi);if(a!=null&&b!=null&&a<=b){o[fa]=a;o[fb]=b}};
 if('a' in o)rg('per','a','b');rg('zoom','xa','xb');
 const tm=qi(p.get('trim'));if(tm!=null&&'mq' in o)o.mq=tm;
 if(p.get('flux'))o.fk=p.get('flux')})();
setRows();
// branche du territoire : France › Région › Département › (EPCI | Commune)
function chain(t){const c=[FR];if(t.t==='fr')return c;const dep=t.t==='dep'?t.code:t.dep,reg=t.t==='reg'?t.code:DEPREG[dep];
 if(reg)c.push({t:'reg',code:reg,nom:NOM.reg[reg]});if(dep)c.push({t:'dep',code:dep,nom:NOM.dep[dep]});if(t.t==='epci'||t.t==='com')c.push(t);return c}
// maille supérieure disponible (graphique indisponible)
const upper=t=>{const c=chain(t).filter(avail);return c[c.length-1]};
window.sp=v=>{const a=Math.round(Math.abs(v));return (v<-0.5?'−':'')+String(a).replace(/\B(?=(\d{3})+(?!\d))/g,' ')};
const pct=(v,d=1)=>v.toFixed(d).replace('.',',')+' %';
window.ql=q=>q.replace(/(\d{4})-T(\d)/,'T$2 $1');

window.showTip=(e,h)=>{if(!h)return;const tip=document.getElementById('tip');tip.innerHTML=h;tip.style.display='block';const w=tip.offsetWidth,hh=tip.offsetHeight;let x=e.clientX+14,y=e.clientY+14;if(x+w>innerWidth-8)x=e.clientX-14-w;if(y+hh>innerHeight-8)y=e.clientY-14-hh;tip.style.left=x+'px';tip.style.top=y+'px'};
window.hideTip=()=>document.getElementById('tip').style.display='none';
const closeCtip=()=>{const c=document.getElementById('ctip');if(c)c.hidden=true};document.addEventListener('click',e=>{if(!e.target.closest('#ctip'))closeCtip()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeCtip()});addEventListener('scroll',closeCtip,{passive:true});
const toast=m=>{const t=document.getElementById('toast');t.textContent=m;t.style.display='block';clearTimeout(t._t);t._t=setTimeout(()=>t.style.display='none',2200)};
const evoTxt=(a,b)=>{if(b==null||!b||a==null)return '–';const e=(a-b)/Math.abs(b)*100;return (e>0.05?'+':e<-0.05?'−':'')+Math.abs(e).toFixed(1).replace('.',',')+' %'};
const niceStep=r=>{const p=Math.pow(10,Math.floor(Math.log10(r)));const m=r/p;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p};

/* ---------- composants DS ---------- */
let openEl=null;
const closeAll=()=>{document.querySelectorAll('.menu.on,.panel.on').forEach(x=>x.classList.remove('on'));document.querySelectorAll('.fld.open').forEach(x=>x.classList.remove('open'));openEl=null};
document.addEventListener('click',e=>{if(!e.target.closest('.dd'))closeAll()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll()});
function toggle(dd){const p=dd.querySelector('.menu,.panel'),f=dd.querySelector('.fld,.btn');const on=!p.classList.contains('on');closeAll();if(on){p.classList.add('on');f.classList.add('open')}}
// menus d'action (modèle « Exporter et partager » / Rénovation énergétique)
const SOC=`<a data-a="li"><span class="soc">in</span>LinkedIn</a><a data-a="x"><span class="soc">𝕏</span>X / Twitter</a><a data-a="bs"><span class="ms">cloud</span>Bluesky</a>`;
const MENUS={
 sh:`<a data-a="copy"><span class="ms">content_copy</span><span class="t">Copier le lien</span></a><hr>${SOC}<hr><a data-a="emb"><span class="ms">code</span>Intégrer sur mon site</a>`,
 ex:`<a data-a="png"><span class="ms">download</span>Télécharger l’image PNG</a><hr><a data-a="copy"><span class="ms">content_copy</span><span class="t">Copier le lien</span></a><hr>${SOC}<hr><a data-a="data"><span class="ms">north_east</span>Voir les données</a><a data-a="emb"><span class="ms">code</span>Intégrer sur mon site</a>`};
// Drop « Télécharger » (modèle Bilan de mon territoire) : toggle Format PDF / CSV + bouton de téléchargement du territoire courant
let dlFmt='pdf';
function paintDl(m){const tab=(location.hash||'#synthese').slice(1),T={synthese:'Synthèse',installations:'Installations raccordées',projets:'Projets en attente'}[tab]||'Synthèse',f=dlFmt.toUpperCase();
 m.innerHTML=`<div class="f"><span class="lab">Format<span class="ms">info</span></span><span class="seg dlf"><button data-v="pdf" class="${dlFmt==='pdf'?'on':''}">Document PDF</button><button data-v="csv" class="${dlFmt==='csv'?'on':''}">Données CSV</button></span></div>
 <button class="bdl" data-a="dl"><span class="ms">download</span><span class="t">${T} – ${TERR.nom}</span><small>${f}</small></button>`;
 m.querySelectorAll('.dlf button').forEach(b=>b.onclick=e=>{e.stopPropagation();dlFmt=b.dataset.v;paintDl(m)});
 m.querySelector('.bdl').onclick=e=>{e.stopPropagation();closeAll();toast('Prototype : téléchargement '+f+' non branché')}}
function bindMenus(root){root.querySelectorAll('.dd[data-menu]').forEach(dd=>{const m=dd.querySelector('.menu');if(dd.dataset.menu==='dl'){m.classList.add('dlm');dd.querySelector('.fld,.btn').onclick=e=>{e.stopPropagation();paintDl(m);toggle(dd)};return}m.innerHTML=MENUS[dd.dataset.menu];
 dd.querySelector('.fld,.btn').onclick=e=>{e.stopPropagation();toggle(dd)};
 m.onclick=e=>{const a=e.target.closest('a');if(!a)return;e.stopPropagation();
  if(a.dataset.a==='copy'){try{navigator.clipboard.writeText(location.href)}catch(_){}a.querySelector('.t').textContent='Lien copié';if(!a.querySelector('.ok'))a.insertAdjacentHTML('beforeend','<span class="ms ok">check</span>');return;}
  closeAll();toast('Prototype : « '+a.textContent.trim()+' » n’est pas branché');}});}
// liste à sélection multiple (Select/List/MultipleSelect) avec « Tout sélectionner »
function msel(dd,opts,get,set,onChange,fem,allLab){const f=dd.querySelector('.fld'),p=dd.querySelector('.panel'),N=opts.length;
 const lab=()=>{const v=get(),n=v?v.size:N;f.querySelector('.v').textContent=!v?(allLab||(fem?'Toutes':'Tous')):n===1?opts.find(x=>v.has(x[0]))[1]:n+(fem?' sélectionnées':' sélectionnés')};
 const paint=()=>{const v=get();p.innerHTML=`<div class="opt all ${!v?'sel':''}" data-k="all"><span class="cb"><span class="ms">check</span></span>Tout sélectionner</div>`+opts.map(([k,l])=>`<div class="opt ${v&&v.has(k)?'sel':''}" data-k="${k}"><span class="cb"><span class="ms">check</span></span>${l}</div>`).join('');lab()};
 f.onclick=e=>{e.stopPropagation();toggle(dd)};
 p.onclick=e=>{e.stopPropagation();const o=e.target.closest('.opt');if(!o)return;const k=o.dataset.k;let v=get();
  if(k==='all')v=null;else{if(!v)v=new Set([k]);else{v.has(k)?v.delete(k):v.add(k);}
   if(v&&v.size===0)v=null;
   if(v&&v.size===N){set(v);paint();p.querySelectorAll('.opt').forEach(x=>x.classList.add('sel','pulse'));setTimeout(()=>{set(null);paint();onChange()},450);return;}}
  set(v);paint();onChange()};
 dd._paint=paint;paint()}
// liste simple (Select/List)
function ssel(dd,opts,get,set){const f=dd.querySelector('.fld'),p=dd.querySelector('.panel');
 const paint=()=>{const v=get();p.innerHTML=opts.map(([k,l])=>`<div class="opt ${String(v)===String(k)?'sel':''}" data-k="${k}">${l}</div>`).join('');f.querySelector('.v').textContent=opts.find(o=>String(o[0])===String(v))[1]};
 f.onclick=e=>{e.stopPropagation();toggle(dd)};
 p.onclick=e=>{e.stopPropagation();const o=e.target.closest('.opt');if(!o)return;set(o.dataset.k==='all'?'all':+o.dataset.k);paint();closeAll()};dd._paint=paint;paint()}
function segm(el,get,set){el.querySelectorAll('button').forEach(b=>b.onclick=()=>{set(b.dataset.v);el.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))});el.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===get()))}
// range slider avec états hover / actif du DS
window.makeSlider=function(root,get,set,minSpan){root.innerHTML='<div class="rs"><div class="track"></div><div class="ticks"></div><div class="sel"><span class="gr"></span></div><div class="h h1"></div><div class="h h2"></div></div><div class="rsl"></div>';
 const rs=root.querySelector('.rs'),sl=rs.querySelector('.sel'),h1=rs.querySelector('.h1'),h2=rs.querySelector('.h2'),lb=root.querySelector('.rsl');
 rs.querySelector('.ticks').innerHTML=Q.map(()=>'<b></b>').join('');
 const W=()=>rs.clientWidth,pos=i=>i/(NQ-1)*(W()-16);
 const idx=x=>Math.max(0,Math.min(NQ-1,Math.round((x-8)/(W()-16)*(NQ-1))));
 const render=()=>{const [a,b]=get(),xa=pos(a),xb=pos(b);sl.style.left=xa+'px';sl.style.width=(xb-xa+16)+'px';h1.style.left=(xa+3)+'px';h2.style.left=(xb+3)+'px';
  const L=(i,c,x,t,tx)=>`<span class="${c}" style="left:${x}px;transform:translateX(${t})">${tx||ql(Q[i])}</span>`;
  // sélection trop courte pour deux libellés (moitié de card côte à côte) : un seul libellé « début – fin »
  if(xb+16-xa<124){const c=Math.min(Math.max((xa+xb+16)/2,72),W()-72);
   lb.innerHTML=(a>0&&c-72>=60?L(0,'mm',0,'0'):'')+(b<NQ-1&&W()-(c+72)>=60?L(NQ-1,'mm',W(),'-100%'):'')+L(a,'se',c,'-50%',ql(Q[a])+' – '+ql(Q[b]));return}
  lb.innerHTML=(a>0?L(0,'mm',0,'0'):'')+(b<NQ-1?L(NQ-1,'mm',W(),'-100%'):'')+L(a,'se',xa,a===0?'0':'-10%')+L(b,'se',xb+16,b===NQ-1?'-100%':'-90%')};
 const hv=(el,on)=>el.classList.toggle('hv',on);
 [h1,h2,sl].forEach(el=>{el.onpointerenter=()=>hv(el,true);el.onpointerleave=()=>hv(el,false)});
 const drag=(el,fn,cls)=>{el.onpointerdown=e=>{e.preventDefault();e.stopPropagation();el.setPointerCapture(e.pointerId);const r=rs.getBoundingClientRect(),sx=e.clientX,[s0,s1]=get();(cls||el).classList.add('ac');
  el.onpointermove=m=>{fn(m.clientX-r.left,m.clientX-sx,s0,s1);render()};el.onpointerup=()=>{el.onpointermove=null;(cls||el).classList.remove('ac')}}};
 drag(h1,(x,dx,s0,s1)=>{const i=idx(x);if(i>s1)set(s1,i);else set(Math.min(i,s1-minSpan),s1)},null);
 drag(h2,(x,dx,s0,s1)=>{const i=idx(x);if(i<s0)set(i,s0);else set(s0,Math.max(i,s0+minSpan))},null);
 drag(sl,(x,dx,s0,s1)=>{const d=Math.round(dx/(W()-16)*(NQ-1)),n=s1-s0,a=Math.max(0,Math.min(NQ-1-n,s0+d));set(a,a+n)},null);
 addEventListener('resize',render);return {render}};
// value slider (Chart molecules/Value Slider) : une seule poignée, sélection d'un trimestre ; lo() = premier trimestre sélectionnable
window.makeValueSlider=function(root,get,set,lo){root.innerHTML='<div class="vs" role="slider" tabindex="0"><div class="track"></div><div class="ticks"></div><div class="fill"><i></i></div></div><div class="vsl"></div>';
 const vs=root.querySelector('.vs'),fill=vs.querySelector('.fill'),tk=vs.querySelector('.ticks'),lb=root.querySelector('.vsl');
 const W=()=>vs.clientWidth,span=()=>Math.max(1,NQ-1-lo()),pos=i=>(i-lo())/span()*(W()-16);
 const idx=x=>Math.max(lo(),Math.min(NQ-1,Math.round(lo()+(x-8)/(W()-16)*span())));
 const render=()=>{if(!W())return;const v=get(),x=pos(v),c=Math.min(Math.max(x+8,26),W()-26);
  fill.style.width=(x+16)+'px';tk.innerHTML=Array(NQ-lo()).fill('<b></b>').join('');
  vs.setAttribute('aria-valuemin',lo());vs.setAttribute('aria-valuemax',NQ-1);vs.setAttribute('aria-valuenow',v);vs.setAttribute('aria-valuetext',ql(Q[v]));
  lb.innerHTML=(c-26>=48?`<span class="mm" style="left:0">${ql(Q[lo()])}</span>`:'')+(W()-(c+26)>=48?`<span class="mm" style="right:0">${ql(Q[NQ-1])}</span>`:'')+`<span class="se" style="left:${c}px">${ql(Q[v])}</span>`};
 const apply=e=>{const r=vs.getBoundingClientRect(),i=idx(e.clientX-r.left);if(i!==get()){set(i);render()}};
 vs.onpointerenter=()=>vs.classList.add('hv');vs.onpointerleave=()=>vs.classList.remove('hv');
 vs.onpointerdown=e=>{e.preventDefault();vs.focus({preventScroll:true});vs.setPointerCapture(e.pointerId);vs.classList.add('ac');apply(e);vs.onpointermove=apply;vs.onpointerup=vs.onpointercancel=()=>{vs.onpointermove=null;vs.classList.remove('ac')}};
 vs.onkeydown=e=>{const v=get(),n={ArrowLeft:v-1,ArrowDown:v-1,ArrowRight:v+1,ArrowUp:v+1,Home:lo(),End:NQ-1}[e.key];if(n==null)return;e.preventDefault();const i=Math.max(lo(),Math.min(NQ-1,n));if(i!==v){set(i);render()}};
 addEventListener('resize',render);return {render}};

/* ---------- Synthèse : Sankey ---------- */
window.buildAll=(s=ST.synthese)=>{const o0=0,o=Q.map(q=>({q}));for(const u of ['mw','nb']){const t={...s,unit:u};for(const m of ['parc','fa','in','out']){const a=agg(t,m,null);a.forEach((v,i)=>o[i][m+'_'+u]=v[0])}}return o};
window.ALL=buildAll();
__SANKEY_HELPERS__
__SANKEY_DRAW__
window.kf=function(){const d=ALL[i1],u=unit,j=i1-4;const r=d['fa_'+u]/d['parc_'+u]*100,rp=j>=0?ALL[j]['fa_'+u]/ALL[j]['parc_'+u]*100:null;
 document.getElementById('kfq').textContent='Au '+ql(d.q);
 document.getElementById('kfp').innerHTML=sp(d['parc_'+u])+'<small>'+(u==='mw'?' MW':'')+'</small>';
 document.getElementById('kff').innerHTML=sp(d['fa_'+u])+'<small>'+(u==='mw'?' MW':'')+'</small>';
 document.getElementById('kfr').textContent=pct(r);document.getElementById('kfr2').textContent=rp==null?'':pct(rp)+' au '+ql(ALL[j].q);
 document.getElementById('kfpl').textContent=u==='mw'?'Puissance raccordée au réseau Enedis':'Installations raccordées au réseau Enedis';
 document.getElementById('kffl').textContent=u==='mw'?'Puissance des projets en attente':'Nombre de projets en attente';};
const SKS=makeSlider(document.getElementById('sks'),()=>[i0,i1],(a,b)=>{i0=a;i1=b;draw()},0);
window.drawSlider=()=>SKS.render();
document.querySelectorAll('#tags button').forEach(b=>b.onclick=()=>{const s=b.dataset.s;if(s==='all')sel.clear();else{sel.has(s)?sel.delete(s):sel.add(s);if(sel.size===5)sel.clear();}
 document.querySelectorAll('#tags button').forEach(x=>x.classList.toggle('on',x.dataset.s==='all'?sel.size===0:sel.has(x.dataset.s)));draw()});
// chiffres clés d'ensemble (données non filtrées) ; toggle Trimestre / Année (KFM) :
// trimestre : flux du trimestre, comparés au trimestre précédent ; année : flux des 4 derniers trimestres, comparés aux 4 précédents, stocks comparés au même trimestre un an plus tôt
let KFM='q';
function overview(){const t={unit:'mw',inj:null,tr:null,sto:null},P=agg(t,'parc',1),F=agg(t,'fa',null),I=agg(t,'in',null),e=NQ-1,sum=a=>a.reduce((x,y)=>x+y,0),Y=KFM==='y',d=Y?4:1,b=e-d;
 const gw=v=>v>=1000?(v/1000).toFixed(1).replace('.',','):sp(v),gu=v=>v>=1000?'GW':'MW',ev=evoTxt,
  pt=(a,b)=>{const x=a-b;return (x>0.05?'+':x<-0.05?'−':'')+Math.abs(x).toFixed(1).replace('.',',')+' pt'},
  dm=(a,b)=>{if(a==null||b==null)return '';const x=a-b;return (x>0.05?'+':x<-0.05?'−':'')+Math.abs(x).toFixed(1).replace('.',',')+' mois'};
 // flux sur la période (1 trimestre ou 4) se terminant au trimestre q
 const per=(f,q)=>{let v=0;for(let k=0;k<d;k++){if(q-k<1)return null;v+=f(q-k)}return v};
 const tn={...t,unit:'nb'},Fn=agg(tn,'fa',null),On=agg(tn,'out',null),Pn=agg(tn,'parc',null),pe=q=>sum(P[q]);
 // temps moyen en attente (estimation, loi de Little) : projets en attente en fin de période / projets sortis sur la période × durée de la période en mois
 const wt=q=>{const o=per(x=>On[x][0],q);return o>0?Fn[q][0]/o*3*d:null},fm=v=>v==null?'—':v.toFixed(1).replace('.',',');
 // projets raccordés après la file d'attente, en nombre (estimation, comme la vue Entrées et sorties : hausse du parc plafonnée aux sorties)
 const ok1=q=>Math.max(0,Math.min(Pn[q][0]-Pn[q-1][0],On[q][0])),okn=q=>per(ok1,q),inp=q=>per(x=>I[x][0],q);
 // gros chiffres : valeurs de flux sur la période (trimestre, ou 4 derniers trimestres en mode Année) : hausse du parc, variation du stock en attente, nouveaux projets…, comparées à la période précédente
 const dP=q=>q-d<0?null:pe(q)-pe(q-d),dF=q=>q-d<0?null:F[q][0]-F[q-d][0],dS=q=>q-d<0?null:P[q][0]-P[q-d][0],gs=v=>(v>0?'+':v<0?'−':'')+gw(Math.abs(v)),ce=(a,c)=>a==null||c==null?'':ev(a,c);
 const sol=q=>{const x=dP(q);return x>0?dS(q)/x*100:null};
 const K=[['bolt','Puissance raccordée',gs(dP(e)),gu(Math.abs(dP(e))),ce(dP(e),dP(b))],
  ['bolt','Variation de la puissance en attente',gs(dF(e)),gu(Math.abs(dF(e))),ce(dF(e),dF(b))],
  ['electrical_services','Nouveaux projets',gw(inp(e)),gu(inp(e)),ce(inp(e),inp(b))],
  ['solar_power','Part du solaire dans la puissance raccordée',sol(e)==null?'—':sol(e).toFixed(1).replace('.',','),'%',sol(e)==null||sol(b)==null?'':pt(sol(e),sol(b))],
  ['hourglass_top','Temps moyen en attente de raccordement (estimation)',fm(wt(e)),'mois',dm(wt(e),wt(b)),1]/* 6e élément : couleurs inversées, une baisse du temps d'attente est favorable (vert) */,
  ['call_split','Projets raccordés (estimation)',sp(okn(e)),'projets',ce(okn(e),okn(b))]];
 document.getElementById('kfo').innerHTML=K.map(k=>`<div class="kf"><span class="kic"><span class="ms f">${k[0]}</span></span><div><p>${k[1]}</p><div class="kv"><b>${k[2]} <small>${k[3]}</small></b><span class="kev${/^\+/.test(k[4])?(k[5]?' dn':' up'):/^[−-]/.test(k[4])?(k[5]?' up':' dn'):''}">${k[4]}</span></div></div></div>`).join('');
 // titre selon le toggle : « Au T3 2026 » (trimestre) ou « Du T4 2025 au T3 2026 » (année, 4 derniers trimestres)
 document.getElementById('kfot').textContent=Y?'Du '+ql(Q[e-3])+' au '+ql(Q[e]):'Au '+ql(Q[e]);document.getElementById('kfoq').textContent=Y?'comparé à la période du '+ql(Q[e-7])+' au '+ql(Q[e-4]):'comparé au '+ql(Q[b]);}
segm(document.querySelector('.kfs .seg.kfmode'),()=>KFM,v=>{KFM=v;overview()});

/* ---------- Onglets : graphiques en colonnes ---------- */
// puissance, du plus petit au plus grand : bleu moyen, vert Enedis, jaune, orange (tons 500 des Theme colors ; bleu Enedis réservé à « Tous ») ; mêmes couleurs en évolution et en carte
const TRC=['#2382d2','#96cd32','#ffc328','#eb6e3c'];
// autoconsommation (modalités d'injection) : turquoise, jaune, bleu moyen
const MODC=['#4bc3c3','#ffc328','#2382d2'],INC=['#1d4938','#41a57d','#a6dbc4'],OUTC=['#5d5f68','#aeb1b7','#dee0e3'];
const u_=(s,mw,nb)=>s.unit==='mw'?mw:nb;
// stockage : une série à la fois ; « Avec et sans » (somme, n = −1) en bleu, avec en rose, sans en turquoise
const STOS=[{k:'as',l:'Avec et sans stockage',c:'#1423dc',n:-1},{k:'so',l:'Avec stockage',c:'#eeb4e1',n:0},{k:'sn',l:'Sans stockage',c:'#4bc3c3',n:1}];
// données négatives sur les cartes et leur légende (pas sur les colonnes : la position sous zéro suffit) : en plus de la teinte, trame légère de petits « - » (blanche sur fond foncé, grise sur fond clair)
const isDark=c=>{c=(c||'').replace('#','');if(c.length!==6)return 0;const r=parseInt(c.slice(0,2),16),g=parseInt(c.slice(2,4),16),b=parseInt(c.slice(4),16);return .299*r+.587*g+.114*b<150};
const NEGPAT=id=>['d','l'].map(t=>`<pattern id="${id}${t}" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M1.5 2h3M5.5 6h3M-2.5 6h3" stroke="${t==='d'?'#fff':'#3b3c45'}" stroke-opacity="${t==='d'?.7:.45}" stroke-width="1.2" stroke-linecap="round"/></pattern>`).join('');
const negFill=(id,c)=>`url(#${id}${isDark(c)?'d':'l'})`;
const negCls=c=>' class="ng'+(isDark(c)?'':' ngl')+'"';
const cell=(row,n)=>n<0?row.reduce((x,y)=>x+y,0):row[n];
function VIEWS(tab,sv){const P=tab==='installations';const m=P?'parc':'fa';
 const base=s=>P?u_(s,'de la puissance installée','des installations'):u_(s,'de la puissance en attente','des projets en attente');
 const unitTxt=s=>u_(s,' MW',P?'':' projets');
 const cards=(s,items)=>`<div class="kl" style="grid-template-columns:repeat(${items.length},minmax(0,1fr))">`+items.map(x=>`<div class="kc"><b>${x[0]}</b><div class="kn"><strong>${x[1]}<small>${x[2]||''}</small></strong><p>${x[3]||''}</p></div></div>`).join('')+'</div>';
 const hist={k:'hist',label:'Filières de production',mapTitle:P?'Carte des installations de production raccordées au réseau':'Carte des projets de production en attente de raccordement',rs:se=>({m,f:r=>r[2]===se.n}),
  title:P?'Historique du parc de production raccordé par filière de production':'Projets en attente de raccordement par filière de production',
  y:s=>P?u_(s,'Puissance installée en MW','Nombre d’installations'):u_(s,'Puissance des projets en attente, en MW','Nombre de projets en attente'),
  series:FIL.map(([k,l,c],n)=>({k,l,c,n})),data:s=>{const a=agg(s,m,1);return (qi,se)=>a[qi][se.n]},
  kpis:(s,qi)=>{const a=agg(s,m,1)[qi],t=a.reduce((x,y)=>x+y,0);return cards(s,FIL.map(([k,l],n)=>[l,sp(a[n]),unitTxt(s),pct(t?a[n]/t*100:0)+' '+base(s)]))}};
 const power={k:'power',label:'Puissance souscrite',mapTitle:P?'Carte des installations de production raccordées par puissance souscrite':'Carte des projets en attente de raccordement par puissance souscrite',rs:se=>({m,f:r=>r[4]===se.n}),
  title:P?'Répartition des installations de production raccordées par puissance souscrite':'Répartition des projets en attente de raccordement par puissance souscrite',
  y:hist.y,series:[0,1,2,3].map(n=>({k:'t'+n,l:TRL[n],c:TRC[n],n})),data:s=>{const a=agg(s,m,3);return (qi,se)=>a[qi][se.n]},
  kpis:(s,qi)=>{const a=agg(s,m,3)[qi],t=a.reduce((x,y)=>x+y,0);return cards(s,[0,1,2,3].map(n=>[TRL[n],sp(a[n]),unitTxt(s),pct(t?a[n]/t*100:0)+' '+base(s)]))}};
 // Installations raccordées : trois vues (filière, puissance, modalité d'injection), chacune en parc raccordé
 // ou en nouvelles installations raccordées sur le trimestre (toggle « Installations », état s.ms = 'parc' | 'new')
 if(P){const N=!!(sv&&sv.ms==='new');
  const mk=(k,label,idx,field,series,tP,tN,mP,mN)=>({k,label,flow:N?1:0,series,title:N?tN:tP,mapTitle:N?mN:mP,
   rs:se=>({m:'parc',f:r=>se.n<0||r[field]===se.n,delta:N?1:0}),
   y:s=>N?u_(s,'Puissance raccordée sur le trimestre, en MW','Installations raccordées sur le trimestre'):u_(s,'Puissance installée en MW','Nombre d’installations'),
   data:s=>{const a=agg(s,'parc',idx);return N?(qi,se)=>qi?cell(a[qi],se.n)-cell(a[qi-1],se.n):0:(qi,se)=>cell(a[qi],se.n)},
   kpis:(s,qi)=>{const a=agg(s,'parc',idx),v=series.map(se=>N?(qi?cell(a[qi],se.n)-cell(a[qi-1],se.n):0):cell(a[qi],se.n)),t=v.reduce((x,y,i)=>x+(series[i].n<0?0:y),0);
    return cards(s,series.map((se,i)=>[se.l,(N&&v[i]>0?'+':'')+sp(v[i]),unitTxt(s),pct(t?v[i]/t*100:0)+' '+(N?u_(s,'de la puissance raccordée sur le trimestre','des installations raccordées sur le trimestre'):base(s))]))}});
  return [mk('hist','Filières de production',1,2,FIL.map(([k,l,c],n)=>({k,l,c,n})),
    'Historique du parc de production raccordé par filière de production','Nouvelles installations de production raccordées par filière de production',
    'Carte des installations de production raccordées au réseau','Carte des nouvelles installations de production raccordées sur le trimestre'),
   mk('power','Puissance souscrite',3,4,[0,1,2,3].map(n=>({k:'t'+n,l:TRL[n],c:TRC[n],n})),
    'Répartition des installations de production raccordées par puissance souscrite','Nouvelles installations de production raccordées par puissance souscrite',
    'Carte des installations de production raccordées par puissance souscrite','Carte des nouvelles installations de production raccordées sur le trimestre, par puissance souscrite'),
   mk('inj','Autoconsommation',2,3,INJ.map(([k,l],n)=>({k,l,c:MODC[n],n})),
    'Parc de production raccordé selon l’autoconsommation','Nouvelles installations de production raccordées selon l’autoconsommation',
    'Carte des installations de production raccordées selon l’autoconsommation','Carte des nouvelles installations de production raccordées sur le trimestre'),
   {...mk('sto','Stockage',4,5,STOS,
    'Parc de production raccordé, avec et sans stockage','Nouvelles installations de production raccordées, avec et sans stockage',
    'Carte des installations de production raccordées, avec et sans stockage','Carte des nouvelles installations de production raccordées sur le trimestre, avec et sans stockage'),one:1,single:1}]}
 // Projets en attente : filière, puissance, modalité d'injection, chacune selon le statut (toggle « Statut », s.st) :
 // en attente (stock), entrées, raccordés, abandonnés (sur le trimestre) ; + entrées et sorties (colonnes, colonnes et flux, Sankey)
 const st=(sv&&sv.st)||'fa',F=st!=='fa';
 const STT={fa:['Projets en attente de raccordement','Puissance des projets en attente, en MW','Nombre de projets en attente','des projets en attente'],
  in:['Entrées de projets en attente de raccordement','Puissance des nouvelles demandes sur le trimestre, en MW','Nouvelles demandes sur le trimestre','des entrées du trimestre'],
  ok:['Projets raccordés sur le trimestre','Puissance raccordée sur le trimestre, en MW','Projets raccordés sur le trimestre','des raccordements du trimestre'],
  ab:['Projets abandonnés sur le trimestre','Puissance abandonnée sur le trimestre, en MW','Projets abandonnés sur le trimestre','des abandons du trimestre']}[st];
 // raccordés et abandonnés estimés par catégorie : hausse du parc plafonnée aux sorties ; le reste des sorties : abandons
 const meas=(s,idx)=>{if(st==='fa'||st==='in'){const a=agg(s,st,idx);return (qi,n)=>cell(a[qi],n)}
  const p=agg(s,'parc',idx),o=agg(s,'out',idx);return (qi,n)=>{if(!qi)return 0;const ok=Math.max(0,Math.min(cell(p[qi],n)-cell(p[qi-1],n),cell(o[qi],n)));return st==='ok'?ok:Math.max(0,cell(o[qi],n)-ok)}};
 const mk=(k,label,idx,field,series,by,mapBy)=>({k,label,flow:F?1:0,series,title:STT[0]+' '+by,mapTitle:'Carte : '+STT[0].charAt(0).toLowerCase()+STT[0].slice(1)+' '+mapBy,
  rs:se=>st==='fa'||st==='in'?{m:st,f:r=>se.n<0||r[field]===se.n}:{f:r=>se.n<0||r[field]===se.n,calc:(g,i)=>{const ok=Math.max(0,Math.min(g.parc[i]-g.parc0[i],g.out[i]));return st==='ok'?ok:Math.max(0,g.out[i]-ok)}},
  y:s=>u_(s,STT[1],STT[2]),data:s=>{const m=meas(s,idx);return (qi,se)=>m(qi,se.n)},
  kpis:(s,qi)=>{const m=meas(s,idx),v=series.map(se=>m(qi,se.n)),t=v.reduce((x,y,i)=>x+(series[i].n<0?0:y),0);
   return cards(s,series.map((se,i)=>[se.l,sp(v[i]),unitTxt(s),pct(t?v[i]/t*100:0)+' '+u_(s,'de la puissance '+STT[3],STT[3])]))}});
 return [mk('hist','Filières de production',1,2,FIL.map(([k,l,c],n)=>({k,l,c,n})),'par filière de production','par filière'),
  mk('power','Puissance souscrite',3,4,[0,1,2,3].map(n=>({k:'t'+n,l:TRL[n],c:TRC[n],n})),'par puissance souscrite','par puissance souscrite'),
  mk('inj','Autoconsommation',2,3,INJ.map(([k,l],n)=>({k,l,c:MODC[n],n})),'selon l’autoconsommation','selon l’autoconsommation'),
  {...mk('sto','Stockage',4,5,STOS,'avec et sans stockage','avec et sans stockage'),one:1,single:1},
  {k:'es',label:'Entrées et sorties de projets en attente',flow:1,single:1,mapTitle:'Carte des projets en attente, des entrées et des sorties',
  rs:se=>se.k==='in'?{m:'in',f:()=>true}:{f:()=>true,calc:(g,i)=>{const ok=Math.max(0,Math.min(g.parc[i]-g.parc0[i],g.out[i]));return se.k==='fr'?g.fa[i]-g.in[i]:se.k==='ok'?ok:Math.max(0,g.out[i]-ok)}},
  title:'Entrées et sorties de projets en attente de raccordement',y:s=>u_(s,'Puissance, en MW','Nombre de projets'),
  // ordre d'empilement : la dernière série positive est en bas (projets déjà en attente), les entrées au-dessus ; sorties sous zéro
  series:[{k:'in',l:'Entrées du trimestre',c:'#96cd32'},{k:'fr',l:'Projets déjà en attente',c:'#1423dc'},{k:'ok',l:'Raccordés',c:'#4bc3c3',neg:1},{k:'ab',l:'Abandonnés',c:'#eb6e3c',neg:1}],
  data:s=>{const f=agg(s,'fa',null),i=agg(s,'in',null),o=agg(s,'out',null),p=agg(s,'parc',null),ok=qi=>Math.max(0,Math.min(p[qi][0]-p[qi-1][0],o[qi][0]));
   return (qi,se)=>se.k==='in'?i[qi][0]:se.k==='fr'?f[qi][0]-i[qi][0]:se.k==='ok'?-ok(qi):-(o[qi][0]-ok(qi))},
  kpis:(s,qi)=>{const f=agg(s,'fa',null)[qi][0],i=agg(s,'in',null)[qi][0],o=agg(s,'out',null)[qi][0],p=agg(s,'parc',null),ok=Math.max(0,Math.min(p[qi][0]-p[qi-1][0],o)),un=u_(s,' MW',' projets');
   return cards(s,[['Projets en attente',sp(f),un,'au '+ql(Q[qi])+', entrées comprises'],['Entrées',sp(i),un,'nouvelles demandes sur le trimestre'],['Raccordés',sp(ok),un,'sortis par mise en service (estimation)'],['Abandonnés',sp(o-ok),un,'sortis sans raccordement (estimation)']])}}];}

const THUMB={sto:'<rect x="10" y="30" width="12" height="30" fill="#1423dc"/><rect x="29" y="46" width="12" height="14" fill="#eeb4e1"/><rect x="48" y="20" width="12" height="40" fill="#4bc3c3"/>',flux:'<rect x="8" y="14" width="6" height="22" fill="#1423dc"/><rect x="8" y="40" width="6" height="20" fill="#4bc3c3"/><rect x="56" y="18" width="6" height="22" fill="#1423dc"/><rect x="56" y="44" width="6" height="16" fill="#4bc3c3"/><path d="M14 16C35 16 35 22 56 22V34C35 34 35 30 14 30Z" fill="#1423dc" opacity=".3"/><path d="M14 30C35 30 35 44 56 44V48C35 48 35 36 14 36Z" fill="#4bc3c3" opacity=".6"/><path d="M14 40C35 40 35 48 56 48V60C35 60 35 60 14 60Z" fill="#4bc3c3" opacity=".3"/><rect x="38" y="8" width="6" height="6" fill="#96cd32"/><path d="M44 8C50 8 50 18 56 18V22C50 22 50 14 44 14Z" fill="#96cd32"/>',hist:'<rect x="14" y="30" width="14" height="30" fill="#96cd32"/><rect x="14" y="18" width="14" height="12" fill="#ffc328"/><rect x="40" y="22" width="14" height="38" fill="#96cd32"/><rect x="40" y="8" width="14" height="14" fill="#ffc328"/>',
 new:'<rect x="10" y="14" width="10" height="46" fill="#9ea5f2"/><rect x="25" y="30" width="10" height="30" fill="#9ea5f2"/><rect x="40" y="26" width="10" height="34" fill="#9ea5f2"/><rect x="55" y="28" width="10" height="32" fill="#9ea5f2"/><rect x="10" y="48" width="55" height="12" fill="#1423dc"/>',
 map:'<path d="M18 14l20-6 18 10 4 22-12 18-26 2-10-20z" fill="#4d59ef"/><path d="M30 26l14 2 4 14-14 6-8-10z" fill="#0f1aa4"/>',
 power:'<rect x="14" y="10" width="16" height="50" fill="#9ea5f2"/><rect x="14" y="30" width="16" height="30" fill="#4d59ef"/><rect x="14" y="46" width="16" height="14" fill="#0f1aa4"/><rect x="40" y="18" width="16" height="42" fill="#9ea5f2"/><rect x="40" y="36" width="16" height="24" fill="#4d59ef"/><rect x="40" y="50" width="16" height="10" fill="#0f1aa4"/>',
 io:'<rect x="10" y="12" width="8" height="34" fill="#1423dc"/><rect x="20" y="34" width="8" height="12" fill="#41a57d"/><rect x="20" y="46" width="8" height="10" fill="#aeb1b7"/><rect x="38" y="10" width="8" height="36" fill="#1423dc"/><rect x="48" y="36" width="8" height="10" fill="#41a57d"/><rect x="48" y="46" width="8" height="12" fill="#aeb1b7"/>',
 sankey:'<rect x="10" y="34" width="10" height="26" fill="#1423dc"/><rect x="10" y="48" width="10" height="12" fill="#4bc3c3"/><rect x="44" y="28" width="10" height="32" fill="#1423dc"/><rect x="44" y="44" width="10" height="16" fill="#4bc3c3"/><path d="M20 36C32 36 32 30 44 30V44C32 44 32 50 20 50Z" fill="#96cd32"/><circle cx="16" cy="18" r="5" fill="#96cd32"/><circle cx="50" cy="14" r="4" fill="#eb6e3c"/>',
 iom:'<rect x="14" y="10" width="14" height="30" fill="#41a57d"/><rect x="14" y="8" width="14" height="6" fill="#1d4938"/><rect x="14" y="40" width="14" height="18" fill="#aeb1b7"/><rect x="40" y="16" width="14" height="24" fill="#41a57d"/><rect x="40" y="40" width="14" height="14" fill="#aeb1b7"/>'};
THUMB.inj=THUMB.new;THUMB.es=THUMB.io;

// Sankey standard (onglet Projets, vue « Flux des projets ») : tout est représenté en flux, sans empilement ni bulles.
// Colonnes = trimestres, avec deux nœuds : Projets en attente (en haut) et Parc raccordé (en bas).
// Entre deux trimestres : nœud source « Nouveaux projets » et nœud puits « Abandonnés », au-dessus des bandes.
// Flux d'un trimestre au suivant : restés en attente (attente → attente), raccordés (attente → parc), abandonnés (attente → puits),
// nouveaux projets (source → attente), parc conservé (parc → parc). Raccordés et abandonnés : estimations, comme le Sankey empilé.
const FXC={fa:'#1423dc',parc:'#4bc3c3',in:'#96cd32',ab:'#eb6e3c'};
function drawFlux(card,s){const A=buildAll(s),u=s.unit,N=A.length,sv=card.querySelector('svg.fxs'),id=card.id||'fx';
 if(s.xb==null||s.xb>N-1){s.xb=N-1;s.xa=Math.max(0,N-3)}  // zoom par défaut : 3 trimestres
 if(!card._sl)card._sl=makeSlider(card.querySelector('.sl'),()=>[s.xa,s.xb],(a,b)=>{s.xa=a;s.xb=b;drawFlux(card,s)},0);card._sl.render();
 if(!s.fk)s.fk='all';
 card.querySelector('.ytitle').textContent=u==='mw'?'Puissance (MW)':'Nombre de projets';
 const sw=sv.getBoundingClientRect().width,W=sw>0?Math.round(sw):1320,H=(W<900?400:440)+(card._xh||0);card._xhUsed=card._xh||0;sv.setAttribute('viewBox',`0 0 ${W} ${H}`);
 const v=(j,m)=>A[j][m+'_'+u],f=x=>sp(x)+(u==='mw'?' MW':''),n=s.xb-s.xa+1,J=i=>s.xa+i;
 // flux entre j-1 et j
 const step=j=>{const dP=v(j,'parc')-v(j-1,'parc'),out=v(j,'out'),ok=Math.max(0,Math.min(dP,out));
  return {ok,ab:Math.max(0,out-ok),fa:Math.max(0,v(j-1,'fa')-out),in:v(j,'in'),parc:Math.max(0,Math.min(v(j-1,'parc'),v(j,'parc')-ok))}};
 // bords de la période : flux entrants dans le premier trimestre affiché (depuis le précédent) et sortants du dernier (vers le suivant),
 // dessinés sur une demi-colonne de chaque côté ; les trimestres voisins ne sont pas dessinés, leurs bandes s'estompent vers le bord
 const hasL=J(0)>=1,hasR=J(n-1)+1<=N-1,i0=hasL?0:1,i1=hasR?n:n-1;
 const S=[];for(let i=i0;i<=i1;i++)S[i]=step(J(i));  // S[i] : flux de la colonne i-1 vers la colonne i
 const L=24,R=24,T=34,AX=28,G1=24,G2=14,base=H-AX,eL=hasL?.5:0,eR=hasR?.5:0;
 const ci=[];for(let i=hasL?-1:0;i<=(hasR?n:n-1);i++)ci.push(i);
 // rognage du parc raccordé : la base commune des barres (cut) n'est pas dessinée, un fondu de PB px en bas l'indique
 const minP=Math.min(...ci.map(i=>v(J(i),'parc'))),cm=minP>0?10**Math.floor(Math.log10(minP*.8)):1,cut=minP>0?Math.floor(minP*.8/cm)*cm:0,PB=40;
 const mx=Math.max(...ci.map(i=>v(J(i),'fa')+v(J(i),'parc')-cut)),my=Math.max(1,...S.filter(Boolean).map(x=>Math.max(x.in,x.ab)));
 const GE=48,k=(base-T-GE-G2-PB)/(mx+my),slot=(W-L-R)/(n+eL+eR),
  // largeurs proportionnelles à la place par trimestre : en dézoomant, colonnes et nœuds s'affinent et les flux s'enchaînent
  cw=Math.max(2,Math.min(W<900?24:32,slot*.35)),nw=Math.max(2,Math.min(12,(slot-cw)*.22)),X=i=>L+slot*(i+eL)+slot/2-cw/2;
 // nœuds de colonne (calés en bas, parc sous les projets en attente) ; colonnes -1 et n : trimestres voisins, non dessinés
 const col={};ci.forEach(i=>{const j=J(i),pt=base-PB-(v(j,'parc')-cut)*k,fb=pt-G2;col[i]={j,x:X(i),pt,pb:base,ft:fb-v(j,'fa')*k,fb}});
 const band=(x1,a1,b1,x2,a2,b2)=>{const m=(x1+x2)/2;return `M${x1},${a1}C${m},${a1} ${m},${a2} ${x2},${a2}L${x2},${b2}C${m},${b2} ${m},${b1} ${x1},${b1}Z`};
 const on=key=>s.fk==='all'||s.fk===key,iso=key=>s.fk===key;  // élément isolé (légende) : ses valeurs s'affichent à tous les trimestres, même dézoomé
 const tt=(t,q,val)=>encodeURIComponent(`<div class="mt"><div class="hd">${t} <span>${q}</span></div><div class="rw tot">${val}</div></div>`);
 let fl='',fe={L:'',R:''},nd='',lb='',hf='',hs='',hn='',ne=0;
 // chaque forme visible a une zone de survol élargie (contour transparent de 14 px), posée au-dessus : les petites formes se survolent facilement
 const P=(key,d,fill,op,t,edge)=>{const r=`${id}-e${ne++}`,p=`<path id="${r}" class="fxf ${on(key)?'':'off'}" data-k="${key}" d="${d}" fill="${fill}" fill-opacity="${op}"/>`;
  if(edge)fe[edge]+=p;else fl+=p;// zones des petits flux (raccordés, entrées, abandons) au-dessus de celles des grandes bandes
  if(on(key)){const z=`<path class="fxh" d="${d}" data-r="${r}" data-t="${t}"/>`;if(key==='parc'||key==='fa')hf+=z;else hs+=z}};
 const RN=(key,x,y,h,fill,t,w=nw)=>{const r=`${id}-e${ne++}`,hh=Math.max(1,h);
  nd+=`<rect id="${r}" class="fxn ${on(key)?'':'off'}" data-k="${key}" x="${x}" y="${y}" width="${w}" height="${hh}" rx="${Math.min(w>nw?6:3,w/2,hh/2)}" fill="${fill}"/>`;
  if(on(key))hn+=`<rect class="fxh" x="${x}" y="${y}" width="${w}" height="${hh}" data-r="${r}" data-t="${t}"/>`};
 // pastille de valeur (même style que le Sankey empilé)
 const PL=(x,y,txt,c,sm)=>{const w=txt.length*(sm?6.2:7.6)+(sm?8:14),h=sm?18:22;lb+=`<g class="fxp${sm?' sm':''}"><rect x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}" rx="${h/2}" fill="#f6f6fe" fill-opacity=".95" stroke="#daddfc"/><text x="${x}" y="${y+(sm?4:4.5)}" text-anchor="middle" fill="${c}">${txt}</text></g>`};
 for(let i=i0;i<=i1;i++){const a=col[i-1],b=col[i],x=S[i],edge=i===0?'L':i===n?'R':'',x1=a.x+cw,x2=b.x,g=x2-x1,
   // les bandes entrent sous les coins arrondis des colonnes (rc) et des nœuds (rn) : pas d'interstice blanc
   rc=Math.min(6,cw/2),rn=Math.min(3,nw/2),X1=x1-rc,X2=x2+rc,q=ql(A[a.j].q)+' → '+ql(A[b.j].q),qb=ql(A[b.j].q);
  // sorties de « en attente » (trimestre précédent), de haut en bas : abandonnés, restés en attente, raccordés
  const abY=a.ft,faY=abY+x.ab*k,okY=faY+x.fa*k;
  // entrées : nouveaux projets puis restés en attente (en attente) ; raccordés puis parc conservé (parc)
  const inY=b.ft,fa2=b.ft+x.in*k,ok2=b.pt,pc2=b.pt+x.ok*k,okH=Math.max(2,x.ok*k);
  // entrées et abandons calés 48 px au-dessus des colonnes de projets en attente qu'ils relient
  const yb=Math.min(a.ft,b.ft)-GE,ax=x1+g*.3,ix=x1+g*.7-nw,abT=yb-x.ab*k,inT=yb-x.in*k;
  const tAb=tt('Abandonnés',q,'−'+f(x.ab)),tIn=tt('Nouveaux projets',qb,'+'+f(x.in));
  P('parc',band(X1,a.pt,base,X2,pc2,base),FXC.parc,.28,tt('Parc conservé',q,f(x.parc)),edge);
  P('fa',band(X1,faY,faY+x.fa*k,X2,fa2,fa2+x.fa*k),FXC.fa,.28,tt('Restés en attente',q,f(x.fa)),edge);
  P('ok',band(X1,okY,okY+okH,X2,ok2,ok2+okH),`url(#${id}-g)`,.9,tt('Raccordés',q,'+'+f(x.ok)),edge);
  // abandons : dessinés depuis la colonne d'où ils sortent (pas au bord gauche, au bord droit oui) ; entrées : vers la colonne qu'elles rejoignent (pas au bord droit)
  if(edge!=='L'){P('ab',band(X1,abY,abY+x.ab*k,ax+rn,abT,yb),FXC.ab,.55,tAb);RN('ab',ax,abT,x.ab*k,FXC.ab,tAb);
   if((g>=70&&on('ab'))||iso('ab'))lb+=`<text class="fxl${g<70?' sm':''}" x="${ax+nw/2}" y="${abT-6}" text-anchor="middle" fill="#b8461c">−${sp(x.ab)}</text>`}
  if(edge!=='R'){P('in',band(ix+nw-rn,inT,yb,X2,inY,inY+x.in*k),FXC.in,.9,tIn);RN('in',ix,inT,x.in*k,FXC.in,tIn);
   if((g>=70&&on('in'))||iso('in'))lb+=`<text class="fxl${g<70?' sm':''}" x="${ix+nw/2}" y="${inT-6}" text-anchor="middle" fill="#5a7b1e">+${sp(x.in)}</text>`}
  // valeur des raccordés, au milieu de la bande (entre deux trimestres affichés)
  if(!edge&&((g>=80&&on('ok'))||iso('ok')))PL((x1+x2)/2,(okY+ok2+x.ok*k)/2,'+'+sp(x.ok),'#2a7e7e',g<80)}
 const every=Math.ceil(n/Math.max(2,Math.floor((W-L-R)/110)));
 for(let i=0;i<n;i++){const c=col[i],q=ql(A[c.j].q);
  RN('fa',c.x,c.ft,c.fb-c.ft,FXC.fa,tt('Projets en attente',q,f(v(c.j,'fa'))),cw);
  RN('parc',c.x,c.pt,c.pb-c.pt,FXC.parc,tt('Parc raccordé',q,f(v(c.j,'parc'))),cw);
  if(i===n-1||(i%every===0&&n-1-i>=every))lb+=`<text class="fxa" x="${c.x+cw/2}" y="${H-8}" text-anchor="middle">${q}</text>`;
  // valeurs des stocks (projets en attente, parc raccordé), au milieu des nœuds
  const lab=slot>=90||i===n-1||(i%every===0&&n-1-i>=every),sm=slot<90&&(!lab||s.fk!=='all');
  if(on('fa')&&(lab||iso('fa')))PL(c.x+cw/2,(c.ft+c.fb)/2,sp(v(c.j,'fa')),'#0f1aa4',sm);if(on('parc')&&(lab||iso('parc')))PL(c.x+cw/2,c.pt+Math.max(16,(base-PB-c.pt)/2),sp(v(c.j,'parc')),'#2a7e7e',sm)}
 // dégradé des raccordés et fondus des bords : identifiants propres à la card (deux Sankeys en flux dans la page)
 const xl=L+slot*.45,xr=W-R-slot*.45;
 sv.innerHTML=`<defs><linearGradient id="${id}-g" x1="0" x2="1"><stop offset="0" stop-color="#1423dc"/><stop offset="1" stop-color="#4bc3c3"/></linearGradient>`+
  `<linearGradient id="${id}-fl" gradientUnits="userSpaceOnUse" x1="${L}" x2="${xl}"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>`+
  `<linearGradient id="${id}-fr" gradientUnits="userSpaceOnUse" x1="${xr}" x2="${W-R}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`+
  `<mask id="${id}-ml" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${id}-fl)"/></mask>`+
  `<linearGradient id="${id}-fv" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${base-PB}" y2="${base}"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`+
  `<mask id="${id}-mv" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${id}-fv)"/></mask>`+
  `<mask id="${id}-mr" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${id}-fr)"/></mask></defs>`+
  `<g mask="url(#${id}-mv)"><g mask="url(#${id}-ml)">${fe.L}</g><g mask="url(#${id}-mr)">${fe.R}</g>`+fl+nd+'</g>'+lb+hf+hn+hs;
 // survol : met en avant le flux ou le nœud survolé ; info-bulle avec la valeur
 sv.querySelectorAll('.fxh').forEach(h=>{const el=document.getElementById(h.dataset.r);
  h.onmousemove=e=>{sv.classList.add('hv');el.classList.add('hov');showTip(e,decodeURIComponent(h.dataset.t))};
  h.onmouseleave=()=>{sv.classList.remove('hv');el.classList.remove('hov');hideTip()}});
 // légende : isoler un type de flux (nouveau clic : tous)
 card.querySelectorAll('.fxt button').forEach(b=>{b.classList.toggle('on',b.dataset.k===s.fk);b.onclick=()=>{s.fk=b.dataset.k===s.fk?'all':b.dataset.k;drawFlux(card,s)}})}
// la card Sankey est unique : elle vit dans la Synthèse et se déplace dans « Projets en attente » quand on y choisit cette vue
let skHome=null;const sankeyCard=()=>{const c=document.getElementById('c').closest('.card');if(!skHome)skHome={p:c.parentNode,n:c.nextSibling};return c};
function restoreSankey(){if(!skHome)return;const c=document.getElementById('c').closest('.card');if(c.parentNode!==skHome.p)skHome.p.insertBefore(c,skHome.n)}
function colChart(tab){const s=ST[tab],host=document.getElementById('cc-'+tab),views=VIEWS(tab,s);let v=views.find(x=>x.k===s.view)||views[0];
 host.querySelector('.vrow').innerHTML=views.map(x=>`<button class="vi ${x.k===v.k?'on':''}" data-v="${x.k}"><span class="pv"><svg width="70" height="70" viewBox="0 0 70 70">${THUMB[x.k]}</svg></span><span class="tx">${x.label}</span></button>`).join('');
 host.querySelector('.vl .lab span').textContent=views.length+' graphiques';
 host.querySelectorAll('.vi').forEach(b=>b.onclick=()=>{s.view=b.dataset.v;s.sel=new Set();colChart(tab)});
 const es=v.k==='es',sx=host.querySelector('.seg.stt');if(sx)sx.closest('.f').hidden=es;
 if(!es&&(s.rep==='stk'||s.rep==='flux'))s.rep='evo';
 host.querySelectorAll('.seg.rep button').forEach(b=>{if(b.dataset.v==='stk'||b.dataset.v==='flux')b.hidden=!es;if(b.dataset.v==='evo')b.lastChild.textContent=es?'Colonnes':'Évolution'});
 if(es)v={...v,sankey:s.rep==='stk'?1:0,flux:s.rep==='flux'?1:0};
 const fk=document.getElementById('fxk');if(fk)fk.hidden=!(tab==='projets'&&v.flux);document.getElementById('c').closest('.card').hidden=!v.sankey;
 if(v.sankey){host.querySelectorAll('.maponly').forEach(x=>x.hidden=true);host.querySelectorAll('.seg.rep button').forEach(b=>b.classList.toggle('on',b.dataset.v===s.rep));host.querySelector('.card').hidden=true;
  const sk=sankeyCard();host.appendChild(sk);sk.hidden=false;unit=s.unit;
  if(!avail(TERR)){naCard(sk);return}sk.classList.remove('na');ALL=buildAll(s);draw();return}
 if(v.flux){restoreSankey();host.querySelectorAll('.maponly').forEach(x=>x.hidden=true);host.querySelectorAll('.seg.rep button').forEach(b=>b.classList.toggle('on',b.dataset.v===s.rep));host.querySelector('.card').hidden=true;
  if(!avail(TERR)){naCard(fk);return}fk.classList.remove('na');drawFlux(fk,s);return}
 restoreSankey();const card=host.querySelector('.card');card.hidden=false;host.querySelectorAll('.filters .f.sc').forEach(x=>x.hidden=false);
 host.querySelectorAll('.seg.rep button').forEach(b=>b.classList.toggle('on',b.dataset.v===s.rep));
 renderView(tab,card,s,v,()=>colChart(tab))}
// rendu d'une vue (évolution ou carte) dans une card : onglets, et moitiés des cards côte à côte de la Synthèse
function renderView(key,card,s,v,redraw){card._xhUsed=0;
 // Synthèse (filtres communs) : le filtre sur la dimension représentée active les color tags correspondants (et inversement)
 const tgd=s.tagf&&DIMV[v.k],fv=se=>tgd==='inj'?se.k:String(se.n);
 if(tgd)s.sel=s[tgd]?new Set(v.series.filter(se=>s[tgd].has(fv(se))).map(se=>se.k)):new Set();
 if(s._root)['fil','tr','inj','sto'].forEach(d=>{const e=s._root.querySelector('.dd.'+d);if(e)e.closest('.f').hidden=DIMV[v.k]===d});const isMap=s.rep==='map',one=(isMap&&v.single)||v.one;
 card.querySelectorAll('.maponly').forEach(x=>x.hidden=!isMap);
 s.lo=v.flow?1:0;if(s.mq<s.lo)s.mq=s.lo;const pe=card.querySelector('.vsw');if(pe){if(!pe._sl)pe._sl=makeValueSlider(pe,()=>s.mq,x=>{s.mq=x;redraw()},()=>s.lo||0);if(isMap)pe._sl.render()}
 if(!avail(TERR)){card.querySelector('.ct h2 .t').textContent=isMap?v.mapTitle:v.title;naCard(card);return}
 card.classList.remove('na');card.classList.toggle('ismap',isMap);
 card.querySelectorAll('.sl,.kq,.kpi,.ytitle').forEach(x=>x.style.display=isMap?'none':'');
 // carte des vues non additives (stock et flux mêlés) : une seule série à la fois
 if(one&&s.sel.size!==1)s.sel=new Set([v.series[0].k]);
 card.querySelector('.ct h2 .t').textContent=isMap?v.mapTitle:v.title;card.querySelector('.ytitle').textContent=v.y(s);
 const vis=k=>s.sel.size===0||s.sel.has(k);
 const tg=card.querySelector('.tags');tg.innerHTML=(one?'':`<button data-s="all" class="${s.sel.size?'':'on'}">${v.series.length>4?'Toutes':'Tous'}</button>`)+v.series.map(x=>`<button data-s="${x.k}" class="${s.sel.has(x.k)?'on':''}"><i style="background:${x.c}"></i>${x.l}</button>`).join('');
 tg.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.s;if(one)s.sel=new Set([k]);else if(k==='all')s.sel.clear();else{s.sel.has(k)?s.sel.delete(k):s.sel.add(k);if(s.sel.size===v.series.length)s.sel.clear()}redraw()});
 if(tgd)tg.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.s;let cur=s[tgd]?new Set(s[tgd]):null;
  if(k==='all')cur=null;else{const val=fv(v.series.find(x=>x.k===k));if(!cur)cur=new Set([val]);else cur.has(val)?cur.delete(val):cur.add(val);if(!cur.size||cur.size===v.series.length)cur=null}
  s.tagSet(tgd,cur)});
 if(isMap){drawMap(key,card,v,v.series.filter(x=>vis(x.k)),s);return}
 const val=v.data(s),ser=v.series.filter(x=>vis(x.k));
 // tous les trimestres de la période choisie
 let idx=[];for(let i=Math.max(s.a,v.flow?1:0);i<=s.b;i++)idx.push(i);
 // largeur réelle du conteneur : textes à taille constante, en pleine largeur comme dans une moitié de card
 const pw=card.querySelector('.plot').getBoundingClientRect().width,W=pw>0?Math.round(pw):1320,H=(W<900?340:420)+(card._xh||0),L=64,R=8,T=12,AX=30,base=H-AX,n=idx.length,ncol=Math.max(...v.series.map(x=>x.col||0))+1;card._xhUsed=card._xh||0;
 const st=idx.map(qi=>{const c=[...Array(ncol)].map(()=>({p:0,ng:0}));ser.forEach(x=>{const y=val(qi,x),cc=c[x.col||0];if(y>=0)cc.p+=y;else cc.ng+=y});return c});
 let mx=Math.max(0,...st.flat().map(c=>c.p)),mn=Math.min(0,...st.flat().map(c=>c.ng));if(mx===mn)mx=1;
 const step=niceStep((mx-mn)/4),top=Math.ceil(mx/step)*step,bot=Math.floor(mn/step)*step,Y=y=>T+(top-y)/(top-bot)*(base-T);
 const slot=(W-L-R)/n,cw=ncol>1?Math.min(40,slot*.3):Math.min(64,slot*.5),gap=ncol>1?4:0,X=(i,c)=>L+slot*i+slot/2-(ncol*cw+(ncol-1)*gap)/2+c*(cw+gap);
 let g='';for(let y=bot;y<=top+1e-9;y+=step){const yy=Y(y);g+=`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="${y===0&&bot<0?'#9ea5f2':'#dadcfc'}"/><text x="${L-8}" y="${yy+4}" text-anchor="end" font-size="11" fill="#3b3c45">${sp(y)}</text>`}
 const every=Math.ceil(n/Math.max(2,Math.floor((W-L)/100)));let cols='',defs='';const r=8;
 idx.forEach((qi,i)=>{let grp='';for(let c=0;c<ncol;c++){const x=X(i,c);let yp=Y(0),yn=Y(0);const segs=[];
  (v.mirror?ser.filter(z=>(z.col||0)===c):[...ser.filter(z=>(z.col||0)===c)].reverse()).forEach(z=>{const y=val(qi,z);if(y>=0){const h=Y(0)-Y(y);segs.push(`<rect x="${x}" y="${yp-h}" width="${cw}" height="${h}" fill="${z.c}"/>`);yp-=h}});
  ser.filter(z=>(z.col||0)===c).forEach(z=>{const y=val(qi,z);if(y<0){const h=Y(y)-Y(0);segs.push(`<rect x="${x}" y="${yn}" width="${cw}" height="${h}" fill="${z.c}"/>`);yn+=h}});
  if(!segs.length)continue;const id=`cp${key}${i}${c}`,rr=Math.min(r,cw/2);
  const path=`M${x},${yp+rr}Q${x},${yp} ${x+rr},${yp}L${x+cw-rr},${yp}Q${x+cw},${yp} ${x+cw},${yp+rr}L${x+cw},${yn-(yn>Y(0)?rr:0)}`+(yn>Y(0)?`Q${x+cw},${yn} ${x+cw-rr},${yn}L${x+rr},${yn}Q${x},${yn} ${x},${yn-rr}`:`L${x},${yn}`)+'Z';
  defs+=`<clipPath id="${id}"><path d="${yp<Y(0)?path:path}"/></clipPath>`;
  grp+=`<path class="ol" d="${path}" fill="#fff" stroke="#fff" stroke-width="6" filter="url(#sh2${key})"/><g clip-path="url(#${id})">${segs.join('')}</g>`}
  cols+=`<g class="cg" data-i="${i}">${grp}</g>`;
  if(i%every===0||(i===n-1&&(n-1)%every>=every/2))cols+=`<text x="${L+slot*i+slot/2}" y="${base+20}" text-anchor="middle" font-size="12" font-weight="600" fill="#3b3c45">${ql(Q[qi])}</text>`});
 const zones=idx.map((_,i)=>`<rect class="z" data-i="${i}" x="${L+slot*i}" y="${T}" width="${slot}" height="${base-T}" fill="transparent"/>`).join('');
 const svg=card.querySelector('.plot');svg.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="100%"><defs><filter id="sh2${key}" x="-50%" y="-20%" width="200%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#aeb1b7" flood-opacity=".5"/></filter>${defs}</defs>${g}${cols}${zones}</svg>`;
 const sv=svg.querySelector('svg');
 sv.querySelectorAll('.z').forEach(z=>{const i=+z.dataset.i,qi=idx[i];
  z.onmousemove=e=>{sv.querySelectorAll('.cg').forEach(c=>{const on=+c.dataset.i===i;c.classList.toggle('hov',on);c.classList.toggle('muted',!on)});
   const pq=qi-4;let h=`<div class="g"><div class="hd"></div><div class="ch">${ql(Q[qi])}</div><div class="cv">${pq>=0?'vs '+ql(Q[pq]):''}</div><div class="gap"></div>`,tot=0;
   ser.forEach((z,k)=>{const y=val(qi,z),yp=pq>=(v.flow?1:0)?val(pq,z):null;tot+=y;if(k)h+='<div class="sep"></div>';h+=`<div class="lb"><span class="sw" style="background:${z.c}"></span>${z.l}</div><div>${sp(y)}${s.unit==='mw'?' MW':''}</div><div>${evoTxt(Math.abs(y),yp==null?null:Math.abs(yp))}</div>`});
   if(ser.length>1&&!v.k.startsWith('io'))h+=`<div class="sep"></div><div class="lb tot">Total</div><div class="tot">${sp(tot)}${s.unit==='mw'?' MW':''}</div><div></div>`;
   showTip(e,h+'</div>')};
  z.onmouseleave=()=>{sv.querySelectorAll('.cg').forEach(c=>c.classList.remove('hov','muted'));hideTip()}});
 card.querySelector('.kq').textContent='Au '+ql(Q[s.b]);card.querySelector('.kpi').innerHTML=v.kpis(s,s.b);
 if(!card._sl)card._sl=makeSlider(card.querySelector('.sl'),()=>[s.a,s.b],(a,b)=>{s.a=a;s.b=b;redraw()},2);card._sl.render();}


/* ---------- graphique indisponible (maille non disponible sur cette page) ---------- */
function naCard(card){card.classList.add('na');let ph=card.querySelector('.naph');if(!ph){ph=document.createElement('div');ph.className='naph';(card.querySelector('.ct')||card.querySelector('h2')).after(ph)}
 const u=upper(TERR);ph.innerHTML=`<span class="ms">location_off</span><b>Graphique indisponible</b><p>Essayez la maille supérieure disponible : <a data-up>${u.nom}<span class="ms f">location_on</span></a></p><small>Mailles disponibles pour ce graphique pour Réseau Enedis :<br>Département · Région · France</small>`;
 ph.querySelector('[data-up]').onclick=()=>selectTerr(u)}

/* ---------- carte choroplèthe (techno de prod : SVG + d3-geo, projection conique conforme) ---------- */
// Theme colors (variables Figma « theme-scale-1…6 ») : échelles des cartes
const SCALES={BleuEnedis:['#daddfc','#9ea5f2','#4d59ef','#1423dc','#0f1aa4','#070d4f'],Turquoise:['#e8f7f7','#bee9e9','#85d6d6','#4bc3c3','#37a4a4','#2a7e7e'],Jaune:['#fff6e0','#ffe3a3','#ffce5c','#ffc328','#f5ab00','#805900'],
 BleuMoyen:['#e5f1fb','#b1d4f2','#6fb1e7','#2382d2','#1f73b7','#18578c'],VertEnedis:['#f7fbef','#d5ebad','#b6dc6f','#96cd32','#5a7b1e','#3c5214'],Orange:['#fceae3','#f6c1ac','#f19f7e','#eb6e3c','#e85921','#943510'],Violet:['#efe8f8','#d9c9ee','#b89bdf','#8755c8','#743dbd','#43236c']};
const SCALE_OF=c=>{c=(c||'').toLowerCase();for(const k in SCALES)if(SCALES[k].includes(c))return SCALES[k];return null};
// variantes les plus contrastées de l'échelle selon le nombre de tranches (indices dans theme-scale-1…6)
const PICK={1:[3],2:[1,5],3:[1,3,5],4:[1,2,4,5],5:[1,2,3,4,5]},pickScale=(sc,n)=>PICK[Math.max(1,Math.min(5,n))].map(i=>sc[i]);
const PAL=SCALES.BleuEnedis.slice(1),NOD='#e9ebec',GOLD='#ffc328';
// d3 attend des anneaux extérieurs dans le sens horaire : on corrige les géométries inversées
const rewind=f=>{if(d3.geoArea(f)>2*Math.PI){const rv=p=>p.map(r=>r.slice().reverse());f.geometry.coordinates=f.geometry.type==='Polygon'?rv(f.geometry.coordinates):f.geometry.coordinates.map(rv)}return f};
GEO.dep.features.forEach(rewind);GEO.reg.features.forEach(rewind);
// agrégat cartographique : pour chaque série active, sa mesure et son filtre de lignes (v.rs), au trimestre qi
// (« Nouvelles installations » : différence avec le trimestre précédent)
function mapAgg(s,v,ser,qi,u,cf,nc){if(qi<0||(v.flow&&qi<1))return null;const o=[...Array(nc)].map(()=>new Float64Array(CUBE.dep.length)),defs=ser.map(se=>v.rs(se));
 for(const r of CUBE.r){const q=r[0];if((q!==qi&&q!==qi-1)||!pass(r,s))continue;
  for(const d of defs){if(d.calc||(q!==qi&&!d.delta)||!d.f(r))continue;o[cf?cf(r):0][r[1]]+=(q===qi?1:-1)*r[M[d.m]+u]}}
 defs.forEach(d=>{if(!d.calc)return;const D=CUBE.dep.length,z=()=>new Float64Array(D),b={parc:z(),parc0:z(),fa:z(),in:z(),out:z()};
  for(const r of CUBE.r){const q=r[0];if((q!==qi&&q!==qi-1)||!pass(r,s)||!d.f(r))continue;
   if(q===qi){for(const m of ['parc','fa','in','out'])b[m][r[1]]+=r[M[m]+u]}else b.parc0[r[1]]+=r[M.parc+u]}
  for(let i=0;i<D;i++)o[cf?0:0][i]+=d.calc(b,i)});
 return o}
// 5 tranches max, bornes entières arrondies (DVZ-180, DV-GEN-040)
function breaks(vals){const v=vals.filter(x=>x>0).sort((a,b)=>a-b);if(v.length<2)return [];
 const q=p=>v[Math.min(v.length-1,Math.floor(p*v.length))],rnd=x=>{if(x<10)return Math.max(1,Math.round(x));const p=Math.pow(10,Math.floor(Math.log10(x))-1);return Math.max(p,Math.round(x/p/5)*5*p)};
 return [...new Set([.2,.4,.6,.8].map(p=>rnd(q(p))))].sort((a,b)=>a-b).filter(b=>b>v[0]&&b<=v[v.length-1])}
function drawMap(tab,card,v,ser,s){s=s||ST[tab];const qi=s.mq,qp=qi-4,nb=s.unit==='nb',sm=s;
 const reg=TERR.t==='reg'?TERR.code:TERR.t==='dep'?DEPREG[TERR.code]:null,lvl=reg?'dep':'reg';
 const feats=reg?GEO.dep.features.filter(f=>DEPREG[f.properties.code]===reg):GEO.reg.features;
 const zv=(code,a)=>!a?null:lvl==='dep'?a[DEPI[code]]:(REGD[code]||[]).reduce((x,i)=>x+a[i],0);
 const tot=(lv,a)=>!a?null:lv.t==='fr'?a.reduce((x,y)=>x+y,0):lv.t==='reg'?REGD[lv.code].reduce((x,i)=>x+a[i],0):a[DEPI[lv.code]];
 const W=715,H=500,un=nb?'':' MW',lv=chain(TERR).filter(avail);
 // nuances de la pastille choisie (série unique) ; sinon palette bleue par défaut
 const base=ser.length===1&&!/gradient/.test(ser[0].c)?ser[0].c:null;
 // échelle du thème de la pastille (Theme colors) ; couleur hors thèmes : 6 tons interpolés autour d'elle
 const SC=base?(SCALE_OF(base)||[.85,.6,.3,0,-.3,-.55].map(t=>d3.color(t>=0?d3.interpolateLab(base,'#ffffff')(t):d3.interpolateLab(base,'#101014')(-t)).formatHex())):SCALES.BleuEnedis;
 let zs,col,lt,leg,kf,tipRows;
 {const A=mapAgg(sm,v,ser,qi,nb?1:0,null,1),B=mapAgg(sm,v,ser,qp,nb?1:0,null,1),va=A&&A[0],vp=B&&B[0];
  zs=feats.map(f=>({f,c:f.properties.code,n:f.properties.nom,v:zv(f.properties.code,va),p:zv(f.properties.code,vp)}));
  // échelle de couleurs fixe : calculée sur les valeurs de toutes les périodes (elle ne bouge pas quand on change de trimestre)
  const ck=JSON.stringify([TERR.t,TERR.code,v.k,v.title,ser.map(x=>x.k),sm.unit,...['fil','inj','tr','sto'].map(k=>sm[k]?[...sm[k]].sort():null)]);
  if(!card._sc||card._sc.k!==ck){const all=[];for(let q=v.flow?1:0;q<NQ;q++){const X=mapAgg(sm,v,ser,q,nb?1:0,null,1);if(X)feats.forEach(f=>{const x=zv(f.properties.code,X[0]);if(x!=null)all.push(x)})}card._sc={k:ck,all}}
  const ALLV=card._sc.all;
  const br=breaks(ALLV),nbin=br.length+1,cols=pickScale(SC,nbin);
  // valeurs négatives (baisse du parc) : échelle divergente, tons orangés (DVZ-094)
  const mn=ALLV.reduce((m,x)=>Math.min(m,x),0),nb2=mn<0?(()=>{const h=-mn/2,p=Math.pow(10,Math.floor(Math.log10(h)));return [-Math.max(1,Math.round(h/p)*p)]})():null,NEG=[SCALES.Orange[5],SCALES.Orange[1]];
  col=z=>z.v==null?NOD:z.v<0?(nb2&&z.v<nb2[0]?NEG[0]:NEG[1]):cols[br.filter(b=>z.v>=b).length];
  lt=v.y(sm);
  const ng=mn<0?2:0;
  leg=`<div class="leg" style="height:${(nbin+ng)*40}px">${ng?`<i${negCls(NEG[0])} style="background:${NEG[0]}"></i><i${negCls(NEG[1])} style="background:${NEG[1]}"></i><span style="top:0">${sp(mn)}</span><em style="top:40px"></em><span style="top:40px">${sp(nb2[0])}</span><em style="top:80px"></em>`:''}${cols.map(c=>`<i style="background:${c}"></i>`).join('')}<span style="top:${ng*40}px">0</span>${br.map((b,i)=>`<em style="top:${(i+1+ng)*40}px"></em><span style="top:${(i+1+ng)*40}px">${sp(b)}</span>`).join('')}<span style="top:${(nbin+ng)*40}px">+</span></div>`;
  const kdesc=lt.replace(/,? en MW$/,'')+(ser.length<v.series.length?' – '+ser.map(x=>x.l.toLowerCase()).join(', '):'');
  // chiffre clé de la maille courante seulement (pas celui des mailles supérieures)
  kf=lv.slice(-1).map(l=>{const a=tot(l,va),b=tot(l,vp),e=b?(a-b)/b*100:null,ic=e==null||Math.abs(e)<.05?'east':e>0?'north_east':'south_east';
   return `<div class="kfm"><b>${l.nom}</b><p>${kdesc}</p><div class="num"><span class="ar"><span class="ms">${ic}</span></span><strong>${sp(a)}<small>${un}</small></strong></div>${e==null?'':`<p class="ev">${evoTxt(a,b)} entre ${ql(Q[qp])} et ${ql(Q[qi])}</p>`}</div>`}).join('');
  tipRows=z=>`<div class="rw"><span class="sw" style="background:${col(z)}"></span>${z.n} : <b>${sp(z.v)}${un}</b>${z.p!=null?` <span>${evoTxt(z.v,z.p)}</span>`:''}</div>`}
 const proj=d3.geoConicConformal().center([2.454071,46.279229]).parallels([44,49]).fitExtent([[0,0],[W,H]],{type:'FeatureCollection',features:feats}),path=d3.geoPath(proj);
 // cadrage serré sur le territoire (pas de marge autour de la carte)
 const bb=path.bounds({type:'FeatureCollection',features:feats}),VB=`${bb[0][0]} ${bb[0][1]} ${bb[1][0]-bb[0][0]} ${bb[1][1]-bb[0][1]}`;
 const sel=TERR.t==='dep'?zs.find(z=>z.c===TERR.code):null;
 const svg=`<svg viewBox="${VB}" style="overflow:visible" role="img" aria-label="${card.querySelector('.ct h2 .t').textContent}"><g class="zs">${zs.map((z,i)=>`<path class="z" data-i="${i}" d="${path(z.f)}" fill="${col(z)}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`).join('')}</g><defs>${NEGPAT('ngm-'+tab)}</defs><g class="zng" pointer-events="none">${zs.filter(z=>z.v!=null&&z.v<0).map(z=>`<path d="${path(z.f)}" fill="${negFill('ngm-'+tab,col(z))}"/>`).join('')}</g>${sel?`<mask id="selout-${tab}"><rect x="-50" y="-50" width="${W+100}" height="${H+100}" fill="#fff"/><path d="${path(sel.f)}" fill="#000"/></mask><path class="gold" d="${path(sel.f)}" fill="none" stroke="${GOLD}" stroke-opacity=".7" stroke-width="16" stroke-linejoin="round" mask="url(#selout-${tab})" pointer-events="none"/>`:''}</svg>`;
 const plot=card.querySelector('.plot');plot.innerHTML=`<div class="mapw"><div class="mz">${svg}</div><div class="mside"><p class="mq">Au ${ql(Q[qi])}</p><p class="lt">${lt}</p>${leg}${kf}</div></div>`;
 const g=plot.querySelector('.zs');
 g.querySelectorAll('path.z').forEach(p=>{const z=zs[+p.dataset.i];
  p.onmousemove=e=>{if(!p.classList.contains('hov')){g.querySelectorAll('.hov').forEach(x=>x.classList.remove('hov'));p.classList.add('hov');g.appendChild(p)}
   showTip(e,`<div class="mt"><div class="hd">${ql(Q[qi])}${z.p!=null?` <span>comparé à ${ql(Q[qp])}</span>`:''}</div>${tipRows(z)}</div>`)};
  p.onmouseleave=()=>{p.classList.remove('hov');hideTip()};
  // Click tooltip (Graph tooltip, Type = Click on map) : reste ouvert, lien pour choisir le territoire
  p.onclick=e=>{e.stopPropagation();hideTip();const t={t:lvl==='reg'?'reg':'dep',code:z.c,nom:z.n},cur=tk(t)===tk(TERR);
   const ct=document.getElementById('ctip');ct.innerHTML=`<b>${z.n}</b><hr><div class="rw"><span class="sw" style="background:${col(z)}"></span>${sp(z.v)}${un}${z.p!=null?` <span class="ev">${evoTxt(z.v,z.p)} vs ${ql(Q[qp])}</span>`:''}</div>`+(cur?'':`<hr><a role="button" tabindex="0">Choisir ce territoire<span class="ms">chevron_right</span></a>`);
   ct.hidden=false;const w=ct.offsetWidth,h=ct.offsetHeight;let x=e.clientX+12,y=e.clientY+12;if(x+w>innerWidth-8)x=e.clientX-12-w;if(y+h>innerHeight-8)y=e.clientY-12-h;ct.style.left=x+'px';ct.style.top=y+'px';
   const l=ct.querySelector('a');if(l){l.onclick=ev=>{ev.stopPropagation();ct.hidden=true;selectTerr(t)};l.onkeydown=ev=>{if(ev.key==='Enter')l.click()}}}});}

/* ---------- filtres de page ---------- */
// root / s : bloc de filtres et état propres (Graph cards du Split view de la Synthèse) ; par défaut, ceux de l'onglet
function bindFilters(tab,redraw,root,s){s=s||ST[tab];root=root||document.querySelector(`[data-tab="${tab}"] .filters`);
 segm(root.querySelector('.seg.unit'),()=>s.unit,v=>{s.unit=v;redraw()});
 const AL=s.AL||{};
 msel(root.querySelector('.dd.sto'),[['o','Avec stockage'],['n','Sans stockage']],()=>s.sto,v=>{s.sto=v},redraw,0,AL.sto||'Avec et sans');
 msel(root.querySelector('.dd.inj'),INJ,()=>s.inj,v=>{s.inj=v},redraw,0,AL.inj);
 const mr=root.querySelector('.seg.msr');if(mr)segm(mr,()=>s.ms,v=>{s.ms=v;redraw()});
 const sx=root.querySelector('.seg.stt');if(sx)segm(sx,()=>s.st,v=>{s.st=v;redraw()});
 const rp=root.querySelector('.seg.rep');if(rp)segm(rp,()=>s.rep,v=>{s.rep=v;redraw()});
 const fl=root.querySelector('.dd.fil');if(fl)msel(fl,FIL.map(([k,l],n)=>[String(n),l]),()=>s.fil,v=>{s.fil=v},redraw,1,AL.fil);s._root=root;
 const tr=root.querySelector('.dd.tr');if(tr)msel(tr,[0,1,2,3].map(i=>[String(i),TRL[i]]),()=>s.tr,v=>{s.tr=v},redraw,1,AL.tr);}
// Synthèse : moitiés des cards côte à côte (parc par filière | Sankey ; carte des nouvelles installations | répartition par puissance),
// vues de l'onglet Installations raccordées, avec les filtres de la Synthèse ; période par défaut : 8 derniers trimestres, comme le Sankey
// chaque Graph card a ses propres filtres (Filters slot) : état et bloc de filtres par card ; le Sankey garde ST.synthese
const SY=[{k:'sy1',view:'hist',ms:'parc',rep:'evo'},{k:'sy3',view:'inj',ms:'new',rep:'map'},{k:'sy4',view:'power',ms:'parc',rep:'evo'}].map(o=>({...o,unit:'mw',fil:null,inj:null,tr:null,sto:null,sel:new Set(),a:Math.max(0,NQ-8),b:NQ-1,mq:NQ-1,lo:0}));
const syOne=s=>{renderView(s.k,document.getElementById(s.k),s,VIEWS('installations',s).find(x=>x.k===s.view),()=>syOne(s));queueFit()};
const renderSy=()=>SY.forEach(syOne);
// Split view : les graphiques prennent toute la hauteur de la plus haute des deux cards (hauteur ajoutée au graphique de la plus courte) ;
// cards l'une sous l'autre : pas d'ajout. Les vues qui ne s'étirent pas (carte) gardent leur hauteur.
const RD={sy1:()=>syOne(SY[0]),sy2:()=>drawSy2(),sy3:()=>syOne(SY[1]),sy4:()=>syOne(SY[2])};
let fitQ=0;window.queueFit=()=>{if(fitQ)return;fitQ=requestAnimationFrame(()=>{fitQ=0;fitSplit()})};
function fitSplit(){document.querySelectorAll('.spv').forEach(sp=>{if(!sp.offsetParent)return;
 const cs=[...sp.querySelectorAll(':scope>.gcs>.card')],two=getComputedStyle(sp).gridTemplateColumns.split(' ').length>1;
 sp.style.alignItems='start';const nat=cs.map(c=>c.parentNode.getBoundingClientRect().height-(c._xhUsed||0));sp.style.alignItems='';
 const t=Math.max(...nat);cs.forEach((c,i)=>{const x=two?Math.round(t-nat[i]):0;if(Math.abs(x-(c._xh||0))>2){c._xh=x;if(RD[c.id])RD[c.id]()}})})}
addEventListener('resize',queueFit);
// Synthèse : Sankey en flux (card sy2) à la place du Sankey empilé, qui reste disponible dans « Projets en attente »
const drawSy2=()=>{const c=document.getElementById('sy2');if(!avail(TERR)){naCard(c);return}c.classList.remove('na');drawFlux(c,ST.synthese);queueFit()};
const syAll=()=>{const f=ST.synthese;SY.forEach(o=>{o.unit=f.unit;o.fil=f.fil;o.inj=f.inj;o.tr=f.tr;o.sto=f.sto;o.tagf=1});drawSy2();renderSy()};
{const f=ST.synthese;SY.forEach(o=>{o.unit=f.unit;o.fil=f.fil;o.inj=f.inj;o.tr=f.tr;o.sto=f.sto})}  // filtres issus de l'URL
SY.forEach(o=>{o.tagf=1;o.tagSet=(d,v)=>{ST.synthese[d]=v;const dd=document.querySelector('#f-syn .dd.'+d);if(dd&&dd._paint)dd._paint();syAll()}});
ST.synthese.AL={fil:'Toutes filières',inj:'Avec et sans autoconsommation',tr:'Toutes puissances',sto:'Avec et sans stockage'};
bindFilters('synthese',syAll,document.getElementById('f-syn'));
// Split view : filtres en mode mobile (Filters Expand). Desktop (≥ 960 px) : liste déroulante sous le champ ; mobile : Modal mobile alignée en bas.
// Déclencheur : « Options du graphique » (Close) ; si des filtres diffèrent de leur valeur par défaut, libellé au-dessus,
// résumé « Filtre : valeur, … » et badge du nombre de filtres modifiés (Close filled). Fermeture : ✕ (mobile), Esc, clic en dehors.
const isMob=()=>matchMedia('(max-width:959px)').matches;
document.querySelectorAll('.gcs').forEach(g=>{const fx=g.querySelector('.fx');if(!fx)return;const b=fx.querySelector('.fxb'),m=g.querySelector('.mdl'),fl=m.querySelector('.filters');fx.appendChild(m);
 const vals=()=>[...fl.querySelectorAll(':scope>.f')].map(f=>{const l=f.querySelector('.lab').firstChild.textContent.trim(),o=f.querySelector('.seg button.on'),v=o?o.textContent:f.querySelector('.fld .v').textContent;return[l,v]});
 const def=vals().map(x=>x[1]);
 const upd=()=>{const ch=vals().filter((x,i)=>x[1]!==def[i]);fx.classList.toggle('on',ch.length>0);
  b.querySelector('.v').textContent=ch.length?ch.map(([l,v])=>l+' : '+v.charAt(0).toLowerCase()+v.slice(1)).join(', '):'Options du graphique';
  const bd=b.querySelector('.bdg');bd.hidden=!ch.length;bd.textContent=ch.length};
 new MutationObserver(upd).observe(fl,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class']});
 let last=null;
 const close=()=>{if(m.hidden)return;closeAll();m.hidden=true;document.documentElement.style.overflow='';b.setAttribute('aria-expanded','false');(last||b).focus()};
 b.setAttribute('aria-expanded','false');
 b.onclick=e=>{e.stopPropagation();if(!m.hidden){close();return}last=b;m.setAttribute('aria-modal',String(isMob()));m.hidden=false;if(isMob())document.documentElement.style.overflow='hidden';b.setAttribute('aria-expanded','true');const f=fl.querySelector('button');if(f)f.focus()};
 m.querySelector('.cls').onclick=close;
 m.addEventListener('click',e=>{if(!e.target.closest('.mdc,.mdx'))close()});
 document.addEventListener('click',e=>{if(!m.hidden&&!fx.contains(e.target))close()});
 // Esc : ferme d'abord une liste déroulante ouverte, sinon la modal
 document.addEventListener('keydown',e=>{if(e.key!=='Escape'||m.hidden)return;if(m.querySelector('.panel.on'))return;close()},true);
 // focus maintenu dans la modal (mobile)
 m.addEventListener('keydown',e=>{if(e.key!=='Tab'||!isMob())return;const t=[...m.querySelectorAll('button,[tabindex="0"]')].filter(x=>x.offsetParent);if(!t.length)return;const a=t[0],z=t[t.length-1];
  if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}});
 upd()});
bindFilters('installations',()=>colChart('installations'));
bindFilters('projets',()=>colChart('projets'));
bindMenus(document);

__PLACESWITCH__
/* ---------- onglets ---------- */
const NAMES={synthese:'Synthèse',installations:'Installations raccordées',projets:'Projets en attente'};
function route(){const t=(location.hash||'#synthese').slice(1);const tab=NAMES[t]?t:'synthese';
 document.querySelectorAll('[data-tab]').forEach(x=>x.hidden=x.dataset.tab!==tab);
 document.querySelectorAll('.tabs a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+tab));
 document.getElementById('crumb').textContent=NAMES[tab];closeAll();hideTip();
 if(tab==='synthese'){restoreSankey();document.getElementById('c').closest('.card').hidden=true;drawSy2();renderSy()}else colChart(tab);
 syncURL()}
// Synthèse : « Voir dans l'onglet » ouvre le même graphique dans son onglet (vue, affichage, représentation)
const GO={sy1:['installations',{view:'hist',ms:'parc',rep:'evo'}],sy2:['projets',{view:'es',rep:'flux'}],sy3:['installations',{view:'inj',ms:'new',rep:'map'}],sy4:['installations',{view:'power',ms:'parc',rep:'evo'}]};
Object.entries(GO).forEach(([id,[tab,o]])=>{const a=document.querySelector('#'+id+' .cf .lk2');if(!a)return;a.href='#'+tab;
 a.innerHTML=`<span class="ms ">bar_chart</span>Voir dans « ${NAMES[tab]} » <span class="ms ">arrow_forward</span>`;
 a.onclick=e=>{e.preventDefault();Object.assign(ST[tab],o,{sel:new Set()});location.hash=tab;scrollTo(0,0)}});
// Synthèse : réinitialiser les filtres communs
document.getElementById('syrst').onclick=()=>{const f=ST.synthese;f.unit='mw';f.fil=f.inj=f.tr=f.sto=null;
 const r=document.getElementById('f-syn');r.querySelectorAll('.seg.unit button').forEach(b=>b.classList.toggle('on',b.dataset.v==='mw'));
 r.querySelectorAll('.dd').forEach(d=>d._paint&&d._paint());
 syAll();syRst()};
const syRst=()=>{const f=ST.synthese,h=f.unit==='mw'&&!f.fil&&!f.inj&&!f.tr&&!f.sto,el=document.getElementById('syrst');if(el.hidden!==h)el.hidden=h};
// observe les libellés des filtres (pas le bouton lui-même : pas de boucle)
new MutationObserver(syRst).observe(document.getElementById('f-syn'),{subtree:true,characterData:true,attributes:true,attributeFilter:['class']});syRst();
// hauteur de l'en-tête sticky : les filtres de la Synthèse se collent dessous
const navH=()=>{const n=document.querySelector('header.nav'),cs=getComputedStyle(n);document.documentElement.style.setProperty('--navh',(n.offsetHeight+parseFloat(cs.marginTop)+parseFloat(cs.marginBottom))+'px')};
const NAV=document.querySelector('header.nav'),SYF=document.getElementById('f-syn');
const onScroll=()=>{const st=scrollY>4;if(NAV.classList.contains('stk')!==st){NAV.classList.toggle('stk',st);navH()}  // hauteur finale (pas de transition) : bandeau collé sans interstice
 const h=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navh'))||0,stuck=!!SYF.offsetParent&&SYF.getBoundingClientRect().top<=h+1&&scrollY>4;
 if(SYF.classList.contains('stuck')!==stuck)SYF.classList.toggle('stuck',stuck)};
navH();addEventListener('resize',navH);addEventListener('scroll',onScroll,{passive:true});onScroll();
addEventListener('hashchange',route);refreshAll();
// toute interaction (filtres, tags, curseurs, vues) : URL remise à jour après le traitement
['click','input','change','pointerup','keyup'].forEach(ev=>document.addEventListener(ev,()=>setTimeout(syncURL,0),true));
document.getElementById('ld').hidden=true;
})().catch(e=>{console.error(e);const ld=document.getElementById('ld');ld.hidden=false;ld.innerHTML='Impossible de charger les données du prototype ('+e.message+').'});
