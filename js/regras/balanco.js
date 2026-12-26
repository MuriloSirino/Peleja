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

  heroi: {
    raio: 11, vel: 150, vida: 5, protecao: 1.1,
    alcance: 62, abertura: 2.5, intervalo: 0.58, dano: 10, empurrao: 130,
  },

  // Quantos inimigos podem atacar ao mesmo tempo, por sala. Os outros cercam.
  atacantes: [2, 5, 7, 8, 4],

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
      { t: 12, q: 'corpo', n: 10 }, { t: 14, q: 'novo', n: 2 }, { t: 19, q: 'corpo', n: 8 },
      { t: 20, q: 'outro', n: 1 },
    ],
    [
      { t: 0, q: 'novo', n: 1 }, { t: 4, q: 'corpo', n: 10, e: 2 }, { t: 8, q: 'novo', n: 2 },
      { t: 12, q: 'corpo', n: 11, e: 3 }, { t: 14, q: 'outro', n: 2 },
      { t: 18, q: 'corpo', n: 11, e: 3 }, { t: 20, q: 'novo', n: 2 },
    ],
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
    buscape: { giro: 1.7, espera: 0.55, quantos: [1, 2, 3], vel: 340, dano: [15, 17, 20], raio: 38 },
    redemoinho: { giro: 3.9, espera: 1.1, raio: [82, 98, 114], dura: [1.3, 1.6, 1.9], dano: [4, 5, 7], ritmo: 0.25, puxa: 150 },
    raspao: { margem: 24, espera: 0.45, alcance: [120, 150, 185], larg: 34, dano: [20, 28, 36] },
    amolado: { carga: [1.7, 1.35, 1.05], alcance: 1.75, dano: [2, 2.6, 3.2] },
    chapeu: { voa: 120, volta: [20, 16, 12], firma: [6, 5, 4], raio: 85, dano: [10, 20, 30] },
    terco: { contas: [3, 4, 6], aberto: 58, fechado: 22, gira: 4.2, raio: 9, dano: [6, 8, 10], ritmo: 0.4 },
    sino: { cada: [8, 7, 5], raio: [150, 175, 200], tonto: [1.5, 1.8, 2.2], dano: [5, 10, 15] },
    boitata: { vel: 270, dano: 14, raio: 17, ritmo: 0.35, gomos: 10 },
    cortavento: { espera: 0.8, larg: 30, dano: 40 },
  },
  familia: { quantos: 3, brasa: 1.6, empurrao: 320, giroFerro: 3, clarao: 130, tonto: 1.6 },

  chefe: {
    raio: 20, vel: 122, fogeAte: 115,
    vida: 690, vidaPorNivel: 25, vidaMaxima: 1000,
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
    fraqueza: { parado: 1.0, lado: 2, ladoDist: 125, perto: 0.9, borda: 62 },
  },

  pontos: { sala: 100, chefe: 1000, coracao: 40, premio: 50 },
};
