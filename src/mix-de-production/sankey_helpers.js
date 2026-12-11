const C={parc:'#4bc3c3',fa:'#1423dc',in:'#96cd32',ab:'#eb6e3c',ok:'#4bc3c3',grid:'#dadcfc',ax:'#3b3c45'};
let unit='mw',i0=ALL.length-3,i1=ALL.length-1;const sel=new Set();
const sp=v=>String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g,' ');
const sg=(v,c)=>c+fmt(v);
const fmt=v=>sp(v)+(unit==='mw'?' MW':' installations');
const ql=q=>q.replace(/(\d{4})-T(\d)/,'T$2 $1');
const svg=document.getElementById('c'),tip=document.getElementById('tip');
const G=j=>{if(j<1||j>=ALL.length)return null;const d=ALL[j],b=ALL[j-1],u=unit;const dP=d['parc_'+u]-b['parc_'+u],o=d['out_'+u],r=Math.max(0,Math.min(dP,o));return {fa:d['fa_'+u],parc:d['parc_'+u],in:d['in_'+u],ok:r,ab:Math.max(0,o-r)}};
const evo=(j,key)=>{const a=G(j),b=G(j-4);if(!a||!b||!b[key])return '–';const e=(a[key]-b[key])/b[key]*100;const t=Math.abs(e).toFixed(1).replace('.',',')+'\u00a0%';return (e>0?'+':e<0?'−':'')+t};
const LB={fa:['Projets en attente',C.fa,''],parc:['Parc raccordé',C.parc,''],in:['Nouveaux projets',C.in,'+'],ok:['Raccordés','linear-gradient(90deg,#1423dc,#4bc3c3)','+'],ab:['Abandonnés',C.ab,'−']};
function ttable(j,keys,note){const g=G(j);if(!g)return '';const q=ql(ALL[j].q),qp=j>=4?ql(ALL[j-4].q):'';
 let h=`<div class="g"><div class="hd"></div><div class="ch">${q}</div><div class="cv">vs ${qp}</div><div class="gap"></div>`;
 keys.forEach((k,n)=>{const [l,c,sgn]=LB[k];if(n)h+='<div class="sep"></div>';h+=`<div class="lb"><span class="sw" style="background:${c}"></span>${l}</div><div>${sgn}${sp(g[k])}${unit==='mw'?'\u00a0MW':''}</div><div>${evo(j,k)}</div>`;});
 if(note)h+=`<div class="nt">${note}</div>`;return h+'</div>'}
const nice=r=>{const p=Math.pow(10,Math.floor(Math.log10(r)));const m=r/p;return (m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*p};
const vis=s=>sel.size===0||sel.has(s), cls=s=>'s '+(vis(s)?'':'off');
function band(x1,a1,b1,x2,a2,b2){const m=(x1+x2)/2;return `M${x1},${a1}C${m},${a1} ${m},${a2} ${x2},${a2}L${x2},${b2}C${m},${b2} ${m},${b1} ${x1},${b1}Z`}
function pill(x,y,txt,size,anchor){return `<g class="pill" data-x="${x}" data-y="${y}" data-a="${anchor||'middle'}"><rect rx="14.5" ry="14.5" fill="#f6f6fe" fill-opacity=".95" stroke="#daddfc"/><text font-size="15" font-weight="700" fill="#0f1aa4">${txt}</text></g>`}
