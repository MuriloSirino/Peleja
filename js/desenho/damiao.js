// @ts-check
// Damião, vaqueiro: gibão de couro, chapéu redondo e laço. Pés em (0,0), olhando para a direita.
import { COR, perigo as V, poli, massa, risco, talho, bola, estrela } from './tinta.js';

/** @typedef {CanvasRenderingContext2D} C */
const { papel: P, tinta: T } = COR;

/** Rolo de corda. @param {C} c @param {number} x @param {number} y @param {number} r @param {string} K */
function rolo(c, x, y, r, K) {
  c.beginPath(); c.ellipse(x, y, r * 0.8, r, 0.2, 0, 7); c.strokeStyle = K; c.lineWidth = r * 0.62; c.stroke();
  for (const q of [0.88, 1.1]) { c.beginPath(); c.ellipse(x, y, r * 0.8 * q, r * q, 0.2, 0, 7); c.strokeStyle = P; c.lineWidth = 1.1; c.stroke(); }
}

/**
 * Mesmas poses de Zefa, para herói, rival e chefe usarem o mesmo código de cena.
 * @param {C} c @param {{cor:string, sombra?:boolean, passo?:number, golpe?:number, respira?:number, dor?:boolean, semChapeu?:boolean, cansada?:boolean, saco?:boolean}} o
 */
export function damiao(c, o) {
  const K = o.cor, mal = !!o.sombra, passo = o.passo ?? -1, golpe = o.golpe ?? -1, resp = o.respira ? 1 : 0;
  const ps = [[-10, 0, 9, -5], [-3, -3, 5, 0], [9, -5, -9, 0], [4, 0, -3, -4]][passo] || [-8, 0, 8, 0];
  c.save();
  if (o.dor) { c.translate(-3, 0); c.rotate(-0.16); }
  if (o.cansada) c.translate(0, 5);
  // perneiras largas, com franja, e botas
  for (const [dx, dy, q] of [[ps[0], ps[1], -1], [ps[2], ps[3], 1]]) {
    const qx = q * 6;
    poli(c, [qx - 6, -28, qx + 6, -28, dx + qx * 0.35 + 6.4, dy - 5, dx + qx * 0.35 + 11, dy, dx + qx * 0.35 - 5.4, dy, dx + qx * 0.35 - 6.4, dy - 6], K);
    for (let i = 0; i < 3; i++) { const k = 0.2 + i * 0.27; talho(c, qx + (dx * 0.8 - qx * 0.5) * k - 4, -26 + (20 + dy) * k, qx + (dx * 0.8 - qx * 0.5) * k + 5, -27.5 + (20 + dy) * k, 1.8, P); }
    talho(c, dx + qx * 0.35 - 5, dy - 6, dx + qx * 0.35 + 6, dy - 6.6, 1.8, P);
  }
  c.translate(0, (passo === 1 || passo === 3 ? -2.5 : 0) + resp);
  const aba = [0, 3, -1, 2][Math.max(0, passo)] + (golpe >= 0 ? 3 : 0);
  // braço de trás
  if (golpe < 0) massa(c, [-12, -53, -22, -47, -25 - (passo === 2 ? 3 : 0), -34, -20, -28, -14, -34, -10, -44], K);
  // gibão aberto embaixo, em duas abas
  poli(c, [-14, -57, 14, -57, 17, -44, 14, -34, 19 + aba * 0.4, -19, 12, -20.5, 3, -29, 0, -25, -3, -29, -12, -20.5, -21 - aba, -18, -14, -34, -17, -44], K);
  for (const s of [-1, 1]) { risco(c, [s * 12.5, -34, s * 16, -21.5], 1.5, P); risco(c, [s * 11, -53, s * 13.4, -44, s * 10.6, -35], 1.4, P); }
  // peitoral de couro com desenho de goiva
  poli(c, [-8, -56, 8, -56, 9, -40, 0, -32, -9, -40], P); poli(c, [-6, -54.4, 6, -54.4, 7, -40.8, 0, -34.6, -7, -40.8], K);
  estrela(c, 0, -46.5, 5, P, 4, 0.42); bola(c, 0, -46.5, 1.2, K);
  for (const x of [-4.6, 4.6]) talho(c, x, -53, x * 1.1, -41, 1.1, P);
  // cabeça: rosto largo e bigode
  massa(c, [-10, -76, 11, -76, 12.4, -66, 9, -58, 1, -55.6, -7.6, -58, -11, -66], K);
  massa(c, [-7, -74, 9.4, -74, 10, -66, 7, -60.4, 1, -58.6, -5.2, -60.6, -8, -66], P);
  const O = mal ? V : K;
  if (o.dor || o.cansada) for (const x of [-1.8, 5.4]) { risco(c, [x - 1.7, -70.6, x + 1.7, -67.6], 1.4, O); risco(c, [x + 1.7, -70.6, x - 1.7, -67.6], 1.4, O); }
  else {
    poli(c, mal ? [-5, -72, 0.6, -69.2, -0.4, -67.4, -4.6, -68.4] : [-4, -70.4, 0.3, -69.8, 0, -67.6, -3.2, -67.6], O);
    poli(c, mal ? [8.8, -72, 3.2, -69.2, 4.2, -67.4, 8.4, -68.4] : [8, -70.4, 3.6, -69.8, 3.9, -67.6, 7.2, -67.6], O);
    risco(c, [-5.4, -72.6, 0.8, -71.6], 1.7, K); risco(c, [9, -72.6, 3, -71.6], 1.7, K);
  }
  talho(c, 1.8, -68, 2.7, -65.4, 1, K);
  massa(c, [-5.6, -62.4, -2.6, -65.6, 2.2, -64.6, 7, -65.6, 10, -62.4, 6, -62.8, 2.2, -62.4, -1.6, -62.8], K); // bigode
  // barbicacho
  risco(c, [-8.6, -70, -5, -60, 1, -56.8], 1.2, K); risco(c, [10.6, -70, 7, -60, 1, -56.8], 1.2, K);
  // chapéu de couro redondo, aba curta
  if (!o.semChapeu) {
    c.save(); c.translate(0.8, -74); if (golpe >= 0) c.rotate(golpe === 1 ? 0.09 : -0.06);
    massa(c, [-19, 3.4, -22, -1.6, -12, -4.4, 0, -5.4, 12, -4.4, 22, -1.6, 19, 3.4, 8, 0.8, -8, 0.8], K);
    massa(c, [-13, -2.6, -13.6, -12, -7, -20, 0, -21.4, 7, -20, 13.6, -12, 13, -2.6, 0, -4.4], K);
    risco(c, [-12.4, -5.4, 0, -8, 12.4, -5.4], 1.7, P); risco(c, [-16.6, 0.4, 0, -2.2, 16.6, 0.4], 1.1, P);
    for (const x of [-7, 0, 7]) risco(c, [x * 0.5, -19.6, x, -10], 1.2, P);
    if (mal) {
      poli(c, [-11, -17, -13, -30, -7, -24, 0, -34.5, 7, -24, 13, -30, 11, -17], T);
      risco(c, [-9.5, -20.4, 0, -22.8, 9.5, -20.4], 1.5, P); bola(c, 0, -26.8, 1.5, V);
    }
    c.restore();
  } else massa(c, [-10, -72, -9, -80, 1, -83, 11, -79, 12, -71, 0, -76], K);
  if (o.saco) { massa(c, [-15, -56, -33, -62, -40, -48, -34, -35, -19, -36], T); risco(c, [-19, -54, -14, -57], 3, P); estrela(c, -29, -48, 5, V); }
  // braço do laço
  const B = [
    { om: [11, -53], mao: [21, -37] }, // descanso, rolo na mão
    { om: [9, -54], mao: [13, -76] }, // roda por cima da cabeça
    { om: [12, -53], mao: [31, -51] }, // solta
    { om: [10, -51], mao: [-3, -42] }, // puxa
  ][o.cansada ? 0 : golpe + 1];
  risco(c, [B.om[0], B.om[1], (B.om[0] + B.mao[0]) / 2 + 5, (B.om[1] + B.mao[1]) / 2 + (golpe === 0 ? 0 : 5), B.mao[0], B.mao[1]], 8.4, K);
  if (golpe === 0) { c.beginPath(); c.ellipse(8, -99, 27, 7.5, -0.08, 0, 7); c.strokeStyle = K; c.lineWidth = 3.4; c.stroke(); risco(c, [B.mao[0], B.mao[1], 17, -88, 14, -92], 2.8, K); }
  else if (golpe < 0) rolo(c, B.mao[0] + 1, B.mao[1] + 9, 9, K);
  bola(c, B.mao[0], B.mao[1], 4.4, K); talho(c, B.mao[0] - 3, B.mao[1] - 1, B.mao[0] + 3, B.mao[1] - 1.4, 1.2, P);
  c.restore();
}
