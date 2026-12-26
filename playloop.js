// Playloop de mentira, só para abrir o jogo fora do Playloop. O Playloop usa sempre o arquivo verdadeiro dele.
// O progresso fica só na memória: some ao recarregar. Para testar save, pausa e som, use .dev/servidor.mjs.
(function () {
  var guardado = null, ouvintes = { pause: [], resume: [], mute: [] };
  function avisar(tipo, dado) { ouvintes[tipo].forEach(function (f) { f(dado); }); }
  function dizer(nome, valor) { console.log('Playloop.' + nome + (valor === undefined ? '' : ' ' + valor) + ' em ' + Math.round(performance.now()) + ' ms'); }
  window.Playloop = {
    ready: function () { dizer('ready'); setTimeout(function () { avisar('mute', false); }, 0); },
    start: function () { dizer('start'); },
    score: function (n) { dizer('score', n); },
    complete: function () { dizer('complete'); },
    save: function (dados) {
      var texto = JSON.stringify(dados);
      if (texto.length > 100 * 1024) return Promise.reject(new Error('passou de 100 KB'));
      guardado = texto; return Promise.resolve();
    },
    load: function () { return Promise.resolve(guardado ? JSON.parse(guardado) : null); },
    onPause: function (f) { ouvintes.pause.push(f); },
    onResume: function (f) { ouvintes.resume.push(f); },
    onMuteChange: function (f) { ouvintes.mute.push(f); },
  };
  document.addEventListener('visibilitychange', function () { avisar(document.hidden ? 'pause' : 'resume'); });
})();
