// @ts-check
// Quitéria, rezadeira: lenço na cabeça, xale de franja, saia rodada e um galho de arruda. Pés em (0,0), olhando para a direita.
import { papel as P, tinta as T, perigo as V, poli, massa, risco, talho, bola, estrela } from './tinta.js';

/** @typedef {CanvasRenderingContext2D} C */

/** Galho com folhas miúdas, da mão (0,0) para cima. @param {C} c @param {string} K @param {number} t tamanho */
export function galho(c, K, t = 1) {
  risco(c, [0, 6 * t, 1, -8 * t, 0, -20 * t], 2.4 * t, K);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const y = (-3 - i * 4.4) * t, x = s * (8.6 - i * 0.9) * t; massa(c, [0, y, x * 0.5, y - 6 * t, x, y - 6.6 * t, x * 0.9, y - 1.4 * t], K); }
  massa(c, [-2.4 * t, -19 * t, 0, -28 * t, 2.4 * t, -19 * t], K);
}

/** Mesmas poses dos outros heróis. @param {C} c @param {{cor:string, sombra?:boolean, passo?:number, golpe?:number, respira?:number, dor?:boolean, semChapeu?:boolean, cansada?:boolean, saco?:boolean}} o */
export function quiteria(c, o) {
  const K = o.cor, mal = !!o.sombra, passo = o.passo ?? -1, golpe = o.golpe ?? -1, resp = o.respira ? 1 : 0;
  const ps = [[-8, 0, 8, -4], [-3, -2, 4, 0], [8, -4, -8, 0], [3, 0, -3, -3]][passo] || [-6, 0, 7, 0];
  const bal = [3, 1, -3, -1][Math.max(0, passo)] * (passo < 0 ? 0 : 1);
  c.save();
  if (o.dor) { c.translate(-3, 0); c.rotate(-0.16); }
  if (o.cansada) c.translate(0, 5);
  // pés descalços aparecem sob a saia
  for (const [dx, dy] of [[ps[0], ps[1]], [ps[2], ps[3]]]) massa(c, [dx - 4, dy - 7, dx + 3, dy - 7, dx + 9, dy - 2, dx + 9, dy + 0.4, dx - 5, dy + 0.4], K);
  c.translate(0, (passo === 1 || passo === 3 ? -2 : 0) + resp);
  // saia rodada, em três babados
  poli(c, [-9, -36, 9, -36, 15 + bal * 0.4, -20, 22 + bal, -5, 14 + bal, -7, 8 + bal, -3.4, 1 + bal, -6.6, -6 + bal, -3.4, -13 + bal, -7, -21 + bal, -5, -15 + bal * 0.4, -20], K);
  risco(c, [-13, -22, bal * 0.5, -18, 13.6, -22], 1.9, P); risco(c, [-17 + bal * 0.7, -13, bal, -9.4, 18 + bal * 0.7, -13], 1.9, P);
  for (const x of [-10, -3.4, 3.4, 10]) { talho(c, x * 0.8, -32, x, -24, 1.5, P); bola(c, x * 1.1 + bal * 0.6, -16.4, 1.5, P); }
  if (o.saco) { massa(c, [-15, -54, -33, -60, -40, -46, -34, -33, -19, -34], T); risco(c, [-19, -52, -14, -55], 3, P); estrela(c, -29, -46, 5, V); }
  // xale cruzado com franja
  massa(c, [-9, -58, 9, -58, 17, -48, 14, -33, 5, -31, 0, -27, -5, -31, -14, -33, -17, -48], K);
  risco(c, [-12, -52, -4, -42, 6, -32], 2, P); risco(c, [12, -52, 5, -45, 1, -41], 2, P);
  for (let i = 0; i < 6; i++) { const x = -13 + i * 5.2, y = -32 + (2.5 - Math.abs(i - 2.5)) * 1.7; talho(c, x, y - 1, x - 0.6, y + 7, 2.2, K); }
  for (const [x, y] of [[-11, -44], [-7, -37], [11, -43], [9, -36]]) estrela(c, x, y, 2.4, P, 4, 0.3);
  // rosto fino, de idade
  massa(c, [-9, -75, 11, -75, 12, -65, 7, -56.4, 1, -54.6, -6, -57, -10, -65], K);
  massa(c, [-5.6, -72, 9, -72, 9.6, -65, 6, -59.4, 1.4, -57.6, -3.6, -59.6, -6.6, -65], P);
  const O = mal ? V : K;
  if (o.dor || o.cansada) for (const x of [-1.4, 5.6]) { risco(c, [x - 1.7, -68, x + 1.7, -65], 1.4, O); risco(c, [x + 1.7, -68, x - 1.7, -65], 1.4, O); }
  else {
    poli(c, mal ? [-4.6, -69.6, 1, -66.8, 0, -65, -4.2, -66] : [-4, -67.8, -1.6, -68.8, 0.6, -67.2, -1.4, -65.4], O); poli(c, mal ? [9, -69.6, 3.4, -66.8, 4.4, -65, 8.6, -66] : [8, -67.8, 5.6, -68.8, 3.4, -67.2, 5.4, -65.4], O);
    risco(c, [-4.8, -70.4, 0.6, -69.8], 1.2, K); risco(c, [8.8, -70.4, 3.6, -69.8], 1.2, K);
  }
  talho(c, 1.8, -66, 2.8, -62.8, 1, K); risco(c, [-0.6, -60.6, 2.2, -61.2, 5, -60.6], 1.3, mal ? V : K); for (const s of [-1, 1]) talho(c, 2.2 + s * 4.4, -63.4, 2.2 + s * 5.6, -60.8, 0.9, K); // rugas
  if (!o.semChapeu) {
    // lenço amarrado, com ponta atrás
    massa(c, [-11, -62, -13.4, -73, -8, -83, 2, -86, 11, -82, 14, -72, 11, -65, 9.4, -72, 2, -75.6, -5, -73, -7, -62], K);
    massa(c, [-10, -72, -22 - bal, -71, -28 - bal, -60, -20, -61, -9, -64], K); talho(c, -12, -69, -23 - bal, -64, 1.9, P);
    risco(c, [-10, -74, 2, -80.6, 12, -74], 1.8, P); for (const [x, y] of [[-6, -80], [1, -83], [8, -80]]) bola(c, x, y, 1.2, P);
    if (mal) { poli(c, [-10, -80, -13, -95, -6.4, -89, 1, -100, 8, -89, 14.6, -95, 12, -80, 1, -84], T); risco(c, [-9, -84, 1, -87, 11, -84], 1.5, P); bola(c, 1, -91.4, 1.5, V); }
  } else { massa(c, [-10, -66, -11, -76, -4, -82, 6, -82, 12, -76, 11, -68, 6, -74, -4, -74], K); bola(c, -9, -80, 6, K); risco(c, [-13, -82, -9, -78.6, -5, -82], 1.3, P); }
  // terço na mão de trás
  risco(c, [-12, -50, -20, -42, -16, -34], 6.4, K); bola(c, -16, -34, 3.8, K); for (let i = 0; i < 5; i++) bola(c, -18.4 + i * 1.2 + (i % 2), -29 + i * 3.4, 1.7, K); poli(c, [-14.4, -13, -12.6, -13, -12.6, -11, -10.6, -11, -10.6, -9.4, -12.6, -9.4, -12.6, -6, -14.4, -6, -14.4, -9.4, -16.4, -9.4, -16.4, -11, -14.4, -11], K);
  // braço do galho
  const B = [{ mao: [21, -46], a: 0.25 }, { mao: [9, -78], a: -0.5 }, { mao: [31, -58], a: 1 }, { mao: [23, -38], a: 1.5 }][o.cansada ? 3 : golpe + 1];
  risco(c, [11, -51, (11 + B.mao[0]) / 2 + 4, (-51 + B.mao[1]) / 2 + (golpe === 0 ? 0 : 5), B.mao[0], B.mao[1]], 6.8, K);
  c.save(); c.translate(B.mao[0], B.mao[1]); c.rotate(B.a); galho(c, K); bola(c, 0, 1, 4, K); talho(c, -2.6, 0.6, 2.8, 0.2, 1.2, P); c.restore();
  c.restore();
}

/** Lenço solto. @param {C} c @param {string} K */
export function lenco(c, K) {
  massa(c, [-19, 5, -14, -9, 0, -16, 14, -9, 19, 5, 8, 1, 0, 6, -8, 1], K); risco(c, [-12, -3, 0, -9.6, 12, -3], 1.8, P); for (const [x, y] of [[-7, -9], [0, -12.4], [7, -9]]) bola(c, x, y, 1.3, P);
  massa(c, [-16, 3, -25, 1, -27, 9, -17, 8], K); massa(c, [16, 3, 25, 1, 27, 9, 17, 8], K);
}
