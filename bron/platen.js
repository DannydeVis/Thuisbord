/* Welke plaatjes er te kiezen zijn en welk plaatje bij welke woorden hoort.
   Een plaatje erbij: zet het in plaatjes.svg als <g id="s-naam"> van 32 bij 32, en hieronder in een groepje.
   In een groepje staat steeds naam:woord eronder:tekst die hij invult als er nog niks staat (mag weg als die hetzelfde is). */
var PLATEN = {
  klusje: [
    ['Kamer', 'kamer:Kamer:Kamer opruimen|bed:Bed:Bed opmaken|speelgoed:Speelgoed:Speelgoed opruimen|bureau:Bureau:Bureau opruimen|kast:Kast:Kast opruimen|boeken:Boeken:Boeken opruimen|knutsel:Knutselen:Knutselspullen opruimen|beer:Knuffels:Knuffels opruimen'],
    ['Was en kleren', 'was:Vouwen:Was vouwen|waslijn:Ophangen:Was ophangen|mand:Wasmand:Vuile was in de mand|wasmachine:Machine:Was in de machine|sokken:Sokken:Sokken zoeken|schoen:Schoenen:Schoenen opruimen|kapstok:Kapstok:Jassen ophangen'],
    ['Keuken', 'bord:Tafel:Tafel dekken|vaatwasser:Vaatwasser:Vaatwasser uitruimen|afwas:Afwassen|kookpan:Koken:Helpen koken|trommel:Trommel:Broodtrommel legen|boodschappen:Inruimen:Boodschappen inruimen'],
    ['Schoonmaken', 'stofzuiger:Stofzuigen|bezem:Vegen|blik:Kruimels:Kruimels opvegen|dweil:Dweilen|doek:Stoffen:Stof afnemen|spons:Poetsen|emmer:Soppen|raam:Ramen:Ramen lappen|bad:Badkamer:Badkamer schoonmaken|wc:Wc:Wc schoonmaken|bank:Woonkamer:Woonkamer opruimen'],
    ['Buiten', 'hark:Harken:Blaadjes harken|blad:Tuin:Tuin opruimen|gieter:Water geven:Planten water geven|plant:Plantjes:Plantjes verzorgen|auto:Auto:Auto opruimen|fiets:Fiets:Fiets poetsen|sneeuwpop:Sneeuw:Sneeuw ruimen'],
    ['Weggooien', 'prullenbak:Prullenbak:Prullenbak legen|kliko:Kliko:Kliko buiten zetten|papier:Papier:Oud papier wegbrengen|flessen:Glas:Glas wegbrengen'],
    ['Dieren', 'hond:Hond:Hond uitlaten|poes:Poes:Poes verzorgen|konijn:Konijn:Konijn verzorgen'],
    ['Nog meer', 'handen:Helpen|hart:Iets liefs:Iets liefs doen|huiswerk:Huiswerk:Huiswerk maken|tas:Tas:Tas uitpakken|koffer:Koffer:Koffer inpakken|gereedschap:Klussen:Helpen klussen|kerstboom:Kerstboom:Kerstboom opruimen|tandenborstel:Tanden:Tanden poetsen']
  ],
  eten: [
    ['Wraps, pizza en brood', 'wrap:Wraps|taco:Taco\u2019s|pizza:Pizza|shoarma:Shoarma|tosti:Tosti\u2019s|brood:Brood:Broodjes|quiche:Quiche|wafel:Wafels'],
    ['Pasta, rijst en mie', 'pasta:Pasta|lasagne:Lasagne|rijst:Rijst|curry:Curry|noedels:Mie:Mie|sushi:Sushi'],
    ['Aardappels, vlees en groente', 'avg:Gewone pot:Aardappels, vlees en groente|stamppot:Stamppot|aardappel:Aardappel:Aardappels|broccoli:Groente|kip:Kip|ballen:Ballen:Gehaktballen|sate:Sat\u00e9|vlees:Vlees|vis:Vis|ei:Ei:Eieren'],
    ['Soep, salade en oven', 'soep:Soep|salade:Salade|pan:Oven:Ovenschotel'],
    ['Makkelijk en feest', 'menu:Fastfood|hamburger:Burgers:Hamburgers|friet:Friet|hotdog:Hotdogs|pannenkoek:Pannenkoek:Pannenkoeken|afhaal:Afhalen|bbq:Barbecue|fondue:Fondue|oliebol:Oliebollen|ijs:IJsje|huis:Opa en oma:Bij opa en oma|bord:Uit eten']
  ],
  afspraak: [
    ['Sport', 'duikbril:Zwemmen|medaille:Diploma:Afzwemmen|turnen:Turnen|dans:Dansen|schoen:Gym|voetbal:Voetbal|hockey:Hockey|tennis:Tennis|basketbal:Basketbal|judo:Judo|paard:Paard:Paardrijden|schaats:Schaatsen'],
    ['School en les', 'school:School|huiswerk:Toets|tas:Schoolreis:Schoolreisje|camera:Foto:Schoolfoto|boek:Bieb:Naar de bieb|knutsel:Knutselen|muziek:Muziek:Muziekles|toneel:Toneel'],
    ['Feest', 'taart:Jarig|cadeau:Feestje:Kinderfeestje|ballon:Vrij:Vrij van school|kerstboom:Kerst|vuurwerk:Vuurwerk:Oud en nieuw|kroon:Koningsdag|hart:Hart:Moederdag|konijn:Pasen|pompoen:Halloween'],
    ['Op pad', 'huis:Opa en oma:Naar opa en oma|koffer:Logeren|film:Bioscoop|speeltuin:Speeltuin|leeuw:Dierentuin|achtbaan:Pretpark|dino:Museum|circus:Circus|bowlen:Bowlen|ijs:IJsje:IJsje eten|vakantie:Vakantie|tent:Kamperen|vliegtuig:Vliegen|trein:Trein:Met de trein'],
    ['Nog meer', 'beer:Spelen|tand:Tandarts|dokter:Dokter|schaar:Kapper|sneeuwpop:Sneeuw|ster:Iets anders']
  ]
};
/* het eerste rijtje dat past wint, dus het meest bijzondere woord staat bovenaan */
var WOORDEN = {
  klusje: [
    ['auto', /\bauto/], ['fiets', /fiets|\bstep\b/], ['hond', /\bhond(je|en)?\b|puppy/], ['poes', /\bpoes|\bkat(ten|je|tenbak)?\b|kitten/], ['konijn', /konijn|cavia|hamster/],
    ['kerstboom', /kerst/], ['tandenborstel', /\btand/], ['vaatwasser', /vaatwas|afwasmachine|\bvaat/], ['wasmachine', /wasmachine|machine (aan|leeg|vol)|\bwas\b.*machine|droger/], ['afwas', /afwas|afdrog|pannen\b/],
    ['waslijn', /\bwas\b.*(ophang|hangen)|waslijn|wasrek/], ['mand', /wasmand|vuile was|\bwas\b.*(mand|beneden|boven|brengen)/], ['sokken', /\bsok/], ['was', /\bwas(goed|je)?\b|vouwen|strijk/],
    ['stofzuiger', /zuigen|stofzuig/], ['blik', /kruimel|stoffer|\bblik\b/], ['dweil', /dweil|\bmop/], ['doek', /stof\b|stoffen|doekje/], ['raam', /\braam|\bramen|spiegel/],
    ['wc', /\bwc\b|toilet/], ['bad', /badkamer|douche|\bbad\b|wastafel/], ['hark', /hark|blaad|blader/], ['kliko', /kliko|container|vuilnis|\bgft\b|\bpmd\b|plastic/], ['prullenbak', /prullen|afval|vuilbak/],
    ['papier', /papier|karton|\bdoos|dozen|krant|zolder|schuur|berging/], ['flessen', /glasbak|\bglas\b|fles|statiegeld|potjes/], ['trommel', /trommel|beker|lunch|brood smeren/], ['boodschappen', /boodschap|winkel/],
    ['huiswerk', /huiswerk|oefen|sommen|rekenen|spelling|topo/], ['bord', /\btafel|\bbord|bestek|servies/], ['kookpan', /kook|koken|eten maken|bakken|snijden/],
    ['gieter', /gieter|water geven/], ['plant', /plant|bloem/], ['blad', /tuin|onkruid|gras|balkon/], ['sneeuwpop', /sneeuw/], ['kapstok', /\bjas|kapstok|\bgang\b|\bhal\b/], ['schoen', /schoen|laars|laarz/],
    ['koffer', /koffer|logeertas/], ['tas', /tas\b|tassen/], ['bureau', /bureau/], ['knutsel', /knutsel|verf|stift|potlo|kleurspul|tekenspul/], ['kast', /kast|\bla(de|des|tje|tjes)?\b|kleren|kleding/], ['boeken', /boek|lezen/],
    ['speelgoed', /speel|\bspel|lego|puzzel|poppen|barbie/], ['beer', /knuffel/], ['bed', /\bbed(den|je|jes|dengoed)?\b|dekbed/], ['bank', /woonkamer|huiskamer|\bbank\b|beneden/], ['kamer', /kamer/],
    ['gereedschap', /kluss|gereedschap|repar|schilder|timmer/], ['bezem', /veeg|vegen|bezem/], ['spons', /keuken|aanrecht|poets/], ['emmer', /schoonma|boen|schrob|sop/], ['hart', /\blief|knuffel|complimentje/], ['handen', /help|samen/], ['speelgoed', /opruim/]
  ],
  eten: [
    ['menu', /mc ?d|mac ?d|\bmac$|burger ?king|fast ?food|happy ?meal/], ['kip', /\bkfc\b|nugget|vleugel|drumstick|kippen ?pot/], ['soep', /soep|bouillon/], ['pizza', /pizza|flammkuchen|calzone/], ['lasagne', /lasagn/],
    ['wafel', /wafel/], ['pannenkoek', /pannenk|poffer/], ['taco', /taco|nacho|quesadilla/], ['wrap', /wrap|burrito|fajita|enchilada|tortilla/], ['stamppot', /stamp|hutspot|boerenkool|zuurkool|andijvie|rookworst/],
    ['pasta', /pasta|\bmac\b.*cheese|spaghetti|macaroni|penne|tagliat|carbonara|gnocchi|ravioli|tortell|fusilli|pesto|bolognes/], ['bbq', /bbq|barbe/], ['fondue', /fondue|gourmet|raclette|steengril/], ['sate', /sat[e\u00e9]/], ['ballen', /gehaktbal|balletjes|\bballen\b|k.fte/],
    ['friet', /friet|patat|snack|frikandel|kroket|kapsalon/], ['hamburger', /burger/], ['hotdog', /hot ?dog|knakworst|worstenbrood|broodje worst/], ['shoarma', /shoarma|shawarma|kebab|gyros|d[o\u00f6]ner|d[u\u00fc]r[u\u00fc]m|\bpita|falafel/], ['sushi', /sushi|poke/],
    ['noedels', /noedel|noodle|ramen|\bmie\b|bami|\bpho\b|\bwok/], ['curry', /curry|chili|roti|tikka|teriyaki|korma|m[ae]ssala|masala|butter chicken/], ['afhaal', /chinees|afhaal|afhalen|bezorg|bestel|\bthais?\b/], ['rijst', /rijst|nasi|risotto/],
    ['quiche', /quiche|hartige taart/], ['salade', /salade|\bsla\b/], ['tosti', /tosti|sandwich/], ['oliebol', /oliebol|appelflap/], ['avg', /\bavg\b|stoof|hachee|draadjes|sudder|aardappel.*(vlees|groente)|vlees.*aardappel/], ['kip', /\bkip/], ['vis', /\bvis(sen|je|stick|sticks)?\b|zalm|kibbeling|tonijn|kabeljauw|garna|mossel/],
    ['vlees', /vlees|biefstuk|steak|schnitzel|spare|\brib|cordon|karbonade|entrecote|gehakt|worst/], ['ei', /\bei\b|eieren|eitje|omelet|uitsmijter/], ['pan', /oven|paella|schotel|hapjespan|kliekjes|restjes/], ['aardappel', /aardappel|krieltjes|puree|r[o\u00f6]sti/], ['broccoli', /groente|broccoli|bloemkool|spinazie|bonen|boontjes|spruit|asperge|wortel/],
    ['brood', /brood|croissant|bolletjes/], ['ijs', /\bijs/], ['huis', /\bopa\b|\boma\b/]
  ],
  afspraak: [
    ['medaille', /afzwem|diploma/], ['duikbril', /zwem/], ['turnen', /turn/], ['dans', /dans|ballet/], ['hockey', /hockey/], ['tennis', /tennis|padel/], ['basketbal', /basket/], ['voetbal', /voetbal/], ['judo', /judo|karate|taekwondo/], ['paard', /paard|pony|manege/],
    ['schaats', /schaats|ijsbaan/], ['bowlen', /bowl/], ['camera', /foto/], ['muziek', /muziek|piano|gitaar|viool|zang|koor/], ['toneel', /toneel|musical|theater|voorstelling|optred/], ['knutsel', /knutsel|schilder|teken/],
    ['film', /film|bios/], ['leeuw', /dierentuin|artis|blijdorp|burgers|safari/], ['achtbaan', /pretpark|attractie|efteling|walibi|toverland|kermis/], ['dino', /museum|naturalis/], ['circus', /circus/], ['speeltuin', /speeltuin|trampoline|binnenspeel/], ['tent', /kamp\b|kamperen|camping/],
    ['kerstboom', /kerst/], ['vuurwerk', /oud en nieuw|oudjaar|nieuwjaar|vuurwerk/], ['kroon', /koning/], ['pompoen', /halloween|maarten/], ['konijn', /pasen|paas/], ['hart', /valentijn|moederdag|vaderdag/],
    ['ballon', /\bvrije?\b|studiedag/], ['cadeau', /feestje|partij|cadeau|sinterklaas|pakjes/], ['taart', /verjaar|jarig/], ['ballon', /feest/], ['koffer', /loge/], ['tand', /tandarts|ortho|beugel/], ['dokter', /dokter|huisarts|ziekenhuis|\bprik/], ['schaar', /kapper|knippen/],
    ['vliegtuig', /vliegen|vliegveld|vliegtuig/], ['trein', /trein/], ['ijs', /\bijsje/], ['vakantie', /vakantie|strand/], ['boek', /bieb|bibliotheek|lees|boek/], ['huiswerk', /toets|spreekbeurt/], ['tas', /reisje|uitje|excursie/], ['huis', /\bopa\b|\boma\b|\bbso\b|opvang|oppas/],
    ['schoen', /gym|sport|atletiek|hardlopen|avondvierdaagse/], ['school', /school|juf|meester|oudergesprek|rapport/], ['sneeuwpop', /sneeuw/], ['beer', /spelen|speel/]
  ]
};
var ANDERS = { klusje: 'bezem', eten: 'bord', afspraak: 'ster' };
function raad(t, soort) {
  t = String(t).toLowerCase();
  for (var i = 0, l = WOORDEN[soort]; i < l.length; i++) if (l[i][1].test(t)) return l[i][0];
  return ANDERS[soort];
}
function groepen(soort) {
  return PLATEN[soort].map(function (g) { return { kop: g[0], l: g[1].split('|').map(function (x) { var d = x.split(':'); return { n: d[0], kort: d[1], lang: d[2] || d[1] }; }) }; });
}
