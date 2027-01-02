/* Het bord aan de muur: een huis van 1280 bij 800, passend gemaakt op het scherm. */
var KL = {
  blauw: { diep: '#0B3566', wand: '#69BFFF', vloer: '#2478CC', bg: 'repeating-linear-gradient(90deg,#69BFFF 0 52px,#7ACAFF 52px 104px)', vlag: ['#fff', '#FFD84D'], ring: '#0B3566', nbg: 'repeating-linear-gradient(90deg,#10305C 0 52px,#133768 52px 104px)', nvloer: '#0A2142', nt: '#A9CBF2' },
  roze: { diep: '#6E0B45', wand: '#FF9CCC', vloer: '#D93A8E', bg: 'radial-gradient(circle,#FFB3D8 0 10px,transparent 11px) 0 0/62px 62px,#FF9CCC', vlag: ['#FFD84D', '#fff'], ring: '#A3176A', nbg: 'radial-gradient(circle,#64234D 0 10px,transparent 11px) 0 0/62px 62px,#551640', nvloer: '#3A0C2B', nt: '#F0B3D3' }
};
/* klusjes met deze plaatjes hangen in de kamers, de andere in de gang */
var KAMERPLAAT = { beer: 1, boeken: 1, bed: 1, sokken: 1, speelgoed: 1, mand: 1, kamer: 1, bureau: 1, kast: 1, knutsel: 1, huiswerk: 1 };
var TUINPLAAT = { blad: 1, plant: 1, hark: 1, gieter: 1 };
var B = { rust: 0, deel: '', gepoetst: 0, minuut: '', kijk: null, poets: {}, vraag: null, vraagKlok: 0, munten: {}, nieuw: {}, html: {}, aan: 0, klok: 0, vuur: 0 };

function deelNu() {
  var t = nu().tijd, r = S.tijden;
  if (B.deel === 'ochtend' && (poetsBezig() || ms() - B.gepoetst < 4e4) && !B.kijk) return 'ochtend';
  if (B.kijk) return B.kijk;
  if (t >= r.avond_van || t < r.ochtend_van) return 'avond';
  return t < r.ochtend_tot ? 'ochtend' : 'middag';
}
var VERDER = { ochtend: 'middag', middag: 'avond', avond: 'ochtend' };

function vink_(w, st, nieuw) { return '<svg class="hoek' + (nieuw ? ' plop' : '') + '" width="' + w + '" height="' + w + '" viewBox="0 0 56 56" style="' + st + '"><circle cx="28" cy="28" r="25" fill="#0E8A45" stroke="#fff" stroke-width="5"/><path d="M17 29l8 8 15-17" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
/* klaar voor deze week: na het zakgeld kan het weer */
function weerOp() { return zakdagNu() ? 'morgen weer' : dagnaam(plusDagen(zakdag(), 1)) + ' weer'; }
function lint(g, st) { return '<span class="kaartje lint" style="font-size:' + g + 'px;' + st + '">' + weerOp() + '</span>'; }
function kaartje(c, g, st) { return '<span class="kaartje" style="font-size:' + g + 'px;' + st + '">' + geld(c) + '</span>'; }

/* ---- dak ---- */
function tekenDak(deel) {
  var t = nu(), n = deel === 'avond', u = (t.uur % 12) * 30 + t.min / 2, m = t.min * 6;
  var pt = function (h, l) { var r = h * Math.PI / 180; return (66 + l * Math.sin(r)).toFixed(1) + ' ' + (66 - l * Math.cos(r)).toFixed(1); };
  var weer = W && Date.now() - W.op < 3 * 36e5 ? '<div class="weer">' + plaat(weerplaat(W.nu.c, W.nu.licht), 108, n ? 'filter:brightness(.75)' : '') + '<span>' + Math.round(W.nu.t) + '°</span></div>' : '';
  var stil = laatstGelukt && Date.now() - laatstGelukt > 3 * 6e4;
  return '<div class="hemelhoek links">' + plaat(n ? 'maan' : 'zonlach', n ? 96 : 118, n ? 'filter:brightness(.8);margin:8px 0 0 14px' : '') + '</div>'
    + '<svg class="hemelhoek rechts" width="130" height="110" viewBox="0 0 130 110">' + (n ? '<g fill="#C9BFF5"><circle cx="70" cy="20" r="3"/><circle cx="104" cy="38" r="4"/><circle cx="92" cy="74" r="2.5"/><circle cx="120" cy="86" r="3"/></g>' : '<path d="M62 62a20 20 0 0 1 4-39 26 26 0 0 1 49 6 17 17 0 0 1 0 33Z" fill="#fff"/>') + '</svg>'
    + '<svg class="dak" width="1280" height="160" viewBox="0 0 1280 160"><defs><pattern id="pannen" width="56" height="30" patternUnits="userSpaceOnUse"><path d="M0 2a28 22 0 0 0 56 0" fill="none" stroke="' + (n ? '#1B1346' : '#4C2F9C') + '" stroke-width="3"/></pattern></defs><path d="M0 156L128 14H1152L1280 156Z" fill="' + (n ? '#241A58' : '#5B3DB0') + '" stroke="' + (n ? '#241A58' : '#5B3DB0') + '" stroke-width="12" stroke-linejoin="round"/><path d="M0 156L128 14H1152L1280 156Z" fill="url(#pannen)"/></svg>'
    + '<div class="dagdatum"><b>' + dagnaam(t.dag) + '</b><span>' + datum(t.dag) + (stil ? ', geen wifi' : '') + '</span></div>'
    + '<button class="klok" data-doe="verder" aria-label="Het is ' + t.tijd + '. Tik om verder te kijken"><svg width="132" height="132" viewBox="0 0 132 132"><circle cx="66" cy="66" r="58" fill="' + (n ? '#3A2E78' : '#fff') + '" stroke="' + (n ? '#8A6A14' : '#FFC933') + '" stroke-width="10"/><g font-size="22" font-weight="800" fill="' + (n ? '#E9E4FF' : '#2A1B5E') + '" text-anchor="middle"><text x="66" y="37">12</text><text x="105" y="74">3</text><text x="66" y="111">6</text><text x="27" y="74">9</text></g><path d="M66 66L' + pt(u, 28) + '" stroke="' + (n ? '#E9E4FF' : '#2A1B5E') + '" stroke-width="9" stroke-linecap="round"/><path d="M66 66L' + pt(m, 40) + '" stroke="' + (n ? '#C76A9B' : '#E2338A') + '" stroke-width="7" stroke-linecap="round"/><circle cx="66" cy="66" r="7" fill="' + (n ? '#E9E4FF' : '#2A1B5E') + '"/></svg><span>' + t.uur + ':' + t.tijd.slice(3) + '</span></button>' + weer;
}

/* ---- kamers ---- */
function slinger(k, n) {
  var c = KL[k.kleur], L = k.naam.toUpperCase().split(''), a = L.length, stap = Math.min(76, 302 / a), w = Math.min(32, stap * 0.43), h = w * 2.5, x0 = 165 - stap * (a - 1) / 2;
  return '<svg class="slinger" width="330" height="112" viewBox="0 0 330 112" role="img" aria-label="' + esc(k.naam) + '"><path d="M0 6Q165 40 330 6" fill="none" stroke="' + (n ? '#8FA3BF' : '#fff') + '" stroke-width="5"/><g font-size="' + (w * 1.44).toFixed(1) + '" font-weight="800" text-anchor="middle" fill="' + (n ? '#1A1238' : c.diep) + '">'
    + L.map(function (l, i) {
      var x = x0 + stap * i, q = (x - 165) / 165, y = 22 - 17 * q * q + (1 - Math.abs(q)) * 1, v = c.vlag[i % 2], d = n ? (v === '#fff' ? '#8FA3BF' : '#A68C3C') : v;
      return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (-7 * q).toFixed(1) + ')"><path d="M' + -w + ' 0H' + w + 'V' + (h * .65).toFixed(1) + 'L0 ' + h.toFixed(1) + 'L' + -w + ' ' + (h * .65).toFixed(1) + 'Z" fill="' + d + '"/><text x="0" y="' + (w * 1.5).toFixed(1) + '">' + esc(l) + '</text></g>';
    }).join('') + '</g></svg>';
}
function kamer(k, i, deel, inhoud, strook) {
  var c = KL[k.kleur], n = deel === 'avond';
  return '<section class="vak kamer" aria-label="' + esc(k.naam) + '" style="left:' + (i ? 646 : 12) + 'px;color:' + (n ? c.nt : c.diep) + ';background:' + (n ? c.nbg : c.bg) + '"><div class="vloer" style="background:' + (n ? c.nvloer : c.vloer) + '">' + (strook ? '<span>' + esc(strook) + '</span>' : '') + '</div>' + slinger(k, n) + inhoud + '</section>';
}
function briefje(k, d) {
  var j = wordtVandaag(k, d), a = afsprakenOp(d, k.id), h, p, r;
  if (j) { p = 'taart'; h = ['Hoera!', 'Nu ben je ' + j + '!']; }
  else if (a.length > 1) { p = a[0].plaat; h = [a[0].naam + (a[0].tijd ? ' ' + a[0].tijd.replace(/^0/, '') : ''), a[1].naam + (a[1].tijd ? ' ' + a[1].tijd.replace(/^0/, '') : '')]; if (a.length > 2) h.push('en nog ' + (a.length - 2)); }
  else if (a.length) { p = a[0].plaat; h = [a[0].naam]; if (a[0].tijd) h.push(klokwoord(a[0].tijd)); if (a[0].mee) h.push(a[0].mee); if (h.length < 2) h.push('vandaag'); }
  else if (zakdagNu()) { p = ''; h = ['Vandaag', 'zakgeld!', geld(teKrijgen(k))]; }
  else return '';
  r = k.kleur === 'blauw' ? 1.5 : -1.5;
  return '<div class="briefje" style="transform:rotate(' + r + 'deg)">' + (p ? plaat(p, 68) : munt(68)) + '<div>' + h.map(function (x, i) { return i ? '<span>' + esc(x) + '</span>' : '<b>' + esc(x) + '</b>'; }).join('') + '</div></div>';
}

function munt(m) { return '<svg class="pl" width="' + m + '" height="' + m + '" viewBox="0 0 68 68"><circle cx="34" cy="34" r="31" fill="#fff"/><circle cx="34" cy="34" r="25" fill="#FFC933" stroke="#C77D00" stroke-width="4"/><text x="34" y="46" text-anchor="middle" font-size="33" font-weight="800" fill="#6B3E00">€</text></svg>'; }

/* ---- ochtend: tanden poetsen ---- */
var POETS = 120000, DELEN = ['Binnenkant', 'Buitenkant', 'Bovenkant'];
function poetsStand(id) {
  var p = B.poets[id], d = nu().dag;
  if (!p || p.dag !== d || (p.stand === 'klaar' && ms() - p.op > 45 * 6e4) || (p.stand === 'pauze' && ms() - p.op > 5 * 6e4)) p = B.poets[id] = { dag: d, stand: 'wacht', rest: POETS, deel: 0 };
  return p;
}
function poets(k) {
  var c = KL[k.kleur], p = poetsStand(k.id), t;
  if (p.stand === 'wacht') t = '<b class="pk">Tanden poetsen</b><span class="startknop" style="background:' + c.diep + '">Start 2 minuten</span>';
  else if (p.stand === 'klaar') t = '<b class="pg">Klaar!</b><span class="pd">Mooi schoon</span>';
  else t = '<b class="pt" data-poetst="' + k.id + '"></b><b class="pd" data-poetsd="' + k.id + '"></b>';
  return '<button class="poets" data-doe="poets" data-kind="' + k.id + '" aria-label="Tanden poetsen, ' + esc(k.naam) + '"><span class="ring"><svg width="194" height="194" viewBox="0 0 194 194"><circle cx="97" cy="97" r="83" fill="none" stroke="#fff" stroke-width="22"/><circle cx="97" cy="97" r="83" fill="none" stroke="' + (p.stand === 'klaar' ? '#0E8A45' : c.ring) + '" stroke-width="22" stroke-dasharray="' + (p.stand === 'klaar' ? '522 522' : '0 522') + '" data-poetsr="' + k.id + '" transform="rotate(-90 97 97)"/><g stroke="' + c.wand + '" stroke-width="7"><path d="M97 1V27"/><path d="M97 1V27" transform="rotate(120 97 97)"/><path d="M97 1V27" transform="rotate(240 97 97)"/></g></svg>' + plaat('tandenborstel', 116, 'position:absolute;left:39px;top:39px') + (p.stand === 'klaar' ? vink_(72, 'right:-4px;top:-4px', B.nieuw['p' + k.id]) : '') + '</span><span class="pr">' + t + '</span></button>';
}
function tikPoets(id) {
  var p = poetsStand(id), t = ms();
  if (p.stand === 'wacht' || p.stand === 'klaar') { p = B.poets[id] = { dag: nu().dag, stand: 'bezig', rest: POETS, eind: t + POETS, deel: 0 }; kling.start(); }
  else if (p.stand === 'bezig') { p.rest = Math.max(0, p.eind - t); p.stand = 'pauze'; p.op = t; }
  else { p.stand = 'bezig'; p.eind = t + p.rest; }
  tekenBord(true);
}
function loopPoets() {
  var klaar = false, bezig = false;
  Object.keys(B.poets).forEach(function (id) {
    var p = B.poets[id];
    if (p.stand !== 'bezig' && p.stand !== 'pauze') return;
    if (p.stand === 'bezig') {
      p.rest = Math.max(0, p.eind - ms()); bezig = true;
      var d = Math.min(2, Math.floor((POETS - p.rest) / (POETS / 3)));
      if (d > p.deel) { p.deel = d; if (p.rest > 0) kling.wissel(); }
      if (p.rest <= 0) { p.stand = 'klaar'; p.op = B.gepoetst = ms(); B.nieuw['p' + id] = 1; kling.klaar(); vuurwerk(+id); klaar = true; return; }
    }
    var s = Math.ceil(p.rest / 1000), a = document.querySelector('[data-poetst="' + id + '"]'), b = document.querySelector('[data-poetsd="' + id + '"]'), r = document.querySelector('[data-poetsr="' + id + '"]');
    if (a) { var x = Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); if (a.textContent !== x) a.textContent = x; }
    if (b) { var y = p.stand === 'pauze' ? 'Pauze. Tik erop.' : DELEN[p.deel]; if (b.textContent !== y) { b.textContent = y; b.style.fontSize = p.stand === 'pauze' ? '36px' : ''; } }
    if (r) r.setAttribute('stroke-dasharray', ((POETS - p.rest) / POETS * 521.5).toFixed(1) + ' 522');
  });
  if (klaar) { tekenBord(true); B.nieuw = {}; B.rust = Date.now() + 700; }
  return bezig;
}

/* ---- middag: klusjes en de zakgeldpot ---- */
function verdeel(st) {
  var beide = st.klusjes.filter(function (c) { return c.kind == null; }), sam = [], kam = [], eig = {}, ids = st.kinderen.map(function (k) { return k.id; });
  ids.forEach(function (id) { eig[id] = st.klusjes.filter(function (c) { return c.kind === id; }); });
  beide.forEach(function (c) { (KAMERPLAAT[c.plaat] ? kam : sam).push(c); });
  var vol = function () { return Math.max.apply(null, ids.map(function (id) { return eig[id].length; })) + kam.length; };
  while (sam.length < 2 && kam.length && vol() > 3) sam.push(kam.pop());
  while (sam.length > 2 && vol() < 3) kam.push(sam.pop());
  var uit = { samen: sam, kamer: {} };
  if (sam.length > 2) uit.samen = voorop(sam, function (c) { return c.klaar.length < ids.length; }).slice(0, 2);
  ids.forEach(function (id) {
    var l = kam.concat(eig[id]).sort(function (a, b) { return a.id - b.id; });
    uit.kamer[id] = l.length > 3 ? voorop(l, function (c) { return c.klaar.indexOf(id) < 0; }).slice(0, 3) : l;
  });
  uit.later = function (id) { return st.klusjes.filter(function (c) { return (c.kind == null || c.kind === id) && c.klaar.indexOf(id) < 0 && uit.samen.indexOf(c) < 0 && uit.kamer[id].indexOf(c) < 0; }).length; };
  return uit;
}
function voorop(l, f) { return l.filter(f).concat(l.filter(function (x) { return !f(x); })); }
function klusKnop(c, k, breed) {
  var kl = c.klaar.indexOf(k.id) >= 0, p = breed ? 138 : 112;
  return '<button class="klus" data-doe="klus" data-klus="' + c.id + '" data-kind="' + k.id + '" aria-pressed="' + kl + '" style="width:' + (breed ? 190 : 134) + 'px;font-size:' + (breed ? 28 : 23) + 'px">' + plaat(c.plaat, p) + '<span class="kn">' + esc(c.naam) + '</span>' + (kl && c.elke_week ? lint(breed ? 22 : 15.5, 'left:0;right:0;top:' + (breed ? 100 : 81) + 'px') : '') + (kl ? vink_(breed ? 70 : 60, 'right:0;top:-8px', B.nieuw[c.id + '-' + k.id]) : kaartje(c.cent, breed ? 28 : 24, 'right:0;top:' + (breed ? -4 : -8) + 'px')) + '</button>';
}
var SOORT = [[100, 25, 3], [50, 17, 4], [20, 15, 4], [10, 13, 5], [5, 11, 6]];
function wissel(c) { var u = {}; SOORT.forEach(function (s) { u[s[0]] = Math.floor(c / s[0]); c -= u[s[0]] * s[0]; }); return u; }
function pot(st, k) {
  var c = KL[k.kleur], z = zakdagNu(), kan = z || k.open > 0, mijn = st.klusjes.filter(function (x) { return x.kind == null || x.kind === k.id; }), vol = {}, leeg = {}, rest = k.extra + (z ? k.open || 0 : 0);
  SOORT.forEach(function (s) { vol[s[0]] = 0; leeg[s[0]] = 0; });
  var tel = function (naar, b) { var w = wissel(b); SOORT.forEach(function (s) { naar[s[0]] += w[s[0]]; }); };
  tel(vol, k.basis);
  mijn.forEach(function (x) { if (x.klaar.indexOf(k.id) >= 0) { tel(vol, x.cent); rest -= x.cent; } else tel(leeg, x.cent); });
  if (rest > 0) tel(vol, rest);
  var rijen, hoog, was = B.munten[k.id] || vol, stapel = function (met) {
    rijen = []; hoog = 0;
    SOORT.forEach(function (s) {
      var m = [], i;
      for (i = 0; i < vol[s[0]]; i++) m.push(i >= was[s[0]] ? 2 : 1);
      for (i = 0; met && i < leeg[s[0]]; i++) m.push(0);
      while (m.length) { rijen.push([s, m.splice(0, s[2])]); hoog += s[1] * 2 + 3; }
    });
  };
  stapel(true); if (hoog > 175) stapel(false);
  B.munten[k.id] = vol;
  var f = Math.min(1, 136 / hoog), y = 288, g = rijen.map(function (r) {
    var s = r[0], R = s[1] * f, stap = R * 2 + 4 * f, h = ''; y -= R;
    r[1].forEach(function (a, i) {
      var x = 92 + (i - (r[1].length - 1) / 2) * stap, fs = s[0] === 100 ? R * 1.5 : R * 1.06;
      h += a ? '<g' + (a === 2 ? ' class="valt"' : '') + '><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (R - 1.5).toFixed(1) + '" fill="#FFC933" stroke="#C77D00" stroke-width="' + (4 * f).toFixed(1) + '"/><text x="' + x.toFixed(1) + '" y="' + (y + fs * .37).toFixed(1) + '" font-size="' + fs.toFixed(1) + '">' + (s[0] === 100 ? 1 : s[0]) + '</text></g>'
        : '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (R - 1.5).toFixed(1) + '" fill="none" stroke="#8A5600" stroke-width="3" stroke-dasharray="7 6"/>';
    });
    y -= R + 3 * f; return h;
  }).join('');
  var t = geld(potGeld(k)), rand = z ? '#FFC933' : '#fff';
  var h = '<svg class="pot" width="184" height="306" viewBox="0 0 184 306" role="img" aria-label="' + t + '"><rect x="34" y="2" width="116" height="28" rx="9" fill="' + (z ? rand : c.diep) + '"/><rect x="7" y="34" width="170" height="268" rx="40" fill="#fff" fill-opacity="' + (z ? '.85' : '.66') + '" stroke="' + rand + '" stroke-width="' + (z ? 9 : 7) + '"/><g font-weight="800" text-anchor="middle" fill="#6B3E00">' + g + '</g><text x="92" y="88" text-anchor="middle" font-size="' + (t.length > 6 ? 41 : 50) + '" font-weight="800" fill="' + c.diep + '">' + t + '</text><g text-anchor="middle" font-size="25" fill="' + c.diep + '"><text x="92" y="116">krijg je</text><text x="92" y="141"' + (z ? ' font-weight="800"' : '') + '>' + (z ? 'vandaag!' : dagnaam(zakdag())) + '</text></g></svg>';
  return kan ? '<button class="potknop' + (z ? ' wiebel' : '') + '" data-doe="pot" aria-label="Zakgeld van ' + esc(k.naam) + '">' + h + '</button>' : h;
}
function middagKamer(st, k, v) {
  var l = v.kamer[k.id], b = l.length < 3;
  var h = l.length ? '<div class="klusrij" style="left:' + (b ? 14 : 6) + 'px;top:' + (b ? 100 : 112) + 'px">' + l.map(function (c) { return klusKnop(c, k, b); }).join('') + '</div>' : '<div class="geenklus">Geen klusjes<br>in je kamer</div>';
  return h + pot(st, k);
}
function strook(st, k, v) {
  var t = nu(), a = afsprakenOp(t.dag, k.id).filter(function (x) { return !x.tijd || x.tijd > t.tijd; })[0], j = wordtVandaag(k, t.dag), n = v.later(k.id);
  if (j) return 'Hoera, je bent vandaag ' + j + '!';
  if (a) return (a.tijd ? 'Straks: ' : 'Vandaag: ') + a.naam + (a.tijd ? ', ' + klokwoord(a.tijd) : '');
  if (zakdagNu()) return 'Geld gekregen? Tik op de pot!';
  if (k.open) return 'Je krijgt nog ' + geld(k.open) + ' zakgeld';
  var mijn = st.klusjes.filter(function (x) { return x.kind == null || x.kind === k.id; });
  if (mijn.length && mijn.every(function (x) { return x.klaar.indexOf(k.id) >= 0; })) return 'Alles klaar, goed gedaan!';
  return n ? 'Hierna nog ' + n + (n === 1 ? ' klusje' : ' klusjes') : 'Elk klusje telt 1 keer per week';
}

/* ---- beneden ---- */
function keuken(boven, e, n) {
  return '<section class="vak keuken" aria-label="Avondeten" style="color:' + (n ? '#E6CF95' : '#553200') + ';background:' + (n ? '#453612' : '#FFEBB0') + '"><div class="vloer" style="background:' + (n ? '#2E2309' : '#E0A33A') + '"></div><svg class="tafel" width="400" height="276" viewBox="0 0 400 276"><path d="M206 214V252M372 214V252" stroke="' + (n ? '#5B3413' : '#8A4B16') + '" stroke-width="14"/><rect x="182" y="202" width="212" height="18" rx="6" fill="' + (n ? '#6E4119' : '#A85F21') + '"/></svg>'
    + plaat(e ? e.plaat : 'bord', 150, 'position:absolute;left:236px;top:65px' + (n ? ';filter:brightness(.7)' : '')) + '<div class="eten"><span>' + boven + '</span><b data-pas="150">' + esc(e ? e.tekst : 'Nog een verrassing') + '</b></div></section>';
}
function gang(kop, a, b, p, n, smal) {
  var x = 0, h = smal ? plaat(p[0], 130, 'position:absolute;right:8px;bottom:36px') : p.map(function (q, i) { var w = i ? 108 : 190, s = plaat(q, w, 'position:absolute;right:' + (p.length === 1 ? 70 : 16 + (p.length - 1 - i) * 98 + (i ? 0 : 6)) + 'px;top:' + (i ? 60 : 50) + 'px' + (n ? ';filter:brightness(.72)' : '')); x++; return s; }).join('');
  return '<section class="vak gang" aria-label="Weer" style="left:' + (smal === 2 ? 852 : 424) + 'px;width:' + (smal ? 416 : 844) + 'px;color:' + (n ? '#EFD58A' : '#553200') + ';background:' + (n ? '#54400B' : '#FFC933') + '"><div class="vloer" style="background:' + (n ? '#382A05' : '#DB8F0A') + '"></div>'
    + (smal ? '' : '<svg class="kapstok" width="352" height="60" viewBox="0 0 352 60"><rect width="352" height="26" rx="8" fill="' + (n ? '#6E4119' : '#A85F21') + '"/><g fill="' + (n ? '#4A2A0C' : '#7A3F0F') + '"><circle cx="86" cy="32" r="10"/><circle cx="210" cy="32" r="10"/><circle cx="300" cy="32" r="10"/></g></svg>')
    + '<div class="jas' + (smal ? ' smal' : '') + '"' + (smal ? '' : ' style="width:' + (p.length > 2 ? 405 : p.length > 1 ? 495 : 540) + 'px"') + '><b>' + kop + '</b><span>' + a + (b ? '<br>' + b : '') + '</span></div>' + h + '</section>';
}
function jasVandaag(smal) {
  var t = nu(), w = weerTussen(t.dag, t.uur, Math.max(t.uur + 1, 17)), a;
  if (!w) return gang('Welke jas?', 'Kijk even naar buiten.', '', ['raam'], false, smal);
  a = jasAdvies(w, W.nu.c > 48); return gang(a.kop, a.a, a.b, a.p, false, smal);
}
function jasMorgen(d, wanneer) {
  var w = weerTussen(d, 8, 17), a;
  if (!w) return gang('Slaap lekker', 'Tot morgen!', '', ['ster'], true);
  a = jasAdvies(w); return gang(wanneer + ' ' + (w.sneeuw ? 'sneeuw' : w.regen ? 'regen' : w.zon ? 'zon' : 'droog'), 'Het wordt ' + w.warmst + ' graden.', a.n ? 'Hang je ' + a.n + ' vast klaar.' : 'Je hebt geen jas nodig.', [w.sneeuw ? 'sneeuw' : w.regen ? 'paraplu' : w.zon ? 'zon' : 'jas'], true);
}
function samenVak(c, st, plek) {
  var t = !!TUINPLAAT[c.plaat], kl = t ? ['#1E4711', '#CFEFA9', '#4F9E35'] : ['#553200', '#FFC933', '#DB8F0A'];
  if (plek === 2 && !t) kl = ['#553200', '#FFDD7A', '#DB8F0A'];
  return '<section class="vak samen" aria-label="' + esc(c.naam) + '" style="left:' + (plek === 2 ? 852 : 424) + 'px;color:' + kl[0] + ';background:' + kl[1] + '"><div class="vloer" style="background:' + kl[2] + '"></div>'
    + (t ? '<svg class="gras" width="416" height="44" viewBox="0 0 416 44"><path d="M0 14Q104 0 208 12T416 8V44H0Z" fill="#4F9E35"/><path d="M206 30q10-14 22-6q-6 14-22 6Z" fill="#E8792B"/><path d="M262 34q14-8 20 4q-12 8-20-4Z" fill="#D9412B"/><path d="M330 28q12-12 22-2q-8 12-22 2Z" fill="#E8A32B"/><path d="M150 36q10-10 20 0q-10 8-20 0Z" fill="#E8A32B"/></svg>' : '')
    + plaat(c.plaat, 158, 'position:absolute;left:4px;top:76px') + kaartje(c.cent, 28, 'left:62px;top:62px') + '<b class="titel" data-pas="38">' + esc(c.naam) + '</b><span class="wie">' + (st.kinderen.every(function (k) { return c.klaar.indexOf(k.id) >= 0; }) ? (c.elke_week ? groot(weerOp()) : 'Goed gedaan!') : 'Wie is klaar?') + '</span><div class="wieknoppen">'
    + st.kinderen.map(function (k) { var a = c.klaar.indexOf(k.id) >= 0; return '<button class="wieknop" data-doe="klus" data-klus="' + c.id + '" data-kind="' + k.id + '" aria-pressed="' + a + '" aria-label="' + esc(k.naam) + ' is klaar" style="background:' + KL[k.kleur].wand + ';color:' + KL[k.kleur].diep + '">' + esc(k.naam) + (a ? vink_(50, 'right:-18px;top:-24px', B.nieuw[c.id + '-' + k.id]) : '') + '</button>'; }).join('') + '</div></section>';
}

/* ---- avond ---- */
function avondKamer(k, d, m) {
  var a = afsprakenOp(m, k.id)[0], n = nachtjes(k, d), r = [], jm = wordtVandaag(k, m), w = m === d ? 'Straks' : 'Morgen';
  if (jm) r.push(w + ' word je ' + jm + '!');
  else {
    if (a) r.push(w + ': ' + a.naam + (a.tijd ? ', ' + klokwoord(a.tijd) : ''));
    if (m === zakdag()) r.push(w + ' krijg je zakgeld!');
    else if (n && n.n > 1 && n.n <= 60) r.push('Nog ' + n.n + ' nachtjes slapen,', 'dan word je ' + n.jaar + '!');
  }
  if (!r.length) r.push('Tot morgen!');
  return plaat('bed', 178, 'position:absolute;left:26px;top:130px;filter:brightness(.72)') + '<div class="slaap" style="top:' + (r.length > 2 ? 112 : 134) + 'px"><b>Welterusten</b>' + r.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>';
}

/* ---- alles samen ---- */
function zet(id, h) { if (B.html[id] !== h) { B.html[id] = h; el(id).innerHTML = h; return true; } return false; }
function tekenBord(nuMeteen) {
  if (!S) return;
  var vast = S.rol !== 'ouder'; beeld(vast);
  if (nuMeteen !== true && Date.now() < B.rust) { clearTimeout(B.klok); B.klok = setTimeout(tekenBord, B.rust - Date.now() + 20); return; }
  if (!el('huis')) {
    el('app').innerHTML = '<div id="huis"><div id="dak"></div><div id="muur"></div><div id="kamers"></div><div id="onder"></div><div id="laag"></div><div id="vuur"></div></div>';
    B.html = {}; pasBord();
  }
  var deel = B.deel = deelNu(), n = deel === 'avond', t = nu(), st = metRij(S), d = t.dag, laat = n && !B.kijk && (t.tijd >= '21:30' || t.tijd < S.tijden.ochtend_van);
  document.body.className = 'opbord ' + (n ? 'nacht' : 'dag') + (laat ? ' laat' : '') + (vast ? ' vast' : '');
  zet('dak', tekenDak(deel));
  var mo = t.tijd < '12:00' ? d : plusDagen(d, 1), ks = st.kinderen.slice(0, 2), v = deel === 'middag' ? verdeel(st) : null, onder;
  if (zet('kamers', ks.map(function (k, i) { return kamer(k, i, deel, deel === 'ochtend' ? briefje(k, d) + poets(k) : n ? avondKamer(k, d, mo) : middagKamer(st, k, v), v ? strook(st, k, v) : ''); }).join(''))) pasTekst(el('kamers'));
  if (n) onder = keuken(mo === d ? 'Vanavond' : 'Morgen', st.eten[mo], true) + jasMorgen(mo, mo === d ? 'Straks' : 'Morgen');
  else {
    onder = keuken('Vanavond', st.eten[d], false);
    if (deel === 'ochtend' || !v.samen.length) onder += jasVandaag();
    else onder += samenVak(v.samen[0], st, 1) + (v.samen[1] ? samenVak(v.samen[1], st, 2) : jasVandaag(2));
  }
  if (zet('onder', onder)) pasTekst(el('onder'));
  zet('laag', vraagVak(st));
  loopPoets(); helder(n, laat);
}
function vraagVak(st) {
  var q = B.vraag, k = function (w, doe, t) { return '<button class="' + w + '" data-doe="' + doe + '">' + t + '</button>'; };
  if (!q) return '';
  if (q.zakgeld) return '<div class="vraag"><b>Zakgeld gekregen?</b><span>' + (q.mis ? 'Geen internet. Probeer het zo nog eens.' : st.kinderen.map(function (x) { return esc(x.naam) + ' ' + geld(teKrijgen(x)); }).join(' en ')) + '</span><div>' + k('zacht', 'laat', 'Nog niet') + k('groen', 'gekregen', 'Ja, gekregen!') + '</div></div>';
  return '<div class="vraag"><b>' + esc(q.naam) + '</b><span>Toch niet klaar, ' + esc(q.wie) + '?</span><div>' + k('zacht', 'terug', 'Haal het vinkje weg') + k('groen', 'laat', 'Laat staan') + '</div></div>';
}
function vraag(q, sec) { B.vraag = q; clearTimeout(B.vraagKlok); B.vraagKlok = setTimeout(function () { B.vraag = null; tekenBord(true); }, sec * 1000); tekenBord(true); }
/* eerst de vinkjes versturen die nog wachten, want die horen nog bij het zakgeld van vandaag */
function gekregen() {
  B.vraag = null; tekenBord(true);
  stuurRij().then(function () { if (rij.length) throw 0; return roep('betaald', {}); }).then(function (s) { zetStaat(s); kling.alles(); vuurwerk(); tekenBord(true); }, function () { vraag({ zakgeld: true, mis: true }, 20); });
}
/* lange woorden kleiner maken tot ze passen */
function pasTekst(h) {
  Array.prototype.forEach.call(h.querySelectorAll('[data-pas]'), function (x) {
    /* een lang woord als pannenkoeken krijgt de hele breedte */
    var v = x.parentNode.parentNode; if (v.classList.contains('keuken')) { x.style.fontSize = '40px'; if (x.scrollWidth > x.clientWidth + 1) { v.classList.add('breed'); x.style.whiteSpace = 'nowrap'; } x.style.fontSize = ''; }
    var max = +x.getAttribute('data-pas'), g = parseFloat(getComputedStyle(x).fontSize);
    while (g > 22 && (x.scrollWidth > x.clientWidth + 1 || x.offsetHeight > max)) { g -= 1; if (g < 30 && x.style.whiteSpace) { x.style.whiteSpace = ''; g = 33; max = 68; } x.style.fontSize = g + 'px'; }
  });
  Array.prototype.forEach.call(h.querySelectorAll('.kn'), function (x) { var g = parseFloat(getComputedStyle(x).fontSize); while (g > 18 && (x.scrollWidth > x.clientWidth + 1 || x.offsetHeight > g * 2.3)) { g -= 1; x.style.fontSize = g + 'px'; } if (x.scrollWidth > x.clientWidth + 1) x.style.wordBreak = 'break-all'; });
}
/* clientWidth is de echte maat van het scherm. innerWidth niet: die groeit op een mobiel scherm mee met de tekening van 1280 breed */
function pasBord() {
  var h = el('huis'); if (!h) return;
  var d = document.documentElement, b = d.clientWidth, j = d.clientHeight, f = Math.min(b / 1280, j / 800);
  if (f > 0) h.style.transform = 'translate(' + ((b - 1280 * f) / 2).toFixed(1) + 'px,' + ((j - 800 * f) / 2).toFixed(1) + 'px) scale(' + f.toFixed(4) + ')';
}
/* op de tablet staat het beeld vast, op een telefoon mag je vergroten */
function beeld(vast) {
  var m = document.querySelector('meta[name=viewport]'), c = 'width=device-width, initial-scale=1' + (vast ? ', minimum-scale=1, maximum-scale=1, user-scalable=no' : '') + ', viewport-fit=cover';
  if (m && m.getAttribute('content') !== c) m.setAttribute('content', c);
}
var laatstHelder = '';
function helder(n, laat) { var s = laat ? 5 : n ? 40 : 200; if (window.fully && laatstHelder !== s) { laatstHelder = s; try { window.fully.setScreenBrightness(s); } catch (e) { /* alleen met de Plus versie */ } } }
function vuurwerk(id) {
  var v = el('vuur'), ks = S.kinderen, i = ks[1] && ks[1].id === id ? 1 : 0, br = id ? 570 : 1200, kl = ['#FFC933', '#E2338A', '#69BFFF', '#0E8A45', '#fff', '#5B3DB0'], h = '';
  for (var n = 0; n < (id ? 34 : 60); n++) h += '<i style="left:' + (i ? 660 : 30) + 'px;margin-left:' + Math.round(Math.random() * br) + 'px;background:' + kl[n % 6] + ';animation-delay:' + (Math.random() * .7).toFixed(2) + 's"></i>';
  v.innerHTML = h; clearTimeout(B.vuur); B.vuur = setTimeout(function () { v.innerHTML = ''; }, 3400);
}
function tikKlus(id, kind) {
  var st = metRij(S), c = st.klusjes.filter(function (x) { return x.id === id; })[0], k = st.kinderen.filter(function (x) { return x.id === kind; })[0];
  if (!c || !k) return;
  if (c.klaar.indexOf(kind) >= 0) {
    vraag({ klus: id, kind: kind, naam: c.naam, wie: k.naam }, 8); return;
  }
  var over = st.klusjes.filter(function (x) { return (x.kind == null || x.kind === kind) && x.klaar.indexOf(kind) < 0; }).length;
  B.nieuw[id + '-' + kind] = 1;
  if (over === 1) { kling.alles(); vuurwerk(kind); } else kling.munt();
  vink(id, kind, true).then(function () { tekenBord(); });
  tekenBord(true); B.nieuw = {}; B.rust = Date.now() + 950;
}
function bordTik(doe, x) {
  B.aan = ms();
  if (doe === 'verder') { B.kijk = VERDER[deelNu()]; B.vraag = null; tekenBord(true); }
  if (doe === 'poets') tikPoets(+x.getAttribute('data-kind'));
  if (doe === 'klus') tikKlus(+x.getAttribute('data-klus'), +x.getAttribute('data-kind'));
  if (doe === 'laat') { B.vraag = null; tekenBord(true); }
  if (doe === 'pot') vraag({ zakgeld: true }, 20);
  if (doe === 'gekregen') gekregen();
  if (doe === 'terug' && B.vraag) { var q = B.vraag; B.vraag = null; vink(q.klus, q.kind, false).then(function () { tekenBord(); }); tekenBord(true); }
}
function poetsBezig() { return Object.keys(B.poets).some(function (i) { return B.poets[i].stand === 'bezig'; }); }
/* na 2 minuten niks doen vanzelf terug naar het goede deel van de dag */
function bordHartslag() {
  var m = nu().dag + nu().tijd, terug = B.kijk && !poetsBezig() && ms() - B.aan > 12e4;
  if (terug) B.kijk = null;
  pasBord();
  if (terug || m !== B.minuut) { B.minuut = m; tekenBord(); }
}
