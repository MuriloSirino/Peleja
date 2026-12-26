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
  andares: 3, salasPorAndar: 5,

  heroi: {
    raio: 11, vel: 150, vida: 5, protecao: 1.1,
    alcance: 62, abertura: 2.5, intervalo: 0.58, dano: 10, empurrao: 130,
  },

  // Damião laça de longe: quanto mais gente na roda do laço, mais forte ele aperta.
  damiao: { alcance: 128, raio: 46, intervalo: 0.74, dano: 9.5, porCabeca: 2.2, cabecas: 5, puxa: 250 },
  // Tião toca uma onda a cada batida. Virar ou sair do lugar na batida, e só nela, aumenta a onda.
  tiao: { batida: 0.8, janela: 0.16, passo: 0.6, raio: [76, 86, 97, 109, 122], dano: [11, 12.5, 14, 16, 18.5], empurrao: 135, forte: 1.35, terceira: 1.25 },
  // Quitéria: as ervas giram mais depressa e batem mais forte quanto mais gente houver em volta.
  quiteria: {
    ramos: 3, raio: 44, contato: 16, giro: 4, porVizinho: 0.7, vizinhos: 6, perto: 88, dano: 9.3, danoPorVizinho: 0.8, ritmo: 0.32,
    empurrao: 90, solta: 108, dura: 0.6,
  },

  // Quantos inimigos podem atacar ao mesmo tempo, por sala. Os outros cercam.
  atacantes: [2, 4, 4, 5, 4, 7, 8, 9, 10, 5, 9, 9, 10, 11, 6],

  corpo: {
    raio: 10, vida: 10, vel: 74, cerco: 104, bote: 78, aviso: [0.76, 0.68, 0.61], raioGolpe: 25, // o aviso encurta a cada andar
    antecipa: 0.42, descanso: 0.6, espera: [0.15, 0.6], ossos: 2.8, pisar: 21, pontos: 10,
  },
  mula: {
    raio: 15, vida: 50, vel: 52, dist: 135, mira: 0.25, aviso: 0.7, disparo: 430, larg: 32,
    tonta: 1.9, danoTonta: 2, espera: 1.3, fogo: 2, danoEmOutros: 20, pontos: 40,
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
    boca: 2.3, bocaDano: 2, frente: 0.1, leque: 1.25, espera: 0.8, pontos: 80, impaciencia: 0.12,
  },
  saci: {
    raio: 11, vida: 26, vel: 112, ronda: 118, mira: 0.2, aviso: 0.68, disparo: 400, comp: 215, larg: 32,
    ri: 1.15, espera: 1.2, foge: 121, provoca: 135, tempoFuga: 8, pegar: 26, arranca: 0.5, arranque: 290, tontura: 1.6, pontos: 40,
  },

  // ---- Noite
  // dois saltos seguidos; com o herói ferido, mais depressa
  lobisomem: {
    raio: 14, vida: 115, vel: 100, ronda: 128, chega: 175, saltos: [0.8, 0.7], comSangue: [0.66, 0.6], sangue: 2, antecipa: [0.36, 0.3],
    raioGolpe: 38, longe: 190, cansa: 1.6, danoCansado: 1.5, espera: 1.3, pontos: 50,
  },
  cuca: { raio: 15, vida: 95, vel: 62, perto: 125, longe: 175, aviso: 0.9, quantas: 3, raioPoca: 46, afasta: 82, dura: 6.5, freio: 0.52, espera: 2.6, maximo: 6, pontos: 50 },
  cabra: { raio: 14, vida: 85, vel: 84, ronda: 118, chega: 150, aviso: 0.7, comp: 175, larg: 34, disparo: 390, ofega: 1.2, espera: 1.1, filhos: 3, salta: 250, pontos: 40 },
  cabrito: { raio: 8, vida: 16, vel: 118, bote: 70, aviso: 0.6, raioGolpe: 21, antecipa: 0.3, descanso: 0.5, espera: [0.3, 0.9], pontos: 10 },
  // só aparece perto do herói, na luz dos passos dele ou do fogo dele. O fogo ainda a segura.
  penada: { raio: 12, vida: 52, vel: 82, ve: 76, luz: 26, passosDeLuz: 42, apaga: 0.5, chega: 58, aviso: 0.8, raioGolpe: 64, grita: 1.1, espera: 1.2, ronda: 128, pontos: 50 },

  // fogo: explode ao cair. dois: vira dois pequenos. santo: guarda os vizinhos.
  // Cada tipo estreia sozinho antes de se misturar.
  encantos: /** @type {Record<number, string[]>} */ ({ 4: ['fogo'], 6: ['dois'], 7: ['santo'], 8: ['dois', 'santo', 'fogo'], 9: ['santo', 'fogo', 'dois'], 11: ['fogo', 'dois'], 12: ['santo', 'fogo'], 13: ['dois', 'santo', 'fogo'], 14: ['santo', 'dois', 'fogo'] }),
  santo: { raio: 78, passa: 0.15, vida: 14 },
  dois: { vida: 0.7, raio: 8, salta: 150 },
  encantado: { aviso: 1.15, raio: 47, dano: 30, vidaExtra: 10, pontos: 25 },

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
      { t: 12, q: 'corpo', n: 10, e: 1 }, { t: 14, q: 'outro', n: 2 },
      { t: 18, q: 'corpo', n: 9, e: 2 }, { t: 20, q: 'novo', n: 1 },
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
    [
      { t: 0, q: 'novo', n: 1 }, { t: 4, q: 'corpo', n: 12, e: 2 }, { t: 9, q: 'novo', n: 2 },
      { t: 11, q: 'corpo', n: 13, e: 3 }, { t: 15, q: 'novo', n: 3 }, { t: 18, q: 'corpo', n: 13, e: 3 },
    ],
    [
      { t: 0, q: 'novo', n: 1 }, { t: 4, q: 'corpo', n: 13, e: 2 }, { t: 8, q: 'outro', n: 2 },
      { t: 11, q: 'corpo', n: 14, e: 3 }, { t: 14, q: 'novo', n: 3 }, { t: 18, q: 'corpo', n: 13, e: 3 }, { t: 19, q: 'outro', n: 2 },
    ],
    [
      { t: 0, q: 'novo', n: 1 }, { t: 3.5, q: 'corpo', n: 13, e: 3 }, { t: 7, q: 'outro', n: 3 },
      { t: 11, q: 'corpo', n: 14, e: 4 }, { t: 13, q: 'novo', n: 3 }, { t: 17, q: 'corpo', n: 13, e: 4 }, { t: 18, q: 'outro', n: 3 },
    ],
    [
      { t: 0, q: 'novo', n: 1 }, { t: 3.5, q: 'corpo', n: 14, e: 4 }, { t: 7, q: 'outro', n: 3 },
      { t: 10, q: 'corpo', n: 15, e: 5 }, { t: 12, q: 'novo', n: 3 }, { t: 16, q: 'corpo', n: 14, e: 5 }, { t: 18, q: 'outro', n: 4 },
    ],
    null, // chefe da Noite
  ],
  nascer: 0.65,
  primeiroPoder: 5, // derrubados até cair o primeiro poder da partida

  rival: {
    raio: 13, quando: [10, 7, 7, 7], entra: 205, foge: 119, provoca: 135, tempoFuga: 6.5,
    pegar: 27, distPremio: 190, pontos: 50,
  },

  portas: { afasta: 128, vao: 112, raio: 26, espera: 0.7 },
  nivelMaximo: 3,
  muitosPoderes: 6, // daqui em diante, as portas repetem mais os poderes que a pessoa já tem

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
    polvora: { dura: [6, 7, 8], raio: [48, 55, 62], dano: [15, 19, 24], pavio: 0.14, pega: 22, firma: 0.4, alcanca: 1.35, maximo: 26 },
    pipa: { linha: [88, 104, 120], estica: 0.8, larg: 12, dano: [8, 10, 13], corpo: 18, danoCorpo: 1.6, ritmo: 0.36, solta: 0.975 },
    punhais: { vao: 118, perto: 74, espera: 0.3, pares: [1, 2, 3], dano: [19, 24, 30], descanso: 0.9 },
    fita: { toque: 17, quantas: [4, 6, 9], dano: [12, 16, 21], alcance: 240 },
    curral: { dura: 2.6, dano: 9, ritmo: 0.3 },
    saojoao: { vel: 330, dano: 16, raio: 38 },
    rabiola: { dano: 1.35 },
    procissao: { almas: 5, vao: 8, alcance: 125, vel: 330, dano: 13, descanso: 1.2 },
  },
  familia: { quantos: 3, brasa: 1.6, empurrao: 320, giroFerro: 3, clarao: 130, tonto: 1.6 },

  chefe: {
    raio: 20, vel: 122, fogeAte: 115,
    // um valor por andar; a vida nunca passa do máximo, seja qual for a combinação
    vida: [320, 620, 1500], vidaPorNivel: 25, vidaMaxima: [1000, 1500, 2500],
    cura: 3, respiro: 1.2, // corações que voltam ao vencer um chefe do caminho
    // o dano que ele sofre fora e dentro da brecha
    defesa: 0.45, brechaDano: 1.25, danoMaximoPorGolpe: 34,
    distMin: 70, distMax: 165,
    entra: 1.8, passeio: [0.35, 0.12], // calmo, bravo
    sequencia: [[2, 3], [2, 4], [3, 5]], brecha: 2.1, // golpes seguidos por andar: calmo, bravo
    bravo: 0.5,
    chama: [0.7, 0.35], chamados: 4,
    aviso: 0.7, antecipa: 0.35,
    folga: [1.35, 1.25, 1.05], // quanto os avisos dele demoram a mais em cada andar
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
    onda: { aneis: [68, 124, 180], batida: 0.72 },
    ervas: { longe: 66, raio: 42, avisos: [0.75, 0.62] },
    polvora: { passos: 5, vao: 48, raio: 36, primeiro: 0.7, cada: 0.17 },
    pipa: { raio: 185, abre: 1.0, lado: 0.52, avisos: [0.8, 0.66] },
    punhais: { afasta: 40, larg: 34, aviso: 0.85 },
    fita: { longe: 104, larg: 22, aviso: 1.0 },
    fraqueza: { parado: 1.0, lado: 2, ladoDist: 125, perto: 0.9, borda: 62 },
  },

  // A peleja escolhida diz onde a fama começa e até onde vai. Cada ponto de fama soma:
  // mais gente atacando, vida e passo das assombrações, gente na onda, encantados, vida e pressa do chefe, avisos mais curtos, pontos.
  fama: {
    comeca: { mansa: 0, braba: 0, assombrada: 3 }, teto: { mansa: 0, braba: 9, assombrada: 14 }, porTrecho: { mansa: 0, braba: 2, assombrada: 3 },
    alivia: 2, porUmFio: 2, // corações perdidos em uma sala, ou corações que sobraram, para a fama descer
    atacantes: 1.3, vida: 0.25, ligeiro: 0.03, ligeiroMaximo: 1.5, horda: 0.05, hordaMaxima: 1.5, encantados: 0.7, fortes: 0.4, chefe: 0.15, pressa: 0.07, aviso: 0.025, pontos: 0.15,
  },
  premioDobrado: { mansa: 4, braba: 5, assombrada: 5 }, // a partir de que sala do andar a porta dá dois níveis

  // Proezas: o que é preciso fazer para abrir cada coisa.
  proezas: { golpe: 10, golpao: 20, triz: 8, limpas: 3, encantado: 3, soma: 1000, volta: 4, sino: 60 },
  // Promessas: quanto cada uma muda.
  promessas: { cerco: 2, visitas: 1, encantados: 3, portas: 2, pontos: 0.25 },
  // Descida sem fim: a cada andar entra mais uma Promessa e a horda cresce, até um limite.
  fundo: {
    atacantes: 12, maisAtacantes: 2, atacantesMaximo: 24, horda: 0.1, hordaMaxima: 1.6, fortes: 1, fortesMaximo: 5, pressa: 0.06, pressaMaxima: 0.4,
    vida: 0.1, vidaMaxima: 1.5, folego: 0, folegoMais: 0.4, folegoMaximo: 5, cura: 1, // vida a mais do chefe (com limite) e das assombrações, por andar
    encantos: ['santo', 'dois', 'fogo'],
  },
  maximoVivos: 30, // com mais gente que isso na sala, a próxima onda espera
  pontos: { sala: 100, chefe: 1000, coracao: 40, premio: 50 },
};
