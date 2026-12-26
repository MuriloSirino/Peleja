// @ts-check
// A descida: o que passa de uma sala para outra e o que vai para o save.
import { B } from './balanco.js';
import { criarSorteio, misturar } from './sorteio.js';
import { famaDepois } from './fama.js';
import { PODERES, FUSOES, resumir, somarPoder } from './poderes.js';

/**
 * @typedef {{t:number, dist:number, n:number, esq:number, dir:number, parado:number}} Anotacao
 * @typedef {{semente:number, sala:number, vida:number, pontos:number, primeiro:string,
 *   poderes:import('./poderes.js').Poder[], habitos:Anotacao, heroi:string,
 *   marcos:import('./poderes.js').Poder[][],
 *   fechados:string[], promessas:string[], feitos:{limpas:number, sino:number},
 *   jeito:import('./fama.js').Jeito, fama:number}} Partida
 *   marcos: os poderes que a pessoa tinha ao vencer cada andar
 *   fechados: poderes e fusões que ainda não apareciam para ela; promessas: as que valem nesta descida
 *   feitos: o que as proezas contam de uma sala para outra
 *   jeito: a peleja escolhida; fama: o quanto a horda já aperta
 */

/** Andar de uma sala: 1 = Sertão, 2 = Mata, 3 = Noite; na descida sem fim, eles voltam nessa ordem. @param {number} sala */
export const andarDe = (sala) => (Math.ceil(sala / B.salasPorAndar) - 1) % B.andares + 1;
/** Andares já descidos depois da peleja final: 0 até a sala 15, 1 da 16 à 20... @param {number} sala */
export const trechoDe = (sala) => Math.max(0, Math.ceil(sala / B.salasPorAndar) - B.andares);
/** Posição da sala dentro do andar, de 1 a 5. @param {number} sala */
export const noAndar = (sala) => ((sala - 1) % B.salasPorAndar) + 1;
export const ULTIMA = B.andares * B.salasPorAndar;

/** @returns {Anotacao} */
export const anotacaoVazia = () => ({ t: 0, dist: 0, n: 0, esq: 0, dir: 0, parado: 0 });

/** @param {number} semente @param {boolean} [estreia] a primeira de todas começa com o Rastro de Brasa @param {string} [heroi]
 * @param {string[]} [fechados] @param {string[]} [promessas] @param {import('./fama.js').Jeito} [jeito] @returns {Partida} */
export function novaPartida(semente, estreia = false, heroi = 'zefa', fechados = [], promessas = [], jeito = 'braba') {
  const s = criarSorteio(misturar(semente, 1));
  return {
    semente: semente >>> 0, sala: 1, vida: B.heroi.vida, pontos: 0,
    primeiro: estreia ? 'brasa' : s.um(Object.keys(PODERES).filter((id) => !fechados.includes(id))), poderes: [], habitos: anotacaoVazia(),
    heroi, marcos: [], fechados: [...fechados], promessas: [...promessas], feitos: { limpas: 0, sino: 0 }, jeito, fama: B.fama.comeca[jeito],
  };
}

/**
 * Os três prêmios das portas desta sala. Quem já tem tudo no máximo encontra um coração.
 * @param {Partida} partida @param {import('./poderes.js').Poder[]} poderes @param {number} [quantas]
 * @returns {{id:string, niveis:number, nivel:number, novo:boolean, fusao:string|null, familia:string|null}[]}
 */
export function ofertas(partida, poderes, quantas = 3) {
  const s = criarSorteio(misturar(partida.semente, partida.sala, 31));
  const tem = resumir(poderes, partida.fechados), fechado = (/** @type {string} */ id) => partida.fechados.includes(id);
  const niveis = noAndar(partida.sala) >= B.premioDobrado[partida.jeito] ? 2 : 1; // depois do chefe, prêmio melhor
  const muitos = poderes.length >= B.muitosPoderes;
  const pool = Object.keys(PODERES).filter((id) => !fechado(id) && (tem.nivel[id] || 0) < B.nivelMaximo).map((id) => {
    let peso = tem.nivel[id] ? (muitos ? 1.6 : 0.8) : muitos ? 0.5 : 1; // com muitos, melhor fortalecer os que tem
    // quem completa uma fusão aparece mais
    for (const [n, f] of Object.entries(FUSOES)) if (!fechado(n) && !tem.nivel[id] && f.de.includes(id) && f.de.some((d) => tem.nivel[d])) peso = muitos ? 2 : 3.2;
    return { id, peso };
  });
  const saida = [];
  while (saida.length < quantas && pool.length) {
    let t = s.n() * pool.reduce((a, p) => a + p.peso, 0), i = 0;
    while (i < pool.length - 1 && (t -= pool[i].peso) > 0) i++;
    const { id } = pool.splice(i, 1)[0];
    const depois = resumir(somarPoder(poderes, id, niveis), partida.fechados);
    saida.push({
      id, niveis, nivel: depois.nivel[id], novo: !tem.nivel[id],
      fusao: Object.keys(FUSOES).find((f) => depois.fusao[f] && !tem.fusao[f]) || null,
      familia: Object.keys(depois.bonus).find((f) => depois.bonus[f] && !tem.bonus[f]) || null,
    });
  }
  if (saida.length < quantas) saida.push({ id: 'coracao', niveis: 0, nivel: 0, novo: false, fusao: null, familia: null });
  return saida;
}

/** @param {import('./poderes.js').Poder[]} l */
export const copiar = (l) => l.map((p) => ({ id: p.id, nivel: p.nivel }));

/** Fecha a sala e devolve a partida pronta para a próxima. @param {Partida} p @param {any} m @returns {Partida} */
export function proximaSala(p, m) {
  const e = m.escolha, cura = e && e.id === 'coracao' ? 1 : 0;
  return {
    ...p, sala: p.sala + 1, fama: famaDepois(p, m.feitos.feridas, m.heroi.vida, trechoDe(p.sala)), marcos: noAndar(p.sala) === B.salasPorAndar && p.marcos.length < B.andares ? [...p.marcos, copiar(m.poderes)] : p.marcos, vida: Math.min(B.heroi.vida, m.heroi.vida + cura), pontos: m.pontos,
    feitos: { limpas: m.feitos.feridas ? 0 : p.feitos.limpas + 1, sino: p.feitos.sino + m.feitos.sino },
    poderes: e && !cura ? somarPoder(m.poderes, e.id, e.niveis) : copiar(m.poderes), habitos: somarHabitos(p.habitos, m.habitos),
  };
}

/** @param {Anotacao} a @param {Anotacao} b @returns {Anotacao} */
export function somarHabitos(a, b) {
  const c = anotacaoVazia();
  for (const k of /** @type {(keyof Anotacao)[]} */ (Object.keys(c))) c[k] = Math.round((a[k] + b[k]) * 100) / 100;
  return c;
}
