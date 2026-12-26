// @ts-check
// A única parte do jogo que fala com o Playloop.

const espera = (/** @type {number} */ ms) => new Promise((ok) => setTimeout(ok, ms));
/** @template T @param {Promise<T>} p @param {number} ms @returns {Promise<T>} */
const comPrazo = (p, ms) => Promise.race([p, new Promise((_, erro) => setTimeout(() => erro(new Error('demorou demais')), ms))]);

/** @param {any} [sdk] */
export function criarPonte(sdk = /** @type {any} */ (globalThis).Playloop) {
  let pronto = false, emPartida = false, ultimaPontuacao = -1, tPontos = 0, relogio = 0;
  /** @type {any} */
  let pendente = null;
  let gravando = false, ultimoSave = -1e9;
  // js/cedo.js já pediu o save enquanto o jogo baixava
  /** @type {Promise<any>|null} */ let pedido = (sdk && sdk === /** @type {any} */ (globalThis).Playloop && /** @type {any} */ (globalThis).__carga) || null;
  let tPedido = Date.now();
  // O SDK nunca pode derrubar o jogo.
  const chamar = (/** @type {string} */ nome, /** @type {any[]} */ ...args) => {
    try { return sdk && typeof sdk[nome] === 'function' ? sdk[nome](...args) : undefined; } catch (e) { console.warn('Playloop.' + nome, e); return undefined; }
  };

  async function descarregar() {
    if (gravando) return;
    gravando = true;
    let falhas = 0;
    while (pendente) {
      const falta = ultimoSave + 600 - Date.now(); // no máximo 2 por segundo
      if (falta > 0) { await espera(falta); continue; }
      const dados = pendente;
      pendente = null;
      ultimoSave = Date.now();
      try {
        await comPrazo(Promise.resolve(sdk.save(dados)), 6000);
        falhas = 0;
      } catch (e) {
        console.warn('save falhou', e);
        if (++falhas > 6) break; // desiste por ora; o próximo save tenta de novo
        pendente = pendente || dados;
        await espera(Math.min(8000, 700 * 2 ** falhas));
      }
    }
    gravando = false;
  }

  return {
    pronto() { if (!pronto) { pronto = true; chamar('ready'); } },
    comecar() { if (!emPartida) { emPartida = true; ultimaPontuacao = -1; chamar('start'); } },
    /** @param {number} n */
    pontuar(n) {
      if (!emPartida || n === ultimaPontuacao) return;
      const agora = Date.now();
      if (agora - tPontos < 250) { clearTimeout(relogio); relogio = /** @type {any} */ (setTimeout(() => this.pontuar(n), 260)); return; }
      tPontos = agora; ultimaPontuacao = n;
      chamar('score', n);
    },
    /** @param {number} pontos */
    terminar(pontos) {
      if (!emPartida) return;
      clearTimeout(relogio);
      if (pontos !== ultimaPontuacao) chamar('score', pontos);
      emPartida = false;
      chamar('complete');
    },
    /** Guarda o mais recente; pedidos seguidos viram um só. @param {any} dados */
    salvar(dados) { if (sdk && sdk.save) { pendente = JSON.parse(JSON.stringify(dados)); descarregar(); } },
    /**
     * Lê o save. Um erro não é "vazio": tenta de novo até o prazo e avisa se não conseguiu.
     * @param {number} prazo ms @returns {Promise<{ok:true, dados:any}|{ok:false}>}
     */
    async carregar(prazo) {
      const fim = Date.now() + prazo;
      if (!sdk || typeof sdk.load !== 'function') return { ok: false };
      for (let i = 0; Date.now() < fim; i++) {
        // um pedido lento continua valendo por 8 s; só depois disso se faz outro
        if (!pedido || Date.now() - tPedido > 8000) { tPedido = Date.now(); pedido = Promise.resolve().then(() => sdk.load()); pedido.catch(() => {}); }
        const este = pedido; este.catch(() => { if (pedido === este) pedido = null; });
        try { const dados = await comPrazo(este, Math.max(50, Math.min(2500, fim - Date.now()))); pedido = null; return { ok: true, dados }; } catch (e) { console.warn('load falhou', e); }
        await espera(Math.min(1500, 200 * 2 ** i, Math.max(0, fim - Date.now())));
      }
      return { ok: false };
    },
    /** @param {()=>void} fn */ aoPausar(fn) { chamar('onPause', fn); },
    /** @param {()=>void} fn */ aoVoltar(fn) { chamar('onResume', fn); },
    /** @param {(mudo:boolean)=>void} fn */ aoMudarSom(fn) { chamar('onMuteChange', fn); },
  };
}
