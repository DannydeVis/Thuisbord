/* Opstarten, bijhouden en vernieuwen. */
function rol() { return S && S.rol === 'ouder' && !O.open ? 'ouder' : 'bord'; }
function teken() { if (!S) return codeBlad(); if (rol() === 'ouder') { if (O.blad === 'lijst') tekenOuder(); } else tekenBord(); }
function codeBlad(t) {
  document.body.className = 'opouder opcode'; B.html = {};
  el('app').innerHTML = '<main>' + kop('Thuisbord') + '<form class="blad" id="codeform" autocomplete="off"><label>Vul de code in<input name="code" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"></label><p class="fout" role="alert">' + esc(t || '') + '</p><button class="groot groen">Open het bord</button></form></main>';
}
function begin(c) {
  code = c; bewaar('code', c);
  return roep('lees', {}).then(function (s) { zetStaat(s); teken(); haalWeer().then(function (v) { if (v) teken(); }); }, function (f) {
    if (f.soort === 'dicht') { S = null; bewaar('staat', null); bewaar('code', ''); code = ''; codeBlad('Deze code klopt niet. Kijk hem nog eens na.'); }
    else if (!S) codeBlad('Geen verbinding met internet. Probeer het zo nog eens.');
    else teken();
  });
}
var volgende = 0;
function hartslag() {
  if (!code || !S) return;
  if (rol() === 'bord') { kijkScherm(); bordHartslag(); }
  if (Date.now() < volgende || document.hidden) return;
  var t = nu().tijd, slaapt = rol() === 'bord' && (t >= '21:30' || t < S.tijden.ochtend_van);
  volgende = Date.now() + (slaapt ? 12e4 : 1e4);
  stuurRij().then(haal).then(function (v) { if (v) teken(); }, function (f) { volgende = Date.now() + 2e4; if (f.soort === 'dicht') begin(code); });
  haalWeer().then(function (v) { if (v) teken(); });
}
/* staat er een nieuwe versie online, dan laadt het bord die zelf als er niemand mee bezig is */
function kijkVersie() {
  if (TEST && !TEST.versie) return;
  fetch('versie.json?' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
    var l = lees('herladen') || {};
    if (!j.v || j.v === INST.versie || (l.v === j.v && Date.now() - l.op < 9e5)) return;
    if (poetsBezig() || ms() - B.aan < 6e4 || O.blad !== 'lijst') return;
    bewaar('herladen', { v: j.v, op: Date.now() }); location.reload();
  }).catch(function () { /* later weer */ });
}
function wakker() { try { if (navigator.wakeLock && rol() === 'bord' && !document.hidden) navigator.wakeLock.request('screen').catch(function () {}); } catch (e) { /* niet op elk apparaat */ } }

document.addEventListener('click', function (e) {
  var x = e.target.closest ? e.target.closest('[data-doe],[data-o]') : null; wekGeluid();
  if (!x) { B.aan = ms(); return; }
  if (x.hasAttribute('data-doe')) bordTik(x.getAttribute('data-doe'), x); else ouderTik(x.getAttribute('data-o'), x);
});
document.addEventListener('input', function (e) { if (rol() === 'ouder' && S) ouderTyp(e.target); });
document.addEventListener('focusout', function (e) { if (e.target.name === 'geld') e.target.value = geld(centen(e.target.value)); });
document.addEventListener('submit', function (e) {
  e.preventDefault();
  if (e.target.id === 'codeform') { var c = normCode(e.target.elements.code.value); if (c.length < 8) { codeBlad('Een code heeft minstens 8 tekens.'); return; } begin(c); return; }
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  ouderKlaar();
});
window.addEventListener('popstate', function () {
  if (O.stilTerug) { O.stilTerug = false; return; }
  if (O.open) { O.open = false; B.kijk = null; el('app').innerHTML = ''; B.html = {}; opLijst(); return; }
  if (O.blad !== 'lijst') opLijst();
});
window.addEventListener('resize', pasBord);
window.addEventListener('online', function () { volgende = 0; hartslag(); });
document.addEventListener('visibilitychange', function () { if (!document.hidden) { volgende = 0; hartslag(); wakker(); kijkVersie(); } });
window.addEventListener('hashchange', function () { var c = normCode(location.hash); if (c.length >= 8 && c !== code) { S = null; begin(c); } });

/* tekst wordt passend gemaakt op de echte letters: zodra die geladen zijn opnieuw tekenen */
if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('600 20px Bord'), document.fonts.load('800 20px Bord')]).then(function () { if (S) { B.html = {}; teken(); } }, function () { /* dan met gewone letters */ });

(function () {
  try { history.scrollRestoration = 'manual'; } catch (e) { /* dan zoals de browser het doet */ }
  var c = normCode(location.hash);
  if (c.length < 8) c = lees('code') || '';
  if (!c) { codeBlad(); return; }
  if (c === lees('code')) { S = lees('staat'); }
  if (S) { code = c; teken(); } else el('app').innerHTML = '<p class="wacht">Even laden...</p>';
  begin(c); wakker();
})();
setInterval(loopPoets, 200);
setInterval(hartslag, 1000);
setInterval(kijkVersie, 6e5);
if ('serviceWorker' in navigator && !TEST && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () { /* dan zonder */ });
