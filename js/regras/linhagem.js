// @ts-check
// A linhagem: campeões, lendas, nomes e pontos fracos.
import { limitar } from './conta.js';
import { FUSOES, resumir } from './poderes.js';

/**
 * @typedef {{dist:number, lado:number, parado:number}} Habitos
 *   dist: distância média da luta; lado: -1 (esquerda) a 1 (direita); parado: 0 a 1
 * @typedef {{nome:string, heroi:string, lenda:boolean, poderes:import('./poderes.js').Poder[], habitos:Habitos, semente:number, numero:number}} Campeao
 */

/** Lendas que ocupam o lugar enquanto não há campeões. @type {Campeao[]} */
export const LENDAS = [
  {
    nome: 'Sebastiana Brasa-Viva', heroi: 'zefa', lenda: true, semente: 11, numero: 0,
    poderes: [{ id: 'brasa', nivel: 2 }, { id: 'amolado', nivel: 1 }, { id: 'sino', nivel: 2 }],
    habitos: { dist: 95, lado: 0.7, parado: 0.1 },
  },
];

const EPITETOS = /** @type {Record<string, string>} */ ({
  brasa: 'do Rastro Aceso', buscape: 'do Busca-pé', redemoinho: 'do Pé de Vento', raspao: 'do Triz',
  amolado: 'do Facão Ligeiro', chapeu: 'do Chapéu Voador', terco: 'das Contas Bentas', sino: 'da Badalada',
  boitata: 'do Boitatá', cortavento: 'Corta-Vento',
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

/** @param {import('./poderes.js').Poder[]} poderes */
export function epiteto(poderes) {
  const { fusao } = resumir(poderes);
  const f = Object.keys(FUSOES).find((k) => fusao[k]);
  if (f) return EPITETOS[f];
  const p = poderes.slice().sort((a, b) => b.nivel - a.nivel)[0];
  return p ? EPITETOS[p.id] : 'de Mão Limpa';
}

/**
 * @param {import('./partida.js').Partida} p @param {any} m sala do chefe, já vencida
 * @param {import('./partida.js').Anotacao} anotacao @param {number} numero
 * @returns {Campeao}
 */
export function novoCampeao(p, m, anotacao, numero) {
  return {
    nome: 'Zefa ' + epiteto(m.poderes), heroi: 'zefa', lenda: false, semente: p.semente, numero,
    poderes: m.poderes.map((/** @type {any} */ q) => ({ id: q.id, nivel: q.nivel })), habitos: resumirHabitos(anotacao),
  };
}

/** Na Etapa 1 há um andar só: o chefe é o campeão mais recente. @param {Campeao[]} linhagem do mais antigo ao mais novo */
export const chefeDaVez = (linhagem) => linhagem[linhagem.length - 1] || LENDAS[0];

/** O novo entra, os outros descem, o mais antigo se aposenta. @param {Campeao[]} linhagem @param {Campeao} c */
export const coroar = (linhagem, c) => [...linhagem, c].slice(-3);

/** Título de cordel da luta. @param {Campeao} c */
export const titulo = (c) => (c.lenda ? `A peleja de Zefa com ${c.nome}` : `A peleja de Zefa com a ${c.nome}`);
