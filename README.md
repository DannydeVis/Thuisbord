# Thuisbord

Een bord voor aan de muur, op een oude tablet: klusjes met zakgeld, tandenpoetstimer, het weer met de juiste jas, wat we eten en wat er vandaag is. Papa en mama vullen alles in op hun telefoon.

De pagina staat op GitHub Pages en vraagt om een geheime code. In deze map staan geen namen, codes of gegevens van ons gezin, die staan alleen in de database.

## Ook in deze map

- `recepten/`: een receptenboek met weekplanning voor twee, op [/recepten/](https://dannydevis.github.io/Thuisbord/recepten/). Vinkjes lopen gelijk op beide telefoons.
- `sport/`: een work-out app, op [/sport/](https://dannydevis.github.io/Thuisbord/sport/).

Ook deze apps zijn leeg en vragen om een geheime code. Recepten, planning en trainingen staan alleen in de database (eigen schema `thuisapps`).

## Mappen

- `index.html`, `sw.js`, `versie.json`: de gebouwde pagina. Niet met de hand aanpassen.
- `bron/`: de losse bestanden. Bouwen met `node bron/bouw.mjs`.
- `bron/plaatjes.svg` en `bron/platen.js`: de plaatjes, in welk groepje ze staan en bij welke woorden ze horen.
- `bron/apps/`: het deel dat `recepten/` en `sport/` samen gebruiken. Bouwen met `node bron/apps/bouw.mjs`. De database staat in `bron/apps/database.sql`, alles gaat via `public.thuisapps`.
- `bron/apps/melding/`: de server die een melding stuurt als je rust erop zit, ook als je telefoon op slot is (Supabase Edge Function `thuis-melding`, database in `bron/apps/melding.sql`).
- `bron/database.sql`: de database (Supabase, eigen schema `thuisbord`). Alles gaat via de functie `public.thuisbord`.

Het bord en de apps kijken elke 10 minuten of er een nieuwe versie is en laden die zelf.

## Met dank aan

- Plaatjes: Fluent Emoji van Microsoft (MIT, zie `bron/PLAATJES-LICENTIE.txt`), aangevuld met eigen tekeningen in dezelfde stijl
- Letters van de apps: Figtree, Gabarito en Barlow (OFL, zie `bron/apps/letters/LICENTIE.txt`)
- Letters: Grandstander van Tyler Finck (OFL, zie `bron/letters/LICENTIE.txt`)
- Weer: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)
