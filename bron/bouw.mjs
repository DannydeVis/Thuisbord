// Bouwt index.html uit de losse bestanden. Gebruik: node bron/bouw.mjs
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
const hier = path.dirname(fileURLToPath(import.meta.url)), uit = path.join(hier, '..'), l = (f) => fs.readFileSync(path.join(hier, f), 'utf8');
const vul = (s, k, v) => s.split('%%' + k + '%%').join(v);
const letters = [600, 800].map((w) => `@font-face{font-family:Bord;font-weight:${w};font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync(path.join(hier, `letters/grandstander-${w}.woff2`)).toString('base64')}) format('woff2')}`).join('\n');
let script = ['kern.js', 'platen.js', 'weer.js', 'bord.js', 'ouder.js', 'start.js'].map(l).join('\n');
let html = vul(vul(l('sjabloon.html'), 'STIJL', vul(l('stijl.css'), 'LETTERS', letters).trim()), 'PLAATJES', l('plaatjes.svg').trim());
const versie = crypto.createHash('sha256').update(html + script + l('sw.js')).digest('hex').slice(0, 10);
html = html.split('%%SCRIPT%%').join(vul(script, 'VERSIE', versie).trim());
if (/%%[A-Z]+%%/.test(html)) throw new Error('nog een gat in de pagina');
fs.writeFileSync(path.join(uit, 'index.html'), html); fs.writeFileSync(path.join(uit, 'sw.js'), l('sw.js')); fs.writeFileSync(path.join(uit, 'versie.json'), JSON.stringify({ v: versie }) + '\n');
console.log('index.html', Math.round(html.length / 1024), 'kB, versie', versie);
