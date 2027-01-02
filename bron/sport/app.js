let store={};try{store=JSON.parse(localStorage.getItem('train')||'{}')}catch{}
const save=()=>{try{localStorage.setItem('train',JSON.stringify(store))}catch{}};
// De app zelf is leeg. Alles komt na de code uit de database, als stukken met een pad:
//   inhoud/dag/<id> (trainingen), inhoud/check (vraag en oefeningen vooraf), inhoud/meten, inhoud/eten en inhoud/uitleg.
// Wat je invult gaat naar log/<datum>_<oefening>, meting/<datum> en check/<datum>.
const lees=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch{return{}}},zet=(k,x)=>{try{localStorage.setItem(k,JSON.stringify(x))}catch{}};
const boek=THUIS.docs,schrijf=(pad,x)=>THUIS.zet(pad,x||null),tw=n=>String(n).padStart(2,'0'),iso=(d=new Date())=>d.getFullYear()+'-'+tw(d.getMonth()+1)+'-'+tw(d.getDate());
function staat(){const e=$('sync');if(e)e.textContent=THUIS.wachten?'Bewaard op dit toestel. Zodra er verbinding is, gaat het door naar je logboek.':'Alles is bewaard. Claude kan het lezen als je \u201cNieuwe week\u201d zegt.'}
// Per oefening: k sleutel, n naam, kort, app naam in de sportschool, kg startgewicht, per wat die kilo's zijn, s sets, r [laagste, hoogste] herhalingen, schat 1 als het gewicht een schatting is,
// hoe stappen, why waarom, note extra uitleg, warm aantal lichte sets vooraf, kant label herhalingen, stap "dumbbell" of een getal (kleinste stap in kg, anders 2,5; een kabel heeft 2.25), zwaar 1 = 2 minuten rust na elkaar, alleen rust in seconden na elkaar.
// meer = [nu, volgende keer] wat je doet als een oefening zonder gewicht te makkelijk is. vanaf en tot zijn datums: zo kan een oefening er een keer of voortaan anders staan.
// Per blok: o 1 of 2 oefeningen (2 wissel je af), r rust in seconden, extra = mag je overslaan, tip.
let days={},OEF={},C=null,M=null;
function inhoud(){const l=Object.entries(boek).filter(([p])=>p.startsWith('inhoud/dag/')).map(([,x])=>x).sort((a,b)=>a.nr-b.nr);if(!l.length)return false;
 days={};OEF={};for(const d of l){const x=days[d.id]={...d,b:d.b.map(b=>({...b,o:b.o.filter(o=>!(o.vanaf>iso())&&!(o.tot<iso())).map(o=>({note:'',warm:0,kant:'herhalingen',...o}))}))};x.b.forEach((b,i)=>b.o.forEach(o=>{OEF[d.id+'-'+o.k]={...o,dag:d.id,blok:i}}))}
 C=boek['inhoud/check']||null;M=boek['inhoud/meten']||null;
 $('nav').style.setProperty('--n',l.length+(boek['inhoud/eten']?1:0)+(M?1:0));$('nav').innerHTML=l.map(d=>`<a href="#${d.id}">${d.knop}</a>`).join('')+(boek['inhoud/eten']?'<a href="#eten">Eten</a>':'')+(M?'<a href="#meten">Meten</a>':'');return true}
// Tekst uit de database: **vet** en [woorden](adres) mogen, de rest is gewone tekst.
const esc=THUIS.veilig,tekst=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\[([^\]]+)\]\((#[\w@-]*|\.\.\/[\w/#-]*|https:[^\s)]+)\)/g,'<a href="$2">$1</a>');
const $=i=>document.getElementById(i),nl=n=>String(n).replace('.',',');
// Plaatjes: img/<oefening>-0 en -1 zijn begin en eind, img/<oefening> beweegt. Dat laatste laadt pas als je tikt.
const plaat=(d,n)=>`<div class="pic"><figure><img src="img/${d}-0.webp" width="560" height="672" loading="lazy" decoding="async" alt="${n}, begin"><figcaption>Begin</figcaption></figure><figure><img src="img/${d}-1.webp" width="560" height="672" loading="lazy" decoding="async" alt="${n}, eind"><figcaption>Eind</figcaption></figure><button class="speel" data-film="${d}" aria-pressed="false" aria-label="Beweging van ${n}"><i></i></button></div>`;
function film(b){const p=b.closest('.pic'),aan=b.getAttribute('aria-pressed')==='true';
 document.querySelectorAll('.speel[aria-pressed=true]').forEach(x=>{x.setAttribute('aria-pressed','false');const q=x.closest('.pic');q.classList.remove('aan','laadt');q.querySelector('.film')?.remove()});
 if(aan)return;b.setAttribute('aria-pressed','true');p.classList.add('laadt');const im=new Image(400,480);im.className='film';im.alt='';
 im.onload=()=>{if(b.getAttribute('aria-pressed')==='true'&&p.isConnected){p.classList.remove('laadt');p.classList.add('aan');p.prepend(im)}};
 im.onerror=()=>{p.classList.remove('laadt');b.setAttribute('aria-pressed','false')};im.src='img/'+b.dataset.film+'.webp'}
// Vooraf: een vraag, een paar oefeningen en wat je vandaag beter overslaat. check/<datum> bewaart je antwoord.
const checkOpen=new Set(),nuCheck=()=>C&&boek['check/'+iso()]?.stand||'',groot=t=>t[0].toUpperCase()+t.slice(1);
function checkblok(){if(!C)return'';const g=nuCheck(),l=C.oef.filter(x=>!x.vanaf||iso()>=x.vanaf),later=l.length<C.oef.length;
 return `<section class="check"><h2>${esc(C.kop)}, ${later?C.min[0]:C.min[1]} minuten</h2><p>${tekst(C.intro)}${later?' '+tekst(C.straks):''}</p>
 <div class="vraag"><b id="checkv">${esc(C.vraag)}</b><div role="group" aria-labelledby="checkv">${['goed','stijf','pijn'].map(k=>`<button data-check="${k}" aria-pressed="${g===k}">${esc(C.standen[k][0])}</button>`).join('')}</div><p role="status">${g?tekst(C.standen[g][1]):''}</p></div>
 <div>${l.map(x=>`<details data-k="${x.k}"${checkOpen.has(x.k)?' open':''}><summary><img src="img/${x.k}-1.webp" width="560" height="672" alt="" loading="lazy"><span><b>${esc(x.n)}</b>${esc(x.a)}</span></summary>${plaat(x.k,esc(x.n))}<ol>${x.hoe.map(t=>`<li>${tekst(t)}</li>`).join('')}</ol><p>${tekst(x.meer)}</p><p><b>Waarom:</b> ${tekst(x.why)}</p></details>`).join('')}</div>
 ${C.hulp?`<details data-k="hulp"${checkOpen.has('hulp')?' open':''}><summary><span><b>${esc(C.hulp.kop)}</b></span></summary>${C.hulp.tekst.map(t=>`<p>${tekst(t)}</p>`).join('')}<p class="est">${tekst(C.hulp.klein)}</p></details>`:''}</section>`}

// ---------- Trainen ----------
// Elke set gaat met kg en herhalingen naar log/<datum>_<oefening>, veld reeks: [{set,kg,reps}]. De velden kg (laatste set), sets, van en gevoel (meer, goed of zwaar) blijven erbij, die leest Claude bij "Nieuwe week".
const logs=()=>Object.keys(boek).filter(p=>p.startsWith('log/')).map(p=>boek[p]).filter(x=>x&&x.oef&&x.datum).sort((a,b)=>a.datum<b.datum?-1:1);
const DK=['zo','ma','di','wo','do','vr','za'],MK=['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'],kd=s=>{const[a,b,c]=s.split('-').map(Number);return DK[new Date(a,b-1,c).getDay()]+' '+c+' '+MK[b-1]};
const KG=n=>nl(rond(n))+'\u00a0kg',pad=(id,d=iso())=>'log/'+d+'_'+id,rond=n=>Math.round(n*100)/100,getal=s=>parseFloat(String(s).replace(',','.'));
const setsVan=l=>!l?[]:l.reeks?.length?l.reeks:Array.from({length:l.sets||0},(_,i)=>({set:i+1,kg:l.kg,reps:null})); // 30 december had nog geen herhalingen
const rijtje=a=>a.length>1&&a.every(n=>n===a[0])?a.length+' keer '+a[0]:a.length>1?a.slice(0,-1).join(', ')+' en '+a.at(-1):String(a[0]);
// Kleinste stap: dumbbells 1 kg tot en met 10 en daarna 2, anders wat er bij de oefening staat, of 2,5.
const isDumb=id=>OEF[id].stap==='dumbbell',stap=(id,n,r)=>isDumb(id)?((r>0?n<10:n<=10)?1:2):OEF[id].stap||2.5;
// De blokken van een kabel zijn 2,25 kg en staan afgerond op de machine: 15,8, 18, 20,3, 22,5. Daarom gaat een stap daar altijd naar het blok erboven of eronder.
const blokken=id=>OEF[id].stap===2.25,blok=n=>Math.max(0,Math.round(n*22.5)/10);
function schuif(id,kg,n){if(!blokken(id))return rond(Math.max(0,kg+n*stap(id,kg,n)));const q=kg/2.25,h=Math.round(q);return blok(Math.abs(q-h)<.1?h+n:n>0?Math.ceil(q)+n-1:Math.floor(q)+n+1)}
// Hoeveel herhalingen haal je naar verwachting met een ander gewicht (formule van Epley).
const haalt=(kg,reps,naar)=>Math.floor((kg*(1+reps/30)/naar-1)*30+1e-6),klem=(n,a,b)=>Math.max(a,Math.min(b,n));
// Bij lichte gewichten is de volgende stap groot. Dan moet je eerst meer herhalingen halen, anders val je na de stap te ver terug.
const topVan=(id,kg)=>{const[lo,hi]=OEF[id].r;return kg>0?Math.min(hi+10,Math.max(hi,Math.ceil(schuif(id,kg,1)/kg*(29+lo)-30-1e-6))):hi};
const minder=(id,kg)=>{const s=stap(id,kg,-1),n=Math.max(1,Math.round(kg*.1/s));return blokken(id)?schuif(id,kg,-n):rond(Math.max(0,kg-n*s))};
const gevoelig=id=>!!C&&Object.values(C.tips).some(t=>id in t),misOp=d=>{const g=C&&boek['check/'+d]?.stand;return g==='stijf'||g==='pijn'};
// Wat pak je vandaag? Kijkt naar de laatste keer voor die dag. Nooit meer dan 1 stap erbij.
function advies(id,voor=iso()){
 const x=OEF[id],[lo,hi]=x.r,vol=n=>Array(x.s).fill(n),K_=KG,eerder=logs().filter(l=>l.oef===id&&l.datum<voor&&setsVan(l).length),v=eerder.at(-1);
 const uit=(soort,kg,reps,zin,straks)=>({soort,kg:rond(kg),reps,zin,straks,v,top:topVan(id,kg)});
 if(!v){const kg=store[id]?.kg??x.kg;return uit('start',kg,vol(lo),!x.kg?'Doe er zoveel als netjes lukt en vul het in.':(kg!==x.kg?'Dit gewicht heb je zelf ingevuld.':x.schat?'Dit gewicht is een schatting.':'Dit gewicht komt uit je app.')+' Gaat het veel te makkelijk of te zwaar, dan past je volgende set zich aan.','')}
 const mis=gevoelig(id)&&misOp(v.datum),basis=mis&&eerder.filter(l=>!misOp(l.datum)).at(-1)||v,r=setsVan(basis),K=r.at(-1).kg,bekend=r.every(q=>q.reps>0),top=topVan(id,K);
 const zelfde=r.every(q=>q.kg===K),wat=!bekend?K_(K):!x.kg?rijtje(r.map(q=>q.reps)):zelfde?K_(K)+', '+rijtje(r.map(q=>q.reps)):r.map(q=>nl(q.kg)+' × '+q.reps).join(', ');
 const w='Vorige keer, '+kd(v.datum)+': ',bijK=r.filter(q=>q.kg===K),op=schuif(id,K,1),af=schuif(id,K,-1);
 const rustig=mis||gevoelig(id)&&(voor===iso()&&nuCheck()==='stijf'||Object.keys(boek).some(p=>p.startsWith('check/')&&boek[p]?.stand==='pijn'&&boek[p].datum>v.datum&&boek[p].datum<voor));
 const nog=(d=1)=>Array.from({length:x.s},(_,i)=>{const q=bijK.find(z=>z.set===i+1)||bijK.at(-1),n=q.reps+d;return q.reps<top?n:q.reps});
 if(v.pijn){const m=x.kg?minder(id,K):0;return uit('pijn',m,vol(lo),w+wat+' en dat deed pijn. '+(x.kg?'Daarom nu '+K_(m)+'. ':'')+'Voel je het weer, stop dan.',(x.kg?'<b>Volgende keer '+K_(m)+'.</b> ':'')+(x.kg?'Doet het dan weer pijn?':'Voel je het volgende keer weer?')+' Sla hem dan over en vraag Claude om een andere oefening.')}
 if(mis)return uit('gelijk',K,bekend?nog(0):vol(lo),w+C.wat+' was toen '+C.was[boek['check/'+v.datum].stand]+', dus er komt niks bij.'+(x.kg?' Pak '+K_(K)+'.':''),(x.kg?'<b>Volgende keer '+K_(K)+'.</b> ':'')+groot(C.wat)+' was niet goed, dus er komt niks bij.');
 if(nr(voor)-nr(v.datum)>=21&&x.kg){const m=minder(id,K);return uit('lichter',m,vol(lo),w+wat+'. Dat is even geleden, dus begin rustig met '+K_(m)+'.','')}
 if(!bekend){const g=v.gevoel; // alleen de eerste training
  if(!x.kg)return uit('gelijk',0,vol(lo),w+r.length+' van '+v.van+' sets. Vul nu in hoeveel herhalingen je haalt.','Vul volgende keer in hoeveel herhalingen je haalt.');
  if(g==='meer'&&!rustig)return uit('omhoog',op,vol(lo),w+wat+' en je kon meer. Daarom nu '+K_(op)+'.','<b>Volgende keer '+K_(op)+'.</b> Je kon meer.');
  if(g==='zwaar')return uit('lichter',af,vol(lo),w+wat+' en dat was te zwaar. Daarom nu '+K_(af)+'.','<b>Volgende keer '+K_(af)+'.</b> Dit was te zwaar.');
  return uit('gelijk',K,vol(lo),w+wat+'. Vul nu in hoeveel herhalingen je haalt.','<b>Volgende keer weer '+K_(K)+'.</b>')}
 if(!x.kg){const[nu,straks]=x.meer||['Doe ze nu extra langzaam, dan wordt hij zwaarder.','Doe ze volgende keer extra langzaam, dan wordt hij zwaarder.'];if(r.length>=x.s&&r.every(q=>q.reps>=hi))return uit('omhoog',0,vol(hi),w+wat+'. Overal '+hi+' gehaald. '+nu,'<b>Je haalde overal '+hi+'.</b> '+straks);
  const n=nog();return uit('gelijk',0,n,w+wat+'. Probeer nu '+rijtje(n)+'.','<b>Volgende keer '+rijtje(n)+'.</b>')}
 const som=bijK.reduce((s,q)=>s+q.reps,0),laag=Math.min(...bijK.map(q=>q.reps)),doel=top*x.s; // samen genoeg herhalingen en geen set onder het laagste aantal
 if(r.length>=x.s&&bijK.length>=Math.min(2,x.s)&&som>=top*bijK.length&&laag>=lo){
  if(rustig)return uit('gelijk',K,vol(top),w+wat+'. '+groot(C.wat)+' heeft even rust nodig, dus er komt niks bij.','<b>Volgende keer weer '+K_(K)+'.</b> '+groot(C.wat)+' heeft even rust nodig, dus er komt niks bij.');
  const n=klem(haalt(K,Math.round(som/bijK.length),op),lo-2,lo);return uit('omhoog',op,vol(n),w+wat+'. Dat is genoeg voor een stap erbij, dus nu '+K_(op)+'. Minder herhalingen is dan normaal, vanaf '+(lo-2)+' is prima.','<b>Volgende keer '+K_(op)+'.</b> Je haalde er genoeg, dus er komt '+K_(op-K)+' bij.')}
 const diep=bijK.filter(q=>q.reps<lo-2).length;
 if(bijK[0].reps<lo-2||diep*2>bijK.length){const n=klem(haalt(K,Math.round(som/bijK.length),af),lo-2,hi);return uit('lichter',af,vol(n),w+wat+'. Dat was te zwaar, dus nu '+K_(af)+'.','<b>Volgende keer '+K_(af)+'.</b> Je zat ver onder de '+lo+', dus er gaat '+K_(K-af)+' af.')}
 const n=nog(rustig?0:1);return uit('gelijk',K,n,w+wat+'. Probeer nu '+rijtje(n)+'. Kom je samen op '+doel+', dan komt er de keer erna '+K_(op-K)+' bij.','<b>Volgende keer weer '+K_(K)+'.</b> Probeer dan '+rijtje(n)+'. Kom je samen op '+doel+', dan komt er '+K_(op-K)+' bij.')}
// Gevoel voor "Nieuwe week": meer = er komt gewicht bij, zwaar = er gaat gewicht af.
const morgen=()=>iso(new Date(Date.now()+864e5));
function bewaar(id,reeks,extra={}){const p=pad(id),x=OEF[id],oud=boek[p]||{};if(!reeks.length){if(boek[p])schrijf(p,null);return}
 const l={datum:iso(),dag:x.dag,oef:id,naam:x.n,kg:reeks.at(-1).kg,sets:reeks.length,van:x.s,reeks,gevoel:oud.gevoel||'',...(oud.pijn?{pijn:true}:{}),...extra};if(!l.pijn)delete l.pijn;
 if(reeks.every(q=>q.reps>0)){boek[p]=l;const a=advies(id,morgen());l.gevoel=reeks.length<x.s&&!l.pijn?'':{omhoog:'meer',lichter:'zwaar',pijn:'zwaar'}[a.soort]||'goed'}
 schrijf(p,l)}
// Wat je intikt maar nog niet hebt afgevinkt, en of je een blok vandaag na elkaar doet.
const vandaag=k=>{const c=lees(k);return c.d===iso()?c:{d:iso()}},conc=(id,i)=>vandaag('train-nu').s?.[id]?.[i]||{};
function zetConc(id,i,w){const c=vandaag('train-nu');c.s??={};(c.s[id]??={})[i]=w?{...c.s[id][i],...w}:undefined;zet('train-nu',c)}
const los=(d,i)=>!!vandaag('train-los')[d+i],zetLos=(d,i,aan)=>zet('train-los',{...vandaag('train-los'),[d+i]:aan});
const gedaan=(id,i)=>setsVan(boek[pad(id)]).find(q=>q.set===i+1),dicht=id=>!!boek[pad(id)]?.pijn||nuCheck()==='pijn'&&!!C.tips.pijn?.[id];
const openSet=id=>{if(dicht(id))return-1;for(let i=0;i<OEF[id].s;i++)if(!gedaan(id,i))return i;return-1};
// De getallen die klaarstaan voor een set. Was je vorige set veel te zwaar of te licht, dan schuift het gewicht 1 stap mee.
function waarde(id,i,a){const x=OEF[id],q=gedaan(id,i),c=conc(id,i);if(q)return{kg:c.kg??q.kg,reps:c.reps??(q.reps||x.r[0]),weet:q.reps>0,klaar:true};
 let kg=a.kg,reps=a.reps[i],hint='';if(nuCheck()==='stijf'&&C.minder?.[id])kg=Math.max(0,kg-C.minder[id]);
 const v=setsVan(boek[pad(id)]).filter(z=>z.set<=i).at(-1);
 if(v&&x.kg){if(v.kg!==kg){kg=v.kg;reps=x.r[0]}const top=topVan(id,v.kg);
  if(v.reps>0&&v.reps<x.r[0]-2){kg=schuif(id,v.kg,-1);reps=x.r[0];hint='Dat was te zwaar. Daarom nu '+KG(kg)+'.'}
  else if(v.reps>=top+3&&!(gevoelig(id)&&nuCheck()!=='goed'&&nuCheck())){kg=schuif(id,v.kg,1);reps=x.r[0];hint='Dat ging makkelijk. Daarom nu '+KG(kg)+'.'}}
 return{kg:c.kg??kg,reps:c.reps??reps,hint:c.kg==null?hint:'',weet:true}}
// Lichte sets vooraf. In een blok om en om doe je ze voor allebei tegelijk, voor je begint.
const licht=(id,kg)=>{const n=OEF[id].warm;if(!n||!kg)return'';const s=isDumb(id)?kg<=10?1:2:blokken(id)?2.25:5,r=f=>{const k=Math.max(1,Math.round(kg*f/s));return KG(blokken(id)?blok(k):k*s)};return n>1?`10 keer met ${r(.5)} en 5 keer met ${r(.75)}`:`10 keer met ${r(.55)}`};
function opwarm(id,kg){const x=OEF[id],b=days[x.dag].b[x.blok],m=b.o.length>1&&!los(x.dag,x.blok)&&b.o.find(y=>y.k!==x.k),mid=m&&x.dag+'-'+m.k,e=licht(id,kg);
 if(m&&setsVan(boek[pad(mid)]).length)return'';const z=m&&b.o[0].k===x.k?licht(mid,advies(mid).kg):'';
 return!e&&!z?'':'Eerst opwarmen: '+[e,z&&m.kort.toLowerCase()+' '+z].filter(Boolean).join(', dan ')+'.'}
const beter=(id,q)=>{const v=setsVan(logs().filter(l=>l.oef===id&&l.datum<iso()).at(-1)).find(z=>z.set===q.set);return!v||!q.reps?'':q.kg>v.kg?'+'+KG(q.kg-v.kg):q.kg===v.kg&&v.reps&&q.reps>v.reps?'+'+(q.reps-v.reps):''};
let bewerk={},laatst=0;const uitOpen=new Map();
const veld=(s,id,i,v,onder,wat)=>`<div class="veld"><div class="kies"><button data-id="${id}" data-i="${i}" data-v="${s}" data-stap="-1" aria-label="Minder ${wat}">−</button><input id="${s}-${id}" data-id="${id}" data-i="${i}" data-v="${s}" inputmode="${s==='kg'?'decimal':'numeric'}" autocomplete="off" value="${v}" aria-label="${wat}"><button data-id="${id}" data-i="${i}" data-v="${s}" data-stap="1" aria-label="Meer ${wat}">+</button></div><span>${onder}</span></div>`;
function paneel(id,i,w,a){const x=OEF[id],oud=gedaan(id,i),t=oud?'':i===0&&opwarm(id,w.kg)||w.hint||'';
 return `<div class="nu" role="group" aria-label="Set ${i+1}"><div class="kop"><b>${oud?`Set ${i+1} aanpassen`:`Set ${i+1} van ${x.s}`}</b><span>${x.r[0]} tot ${topVan(id,w.kg)} ${x.kant}</span></div>${t?`<p>${t}</p>`:''}<div class="velden">${x.kg?veld('kg',id,i,nl(w.kg),x.per,'gewicht'):''}${veld('re',id,i,w.reps,x.kant,'herhalingen')}</div><p class="fout" role="alert"></p><button class="gereed" data-id="${id}" data-klaar="${i}">${oud?`Bewaar set ${i+1}`:`Set ${i+1} klaar`}</button>${oud?`<div class="klein"><button data-id="${id}" data-weg="${i}">Toch niet gedaan</button><button data-id="${id}" data-terug="1">Terug</button></div>`:''}</div>`}
function werkHTML(id){const x=OEF[id],a=advies(id),l=boek[pad(id)],r=setsVan(l),open=bewerk[id]??openSet(id),af=r.length&&openSet(id)<0;
 const rijen=Array.from({length:x.s},(_,i)=>{const w=waarde(id,i,a);if(i===open)return paneel(id,i,w,a);const q=gedaan(id,i),t=[x.kg?KG(q?q.kg:w.kg):'',!q?w.reps:q.reps||''].filter(Boolean).join(' × ')+(x.kg?'':q&&!q.reps?'Gedaan':' keer');
  return q?`<button class="rij gedaan" data-id="${id}" data-wijzig="${i}"><i></i><span>Set ${i+1}</span><b>${t}</b>${beter(id,q)?`<em>${beter(id,q)}</em>`:''}<u>Wijzig</u></button>`:`<p class="rij"><i></i><span>Set ${i+1}</span><b>${t}</b></p>`}).join('');
 const weet=r.every(q=>q.reps>0);
 return `${af?'':`<p class="vorig">${a.zin}</p>`}${rijen}${dicht(id)&&!l?.pijn&&open<0&&r.length<x.s?`<div class="klein"><button data-id="${id}" data-wijzig="${r.length}">${r.length?'Nog een set':'Toch doen'}</button></div>`:''}${r.length?`<div class="uitslag" role="status">${af?`<p>${advies(id,morgen()).straks}${weet?'':' Weet je nog hoeveel herhalingen je deed? Tik op een set en vul het in, dan rekent de pagina ermee.'}</p>`:''}<button data-id="${id}" data-pijn="1" aria-pressed="${!!l.pijn}">${l.pijn?'Toch geen pijn':'Pijn bij of na deze oefening?'}</button></div>`:''}`}
const tijd=s=>({45:'45 seconden',60:'1 minuut',75:'75 seconden',90:'anderhalve minuut',120:'2 minuten'})[s];
// Zware oefeningen 2 minuten rust als je ze na elkaar doet, de rest 75 seconden.
const alleen=x=>x.alleen||(x.zwaar?120:75);
const nr2=x=>{const o=days[x.dag].b[x.blok].o;return o.length>1?`<span class="nr">${o.findIndex(y=>y.k===x.k)+1}</span>`:''};
function oefHTML(id){const x=OEF[id],rt=C?.tips[nuCheck()]?.[id],uit=uitOpen.get(id)??!logs().some(l=>l.oef===id);
 return `<article id="oef-${id}"><h3>${nr2(x)}${esc(x.n)}</h3><p class="app">In de sportschool: ${esc(x.app)}</p>${rt?`<p class="let">${tekst(rt)}</p>`:''}${plaat(x.k,esc(x.n))}<div class="werk" id="werk-${id}">${werkHTML(id)}</div><details class="uitleg" data-uit="${id}"${uit?' open':''}><summary>Zo doe je hem</summary><ol>${x.hoe.map(h=>`<li>${tekst(h)}</li>`).join('')}</ol>${x.note?`<p>${tekst(x.note)}</p>`:''}<p><b>Waarom:</b> ${tekst(x.why)}</p></details></article>`}
// Twee oefeningen in een blok: de namen staan erbij en de nummers zijn dezelfde als bij de oefeningen eronder.
const kop=(d,b,i)=>{const[x,y]=b.o,l=y&&los(d,i),n=o=>`<b>${esc(o.kort)}</b>`,ex=b.extra?tekst(b.extra)+' ':'',tip=b.tip&&!l?' '+tekst(b.tip):'';
 if(!y)return`<h2>Blok ${i+1}</h2><p>${ex}${x.s} sets met ${tijd(b.r)} rust ertussen.${tip}</p>`;
 return`<h2>Blok ${i+1}: ${l?'na elkaar':'wissel deze 2 af'}</h2>${ex?`<p>${ex}</p>`:''}<ol class="om">${(l?[`Eerst ${x.s} sets ${n(x)}`,`Daarna ${y.s} sets ${n(y)}`]:[`1 set ${n(x)}`,`Meteen erna 1 set ${n(y)}`,groot(tijd(b.r))+' rust']).map(t=>`<li><span>${t}</span></li>`).join('')}</ol><p>${l?`Rust ${alleen(x)===alleen(y)?tijd(alleen(x)):'75 seconden tot 2 minuten'} na elke set.`:`Doe dit ${x.s} keer. Tik na elke set op Set klaar, dan wijst de app de volgende aan.`}${tip}</p><button data-los="${d}" data-i="${i}">${l?'Toch afwisselen':'Liever na elkaar? Tik hier'}</button>`};
const stand=(d,b)=>{const ids=b.o.map(x=>d+'-'+x.k),n=ids.reduce((s,q)=>s+setsVan(boek[pad(q)]).length,0);return{n,van:b.o.reduce((s,x)=>s+x.s,0),af:n>0&&ids.every(q=>openSet(q)<0)}};
const lijstje=d=>days[d].b.map((b,i)=>{const s=stand(d,b);return`<li><button data-naar="${i}" class="${s.af?'af':s.n?'bezig':''}"><i></i><span><b>${b.o.map(x=>esc(x.kort)).join(' + ')}</b>${b.extra?'Mag je overslaan':b.o.length>1?los(d,i)?`${b.o[0].s} sets per oefening, na elkaar`:`${b.o[0].s} rondes, wissel ze af`:b.o[0].s+' sets'}</span><small>${s.n?s.n+' van '+s.van:''}</small></button></li>`}).join('');
const piepAan=()=>!lees('train-instel').stil;
const plan=d=>`<section class="plan"><h2>Daarna je training</h2><ol id="lijstje">${lijstje(d)}</ol><p>${tekst(days[d].kort)}</p><h3>Zo vul je in</h3><p>Tik na elke set op <b>Set klaar</b>. Kg en herhalingen staan al ingevuld. Ging het anders, pas het dan aan. Stop als je er nog 1 of 2 zou kunnen. De pagina rekent uit wat je de volgende keer pakt.</p><h3>Seintje na je rust</h3><p>Je hoort 3 piepjes en het scherm knippert geel. Je muziek speelt gewoon door. Zet je telefoon dan niet op stil.<span id="wakker"></span></p><div class="knoppen"><button data-proef="1">Laat horen</button><button data-piep="1" aria-pressed="${piepAan()}">${piepAan()?'Piep staat aan':'Piep staat uit'}</button></div><div id="meld"></div></section>`;
function show(){const h=THUIS.route(),E=boek['inhoud/eten'],v=days[h]||h==='eten'&&E||h==='meten'&&M?h:(Object.values(days).find(d=>d.wd.includes(new Date().getDay()))||Object.values(days)[0]).id;
 document.querySelectorAll('nav a').forEach(a=>a.hash==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
 $('eten').hidden=v!=='eten';$('meten').hidden=v!=='meten';$('list').hidden=v==='eten'||v==='meten';
 if(v==='meten'){$('title').textContent=M.kop;$('sub').textContent=M.sub;return meten()}
 if(v==='eten'){$('title').textContent=E.kop;$('sub').textContent=E.sub;$('eten').innerHTML=delen(E.delen);return}
 const d=days[v];$('title').textContent=d.t;$('sub').textContent=d.s+' Rood is de spier die werkt. Tik op een plaatje en hij beweegt.';
 $('list').innerHTML=checkblok()+plan(v)+d.b.map((b,i)=>`<section class="blok" id="blok-${i}"><div class="bkop">${kop(v,b,i)}</div><div class="paar">${b.o.map(x=>oefHTML(v+'-'+x.k)).join('')}</div></section>`).join('')+uitleg();slaapTekst();meldStand()}
const delen=l=>l.map(d=>`<section><h2>${esc(d.kop)}</h2>${(d.tekst||[]).map(t=>`<p>${tekst(t)}</p>`).join('')}${d.balken?`<div>${d.balken.rijen.map(([n,v])=>`<div class="bar"><span>${esc(n)}</span><i style="width:${v/d.balken.max*100}%"></i><b>${v}${d.balken.eenheid}</b></div>`).join('')}</div>`:''}${d.blokjes?`<div class="swap">${d.blokjes.map(([k,t])=>`<div><h3>${esc(k)}</h3><p>${tekst(t)}</p></div>`).join('')}</div>`:''}</section>`).join('');
const uitleg=()=>{const u=boek['inhoud/uitleg'];return u?`<section class="slot">${u.delen.map(d=>`<h2>${esc(d.kop)}</h2>${d.punten?`<ul>${d.punten.map(t=>`<li>${tekst(t)}</li>`).join('')}</ul>`:''}${(d.tekst||[]).map(t=>`<p>${tekst(t)}</p>`).join('')}`).join('')}</section>`:''};
// Het stukje pagina van deze oefening opnieuw, zonder dat de plaatjes verspringen.
function ververs(id){const w=$('werk-'+id);if(w)w.innerHTML=werkHTML(id);const l=$('lijstje');if(l)l.innerHTML=lijstje(OEF[id].dag)}
const zacht=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
function naarOef(id){const a=$('oef-'+id);if(!a)return;const p=a.querySelector('.nu')||$('werk-'+id),vh=innerHeight-($('timer').hidden?0:$('timer').offsetHeight)-14,b=a.getBoundingClientRect().top,o=p.getBoundingClientRect().bottom;scrollBy({top:o-b<=vh-12?b-12:o-vh,behavior:zacht()})}
// Wat is er nu aan de beurt? Eerst dit blok, dan de blokken erna, dan wat je eerder oversloeg.
function volgende(id){const d=OEF[id].dag,hier=OEF[id].blok,bl=days[d].b,uit=i=>{const ids=bl[i].o.map(x=>d+'-'+x.k).filter(q=>openSet(q)>=0);if(!ids.length)return null;
  const k=los(d,i)?ids.includes(id)?id:ids[0]:ids.reduce((m,q)=>openSet(q)<openSet(m)?q:m);return{id:k,i:openSet(k),b:i}};
 for(const i of[hier,...bl.keys()].filter((i,n)=>!n||i>hier).concat([...bl.keys()].filter(i=>i<hier))){const n=uit(i);if(n)return n}return null}
function tik(id,i){const x=OEF[id],p=$('werk-'+id).querySelector('.fout'),kg=x.kg?rond(getal($('kg-'+id).value)):0,reps=Math.round(getal($('re-'+id).value)),nieuw=!gedaan(id,i);
 if(nieuw&&Date.now()-laatst<900)return; // dubbele tik
 if(!(kg>=0&&kg<=500)||x.kg&&!(kg>0))return p.textContent='Vul je gewicht in, bijvoorbeeld '+nl(x.kg)+'.';
 if(!(reps>=1&&reps<=100))return p.textContent='Vul in hoeveel herhalingen je deed, bijvoorbeeld '+x.r[0]+'.';
 wek();laatst=Date.now();zetConc(id,i);delete bewerk[id];
 bewaar(id,[...setsVan(boek[pad(id)]).filter(q=>q.set!==i+1),{set:i+1,kg,reps}].sort((a,b)=>a.set-b.set));
 if(!nieuw){ververs(id);$('werk-'+id).querySelector('.rij')?.focus({preventScroll:true});return}
 if(vandaag('train-tijd').van==null)zet('train-tijd',{d:iso(),van:Date.now()-(boek['check/'+iso()]?.op>Date.now()-18e5?Date.now()-boek['check/'+iso()].op:6e5)});
 const b=days[x.dag].b[x.blok],maat=b.o.find(y=>y.k!==x.k);
 if(maat&&i>0&&!los(x.dag,x.blok)&&setsVan(boek[pad(x.dag+'-'+maat.k)]).length<i&&!dicht(x.dag+'-'+maat.k)){zetLos(x.dag,x.blok,true);$('blok-'+x.blok).querySelector('.bkop').innerHTML=kop(x.dag,b,x.blok)} // hij doet ze na elkaar
 b.o.forEach(y=>ververs(x.dag+'-'+y.k));const n=volgende(id);
 const eind=!n||n.b<x.blok||days[x.dag].b[n.b].extra&&n.b!==x.blok;
 if(eind)klaar(x.dag,n,x.blok);
 else if(n.b===x.blok&&n.id!==id&&n.i===i&&!los(x.dag,x.blok))meteen(n);
 else rust(n.b!==x.blok?90:maat&&los(x.dag,x.blok)?alleen(x):b.r,n);
 if(n&&n.b>=x.blok){setTimeout(()=>{naarOef(n.id);$('werk-'+n.id)?.querySelector('.gereed')?.focus({preventScroll:true})},80)}}

// ---------- Rust, geluid en scherm ----------
let iv,T=null,ac=null,wl=null,wlMag=null,slaapT;
const mm=s=>Math.floor(s/60)+':'+tw(s%60),beurt=n=>'set '+(n.i+1)+', '+OEF[n.id].kort.toLowerCase();
function balk(wat,groot,klein,o={}){const t=(i,x)=>{if($(i).textContent!==x)$(i).textContent=x};t('wat',wat);t('left',groot);t('straks',klein);$('left').className=o.naam?'big naam':'big';$('erbij').hidden=!o.erbij;$('stop').hidden=!o.stop;if(o.stop)t('stop',o.stop);$('voort').style.width=(o.deel??0)*100+'%';$('timer').hidden=false}
function weg(){meldWeg();clearInterval(iv);T=null;zet('train-rust',{});$('timer').hidden=true}
function meteen(n){meldWeg();clearInterval(iv);T=null;zet('train-rust',{});const w=waarde(n.id,n.i,advies(n.id));balk('Nu meteen',OEF[n.id].kort,'Set '+(n.i+1)+(OEF[n.id].kg?', '+KG(w.kg):''),{naam:1})}
function rust(sec,n){T={eind:Date.now()+sec*1e3,duur:sec,id:n.id,i:n.i,m:nieuwId()};zet('train-rust',T);loop();meldPlan()}
function loop(){clearInterval(iv);const t=()=>{if(!T)return;const over=(Date.now()-T.eind)/1e3,s=Math.ceil(-over);
  if(s>0&&s<4&&!T.hier&&!document.hidden){meldWeg();T.hier=1} // je kijkt zelf naar de app, dan is de piep genoeg
  if(s>0)return balk('Rust',mm(s),'Straks '+beurt(T),{erbij:1,stop:'Verder',deel:Math.min(1,-over/T.duur)});
  if(!T.klonk){T.klonk=1;zet('train-rust',T);if(over<5){piep();flits()}}
  if(over>600)return weg();
  balk('Rust voorbij','Verder!',beurt(T).replace(/^s/,'S')+(over>=20?', al '+mm(Math.floor(over))+' te lang':''),{stop:'Sluit'})};t();if(T)iv=setInterval(t,250)}
function klaar(d,n,blok){meldWeg();clearInterval(iv);T=null;zet('train-rust',{});const v=vandaag('train-tijd').van,m=v?Math.round((Date.now()-v)/6e4):0,ids=Object.keys(OEF).filter(q=>OEF[q].dag===d&&boek[pad(q)]),b=ids.filter(q=>setsVan(boek[pad(q)]).some(s=>beter(q,s))).length;
 balk(m>9&&m<181?'Klaar in '+m+' minuten':'Klaar','Goed gedaan',[b?(b===1?'1 oefening':b+' oefeningen')+' sterker dan vorige keer.':'',n&&n.b>blok?'Tijd over? Blok '+(n.b+1)+' staat klaar.':n?OEF[n.id].kort+' heb je nog niet gedaan.':b?'':'Alles staat in je logboek.'].filter(Boolean).join(' '),{naam:1,stop:'Sluit'});if(!n)slaap()}
$('stop').onclick=weg;$('erbij').onclick=()=>{if(T){T.eind=Math.max(Date.now(),T.eind)+3e4;T.duur+=30;delete T.klonk;delete T.hier;zet('train-rust',T);loop();meldPlan()}};
// Geluid en scherm mogen pas na een tik. Web Audio speelt door je muziek heen en zwijgt als de telefoon op stil staat.
function wek(){try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume();const b=ac.createBufferSource();b.buffer=ac.createBuffer(1,1,22050);b.connect(ac.destination);b.start()}catch{}wakker();clearTimeout(slaapT);slaapT=setTimeout(slaap,12e5)}
async function piep(moet){if(!moet&&!piepAan())return;try{navigator.vibrate?.([180,90,180])}catch{}try{if(!ac)return;if(ac.state!=='running')await ac.resume();const t=ac.currentTime+.04;for(const[d,f,l]of[[0,988,.15],[.24,988,.15],[.48,1319,.45]]){const s=ac.createOscillator(),g=ac.createGain();s.type='triangle';s.frequency.value=f;g.gain.setValueAtTime(0,t+d);g.gain.linearRampToValueAtTime(.8,t+d+.012);g.gain.setValueAtTime(.8,t+d+l-.05);g.gain.linearRampToValueAtTime(0,t+d+l);s.connect(g).connect(ac.destination);s.start(t+d);s.stop(t+d+l+.02)}}catch{}}
function flits(){const f=$('flits');f.classList.remove('aan');void f.offsetWidth;f.classList.add('aan');$('timer').classList.remove('klop');void $('timer').offsetWidth;$('timer').classList.add('klop')}
async function wakker(){if(wl||!navigator.wakeLock){if(!navigator.wakeLock){wlMag=false;slaapTekst()}return}try{wl=await navigator.wakeLock.request('screen');wlMag=true;wl.addEventListener('release',()=>{wl=null})}catch{wlMag=false}slaapTekst()}
function slaap(){try{wl?.release()}catch{}wl=null;try{ac?.suspend()}catch{}}
function slaapTekst(){const w=$('wakker');if(w)w.textContent=wlMag===null?'':wlMag?' Je scherm blijft aan zolang je traint.':' Je scherm kan uitgaan. Zet daarom in Instellingen, bij Beeldscherm en helderheid, Automatisch slot op 5 minuten.'}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&wlMag&&vandaag('train-tijd').van&&Date.now()-laatst<12e5)wakker()});

// ---------- Melding als je scherm op slot is ----------
// Een telefoon op slot zet de app stil. Daarom vraagt de app bij elke rust aan de meldserver om op het goede moment een melding te sturen.
const MELD=THUIS.TEST?.meld||'https://etifamdwqxjfaeaordlr.supabase.co/functions/v1/thuis-melding',nieuwId=()=>Math.random().toString(36).slice(2,12);
let abo=null,elders=0,meldZeg=''; // elders: de melding staat aan in de app op het beginscherm, dan komt hij daar binnen, ook als je hier in Safari traint
const metMeld=()=>abo||elders;
const kanMeld=()=>'Notification'in window&&'PushManager'in window&&'serviceWorker'in navigator;
// text/plain en keepalive: dan gaat de vraag in een keer weg en ook nog door als je het scherm meteen op slot doet.
const meldserver=(doe,x)=>fetch(MELD,{method:'POST',keepalive:true,headers:{'Content-Type':'text/plain'},body:JSON.stringify({code:THUIS.code,doe,...x})}).then(async r=>{const j=await r.json().catch(()=>({}));if(!r.ok)throw Error(j.fout||'Er ging iets mis.');return j});
function meldPlan(){if(!metMeld()||!T?.m)return;const x=OEF[T.id],w=waarde(T.id,T.i,advies(T.id));meldserver('rust',{id:T.m,over:Math.max(0,T.eind-Date.now()),titel:'Rust voorbij, verder!',tekst:groot(beurt(T))+(x.kg?', '+KG(w.kg).replace('\u00a0',' '):''),adres:'#'+x.dag}).catch(()=>{})}
const meldWeg=()=>{if(metMeld()&&T?.m&&!T.hier&&T.eind>Date.now()-2e3)meldserver('weg',{id:T.m}).catch(()=>{})};
async function neemAbo(vers){const reg=await navigator.serviceWorker.ready;let a=await reg.pushManager.getSubscription();
 if(!a){const{sleutel}=await meldserver('sleutel');a=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(sleutel.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))});vers=true}
 const o=lees('train-instel');if(vers||o.abo!==a.endpoint||!(Date.now()-o.aboOp<6048e5)){await meldserver('aan',{abo:a.toJSON()});zet('train-instel',{...lees('train-instel'),meld:1,abo:a.endpoint,aboOp:Date.now()})}
 abo=a}
async function meldKnop(k){meldZeg='';
 try{if(k==='aan'){if(await Notification.requestPermission()==='granted'){await neemAbo(true);k='proef'}} // toestemming vragen mag alleen meteen na een tik
  if(k==='uit'){const a=abo;abo=null;zet('train-instel',{...lees('train-instel'),meld:0,abo:''});await meldserver('uit',{abo:a.toJSON()}).catch(()=>{});await a.unsubscribe()}
  if(k==='proef'&&metMeld()){if(T)meldZeg='Je rust loopt nog. Probeer het daarna.';else{await meldserver('rust',{id:nieuwId(),over:1e4,titel:'Zo klinkt je melding',tekst:'Je rust zit erop, tijd voor de volgende set.',adres:location.hash.startsWith('#code')?'':location.hash});meldZeg='Zet nu je scherm op slot. Over 10 seconden komt de melding. Krijg je niks? Kijk dan of Niet storen of een focus aan staat.'}}
 }catch(e){meldZeg='Dat lukt nu niet. Kijk of je internet hebt en probeer het nog eens.';console.warn(e)}
 meldStand()}
function meldStand(){const e=$('meld');if(!e)return;
 const proef='<button data-meld="proef">Proef, over 10 seconden</button>',t=navigator.standalone===false&&elders?['<b>Je melding staat aan.</b> Hij komt van de app op je beginscherm, ook als je je training hier in Safari invult.',`<div class="knoppen">${proef}</div>`]
  :navigator.standalone===false?['Is je scherm op slot, dan hoor je de piep niet. De app op je beginscherm kan je dan een melding sturen, ook op je Apple Watch.',`<a class="naar" href="#code=${esc(THUIS.code)}">Zet de app op je beginscherm</a>`]
  :!kanMeld()?null:Notification.permission==='denied'?['Meldingen staan uit voor deze app. Zet ze aan bij Instellingen, Meldingen, Work-out.','']
  :abo?['<b>Je melding staat aan.</b> Is je scherm op slot als je rust erop zit, dan krijg je een melding, ook op je Apple Watch.',`<div class="knoppen">${proef}<button data-meld="uit">Zet melding uit</button></div>`]
  :['Is je scherm op slot, dan hoor je de piep niet. Met een melding zie je het wel, ook op je Apple Watch.','<div class="knoppen"><button data-meld="aan">Zet melding aan</button></div>'];
 e.innerHTML=t?`<p>${t[0]}</p>${t[1]}<p role="status" class="zeg">${esc(meldZeg)}</p>`:''}
// Stond hij aan, dan blijft hij aan. Oude meldingen gaan weg zodra je de app opent.
const meldOpen=()=>{if(!abo)meldserver('heb').then(j=>{elders=j.n||0;meldStand()}).catch(()=>{});
 if(!kanMeld()||Notification.permission!=='granted')return;if(!abo&&lees('train-instel').meld)neemAbo().then(meldStand,()=>{});navigator.serviceWorker.ready.then(g=>g.getNotifications?.()).then(l=>l?.forEach(n=>n.close())).catch(()=>{})};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)meldOpen()});

$('list').onclick=e=>{const b=e.target.closest('button');if(!b)return;const q=b.dataset,id=q.id,houd=()=>{const y=scrollY;show();scrollTo(0,y)};
 if(q.film)return film(b);
 if(q.check){const k=q.check;schrijf('check/'+iso(),nuCheck()===k?null:{datum:iso(),stand:k,op:Date.now()});houd();document.querySelector('[data-check='+k+']')?.focus({preventScroll:true});return}
 if(q.naar)return $('blok-'+q.naar).scrollIntoView({behavior:zacht()});
 if(q.proef){wek();piep(true);flits();return}
 if(q.meld)return meldKnop(q.meld);
 if(q.piep){zet('train-instel',{...lees('train-instel'),stil:piepAan()});b.setAttribute('aria-pressed',piepAan());b.textContent=piepAan()?'Piep staat aan':'Piep staat uit';if(piepAan()){wek();piep()}return}
 if(q.los){const i=+q.i;zetLos(q.los,i,!los(q.los,i));$('blok-'+i).querySelector('.bkop').innerHTML=kop(q.los,days[q.los].b[i],i);days[q.los].b[i].o.forEach(x=>ververs(q.los+'-'+x.k));$('blok-'+i).querySelector('.bkop button').focus({preventScroll:true});return}
 if(q.stap){const f=$(q.v+'-'+id),n=getal(f.value)||0,r=+q.stap,w=q.v==='kg'?schuif(id,n,r):Math.max(1,Math.round(n)+r);f.value=nl(w);return onthoud(id,+q.i,q.v,w)}
 if(q.klaar)return tik(id,+q.klaar);
 if(q.wijzig){bewerk[id]=+q.wijzig;ververs(id);$('re-'+id)?.closest('.nu').querySelector('.gereed').focus({preventScroll:true});return}
 if(q.terug){zetConc(id,bewerk[id]);delete bewerk[id];return ververs(id)}
 if(q.weg){const i=+q.weg;zetConc(id,i);delete bewerk[id];bewaar(id,setsVan(boek[pad(id)]).filter(z=>z.set!==i+1));if(!$('timer').hidden)weg();return ververs(id)}
 if(q.pijn){const l=boek[pad(id)];if(l){bewaar(id,setsVan(l),{pijn:!l.pijn});ververs(id);$('werk-'+id).querySelector('[data-pijn]')?.focus({preventScroll:true})}}};
// Zelf een gewicht of aantal ingevuld. Heb je de oefening nog nooit gedaan, dan is dit je nieuwe startgewicht.
function onthoud(id,i,v,w){zetConc(id,i,{[v==='kg'?'kg':'reps']:w});if(v==='kg'&&!logs().some(l=>l.oef===id)){(store[id]??={}).kg=w;save()}}
$('list').onchange=e=>{const q=e.target.dataset;if(!q?.v)return;const n=getal(e.target.value);if(n>=0)onthoud(q.id,+q.i,q.v,q.v==='kg'?rond(n):Math.max(1,Math.round(n)))};
// Tik je in een vakje, dan staat het getal geselecteerd en typ je er meteen overheen.
$('list').addEventListener('focusin',e=>{const f=e.target;if(f.tagName==='INPUT')setTimeout(()=>{try{f.setSelectionRange(0,99)}catch{}},0)});
$('list').addEventListener('toggle',e=>{const k=e.target.dataset?.k,u=e.target.dataset?.uit;if(k)checkOpen[e.target.open?'add':'delete'](k);if(u)uitOpen.set(u,e.target.open)},true);

// Meten
const nr=s=>Date.parse(s+'T12:00:00Z')/864e5,terug=(s,n)=>new Date((nr(s)-n)*864e5).toISOString().slice(0,10),een=n=>nl((Math.round(n*10)/10).toFixed(1));
const reeks=v=>Object.keys(boek).filter(p=>p.startsWith('meting/')).map(p=>boek[p]).filter(x=>x&&x.datum&&x[v]>0).sort((a,b)=>a.datum<b.datum?-1:1);
const gem=(a,tot,v='kg')=>{const t=nr(tot),w=a.filter(x=>nr(x.datum)>t-7&&nr(x.datum)<=t);return w.length?w.reduce((s,x)=>s+x[v],0)/w.length:null};
function lijn(v,eenheid,naam){const a=reeks(v),pl=M.plan[v],D0=nr(M.van),D1=nr(M.tot),al=[...a.map(x=>x[v]),...pl.map(x=>x[1])],lo=Math.floor(Math.min(...al))-1,hi=Math.ceil(Math.max(...al))+1,W=360,Hh=212,x=s=>30+(nr(s)-D0)/(D1-D0)*(W-44),y=n=>14+(hi-n)/(hi-lo)*(Hh-44),st=hi-lo>9?2:1;
 let g='';for(let n=Math.ceil(lo/st)*st;n<=hi;n+=st)g+=`<line x1="30" x2="${W-8}" y1="${y(n)}" y2="${y(n)}" stroke="var(--soft)"/><text x="24" y="${y(n)+4}" text-anchor="end">${n}</text>`;
 g+=M.as.map(([d,t])=>`<text x="${x(d)}" y="${Hh-8}" text-anchor="middle">${t}</text>`).join('');
 g+=`<polyline points="${pl.map(p=>x(p[0])+','+y(p[1])).join(' ')}" fill="none" stroke="#8d8781" stroke-width="2" stroke-dasharray="5 5"/><text x="${x(pl.at(-1)[0])}" y="${y(pl.at(-1)[1])+18}" text-anchor="end">plan</text>`;
 const m=v==='kg'?a.map(p=>[p.datum,gem(a,p.datum)]):a.map(p=>[p.datum,p[v]]);
 if(v==='kg')g+=a.map(p=>`<circle cx="${x(p.datum)}" cy="${y(p.kg)}" r="3" fill="#8d8781"/>`).join('');
 if(m.length>1)g+=`<polyline points="${m.map(p=>x(p[0])+','+y(p[1])).join(' ')}" fill="none" stroke="var(--hot)" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
 if(m.length){const[d,n]=m.at(-1),r=x(d)>W-70;g+=`<circle cx="${x(d)}" cy="${y(n)}" r="5.5" fill="var(--hot)"/><text class="nu" x="${x(d)+(r?-10:10)}" y="${y(n)-8}" text-anchor="${r?'end':'start'}">${een(n)} ${eenheid}</text>`}
 return `<svg class="lijn" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="${naam}${m.length?', nu '+een(m.at(-1)[1])+' '+eenheid:''}. Het plan gaat van ${een(pl[0][1])} naar ${een(pl.at(-1)[1])} ${eenheid} ${esc(M.einde)}.">${g}</svg>`}
function oordeel(a){const nu=iso();if(nu<M.start)return M.zin.start;
 const p=M.pauze.find(q=>nu>=q[0]&&nu<q[1]);if(p)return'Door je pauzeweek zegt je tempo nu even niks. Vanaf '+kd(p[1])+' weer wel.';
 const l=a.at(-1);if(!l)return'Vul je eerste gewicht in.';const n=gem(a,l.datum),t=gem(a,terug(l.datum,14));if(t==null)return'Na twee weken wegen zie je hier hoe snel je zakt.';
 const w=Math.round((t-n)*5)/10,z=w>0?'Je zakt '+een(w)+' kg per week. ':w<0?'Je komt '+een(-w)+' kg per week aan. ':'Je gewicht blijft gelijk. ';
 if(nu<M.ijk)return z+M.zin.ijk;
 const[a_,b_,c_]=M.tempo;return z+(w>a_?M.zin.snel:w>b_?M.zin.iets:w>=c_?M.zin.goed:(w>0?M.zin.traag:M.zin.stil)+' '+M.zin.hulp)}
function checkStand(){const a=Object.keys(boek).filter(p=>p.startsWith('check/')).map(p=>boek[p]).filter(x=>x&&x.datum&&C.standen[x.stand]).sort((x,y)=>x.datum<y.datum?-1:1),z=a.slice(-12),T=C.meten;
 $('checkd').innerHTML=z.map(x=>`<i class="${x.stand}" role="img" aria-label="${kd(x.datum)}: ${esc(C.standen[x.stand][0].toLowerCase())}"></i>`).join('');
 if(!a.length)return T.leeg;
 const n=k=>z.filter(x=>x.stand===k).length,t='Laatste '+(z.length===1?'keer':z.length+' keer')+': '+n('goed')+' goed (open), '+n('stijf')+' stijf (half), '+n('pijn')+' pijn (dicht). ',last=a.slice(-3).filter(x=>x.stand==='pijn').length;
 if(last>1)return t+T.vaak;
 const b0=nr(a[0].datum),nu=nr(iso()),deel=(v,w)=>{const q=a.filter(x=>nr(x.datum)>=v&&nr(x.datum)<=w);return q.length?q.filter(x=>x.stand!=='goed').length/q.length:null},een_=deel(b0,b0+13),nu_=deel(nu-13,nu);
 if(nu-b0<28)return t+T.kort;
 return t+(nu_===null||een_===null?'':nu_>0&&nu_>=een_?T.zelfde:nu_===0?T.weg:T.minder)}
function meten(){$('m-check').hidden=!C;if(C){$('checkk').textContent=C.meten.kop;$('checkt').textContent=checkStand()}$('m-taille').textContent=M.taille;const a=reeks('kg'),l=a.at(-1),n=l&&gem(a,l.datum),d=Math.ceil(nr(M.doel)-nr(iso())),v=boek['meting/'+iso()]||{};
 $('in-kg').value=v.kg?nl(v.kg):'';$('in-ta').value=v.taille?nl(v.taille):'';
 $('stand').innerHTML=(l?`<div><span>Gemiddeld deze week</span><div class="big">${een(n)} kg</div></div><div><span>Sinds ${esc(M.sinds)}</span><div class="big">${n<M.begin-.05?een(M.begin-n)+' kg eraf':n>M.begin+.05?een(n-M.begin)+' kg erbij':'gelijk'}</div></div>`:'')+(d>0?`<div><span>Tot ${esc(M.doelnaam)}</span><div class="big">${d} ${d===1?'dag':'dagen'}</div></div>`:'');
 $('g-kg').innerHTML=lijn('kg','kg','Je gewicht');$('g-ta').innerHTML=lijn('taille','cm','Je taille');$('oordeel').textContent=oordeel(a);
 // Kracht: je beste set van de eerste en van de laatste keer. Zijn de herhalingen onbekend, dan telt alleen het gewicht.
 const beste=l=>setsVan(l).reduce((a,q)=>!a||q.kg*(1+(q.reps||0)/30)>a.kg*(1+(a.reps||0)/30)||!q.kg&&(q.reps||0)>(a.reps||0)?q:a,null),zegt=q=>q.kg?nl(q.kg)+' kg'+(q.reps?' × '+q.reps:''):(q.reps||0)+' keer',punt=(q,m)=>q.kg?q.kg*(m?1+q.reps/30:1):q.reps||0;
 const per={};logs().forEach(x=>{if(OEF[x.oef]&&setsVan(x).length)(per[x.oef]??=[]).push(x)});
 const stel=Object.keys(OEF).filter(i=>per[i]).map(i=>{const e=beste(per[i].find(l=>setsVan(l).every(q=>q.reps>0))||per[i][0]),z=beste(per[i].at(-1)),m=e.reps>0&&z.reps>0;return{i,e,z,v:punt(z,m)/(punt(e,m)||1)}}),goed=stel.filter(s=>s.v>=.98).length;
 $('krachtt').textContent=(stel.length?goed+' van de '+stel.length+' oefeningen gelijk of sterker dan je eerste keer. ':'Na je eerste training zie je hier per oefening of je sterk blijft. ')+M.zin.kracht;
 $('kracht').innerHTML=stel.map(({i,e,z,v})=>`<li><span>${OEF[i].n}<br><span class="est">${OEF[i].dag}, begon met ${zegt(e)}</span></span><span class="${v>1.001?'op':''}">${zegt(z)}</span></li>`).join('');
 const m=Object.keys(boek).filter(p=>p.startsWith('meting/')).sort().reverse().slice(0,8);$('leeg').textContent=m.length?'Fout ingevuld? Vul dezelfde dag opnieuw in, of wis hem.':'Nog niks ingevuld.';
 $('lijst').innerHTML=m.map(p=>{const x=boek[p];return`<li><span>${kd(x.datum)}<br><span class="est">${[x.kg&&nl(x.kg)+' kg',x.taille&&'taille '+nl(x.taille)+' cm'].filter(Boolean).join(', ')}</span></span><button data-wis="${p}">Wis</button></li>`}).join('');staat()}
$('weeg').onsubmit=e=>{e.preventDefault();const g=i=>parseFloat($(i).value.replace(',','.')),k=g('in-kg'),t=g('in-ta'),zeg=x=>$('weegt').textContent=x;
 if($('in-kg').value.trim()&&!(k>=40&&k<=200))return zeg('Dat gewicht klopt niet. Vul het in zoals 80,5.');if($('in-ta').value.trim()&&!(t>=50&&t<=160))return zeg('Die taille klopt niet. Vul hem in zoals 90.');if(!(k>0||t>0))return zeg('Vul je gewicht of je taille in.');
 const x={datum:iso()};if(k>0)x.kg=k;if(t>0)x.taille=t;schrijf('meting/'+iso(),x);document.activeElement?.blur();meten();zeg('Bewaard voor vandaag.')};
$('lijst').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.textContent==='Wis'){b.textContent='Zeker weten?';setTimeout(()=>{if(b.isConnected)b.textContent='Wis'},4000);return}schrijf(b.dataset.wis,null);meten()};

function laad(){if(!inhoud()){$('sub').textContent='Er staat nog geen training klaar. Hij komt hier vanzelf zodra hij er is.';return}show()}
const blijf=()=>{const y=scrollY;show();scrollTo(0,y)};
THUIS.start({stand:staat,druk:()=>!!T||Date.now()-laatst<6e5,
 klaar(){laad();const t=lees('train-rust');if(t.eind&&Date.now()-t.eind<6e5&&OEF[t.id]){T=t;loop()}meldOpen()}, // rust loopt door als de app opnieuw laadt
 nieuw(p){if([...p].some(x=>x.startsWith('inhoud/'))){const y=scrollY;laad();scrollTo(0,y)}else if(!/^INPUT$/.test(document.activeElement?.tagName||''))blijf()},
 route(){show();scrollTo(0,0)}});
