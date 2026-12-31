/* Gedeeld deel van de apps voor thuis: code, verbinding, opslag, beginscherm en nieuwe versies.
   Alles wat een app bewaart is een stuk met een pad, zoals week/2 of log/2027-01-01_benen.
   Het staat meteen op het toestel en gaat daarna naar de database. Zonder internet wacht het tot later. */
const THUIS = (() => {
  const TEST = window.THUIS_TEST || null, APP = '%%APP%%', NAAM = '%%NAAM%%', VERSIE = '%%VERSIE%%', TEMPO = %%TEMPO%%;
  const API = TEST?.url || 'https://etifamdwqxjfaeaordlr.supabase.co/rest/v1/rpc/thuisapps', SLEUTEL = 'sb_publishable_t_6rQ-vNF0WcC9IOCBspEQ_R9harLx3';
  const lees = (k) => { try { return JSON.parse(localStorage.getItem('thuis-' + k)); } catch { return null; } };
  const bewaar = (k, x) => { try { if (x == null) localStorage.removeItem('thuis-' + k); else localStorage.setItem('thuis-' + k, JSON.stringify(x)); } catch { /* vol of dicht: dan alleen in het geheugen */ } };
  const el = (i) => document.getElementById(i), veilig = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const los = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  // Zelfde inhoud, ook als de velden in een andere volgorde staan.
  const gelijk = (a, b) => a === b || (!!a && !!b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every((k) => k in b && gelijk(a[k], b[k])));

  const docs = {}; // altijd hetzelfde object, zodat een app het kan vasthouden
  let app = {}, code = '', S = { v: 0, wie: '', apps: [] }, wacht = {}, bezig = false, open = false, volgende = 0, mis = 0, wekker;
  const meld = (f, ...a) => { try { app[f]?.(...a); } catch (e) { console.error(e); } }; // een fout in het tekenen mag het bewaren niet stoppen
  const slaOp = () => { bewaar(APP, { c: code, v: S.v, wie: S.wie, apps: S.apps, docs }); bewaar(APP + '-wacht', Object.keys(wacht).length ? { c: code, w: wacht } : null); };

  const vul = (x) => { for (const p in docs) if (!x || !(p in x)) delete docs[p]; Object.assign(docs, x); };

  /* ---- verbinding ---- */
  function roep(doe, data) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000), fout = (soort, m) => Object.assign(new Error(m || soort), { soort });
    return fetch(API, { method: 'POST', cache: 'no-store', signal: stop.signal, headers: { apikey: SLEUTEL, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: code, p_app: APP, p_doe: doe, p_data: data }) })
      .then(async (r) => { const x = await r.text(); let j = null; try { j = x ? JSON.parse(x) : null; } catch { /* geen json */ }
        if (r.ok) return j;
        // Alleen een weigering van onze eigen database telt. Al het andere is een storing, dan blijft alles bewaard en komt er een nieuwe poging.
        throw fout({ PT403: 'dicht', PT400: 'fout' }[j?.code] || 'net', j?.message);
      }, () => { throw fout('net'); }).finally(() => clearTimeout(t));
  }
  // Voegt samen wat er nieuw is. Wat hier nog op verzending wacht gaat voor.
  function neem(r) {
    if (!r) return;
    const nieuw = new Set();
    for (const [p, x] of Object.entries(r.stukken)) { if (p in wacht) continue; if (x == null) { if (p in docs) { nieuw.add(p); delete docs[p]; } } else if (!gelijk(docs[p], x)) { nieuw.add(p); docs[p] = x; } }
    if (r.alles) for (const p of Object.keys(docs)) if (!(p in r.stukken) && !(p in wacht)) { nieuw.add(p); delete docs[p]; }
    S = { v: r.v, wie: r.wie, apps: r.apps };
    return nieuw;
  }
  let enkel = false; // na een weigering gaan de stukken een voor een, dan valt alleen het foute stuk af
  async function gelijkmaken() {
    if (bezig || !code) return;
    bezig = true; clearTimeout(wekker); volgende = Date.now() + TEMPO;
    const mee = Object.entries(wacht).slice(0, enkel ? 1 : 100), mijn = code;
    try {
      const r = await roep(mee.length ? 'zet' : 'lees', { sinds: S.v, ...(mee.length ? { stukken: Object.fromEntries(mee.map(([p, x]) => [p, x || null])) } : {}) });
      if (mijn !== code) { bezig = false; return; }
      for (const [p, x] of mee) if (wacht[p] === x) delete wacht[p];
      const nieuw = neem(r); mis = 0; if (r || mee.length) slaOp();
      if (!Object.keys(wacht).length) enkel = false;
      if (!open) begin(); else if (nieuw?.size) meld('nieuw', nieuw);
    } catch (f) {
      if (mijn !== code) { bezig = false; return; }
      if (f.soort === 'dicht') { bezig = false; return dicht(); }
      if (f.soort === 'fout' && mee.length) { if (mee.length > 1) enkel = true; else { delete wacht[mee[0][0]]; slaOp(); } }
      else { mis++; volgende = Date.now() + Math.min(30, 4 * mis) * 1000; if (!open && S.v < 1 && !el('codevak')) codeBlad('Geen verbinding met internet. Probeer het zo nog eens.', code); }
    }
    bezig = false; meld('stand');
    if (Object.keys(wacht).length && !mis) gelijkmaken();
  }
  function zet(pad, x) {
    x = x ? JSON.parse(JSON.stringify(x)) : 0;
    if (x) docs[pad] = x; else delete docs[pad];
    wacht[pad] = x; slaOp(); meld('stand');
    clearTimeout(wekker); wekker = setTimeout(gelijkmaken, 250);
  }

  /* ---- de code ---- */
  const poort = (html) => { let p = el('poort'); if (!p) { p = document.createElement('div'); p.id = 'poort'; document.body.append(p); } p.innerHTML = '<div>' + html + '</div>'; p.scrollTop = 0; document.documentElement.classList.add('poort'); return p; };
  const poortWeg = () => { el('poort')?.remove(); document.documentElement.classList.remove('poort'); };
  const merk = `<img src="icoon.png" width="88" height="88" alt="">`;
  function codeBlad(fout, was) {
    poort(`${merk}<h1>${veilig(NAAM)}</h1><form id="codeform" autocomplete="off"><label for="codevak">Vul je code in</label><input id="codevak" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" value="${veilig(was)}"><p class="pfout" role="alert">${veilig(fout)}</p><button>Openen</button></form>`)
      .querySelector('form').onsubmit = (e) => { e.preventDefault(); const c = el('codevak').value.toLowerCase().replace(/^.*#code=/, '').replace(/&.*$/, '').replace(/[^a-z0-9]/g, ''); if (c.length < 8) return codeBlad('Een code heeft minstens 8 tekens.', el('codevak').value); el('codevak').blur(); ga(c); };
  }
  function dicht() { const raad = geraden; bewaar(APP, null); if (!raad) bewaar('code', null); code = ''; open = false; wacht = {}; S = { v: 0, wie: '', apps: [] }; vul(); codeBlad(raad ? '' : 'Deze code klopt niet. Kijk hem nog eens na.'); }
  function begin() {
    const z = el('scherm'); if (z && navigator.standalone === false) { z.innerHTML = `<a href="#code=${code}">Zet deze app op je beginscherm</a>`; z.hidden = false; }
    navigator.serviceWorker?.ready.then((r) => r.active?.postMessage('plaatjes')).catch(() => { /* geeft niet */ });
    open = true; if (!uitleg) poortWeg(); bewaar('code', code); geraden = false; meld('klaar'); }
  let geraden = false, uitleg = false;
  function ga(c, gok) {
    code = c; geraden = !!gok; open = false; mis = 0; enkel = false;
    const b = lees(APP), w = lees(APP + '-wacht'); wacht = w?.c === c ? w.w : {};
    const oud = b?.c === c && b.v > 0; S = oud ? { v: b.v, wie: b.wie, apps: b.apps } : { v: 0, wie: '', apps: [] }; vul(oud ? b.docs : null); for (const p in wacht) if (wacht[p]) docs[p] = wacht[p]; else delete docs[p];
    if (S.v) begin(); else if (!uitleg) poort(`${merk}<h1>${veilig(NAAM)}</h1><p>Even laden.</p>`);
    bezig = false; gelijkmaken();
  }

  /* ---- op het beginscherm: een pagina kan dat niet zelf, dus hier staat hoe het moet ---- */
  const deel = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8 7l4-4 4 4M7 10.500H5.500A1.500 1.500 0 0 0 4 12v7.500A1.500 1.500 0 0 0 5.500 21h13a1.500 1.500 0 0 0 1.500-1.500V12a1.500 1.500 0 0 0-1.500-1.500H17"/></svg>';
  function opScherm(c) {
    uitleg = true; try { document.cookie = `thuiscode=${c}; path=/Thuisbord/; max-age=3600; secure; samesite=strict`; } catch { /* dan met de hand */ }
    const p = poort(`${merk}<h1>Zet ${veilig(NAAM)} op je beginscherm</h1><p>Dan opent het als een gewone app.</p><ol><li><span>Tik op het deelknopje ${deel}. Zie je dat niet? Tik dan eerst op de drie puntjes.</span></li><li><span>Kies <b>Zet op beginscherm</b>. Soms moet je daarvoor naar beneden vegen.</span></li><li><span>Tik op <b>Voeg toe</b> en open de app met het nieuwe icoon.</span></li></ol><button type="button" id="verder">Eerst even kijken</button><details><summary>Vraagt de app om een code?</summary><p>Plak dan deze: <b class="pcode">${veilig(c)}</b></p><button type="button" id="codekopie">Kopieer de code</button></details>`);
    p.querySelector('#verder').onclick = () => { uitleg = false; history.replaceState(null, '', location.pathname + '#'); if (open) { poortWeg(); meld('route', ''); } else poort(`${merk}<h1>${veilig(NAAM)}</h1><p>Even laden.</p>`); };
    p.querySelector('#codekopie').onclick = async (e) => { try { await navigator.clipboard.writeText(c); e.target.textContent = 'Gekopieerd'; } catch { e.target.textContent = 'Houd je vinger op de code om hem te kopiëren'; } };
  }
  const koek = () => { const c = /(?:^|; )thuiscode=([a-z0-9]+)/.exec(document.cookie)?.[1]; if (c && los()) document.cookie = 'thuiscode=; path=/Thuisbord/; max-age=0; secure; samesite=strict'; return c; };
  // Een link met #code=... opent de app. Met &naar=... gaat hij meteen naar een onderdeel.
  function link() {
    const h = /^#code=([a-z0-9]{8,40})(?:&naar=([\w@-]*))?$/i.exec(location.hash); if (!h) return false;
    const c = h[1].toLowerCase(), uit = navigator.standalone === false && h[2] == null;
    uitleg = false; if (uit) opScherm(c); else history.replaceState(null, '', location.pathname + '#' + (h[2] || ''));
    if (c === code && open) { if (!uit) { poortWeg(); meld('route', h[2] || ''); } } else ga(c);
    return true;
  }
  const route = () => { const h = location.hash.slice(1); return h.startsWith('code=') ? '' : h; };

  const typt = () => { const a = document.activeElement; return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && a.type !== 'checkbox')); };
  /* ---- nieuwe versie: de app laadt zichzelf opnieuw als je er niet mee bezig bent ---- */
  function versie() {
    if (TEST && !TEST.versie) return;
    fetch('versie.json?' + Date.now(), { cache: 'no-store' }).then((r) => r.json()).then((j) => {
      const l = lees(APP + '-herladen') || {};
      if (!j.v || j.v === VERSIE || (l.v === j.v && Date.now() - l.op < 9e5) || app.druk?.() || Object.keys(wacht).length || typt()) return;
      bewaar(APP + '-herladen', { v: j.v, op: Date.now() }); location.reload();
    }).catch(() => { /* later weer */ });
  }
  function start(a) {
    app = a;
    addEventListener('hashchange', () => { if (!link() && open) meld('route', route()); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { mis = 0; gelijkmaken(); versie(); } });
    addEventListener('pageshow', () => { mis = 0; gelijkmaken(); });
    addEventListener('online', () => { mis = 0; gelijkmaken(); });
    addEventListener('storage', (e) => { if (e.key === 'thuis-' + APP && code && !bezig) { const b = lees(APP); if (b?.c === code && b.v >= S.v) { const oud = { ...docs }; S = { v: b.v, wie: b.wie, apps: b.apps }; vul(b.docs); const n = new Set([...Object.keys(oud), ...Object.keys(docs)].filter((p) => !gelijk(oud[p], docs[p]))); if (n.size && open) meld('nieuw', n); } } });
    setInterval(() => { if (!document.hidden && code && Date.now() >= volgende) gelijkmaken(); }, 1000);
    setInterval(() => { if (!document.hidden) versie(); }, 6e5);
    if ('serviceWorker' in navigator && (TEST ? TEST.sw : location.protocol === 'https:')) navigator.serviceWorker.register('sw.js').catch(() => { /* dan zonder */ });
    if (link()) return;
    const c = lees('code') || koek(), bord = (() => { try { return JSON.parse(localStorage.getItem('tb-code')); } catch { return null; } })();
    if (c) ga(c); else if (typeof bord === 'string' && bord.length > 12) ga(bord, true); else codeBlad();
  }
  return { start, zet, route, veilig, gelijkmaken, TEST, docs, get wie() { return S.wie; }, get apps() { return S.apps; }, get wachten() { return Object.keys(wacht).length; }, get verbonden() { return mis < 2; }, get code() { return code; }, roep };
})();
