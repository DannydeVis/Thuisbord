/* De telefoonpagina voor papa en mama. */
var O = { blad: 'lijst', f: null, melding: '', mis: false, wis: 0, y: 0, bezig: false, open: false };

function wieTekst(id) { if (id == null) return S.kinderen.map(function (k) { return k.naam; }).join(' en '); var k = S.kinderen.filter(function (x) { return x.id === id; })[0]; return 'Alleen ' + (k ? k.naam : '?'); }
function wanneer(a) { var d = nu().dag, w = a.elke_week ? 'elke ' + dagnaam(a.datum) : a.datum === d ? 'vandaag' : a.datum === plusDagen(d, 1) ? 'morgen' : dagnaam(a.datum) + ' ' + datum(a.datum); return w + (a.tijd ? ' om\u00a0' + a.tijd.replace(/^0/, '') : ''); }
var PIJL = '<svg width="12" height="20" viewBox="0 0 12 20" aria-hidden="true" class="pijl"><path d="M2 2l8 8-8 8" fill="none" stroke="#5B3DB0" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function kop(t) { return '<header class="odak"><svg width="100%" height="84" viewBox="0 0 390 84" preserveAspectRatio="none" aria-hidden="true"><path d="M0 84L46 14H344L390 84Z" fill="#5B3DB0" stroke="#5B3DB0" stroke-width="6" stroke-linejoin="round"/></svg><h1>' + t + '</h1></header>'; }

function lijst() {
  var st = metRij(S), h = kop('Papa en mama'), d = nu().dag, z = zakdagNu(), wie = st.kinderen.filter(function (k) { return teKrijgen(k) > 0; });
  h += '<div class="stand">' + st.kinderen.map(function (k) {
    var nog = st.klusjes.reduce(function (n, c) { return n + ((c.kind == null || c.kind === k.id) && c.klaar.indexOf(k.id) < 0 ? c.cent : 0); }, 0);
    return '<div style="background:' + KL[k.kleur].wand + ';color:' + KL[k.kleur].diep + '"><b>' + esc(k.naam) + '</b><strong>' + geld(potGeld(k)) + '</strong><span>' + (z ? 'krijgt ze vandaag' : 'voor ' + dagnaam(zakdag())) + '<br>' + (nog ? 'er kan ' + geld(nog) + ' bij' : 'alles is klaar') + '</span></div>';
  }).join('') + '</div>';
  if (O.melding) h += '<div class="melding' + (O.mis ? ' mis' : '') + '" role="status">' + esc(O.melding) + '</div>';
  if (wie.length) h += '<section class="uitbetalen"><h2>' + (z ? 'Vandaag zakgeld' : 'Nog te geven') + '</h2><p>' + wie.map(function (k) { return esc(k.naam) + ' ' + geld(teKrijgen(k)); }).join(' en ') + '</p><button class="groot groen" data-o="betaald">Ik heb het gegeven</button></section>';
  else if (S.gegeven) h += '<section class="gegeven"><p>Zakgeld gegeven: ' + st.kinderen.map(function (k) { return esc(k.naam) + ' ' + geld(S.gegeven.bedragen[k.id] || 0); }).join(' en ') + '</p><button class="lijn" data-o="terugzetten">Klopt niet, zet het terug</button></section>';
  h += '<section><h2>Klusjes deze week</h2><p class="uitleg">Elk klusje telt 1 keer per week. ' + groot(dagnaam(zakdag())) + ' krijgen ze hun zakgeld, daarna begint het opnieuw.</p>' + st.klusjes.map(function (c) {
    var kl = st.kinderen.filter(function (k) { return c.klaar.indexOf(k.id) >= 0; }).map(function (k) { return k.naam; });
    return '<button class="regel" data-o="klusje" data-id="' + c.id + '">' + plaat(c.plaat, 48) + '<span class="wat"><b>' + esc(c.naam) + '</b><small>' + esc(wieTekst(c.kind)) + (kl.length ? '<i>✓ ' + esc(kl.join(' en ')) + '</i>' : '') + '</small></span><strong>' + geld(c.cent) + '</strong>' + PIJL + '</button>';
  }).join('') + (st.klusjes.length ? '' : '<p class="leeg">Er staat nog niks op het bord.</p>') + '<button class="groot paars" data-o="klusje">Klusje erbij</button></section>';
  h += '<section class="geel"><h2>Avondeten</h2>' + [0, 1].map(function (i) { var x = plusDagen(d, i), e = st.eten[x]; return '<button class="regel" data-o="eten">' + plaat(e ? e.plaat : 'bord', 48) + '<span class="wat"><small>' + (i ? 'Morgen' : 'Vanavond') + '</small><b>' + esc(e ? e.tekst : 'Nog niet ingevuld') + '</b></span>' + PIJL + '</button>'; }).join('') + '<button class="lijn" data-o="eten">Hele week invullen</button></section>';
  h += '<section><h2>Afspraken</h2>' + st.afspraken.map(function (a) { return '<button class="regel" data-o="afspraak" data-id="' + a.id + '">' + plaat(a.plaat, 48) + '<span class="wat"><b>' + esc(a.naam) + '</b><small>' + esc(wieTekst(a.kind).replace('Alleen ', '') + ', ' + wanneer(a)) + '</small></span>' + PIJL + '</button>'; }).join('') + (st.afspraken.length ? '' : '<p class="leeg">Zwemles, gym of een feestje? Zet het erbij, dan staat het die dag op het bord.</p>') + '<button class="groot paars" data-o="afspraak">Afspraak erbij</button></section>';
  h += '<section class="onderaan"><button class="lijn" data-o="kijk">Bekijk het bord op je telefoon</button><button class="lijn" data-o="tijden">Tijden van het bord</button><p>' + gezien(st.gezien) + ' Weer van Open-Meteo.</p></section>';
  return h;
}
function gezien(t) { if (!t) return 'De tablet is nog niet gekoppeld.'; var m = Math.round((Date.now() - new Date(t)) / 6e4); return m < 12 ? 'De tablet is verbonden.' : 'De tablet is al ' + (m < 90 ? m + ' minuten' : m < 2880 ? Math.round(m / 60) + ' uur' : Math.round(m / 1440) + ' dagen') + ' niet online.'; }

function bovenblad(t) { return kop('Papa en mama') + '<div class="bladkop"><h2>' + t + '</h2><button class="lijn" data-o="terug">Terug</button></div>'; }
function voorWie(w) {
  return '<fieldset><legend>Voor wie?</legend><div class="wie3">' + S.kinderen.map(function (k) { return '<button type="button" data-o="wie" data-w="' + k.id + '" aria-pressed="' + (w === k.id) + '" style="background:' + KL[k.kleur].wand + ';color:' + KL[k.kleur].diep + '">' + esc(k.naam) + '</button>'; }).join('')
    + '<button type="button" data-o="wie" data-w="" aria-pressed="' + (w == null) + '" style="background:linear-gradient(90deg,' + S.kinderen.map(function (k, i) { return KL[k.kleur].wand + ' ' + (i ? '50%' : '0 50%'); }).join(',') + ') border-box;color:#2A1B5E">Allebei</button></div></fieldset>';
}
/* het plaatje staat voor wat je typt en gaat vanzelf mee, met een tik kies je een ander */
var MEER = '<i><svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M2 2l4 4 4-4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></i>';
function plaatKnop(f, d, i, wat) { return '<button type="button" class="plaatje" data-o="kies" data-i="' + i + '" aria-expanded="' + (f.kies === i) + '" aria-label="Ander plaatje' + wat + '">' + plaat(d.plaat, 50) + MEER + '</button>'; }
function kiezer(soort, f, d, i) {
  if (f.kies !== i) return '';
  return '<div class="kiezer">' + groepen(soort).map(function (g) {
    return '<h3>' + g.kop + '</h3><div class="platen">' + g.l.map(function (x) { return '<button type="button" data-o="plaat" data-p="' + x.n + '" data-t="' + esc(x.lang) + '" aria-label="' + esc(x.lang) + '" aria-pressed="' + (x.n === d.plaat) + '">' + plaat(x.n, 46) + '<span>' + esc(x.kort) + '</span></button>'; }).join('') + '</div>';
  }).join('') + '</div>';
}
function naamVeld(soort, f, vraag, max) {
  return '<label for="naam">' + vraag + '</label><div class="metplaat">' + plaatKnop(f, f, 0, '') + '<input id="naam" name="naam" maxlength="' + max + '" enterkeyhint="done" value="' + esc(f.naam) + '"></div><p class="tip">Tik op het plaatje om een ander te kiezen.</p><p class="fout" role="alert"></p>' + kiezer(soort, f, f, 0);
}
function schakel(a, t) { return '<button type="button" class="schakel" role="switch" aria-checked="' + a + '" data-o="week"><span>' + t + '</span><i></i></button>'; }

function klusjeBlad(f) {
  return bovenblad(f.id ? 'Klusje aanpassen' : 'Nieuw klusje') + '<form class="blad" autocomplete="off">' + naamVeld('klusje', f, 'Wat moet er gebeuren?', 40)
    + '<div class="veld"><label for="geld">Hoeveel verdienen ze ermee?</label><div class="stap"><button type="button" data-o="min" aria-label="Minder"><svg width="28" height="28" viewBox="0 0 28 28"><path d="M4 14H24" stroke="#2A1B5E" stroke-width="5" stroke-linecap="round"/></svg></button><input id="geld" name="geld" inputmode="decimal" enterkeyhint="done" value="' + geld(f.cent) + '"><button type="button" data-o="plus" aria-label="Meer"><svg width="28" height="28" viewBox="0 0 28 28"><path d="M4 14H24M14 4V24" stroke="#2A1B5E" stroke-width="5" stroke-linecap="round"/></svg></button></div></div>'
    + voorWie(f.kind) + schakel(f.elke_week, 'Elke week opnieuw')
    + (f.id ? '<fieldset><legend>Deze week klaar</legend><div class="wie3 twee">' + S.kinderen.filter(function (k) { return f.kind == null || f.kind === k.id; }).map(function (k) { var a = f.klaar.indexOf(k.id) >= 0; return '<button type="button" data-o="klaar" data-w="' + k.id + '" aria-pressed="' + a + '" style="background:' + KL[k.kleur].wand + ';color:' + KL[k.kleur].diep + '">' + (a ? '✓ ' : '') + esc(k.naam) + '</button>'; }).join('') + '</div></fieldset>' : '')
    + '<button class="groot groen">Zet op het bord</button>' + (f.id ? '<button type="button" class="lijn rood" data-o="weg">Haal van het bord</button>' : '') + '</form>';
}
function etenBlad(f) {
  return bovenblad('Avondeten') + '<form class="blad" autocomplete="off"><p class="tip">Tik op een plaatje om een ander te kiezen.</p>' + f.dagen.map(function (x, i) {
    var dag = i === 0 ? 'Vanavond' : i === 1 ? 'Morgen' : dagnaam(x.d) + ' ' + datum(x.d);
    return '<div class="metplaat eetdag">' + plaatKnop(f, x, i, ' voor ' + dag.toLowerCase()) + '<label>' + dag + '<input name="e' + i + '" maxlength="40" enterkeyhint="next" value="' + esc(x.tekst) + '" placeholder="Nog een verrassing"></label></div>' + kiezer('eten', f, x, i);
  }).join('') + '<p class="fout" role="alert"></p><button class="groot groen">Zet op het bord</button></form>';
}
function afspraakBlad(f) {
  return bovenblad(f.id ? 'Afspraak aanpassen' : 'Nieuwe afspraak') + '<form class="blad" autocomplete="off">' + naamVeld('afspraak', f, 'Wat is er?', 24)
    + voorWie(f.kind) + '<div class="twee"><label>Dag<input type="date" name="datum" value="' + f.datum + '"></label><label>Hoe laat?<input type="time" name="tijd" value="' + esc(f.tijd || '') + '"></label></div>' + schakel(f.elke_week, 'Elke week')
    + '<label>Wat moet er mee? (mag leeg)<input name="mee" maxlength="30" enterkeyhint="done" value="' + esc(f.mee || '') + '" placeholder="zwemtas mee"></label>'
    + '<button class="groot groen">Zet op het bord</button>' + (f.id ? '<button type="button" class="lijn rood" data-o="weg">Haal weg</button>' : '') + '</form>';
}
function tijdenBlad(f) {
  return bovenblad('Tijden van het bord') + '<form class="blad" autocomplete="off"><label>De ochtend begint om<input type="time" name="ochtend_van" value="' + f.ochtend_van + '"></label><label>De klusjes komen om<input type="time" name="ochtend_tot" value="' + f.ochtend_tot + '"></label><label>Het bord wordt donker om<input type="time" name="avond_van" value="' + f.avond_van + '"></label><p class="fout" role="alert"></p><button class="groot groen">Bewaar</button></form>';
}

var OV = { lijst: lijst, klusje: klusjeBlad, eten: etenBlad, afspraak: afspraakBlad, tijden: tijdenBlad };
function tekenOuder(houd) {
  if (!S) return;
  document.body.className = 'opouder';
  var y = window.scrollY, a = el('app'), h = '<main>' + OV[O.blad](O.f) + '</main>';
  if (a.getAttribute('data-h') === h.length + O.blad && B.html.ouder === h) return;
  B.html = { ouder: h }; a.innerHTML = h; a.setAttribute('data-h', h.length + O.blad);
  window.scrollTo(0, houd === false ? 0 : y);
}
/* een melding onderin beeld, die na 5 seconden vanzelf weggaat */
function meld(t, mis) { O.melding = t || ''; O.mis = !!mis; clearTimeout(O.wis); if (t) O.wis = setTimeout(function () { O.melding = ''; teken(); }, 5000); }
function naar(blad, f) { if (O.blad === 'lijst') O.y = window.scrollY; O.blad = blad; O.f = f || null; meld(''); try { history.pushState({ blad: blad }, ''); } catch (e) { /* geen geschiedenis */ } tekenOuder(false); }
/* terug op de plek waar je was */
function opLijst() { O.blad = 'lijst'; O.f = null; tekenOuder(false); window.scrollTo(0, O.y); }
function terugNaarLijst(m) { meld(m); if (O.blad !== 'lijst' && history.state && history.state.blad) { O.stilTerug = true; history.back(); } opLijst(); }
function centen(t) { var n = parseFloat(String(t).replace(/[^0-9.,]/g, '').replace(',', '.')); return isFinite(n) ? Math.min(2000, Math.round(n * 100)) : 0; }
function foutmelding(t) { var x = document.querySelector('.fout'); if (x) x.textContent = t; if (t) { var i = document.querySelector('form input'); if (i && !t.match(/verbinding/i)) i.focus(); } }
/* wat al getypt is meenemen voordat het blad opnieuw getekend wordt */
function leesForm() {
  var f = O.f, q = document.querySelector('form.blad'); if (!f || !q) return;
  ['naam', 'mee', 'datum', 'tijd', 'ochtend_van', 'ochtend_tot', 'avond_van'].forEach(function (n) { if (q.elements[n]) f[n] = q.elements[n].value; });
  if (q.elements.geld) f.cent = centen(q.elements.geld.value);
  if (f.dagen) f.dagen.forEach(function (x, i) { x.tekst = q.elements['e' + i].value; });
}
function stuur(doe, data, m) {
  if (O.bezig) return; O.bezig = true; document.body.classList.add('druk');
  roep(doe, data).then(function (s) { O.bezig = false; document.body.classList.remove('druk'); zetStaat(s); terugNaarLijst(m); }, function (f) {
    O.bezig = false; document.body.classList.remove('druk'); f = f.soort === 'net' ? 'Geen verbinding, probeer het zo nog eens.' : f.message;
    if (O.blad === 'lijst') { meld(f, true); tekenOuder(); } else foutmelding(f);
  });
}
function ouderTik(doe, x) {
  var f = O.f, id = +x.getAttribute('data-id'), w = x.getAttribute('data-w'), vind = function (l) { return l.filter(function (y) { return y.id === id; })[0]; };
  if (doe === 'terug') return terugNaarLijst();
  if (doe === 'klusje') { var c = id && vind(metRij(S).klusjes); return naar('klusje', c ? zelf(c, 'klusje') : { naam: '', cent: 50, plaat: ANDERS.klusje, kind: null, elke_week: true, klaar: [] }); }
  if (doe === 'afspraak') { var a = id && vind(S.afspraken); return naar('afspraak', a ? zelf(a, 'afspraak') : { naam: '', plaat: ANDERS.afspraak, kind: null, datum: nu().dag, elke_week: false, tijd: '', mee: '' }); }
  if (doe === 'eten') return naar('eten', { dagen: [0, 1, 2, 3, 4, 5, 6].map(function (i) { var d = plusDagen(nu().dag, i), e = S.eten[d]; return { d: d, tekst: e ? e.tekst : '', plaat: e ? e.plaat : ANDERS.eten, was: e ? e.tekst : '', wasplaat: e ? e.plaat : ANDERS.eten, vast: !!e && e.plaat !== raad(e.tekst, 'eten') }; }) });
  if (doe === 'tijden') return naar('tijden', JSON.parse(JSON.stringify(S.tijden)));
  if (doe === 'kijk') { O.y = window.scrollY; O.open = true; try { history.pushState({ blad: 'bord' }, ''); } catch (e) { /* geen geschiedenis */ } B.html = {}; el('app').innerHTML = ''; return tekenBord(true); }
  if (doe === 'betaald') { var z = zakdagNu(), t = metRij(S).kinderen.filter(function (k) { return teKrijgen(k) > 0; }).map(function (k) { return geld(teKrijgen(k)) + ' aan ' + k.naam; }).join(' en '); if (window.confirm('Heb je ' + t + ' gegeven?')) stuur('betaald', {}, z ? 'Staat genoteerd. De nieuwe week is begonnen.' : 'Staat genoteerd.'); return; }
  if (doe === 'terugzetten') return stuur('betaald_terug', {}, 'Het zakgeld staat weer open.');
  leesForm();
  if (doe === 'wie') f.kind = w === '' ? null : +w;
  if (doe === 'kies') { var j = +x.getAttribute('data-i'); f.kies = f.kies === j ? null : j; }
  if (doe === 'plaat') {
    var nr = f.kies, g = f.dagen ? f.dagen[nr] : f, veld = f.dagen ? 'tekst' : 'naam';
    g.plaat = x.getAttribute('data-p'); g.vast = true; f.kies = null;
    if (!(g[veld] || '').trim()) g[veld] = x.getAttribute('data-t');
    tekenOuder(); x = document.querySelector('.plaatje[data-i="' + nr + '"]'); if (x && x.scrollIntoView) x.scrollIntoView({ block: 'center' }); return;
  }
  if (doe === 'week') f.elke_week = !f.elke_week;
  if (doe === 'plus') f.cent = Math.min(2000, f.cent < 50 ? f.cent + 10 : f.cent + 50);
  if (doe === 'min') f.cent = Math.max(0, f.cent <= 50 ? f.cent - 10 : f.cent - 50);
  if (doe === 'klaar') { var k = +w, i = f.klaar.indexOf(k), aan = i < 0; if (aan) f.klaar.push(k); else f.klaar.splice(i, 1); vink(f.id, k, aan); }
  if (doe === 'weg') { if (O.blad === 'klusje') return stuur('klusje_weg', { id: f.id }, f.naam + ' is van het bord af.'); return stuur('afspraak_weg', { id: f.id }, f.naam + ' is weg.'); }
  tekenOuder();
}
/* een bestaand klusje of een afspraak openen: een zelf gekozen plaatje blijft staan */
function zelf(c, soort) { c = JSON.parse(JSON.stringify(c)); c.vast = c.plaat !== raad(c.naam, soort); return c; }
function raadPlaat(d, t, soort, i) {
  if (!t.trim()) d.vast = false;
  var p = d.vast ? d.plaat : t.trim() ? raad(t, soort) : ANDERS[soort];
  if (p !== d.plaat) { d.plaat = p; document.querySelector('.plaatje[data-i="' + i + '"] .pl').outerHTML = plaat(p, 50); }
}
function ouderTyp(x) {
  var f = O.f, n = x.name; if (!f) return;
  if (n === 'naam') { foutmelding(''); raadPlaat(f, x.value, O.blad, 0); }
  if (/^e\d$/.test(n)) raadPlaat(f.dagen[+n.slice(1)], x.value, 'eten', +n.slice(1));
}
function ouderKlaar() {
  leesForm(); var f = O.f, n = (f.naam || '').trim();
  if (O.blad === 'klusje') { if (!n) return foutmelding('Vul eerst in wat ze moeten doen.'); return stuur('klusje', { id: f.id || null, naam: n, cent: f.cent, plaat: f.plaat, kind: f.kind, elke_week: f.elke_week }, n + ' staat op het bord.'); }
  if (O.blad === 'afspraak') { if (!n) return foutmelding('Vul eerst in wat er is.'); return stuur('afspraak', { id: f.id || null, naam: n, plaat: f.plaat, kind: f.kind, datum: f.datum || nu().dag, elke_week: f.elke_week, tijd: f.tijd || null, mee: f.mee || null }, n + ' staat op het bord.'); }
  if (O.blad === 'tijden') return stuur('tijden', f, 'De tijden zijn bewaard.');
  if (O.blad === 'eten') { var u = {}, k = 0; f.dagen.forEach(function (x) { if (x.tekst.trim() !== x.was || (x.was && x.plaat !== x.wasplaat)) { u[x.d] = { tekst: x.tekst.trim(), plaat: x.plaat }; k++; } }); return k ? stuur('eten', u, 'Het avondeten staat op het bord.') : terugNaarLijst(); }
}
