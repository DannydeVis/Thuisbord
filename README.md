# Thuisbord

Een bord voor aan de muur, op een oude tablet: klusjes met zakgeld, tandenpoetstimer, het weer met de juiste jas, wat we eten en wat er vandaag is. Papa en mama vullen alles in op hun telefoon.

De pagina staat op GitHub Pages en vraagt om een geheime code. In deze map staan geen namen, codes of gegevens van ons gezin, die staan alleen in de database.

## Mappen

- `index.html`, `sw.js`, `versie.json`: de gebouwde pagina. Niet met de hand aanpassen.
- `bron/`: de losse bestanden. Bouwen met `node bron/bouw.mjs`.
- `bron/database.sql`: de database (Supabase, eigen schema `thuisbord`). Alles gaat via de functie `public.thuisbord`.

Het bord kijkt elke 10 minuten of er een nieuwe versie is en laadt die zelf.

## Met dank aan

- Plaatjes: Fluent Emoji van Microsoft (MIT, zie `bron/PLAATJES-LICENTIE.txt`)
- Letters: Grandstander van Tyler Finck (OFL, zie `bron/letters/LICENTIE.txt`)
- Weer: [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0)
