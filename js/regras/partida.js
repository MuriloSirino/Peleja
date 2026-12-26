// @ts-check
// A descida: o que passa de uma sala para outra e o que vai para o save.
import { B } from './balanco.js';
import { criarSorteio, misturar } from './sorteio.js';
import { PODERES, FUSOES, resumir, somarPoder } from './poderes.js';

/**
 * @typedef {{t:number, dist:number, n:number, esq:number, dir:number, parado:number}} Anotacao
 * @typedef {{semente:number, sala:number, vida:number, pontos:number, primeiro:string,
 *   poderes:import('./poderes.js').Poder[], habitos:Anotacao, heroi:string,
 *   marcos:import('./poderes.js').Poder[][]}} Partida
 *   marcos: os poderes que a pessoa tinha ao vencer cada andar
 */

/** Andar de uma sala: 1 = Sertão, 2 = Mata, 3 = Noite. @param {number} sala */
export const andarDe = (sala) => Math.ceil(sala / B.salasPorAndar);
/** Posição da sala dentro do andar, de 1 a 5. @param {number} sala */
export const noAndar = (sala) => ((sala - 1) % B.salasPorAndar) + 1;
export const ULTIMA = B.andares * B.salasPorAndar;

/** @returns {Anotacao} */
export const anotacaoVazia = () => ({ t: 0, dist: 0, n: 0, esq: 0, dir: 0, parado: 0 });

/** @param {number} semente @param {boolean} [estreia] a primeira de todas começa com o Rastro de Brasa @param {string} [heroi] @returns {Partida} */
export function novaPartida(semente, estreia = false, heroi = 'zefa') {
  const s = criarSorteio(misturar(semente, 1));
  return {
    semente: semente >>> 0, sala: 1, vida: B.heroi.vida, pontos: 0,
    primeiro: estreia ? 'brasa' : s.um(Object.keys(PODERES)), poderes: [], habitos: anotacaoVazia(),
    heroi, marcos: [],
  };
}

/**
 * Os três prêmios das portas desta sala.
 * @param {Partida} partida @param {import('./poderes.js').Poder[]} poderes
 * @returns {{id:string, niveis:number, nivel:number, novo:boolean, fusao:string|null, familia:string|null}[]}
 */
export function ofertas(partida, poderes) {
  const s = criarSorteio(misturar(partida.semente, partida.sala, 31));
  const tem = resumir(poderes);
  const niveis = partida.sala >= 4 ? 2 : 1; // sala com encantados ou chefe: prêmio melhor
  const muitos = poderes.length >= B.muitosPoderes;
  const pool = Object.keys(PODERES).filter((id) => (tem.nivel[id] || 0) < B.nivelMaximo).map((id) => {
    let peso = tem.nivel[id] ? (muitos ? 1.6 : 0.8) : muitos ? 0.5 : 1; // com muitos, melhor fortalecer os que tem
    // quem completa uma fusão aparece mais
    for (const f of Object.values(FUSOES)) if (!tem.nivel[id] && f.de.includes(id) && f.de.some((d) => tem.nivel[d])) peso = muitos ? 2 : 3.2;
    return { id, peso };
  });
  const saida = [];
  while (saida.length < 3 && pool.length) {
    let t = s.n() * pool.reduce((a, p) => a + p.peso, 0), i = 0;
    while (i < pool.length - 1 && (t -= pool[i].peso) > 0) i++;
    const { id } = pool.splice(i, 1)[0];
    const depois = resumir(somarPoder(poderes, id, niveis));
    saida.push({
      id, niveis, nivel: depois.nivel[id], novo: !tem.nivel[id],
      fusao: Object.keys(FUSOES).find((f) => depois.fusao[f] && !tem.fusao[f]) || null,
      familia: Object.keys(depois.bonus).find((f) => depois.bonus[f] && !tem.bonus[f]) || null,
    });
  }
  return saida;
}

/** @param {import('./poderes.js').Poder[]} l */
export const copiar = (l) => l.map((p) => ({ id: p.id, nivel: p.nivel }));

/** Fecha a sala e devolve a partida pronta para a próxima. @param {Partida} p @param {any} m @returns {Partida} */
export function proximaSala(p, m) {
  return {
    ...p, heroi: m.heroi.tipo, sala: p.sala + 1, marcos: noAndar(p.sala) === B.salasPorAndar ? [...p.marcos, copiar(m.poderes)] : p.marcos, vida: m.heroi.vida, pontos: m.pontos,
    poderes: somarPoder(m.poderes, m.escolha.id, m.escolha.niveis), habitos: somarHabitos(p.habitos, m.habitos),
  };
}

/** @param {Anotacao} a @param {Anotacao} b @returns {Anotacao} */
export function somarHabitos(a, b) {
  const c = anotacaoVazia();
  for (const k of /** @type {(keyof Anotacao)[]} */ (Object.keys(c))) c[k] = Math.round((a[k] + b[k]) * 100) / 100;
  return c;
}
