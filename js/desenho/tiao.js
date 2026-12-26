// @ts-check
// Tião, sanfoneiro: chapéu de palha, colete e a sanfona no peito. Pés em (0,0), olhando para a direita.
import { papel as P, tinta as T, perigo as V, poli, massa, risco, talho, bola, estrela } from './tinta.js';

/** @typedef {CanvasRenderingContext2D} C */

/** Sanfona aberta em "l" para cada lado. @param {C} c @param {number} l @param {string} K @param {number} arco quanto o fole curva */
function sanfona(c, l, K, arco) {
  const n = 7;
  // fole em dobras
  const cima = [], baixo = [];
  for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2), x = -l + t * l * 2, y = -Math.sin(t * Math.PI) * arco, d = i % 2 ? 0 : 2.6; cima.push(x, -11 + y - d); baixo.unshift(x, 11 + y + d); }
  poli(c, [...cima, ...baixo], K);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = -l + t * l * 2, y = -Math.sin(t * Math.PI) * arco; risco(c, [x, -9 + y, x, 9 + y], Math.min(2.6, l * 0.12), P); }
  // caixas: baixos de um lado, teclas do outro
  poli(c, [-l - 10, -13, -l + 1, -14, -l + 1, 14, -l - 10, 13], K); poli(c, [l - 1, -14, l + 11, -13, l + 11, 13, l - 1, 14], K);
  for (let y = -9; y < 11; y += 4.6) { bola(c, -l - 6.6, y, 1.2, P); bola(c, -l - 2.8, y, 1.2, P); talho(c, l + 3, y, l + 9.4, y, 2.2, P); }
}

/** Mesmas poses dos outros heróis. @param {C} c @param {{cor:string, sombra?:boolean, passo?:number, golpe?:number, respira?:number, dor?:boolean, semChapeu?:boolean, cansada?:boolean, saco?:boolean}} o */
export function tiao(c, o) {
  const K = o.cor, mal = !!o.sombra, passo = o.passo ?? -1, golpe = o.golpe ?? -1, resp = o.respira ? 1 : 0;
  const ps = [[-10, 0, 9, -6], [-3, -3, 5, 0], [9, -6, -9, 0], [4, 0, -3, -4]][passo] || (golpe === 1 ? [-11, 0, 11, -4] : [-7, 0, 8, 0]);
  c.save();
  if (o.dor) { c.translate(-3, 0); c.rotate(-0.16); }
  if (o.cansada) c.translate(0, 5);
  // calça larga, arregaçada, e pés de alpercata
  for (const [dx, dy, q] of [[ps[0], ps[1], -1], [ps[2], ps[3], 1]]) {
    const qx = q * 5.5, px = dx + qx * 0.35;
    poli(c, [qx - 6.4, -28, qx + 6.4, -28, px + 7.4, dy - 8, px - 7.4, dy - 8], K); poli(c, [px - 3, dy - 9, px + 3, dy - 9, px + 3.4, dy - 3, px + 9, dy, px - 4, dy], K);
    talho(c, px - 6.4, dy - 10, px + 6.4, dy - 10.4, 1.9, P); talho(c, px - 2, dy - 3.6, px + 5, dy - 2.4, 1.2, P); risco(c, [qx, -24, (qx + px) / 2 + 1, -16 + dy * 0.5], 1.4, P);
  }
  c.translate(0, (passo === 1 || passo === 3 ? -2.5 : 0) + resp); if (golpe >= 0) c.rotate([0.05, -0.07, 0.03][golpe]);
  // camisa e colete listrado
  poli(c, [-13, -57, 13, -57, 15, -42, 12.5, -24, -12.5, -24, -15, -42], K);
  for (const x of [-9, 9]) { talho(c, x, -30, x * 0.96, -25, 1.8, P); talho(c, x * 0.5, -29, x * 0.5, -25, 1.8, P); }
  if (o.saco) { massa(c, [-15, -56, -33, -62, -40, -48, -34, -35, -19, -36], T); risco(c, [-19, -54, -14, -57], 3, P); estrela(c, -29, -48, 5, V); }
  // cabeça: rosto comprido, cavanhaque e sorriso
  massa(c, [-9, -77, 11, -77, 11.6, -66, 7.6, -57, 1.4, -53, -5.4, -57, -10, -66], K);
  massa(c, [-6.4, -74, 9, -74, 9.4, -66, 6, -60, 1.4, -58, -4, -60, -7.4, -66], P);
  const O = mal ? V : K;
  if (o.dor || o.cansada) for (const x of [-1.8, 5.4]) { risco(c, [x - 1.7, -70, x + 1.7, -67], 1.4, O); risco(c, [x + 1.7, -70, x - 1.7, -67], 1.4, O); }
  else if (mal) { poli(c, [-5, -71.4, 0.6, -68.6, -0.4, -66.8, -4.6, -67.8], O); poli(c, [8.8, -71.4, 3.2, -68.6, 4.2, -66.8, 8.4, -67.8], O); }
  else { risco(c, [-4.2, -67.6, -1.8, -70.4, 0.6, -67.6], 1.8, O); risco(c, [3.2, -67.6, 5.6, -70.4, 8, -67.6], 1.8, O); } // toca de olhos fechados
  talho(c, 1.8, -67.4, 2.7, -64.6, 1, K); massa(c, [-3, -63.6, 2, -62, 7, -63.6, 4.6, -60.8, -0.4, -60.8], K); if (!mal) talho(c, -1, -62.6, 5, -62.6, 1.2, P);
  poli(c, [-2, -59, 5, -59, 1.6, -52], K);
  // lenço no pescoço
  massa(c, [-9, -58.6, 1, -54, 11, -58.6, 9, -51.6, 1, -48.6, -8, -51.6], K); risco(c, [-6.4, -55.6, 1, -51.8, 8.6, -55.6], 1.5, P);
  // chapéu de palha, copa reta e fita
  if (!o.semChapeu) {
    c.save(); c.translate(1, -74); c.rotate(golpe === 1 ? 0.12 : -0.1);
    massa(c, [-22, 2.6, -21, -3.6, -10, -5, 0, -5.4, 10, -5, 21, -3.6, 22, 2.6, 10, 0.6, -10, 0.6], K);
    poli(c, [-11.6, -3.6, -10.4, -17.6, 10.4, -17.6, 11.6, -3.6], K);
    talho(c, -11, -6.4, 11, -6.4, 2.6, P); for (const x of [-7, -2.4, 2.4, 7]) { risco(c, [x - 1.6, -16, x + 1.6, -10], 1.1, P); risco(c, [x + 1.6, -16, x - 1.6, -10], 1.1, P); }
    risco(c, [-18, -1.4, 0, -3, 18, -1.4], 1.1, P); for (const x of [-20, -15, 15, 20]) talho(c, x, 0, x * 1.1, 4.6, 1.8, K);
    if (mal) { poli(c, [-10.6, -15, -13, -29, -7, -23, 0, -33.5, 7, -23, 13, -29, 10.6, -15], T); risco(c, [-9.5, -18.6, 0, -20.6, 9.5, -18.6], 1.5, P); bola(c, 0, -25, 1.5, V); }
    c.restore();
  } else for (const [x, y] of [[-8, -75], [-4, -79], [1, -80], [6, -79], [10, -75]]) bola(c, x, y, 4.6, K); // cabelo crespo
  // sanfona: fecha, abre de vez, volta
  const l = o.cansada ? 17 : [9, 6, 25, 16][golpe + 1], y = -40 + (o.cansada ? 9 : golpe === 1 ? -3 : 0);
  risco(c, [-12, -54, -l - 10, -48, -l - 5, y + 2], 7.4, K); risco(c, [12, -54, l + 11, -48, l + 6, y + 2], 7.4, K);
  c.save(); c.translate(0, y); c.rotate(golpe === 1 ? -0.1 : o.cansada ? 0.12 : 0);
  // papel em volta, para a sanfona não sumir no colete
  poli(c, [-l - 12, -16, l + 13, -16, l + 13, 16, -l - 12, 16], P); sanfona(c, l, K, golpe === 1 ? 7 : o.cansada ? -5 : 0);
  bola(c, -l - 5, 3, 4, K); bola(c, l + 6, 3, 4, K); talho(c, l + 3, 2, l + 9, 2.4, 1.2, P); talho(c, -l - 8, 2, -l - 2, 2.4, 1.2, P);
  c.restore();
  c.restore();
}

/** Chapéu de palha solto. @param {C} c @param {string} K */
export function palha(c, K) {
  massa(c, [-23, 6, -22, 0, -11, -1.6, 0, -2, 11, -1.6, 22, 0, 23, 6, 11, 4, -11, 4], K); poli(c, [-12, 0, -11, -15, 11, -15, 12, 0], K); talho(c, -11, -3, 11, -3, 2.6, P);
  for (const x of [-7, -2.4, 2.4, 7]) { risco(c, [x - 1.6, -13, x + 1.6, -7], 1.1, P); risco(c, [x + 1.6, -13, x - 1.6, -7], 1.1, P); }
}
