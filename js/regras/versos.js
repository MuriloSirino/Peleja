// @ts-check
// Versos em redondilha maior (sete sílabas poéticas), rima ABCB.
// A quadra do folheto junta uma abertura e um fecho da mesma rima.
import { criarSorteio, misturar } from './sorteio.js';
import { FUSOES, resumir } from './poderes.js';
import { fraquezaDe, HEROIS } from './linhagem.js';

/** Aberturas que servem para qualquer herói. @type {Record<string, [string,string][]>} */
export const ABERTURAS = {
  ao: [
    ['Quem duvida que pergunte', 'ao povo deste sertão:'],
    ['Tremeu mato, tremeu pedra,', 'calou-se o velho trovão:'],
  ],
  ar: [
    ['Chegue perto, minha gente,', 'que esta história é de contar:'],
    ['Quem venceu não foi a sorte,', 'foi o jeito de lutar:'],
  ],
};
/** Aberturas de cada um. @type {Record<string, Record<string, [string,string][]>>} */
export const ABERTURAS_DE = {
  zefa: {
    ao: [['Zefa lutou com a sombra', 'que lhe roubava o quinhão:'], ['Quinze salas, uma noite,', 'um facão e um coração:']],
    ar: [['O rival, de tão ligeiro,', 'não viu Zefa se chegar:'], ['Zefa de hoje, Zefa de ontem,', 'só uma pôde ficar:']],
  },
  damiao: {
    ao: [['Damião lutou com a sombra', 'que lhe roubava o quinhão:'], ['Quinze salas, uma noite,', 'um laço e um coração:']],
    ar: [['O rival, de tão ligeiro,', 'não viu o laço chegar:'], ['O vaqueiro foi na frente,', 'com a morte a galopar:']],
  },
  tiao: {
    ao: [['Tião lutou com a sombra', 'que lhe roubava o quinhão:'], ['Quinze salas, uma noite,', 'um fole e um coração:']],
    ar: [['O rival, de tão ligeiro,', 'não viu o fole chegar:'], ['Sanfoneiro foi na frente', 'com o baile a balançar:']],
  },
  quiteria: {
    ao: [['Quitéria lutou co’a sombra', 'que lhe roubava o quinhão:'], ['Quinze salas, uma noite,', 'um ramo e um coração:']],
    ar: [['O rival, de tão ligeiro,', 'não viu o ramo chegar:'], ['Quitéria benzeu a treva', 'sem deixar de caminhar:']],
  },
};

/** @type {Record<string, Record<string, [string,string]>>} */
export const FECHOS = {
  ao: {
    brasa: ['onde Zefa põe o passo', 'fica uma brasa no chão.'],
    buscape: ['virou de costas, e o fogo', 'correu feito assombração.'],
    redemoinho: ['rodou no meio da roda', 'e o vento lhe deu razão.'],
    raspao: ['por um triz passou a morte,', 'por um triz levou facão.'],
    amolado: ['correu tanto que amolou', 'no próprio vento o facão.'],
    chapeu: ['o chapéu levou o golpe', 'e voltou pra sua mão.'],
    terco: ['cada conta do seu terço', 'derrubou uma aflição.'],
    sino: ['o sino bateu três vezes', 'e a morte pediu perdão.'],
    boitata: ['atrás dela o Boitatá', 'acendeu a escuridão.'],
    cortavento: ['cortou o vento no meio', 'e fez dois de um só clarão.'],
    balao: ['soltou balão na carreira', 'e fez do céu um clarão.'],
    laco: ['fechou a volta, e lá dentro', 'não sobrou assombração.'],
    espinho: ['freou de vez, e o espinho', 'nasceu de dentro do chão.'],
    vela: ['parou, acendeu a vela', 'e a treva pediu perdão.'],
    curral: ['a volta virou curral', 'e o curral, condenação.'],
    procissao: ['as almas vieram junto', 'em formosa procissão.'],
    polvora: ['quem caiu virou estopim', 'e cada estouro, um clarão.'],
    pipa: ['a pipa no fim da linha', 'dançou feito assombração.'],
    punhais: ['passou no meio dos dois', 'e os dois caíram no chão.'],
    fita: ['caiu um, caíram todos', 'presos no mesmo cordão.'],
    saojoao: ['toda a noite pegou fogo', 'em festa de São João.'],
    rabiola: ['a rabiola na treva', 'amarrou a assombração.'],
  },
  ar: {
    brasa: ['fez do rastro que deixava', 'uma estrada de queimar.'],
    buscape: ['soltou fogo pelas costas', 'sem parar para mirar.'],
    redemoinho: ['deu três voltas, e o terreiro', 'começou a levantar.'],
    raspao: ['viu a morte passar rente', 'e cortou sem se assustar.'],
    amolado: ['quanto mais Zefa corria,', 'mais o facão quis cantar.'],
    chapeu: ['o chapéu tomou o tombo', 'que era pra lhe derrubar.'],
    terco: ['rezou conta sobre conta', 'sem deixar de caminhar.'],
    sino: ['quando o sino deu a hora,', 'assombração foi rezar.'],
    boitata: ['uma cobra toda em brasa', 'veio atrás pra alumiar.'],
    cortavento: ['riscou o céu de uma ponta', 'até a outra acabar.'],
    balao: ['soltou balão na carreira', 'só para ver estourar.'],
    laco: ['deu a volta no terreiro', 'e ninguém pôde escapar.'],
    espinho: ['quem chegou perto na hora', 'viu a terra se espinhar.'],
    vela: ['a vela acesa no escuro', 'não deixou ninguém passar.'],
    curral: ['fez da volta uma porteira', 'sem ter lado de escapar.'],
    procissao: ['foi andando, e atrás as almas', 'começaram a cantar.'],
    polvora: ['quem caía no caminho', 'esperava pra estourar.'],
    pipa: ['a linha esticou no vento', 'e não parou de cortar.'],
    punhais: ['passou no meio da roda', 'sem ninguém lhe segurar.'],
    fita: ['com fita benta amarrou', 'quem chegou pra lhe pegar.'],
    saojoao: ['fez fogueira do terreiro', 'e botou tudo a estourar.'],
    rabiola: ['a rabiola rodando', 'não deixou nenhum sobrar.'],
  },
};
/** Fechos que falam da arma ou de "ele" e "ela" mudam com o herói. @type {Record<string, Record<string, Record<string, [string,string]>>>} */
export const FECHOS_DE = {
  zefa: { ao: {}, ar: {} },
  damiao: {
    ao: {
      brasa: ['onde ele põe o seu passo', 'fica uma brasa no chão.'],
      raspao: ['por um triz passou a morte,', 'por um triz levou ferrão.'],
      amolado: ['correu tanto que amolou', 'no próprio vento o ferrão.'],
      boitata: ['atrás dele o Boitatá', 'acendeu a escuridão.'],
    },
    ar: { amolado: ['quanto mais ele corria,', 'mais o ferro quis cantar.'] },
  },
  tiao: {
    ao: {
      brasa: ['onde ele põe o seu passo', 'fica uma brasa no chão.'],
      raspao: ['por um triz passou a morte,', 'e o fole não disse não.'],
      amolado: ['correu tanto que o seu fole', 'soltou um bruto rojão.'],
      boitata: ['atrás dele o Boitatá', 'acendeu a escuridão.'],
    },
    ar: { amolado: ['quanto mais ele corria,', 'mais o fole quis cantar.'] },
  },
  quiteria: {
    ao: {
      brasa: ['onde ela põe o seu passo', 'fica uma brasa no chão.'],
      raspao: ['por um triz passou a morte,', 'e ela seguiu na oração.'],
      amolado: ['correu tanto que os seus ramos', 'voaram feito um tufão.'],
    },
    ar: { amolado: ['quanto mais ela corria,', 'mais o ramo quis voar.'] },
  },
};
/** Terceiro verso de quem luta colado. @type {Record<string, string>} */
const ARMA = { zefa: 'depois do meu facão largo', damiao: 'depois do meu laço largo', tiao: 'depois do meu fole aberto', quiteria: 'depois do meu ramo bento' };

/** Quadra do folheto. @param {import('./linhagem.js').Campeao} c @returns {string[]} */
export function quadra(c) {
  const s = criarSorteio(misturar(c.semente, 808));
  const { fusao } = resumir(c.poderes, c.fechados);
  const f = Object.keys(FUSOES).find((k) => fusao[k]);
  const forte = c.poderes.slice().sort((a, b) => b.nivel - a.nivel)[0];
  const id = f || (forte ? forte.id : 'amolado');
  const rima = s.um(['ao', 'ar']);
  return [...s.um([...ABERTURAS[rima], ...ABERTURAS_DE[c.heroi][rima]]), ...(FECHOS_DE[c.heroi][rima][id] || FECHOS[rima][id])];
}

/** O que o rival canta quando vence: uma pista do próprio ponto fraco. @param {import('./linhagem.js').Campeao} c @returns {string[]} */
export function versoDoRival(c) {
  const lado = c.habitos.lado >= 0 ? 'pra direita' : 'para a esquerda';
  const dele = HEROIS[c.heroi].ela === 'ele';
  switch (fraquezaDe(c.habitos)) {
    case 'parado': return ['Paro muito pra pensar,', 'foi contigo que peguei;', 'quando eu canso, canso muito:', 'bate aí, que eu não verei.'];
    case 'perto': return [dele ? 'Luto colado no peito,' : 'Luto colada no peito,', 'foi assim que me fizeste;', ARMA[c.heroi], 'não há perna que me preste.'];
    case 'longe': return ['Luto longe, como tu,', 'e recuo sem olhar;', 'me encurrala na beirada', 'que eu não tenho onde pisar.'];
    default: return c.lenda
      ? [`Canso e corro ${lado},`, 'que é meu jeito de escapar;', 'quem já me espera na frente', 'me faz cair sem lutar.']
      : [`Corro sempre ${lado},`, 'foi contigo que aprendi;', 'me espera na curva certa', dele ? 'que eu mesmo caio ali.' : 'que eu mesma caio ali.'];
  }
}
