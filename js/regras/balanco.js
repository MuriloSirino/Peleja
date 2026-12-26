// @ts-check
// TODOS os números de equilíbrio do jogo ficam aqui.
// Distâncias em "passos de arena" (1 = 1 ponto na tela de referência), tempos em segundos.

export const B = {
  passo: 1 / 60,
  arena: { l: 560, a: 880 },

  // A câmera mostra sempre quase a mesma área, seja qual for o celular.
  visao: { area: 290000 },
  // Um inimigo só começa um ataque dentro desta caixa em volta do herói.
  // Ela cabe em todos os formatos de tela aceitos: nada acerta de fora da tela.
  campo: { x: 162, y: 150 },

  avisoMinimo: 0.6,
  andares: 2, salasPorAndar: 5,

  heroi: {
    raio: 11, vel: 150, vida: 5, protecao: 1.1,
    alcance: 62, abertura: 2.5, intervalo: 0.58, dano: 10, empurrao: 130,
  },

  // Damião laça de longe: quanto mais gente na roda do laço, mais forte ele aperta.
  damiao: { alcance: 128, raio: 46, intervalo: 0.74, dano: 9.5, porCabeca: 2.2, cabecas: 5, puxa: 250 },
  // o outro herói espera perto do começo; encostar nele troca
  troca: { x: 74, y: 66, pegar: 24, solta: 48 },

  // Quantos inimigos podem atacar ao mesmo tempo, por sala. Os outros cercam.
  atacantes: [2, 5, 6, 7, 4, 8, 8, 9, 10, 5],

  corpo: {
    raio: 10, vida: 10, vel: 74, cerco: 104, bote: 78, aviso: 0.6, raioGolpe: 25,
    antecipa: 0.42, descanso: 0.6, espera: [0.15, 0.6], ossos: 2.8, pisar: 21, pontos: 10,
  },
  mula: {
    raio: 15, vida: 50, vel: 52, dist: 135, mira: 0.25, aviso: 0.7, disparo: 430, larg: 32,
    tonta: 1.9, danoTonta: 2, espera: 1.3, fogo: 2.6, danoEmOutros: 20, pontos: 40,
  },
  carcara: {
    raio: 13, vida: 20, vel: 138, caca: 1.5, aviso: 0.68, antecipa: 0.62, raioGolpe: 33,
    chao: 1.5, espera: 0.9, pontos: 30,
  },
  cascavel: {
    raio: 12, vida: 20, vel: 82, ouvido: 92, aviso: 0.65, raioGolpe: 32, antecipa: 0.18,
    fora: 1.5, espera: 0.7, pontos: 30,
  },
  jagunco: {
    raio: 11, vida: 20, vel: 98, perto: 128, longe: 158, mira: 0.35, aviso: 0.62,
    antecipa: 0.3, bala: 290, raioBala: 5, espera: 1.5, pontos: 30,
  },

  // ---- Mata
  curupira: {
    raio: 11, vida: 34, ronda: 112, rastro: 1.05, passos: 7, surge: 80, aviso: 0.72, raioGolpe: 128, abre: 1.5,
    fora: 1.7, espera: 1.3, vel: 150, pontos: 40,
  },
  caipora: {
    raio: 14, vida: 44, vel: 94, perto: 150, longe: 195, cada: 3, apito: 0.8, alcance: 165,
    rapido: 2.6, fator: 1.55, cura: 10, pontos: 50,
  },
  mapinguari: {
    raio: 23, vida: 120, vel: 47, vira: 1.5, chega: 88, aviso: 0.95, raioGolpe: 122, abre: 2.3,
    boca: 2.3, bocaDano: 2, frente: 0.1, leque: 1.25, espera: 0.8, pontos: 80,
  },
  saci: {
    raio: 11, vida: 26, vel: 112, ronda: 118, mira: 0.2, aviso: 0.68, disparo: 400, comp: 215, larg: 32,
    ri: 1.15, espera: 1.2, foge: 121, provoca: 135, tempoFuga: 8, pegar: 26, arranca: 0.5, arranque: 290, tontura: 1.6, pontos: 40,
  },

  // fogo: explode ao cair. dois: vira dois pequenos. santo: guarda os vizinhos.
  // Cada tipo estreia sozinho antes de se misturar.
  encantos: /** @type {Record<number, string[]>} */ ({ 4: ['fogo'], 6: ['dois'], 7: ['santo'], 8: ['dois', 'santo', 'fogo'], 9: ['santo', 'fogo', 'dois'] }),
  santo: { raio: 78, passa: 0.15, vida: 14 },
  dois: { vida: 0.7, raio: 8, salta: 150 },
  encantado: { aviso: 0.85, raio: 56, dano: 30, vidaExtra: 10, pontos: 25 },

  // Ondas de cada sala. "novo" é o inimigo que estreia na sala, primeiro sozinho.
  // "outro" é um que já apareceu. n = quantidade; e = quantos deles são encantados.
  salas: [
    [
      { t: 0, q: 'corpo', n: 6 }, { t: 4, q: 'corpo', n: 6 }, { t: 9, q: 'corpo', n: 8 },
      { t: 14, q: 'corpo', n: 9 }, { t: 19, q: 'corpo', n: 9 },
    ],
    [
      { t: 0, q: 'novo', n: 1 }, { t: 4, q: 'corpo', n: 7 }, { t: 9, q: 'novo', n: 2 },
      { t: 12, q: 'corpo', n: 9 }, { t: 17, q: 'novo', n: 1 }, { t: 19, q: 'corpo', n: 8 },
    ],
    [
      { t: 0, q: 'novo', n: 1 }, { t: 4, q: 'corpo', n: 9 }, { t: 8, q: 'outro', n: 2 },
      { t: 12, q: 'corpo', n: 9 }, { t: 14, q: 'novo', n: 1 }, { t: 19, q: 'corpo', n: 8 },
      { t: 20, q: 'outro', n: 1 },
    ],
    [
      { t: 0, q: 'novo', n: 1 }, { t: 4, q: 'corpo', n: 9, e: 1 }, { t: 8, q: 'novo', n: 1 },
      { t: 12, q: 'corpo', n: 10, e: 2 }, { t: 14, q: 'outro', n: 2 },
      { t: 18, q: 'corpo', n: 10, e: 3 }, { t: 20, q: 'novo', n: 1 },
    ],
    null, // chefe do Sertão
    [
      { t: 0, q: 'novo', n: 1 }, { t: 4, q: 'corpo', n: 11, e: 1 }, { t: 9, q: 'novo', n: 1 },
      { t: 11, q: 'corpo', n: 12, e: 3 }, { t: 16, q: 'novo', n: 2 }, { t: 18, q: 'corpo', n: 12, e: 3 },
    ],
    [
      { t: 0, q: 'novo', n: 1 }, { t: 4, q: 'corpo', n: 12, e: 1 }, { t: 8, q: 'outro', n: 2 },
      { t: 11, q: 'corpo', n: 13, e: 2 }, { t: 14, q: 'novo', n: 2 }, { t: 18, q: 'corpo', n: 12, e: 3 }, { t: 19, q: 'outro', n: 2 },
    ],
    [
      { t: 0, q: 'novo', n: 1 }, { t: 3.5, q: 'corpo', n: 13, e: 3 }, { t: 7, q: 'outro', n: 2 },
      { t: 11, q: 'corpo', n: 14, e: 4 }, { t: 13, q: 'novo', n: 2 }, { t: 17, q: 'corpo', n: 13, e: 4 }, { t: 18, q: 'outro', n: 2 },
    ],
    [
      { t: 0, q: 'novo', n: 1 }, { t: 3.5, q: 'corpo', n: 14, e: 4 }, { t: 7, q: 'outro', n: 2 },
      { t: 10, q: 'corpo', n: 15, e: 5 }, { t: 12, q: 'novo', n: 2 }, { t: 16, q: 'corpo', n: 15, e: 6 }, { t: 18, q: 'outro', n: 3 },
    ],
    null, // chefe da Mata
  ],
  nascer: 0.65,
  primeiroPoder: 5, // derrubados até cair o primeiro poder da partida

  rival: {
    raio: 13, quando: [10, 7, 7, 7], entra: 205, foge: 119, provoca: 135, tempoFuga: 6.5,
    pegar: 27, distPremio: 190, pontos: 50,
  },

  portas: { afasta: 128, vao: 112, raio: 26, espera: 0.7 },
  nivelMaximo: 3,

  poderes: {
    brasa: { cada: 20, raio: 14, dura: [1.7, 2.4, 3.2], dano: [5, 7, 9], ritmo: 0.3 },
    buscape: { giro: 1.7, espera: 0.55, quantos: [1, 2, 3], vel: 340, dano: [19, 21, 24], raio: 42 },
    redemoinho: { giro: 3.9, espera: 1.1, raio: [82, 98, 114], dura: [1.3, 1.6, 1.9], dano: [4, 5, 7], ritmo: 0.25, puxa: 150 },
    raspao: { margem: 24, espera: 0.4, alcance: [135, 160, 190], larg: 42, dano: [26, 32, 40] },
    amolado: { carga: [1.7, 1.35, 1.05], alcance: 1.75, dano: [2, 2.6, 3.2] },
    chapeu: { voa: 120, volta: [20, 16, 12], firma: [13, 11, 9], raio: 85, dano: [10, 20, 30] },
    terco: { contas: [3, 4, 6], aberto: 58, fechado: 22, gira: 4.2, raio: 9, dano: [6, 8, 10], ritmo: 0.4 },
    sino: { cada: [8, 7, 5], raio: [150, 175, 200], tonto: [1.5, 1.8, 2.2], dano: [5, 10, 15] },
    boitata: { vel: 270, dano: 14, raio: 17, ritmo: 0.35, gomos: 10 },
    cortavento: { espera: 0.8, larg: 30, dano: 40 },
    balao: { reto: 0.7, folga: 0.55, cai: 0.7, longe: 105, vao: 52, quantos: [1, 2, 3], raio: 58, dano: [24, 26, 30] },
    laco: { pega: 17, minimo: 20, area: 2600, espera: 0.6, tonto: [1.8, 2.2, 2.6], dano: [20, 26, 34] },
    espinho: { corre: 0.6, raio: [92, 108, 124], dano: [22, 28, 36] },
    vela: { para: 0.3, quantas: [1, 2, 3], dura: [6, 7, 8], raio: 72, dano: [6, 7, 9], ritmo: 0.4, freio: 0.5 },
    curral: { dura: 2.6, dano: 9, ritmo: 0.3 },
    procissao: { almas: 5, vao: 8, alcance: 125, vel: 330, dano: 13, descanso: 1.2 },
  },
  familia: { quantos: 3, brasa: 1.6, empurrao: 320, giroFerro: 3, clarao: 130, tonto: 1.6 },

  chefe: {
    raio: 20, vel: 122, fogeAte: 115,
    // um valor por andar; a vida nunca passa do máximo, seja qual for a combinação
    vida: [480, 720], vidaPorNivel: 25, vidaMaxima: [1000, 1400],
    cura: 3, respiro: 1.2, // corações que voltam ao vencer um chefe do caminho
    // o dano que ele sofre fora e dentro da brecha
    defesa: 0.45, brechaDano: 1.25, danoMaximoPorGolpe: 34,
    distMin: 70, distMax: 165,
    entra: 1.8, passeio: [0.35, 0.12], // calmo, bravo
    sequencia: [3, 4], brecha: 2.1, bravo: 0.5,
    chama: [0.7, 0.35], chamados: 4,
    aviso: 0.7, antecipa: 0.35,
    talho: { raio: 110, abertura: 2.4, segundo: 0.6 },
    corrida: { vel: 600, larg: 40, fogo: 2.6 },
    foguete: { vel: 250, raio: 8 },
    redemoinho: { raio: 74, aviso: 1.05, puxa: 62 },
    corte: { larg: 50, aviso: 0.75 },
    chapeu: { vel: 300, raio: 15, dura: 1.9 },
    contas: { vel: 165, raio: 7, quantas: [8, 10, 12] },
    sino: { raio: 118, fora: 200, aviso: 1.0 },
    cobra: { vel: 122, dura: 5, fogo: 1.1, aviso: 0.8 },
    vento: { larg: 38, aviso: 1.0 },
    lacada: { raio: 60, aviso: 0.75, segundo: 0.65, antecipa: 0.3 },
    balao: { raio: 48, avisos: [0.8, 1.1, 1.4] },
    laco: { dentro: 60, fora: 112, aviso: 0.95, fecha: 0.8 },
    espinho: { pontas: 6, comp: 215, larg: 26, aviso: 0.9 },
    vela: { raio: 36, aviso: 0.9, dura: 3.2, longe: 62 },
    curral: { raio: 104, postes: 17, aviso: 1.0, dura: 2.6 },
    alma: { vel: 128, raio: 9, dura: 3.4, vira: 1.5, quantas: 4 },
    fraqueza: { parado: 1.0, lado: 2, ladoDist: 125, perto: 0.9, borda: 62 },
  },

  pontos: { sala: 100, chefe: 1000, coracao: 40, premio: 50 },
};
