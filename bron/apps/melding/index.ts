// Stuurt een melding als je rust erop zit. Een telefoon op slot zet de app stil, dus dat kan de app zelf niet.
// De app zegt: "over 90 seconden, deze tekst". Deze server wacht en stuurt de melding dan naar Apple.
// De inhoud is versleuteld voor jouw telefoon (RFC 8291). De app stuurt de geheime code mee, de database kijkt of die klopt.
const HIER = Deno.env.get('SUPABASE_URL') ?? '';
const SITE = 'https://dannydevis.github.io', APP = SITE + '/Thuisbord/sport/';
const GEHEIM = (() => { try { return Object.values(JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}'))[0] as string; } catch { return ''; } })() || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
const MAG = /^https:\/\/([a-z0-9-]+\.)*(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)\//;
const KOP = { 'Access-Control-Allow-Origin': SITE, 'Access-Control-Allow-Headers': 'apikey, content-type', 'Access-Control-Allow-Methods': 'POST', 'Vary': 'Origin' };
type Rij = Record<string, any>;
type Bytes = Uint8Array<ArrayBuffer>;

const antwoord = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...KOP, 'Content-Type': 'application/json' } });
const slaap = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const bytes = (s: string): Bytes => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const tekst = (s: string) => new TextEncoder().encode(s) as Bytes;
const plak = (...d: Bytes[]): Bytes => { const u = new Uint8Array(d.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of d) { u.set(x, i); i += x.length; } return u; };

async function db(code: string, doe: string, data: Rij = {}): Promise<any> {
  const r = await fetch(HIER + '/rest/v1/rpc/thuismelding', { method: 'POST', headers: { apikey: GEHEIM, ...(GEHEIM.startsWith('sb_') ? {} : { Authorization: 'Bearer ' + GEHEIM }), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_code: code, p_doe: doe, p_data: data }) });
  const t = await r.text(), j = t ? JSON.parse(t) : null;
  if (!r.ok) throw Object.assign(new Error(j?.message ?? 'database ' + r.status), { status: r.status === 403 && j?.code === 'PT403' ? 403 : r.status === 400 ? 400 : 502 });
  return j;
}

/* ---- het sleutelpaar van deze server, een keer gemaakt en daarna bewaard ---- */
let paar: Rij | null = null;
async function sleutelpaar(): Promise<Rij> {
  if (paar) return paar;
  let p = await db('', 'sleutelpaar');
  if (!p) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
    p = await db('', 'sleutelpaar', { openbaar: b64(await crypto.subtle.exportKey('raw', k.publicKey)), geheim: await crypto.subtle.exportKey('jwk', k.privateKey) });
  }
  return paar = p;
}
async function bewijs(endpoint: string) {
  const p = await sleutelpaar(), k = await crypto.subtle.importKey('jwk', p.geheim, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const t = b64(tekst(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))) + '.' + b64(tekst(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: APP })));
  return `vapid t=${t}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, tekst(t)))}, k=${p.openbaar}`;
}

/* ---- versleutelen voor een telefoon: RFC 8291 met aes128gcm ---- */
async function hkdf(zout: Bytes, van: Bytes, info: Bytes, n: number) {
  const k = await crypto.subtle.importKey('raw', van, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: zout, info }, k, n * 8));
}
async function versleutel(t: Rij, inhoud: string) {
  const hun = bytes(t.p256dh), ec = { name: 'ECDH', namedCurve: 'P-256' };
  const ons = await crypto.subtle.generateKey(ec, true, ['deriveBits']) as CryptoKeyPair, onsRuw = new Uint8Array(await crypto.subtle.exportKey('raw', ons.publicKey));
  const samen = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', hun, ec, false, []) }, ons.privateKey, 256));
  const ikm = await hkdf(bytes(t.auth), samen, plak(tekst('WebPush: info\0'), hun, onsRuw), 32), zout = crypto.getRandomValues(new Uint8Array(16));
  const cek = await crypto.subtle.importKey('raw', await hkdf(zout, ikm, tekst('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const dicht = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: await hkdf(zout, ikm, tekst('Content-Encoding: nonce\0'), 12) }, cek, plak(tekst(inhoud), new Uint8Array([2]))));
  return plak(zout, new Uint8Array([0, 0, 16, 0, onsRuw.length]), onsRuw, dicht);
}
async function stuur(code: string, t: Rij, m: Rij) {
  // Dit formaat toont een iPhone vanaf iOS 18.4 zelf, ook als de app niet wakker wordt. Oudere toestellen doen het via sw-extra.js.
  const inhoud = JSON.stringify({ web_push: 8030, notification: { title: m.titel, body: m.tekst, tag: 'rust-' + m.id, lang: 'nl', silent: false, navigate: APP + (/^#[\w-]*$/.test(m.adres) ? m.adres : '') } });
  try {
    const r = await fetch(t.endpoint, { method: 'POST', headers: { Authorization: await bewijs(t.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '60', Urgency: 'high' }, body: await versleutel(t, inhoud) });
    const uit = await r.text();
    if (r.status === 404 || r.status === 410 || /BadWebPushToken|VapidPkHashMismatch/.test(uit)) await db(code, 'uit', { endpoint: t.endpoint }); // app verwijderd
    if (!r.ok) console.error('melding niet aangekomen', r.status, new URL(t.endpoint).host, uit.slice(0, 200));
    return r.status;
  } catch (e) { console.error('melding mislukt', String(e)); return 0; }
}

/* ---- wachten tot het tijd is. Deze server mag maar kort blijven draaien, dus na 40 seconden geeft hij het stokje door aan zichzelf ---- */
async function bewaak(code: string, id: string, over: number, ronde: number): Promise<void> {
  const tot = Date.now() + 40000;
  try {
    for (;;) {
      if (Date.now() + over > tot) {
        await slaap(tot - Date.now()); if (ronde > 24) return;
        const r = await fetch(HIER + '/functions/v1/thuis-melding', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code, doe: 'verder', id, ronde: ronde + 1 }) });
        if (!r.ok) console.error('doorgeven mislukt', r.status); await r.body?.cancel(); return;
      }
      await slaap(over);
      const m = await db(code, 'haal', { id });
      if (!m) return; // er is al verder getraind, of een andere wachter was eerder
      if (m.over) { over = m.over; continue; } // er is tijd bij gekomen
      await Promise.all(m.toestellen.map((t: Rij) => stuur(code, t, { ...m, id }))); return;
    }
  } catch (e) { console.error('wachten mislukt', String(e)); }
}

Deno.serve(async (vraag: Request) => {
  if (vraag.method === 'OPTIONS') return new Response(null, { status: 204, headers: KOP });
  if (vraag.method !== 'POST') return antwoord({ fout: 'Hier is niks te zien.' }, 405);
  try {
    const v = await vraag.json().catch(() => ({})) as Rij, code = String(v.code ?? ''), id = String(v.id ?? '').slice(0, 40);
    if (v.doe === 'sleutel') return antwoord({ sleutel: (await sleutelpaar()).openbaar });
    if (v.doe === 'heb') return antwoord(await db(code, 'heb'));
    if (v.doe === 'aan' || v.doe === 'uit') {
      const a = { endpoint: String(v.abo?.endpoint ?? ''), p256dh: String(v.abo?.keys?.p256dh ?? ''), auth: String(v.abo?.keys?.auth ?? '') };
      if (!MAG.test(a.endpoint) || (v.doe === 'aan' && (bytes(a.p256dh).length !== 65 || bytes(a.auth).length !== 16))) return antwoord({ fout: 'Dit toestel kan geen meldingen krijgen.' }, 400);
      return antwoord(await db(code, v.doe, a));
    }
    if (v.doe === 'rust' && id) {
      const over = Math.min(Math.max(Number(v.over) || 0, 0), 900000);
      const r = await db(code, 'rust', { id, over, titel: String(v.titel ?? ''), tekst: String(v.tekst ?? ''), adres: String(v.adres ?? '') });
      EdgeRuntime.waitUntil(bewaak(code, id, over, 0)); return antwoord(r);
    }
    if (v.doe === 'verder' && id) {
      const m = await db(code, 'haal', { id });
      if (m?.over) EdgeRuntime.waitUntil(bewaak(code, id, m.over, Number(v.ronde) || 1)); else if (m) EdgeRuntime.waitUntil(Promise.all(m.toestellen.map((t: Rij) => stuur(code, t, { ...m, id }))));
      return antwoord({ ok: true });
    }
    if (v.doe === 'weg' && id) return antwoord(await db(code, 'weg', { id }));
    return antwoord({ fout: 'Dit kent de meldserver niet.' }, 400);
  } catch (e) { const s = (e as Rij).status ?? 500; if (s >= 500) console.error(String(e)); return antwoord({ fout: s === 403 ? 'Deze code klopt niet.' : 'Er ging iets mis.' }, s); }
});
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void };
