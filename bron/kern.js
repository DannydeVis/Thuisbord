/* Thuisbord, gedeeld deel: verbinding, tijd, geluid en hulpjes. */
var TEST = window.THUISBORD_TEST || null;
var INST = {
  url: (TEST && TEST.url) || 'https://etifamdwqxjfaeaordlr.supabase.co/rest/v1/rpc/thuisbord',
  sleutel: 'sb_publishable_t_6rQ-vNF0WcC9IOCBspEQ_R9harLx3',
  weer: (TEST && TEST.weer) || 'https://api.open-meteo.com/v1/forecast',
  versie: '%%VERSIE%%'
};
var code = '', S = null, laatstGelukt = 0;

function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function geld(c) { return '€ ' + (c / 100).toFixed(2).replace('.', ','); }
function lees(k) { try { return JSON.parse(localStorage.getItem('tb-' + k)); } catch (e) { return null; } }
function bewaar(k, v) { try { localStorage.setItem('tb-' + k, JSON.stringify(v)); } catch (e) { /* vol of geblokkeerd: dan maar niet */ } }
function normCode(t) { return String(t || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function el(id) { return document.getElementById(id); }

/* ---- tijd, altijd die van Nederland ---- */
var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
var FMT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });
function ms() { return TEST && TEST.nu ? TEST.nu() : Date.now(); }
function nu() {
  var p = {}; FMT.formatToParts(new Date(ms())).forEach(function (x) { p[x.type] = x.value; });
  var u = p.hour === '24' ? '00' : p.hour;
  return { dag: p.year + '-' + p.month + '-' + p.day, tijd: u + ':' + p.minute, uur: +u, min: +p.minute };
}
function plusDagen(d, n) { var x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); }
function weekdag(d) { return new Date(d + 'T12:00:00Z').getUTCDay(); }
function groot(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
function dagnaam(d) { return DAGEN[weekdag(d)]; }
function datum(d) { return +d.slice(8) + ' ' + MAANDEN[+d.slice(5, 7) - 1]; }
function dagenTussen(a, b) { return Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5); }
/* 08:15 wordt "kwart over 8", zoals kinderen het leren */
function klokwoord(t) {
  var u = +t.slice(0, 2), m = +t.slice(3), h = u % 12 || 12, v = (u + 1) % 12 || 12;
  var w = { 0: h + ' uur', 5: '5 over ' + h, 10: '10 over ' + h, 15: 'kwart over ' + h, 20: '10 voor half ' + v, 25: '5 voor half ' + v, 30: 'half ' + v, 35: '5 over half ' + v, 40: '10 over half ' + v, 45: 'kwart voor ' + v, 50: '10 voor ' + v, 55: '5 voor ' + v };
  return w[m] || u + ':' + t.slice(3);
}
function afsprakenOp(d, kind) {
  return (S.afspraken || []).filter(function (a) {
    return (a.kind == null || a.kind === kind) && (a.datum === d || (a.elke_week && a.datum <= d && weekdag(a.datum) === weekdag(d)));
  }).sort(function (a, b) { return (a.tijd || '').localeCompare(b.tijd || ''); });
}
/* leeftijd die iemand op dag d wordt, alleen op de verjaardag zelf */
function wordtVandaag(k, d) { return k.geboren && k.geboren.slice(5) === d.slice(5) ? +d.slice(0, 4) - +k.geboren.slice(0, 4) : 0; }
function nachtjes(k, d) {
  if (!k.geboren) return null;
  var j = +d.slice(0, 4), v = j + k.geboren.slice(4); if (v < d) v = ++j + k.geboren.slice(4);
  return { n: dagenTussen(d, v), jaar: j - +k.geboren.slice(0, 4) };
}

/* ---- verbinding ---- */
/* Staat het scherm echt aan, dan tekent het elk beeld opnieuw. Het bord vertelt dat mee als het gegevens ophaalt: zo is in het logboek te zien of de tablet 's avonds uitgaat. */
var beeldOp = 0, beeldVraag = false;
function kijkScherm() { if (beeldVraag || !window.requestAnimationFrame) return; beeldVraag = true; requestAnimationFrame(function () { beeldVraag = false; beeldOp = Date.now(); }); }
function roep(doe, data) {
  var ctl = window.AbortController ? new AbortController() : null;
  var t = setTimeout(function () { if (ctl) ctl.abort(); }, 12000);
  return fetch(INST.url, {
    method: 'POST', cache: 'no-store', signal: ctl ? ctl.signal : undefined,
    headers: { apikey: INST.sleutel, 'Content-Type': 'application/json', 'X-Client-Info': 'thuisbord/' + INST.versie + (S && S.rol !== 'ouder' ? ' scherm-' + (Date.now() - beeldOp < 5e3 ? 'aan' : 'uit') : '') },
    body: JSON.stringify({ p_code: code, p_doe: doe, p_data: data || {} })
  }).then(function (r) {
    return r.text().then(function (x) {
      clearTimeout(t);
      var j = null; try { j = x ? JSON.parse(x) : null; } catch (e) { /* geen json */ }
      if (r.ok) { laatstGelukt = Date.now(); return j; }
      var f = new Error((j && j.message) || 'Er ging iets mis.');
      f.soort = r.status === 403 ? 'dicht' : r.status >= 400 && r.status < 500 && r.status !== 429 && r.status !== 408 ? 'fout' : 'net';
      throw f;
    });
  }, function () { clearTimeout(t); var f = new Error('Geen verbinding.'); f.soort = 'net'; throw f; });
}
function zetStaat(s) { if (s && s.kinderen) { S = s; bewaar('staat', s); } }
function haal() { return roep('lees', S ? { versie: S.versie } : {}).then(function (s) { if (s) zetStaat(s); return !!s; }); }

/* ---- vinkjes die nog verstuurd moeten worden, zodat afvinken ook zonder wifi werkt ---- */
var rij = lees('rij') || [], bezigMetRij = false;
function metRij(s) {
  if (!rij.length) return s;
  s = JSON.parse(JSON.stringify(s));
  rij.forEach(function (x) {
    var c = s.klusjes.filter(function (y) { return y.id === x.klusje; })[0], k = s.kinderen.filter(function (y) { return y.id === x.kind; })[0];
    if (!c || !k) return;
    var i = c.klaar.indexOf(k.id);
    if (x.aan && i < 0) { c.klaar.push(k.id); k.extra += c.cent; }
    if (!x.aan && i >= 0) { c.klaar.splice(i, 1); k.extra -= c.cent; }
  });
  return s;
}
/* Op woensdag krijgen ze zakgeld. De week heet naar de maandag die erin valt, dus dat is S.week + 2.
   Is het gegeven, dan telt de database meteen de volgende week en is het geen zakgelddag meer. */
function zakdag() { return plusDagen(S.week, 2); }
function zakdagNu() { return zakdag() === nu().dag; }
function teKrijgen(k) { return (k.open || 0) + (zakdagNu() ? k.basis + k.extra : 0); }
function potGeld(k) { return zakdagNu() ? teKrijgen(k) : k.basis + k.extra; }
function vink(klusje, kind, aan) { rij.push({ klusje: klusje, kind: kind, aan: aan }); bewaar('rij', rij); return stuurRij(); }
function stuurRij() {
  if (bezigMetRij || !rij.length) return Promise.resolve();
  bezigMetRij = true;
  return roep('klaar', rij[0]).then(function (s) { rij.shift(); bewaar('rij', rij); zetStaat(s); bezigMetRij = false; return stuurRij(); }, function (f) {
    bezigMetRij = false;
    if (f.soort === 'fout') { rij.shift(); bewaar('rij', rij); return stuurRij(); }
  });
}

/* ---- geluid ---- */
var ac = null;
function wekGeluid() { try { if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) { ac = null; } }
function noten(lijst, stap, hard, lang) {
  if (!ac) return;
  try {
    lijst.forEach(function (f, i) {
      if (!f) return;
      var o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + 0.03 + i * stap;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(hard, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + lang);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + lang + 0.05);
    });
    if (TEST) (TEST.geluid = TEST.geluid || []).push(lijst.length);
  } catch (e) { /* dan zonder geluid */ }
}
var kling = {
  munt: function () { noten([1047, 1568], 0.1, 0.5, 0.5); },
  alles: function () { noten([784, 1047, 1319, 1568, 1319, 1568], 0.12, 0.5, 0.6); },
  wissel: function () { noten([880], 0.1, 0.35, 0.45); },
  start: function () { noten([659, 880], 0.12, 0.35, 0.4); },
  klaar: function () { noten([523, 659, 784, 1047, 0, 784, 1047, 1319, 0, 1047, 1319, 1568], 0.17, 0.8, 0.8); }
};

/* ---- plaatjes: stickers met een witte rand ---- */
function heeftPlaat(n) { return !!el('s-' + n); }
function plaat(n, w, st) {
  if (!heeftPlaat(n)) n = 'ster';
  return '<svg class="pl" width="' + w + '" height="' + w + '" viewBox="-3 -3 38 38" aria-hidden="true"' + (st ? ' style="' + st + '"' : '') + '><use href="#s-' + n + '" stroke="#fff" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><use href="#s-' + n + '"/></svg>';
}
function raad(t, lijst, anders) {
  t = String(t).toLowerCase();
  for (var i = 0; i < lijst.length; i++) if (lijst[i][1].test(t)) return lijst[i][0];
  return anders;
}
var KLUSPLATEN = ['beer', 'boeken', 'bezem', 'blad', 'auto', 'fiets', 'schoen', 'plant', 'sokken', 'bord', 'speelgoed', 'bed', 'emmer', 'spons', 'prullenbak', 'raam', 'hond', 'mand'];
var KLUSWOORD = [['auto', /auto/], ['fiets', /fiets|step/], ['schoen', /schoen|laars|laarz/], ['raam', /ram(en)? |raam|ramen/], ['blad', /blad|blaad|tuin|hark/], ['plant', /plant|bloem|gieter/], ['hond', /hond|poes|kat|konijn|dier/], ['prullenbak', /vuilnis|prullen|afval|kliko|papier|flessen|glas/], ['mand', /\bwas\b|wasmand|vouwen/], ['sokken', /sok|kleren|kleding/], ['bord', /tafel|bord|bestek/], ['spons', /afwas|vaat|keuken/], ['emmer', /dweil|boenen|schrob|badkamer|wc/], ['boeken', /bureau|boek|huiswerk/], ['speelgoed', /speel|spel|lego|puzzel/], ['beer', /kamer|knuffel/], ['bed', /\bbed/]];
var ETENWOORD = [['pizza', /pizza/], ['taco', /taco|nacho/], ['pannenkoek', /pannenkoek|poffer/], ['wrap', /wrap|burrito|fajita/], ['pasta', /pasta|spaghetti|macaroni|lasagne|penne|tagliatelle|carbonara/], ['friet', /friet|patat|snack/], ['hamburger', /burger/], ['hotdog', /hot ?dog|knakworst|worstenbrood/], ['shoarma', /shoarma|kebab|gyros|d.ner|pita/], ['sushi', /sushi/], ['noedels', /noedel|ramen|\bmie\b|bami|pho/], ['rijst', /rijst|nasi|curry|chili|roti/], ['soep', /soep|stamppot|hutspot|boerenkool|stoof|zuurkool/], ['pan', /oven|paella|schotel|gourmet|fondue/], ['tosti', /tosti|sandwich/], ['ei', /\bei\b|eieren|omelet/], ['oliebol', /oliebol/], ['salade', /salade|sla\b/], ['vis', /vis|zalm|kibbeling|tonijn/], ['kip', /kip|sat./], ['vlees', /vlees|biefstuk|steak|gehakt|schnitzel|spare/], ['aardappel', /aardappel|krieltjes/], ['broccoli', /groente|broccoli/], ['brood', /brood|broodje/]];
var AFSPRAAKPLATEN = ['duikbril', 'turnen', 'dans', 'muziek', 'voetbal', 'schoen', 'ballon', 'taart', 'tand', 'schaar', 'school', 'tas', 'huis', 'film', 'boek', 'beer', 'vakantie', 'ster'];
var AFSPRAAKWOORD = [['duikbril', /zwem/], ['turnen', /turn/], ['dans', /dans|ballet/], ['muziek', /muziek|piano|gitaar|viool|zang/], ['voetbal', /voetbal|hockey|tennis|sport/], ['schoen', /gym/], ['taart', /verjaar|jarig/], ['ballon', /feest|partij|vrij|studiedag/], ['tand', /tandarts|ortho|beugel/], ['schaar', /kapper/], ['film', /film|bios/], ['boek', /bieb|bibliotheek|lees/], ['huis', /opa|oma|logeren|bso|opvang/], ['vakantie', /vakantie|strand/], ['tas', /reisje|uitje|excursie|kamp/], ['school', /school|toets/], ['beer', /spelen|speel/]];
