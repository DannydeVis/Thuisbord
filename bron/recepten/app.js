// De app zelf is leeg. Alles komt na de code uit de database, als stukken met een pad:
//   inhoud/instelling, inhoud/ritme, inhoud/buiten, inhoud/ingredient/<id>, inhoud/recept/<id>, inhoud/dag/<datum> en inhoud/week/<nr>.
// Een nieuwe week is 7 dagen en 1 week. Kcal, eiwit, boodschappen en de lijst "klaarzetten" worden hier berekend, dus die hoef je nergens in te vullen.
// Het boek is voor twee. E is de eerste persoon: die heeft per dag een eigen plan (inhoud/dag). Z is de tweede: die heeft een vast ritme (inhoud/ritme).
// De lunch van Z is vanzelf de andere bak dan die van E, tenzij er in het ritme bij "weken" iets anders staat. "porties" zijn de grammen die bij Z anders zijn dan in het recept.
// Avondeten zonder recept krijgt "vrij":1, de ruimte volgt uit "doel" in de week.
let GEZIN=3,EIWIT={},PP=[],NAAM={},E='',Z='',SPORT='',VOOR=[];const TRAIN='../sport/';
const $=i=>document.getElementById(i),kaal=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),esc=s=>kaal(s).replace(/([\d½¼¾]) (?=(g|kg|ml|el|tl|cm|kcal|graden|minuten|minuut|uur|watt|liter)\b)/g,'$1\u00a0'); // getal en eenheid blijven op een regel
// Tekst uit de database: **vet** en [woorden](#plek) mogen, de rest is gewone tekst.
const tekst=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\[([^\]]+)\]\((#[\w@-]*|https:[^\s)]+)\)/g,'<a href="$2">$1</a>');
const nl=(n,d=0)=>n.toLocaleString('nl-NL',{maximumFractionDigits:d}),groot=s=>s[0].toUpperCase()+s.slice(1),klein=s=>s[0].toLowerCase()+s.slice(1);
const DN=['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'],MN=['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
const dat=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const plus=(s,n)=>{const d=dat(s);d.setDate(d.getDate()+n);return iso(d)},naam=s=>DN[dat(s).getDay()],kort=s=>groot(naam(s).slice(0,2));
const vol=s=>`${naam(s)} ${dat(s).getDate()} ${MN[dat(s).getMonth()]}`,reeks=w=>{const a=dat(w.van),b=dat(w.tot);return `${a.getDate()}${a.getMonth()!==b.getMonth()?' '+MN[a.getMonth()]:''} t/m ${b.getDate()} ${MN[b.getMonth()]}`};
const pijl=(r)=>`<svg class="l" viewBox="0 0 24 24" aria-hidden="true"><path d="${r?'M9 5l7 7-7 7':'M15 5l-7 7 7 7'}"/></svg>`;
let P='',S=null,I={},R={},D=[],W=[],B=[],porties={},vink={},keuze={},bord={},prepk={},sport={},snack={}; // vinkjes, aantal bakken, licht of zwaar gegeten, dag en uur van de prep, sport en gekozen snack per datum
// Een boek voor twee: RR zijn de recepten met ieders eigen portie, A ieders dagen. R en D zijn altijd van degene die je nu ziet.
let RR={},A={};const dk=s=>P===Z?'s'+s:s;
const wordt=p=>{if(!A[p]?.length)return;P=p;R=RR[p];D=A[p];porties={}};
const wissel=()=>A[Z]?.length?`<div class="wissel" role="group" aria-label="Van wie?">${PP.map(p=>`<button data-wie="${p}" aria-pressed="${p===P}">${NAAM[p]}</button>`).join('')}</div>`:'';
const inMin=t=>{const[a,b]=t.split(':').map(Number);return a*60+b},klok=(t,m)=>{const n=((inMin(t)+m)%1440+1440)%1440;return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};

/* Rekenen */
const regels=r=>[...r.ing,...(r.saus?.ing||[])];
function macro(r,extra={}){const t={kcal:0,e:0,v:0,k:0},tel=(id,g)=>{for(const q in t)t[q]+=I[id][q]*g/100};
 regels(r).forEach(([id,g])=>tel(id,g/(r.porties||1)));for(const id in extra)tel(id,extra[id]);return t}
const kE=x=>esc(`${nl(x.kcal)} kcal${x.e>=3?`, ${nl(x.e)} g eiwit`:''}`);
const breuk=n=>{const h=Math.floor(n+.001),f=n-h,b=f>.6?'¾':f>.4?'½':f>.1?'¼':'';return(h||!b?h:'')+b};
const rond=n=>n<1?Math.max(.25,Math.round(n*4)/4):Math.round(n*2)/2;
const gram=g=>g>=1000?nl(g/1000,2)+' kg':nl(g<10?g:Math.round(g/5)*5)+' g';
const aantal=(i,g)=>i.heel?Math.max(1,Math.round(g/i.st)):rond(g/i.st),heet=(id,g)=>{const i=I[id];return i.los&&aantal(i,g)<=1?groot(i.ev):i.naam};
function maat(id,g){const i=I[id];
 if(i.blik&&Math.abs(g/i.blik-Math.round(g/i.blik))<.04){const n=Math.round(g/i.blik);return `${n} ${n>1?'blikken':'blik'}`}
 if(id==='water'&&g>=90)return nl(Math.round(g/10)*10)+' ml';
 if(i.st){const n=aantal(i,g);return breuk(n)+(i.los?'':' '+(n>1?i.mv:i.ev))+(i.g?` (${gram(g)})`:'')}
 if(i.tl){const l=g>=i.el*.9,n=g/(l?i.el:i.tl);return n<.15?'snufje':`${breuk(rond(n))} ${l?'el':'tl'}${i.g?` (${gram(g)})`:''}`}
 return i.ml?(g>=1000?nl(g/1000,2)+' liter':nl(g)+' ml'):gram(g)}
function koop(id,g){const i=I[id],op=(n,p)=>Math.ceil(n/p-.04)*p;
 const st=i.koop||(i.blik&&[i.blik,'blik','blikken'])||(i.st&&[i.st,i.los?'stuk':i.ev,i.los?'stuks':i.mv]);
 if(st){const n=Math.max(1,Math.ceil(g/st[0]-.1));return `${n} ${n>1?st[2]:st[1]}`}
 if(i.ml)return g>=1000?nl(op(g,250)/1000,2)+' liter':op(g,50)+' ml';
 g=op(g,g<100?10:50);return g>=1000?nl(g/1000,2)+' kg':g+' g'}
const dagVan=s=>D.find(d=>d.datum===s),weekVan=n=>W.find(w=>w.week===n),vleesG=(r,n)=>Math.round(regels(RR[E][r.id]).filter(x=>x[0]===r.vlees).reduce((a,x)=>a+x[1],0)*(n||GEZIN)/10)*10;
const wd=s=>dat(s).getDay();
// De prep staat op zaterdag, maar mag ook zondag en op een ander uur. De stappen, de vriezer en de dagen schuiven mee.
const opZo=n=>!!prepk[n]?.zo,prepDag=w=>plus(w.prep.datum,opZo(w.week)?1:0),prepUur=w=>prepk[w.week]?.t||(opZo(w.week)?'11:00':w.prep.begin),schuif=(w,t)=>klok(t,inMin(prepUur(w))-inMin(w.prep.begin));
// Wat moet er mee, en welke bak moet er vandaag uit de vriezer voor morgen? Gekookt eten blijft 2 dagen goed in de koelkast, de rest ligt in de vriezer.
function klaarzetten(d){const tas=[],uit=[],mo=dagVan(plus(d.datum,1));
 momenten(d,1).filter(m=>m.mee&&m.recept).sort((a,b)=>(R[b.recept].bak||0)-(R[a.recept].bak||0)).forEach(m=>{const r=R[m.recept];tas.push(...(r.mee||[r.kort]));for(const id in m.plus||{})if(m.plus[id]>0)tas.push(`${m.plus[id]} g ${I[id].naam.toLowerCase()} in een klein potje, met lepel`)});
 if(tas.length)tas.push('Vork, volle waterfles en een koelelement');
 if(mo&&wd(mo.datum)>1&&wd(mo.datum)<6)mo.momenten.forEach(m=>{const r=R[m.recept];if(!r||m.tel===0)return;
  if(r.bak&&!(wd(mo.datum)===2&&opZo(d.week)))uit.push(`${r.kort} voor je lunch`)});
 mo?.momenten.forEach(m=>{const r=R[m.recept];if(r?.vlees&&m.wat==='Avondeten')uit.push(`${gram(vleesG(r,m.voor))} ${klein(I[r.vlees].naam)} voor het avondeten, als dat in de vriezer ligt`)});
 return{tas,uit}}
/* Avondeten is vrij: wat er op tafel staat. Het toetje is de knop waarmee je de dag weer goed zet. */
function momenten(d,kaal,p=P){const volg=weekVan(d.week+1),zo=volg&&opZo(volg.week),zij=p===Z,k=kaal?'':bord[(zij?'s':'')+d.datum],a=d.momenten.find(m=>m.vrij);
 let l=d.momenten.filter(m=>!(m.prep&&zo)).map(m=>m.prep&&volg?{...m,tijd:prepUur(volg),tot:schuif(volg,volg.prep.eind)}:m);
 if(zo&&wd(d.datum)===0){const v=A[p].find(x=>x.datum===plus(d.datum,-1))?.momenten.find(m=>m.prep);if(v)l.push({...v,tijd:prepUur(volg),tot:schuif(volg,volg.prep.eind)})}
 if(zij){const t=uurCF(d.datum),mo=plus(d.datum,1),s=snack[d.datum];l=l.map(m=>m.kies&&R[s]?{...m,recept:s}:m.recept==='shake'&&k==='l'&&a?{...m,plus:{kwarkm:200,roodfruit:100},naam:'Eiwitshake en magere kwark met rood fruit'}:m);if(t)l=metSport(l,t,werkdag(d.datum));if(werkdag(d.datum))l=naarWerk(l,direct(d.datum)&&t);if(A[p].some(x=>x.datum===mo)&&(werkdag(mo)||ontdooi(mo)))l.push({tijd:'21:00',wat:'Klaarzetten',voor:mo})}
 else l=l.map(m=>m.recept!=='kwark'||!a||a.tijd>m.tijd?m:k==='l'?{...m,plus:{whey:20,banaan:120},naam:'Kwark met rood fruit, 20 g whey en een banaan'}:k==='z'?{...m,plus:{...m.plus,kwarkv:-125,kwarkm:75},naam:`Magere kwark met rood fruit${m.plus?.whey?` en ${m.plus.whey} g whey`:''}`}:m);
 return l.sort((x,y)=>x.tijd<y.tijd?-1:x.tijd>y.tijd?1:0)}
// Sport van Z: vaste dagen staan in het ritme bij "cf" (1 is maandag). Per datum kan het aan of uit, dan staat er een tijd of een streepje in sport.
const uurCF=s=>sport[s]?(sport[s]==='-'?'':sport[s]):S?.cf?.[wd(s)]||'';
// De vaste vrije dag staat in het ritme bij "vrij" (3 is woensdag). Dan hoeft er niks in de tas.
const werkdag=s=>!!(wd(s)%6)&&!S?.vrij?.includes(wd(s));
// De bak voor de dag na "voor" gaat 's avonds van de vriezer naar de koelkast, behalve als hij na de prep al in de koelkast ligt.
const ontdooi=voor=>{const na=A[Z].find(x=>x.datum===plus(voor,1)),n=na&&wd(na.datum),bak=n>1&&n<6&&na.momenten.find(m=>{const r=RR[Z][m.recept];return r?.bak&&(r.eigen||!(n===2&&opZo(na.week)))});return bak&&{na,bak}};
// Sport ze voor haar werk, dan gaat ze direct door. Het ontbijt gaat dan mee als havermoutpot en alles staat de avond ervoor klaar.
const direct=s=>werkdag(s)&&!!uurCF(s)&&uurCF(s)<'08:00';
const meeS=l=>{const r=l.filter(m=>R[m.recept]&&(m.mee||m.recept==='haverpot')).map(m=>({m,r:R[m.recept]})),w=f=>r.filter(f).flatMap(x=>x.r.bak||!x.r.mee?[x.r.kort]:x.r.mee),pot=x=>x.r.id==='haverpot',koud=x=>x.r.bak||x.m.kies;return{koud:[...w(pot),...w(x=>x.r.bak),...w(x=>x.m.kies)],tas:w(x=>!pot(x)&&!koud(x))}};
const naarWerk=(l,t)=>{if(t)l=l.map(m=>m.recept==='haverkwark'?{...m,recept:'haverpot',wat:'Ontbijt op je werk'}:m);return[...l,{tijd:t?klok(t,-20):'08:00',wat:t?'Van huis':'Naar je werk',doe:`Pak uit de koelkast: ${meeS(l).koud.map(klein).join(', ')}. Neem ook een koelelement uit de vriezer mee.`}]};
// Wat onder het sporten valt schuift naar erna. Een grote maaltijd vlak ervoor gaat in tweeen. Heeft ze 3 uur niks groots gehad, dan een banaan vooraf. Sport ze na het avondeten, dan komt de shake erna.
function metSport(l,t,werk){const T=inMin(t),na=klok(t,75),ver=m=>inMin(m.tijd)-T,maal=m=>m.vrij||['Ontbijt','Lunch','Avondeten'].includes(m.wat);
 l=l.map(m=>(m.recept||m.vrij)&&m.tel!==0&&ver(m)>=-20&&ver(m)<75?{...m,tijd:na}:m).map(m=>maal(m)&&ver(m)>=-90&&ver(m)<0?{...m,tip:`${m.tip?m.tip+' ':''}Je sport om ${t}. Neem nu de helft en de rest erna, dan ligt het niet zwaar.`}:m);
 if(l.some(m=>(m.vrij||m.wat==='Avondeten')&&ver(m)<0))l=l.map(m=>m.recept==='shake'?{...m,tijd:na,wat:'Na het sporten'}:m);
 const b=klok(t,T<480?-30:-45);if(!l.some(m=>ver(m)<0&&ver(m)>=(maal(m)?-180:m.recept==='stukfruit'?-90:0)))l.push({tijd:b,wat:'Voor het sporten',recept:'banaan',...(werk&&b>'08:00'&&b<'17:30'?{mee:1}:{})});
 return[...l,{tijd:t,tot:klok(t,60),wat:SPORT}]}
const telOp=l=>l.reduce((a,m)=>{if(m.recept&&m.tel!==0){const x=macro(R[m.recept],m.plus);a.kcal+=x.kcal;a.e+=x.e}return a},{kcal:0,e:0});
const actief=d=>P===Z?!!uurCF(d.datum):!!d.sport,doel=d=>P===Z?S.doel+(actief(d)?S.sport:0):weekVan(d.week).doel[d.sport?1:0];
const ruimte=d=>Math.round((doel(d)-telOp(momenten(d,1)).kcal)/50)*50; // wat er op een normale dag overblijft voor het avondeten
// Een recept met "eigen" is een bak die al in de vriezer lag. Die hoeft niet in de prep en de kcal zijn geschat.
// Hoeveel bakken maken jullie? Standaard uit weken.json, aan te passen met plus en min.
const som=o=>Object.values(o).reduce((a,x)=>a+x,0),bakken=w=>({...Object.fromEntries(w.prep.bakken),...keuze[w.week]});
const nodig=(w,p)=>{const n={};A[p].filter(d=>d.week===w.week).forEach(d=>d.momenten.forEach(m=>{const r=RR[p][m.recept];if(r?.bak&&!r.eigen)n[m.recept]=(n[m.recept]||0)+1}));return n};
// Preppen jullie samen of voor een van de twee? Dat volgt uit de aantallen: staan die precies op wat een van jullie nodig heeft, dan is de prep voor die persoon.
const alsVoor=(w,p)=>{const n=p?nodig(w,p):{};return Object.fromEntries(w.prep.bakken.map(([id,a])=>[id,p?n[id]||0:a]))},prepVoor=w=>{const b=bakken(w);return['',E,Z].find(p=>{const x=alsVoor(w,p);return Object.keys(b).every(id=>b[id]===(x[id]||0))})};
// VOOR: van elke soort eerst de bakken van E, dan die van Z (andersom als de prep voor Z is). Wat overblijft is reserve, met de portie van E.
const verdeel=w=>{const b=bakken(w),[een,twee]=prepVoor(w)===Z?[Z,E]:[E,Z],d=nodig(w,een),s=nodig(w,twee),o={[E]:{},[Z]:{},extra:{}};for(const id in b){o[een][id]=Math.min(d[id]||0,b[id]);o[twee][id]=Math.min(s[id]||0,b[id]-o[een][id]);o.extra[id]=b[id]-o[E][id]-o[Z][id]}return o};
// Een bestelling loopt van de prep op zaterdag tot de prep een week later, zo blijft alles vers.
const periode=(w,p)=>{const a=w.prep.datum+w.prep.begin,b=plus(w.prep.datum,7)+w.prep.begin;return A[p].flatMap(d=>(p===Z?momenten(d,1,p):d.momenten).filter(m=>d.datum+m.tijd>=a&&d.datum+m.tijd<b).map(m=>({...m,datum:d.datum})))},thuis=r=>r.soort==='Lunch thuis',los=r=>!r.bak&&(r.proberen||r.soort==='Avondeten');
const gepland=w=>{const g={};PP.forEach(p=>A[p].filter(d=>d.week===w.week).forEach(d=>d.momenten.forEach(m=>{const r=RR[p][m.recept];if(r&&los(r))g[d.datum+r.id]??={r:RR[E][r.id],datum:d.datum,n:m.voor}})));return Object.values(g)};
function boodschappen(w){const t={},vd=verdeel(w),er=(id,g,l)=>{if(!g)return;(t[id]??={g:0,r:new Set}).g+=g;if(l)t[id].r.add(l)};
 for(const[k,p]of VOOR)for(const id in vd[k])regels(RR[p][id]).forEach(([i,g])=>er(i,vd[k][id]*g,RR[p][id].kort));
 PP.forEach(p=>periode(w,p).forEach(m=>{const r=RR[p][m.recept];if(!r||r.bak||thuis(r)||los(r))return;regels(r).forEach(([i,g])=>er(i,g/(r.porties||1),`${klein(r.kort)} van ${NAAM[p]}`));for(const id in m.plus||{})er(id,m.plus[id])}));return t}
// Vult hoeveelheden in de prepstappen in: {teriyaki:kipfilet} uit de ingredienten, {teriyaki+honing} uit de saus, {teriyaki#} aantal bakken, {teriyaki~} gekookte rijst per bak, {zakjes} amandelen.
const TOK=/\{(\w*)([:+#~])(\w*)\}/g,uit=(r,deel,i,p=E)=>(deel===':'?RR[p][r].ing:RR[p][r].saus?.ing||[]).filter(x=>x[0]===i).reduce((a,x)=>a+x[1],0);
const vul=(t,b,w)=>{const vd=verdeel(w);return t.replace('{koel}',opZo(w.week)?'De bakken voor maandag en dinsdag':'De bakken voor maandag').replace('{zakjes}',periode(w,E).filter(m=>m.recept==='fruit'&&!(m.plus?.amandelen<0)).length).replace(TOK,(_,r,o,i)=>{if(o==='#')return r?b[r]:som(b);if(o==='~')return gaar(RR[E][r]);
 let g=Object.keys(b).filter(k=>!r||k===r).reduce((a,k)=>a+VOOR.reduce((z,[q,p])=>z+vd[q][k]*uit(k,o,i,p),0),0);if(g>=100&&!I[i].blik)g=Math.round(g/10)*10;return I[i].st&&I[i].g?gram(g):maat(i,g)})};
// Bakken vullen: per persoon de rijst en de groente, de rest van de pan gaat eerlijk door het aantal bakken.
const gaar=r=>gram(Math.round(r.ing.filter(x=>x[0]==='basmati').reduce((a,x)=>a+x[1],0)*2.7/10)*10);
const vulBlok=(w,b)=>{const vd=verdeel(w),l=[],n=VOOR.reduce((z,[k])=>z+Object.keys(b).filter(id=>vd[k][id]).length,0);for(const id in b)if(b[id]){const g=R[id].vul||{groente:[],pan:R[id].kort};
 for(const[k,p]of VOOR)if(vd[k][id]){const r=RR[p][id],x=vd[k][id];l.push(`<h4>${n>1?`In ${x>1?`de ${x} ${esc(klein(r.kort))}ken`:`de ${esc(klein(r.kort))}`} ${k==='extra'?'voor de reserve':'van '+NAAM[p]}`:'In elke bak gaat'}:</h4><ul class="erin"><li><b>${gaar(r)}</b><span>gekookte rijst</span></li>${g.groente.map(i=>{const y=r.ing.find(z=>z[0]===i),v=/bevroren/.test(y[2]||'');return `<li><b>${gram(y[1])}</b><span>${v?'bevroren ':''}${esc(klein(I[i].naam))}${v?', niet eerst koken':''}</span></li>`}).join('')}<li><b>1 deel</b><span>${esc(klein(g.pan))}${R[id].saus?' met saus':''}</span></li></ul>`)}
 l.push(`<p><b>Zo verdeel je de ${esc(klein(g.pan))}:</b> weeg alles${R[id].saus?' met de saus erbij':''} en deel het door ${b[id]}.${g.vb?` Is het bijvoorbeeld samen ${nl(b[id]*g.vb)} g, dan gaat er ${g.vb} g in elke bak.`:''}${g.top?` Daarna ${esc(g.top)}.`:''}</p>`)}return l.join('')};
const telt=(t,b)=>{const n=[...t.matchAll(TOK)].map(x=>x[1]).filter(Boolean);return !n.length||n.some(r=>b[r])};
// Een prepstap: doe (de kop), duur in minuten, bij (alleen als dat gerecht meedoet), zo (wat je precies doet), vul 1 (wat er in elke bak gaat) en waarom.
// In zo is een zin iets wat je doet, en een rijtje wat erbij gaat ("{teriyaki:maizena}|maizena") of wat je pakt ("Vergiet"). Begint een regel met [tikka], dan staat hij er alleen als dat gerecht meedoet.
const doetMee=(t,b)=>{const q=t.match(/^\[(!?)(\w+)\] /);return(!q||!!b[q[2]]!==!!q[1])&&telt(t,b)},stappenVan=(w,b)=>w.prep.stappen.map((s,i)=>({...s,i})).filter(s=>s.bij?b[s.bij]:telt(s.doe,b));
function prepStap(s,nr,w,b){const kaalT=t=>vul(t.replace(/^\[!?\w+\] /,''),b,w),vet=t=>esc(vul(t.replace(/^\[!?\w+\] /,'').replace(TOK,'**$&**'),b,w)).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>'),
 rij=x=>{if(!Array.isArray(x))return doetMee(x,b)?`<li>${vet(x)}</li>`:'';const l=x.filter(y=>doetMee(y,b));
  return `<li class="los"><ul class="${l[0].includes('|')?'erin':'pak'}">${l.map(y=>{const[h,...t]=y.split('|');return t.length?`<li><b>${esc(kaalT(h))}</b><span>${vet(t.join('|'))}</span></li>`:`<li>${esc(kaalT(h))}</li>`}).join('')}</ul></li>`};
 return `<div class="pstap"><b class="pnr">${nr}</b><div><h3>${esc(kaalT(s.doe))}</h3>${s.duur?`<small>${s.duur} ${s.duur>1?'minuten':'minuut'}</small>`:''}</div>${teller('p'+w.week+'|'+s.i,'')}
 <div class="pin">${s.vul?`<div class="zo">${Object.keys(b).filter(id=>b[id]&&R[id].foto).map(id=>foto(R[id],1)).join('')}</div>`:''}${s.zo?`<ul class="doen">${s.zo.map(rij).join('')}</ul>`:''}${s.vul?vulBlok(w,b):''}${s.waarom?`<p class="mut"><b>Waarom:</b> ${vet(s.waarom)}</p>`:''}</div></div>`}
const teller=(k,t)=>`<label class="vink"><input type="checkbox" data-k="${kaal(k)}"${t?'':' aria-label="Stap klaar"'}${vink[k]?' checked':''}><span>${t}</span></label>`;

/* Dag */
const kopWeek=(w,doel)=>{const i=W.indexOf(w),a=W[i-1],b=W[i+1],l=(x,r)=>x?`<a href="#${doel(x)}" aria-label="${r?'Volgende':'Vorige'} week">${pijl(r)}</a>`:`<i>${pijl(r)}</i>`;
 return `<div class="week">${l(a,0)}<span>Week ${w.week}, ${reeks(w)}</span>${l(b,1)}</div>`};
function toonDag(s){scherm=s;const d=dagVan(s),w=weekVan(d.week),nu=iso(new Date()),l=momenten(d),t=telOp(l),vrij=l.some(m=>m.vrij);if(vrij){t.kcal+=ruimte(d)+(BORD.find(x=>x[0]===bord[dk(s)])?.[1]||0);t.e+=bord[dk(s)]==='l'?EIWIT[P]-20:EIWIT[P]}
 const ds=D.filter(x=>x.week===d.week);
 const soortDag=P===Z?(actief(d)?'sportdag':''):d.sport?'trainingsdag':'rustdag',voor=(s===nu?'Vandaag'+(soortDag?', '+soortDag:''):soortDag&&groot(soortDag));
 $('kop').innerHTML=`<div class="wrap">${wissel()}${kopWeek(w,x=>'d-'+x.van)}<h1>${groot(naam(s))}</h1><p>${voor?voor+'. ':''}${esc(vrij?`Ongeveer ${nl(Math.round(t.kcal/50)*50)} kcal en ${nl(Math.round(t.e/5)*5)} g eiwit.`:`${nl(Math.round(t.kcal/10)*10)} kcal en ${nl(t.e)} g eiwit.`)}</p>
 <nav class="dagen" aria-label="Dagen">${ds.map(x=>`<a href="#d-${x.datum}" class="${actief(x)?'sp':''}"${x.datum===s?' aria-current="page"':''} aria-label="${vol(x.datum)}${actief(x)?', trainingsdag':''}">${kort(x.datum)}<b>${dat(x.datum).getDate()}</b></a>`).join('')}</nav></div>`;
 const eerste=W[0],laatste=D[D.length-1].datum;
 let h=nu<D[0].datum&&w===eerste?`<div class="tip">Je begint maandag ${dat(D[0].datum).getDate()} ${MN[dat(D[0].datum).getMonth()]}. ${groot(vol(prepDag(eerste)))} om ${esc(prepUur(eerste))} is jullie <a href="#prep">eerste prep</a>, dus <a href="#lijst">bestel</a> daarvoor.</div>`
  :nu>laatste?`<div class="tip">Deze week staat er nog niet in. ${P===Z?NAAM[E]+' vult hem op woensdag.':'Stuur "Nieuwe week" in Claude, dan vul ik hem.'}</div>`
  :w.status==='voorstel'?`<div class="tip">De lunches van week ${w.week} zijn een voorstel. Wil je iets anders? Zeg het ${P===Z?'tegen '+NAAM[E]:'in Claude'}.</div>`:'';
 h+=(P===Z?sportvraag(d)+(werkdag(s)&&!dagVan(plus(s,-1))?klaarS(s,1):''):'')+'<div>'+l.map(m=>rij(m,d,l)).join('')+'</div>'+(P===Z?uitlegZ(d):'');
 $('in').innerHTML=h;markeer(s)}
// Alleen voor Z: sport je vandaag, en de uitleg uit het ritme.
const sportvraag=d=>{const t=uurCF(d.datum);return `<div class="cf"><b>${esc(SPORT)} ${d.datum===iso(new Date())?'vandaag':'op '+naam(d.datum)}?</b><div class="kies"><button data-sport="${d.datum}|0" aria-pressed="${!t}">Nee</button><button data-sport="${d.datum}|1" aria-pressed="${!!t}">Ja</button></div>${t?`<label class="uur">Hoe laat begin je? <input type="time" data-cf="${d.datum}" value="${esc(t)}"></label>`:''}</div>`};
const uitlegZ=d=>(S.uitleg||[]).map(u=>`<section class="waarom"><h2>${esc(u.kop)}</h2>${u.tekst.map(t=>`<p>${tekst(t).replace(/href="(#(?:tussen-|r-\w+@))"/g,`href="$1${d.datum}"`)}</p>`).join('')}</section>`).join('\n ');
const BORD=[['l',-250,'soep of salade'],['n',0,'het bord hierboven'],['z',250,'hele pizza of friet']]; // kcal boven of onder de ruimte van die dag
const BORDJE='<svg viewBox="0 0 96 96" role="img" aria-label="Bord: half groente, een kwart vlees, een kwart rijst of pasta"><circle cx="48" cy="48" r="46" fill="var(--vlak)" stroke="var(--lijn)" stroke-width="2"/><path d="M46 11a37 37 0 0 0 0 74z" fill="#6f9f4a"/><path d="M50 11a37 37 0 0 1 35 35H50z" fill="#b8495c"/><path d="M50 85a37 37 0 0 0 35-35H50z" fill="#ffb320"/></svg>';
function avond(m,d,l,data,tijd){const zij=P===Z,k=bord[dk(d.datum)]||'n',knop=l.some(x=>(x.recept==='kwark'||x.recept==='shake')&&x.tijd>m.tijd);
 return `<div class="rij breed" ${data}>${tijd}<div><small>Avondeten</small><h3>Wat er op tafel staat</h3><small>${esc(`Vandaag is er ongeveer ${ruimte(d)} kcal ruimte voor.`)}</small>
 <div class="bord">${BORDJE}<ul><li style="--c:#6f9f4a">Half bord groente</li><li style="--c:#b8495c">Vlees of kip zo groot als je hand</li><li style="--c:#ffb320">Rijst of pasta zo groot als je vuist, of ${zij?2:3} aardappels</li></ul></div>
 <small>Wraps: 2. Taco's: ${zij?2:3}. Pizza: een halve, met salade erbij.</small><a class="uitlink" href="#buiten-${d.datum}">Uit eten? Zo kies je slim</a>${m.tip?`<small class="extra">${esc(m.tip)}</small>`:''}
 ${knop?`<p class="hoe">Hoeveel zat er op je bord?</p><div class="kies kcalk">${BORD.map(([a,x,b])=>`<button data-bord="${d.datum}|${a}" aria-pressed="${a===k}">${ruimte(d)+x}${a==='z'?'+':''} kcal<small>${b}</small></button>`).join('')}</div><small>${k==='l'?(zij?'Je krijgt nu een bak kwark met fruit bij je shake.':'Je toetje is nu groter, met whey en een banaan.'):k==='z'?(zij?'Dan is alleen je shake genoeg. Morgen eet je gewoon weer normaal.':'Je toetje is nu lichter. Morgen eet je gewoon weer normaal.'):zij?'Kies wat het dichtst in de buurt komt. Was het weinig, dan komt er straks iets bij.':'Kies wat het dichtst in de buurt komt, dan past je toetje zich aan.'}</small>`:''}</div></div>`}
// Z zet 's avonds klaar voor de dag erna. De bak voor de dag daarna gaat dan van de vriezer naar de koelkast, zo is hij op tijd ontdooid.
function klaarS(voor,eerder){const mo=dagVan(voor),l=momenten(mo,1),t=uurCF(voor),vroeg=direct(voor),{koud,tas}=meeS(l),uit=ontdooi(voor),werk=werkdag(voor),k=`s${mo.week}|${voor}|`;
 const lijst=(h,a)=>a.length?`<h3>${h}</h3>${a.map(x=>teller(k+x,x==='Havermoutpot'?`Havermoutpot, <a href="#r-haverpot@${voor}">zo maak je hem</a>`:esc(x))).join('')}`:'';
 return `<div class="klaar" ${eerder?'':'data-van="21:00" data-tot="21:40"'}><h2><span>21:00</span>${eerder?`${groot(naam(plus(voor,-1)))}avond, voor ${naam(voor)}`:werk?`Klaarzetten voor ${naam(voor)}`:'Morgen ben je vrij'}</h2>${werk?lijst('Klaar in de koelkast',koud)+lijst('In je tas',[...tas,'Vork, lepel en volle waterfles',...(vroeg?['Kleren voor na het sporten']:t>='12:00'&&t<'18:30'?['Sportkleren']:[])]):''}${uit?lijst(`Van de vriezer naar de koelkast, voor ${naam(uit.na.datum)}`,[R[uit.bak.recept].kort+' voor je lunch']):''}${vroeg?`<p>Leg je sportkleren en een banaan klaar. Wekker op ${klok(t,-40)}, om 22:00 naar bed.</p>`:''}</div>`}
const heetVandaag=(m,r,lang)=>m.naam||(lang?r.naam:r.kort)+Object.entries(m.plus||{}).filter(e=>e[1]>0).map(([id,g])=>` en ${g} g ${klein(I[id].naam)}`).join('');
function rij(m,d,l){const r=R[m.recept],tijd=`<span class="kl">${esc(m.tijd)}</span>`,data=`data-van="${esc(m.tijd)}" data-tot="${esc(m.tot)}"`;
 if(m.wat==='Klaarzetten'){if(m.voor)return klaarS(m.voor);const{tas,uit}=klaarzetten(d),k=`d${d.week}|${d.datum}|`;if(!tas.length&&!uit.length)return'';
  return `<div class="klaar" ${data}><h2><span>${esc(m.tijd)}</span>${tas.length?'Klaarzetten voor je werk':'Vast voor morgen'}</h2>${tas.length?`<h3>In je tas</h3>${tas.map(x=>teller(k+x,esc(x))).join('')}`:''}${uit.length?`<h3>Van de vriezer naar de koelkast, voor morgen</h3>${uit.map(x=>teller(k+x,esc(x))).join('')}`:''}</div>`}
 if(m.vrij)return avond(m,d,l,data,tijd);
 if(!r||m.tel===0){const li=m.training?(THUIS.apps.includes('sport')?`${TRAIN}#${esc(m.training)}`:''):m.prep?'#prep-'+(d.week+1):m.lijst?'#lijst-'+(d.week+1):r||m.link?'#r-'+(m.link||r.id)+'@'+d.datum:'',wat=m.training?(li?'Oefeningen en gewichten bekijken':''):m.prep?'Naar de prep':m.lijst?'Naar de lijst':r||m.link?'Naar het recept':'';
  return `<${li?`a href="${li}"`:'div'} class="rij breed" ${data}>${tijd}<div><h3>${esc(m.wat)}${m.tot?`, tot ${esc(m.tot)}`:''}</h3>${m.doe?`<p>${esc(m.doe)}</p>`:''}${wat?`<span class="zegt">${wat}</span>`:''}</div></${li?'a':'div'}>`}
 const x=macro(r,m.plus),av=m.wat==='Avondeten',gr=av||m.wat==='Lunch',b=m.begin||(av?klok(m.tijd,-r.min):'');
 return `<a href="#r-${r.id}@${d.datum}" class="rij${gr?' breed':''}" ${data}>${gr?foto(r,1):''}${tijd}<div><small>${esc(m.wat)}</small><h3>${esc(heetVandaag(m,r,gr))}</h3><small>${r.eigen?'Geschat: ':''}${kE(x)}</small>${b?`<small class="extra">Begin om ${b} met koken.</small>`:''}${r.bak?`<small class="extra">${m.mee?'Zet hem op je werk meteen in de koelkast. ':''}Magnetron: 5&nbsp;tot&nbsp;6&nbsp;minuten op 800&nbsp;watt, halverwege roeren.</small>`:''}${m.tip?`<small class="extra">${esc(m.tip)}</small>`:''}</div>${gr?'':foto(r)}</a>${m.wat==='Lunch'&&!m.mee&&B.length?`<a class="uitlink" href="#buiten-${d.datum}">Uit lunchen? Zo kies je slim</a>`:''}${m.kies?`<a class="uitlink" href="#tussen-${d.datum}">Liever iets anders? Kies een snack</a>`:''}`}
const foto=(r,g)=>r.foto?`<img src="img/${esc(r.foto)}${g?'':'-klein'}.jpg" alt=""${g===2?'':' loading="lazy"'}>`:'<img alt="" src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7">';
function markeer(s){document.querySelectorAll('.nu').forEach(e=>e.remove());if(s!==iso(new Date()))return;const n=new Date(),m=n.getHours()*60+n.getMinutes();let klaar=0;
 document.querySelectorAll('[data-van]').forEach(e=>{const v=inMin(e.dataset.van),t=e.dataset.tot?inMin(e.dataset.tot):v+40,weg=t<m;e.classList.toggle('voorbij',weg);
  if(!weg&&!klaar){klaar=1;const k=e.querySelector('h3,h2');if(k&&e.classList.contains('rij'))k.insertAdjacentHTML('beforebegin',`<span class="nu">${v<=m?'Nu':'Hierna'}</span>`)}})}

/* Lunchprep, op zaterdag of zondag */
const prepWeek=()=>W.find(w=>w.prep&&plus(w.prep.datum,1)>=iso(new Date()))||W[W.length-1];
const prepTijd=w=>`${esc(prepUur(w))} tot ${esc(schuif(w,w.prep.eind))}`,dagKort=s=>`${groot(naam(s))} ${dat(s).getDate()} ${MN[dat(s).getMonth()].slice(0,3)}`;
function toonPrep(n){const w=weekVan(n);
 if(!w){const v=W[W.length-1];$('kop').innerHTML=`<div class="wrap">${kopWeek(v,x=>'prep-'+x.week)}<h1>Lunchprep</h1><p>Week ${esc(n)} is nog niet gevuld.</p></div>`;$('in').innerHTML=`<div class="tip">${P===Z?NAAM[E]+' vult hem op woensdag.':'Stuur woensdag "Nieuwe week" in Claude.'} Dan komen jullie lunches, de prep en de boodschappen hier te staan.</div>`;return}
 const p=w.prep,b=bakken(w),vd=verdeel(w),nd={[E]:nodig(w,E),[Z]:nodig(w,Z)},extra=som(vd.extra),mis=som(nd[E])+som(nd[Z])-som(vd[E])-som(vd[Z]),koel=[],vries=[],zo=opZo(n),pv=prepVoor(w),over={[E]:{...vd[E]},[Z]:{...vd[Z]}};
 A[E].filter(d=>d.week===n&&wd(d.datum)>0&&wd(d.datum)<6).forEach(d=>{const wie=PP.map(q=>{const m=A[q].find(x=>x.datum===d.datum)?.momenten.find(x=>RR[q][x.recept]?.bak);return m&&over[q][m.recept]-->0&&`${NAAM[q]}: ${klein(RR[q][m.recept].kort)}`}).filter(Boolean);if(wie.length)(wd(d.datum)<(zo?3:2)?koel:vries).push([kort(d.datum),...wie])});
 for(const id in b)if(vd.extra[id])vries.push(['Extra',`${vd.extra[id]} keer ${klein(R[id].kort)}`]);
 const li=a=>`<ul>${a.map(([d,...x])=>`<li><b>${d}</b><span>${x.map(esc).join('<br>')}</span></li>`).join('')}</ul>`,stap=stappenVan(w,b),duurt=Math.ceil(stap.reduce((a,x)=>a+(x.duur||0),0)/5)*5;
 const knop=(id,s)=>`<button data-b="${n}|${id}|${s}" aria-label="Een ${kaal(klein(R[id].kort))} ${s>0?'meer':'minder'}"${s<0&&!b[id]?' disabled':''}><svg class="l" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12${s>0?'M12 6v12':''}"/></svg></button>`;
 $('kop').innerHTML=`<div class="wrap">${kopWeek(w,x=>'prep-'+x.week)}<h1>Lunchprep</h1><p>${groot(vol(prepDag(w)))}, <span id="van">${prepTijd(w)}</span>. Jullie lunches voor de werkweek.</p></div>`;
 $('in').innerHTML=`<h2>Wanneer?</h2><div class="kies">${[0,1].map(x=>`<button data-pd="${n}|${x}" aria-pressed="${x===+zo}">${dagKort(plus(p.datum,x))}</button>`).join('')}</div><label class="uur">Beginnen om <input type="time" data-pt="${n}" value="${esc(prepUur(w))}"></label>
 <section><h2>Hoeveel bakken?</h2>${som(nd[E])&&som(nd[Z])?`<div class="kies">${['',...PP].map(q=>`<button data-pv="${n}|${q}" aria-pressed="${q===pv}">${q?'Alleen '+NAAM[q]:'Samen'}</button>`).join('')}</div>`:''}<div class="bakken">${p.bakken.map(([id])=>`<div>${foto(R[id])}<a href="#r-${id}">${esc(R[id].kort)}</a><span class="stel">${knop(id,-1)}<b>${b[id]}</b>${knop(id,1)}</span></div>`).join('')}</div>
 <p class="mut">${mis&&pv?`Genoeg voor de werkweek van ${NAAM[pv]}. ${NAAM[pv===E?Z:E]} eet dan iets anders.`:mis?`Dat is ${mis} te weinig voor jullie werkweek. Geen probleem als er nog bakken in de vriezer liggen.`:`${som(nd[E])} voor ${NAAM[E]}${som(nd[Z])?` en ${som(nd[Z])} voor ${NAAM[Z]}`:''}${extra?`. De andere ${extra} ${extra>1?'zijn':'is'} reserve voor de vriezer`:', precies genoeg voor jullie werkweek'}.`} De stappen en boodschappen rekenen mee.</p></section>
 <section><h2>Stap voor stap</h2><p class="mut" style="margin:6px 0 10px">Begin bij stap 1 en ga gewoon op volgorde. Vink een stap af als hij klaar is, dan klapt hij dicht. ${duurt?`Alleen ben je ongeveer ${duurt} minuten bezig, samen gaat het sneller. `:''}<span id="samen"></span></p>${stap.map((s,i)=>prepStap(s,i+1,w,b)).join('')}</section>
 <section><h2>Wat gaat waar</h2><p class="mut" style="margin-top:6px">Gekookt eten blijft 2 dagen goed in de koelkast. Daarom gaat alles vanaf ${zo?'woensdag':'dinsdag'} de vriezer in.</p><div class="waar"><div><h3>Koelkast</h3>${li(koel)}</div><div class="v"><h3>Vriezer</h3>${li(vries)}</div></div></section>
 <section class="waarom"><h2>Als het anders loopt</h2><p>${P===Z?'<b>Lunch je een keer iets anders?</b> Prima, laat je bak dan gewoon in de vriezer. Dan heb je er later een over.':'<b>Heeft '+NAAM[Z]+' iets voor je lunch gemaakt?</b> Eet dat gerust en laat je eigen bak in de vriezer. Zeg in Claude wat het was, dan weet je of je die dag nog eiwit tekortkomt.'}</p><p><b>Bak vergeten uit de vriezer te halen?</b> Neem hem bevroren mee. Is hij dan nog hard, reken op 12 tot 15 minuten op 800 watt. Roer twee keer en eet hem pas als alles dampt.</p><p><b>Geen tijd voor de prep?</b> ${P===Z?'Neem dan <a href="#r-boterham">boterhammen met hüttenkäse en kip</a>. In vijf minuten klaar en ook 45 g eiwit.':'Neem een XXL-maaltijd met een banaan erbij, liefst hooguit twee keer per week.'}</p><p><b>Hoe lang blijft het goed?</b> In de koelkast 2 dagen, in de vriezer 3 maanden. Eenmaal warm geweest? Restje dan weggooien.</p></section>`}

/* Recepten */
const geweest=r=>D.filter(x=>x.datum<iso(new Date())&&x.momenten.some(m=>m.recept===r.id&&m.tel!==0)).pop();
const wanneer=(r,p=P)=>{const nu=iso(new Date()),d=A[p].filter(x=>x.datum>=nu&&x.momenten.some(m=>m.recept===r.id&&m.tel!==0));return d};
function toonRecepten(){const mijn=Object.values(R).filter(r=>!r.eigen&&(!r.voor||r.voor===P)),g=[...new Set(mijn.map(r=>r.soort))],orde=P===Z?['Lunchbakken','Eiwitsnacks','Ontbijt','Tussendoor en toetjes','Lunch thuis','Avondeten']:['Lunchbakken','Ontbijt','Tussendoor en toetjes','Eiwitsnacks','Lunch thuis','Avondeten'],proef=mijn.filter(r=>r.proberen);g.sort((a,b)=>orde.indexOf(a)-orde.indexOf(b));
 const kaart=r=>{const x=macro(r),d=!r.zeg&&wanneer(r)[0]||(r.proberen&&wanneer(r,E)[0]);return `<a href="#r-${r.id}">${foto(r,1)}<h3>${esc(r.kort)}</h3><small>${kE(x)}</small>${d||r.proberen?`<small class="zegt">${d?dagKort(d.datum):geweest(r)?'Geprobeerd. Blijft hij?':'Nog geen dag'}</small>`:''}</a>`};
 $('kop').innerHTML=`<div class="wrap">${wissel()}<h1>Recepten</h1><p>${mijn.length} gerechten, met de porties van ${NAAM[P]}.</p></div>`;
 $('in').innerHTML=(B.length?`<a class="kaartje" href="#buiten"><svg class="l" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.500 3v18M17 21v-7c-2 0-3-1.500-3-5 0-3.500 1.500-6 3-6z"/></svg><span><b>Buiten de deur</b>Wat je het beste neemt bij ${B.length} soorten eettentjes.</span></a>`:'')+`<h2>Binnenkort proberen</h2><div class="tip" style="margin:12px 0 0"><b>Recept gezien?</b> ${P===Z?'Stuur het naar '+NAAM[E]+' en zeg wanneer je het wilt eten. Dan komt het hier en in jullie boodschappenlijst.':'Stuur het in Claude en zeg wanneer je het wilt eten. Dan komt het hier, in je agenda en in jullie boodschappenlijst.'}</div><div class="kaarten">${proef.map(kaart).join('')||'<p class="mut">Er staat nu niks gepland.</p>'}</div>`
 +g.map(s=>{const l=mijn.filter(r=>r.soort===s&&!r.proberen);return l.length?`<h2>${esc(s)}</h2>${s==='Avondeten'?'<p class="mut" style="margin-top:6px">Ideeën, ze staan nergens vast. Zin in een van deze? Zeg '+(P===Z?'tegen '+NAAM[E]:'in Claude')+' op welke dag.</p>':s==='Eiwitsnacks'?'<p class="mut" style="margin-top:6px">Weinig kcal, veel eiwit en gewoon eten zonder poespas.</p>':''}<div class="kaarten">${l.map(kaart).join('')}</div>`:''}).join('')+'<p class="mut">De foto\'s zijn met AI gemaakt, dus jouw bord kan er iets anders uitzien. Kcal en eiwit zijn berekend met etiketten en gemiddelden en schelen per merk een paar procent.</p>'}
// Kom je uit een dag (#r-kwark@2027-01-04), dan staan de hoeveelheden van die dag er, met de whey en het lichtere of grotere toetje.
// Een stap die begint met [whey] staat er alleen als dat erin zit, met [!whey] alleen als het er niet in zit.
function vanDag(r,dg){const m=dg&&momenten(dg).find(x=>x.recept===r.id&&x.tel!==0),pl=Object.entries(m?.plus||{});if(!pl.length)return{r};
 const n=r.porties||1,ing=[...r.ing.map(([i,g,...z])=>[i,g+(m.plus[i]||0)*n,...z]),...pl.filter(([i])=>!r.ing.some(x=>x[0]===i)).map(([i,g])=>[i,g*n])].filter(x=>x[1]>0),k=(r.id==='kwark'||r.id==='shake')&&m.naam?bord[dk(dg.datum)]:'';
 return{r:{...r,ing,naam:heetVandaag(m,r,1)},zeg:`Jouw portie voor ${vol(dg.datum)}. ${k==='l'?`Groter, want je avondeten was rond ${ruimte(dg)-250} kcal.`:k==='z'?`Lichter, want je avondeten was ${ruimte(dg)+250} kcal of meer.`:P===E&&m.plus.whey>0?'Met whey, want je traint die dag.':''}`}}
function toonRecept(id,dg){const{r,zeg}=vanDag(R[id],dg),wk=W.filter(w=>w.prep.bakken.some(b=>b[0]===id)),aantalB=Math.max(2,bakken(wk.find(w=>w.prep.datum>=iso(new Date()))||wk[wk.length-1]||W[0])[id]||r.knop?.[2]||3),x=macro(r),av=r.soort==='Avondeten',wb=wk.find(w=>w.prep.datum>=iso(new Date()))||wk[wk.length-1],vd=r.bak&&wb&&verdeel(wb),vr=av&&dg&&momenten(dg).find(m=>m.recept===id&&m.voor)?.voor||0,k=av?[['Mijn portie',1],...(vr>1&&vr!==GEZIN?[[`Voor ${vr}`,vr]]:[]),['Hele gezin',GEZIN]]:r.bak&&!r.eigen?[['1 bak',1],[`${aantalB} bakken`,aantalB]]:null,f=porties[id]??(vr||(k?k[1][1]:1)),d=wanneer(r);
 const pan=av&&f===GEZIN?RR[E][id]:r,samen=vd&&f===aantalB&&VOOR.reduce((z,[q])=>z+vd[q][id],0)===f,ing=(a,deel=':')=>`<ul class="ing">${a.map(([i,g,t,gz])=>{const n=samen?VOOR.reduce((z,[q,p])=>z+vd[q][id]*uit(id,deel,i,p),0):g*(f===GEZIN&&av&&gz||f);return `<li><b>${esc(maat(i,n))}</b><span>${esc(heet(i,n))}${t?`<small>${esc(t)}</small>`:''}</span></li>`}).join('')}`;
 const zit=t=>{const q=t.match(/^\[(!?)(\w+)\] /);return !q||r.ing.some(x=>x[0]===q[2])!==!!q[1]},st=a=>`<ol class="stap">${a.filter(zit).map(s=>`<li><span>${esc(s.replace(/^\[!?\w+\] /,''))}</span></li>`).join('')}</ol>`,s=r.saus;
 $('kop').innerHTML=`<div class="wrap">${foto(r,2)}<a class="terug" href="${dg?`#d-${dg.datum}`:'#recepten'}">${pijl(0)}Terug</a></div>`;
 $('in').innerHTML=`<h1 style="font-size:34px">${esc(r.naam)}</h1><p class="mut" style="margin-top:8px">${r.min>1?`${r.min} minuten. `:''}${zeg?esc(zeg):r.zeg?esc(r.zeg):r.soort==='Ontbijt'?'Elke dag je ontbijt.':d.length?`Staat op ${d.slice(0,4).map(x=>naam(x.datum)+' '+dat(x.datum).getDate()).join(', ').replace(/, ([^,]*)$/,' en $1')} ${MN[dat(d[Math.min(d.length,4)-1].datum).getMonth()]}.`:r.proberen&&wanneer(r,E)[0]?`Staat bij ${NAAM[E]} op ${vol(wanneer(r,E)[0].datum)}.`:r.bak?'Staat nu niet op het menu.':r.proberen&&geweest(r)?`Geprobeerd op ${vol(geweest(r).datum)}. ${P===Z?'Laat '+NAAM[E]+' weten':'Zeg in Claude'} of hij mag blijven.`:r.soort==='Eiwitsnacks'?'Voor als je tussendoor trek hebt.':`Staat nog niet op een dag. Zeg ${P===Z?'tegen '+NAAM[E]:'in Claude'} wanneer je het wilt eten.`}</p>
 <div class="feit"><div><b>${nl(x.kcal)}</b><span>kcal</span></div><div><b>${nl(x.e)} g</b><span>eiwit</span></div><div><b>${nl(x.v)} g</b><span>vet</span></div><div><b>${nl(x.k)} g</b><span>koolhydraten</span></div></div>
 <h2>Dit heb je nodig</h2>${k?`<div class="kies">${k.map(([l,n])=>`<button data-r="${id}" data-n="${n}" aria-pressed="${n===f}">${l}</button>`).join('')}</div>${av&&f===GEZIN?`<p class="mut">${P===Z?'Neem jij iets minder rijst, aardappel of brood dan '+NAAM[E]+'.':'Jij neemt een derde van de pan.'} Bovenstaande kcal zijn voor jouw deel.</p>`:av&&f>1?`<p class="mut">Jij neemt ${f===2?'de helft':'jouw deel'} van de pan. Bovenstaande kcal zijn voor jouw deel.</p>`:samen?`<p class="mut">${[[vd[E][id],'voor '+NAAM[E]],[vd[Z][id],'voor '+NAAM[Z]],[vd.extra[id],'reserve']].filter(x=>x[0]).map(x=>x.join(' ')).join(', ').replace(/, ([^,]*)$/,' en $1')}, met ieders eigen portie. De kcal hierboven zijn voor 1 bak van jou.</p>`:''}`:r.porties?`<p class="mut">Voor ${r.porties} ${esc(r.knop[1])}. De kcal hierboven zijn voor 1.</p>`:''}
 ${ing(pan.ing)}${r.vrij?`<li><b>Naar smaak</b><span>${esc(r.vrij)}</span></li>`:''}</ul>
 ${s?`<section class="saus"><h2>${esc(s.naam)}</h2><div style="margin-top:8px">${ing(pan.saus.ing,'+')}</ul></div>${st(s.stappen)}</section>`:''}
 <section><h2>Zo maak je het</h2>${st(r.stappen)}</section>
 <section class="waarom"><h2>Waarom zo</h2><p>${esc(r.waarom)}</p>${r.warm?`<p><b>Opwarmen.</b> ${esc(r.warm)}</p>`:''}${r.bewaar?`<p><b>Bewaren.</b> ${esc(r.bewaar)}</p>`:''}${r.bron?`<p><b>Bron.</b> <a href="${esc(r.bron.url)}">${esc(r.bron.naam)}</a>. ${esc(r.bron.tekst)}</p>`:''}</section>
 ${r.foto?'<p class="mut" style="margin-top:18px;font-size:15px">De foto is met AI gemaakt.</p>':''}`}

/* Een andere snack kiezen voor een dag */
function toonTussen(dg){const nu=dg&&momenten(dg).find(m=>m.kies)?.recept,l=Object.values(R).filter(r=>r.soort==='Eiwitsnacks').sort((a,b)=>macro(a).kcal-macro(b).kcal);
 $('kop').innerHTML=`<div class="wrap"><a class="naar" href="${dg?'#d-'+dg.datum:'#recepten'}">${pijl(0)}Terug</a><h1>Eiwitsnacks</h1><p>${dg?`Kies wat je ${vol(dg.datum)} neemt. Je dag en de boodschappen passen zich aan.`:'Weinig kcal, veel eiwit.'}</p></div>`;
 $('in').innerHTML=`<div class="snacks">${l.map(r=>`<div><a href="#r-${r.id}" aria-hidden="true" tabindex="-1">${foto(r)}</a><div><h3><a href="#r-${r.id}">${esc(r.kort)}</a></h3><small>${kE(macro(r))}${r.mee?'':', voor thuis'}</small>${dg?`<button data-snack="${dg.datum}|${r.id}" aria-pressed="${r.id===nu}">${r.id===nu?'Staat op je dag':'Kies deze'}</button>`:''}</div></div>`).join('')}</div>`}

/* Buiten de deur: buiten.json, per soort [wat, kcal, eiwit]. Het zijn schattingen met gewone porties. */
function toonBuiten(dg){const k=(n,e)=>n?`<span class="kc">${nl(n)} kcal${e?`<small>${e} g eiwit</small>`:''}</span>`:'',rijtje=([w,n,e,r])=>{const x=r&&R[r]?macro(R[r]):null;return`<li><span>${x?`<a href="#r-${r}">${esc(w)}</a>`:esc(w)}</span><b>${nl(x?x.kcal:n)} kcal${(x?x.e:e)>5?`<small>${nl(x?x.e:e)} g eiwit</small>`:''}</b></li>`};
 $('kop').innerHTML=`<div class="wrap"><a class="naar" href="${dg?'#d-'+dg.datum:'#recepten'}">${pijl(0)}Terug</a><h1>Buiten de deur</h1><p>Je hoeft niks te laten. Kies alleen slim, dan past het gewoon in je dag.</p></div>`;
 $('in').innerHTML=`<ol class="regels"><li><b>1</b><span><b>Eerst eiwit.</b> Vlees, kip of ei is je hoofdding, de rest is erbij.</span></li><li><b>2</b><span><b>Kies één extra.</b> Friet, brood, een drankje met suiker of een toetje. Niet alle vier.</span></li><li><b>3</b><span><b>Saus apart.</b> Zo bepaal jij hoeveel erop gaat.</span></li></ol>
 <p class="mut" style="margin-bottom:14px">Reken op 600 tot 700 kcal. Tik op een tent voor meer keus en voor wat erin hakt.</p>
 <div class="uit">${B.map(b=>`<details><summary><span><h3>${esc(b.naam)}</h3><small>${esc(b.neem[0])}</small></span>${b.id==='drinken'?'<span class="kc">0 tot 55 kcal</span>':k(b.neem[1],b.neem[2])}</summary><h4>Ook goed</h4><ul>${b.ook.map(rijtje).join('')}</ul><h4>Dit hakt erin</h4><ul>${b.duur.map(rijtje).join('')}</ul><p class="truc"><b>Truc.</b> ${esc(b.truc)}</p></details>`).join('')}</div>
 <section class="waarom"><h2>En daarna?</h2><p>Tik thuis bij je avondeten aan hoeveel er ongeveer op je bord zat. ${P===Z?'De rest van je avond':'Je toetje'} past zich dan aan. Was het toch een hele pizza met tiramisu? Sla morgen niks over, je week telt en niet die ene avond.</p></section>
 <p class="mut" style="margin-top:18px;font-size:15px">Restaurants geven bijna nooit cijfers. Dit zijn schattingen met gewone porties, dus reken op ongeveer. McDonald's en IKEA komen van FatSecret, bier en wijn van het Voedingscentrum.</p>`}

/* Boodschappen */
const ORDE=['Vlees en kip','Zuivel en eieren','Groente en fruit','Diepvries','Brood en wraps','Houdbaar'];
function toonLijst(n){const w=weekVan(n);if(!w){toonPrep(n);$('kop').querySelector('h1').textContent='Boodschappen';return}
 const t=boodschappen(w),per=g=>Object.keys(t).filter(id=>I[id].groep===g&&t[id].g>0).sort((a,b)=>I[a].naam.localeCompare(I[b].naam,'nl'));
 $('kop').innerHTML=`<div class="wrap">${kopWeek(w,x=>'lijst-'+x.week)}<h1>Boodschappen</h1><p>In huis op ${vol(prepDag(w))} voor ${esc(prepUur(w))}. Voor jullie lunches, ontbijt en tussendoor.</p></div>`;
 $('in').innerHTML=`<div class="tip"><p><b>${esc(w.bestel)}</b></p><p class="mut" style="margin-top:6px">Gerekend met ${som(bakken(w))} <a href="#prep-${n}">lunchbakken</a>. Avondeten staat er niet op, behalve een recept dat op een dag is gezet. <span id="samen"></span></p></div>
 <div class="boods">${gepland(w).map(({r,datum,n:voor})=>{const t={},av=r.soort==='Avondeten';regels(r).forEach(([id,g,,gz])=>t[id]=(t[id]||0)+g*(av?voor||gz||GEZIN:1));const ids=Object.keys(t).filter(id=>I[id].groep),k=ids.filter(id=>I[id].groep==='Voorraad');
  return `<h2>Voor ${vol(datum)}: ${esc(klein(r.kort))}</h2><p class="mut">${av?voor?`Voor ${voor} ${voor>1?'personen':'persoon'}. `:'Voor het hele gezin. ':''}<a href="#r-${r.id}">Naar het recept</a></p>${ids.filter(id=>I[id].groep!=='Voorraad').map(id=>teller('l'+n+'|'+r.id+id,`<span>${esc(I[id].naam)}</span><b>${koop(id,t[id])}</b>`)).join('')}${k.length?`<p class="mut" style="margin-top:8px">Heb je dit nog in huis? ${k.map(id=>esc(klein(I[id].naam))).join(', ')}.</p>`:''}`}).join('')}
 ${ORDE.filter(g=>per(g).length).map(g=>`<h2>${g}</h2>${per(g).map(id=>teller('l'+n+'|'+id,`<span>${esc(I[id].naam)}</span><b>${koop(id,t[id].g)}</b><small>${esc(groot([...t[id].r].join(', ')))}${I[id].tip?'. '+esc(I[id].tip):''}</small>`)).join('')}`).join('')}
 ${w.extra.length?`<h2>Eenmalig</h2>${w.extra.map(x=>teller('l'+n+'|'+x,`<span>${esc(x)}</span>`)).join('')}`:''}
 <h2>Heb je dit nog in huis?</h2><p>${per('Voorraad').map(id=>esc(klein(I[id].naam))).join(', ')}, peper en zout.</p>${Object.values(PP.reduce((o,p)=>{periode(w,p).forEach(m=>{const r=RR[p][m.recept];if(r&&thuis(r))(o[m.datum+r.id]??={r,d:m.datum,p:[]}).p.push(NAAM[p])});return o},{})).map(x=>`<p style="margin-top:10px">${x.p.join(' en ')}, ${vol(x.d)}: <a href="#r-${x.r.id}">${esc(klein(x.r.kort))}</a>. ${groot([...new Set(regels(x.r).map(y=>y[0]))].filter(id=>I[id].groep!=='Voorraad').map(id=>esc(klein(I[id].naam))).join(', '))}.</p>`).join('')}</div>
 <button class="knop" id="kopie">Kopieer de lijst</button>${P===Z?'':'<p class="mut" style="margin-top:12px">Of zeg in Claude: zet de boodschappen in TickTick.</p>'}`;
 $('kopie').onclick=async e=>{const tx=[...document.querySelectorAll('.boods .vink span span')].map(x=>x.textContent+(x.nextElementSibling?.tagName==='B'?', '+x.nextElementSibling.textContent:'')).join('\n');try{await navigator.clipboard.writeText(tx);e.target.textContent='Gekopieerd'}catch{e.target.textContent='Kopieren lukt hier niet'}}}

/* Samen. Vinkjes, aantallen en keuzes staan in de database, zodat jullie allebei hetzelfde zien. Zonder internet werkt alles door en gaat het later mee.
   week/<nr> {bakken,zo,t} - week/<nr>/vink/<naam> {k} - dag/<wie>-<datum> {wie,datum,bord,sport,snack} */
let scherm='',plek=0;
const padVan=k=>`week/${parseInt(k.slice(1))}/vink/${k.normalize('NFD').replace(/[^\w.-]+/g,'_').slice(0,150)}`,deel=THUIS.zet;
const deelVink=k=>deel(padVan(k),vink[k]&&{k}),deelWeek=n=>deel('week/'+n,{bakken:{...keuze[n]},zo:prepk[n]?.zo?1:0,t:prepk[n]?.t||''});
function deelDag(s){const zij=P===Z,x={wie:P,datum:s,bord:bord[dk(s)]||'',sport:zij&&sport[s]||'',snack:zij&&snack[s]||''};deel(`dag/${P}-${s}`,(x.bord||x.sport||x.snack)&&x)}
const samenTekst=()=>{const e=$('samen');if(e)e.textContent=!THUIS.verbonden?'Geen verbinding. Wat je aanvinkt gaat mee zodra je weer internet hebt.':PP.length>1?'Vinkjes en aantallen zien jullie allebei.':''};
const ververs=()=>{if(scherm==='recept'||document.activeElement?.type==='time')return;const y=scrollY;toon();scrollTo(0,y)};
function keuzes(){vink={};keuze={};bord={};prepk={};sport={};snack={};
 for(const[p,x]of Object.entries(THUIS.docs)){const[a,b,c]=p.split('/');
  if(a==='week'&&c)vink[x.k]=1;
  else if(a==='week'){keuze[b]={...x.bakken};prepk[b]={...(x.zo?{zo:1}:{}),...(x.t?{t:x.t}:{})}}
  else if(a==='dag'){if(x.bord)bord[(x.wie===Z?'s':'')+x.datum]=x.bord;if(x.sport)sport[x.datum]=x.sport;if(x.snack)snack[x.datum]=x.snack}}}

/* Wisselen */
function toon(){const h=THUIS.route(),nu=iso(new Date()),[a,...b]=h.split('-'),rest=b.join('-'),[rid,rd]=rest.split('@');let tab='dag';scherm=a==='r'?'recept':'';
 $('kop').className='';
 if(NAAM[a])wordt(a);
 if(a==='r'&&R[rid]){const dg=dagVan(rd);if(!dg)tab='recepten';$('kop').className='foto';toonRecept(rid,dg)}
 else if(a==='recepten'){tab=a;toonRecepten()}
 else if(a==='buiten'&&B.length){const dg=dagVan(rest);if(!dg)tab='recepten';scherm='recept';toonBuiten(dg)}
 else if(a==='tussen'){const dg=dagVan(rest);if(!dg)tab='recepten';scherm='recept';toonTussen(dg)}
 else if(a==='prep'){tab=a;toonPrep(+rest||prepWeek().week)}
 else if(a==='lijst'){tab=a;toonLijst(+rest||prepWeek().week)}
 else if(a==='d'&&dagVan(rest))toonDag(rest)
 else toonDag(dagVan(nu)?nu:nu<D[0].datum?D[0].datum:D[D.length-1].datum);
 document.querySelectorAll('#tabs a').forEach(e=>e.hash==='#'+tab?e.setAttribute('aria-current','page'):e.removeAttribute('aria-current'));samenTekst()}
const herteken=q=>{const y=scrollY;toon();scrollTo(0,y);if(q)document.querySelector(q)?.focus({preventScroll:true})};
document.addEventListener('change',e=>{const{k,pt,cf}=e.target.dataset||{};
 if(k){if(e.target.checked)vink[k]=1;else delete vink[k];deelVink(k)}
 if(cf&&e.target.value){if(e.target.value===S.cf?.[wd(cf)])delete sport[cf];else sport[cf]=e.target.value;deelDag(cf)}
 if(pt){const w=weekVan(+pt),o=(prepk[pt]??={});if(e.target.value)o.t=e.target.value;else delete o.t;deelWeek(pt); // niet hertekenen, anders klapt de klok op je telefoon dicht
  $('van').innerHTML=prepTijd(w)}});
document.addEventListener('focusout',e=>{if(e.target.dataset?.cf)setTimeout(()=>herteken(),50)});
document.addEventListener('click',e=>{const wi=e.target.closest('[data-wie]');if(wi){wordt(wi.dataset.wie);if(NAAM[THUIS.route()])history.replaceState(null,'','#dag');return herteken(`[data-wie="${wi.dataset.wie}"]`)}
 const cf=e.target.closest('[data-sport]');if(cf){const[s,x]=cf.dataset.sport.split('|'),vast=S.cf?.[wd(s)];if(+x?vast:!vast)delete sport[s];else sport[s]=+x?Object.values(sport).filter(y=>y!=='-').pop()||Object.values(S.cf||{})[0]||'19:00':'-';deelDag(s);return herteken(`[data-sport="${s}|${x}"]`)}
 const sn=e.target.closest('[data-snack]');if(sn){const[s,x]=sn.dataset.snack.split('|');snack[s]=x;deelDag(s);location.hash='#d-'+s;return}
 const s=e.target.closest('[data-b]');if(s){const[w,id,d]=s.dataset.b.split('|'),k=(keuze[w]??={});k[id]=Math.max(0,bakken(weekVan(+w))[id]+ +d);deelWeek(w);return herteken(`[data-b="${w}|${id}|${d}"]`)}
 const pv=e.target.closest('[data-pv]');if(pv){const[w,q]=pv.dataset.pv.split('|');keuze[w]=alsVoor(weekVan(+w),q);deelWeek(w);return herteken(`[data-pv="${w}|${q}"]`)}
 const pd=e.target.closest('[data-pd]');if(pd){const[w,z]=pd.dataset.pd.split('|');(prepk[w]??={}).zo=+z;deelWeek(w);return herteken(`[data-pd="${w}|${z}"]`)}
 const bo=e.target.closest('[data-bord]');if(bo){const[s,x]=bo.dataset.bord.split('|');if(x==='n')delete bord[dk(s)];else bord[dk(s)]=x;deelDag(s);return herteken(`[data-bord="${s}|${x}"]`)}
 const b=e.target.closest('[data-r]');if(!b)return;porties[b.dataset.r]=+b.dataset.n;herteken(`[data-r="${b.dataset.r}"][data-n="${b.dataset.n}"]`)});
// Z: elke werkdag hetzelfde ritme. De prep, de lunch in het weekend en een gepland avondrecept zijn dezelfde als bij E.
// Eet Z ergens anders, dan staat bij het avondeten van E "zij", bijvoorbeeld {"tip":"..."}. Kookt E voor minder mensen, dan staat er "voor" met het aantal porties.
const dagenZ=()=>A[E].map(d=>{const n=(wd(d.datum)+6)%7,k=S.weken?.[d.week]||{},hij=d.momenten.find(m=>RR[E][m.recept]?.bak)?.recept,eten=d.momenten.find(m=>m.wat==='Avondeten'),av=eten?.recept&&!eten.zij&&eten,pr=d.momenten.find(m=>m.prep),
 lunch=n<5?k.lunch?.[n]||weekVan(d.week).prep.bakken.map(b=>b[0]).find(x=>x!==hij)||hij:k.weekend?.[n-5]||d.momenten.find(m=>m.wat==='Lunch'&&m.recept)?.recept||S.vast.weekend[n-5];
 return{datum:d.datum,week:d.week,momenten:[...S[n<5?'werk':'weekend'].map(m=>m.wat==='Lunch'?{...m,recept:lunch}:m.kies?{...m,recept:k.snack?.[n]||S.vast.snack[n]}:m.vrij&&av?av:m.vrij&&eten?.zij?{...m,...eten.zij}:m),...(pr?[pr]:[])].map(m=>m.mee&&!werkdag(d.datum)?{...m,mee:0}:m)}});

/* Inhoud uit de database klaarzetten */
function inhoud(){const alle=s=>Object.entries(THUIS.docs).filter(([p])=>p.startsWith('inhoud/'+s+'/')).map(([,x])=>x),een=s=>THUIS.docs['inhoud/'+s],op=een('instelling');if(!op)return false;
 PP=op.wie.map(p=>p.id);[E,Z='']=PP;NAAM=Object.fromEntries(op.wie.map(p=>[p.id,p.naam]));EIWIT=Object.fromEntries(op.wie.map(p=>[p.id,p.eiwit]));GEZIN=op.gezin;SPORT=op.sport||'Sport';VOOR=[[E,E],...(Z?[[Z,Z]]:[]),['extra',E]];keuzes();
 B=een('buiten')||[];S=Z?een('ritme'):null;W=alle('week').sort((a,b)=>a.week-b.week);I={};alle('ingredient').forEach(x=>I[x.id]=x);RR={[E]:{},[Z]:{}};
 alle('recept').sort((a,b)=>a.nr-b.nr).forEach(x=>{const q=S?.porties[x.id];RR[E][x.id]=x;RR[Z][x.id]=q?{...x,ing:x.ing.map(([i,g,...z])=>[i,q[i]??g,...z])}:x});
 A={[E]:alle('dag').sort((a,b)=>a.datum<b.datum?-1:1),[Z]:[]};if(!A[E].length||!W.length)return false;if(S)A[Z]=dagenZ();
 wordt(A[P]?.length?P:A[THUIS.wie]?.length?THUIS.wie:E);return true}
function laad(){try{if(inhoud()){toon();return}}catch(e){console.error(e)}$('kop').className='';$('kop').innerHTML='<div class="wrap" style="padding-top:26px"><h1>Receptenboek</h1><p>Er staat nog geen week in het boek. Hij komt hier vanzelf zodra hij klaar is.</p></div>';$('in').innerHTML=''}
THUIS.start({klaar:laad,stand:samenTekst,
 nieuw(p){const y=scrollY;if([...p].some(x=>x.startsWith('inhoud/')))laad();else{keuzes();if([...p].every(x=>x.includes('/vink/'))&&$('in').querySelector('[data-k]')){document.querySelectorAll('[data-k]').forEach(x=>x.checked=!!vink[x.dataset.k]);return}ververs()}scrollTo(0,y)},
 route(){if(!D.length)return;const van=scherm;if(dagVan(van))plek=[van,scrollY];toon();scrollTo(0,van==='recept'&&plek&&plek[0]===scherm?plek[1]:0)}});
setInterval(()=>{const c=document.querySelector('.dagen [aria-current]');if(c)markeer(c.hash.slice(3))},60000);
