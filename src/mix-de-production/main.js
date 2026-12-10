(async()=>{
/* ---------- données (fichiers de l’artefact) ---------- */
const [CUBE,GEO,PL]=await Promise.all(['data/cube_dep.json','data/geo.json','data/places.json'].map(u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json()})));
const Q=CUBE.q,NQ=Q.length;
const FIL=[['pv','Photovoltaïque','#ffc328'],['eo','Éolien','#96cd32'],['hy','Hydraulique','#2382d2'],['bi','Bioénergies','#41a57d'],['co','Cogénération','#1d4938'],['st','Stockage','#eeb4e1'],['au','Autres','#aeb1b7']];
const INJ=[['t','Injection totale'],['s','Injection du surplus'],['a','Autoconsommation sans injection']];
const TRL=['Moins de 36 kVA','36 à 100 kVA','100 à 250 kVA','Plus de 250 kVA'];
const M={parc:6,fa:8,in:10,out:12},INJK=['t','s','a'];
const ST={synthese:{unit:'mw',inj:null,tr:null,sto:null},installations:{unit:'mw',inj:null,tr:null,sto:null,view:'hist',sel:new Set(),a:0,b:NQ-1,rep:'evo',mq:NQ-1},projets:{unit:'mw',inj:null,tr:null,sto:null,view:'hist',sel:new Set(),a:0,b:NQ-1,rep:'evo',mq:NQ-1}};
// ligne du cube : [trimestre, département, filière, modalité, tranche, stockage (0 oui / 1 non / 2 n.d.), parc MW, parc nb, attente MW, attente nb, entrées MW, entrées nb, sorties MW, sorties nb]
const pass=(r,s)=>!(s.inj&&!s.inj.has(INJK[r[3]]))&&(!s.tr||s.tr.has(String(r[4])))&&(!s.sto||(r[5]===0&&s.sto.has('o'))||(r[5]===1&&s.sto.has('n')));
// agrégat : m = clé de mesure, by = null | 1 (filière) | 2 (modalité) | 3 (tranche)
function agg(s,m,by){const n=by===1?7:by===2?3:by===3?4:1,o=Q.map(()=>new Array(n).fill(0)),c=M[m]+(s.unit==='mw'?0:1);
 for(const r of ROWS){if(!pass(r,s))continue;o[r[0]][by?r[by+1]:0]+=r[c];}return o}
/* ---------- territoires ---------- */
const DEPI={},REGD={};CUBE.dep.forEach((c,i)=>{DEPI[c]=i;(REGD[CUBE.reg[i]]=REGD[CUBE.reg[i]]||[]).push(i)});
const NOM={reg:Object.fromEntries(PL.reg),dep:Object.fromEntries(PL.dep.map(d=>[d[0],d[1]]))},DEPREG=Object.fromEntries(PL.dep.map(d=>[d[0],d[2]]));
const AV=['dep','reg','fr'],MAILLE={fr:'France',reg:'Région',dep:'Département',epci:'EPCI',com:'Commune'};
const FR={t:'fr',code:'FR',nom:'France'},tk=t=>t.t+':'+t.code;
const avail=t=>t.t==='fr'||(t.t==='reg'&&!!REGD[t.code])||(t.t==='dep'&&DEPI[t.code]!=null);
const store=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem(k));localStorage.setItem(k,JSON.stringify(v))}catch(_){return null}};
let TERR=store('obs.territoire')||FR,RECENTS=(store('obs.recents')||[]).slice(0,3),ROWS=CUBE.r;
const setRows=()=>{if(!avail(TERR)){ROWS=[];return}const ix=TERR.t==='dep'?new Set([DEPI[TERR.code]]):TERR.t==='reg'?new Set(REGD[TERR.code]):null;ROWS=ix?CUBE.r.filter(r=>ix.has(r[1])):CUBE.r};setRows();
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
  const L=(i,c,x,t)=>`<span class="${c}" style="left:${x}px;transform:translateX(${t})">${ql(Q[i])}</span>`;
  lb.innerHTML=(a>0?L(0,'mm',0,'0'):'')+(b<NQ-1?L(NQ-1,'mm',W(),'-100%'):'')+L(a,'se',xa,a===0?'0':'-10%')+L(b,'se',xb+16,b===NQ-1?'-100%':'-90%')};
 const hv=(el,on)=>el.classList.toggle('hv',on);
 [h1,h2,sl].forEach(el=>{el.onpointerenter=()=>hv(el,true);el.onpointerleave=()=>hv(el,false)});
 const drag=(el,fn,cls)=>{el.onpointerdown=e=>{e.preventDefault();e.stopPropagation();el.setPointerCapture(e.pointerId);const r=rs.getBoundingClientRect(),sx=e.clientX,[s0,s1]=get();(cls||el).classList.add('ac');
  el.onpointermove=m=>{fn(m.clientX-r.left,m.clientX-sx,s0,s1);render()};el.onpointerup=()=>{el.onpointermove=null;(cls||el).classList.remove('ac')}}};
 drag(h1,x=>{const[,b]=get();set(Math.min(idx(x),b-minSpan),b)},null);
 drag(h2,x=>{const[a]=get();set(a,Math.max(idx(x),a+minSpan))},null);
 drag(sl,(x,dx,s0,s1)=>{const d=Math.round(dx/(W()-16)*(NQ-1)),n=s1-s0,a=Math.max(0,Math.min(NQ-1-n,s0+d));set(a,a+n)},null);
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
const SKS=makeSlider(document.getElementById('sks'),()=>[i0,i1],(a,b)=>{i0=a;i1=b;draw()},2);
window.drawSlider=()=>SKS.render();
document.querySelectorAll('#tags button').forEach(b=>b.onclick=()=>{const s=b.dataset.s;if(s==='all')sel.clear();else{sel.has(s)?sel.delete(s):sel.add(s);if(sel.size===5)sel.clear();}
 document.querySelectorAll('#tags button').forEach(x=>x.classList.toggle('on',x.dataset.s==='all'?sel.size===0:sel.has(x.dataset.s)));draw()});
// chiffres clés d'ensemble (données non filtrées)
function overview(){const t={unit:'mw',inj:null,tr:null,sto:null},P=agg(t,'parc',1),F=agg(t,'fa',null),I=agg(t,'in',null),e=NQ-1,sum=a=>a.reduce((x,y)=>x+y,0);
 const pe=sum(P[e]),pp=sum(P[e-4]),gw=v=>v>=1000?(v/1000).toFixed(1).replace('.',','):sp(v),gu=v=>v>=1000?'GW':'MW';
 const K=[['bolt','Puissance raccordée',gw(pe),gu(pe)],['bolt','Puissance des projets en attente de raccordement',gw(F[e][0]),gu(F[e][0])],['electrical_services','Nouveaux projets',gw(I[e][0]),gu(I[e][0])],
  ['trending_up','Puissance raccordée depuis le '+ql(Q[e-4]),evoTxt(pe,pp).replace(' %',''),'%'],['trending_up','Évolution de la puissance en attente depuis le '+ql(Q[e-4]),evoTxt(F[e][0],F[e-4][0]).replace(' %',''),'%'],['solar_power','Part du solaire dans la puissance raccordée',(P[e][0]/pe*100).toFixed(1).replace('.',','),'%']];
 document.getElementById('kfo').innerHTML=K.map(k=>`<div class="kf"><span class="kic"><span class="ms f">${k[0]}</span></span><div><p>${k[1]}</p><b>${k[2]} <small>${k[3]}</small></b></div></div>`).join('');
 document.getElementById('kfoq').textContent='Au '+ql(Q[e]);}

/* ---------- Onglets : graphiques en colonnes ---------- */
const TRC=['#0f1aa4','#1423dc','#4d59ef','#9ea5f2'];
const MODC=['#9ea5f2','#1423dc','#070d4f'],INC=['#1d4938','#41a57d','#a6dbc4'],OUTC=['#5d5f68','#aeb1b7','#dee0e3'];
const u_=(s,mw,nb)=>s.unit==='mw'?mw:nb;
function VIEWS(tab){const P=tab==='installations';const m=P?'parc':'fa';
 const base=s=>P?u_(s,'de la puissance installée','des installations'):u_(s,'de la puissance en attente','des projets en attente');
 const unitTxt=s=>u_(s,' MW',P?'':' projets');
 const cards=(s,items)=>`<div class="kl" style="grid-template-columns:repeat(${items.length},minmax(0,1fr))">`+items.map(x=>`<div class="kc"><b>${x[0]}</b><div class="kn"><strong>${x[1]}<small>${x[2]||''}</small></strong><p>${x[3]||''}</p></div></div>`).join('')+'</div>';
 const hist={k:'hist',label:'Filières de production',mapTitle:P?'Carte des installations de production raccordées au réseau':'Carte des projets de production en attente de raccordement',rs:se=>({m,f:r=>r[2]===se.n}),
  title:P?'Historique du parc de production raccordé par filière de production':'Projets en attente de raccordement par filière de production',
  y:s=>P?u_(s,'Puissance installée en MW','Nombre d’installations'):u_(s,'Puissance des projets en attente, en MW','Nombre de projets en attente'),
  series:FIL.map(([k,l,c],n)=>({k,l,c,n})),data:s=>{const a=agg(s,m,1);return (qi,se)=>a[qi][se.n]},
  kpis:(s,qi)=>{const a=agg(s,m,1)[qi],t=a.reduce((x,y)=>x+y,0);return cards(s,FIL.map(([k,l],n)=>[l,sp(a[n]),unitTxt(s),pct(t?a[n]/t*100:0)+' '+base(s)]))}};
 const power={k:'power',label:'Répartition par puissance',mapTitle:P?'Carte des installations de production raccordées par puissance':'Carte des projets en attente de raccordement par puissance',rs:se=>({m,f:r=>r[4]===se.n}),
  title:P?'Répartition des installations de production raccordées par puissance':'Répartition des projets en attente de raccordement par puissance',
  y:hist.y,series:[3,2,1,0].map(n=>({k:'t'+n,l:TRL[n],c:TRC[n],n})),data:s=>{const a=agg(s,m,3);return (qi,se)=>a[qi][se.n]},
  kpis:(s,qi)=>{const a=agg(s,m,3)[qi],t=a.reduce((x,y)=>x+y,0);return cards(s,[3,2,1,0].map(n=>[TRL[n],sp(a[n]),unitTxt(s),pct(t?a[n]/t*100:0)+' '+base(s)]))}};
 if(P)return [hist,{k:'new',label:'Nouvelles installations raccordées',flow:1,mapTitle:'Carte des nouvelles installations de production raccordées sur le trimestre',rs:se=>({m:'parc',f:r=>r[3]===se.n,delta:1}),
  title:'Nouvelles installations de production raccordées au réseau par modalité de raccordement',y:s=>u_(s,'Puissance raccordée sur le trimestre, en MW','Installations raccordées sur le trimestre'),
  series:INJ.map(([k,l],n)=>({k,l,c:MODC[n],n})),data:s=>{const a=agg(s,'parc',2);return (qi,se)=>qi?a[qi][se.n]-a[qi-1][se.n]:0},
  kpis:(s,qi)=>{const a=agg(s,'parc',2),d=a[qi].map((v,n)=>v-a[qi-1][n]),t=d.reduce((x,y)=>x+y,0),j=qi-4,tp=j>0?a[j].reduce((x,y)=>x+y,0)-a[j-1].reduce((x,y)=>x+y,0):null;
   return `<div class="kr"><div><b>Nouvelles installations raccordées</b><p>Toutes modalités d’injection : ${sp(d[0])}${unitTxt(s)} en injection totale, ${sp(d[1])}${unitTxt(s)} en surplus, ${sp(d[2])}${unitTxt(s)} sans injection</p></div><div><strong>${t>=0?'+':''}${sp(t)}${unitTxt(s)}</strong><p>raccordés sur le trimestre${tp!=null?' ('+sp(tp)+unitTxt(s)+' au '+ql(Q[j])+')':''}</p></div></div>`}},power];
 return [hist,{k:'io',label:'Entrées et sorties de projets en attente',flow:1,single:1,mapTitle:'Carte des projets en attente, des entrées et des sorties',rs:se=>({m:se.k,f:()=>true}),
  title:'Entrées et sorties de projets en attente de raccordement',y:s=>u_(s,'Puissance, en MW','Nombre de projets'),
  series:[{k:'fa',l:'Projets en attente',c:'#1423dc',col:0},{k:'in',l:'Entrées',c:'#41a57d',col:1},{k:'out',l:'Sorties',c:'#aeb1b7',col:1,neg:1}],
  data:s=>{const f=agg(s,'fa',null),i=agg(s,'in',null),o=agg(s,'out',null);return (qi,se)=>se.k==='fa'?f[qi][0]:se.k==='in'?i[qi][0]:-o[qi][0]},
  kpis:(s,qi)=>{const f=agg(s,'fa',null)[qi][0],i=agg(s,'in',null)[qi][0],o=agg(s,'out',null)[qi][0],un=u_(s,' MW',' projets');
   return cards(s,[['Projets en attente',sp(f),un,'projets en attente au '+ql(Q[qi])],['Entrées',sp(i),un,'nouvelles demandes sur le trimestre'],['Sorties',sp(o),un,'projets sortis sur le trimestre (mis en service ou abandonnés)']])}},
  power,{k:'iom',label:'Entrées et sorties par modalité',flow:1,single:1,mirror:1,mapTitle:'Carte des entrées et sorties de projets en attente par modalité d’injection',rs:se=>({m:se.m,f:r=>r[3]===se.n}),
  title:'Entrées et sorties de projets en attente par modalité d’injection',y:s=>u_(s,'Puissance, en MW','Nombre de projets'),
  series:[...INJ.map(([k,l],n)=>({k:'i'+k,l:'Entrées ('+l.toLowerCase()+')',c:INC[n],n,m:'in'})),...INJ.map(([k,l],n)=>({k:'o'+k,l:'Sorties ('+l.toLowerCase()+')',c:OUTC[n],n,m:'out',neg:1}))],
  data:s=>{const i=agg(s,'in',2),o=agg(s,'out',2);return (qi,se)=>se.m==='in'?i[qi][se.n]:-o[qi][se.n]},
  kpis:(s,qi)=>{const i=agg(s,'in',2)[qi],o=agg(s,'out',2)[qi],un=u_(s,' MW',' projets');return cards(s,INJ.map(([k,l],n)=>[l,sp(i[n]),un,'nouvelles demandes, '+sp(o[n])+un+' sorties']))}},
  {k:'sankey',label:'Parc raccordé et projets en attente',sankey:1}];}

const THUMB={hist:'<rect x="14" y="30" width="14" height="30" fill="#96cd32"/><rect x="14" y="18" width="14" height="12" fill="#ffc328"/><rect x="40" y="22" width="14" height="38" fill="#96cd32"/><rect x="40" y="8" width="14" height="14" fill="#ffc328"/>',
 new:'<rect x="10" y="14" width="10" height="46" fill="#9ea5f2"/><rect x="25" y="30" width="10" height="30" fill="#9ea5f2"/><rect x="40" y="26" width="10" height="34" fill="#9ea5f2"/><rect x="55" y="28" width="10" height="32" fill="#9ea5f2"/><rect x="10" y="48" width="55" height="12" fill="#1423dc"/>',
 map:'<path d="M18 14l20-6 18 10 4 22-12 18-26 2-10-20z" fill="#4d59ef"/><path d="M30 26l14 2 4 14-14 6-8-10z" fill="#0f1aa4"/>',
 power:'<rect x="14" y="10" width="16" height="50" fill="#9ea5f2"/><rect x="14" y="30" width="16" height="30" fill="#4d59ef"/><rect x="14" y="46" width="16" height="14" fill="#0f1aa4"/><rect x="40" y="18" width="16" height="42" fill="#9ea5f2"/><rect x="40" y="36" width="16" height="24" fill="#4d59ef"/><rect x="40" y="50" width="16" height="10" fill="#0f1aa4"/>',
 io:'<rect x="10" y="12" width="8" height="34" fill="#1423dc"/><rect x="20" y="34" width="8" height="12" fill="#41a57d"/><rect x="20" y="46" width="8" height="10" fill="#aeb1b7"/><rect x="38" y="10" width="8" height="36" fill="#1423dc"/><rect x="48" y="36" width="8" height="10" fill="#41a57d"/><rect x="48" y="46" width="8" height="12" fill="#aeb1b7"/>',
 sankey:'<rect x="10" y="34" width="10" height="26" fill="#1423dc"/><rect x="10" y="48" width="10" height="12" fill="#62c09a"/><rect x="44" y="28" width="10" height="32" fill="#1423dc"/><rect x="44" y="44" width="10" height="16" fill="#62c09a"/><path d="M20 36C32 36 32 30 44 30V44C32 44 32 50 20 50Z" fill="#cacfff"/><circle cx="16" cy="18" r="5" fill="#cacfff"/><circle cx="50" cy="14" r="4" fill="#eb6e3c"/>',
 iom:'<rect x="14" y="10" width="14" height="30" fill="#41a57d"/><rect x="14" y="8" width="14" height="6" fill="#1d4938"/><rect x="14" y="40" width="14" height="18" fill="#aeb1b7"/><rect x="40" y="16" width="14" height="24" fill="#41a57d"/><rect x="40" y="40" width="14" height="14" fill="#aeb1b7"/>'};

// la card Sankey est unique : elle vit dans la Synthèse et se déplace dans « Projets en attente » quand on y choisit cette vue
let skHome=null;const sankeyCard=()=>{const c=document.getElementById('c').closest('.card');if(!skHome)skHome={p:c.parentNode,n:c.nextSibling};return c};
function restoreSankey(){if(!skHome)return;const c=document.getElementById('c').closest('.card');if(c.parentNode!==skHome.p)skHome.p.insertBefore(c,skHome.n)}
function colChart(tab){const s=ST[tab],host=document.getElementById('cc-'+tab),views=VIEWS(tab),v=views.find(x=>x.k===s.view)||views[0];
 host.querySelector('.vrow').innerHTML=views.map(x=>`<button class="vi ${x.k===v.k?'on':''}" data-v="${x.k}"><span class="pv"><svg width="70" height="70" viewBox="0 0 70 70">${THUMB[x.k]}</svg></span><span class="tx">${x.label}</span></button>`).join('');
 host.querySelector('.vl .lab span').textContent=views.length+' graphiques';
 host.querySelectorAll('.vi').forEach(b=>b.onclick=()=>{s.view=b.dataset.v;s.sel=new Set();colChart(tab)});
 if(v.sankey){host.querySelectorAll('.filters .maponly,.filters .f.sc').forEach(x=>x.hidden=true);host.querySelector('.card').hidden=true;
  const sk=sankeyCard();host.appendChild(sk);sk.hidden=false;unit=s.unit;
  if(!avail(TERR)){naCard(sk);return}sk.classList.remove('na');ALL=buildAll(s);draw();return}
 restoreSankey();host.querySelector('.card').hidden=false;host.querySelectorAll('.filters .f.sc').forEach(x=>x.hidden=false);
 const card=host.querySelector('.card'),isMap=s.rep==='map',one=isMap&&v.single;
 host.querySelectorAll('.filters .maponly').forEach(x=>x.hidden=!isMap);
 host.querySelectorAll('.seg.rep button').forEach(b=>b.classList.toggle('on',b.dataset.v===s.rep));
 if(v.flow&&s.mq<1)s.mq=1;const pe=host.querySelector('.dd.per');if(pe&&pe._paint)pe._paint();
 if(!avail(TERR)){card.querySelector('.ct h2 .t').textContent=isMap?v.mapTitle:v.title;naCard(card);return}
 card.classList.remove('na');card.classList.toggle('ismap',isMap);
 card.querySelectorAll('.sl,.kq,.kpi,.ytitle').forEach(x=>x.style.display=isMap?'none':'');
 // carte des vues non additives (stock et flux mêlés) : une seule série à la fois
 if(one&&s.sel.size!==1)s.sel=new Set([v.series[0].k]);
 card.querySelector('.ct h2 .t').textContent=isMap?v.mapTitle:v.title;card.querySelector('.ytitle').textContent=v.y(s);
 const vis=k=>s.sel.size===0||s.sel.has(k);
 const tg=card.querySelector('.tags');tg.innerHTML=(one?'':`<button data-s="all" class="${s.sel.size?'':'on'}">${v.series.length>4?'Toutes':'Tous'}</button>`)+v.series.map(x=>`<button data-s="${x.k}" class="${s.sel.has(x.k)?'on':''}"><i style="background:${x.c}"></i>${x.l}</button>`).join('');
 tg.querySelectorAll('button').forEach(b=>b.onclick=()=>{const k=b.dataset.s;if(one)s.sel=new Set([k]);else if(k==='all')s.sel.clear();else{s.sel.has(k)?s.sel.delete(k):s.sel.add(k);if(s.sel.size===v.series.length)s.sel.clear()}colChart(tab)});
 if(isMap){drawMap(tab,card,v,v.series.filter(x=>vis(x.k)));return}
 const val=v.data(s),ser=v.series.filter(x=>vis(x.k));
 // tous les trimestres de la période choisie
 let idx=[];for(let i=Math.max(s.a,v.flow?1:0);i<=s.b;i++)idx.push(i);
 const W=1320,H=420,L=64,R=8,T=12,AX=30,base=H-AX,n=idx.length,ncol=Math.max(...v.series.map(x=>x.col||0))+1;
 const st=idx.map(qi=>{const c=[...Array(ncol)].map(()=>({p:0,ng:0}));ser.forEach(x=>{const y=val(qi,x),cc=c[x.col||0];if(y>=0)cc.p+=y;else cc.ng+=y});return c});
 let mx=Math.max(0,...st.flat().map(c=>c.p)),mn=Math.min(0,...st.flat().map(c=>c.ng));if(mx===mn)mx=1;
 const step=niceStep((mx-mn)/4),top=Math.ceil(mx/step)*step,bot=Math.floor(mn/step)*step,Y=y=>T+(top-y)/(top-bot)*(base-T);
 const slot=(W-L-R)/n,cw=ncol>1?Math.min(40,slot*.3):Math.min(64,slot*.5),gap=ncol>1?4:0,X=(i,c)=>L+slot*i+slot/2-(ncol*cw+(ncol-1)*gap)/2+c*(cw+gap);
 let g='';for(let y=bot;y<=top+1e-9;y+=step){const yy=Y(y);g+=`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="${y===0&&bot<0?'#9ea5f2':'#dadcfc'}"/><text x="${L-8}" y="${yy+4}" text-anchor="end" font-size="11" fill="#3b3c45">${sp(y)}</text>`}
 const every=Math.ceil(n/12);let cols='',defs='';const r=8;
 idx.forEach((qi,i)=>{let grp='';for(let c=0;c<ncol;c++){const x=X(i,c);let yp=Y(0),yn=Y(0);const segs=[];
  (v.mirror?ser.filter(z=>(z.col||0)===c):[...ser.filter(z=>(z.col||0)===c)].reverse()).forEach(z=>{const y=val(qi,z);if(y>=0){const h=Y(0)-Y(y);segs.push(`<rect x="${x}" y="${yp-h}" width="${cw}" height="${h}" fill="${z.c}"/>`);yp-=h}});
  ser.filter(z=>(z.col||0)===c).forEach(z=>{const y=val(qi,z);if(y<0){const h=Y(y)-Y(0);segs.push(`<rect x="${x}" y="${yn}" width="${cw}" height="${h}" fill="${z.c}"/>`);yn+=h}});
  if(!segs.length)continue;const id=`cp${tab}${i}${c}`,rr=Math.min(r,cw/2);
  const path=`M${x},${yp+rr}Q${x},${yp} ${x+rr},${yp}L${x+cw-rr},${yp}Q${x+cw},${yp} ${x+cw},${yp+rr}L${x+cw},${yn-(yn>Y(0)?rr:0)}`+(yn>Y(0)?`Q${x+cw},${yn} ${x+cw-rr},${yn}L${x+rr},${yn}Q${x},${yn} ${x},${yn-rr}`:`L${x},${yn}`)+'Z';
  defs+=`<clipPath id="${id}"><path d="${yp<Y(0)?path:path}"/></clipPath>`;
  grp+=`<path class="ol" d="${path}" fill="#fff" stroke="#fff" stroke-width="6" filter="url(#sh2)"/><g clip-path="url(#${id})">${segs.join('')}</g>`}
  cols+=`<g class="cg" data-i="${i}">${grp}</g>`;
  if(i%every===0||(i===n-1&&(n-1)%every>=every/2))cols+=`<text x="${L+slot*i+slot/2}" y="${base+20}" text-anchor="middle" font-size="12" font-weight="600" fill="#3b3c45">${ql(Q[qi])}</text>`});
 const zones=idx.map((_,i)=>`<rect class="z" data-i="${i}" x="${L+slot*i}" y="${T}" width="${slot}" height="${base-T}" fill="transparent"/>`).join('');
 const svg=card.querySelector('.plot');svg.innerHTML=`<svg viewBox="0 0 ${W} ${H}" width="100%"><defs><filter id="sh2" x="-50%" y="-20%" width="200%" height="140%"><feDropShadow dx="0" dy="4" stdDeviation="5" flood-color="#aeb1b7" flood-opacity=".5"/></filter>${defs}</defs>${g}${cols}${zones}</svg>`;
 const sv=svg.querySelector('svg');
 sv.querySelectorAll('.z').forEach(z=>{const i=+z.dataset.i,qi=idx[i];
  z.onmousemove=e=>{sv.querySelectorAll('.cg').forEach(c=>{const on=+c.dataset.i===i;c.classList.toggle('hov',on);c.classList.toggle('muted',!on)});
   const pq=qi-4;let h=`<div class="g"><div class="hd"></div><div class="ch">${ql(Q[qi])}</div><div class="cv">${pq>=0?'vs '+ql(Q[pq]):''}</div><div class="gap"></div>`,tot=0;
   ser.forEach((z,k)=>{const y=val(qi,z),yp=pq>=(v.flow?1:0)?val(pq,z):null;tot+=y;if(k)h+='<div class="sep"></div>';h+=`<div class="lb"><span class="sw" style="background:${z.c}"></span>${z.l}</div><div>${sp(y)}${s.unit==='mw'?' MW':''}</div><div>${evoTxt(Math.abs(y),yp==null?null:Math.abs(yp))}</div>`});
   if(ser.length>1&&!v.k.startsWith('io'))h+=`<div class="sep"></div><div class="lb tot">Total</div><div class="tot">${sp(tot)}${s.unit==='mw'?' MW':''}</div><div></div>`;
   showTip(e,h+'</div>')};
  z.onmouseleave=()=>{sv.querySelectorAll('.cg').forEach(c=>c.classList.remove('hov','muted'));hideTip()}});
 card.querySelector('.kq').textContent='Au '+ql(Q[s.b]);card.querySelector('.kpi').innerHTML=v.kpis(s,s.b);
 if(!card._sl)card._sl=makeSlider(card.querySelector('.sl'),()=>[s.a,s.b],(a,b)=>{s.a=a;s.b=b;colChart(tab)},2);card._sl.render();}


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
  for(const d of defs){if((q!==qi&&!d.delta)||!d.f(r))continue;o[cf?cf(r):0][r[1]]+=(q===qi?1:-1)*r[M[d.m]+u]}}
 return o}
// 5 tranches max, bornes entières arrondies (DVZ-180, DV-GEN-040)
function breaks(vals){const v=vals.filter(x=>x>0).sort((a,b)=>a-b);if(v.length<2)return [];
 const q=p=>v[Math.min(v.length-1,Math.floor(p*v.length))],rnd=x=>{if(x<10)return Math.max(1,Math.round(x));const p=Math.pow(10,Math.floor(Math.log10(x))-1);return Math.max(p,Math.round(x/p/5)*5*p)};
 return [...new Set([.2,.4,.6,.8].map(p=>rnd(q(p))))].sort((a,b)=>a-b).filter(b=>b>v[0]&&b<=v[v.length-1])}
function drawMap(tab,card,v,ser){const s=ST[tab],qi=s.mq,qp=qi-4,nb=s.unit==='nb',sm=s;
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
  const br=breaks(zs.map(z=>z.v)),nbin=br.length+1,cols=pickScale(SC,nbin);
  // valeurs négatives (baisse du parc) : échelle divergente, tons orangés (DVZ-094)
  const mn=Math.min(0,...zs.map(z=>z.v||0)),nb2=mn<0?(()=>{const h=-mn/2,p=Math.pow(10,Math.floor(Math.log10(h)));return [-Math.max(1,Math.round(h/p)*p)]})():null,NEG=[SCALES.Orange[5],SCALES.Orange[1]];
  col=z=>z.v==null?NOD:z.v<0?(nb2&&z.v<nb2[0]?NEG[0]:NEG[1]):cols[br.filter(b=>z.v>=b).length];
  lt=v.y(sm);
  const ng=mn<0?2:0;
  leg=`<div class="leg" style="height:${(nbin+ng)*40}px">${ng?`<i style="background:${NEG[0]}"></i><i style="background:${NEG[1]}"></i><span style="top:0">${sp(mn)}</span><em style="top:40px"></em><span style="top:40px">${sp(nb2[0])}</span><em style="top:80px"></em>`:''}${cols.map(c=>`<i style="background:${c}"></i>`).join('')}<span style="top:${ng*40}px">0</span>${br.map((b,i)=>`<em style="top:${(i+1+ng)*40}px"></em><span style="top:${(i+1+ng)*40}px">${sp(b)}</span>`).join('')}<span style="top:${(nbin+ng)*40}px">+</span></div>`;
  const kdesc=lt.replace(/,? en MW$/,'')+(ser.length<v.series.length?' – '+ser.map(x=>x.l.toLowerCase()).join(', '):'');
  kf=lv.map(l=>{const a=tot(l,va),b=tot(l,vp),e=b?(a-b)/b*100:null,ic=e==null||Math.abs(e)<.05?'east':e>0?'north_east':'south_east';
   return `<div class="kfm"><b>${l.nom}</b><p>${kdesc}</p><div class="num"><span class="ar"><span class="ms">${ic}</span></span><strong>${sp(a)}<small>${un}</small></strong></div>${e==null?'':`<p class="ev">${evoTxt(a,b)} entre ${ql(Q[qp])} et ${ql(Q[qi])}</p>`}</div>`}).join('');
  tipRows=z=>`<div class="rw"><span class="sw" style="background:${col(z)}"></span>${z.n} : <b>${sp(z.v)}${un}</b>${z.p!=null?` <span>${evoTxt(z.v,z.p)}</span>`:''}</div>`}
 const proj=d3.geoConicConformal().center([2.454071,46.279229]).parallels([44,49]).fitExtent([[10,10],[W-10,H-10]],{type:'FeatureCollection',features:feats}),path=d3.geoPath(proj);
 const sel=TERR.t==='dep'?zs.find(z=>z.c===TERR.code):null;
 const svg=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${card.querySelector('.ct h2 .t').textContent}"><g class="zs">${zs.map((z,i)=>`<path class="z" data-i="${i}" d="${path(z.f)}" fill="${col(z)}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`).join('')}</g>${sel?`<mask id="selout-${tab}"><rect x="-50" y="-50" width="${W+100}" height="${H+100}" fill="#fff"/><path d="${path(sel.f)}" fill="#000"/></mask><path class="gold" d="${path(sel.f)}" fill="none" stroke="${GOLD}" stroke-opacity=".7" stroke-width="16" stroke-linejoin="round" mask="url(#selout-${tab})" pointer-events="none"/>`:''}</svg>`;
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
function bindFilters(tab,redraw){const s=ST[tab],root=document.querySelector(`[data-tab="${tab}"] .filters`);
 segm(root.querySelector('.seg.unit'),()=>s.unit,v=>{s.unit=v;redraw()});
 msel(root.querySelector('.dd.sto'),[['o','Avec stockage'],['n','Sans stockage']],()=>s.sto,v=>{s.sto=v},redraw,0,'Avec et sans');
 msel(root.querySelector('.dd.inj'),INJ,()=>s.inj,v=>{s.inj=v},redraw);
 const pe=root.querySelector('.dd.per');if(pe)ssel(pe,Q.map((q,i)=>[i,ql(q)]).reverse(),()=>s.mq,v=>{s.mq=v;redraw()});
 const rp=root.querySelector('.seg.rep');if(rp)segm(rp,()=>s.rep,v=>{s.rep=v;redraw()});
 const tr=root.querySelector('.dd.tr');if(tr)msel(tr,[0,1,2,3].map(i=>[String(i),TRL[i]]),()=>s.tr,v=>{s.tr=v},redraw,1);}
bindFilters('synthese',()=>{unit=ST.synthese.unit;ALL=buildAll();draw()});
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
 if(tab==='synthese'){restoreSankey();unit=ST.synthese.unit;if(avail(TERR)){ALL=buildAll();draw()}}else colChart(tab);}
addEventListener('hashchange',route);refreshAll();document.getElementById('ld').hidden=true;
})().catch(e=>{console.error(e);const ld=document.getElementById('ld');ld.hidden=false;ld.innerHTML='Impossible de charger les données du prototype ('+e.message+').'});
