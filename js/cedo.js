// @ts-check
// Pede o save assim que dá, enquanto o resto do jogo ainda está baixando.
(function () {
  try {
    var w = /** @type {any} */ (window), p = w.Playloop && w.Playloop.load();
    if (p && p.then) { p.then(null, function () {}); w.__carga = p; } // se falhar, js/ponte.js tenta de novo
  } catch (e) { /* js/ponte.js tenta de novo */ }
})();
