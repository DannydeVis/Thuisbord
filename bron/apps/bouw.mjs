// Bouwt de apps in recepten/ en sport/ uit de losse bestanden. Gebruik: node bron/apps/bouw.mjs
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const hier = path.dirname(fileURLToPath(import.meta.url)), bron = path.join(hier, '..'), uit = path.join(bron, '..'), l = (f) => fs.readFileSync(path.join(bron, f), 'utf8').trim();
const vul = (s, o) => Object.entries(o).reduce((t, [k, v]) => t.split('%%' + k + '%%').join(v), s), kort = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 10);
const letter = (f, naam, dikte) => `@font-face{font-family:${naam};font-weight:${dikte};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(hier, 'letters', f)).toString('base64')}) format('woff2')}`;
const APPS = [
  { map: 'recepten', APP: 'eten', NAAM: 'Receptenboek', KORT: 'Recepten', KLEUR: '#3a1840', TEMPO: 5000, klein: /-klein\.jpg$/, letters: [['figtree-latin-wght-normal.woff2', 'Figtree', '300 900'], ['gabarito-latin-wght-normal.woff2', 'Gabarito', '400 900']] },
  { map: 'sport', APP: 'sport', NAAM: 'Work-out', KORT: 'Work-out', KLEUR: '#c8161d', TEMPO: 20000, klein: /-[01]\.webp$/, letters: [['barlow-latin-400-normal.woff2', 'Barlow', 400], ['barlow-latin-500-normal.woff2', 'Barlow', 500], ['barlow-latin-600-normal.woff2', 'Barlow', 600], ['barlow-condensed-latin-600-normal.woff2', '"Barlow Condensed"', 600], ['barlow-condensed-latin-700-normal.woff2', '"Barlow Condensed"', 700]] },
];
for (const a of APPS.filter((x) => fs.existsSync(path.join(bron, x.map, 'app.js')))) {
  const doel = path.join(uit, a.map), extra = path.join(bron, a.map, 'sw-extra.js'), img = path.join(doel, 'img');
  const plaat = Object.fromEntries((fs.existsSync(img) ? fs.readdirSync(img).sort() : []).map((f) => ['img/' + f, kort(fs.readFileSync(path.join(img, f))).slice(0, 6)]));
  const stijl = [...a.letters.map((x) => letter(...x)), l(a.map + '/stijl.css'), l('apps/kern.css')].join('\n');
  let html = vul(l('apps/pagina.html'), { STIJL: stijl, INHOUD: l(a.map + '/pagina.html'), NAAM: a.NAAM, KORT: a.KORT, KLEUR: a.KLEUR });
  const script = vul(l('apps/kern.js') + '\n{\n' + l(a.map + '/app.js') + '\n}', { APP: a.APP, NAAM: a.NAAM, TEMPO: a.TEMPO });
  let sw = vul(l('apps/sw.js'), { APP: a.APP, KLEIN: String(a.klein), PLAAT: JSON.stringify(plaat), EXTRA: fs.existsSync(extra) ? l(a.map + '/sw-extra.js') : '' }).trim() + '\n';
  const VERSIE = kort(html + script + sw);
  html = html.split('%%SCRIPT%%').join(vul(script, { VERSIE })); sw = vul(sw, { VERSIE });
  if (/%%[A-Z]+%%/.test(html + sw)) throw new Error('nog een gat in ' + a.map + ': ' + (html + sw).match(/%%[A-Z]+%%/)[0]);
  const m = { name: a.NAAM, short_name: a.KORT, lang: 'nl', display: 'standalone', scope: '../', background_color: a.KLEUR, theme_color: a.KLEUR, icons: [{ src: 'icoon.png', sizes: '512x512', type: 'image/png', purpose: 'any' }] };
  fs.writeFileSync(path.join(doel, 'index.html'), html + '\n'); fs.writeFileSync(path.join(doel, 'sw.js'), sw); fs.writeFileSync(path.join(doel, 'manifest.json'), JSON.stringify(m, null, 1) + '\n'); fs.writeFileSync(path.join(doel, 'versie.json'), JSON.stringify({ v: VERSIE }) + '\n');
  console.log(a.map, Math.round(html.length / 1024), 'kB,', Object.keys(plaat).length, 'plaatjes, versie', VERSIE);
}
