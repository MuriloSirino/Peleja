// @ts-check
// Figuras do baú: um selo para cada Promessa e o rosto de cada herói.
import { COR, tinta as T, papel as P, perigo as V, gravar, massa, poli, talho, risco, bola, estrela } from './tinta.js';
import { chama } from './bonecos.js';
import { DESENHO } from './gravuras.js';

/** @type {Record<string, (c:CanvasRenderingContext2D)=>void>} */
const SELOS = {
  cerco(c) {
    bola(c, 0, 0, 4.6, T);
    for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3 + 0.26); poli(c, [7.5, 0, 18, -5.6, 15.4, 0, 18, 5.6], i % 2 ? V : T); c.restore(); }
  },
  jejum(c) {
    massa(c, [0, 15, -15, 1, -15, -10, -6, -14, 0, -6, 6, -14, 15, -10, 15, 1], T); massa(c, [0, 11, -11.4, 0, -11.4, -8, -5.6, -10.4, 0, -2.6, 5.6, -10.4, 11.4, -8, 11.4, 0], P);
    c.save(); c.rotate(-0.72); poli(c, [-21, -2.8, 21, -2.8, 21, 2.8, -21, 2.8], V); c.restore();
  },
  visita(c) {
    massa(c, [-15, 17, -15, -8, -9, -17, 0, -20, 9, -17, 15, -8, 15, 17], T); poli(c, [-10, 17, -10, -7, 0, -15.4, 10, -7, 10, 17], P);
    massa(c, [-7, 17, -6, 2, 0, -8, 6, 2, 7, 17], T); bola(c, -2.4, 0, 1.4, V); bola(c, 2.4, 0, 1.4, V); talho(c, -3, 9, 3, 9, 1.8, P);
  },
  encanto(c) {
    for (const [x, y, r] of [[0, -8, 1], [-10, 9, 0.8], [10, 9, 0.8]]) { c.save(); c.translate(x, y); c.scale(r, r); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; talho(c, Math.cos(a) * 8, Math.sin(a) * 8, Math.cos(a) * 12.6, Math.sin(a) * 12.6, 3, V); } bola(c, 0, 0, 6, T); bola(c, -1.6, -1, 1.2, P); bola(c, 2, -1, 1.2, P); c.restore(); }
  },
  ira(c) {
    for (const s of [-1, 1]) chama(c, s * 9, -6, 15, s > 0 ? 1 : 0, false);
    massa(c, [-15, -5, -9, -11, 9, -11, 15, -5, 13, 9, 5, 18, -5, 18, -13, 9], T);
    for (const s of [-1, 1]) { poli(c, [s * 10.4, -4.6, s * 2, 0.6, s * 9, 3.6], P); bola(c, s * 6.8, 0.6, 1.3, V); } risco(c, [-6, 11.4, 0, 8.6, 6, 11.4], 2.2, P);
  },
  porteira(c) {
    for (const [x, cheia] of [[-13.6, 1], [0, 1], [13.6, 0]]) {
      massa(c, [x - 5.6, 14, x - 5.6, -5, x - 3.6, -11.4, x, -14, x + 3.6, -11.4, x + 5.6, -5, x + 5.6, 14], T);
      if (cheia) poli(c, [x - 2.6, 14, x - 2.6, -5, x, -9, x + 2.6, -5, x + 2.6, 14], P); else { talho(c, x - 7, -10, x + 7, 10, 4, V); talho(c, x + 7, -10, x - 7, 10, 4, V); }
    }
    poli(c, [-21, 13, 21, 13, 19, 18, -19, 18], T);
  },
};

/** Selo de uma Promessa. @param {string} id @param {number} res */
export const selo = (id, res) => gravar({ x: -22, y: -24, l: 44, a: 46, res, faz: SELOS[id], semente: id.length * 5 + 2, contorno: 0 }).img;

/** Rosto do herói; quem ainda não chegou é só um vulto. @param {string} h @param {boolean} chegou @param {number} res */
export const rosto = (h, chegou, res) => gravar({
  x: -22, y: -24, l: 44, a: 46, res, semente: 9, contorno: 0,
  faz(c) { c.save(); c.translate(0, h === 'zefa' ? 58 : 60); c.scale(0.86, 0.86); DESENHO[h][1](c, { cor: chegou ? COR.heroi : COR.tinta, sombra: !chegou }); c.restore(); if (!chegou) estrela(c, 15, -16, 5, V, 5, 0.42); },
}).img;
