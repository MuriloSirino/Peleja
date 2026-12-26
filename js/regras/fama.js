// @ts-check
// A dificuldade que a pessoa escolhe (a peleja) e a que ela provoca (a fama).
import { B } from './balanco.js';

/** @typedef {'mansa'|'braba'|'assombrada'} Jeito */

/** @type {Record<Jeito, {nome:string, texto:string}>} */
export const PELEJAS = {
  mansa: { nome: 'Mansa', texto: 'Sempre do mesmo jeito, sem surpresa.' },
  braba: { nome: 'Braba', texto: 'Quanto melhor você vai, mais ela aperta.' },
  assombrada: { nome: 'Assombrada', texto: 'Já começa apertada e não tem dó.' },
};

/** Até onde a fama pode ir: depois da peleja final, ela continua subindo. @param {Jeito} jeito @param {number} trecho */
export const tetoDe = (jeito, trecho = 0) => B.fama.teto[jeito] + trecho * B.fama.porTrecho[jeito];

/**
 * A fama depois de uma sala: sobe com sala limpa sem se ferir, desce para quem apanhou ou está por um fio.
 * @param {{jeito:Jeito, fama:number}} p @param {number} feridas @param {number} vida @param {number} trecho
 */
export function famaDepois(p, feridas, vida, trecho = 0) {
  const muda = !feridas ? 1 : -Number(feridas >= B.fama.alivia) - Number(vida <= B.fama.porUmFio);
  return Math.max(B.fama.comeca[p.jeito], Math.min(tetoDe(p.jeito, trecho), p.fama + muda));
}
