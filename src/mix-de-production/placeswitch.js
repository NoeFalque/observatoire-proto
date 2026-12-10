
/* ---------- sélecteur de territoire (Nav/PlaceSwitch + Drop « Choisir un territoire ») ---------- */
const norm=x=>x.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[-'’]/g,' ');
// Corse (région 94, 2A, 2B) : pas de données Enedis, listée dans « Indisponibles sur cette page »
const IDX=[...PL.reg.map(r=>({t:'reg',code:r[0],nom:r[1],p:2e8})),...PL.dep.map(d=>({t:'dep',code:d[0],nom:d[1],p:1e8})),
 ...PL.epci.map(e=>({t:'epci',code:e[0],nom:e[1],dep:e[2],p:e[3]})),...PL.com.map(c=>({t:'com',code:c[0],nom:c[1],dep:c[2],p:c[3]}))];
IDX.forEach(x=>{x.k=norm(x.nom)});
const psw=document.getElementById('psw'),psp=document.getElementById('psp'),psi=document.getElementById('psi'),psb=document.getElementById('psb'),psclr=document.getElementById('psclr');
let more=false;
const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
// surlignage de la saisie (accents ignorés, longueur conservée)
const hl=(nom,qq)=>{if(!qq)return esc(nom);const k=norm(nom),i=k.indexOf(qq);if(i<0||k.length!==nom.length)return esc(nom);return esc(nom.slice(0,i))+'<mark>'+esc(nom.slice(i,i+qq.length))+'</mark>'+esc(nom.slice(i+qq.length))};
const item=(t,qq)=>{const st=!avail(t)?'dis':tk(t)===tk(TERR)?'act':'';
 return `<div class="pi ${st}" data-k="${tk(t)}" role="option" ${st==='dis'?'aria-disabled="true"':'tabindex="0"'} ${st==='act'?'aria-selected="true"':''}><span class="ic"><span class="ms ${st==='act'?'f':''}">${st==='dis'?'location_off':'location_on'}</span></span><span class="tx"><span class="ty">${MAILLE[t.t]}</span><span class="nm">${hl(t.nom,qq)}</span></span>${st==='act'?'<button class="btn hm" data-home><span class="ms">home</span><span class="lbl">Accueil du territoire</span></button>':''}</div>`};
const byKey=k=>{const[t,c]=k.split(':');return t==='fr'?FR:IDX.find(x=>x.t===t&&x.code===c)||RECENTS.find(x=>tk(x)===k)};
function bc(el,t){const c=chain(t);el.innerHTML=c.map((x,i)=>`${i?'<span class="ms">chevron_right</span>':''}<button class="${i===c.length-1?'cur':''} ${avail(x)?'':'dis'}" data-k="${tk(x)}" ${avail(x)&&i<c.length-1?'':'tabindex="-1"'} title="${esc(x.nom)}">${esc(x.nom)}</button>`).join('');
 el.querySelectorAll('button:not(.cur):not(.dis)').forEach(b=>b.onclick=e=>{e.stopPropagation();selectTerr(byKey(b.dataset.k))})}
function children(t){return (t.t==='fr'?IDX.filter(x=>x.t==='reg'):t.t==='reg'?IDX.filter(x=>x.t==='dep'&&DEPREG[x.code]===t.code):[]).filter(avail)}
function paintPanel(){const pb=document.getElementById('psbc');bc(pb,TERR);pb.hidden=!!psi.value.trim();psclr.hidden=!psi.value;
 let h='';const qq=norm(psi.value.trim());
 if(!qq){
  if(RECENTS.length)h+=`<div class="pcat"><span class="ms">history</span>Récents<span class="cnt">${RECENTS.length}</span><button class="ib x" data-clear aria-label="Effacer les territoires récents"><span class="ms">close</span></button></div><div class="plg">`+RECENTS.map(t=>item(t)).join('')+'</div>';
  const ch=children(TERR);if(ch.length){const sh=more?ch:ch.slice(0,6);
   h+=`<div class="pcat">En ${esc(TERR.nom)}<button class="cnt" data-more aria-expanded="${more}">${ch.length}<span class="ms">${more?'expand_less':'chevron_right'}</span></button></div><div class="pchips">`+sh.map(x=>`<button class="btn" data-k="${tk(x)}"><span class="lbl">${esc(x.nom)}</span></button>`).join('')+'</div>'}}
 else{const m=IDX.filter(x=>x.k.startsWith(qq)||x.k.includes(' '+qq)||x.code.toLowerCase().startsWith(qq)).sort((a,b)=>(b.k.startsWith(qq)-a.k.startsWith(qq))||(b.p-a.p));
  const ok=m.filter(avail),ko=m.filter(x=>!avail(x));
  if(ok.length)h+='<div class="plg" style="margin-top:8px">'+ok.slice(0,20).map(t=>item(t,qq)).join('')+'</div>';
  if(ko.length)h+=`<div class="pcat">Indisponibles sur cette page<span class="cnt">${ko.length}</span><span class="ms hlp" title="Ces territoires existent sur d’autres pages du site.">help</span></div><div class="plg">`+ko.slice(0,20).map(t=>item(t,qq)).join('')+'</div>';
  if(!m.length)h+='<p class="pnone">Aucun territoire ne correspond à « '+esc(psi.value.trim())+' ».</p>'}
 psb.innerHTML=h;
 psb.querySelectorAll('.pi:not(.dis)').forEach(el=>{el.onclick=e=>{const t=byKey(el.dataset.k);selectTerr(t);if(e.target.closest('[data-home]'))toast('Prototype : la page d’accueil du territoire n’est pas encore prototypée')};
  el.onkeydown=e=>{if(e.key==='Enter'&&e.target===el){e.preventDefault();el.click()}}});
 psb.querySelectorAll('.pchips [data-k]').forEach(b=>b.onclick=()=>selectTerr(byKey(b.dataset.k)));
 const mo=psb.querySelector('[data-more]');if(mo)mo.onclick=()=>{more=!more;paintPanel()};
 const cl=psb.querySelector('[data-clear]');if(cl)cl.onclick=()=>{RECENTS=[];store('obs.recents',RECENTS);paintPanel()}}
function openPanel(){closeAll();hideTip();psp.hidden=false;psw.setAttribute('aria-expanded','true');psi.value='';more=false;paintPanel();psi.focus()}
function closePanel(){if(psp.hidden)return;psp.hidden=true;psw.setAttribute('aria-expanded','false')}
psw.onclick=e=>{e.stopPropagation();psp.hidden?openPanel():closePanel()};
psp.addEventListener('click',e=>e.stopPropagation());
document.addEventListener('click',()=>closePanel());
psp.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();closePanel();psw.focus();return}
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){const it=[...psb.querySelectorAll('.pi:not(.dis)')];if(!it.length)return;e.preventDefault();const i=it.indexOf(document.activeElement);(it[e.key==='ArrowDown'?Math.min(it.length-1,i+1):Math.max(0,i-1)]||it[0]).focus()}});
psi.oninput=()=>{more=false;paintPanel()};psclr.onclick=()=>{psi.value='';paintPanel();psi.focus()};
// géolocalisation native : département contenant la position (point dans polygone, sans appel réseau)
document.getElementById('psgeo').onclick=()=>{if(!navigator.geolocation){toast('Géolocalisation indisponible dans ce navigateur');return}
 navigator.geolocation.getCurrentPosition(p=>{const pt=[p.coords.longitude,p.coords.latitude],f=GEO.dep.features.find(f=>d3.geoContains(f,pt));
  if(!f){toast('Position hors du périmètre couvert');return}psi.value=f.properties.nom;paintPanel()},()=>toast('Position non disponible'))};
// changement de territoire : rechargement du contenu de la page (pas du menu ni du footer)
function paintTerr(){document.getElementById('pswn').textContent=TERR.nom;psw.title=TERR.nom;bc(document.getElementById('ctxbc'),TERR)}
window.selectTerr=t=>{if(!t||!avail(t))return;closePanel();const ld=document.getElementById('ld');ld.hidden=false;
 setTimeout(()=>{TERR={t:t.t,code:t.code,nom:t.nom};RECENTS=[TERR,...RECENTS.filter(x=>tk(x)!==tk(TERR))].slice(0,3);store('obs.territoire',TERR);store('obs.recents',RECENTS);
  setRows();refreshAll();ld.hidden=true},250)};
function refreshAll(){paintTerr();const na=!avail(TERR);
 const kfs=document.querySelector('.kfs');kfs.classList.toggle('na',na);if(na)naCard(kfs);else overview();
 const sc=document.querySelector('[data-tab="synthese"] .card');if(na)naCard(sc);else{sc.classList.remove('na');ALL=buildAll()}
 route()}

/* ---------- menu principal (burger en mobile) ---------- */
{const nav=document.querySelector('.nav'),bg=document.getElementById('burger');
 const setOpen=o=>{nav.classList.toggle('open',o);bg.setAttribute('aria-expanded',o);bg.setAttribute('aria-label',o?'Fermer le menu':'Ouvrir le menu');bg.querySelector('.ms').textContent=o?'close':'menu'};
 bg.onclick=e=>{e.stopPropagation();closePanel();setOpen(!nav.classList.contains('open'))};
 document.addEventListener('click',e=>{if(!e.target.closest('.nav'))setOpen(false)});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setOpen(false);bg.focus()}});
 matchMedia('(min-width:960px)').addEventListener('change',()=>setOpen(false));
 document.querySelectorAll('[data-nav]').forEach(a=>a.onclick=e=>{e.stopPropagation();toast(a.dataset.nav==='fav'?'Prototype : les favoris ne sont pas branchés':'Prototype : la rubrique « '+a.dataset.nav+' » n’est pas prototypée')});}
