/* Het weer en welke jas daarbij hoort. Bron: Open-Meteo. */
var W = lees('weer'), weerBezig = false, weerWacht = 0;
function haalWeer() {
  if (weerBezig || !S || !S.plek || Date.now() < weerWacht) return Promise.resolve(false);
  if (W && Date.now() - W.op < 20 * 6e4) return Promise.resolve(false);
  weerBezig = true; weerWacht = Date.now() + 5 * 6e4; /* lukt het niet, dan pas na 5 minuten weer proberen */
  var u = INST.weer + '?latitude=' + S.plek.lat + '&longitude=' + S.plek.lon + '&current=temperature_2m,weather_code,is_day&hourly=temperature_2m,apparent_temperature,precipitation_probability,precipitation,weather_code&timezone=Europe%2FAmsterdam&forecast_days=2';
  return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
    W = { op: Date.now(), nu: { t: j.current.temperature_2m, c: j.current.weather_code, licht: j.current.is_day }, uur: j.hourly.time.map(function (x, i) {
      return { d: x.slice(0, 10), u: +x.slice(11, 13), t: j.hourly.temperature_2m[i], g: j.hourly.apparent_temperature[i], k: j.hourly.precipitation_probability[i] || 0, r: j.hourly.precipitation[i] || 0, c: j.hourly.weather_code[i] };
    }) };
    bewaar('weer', W); weerBezig = false; return true;
  }).catch(function () { weerBezig = false; return false; });
}
function weerplaat(c, licht) {
  if (c === 0) return licht ? 'zon' : 'maan';
  if (c <= 2) return licht ? 'wolk' : 'wolken';
  if (c === 3) return 'wolken';
  if (c <= 48) return 'mist';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'sneeuw';
  if (c >= 95) return 'onweer';
  return 'buien';
}
function isSneeuw(c) { return (c >= 71 && c <= 77) || c === 85 || c === 86; }
/* kijkt naar de uren dat ze buiten kunnen zijn */
function weerTussen(d, van, tot) {
  if (!W) return null;
  var u = W.uur.filter(function (x) { return x.d === d && x.u >= van && x.u <= tot; });
  if (!u.length) return null;
  return {
    t: Math.round(u[0].t), g: Math.round(u[0].g), warmst: Math.round(Math.max.apply(null, u.map(function (x) { return x.t; }))),
    regen: u.some(function (x) { return (x.k >= 55 && x.r >= 0.1) || x.r >= 0.4; }), sneeuw: u.some(function (x) { return isSneeuw(x.c); }),
    zon: u.filter(function (x) { return x.c <= 1; }).length > u.length / 2
  };
}
function jasAdvies(w, regentNu) {
  var g = w.g, natte = w.t + ' graden en het ' + (regentNu ? 'regent.' : 'gaat regenen.'), is = 'Het is ' + w.t + ' graden';
  if (w.sneeuw) return { kop: 'Winterjas aan', a: w.t + ' graden en het sneeuwt.', b: 'Laarzen en handschoenen aan!', p: ['jas', 'laarzen', 'handschoenen'], n: 'winterjas' };
  if (w.regen && g < 5) return { kop: 'Winterjas aan', a: natte, b: 'Laarzen aan, paraplu\u00a0mee!', p: ['jas', 'laarzen', 'paraplu'], n: 'winterjas' };
  if (w.regen && g < 15) return { kop: 'Regenjas aan', a: natte, b: 'Trek een trui eronder.', p: ['paraplu', 'laarzen'], n: 'regenjas' };
  if (w.regen) return { kop: 'Regenjas mee', a: natte, b: 'Een trui hoeft niet.', p: ['paraplu'], n: 'regenjas' };
  var droog = g <= w.t - 4 ? w.t + ' graden, maar het voelt als ' + g + '.' : is + ' en droog.';
  if (g < 5) return { kop: 'Winterjas aan', a: droog, b: 'Handschoenen mee!', p: ['jas', 'sjaal', 'handschoenen'], n: 'winterjas' };
  if (g < 11) return { kop: 'Winterjas aan', a: droog, b: 'Sjaal om!', p: ['jas', 'sjaal'], n: 'winterjas' };
  if (g < 15) return { kop: 'Jas aan', a: droog, b: 'Lekker om buiten te spelen.', p: ['jas'], n: 'jas' };
  if (g < 20) return { kop: 'Vest aan', a: droog, b: 'Een dikke jas hoeft niet.', p: ['shirt'], n: 'vest' };
  if (g < 26) return { kop: 'Geen jas nodig', a: droog, b: 'Lekker weer!', p: ['shirt', 'zonnebril'], n: '' };
  return { kop: 'Korte mouwen', a: droog, b: 'Zonnebrand op en pet mee!', p: ['shirt', 'pet', 'zonnebril'], n: 'pet' };
}
