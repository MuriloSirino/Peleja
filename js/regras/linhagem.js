// @ts-check
// A linhagem: campeões, lendas, nomes e pontos fracos.
import { limitar } from './conta.js';
import { FUSOES, resumir } from './poderes.js';
import { B } from './balanco.js';
import { copiar } from './partida.js';

/** Quem desce. "art" e "ela" acertam os textos; "golpe" é o ataque como chefe; "sala", a que se chega para ele aparecer. @type {Record<string, {nome:string, oficio:string, texto:string, art:string, ela:string, dela:string, golpe:string, sala:number}>} */
export const HEROIS = {
  zefa: { nome: 'Zefa', oficio: 'cangaceira', texto: 'Facão de perto: chegue, corte e saia.', art: 'a', ela: 'ela', dela: 'dela', golpe: 'talho', sala: 0 },
  damiao: { nome: 'Damião', oficio: 'vaqueiro', texto: 'Laça de longe. Dê a volta e junte todos.', art: 'o', ela: 'ele', dela: 'dele', golpe: 'lacada', sala: 5 },
  tiao: { nome: 'Tião', oficio: 'sanfoneiro', texto: 'Vire quando o anel fechar no pé: a onda cresce.', art: 'o', ela: 'ele', dela: 'dele', golpe: 'onda', sala: 6 },
  quiteria: { nome: 'Quitéria', oficio: 'rezadeira', texto: 'Passe pelo meio da horda: as ervas giram mais.', art: 'a', ela: 'ela', dela: 'dela', golpe: 'ervas', sala: 8 },
};

/**
 * @typedef {{dist:number, lado:number, parado:number}} Habitos
 *   dist: distância média da luta; lado: -1 (esquerda) a 1 (direita); parado: 0 a 1
 * @typedef {{nome:string, heroi:string, lenda:boolean, poderes:import('./poderes.js').Poder[], habitos:Habitos, semente:number, numero:number,
 *   marcos:import('./poderes.js').Poder[][], fechados?:string[], titulo?:string, contra?:string, promessas?:number, fundo?:number, jeito?:import('./fama.js').Jeito}} Campeao
 *   marcos: os poderes ao fim de cada andar; "poderes" são os do fim da partida
 *   fechados: fusões que ainda não existiam para a pessoa. Do folheto: título, herói vencido, quantas promessas, sala mais funda, peleja
 */

/** Lendas que ocupam o lugar enquanto não há campeões. @type {Campeao[]} */
export const LENDAS = [
  {
    nome: 'Sebastiana Brasa-Viva', heroi: 'zefa', lenda: true, semente: 11, numero: 0, marcos: [],
    poderes: [{ id: 'brasa', nivel: 2 }, { id: 'amolado', nivel: 1 }, { id: 'sino', nivel: 2 }],
    habitos: { dist: 95, lado: 0.7, parado: 0.1 },
  },
  {
    nome: 'Firmino Laço-Verde', heroi: 'damiao', lenda: true, semente: 23, numero: 0, marcos: [],
    poderes: [{ id: 'laco', nivel: 2 }, { id: 'espinho', nivel: 1 }, { id: 'vela', nivel: 2 }, { id: 'redemoinho', nivel: 2 }],
    habitos: { dist: 150, lado: -0.2, parado: 0.1 },
  },
  {
    nome: 'Donana da Noite Funda', heroi: 'quiteria', lenda: true, semente: 37, numero: 0, marcos: [],
    poderes: [{ id: 'vela', nivel: 2 }, { id: 'sino', nivel: 2 }, { id: 'polvora', nivel: 2 }, { id: 'terco', nivel: 3 }, { id: 'punhais', nivel: 1 }],
    habitos: { dist: 78, lado: 0.1, parado: 0.36 },
  },
];

const EPITETOS = /** @type {Record<string, string>} */ ({
  brasa: 'do Rastro Aceso', buscape: 'do Busca-pé', redemoinho: 'do Pé de Vento', raspao: 'do Triz',
  amolado: 'do Facão Ligeiro', chapeu: 'do Chapéu Voador', terco: 'das Contas Bentas', sino: 'da Badalada',
  boitata: 'do Boitatá', cortavento: 'Corta-Vento',
  balao: 'do Balão Aceso', laco: 'da Volta Fechada', espinho: 'do Mandacaru', vela: 'da Vela Acesa',
  curral: 'do Curral', procissao: 'da Procissão',
  polvora: 'da Pólvora', pipa: 'da Pipa Brava', punhais: 'dos Dois Punhais', fita: 'da Fita Benta', saojoao: 'de São João', rabiola: 'da Rabiola',
});

/** Resume as anotações da partida em três hábitos. @param {import('./partida.js').Anotacao} a @returns {Habitos} */
export function resumirHabitos(a) {
  const t = Math.max(a.t, 0.01), lados = a.esq + a.dir;
  const arred = (/** @type {number} */ v) => Math.round(v * 100) / 100;
  return {
    dist: arred(a.t ? limitar(a.dist / t, 30, 260) : 95),
    lado: arred(lados > 1 ? limitar((a.dir - a.esq) / lados, -1, 1) : 0),
    parado: arred(limitar(a.parado / t, 0, 1)),
  };
}

/** O ponto fraco nasce do hábito mais marcado. @param {Habitos} h @returns {'parado'|'lado'|'perto'|'longe'} */
export function fraquezaDe(h) {
  const notas = {
    parado: h.parado / 0.3,
    lado: Math.abs(h.lado) / 0.35,
    perto: (92 - h.dist) / 22,
    longe: (h.dist - 98) / 26,
  };
  let melhor = /** @type {'parado'|'lado'|'perto'|'longe'} */ ('lado');
  for (const k of /** @type {(keyof typeof notas)[]} */ (Object.keys(notas))) if (notas[k] > notas[melhor]) melhor = k;
  return melhor;
}

/** @param {import('./poderes.js').Poder[]} poderes @param {string} [heroi] @param {string[]} [fechados] */
export function epiteto(poderes, heroi = 'zefa', fechados = []) {
  const { fusao } = resumir(poderes, fechados);
  const f = Object.keys(FUSOES).find((k) => fusao[k]);
  if (f) return EPITETOS[f];
  const p = poderes.slice().sort((a, b) => b.nivel - a.nivel)[0];
  if (p && p.id === 'amolado' && heroi !== 'zefa') return /** @type {Record<string,string>} */ ({ damiao: 'do Ferrão Ligeiro', tiao: 'do Fole Ligeiro', quiteria: 'dos Ramos Ligeiros' })[heroi];
  return p ? EPITETOS[p.id] : 'de Mão Limpa';
}

/**
 * @param {import('./partida.js').Partida} p @param {any} m sala do chefe, já vencida
 * @param {import('./partida.js').Anotacao} anotacao @param {number} numero
 * @returns {Campeao}
 */
export function novoCampeao(p, m, anotacao, numero) {
  const nivel = resumir(m.poderes).nivel, faltam = p.fechados.filter((f) => f in FUSOES && FUSOES[/** @type {keyof typeof FUSOES} */ (f)].de.every((d) => nivel[d]));
  return {
    ...(faltam.length ? { fechados: faltam } : {}),
    nome: `${HEROIS[m.heroi.tipo].nome} ${epiteto(m.poderes, m.heroi.tipo, p.fechados)}`, heroi: m.heroi.tipo, lenda: false, marcos: [...p.marcos, copiar(m.poderes)], semente: p.semente, numero,
    poderes: copiar(m.poderes), habitos: resumirHabitos(anotacao),
  };
}

/**
 * Quem espera no fim do andar: o campeão mais novo no último, os outros logo antes.
 * Lugares vazios ficam com as lendas. Cada um usa só os poderes que tinha ao vencer aquele andar.
 * @param {Campeao[]} linhagem do mais antigo ao mais novo @param {number} andar @returns {Campeao}
 */
export function chefeDoAndar(linhagem, andar) {
  const c = linhagem[linhagem.length - 1 - (B.andares - andar)];
  if (!c) return LENDAS[andar - 1];
  const marco = c.marcos[Math.min(andar, c.marcos.length) - 1];
  return { ...c, poderes: marco && marco.length ? marco : c.poderes };
}

/** O novo entra, os outros descem, o mais antigo se aposenta. @param {Campeao[]} linhagem @param {Campeao} c */
export const coroar = (linhagem, c) => [...linhagem, c].slice(-3);

/** Nome com artigo, menos para as lendas. @param {Campeao} c */
export const comArtigo = (c) => (c.lenda ? c.nome : `${HEROIS[c.heroi].art} ${c.nome}`);

/** Título de cordel da luta. @param {Campeao} c @param {string} [heroi] */
export const titulo = (c, heroi = 'zefa') => `A peleja de ${HEROIS[heroi].nome} com ${comArtigo(c)}`;
