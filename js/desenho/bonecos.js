// @ts-check
// Os personagens, desenhados por código. Pés no ponto (0,0), olhando para a direita.
import { COR, papel as P, tinta as T, perigo as V, poli, massa, risco, talho, bola, estrela } from './tinta.js';

/** @typedef {CanvasRenderingContext2D} C */

/** Labareda. @param {C} c @param {number} x @param {number} y @param {number} h @param {number} q quadro 0..2 @param {boolean} [miolo] */
export function chama(c, x, y, h, q, miolo = true) {
  const b = [0, 1.6, -1.6][q % 3], l = h * 0.36;
  massa(c, [x - l * 0.55, y, x - l * 1.05, y - h * 0.3, x - l * 0.75 + b, y - h * 0.62, x - l * 0.35, y - h * 0.5, x - l * 0.1 + b * 1.4, y - h * 1.08, x + l * 0.45, y - h * 0.6, x + l * 0.8 - b, y - h * 0.8, x + l * 1.05, y - h * 0.3, x + l * 0.55, y], V);
  if (!miolo) return;
  massa(c, [x, y - h * 0.02, x - l * 0.55, y - h * 0.2, x - l * 0.1 + b * 0.6, y - h * 0.56, x + l * 0.45, y - h * 0.2], T);
  massa(c, [x, y - h * 0.07, x - l * 0.26, y - h * 0.2, x + b * 0.4, y - h * 0.41, x + l * 0.2, y - h * 0.18], P);
}

/**
 * Zefa: heroína (azul), rival e chefe (preto, com coroa e olhos vermelhos).
 * @param {C} c @param {{cor:string, sombra?:boolean, passo?:number, golpe?:number, respira?:number, dor?:boolean, semChapeu?:boolean, cansada?:boolean, saco?:boolean}} o
 *   passo 0..3 (ou -1 parada), golpe 0..2 (ou -1)
 */
export function zefa(c, o) {
  const K = o.cor, mal = !!o.sombra, passo = o.passo ?? -1, golpe = o.golpe ?? -1;
  const resp = o.respira ? 1 : 0;
  const ps = [[-9, 0, 8, -5], [-3, -3, 4, 0], [8, -5, -8, 0], [3, 0, -3, -4]][passo] || [-7, 0, 7, 0];
  const pulo = passo === 1 || passo === 3 ? -2.5 : 0;
  c.save();
  if (o.dor) { c.translate(-3, 0); c.rotate(-0.16); }
  if (o.cansada) c.translate(0, 5);
  // pernas, perneiras de couro e alpercatas
  for (const [dx, dy, q] of [[ps[0], ps[1], -1], [ps[2], ps[3], 1]]) {
    const qx = q * 5.5;
    poli(c, [qx - 5, -26, qx + 5, -26, dx + qx * 0.35 + 4.6, dy - 4, dx + qx * 0.35 + 9, dy, dx + qx * 0.35 - 4.6, dy, dx + qx * 0.35 - 4.2, dy - 6], K);
    talho(c, qx * 0.8 + dx * 0.55 - 4, dy * 0.6 - 13, qx * 0.8 + dx * 0.55 + 5, dy * 0.6 - 14.5, 2, P);
    talho(c, dx + qx * 0.35 - 4, dy - 6.5, dx + qx * 0.35 + 5, dy - 7, 1.8, P);
  }
  c.translate(0, pulo + resp);
  // lenço ao vento
  const vento = [0, 3, -2, 2][Math.max(0, passo)] + (golpe >= 0 ? 4 : 0) + resp * 1.5;
  massa(c, [-6, -60, -18, -63 + vento * 0.4, -29, -59 + vento, -38, -63 + vento * 1.6, -35, -53 + vento, -23, -50 + vento * 0.6, -8, -53], mal ? T : K);
  talho(c, -12, -58, -32, -58 + vento * 1.1, 2.4, P);
  for (const x of [-16, -23, -30]) bola(c, x, -54.5 + vento * 0.7, 1.1, P);
  // braço de trás
  if (golpe !== 1) massa(c, [-10, -52, -19, -46, -22 - (passo === 2 ? 3 : 0), -35, -17, -30, -12, -36, -9, -44], K);
  // vestido de couro
  poli(c, [-11, -55, 11, -55, 13.5, -42, 11, -35, 21, -20, 13, -22.5, 7, -19, 0, -22.5, -7, -19, -13, -22.5, -21, -20, -11, -35, -13.5, -42], K);
  risco(c, [-17.5, -24.5, 0, -29, 17.5, -24.5], 1.7, P);
  for (const x of [-12, -6, 0, 6, 12]) bola(c, x, -23.2 - (12 - Math.abs(x)) * 0.13, 0.95, P);
  // cartucheiras cruzadas
  risco(c, [-10, -53, 10, -36], 3.6, P); risco(c, [10, -53, -10, -36], 3.6, P);
  risco(c, [-10, -53, 10, -36], 1.3, K); risco(c, [10, -53, -10, -36], 1.3, K);
  risco(c, [-11, -35.5, 11, -35.5], 3.2, P);
  poli(c, [-3, -38.4, 3, -38.4, 3, -32.6, -3, -32.6], K); estrela(c, 0, -35.5, 2.2, P);
  // embornal
  massa(c, [-15, -39, -6, -39, -5, -28, -16, -28], K); risco(c, [-15.5, -36, -10, -33.5, -5.5, -36], 1.4, P); estrela(c, -10.5, -31, 1.8, P, 4, 0.3);
  // cabeça e tranças
  massa(c, [-9, -73, -13, -64, -12, -55, -8.5, -54, -8, -63], K); massa(c, [10, -73, 12.5, -65, 11, -57, 8, -57, 8, -66], K);
  massa(c, [-9.5, -76, 11, -76, 12, -66, 7.5, -57.5, 0, -56, -7, -58, -10.5, -66], K);
  massa(c, [-6.5, -73, 9, -73, 9.6, -66, 6.2, -60, 1, -58.6, -4.5, -60.4, -7.4, -66], P);
  const O = mal ? V : K;
  if (o.dor || o.cansada) {
    for (const x of [-1.8, 5.2]) { risco(c, [x - 1.7, -68.6, x + 1.7, -65.6], 1.4, O); risco(c, [x + 1.7, -68.6, x - 1.7, -65.6], 1.4, O); }
    bola(c, 2, -61.6, 2, K, 1.4);
  } else {
    poli(c, mal ? [-5, -70, 0.6, -67.2, -0.4, -65.4, -4.6, -66.4] : [-4.4, -68.6, 0.4, -67.8, 0, -65.4, -3.4, -65.4], O);
    poli(c, mal ? [8.4, -70, 3, -67.2, 4, -65.4, 8, -66.4] : [7.8, -68.6, 3.2, -67.8, 3.6, -65.4, 6.9, -65.4], O);
    risco(c, [-5, -70.6, 0.8, -69.4], 1.3, K); risco(c, [8.4, -70.6, 2.8, -69.4], 1.3, K);
    risco(c, mal ? [-1, -61, 2, -62.4, 5, -61] : [-0.6, -62, 2.2, -61, 5, -62.3], 1.3, mal ? V : K);
    talho(c, 1.6, -66, 2.4, -63.4, 1, K);
  }
  // laço do lenço no pescoço
  massa(c, [-10, -59, 0, -55.5, 10.5, -59, 9, -52, 0, -49, -9, -52], mal ? T : K); risco(c, [-8, -56, 0, -52.6, 8.5, -56], 1.6, P);
  for (const [x, y] of [[-5, -53], [0, -51], [5, -53]]) bola(c, x, y, 0.9, P);
  // chapéu de meia-lua com aba virada, estrela e moedas
  if (!o.semChapeu) {
    c.save(); c.translate(0.5, -73); if (golpe >= 0) c.rotate(golpe === 1 ? 0.08 : -0.05);
    massa(c, [-29, 5, -27.5, -6, -18, -18.5, 0, -24, 18, -18.5, 27.5, -6, 29, 5, 17, -0.6, 0, -2.6, -17, -0.6], K);
    risco(c, [-23.5, -2.6, 0, -9.8, 23.5, -2.6], 1.6, P);
    for (const x of [-18, -12, -6, 6, 12, 18]) bola(c, x, -9.4 - (18 - Math.abs(x)) * 0.16, 1.25, P);
    estrela(c, 0, -14.3, 4.4, P); for (const x of [-13.5, 13.5]) { estrela(c, x, -13.8 + Math.abs(x) * 0.02, 2.5, P, 4, 0.35); }
    for (const x of [-24, -20, 20, 24]) talho(c, x, -3.4, x * 0.97, 1.6, 1.3, P);
    if (mal) {
      poli(c, [-12, -20, -14, -33, -7.5, -27, 0, -37.5, 7.5, -27, 14, -33, 12, -20], T);
      risco(c, [-10.5, -23.4, 0, -25.8, 10.5, -23.4], 1.5, P); bola(c, 0, -29.6, 1.5, V);
    }
    c.restore();
  } else massa(c, [-9.5, -72, -8, -80, 1, -82.5, 10, -79, 11, -71, 0, -75], K);
  // saco roubado
  if (o.saco) { massa(c, [-14, -56, -31, -62, -38, -48, -32, -35, -18, -36], T); risco(c, [-18, -54, -13, -57], 3, P); estrela(c, -27, -48, 5, V); }
  // braço do facão
  const B = [
    { om: [9, -51], mao: [20, -40], ang: -0.75 }, // descanso
    { om: [6, -52], mao: [-5, -64], ang: -2.5 }, // arma o golpe
    { om: [10, -50], mao: [27, -46], ang: 0.1 }, // corta
    { om: [9, -48], mao: [19, -31], ang: 1.15 }, // termina
  ][golpe + 1];
  if (o.cansada) { B.mao = [18, -28]; B.ang = 1.25; }
  risco(c, [B.om[0], B.om[1], (B.om[0] + B.mao[0]) / 2 + 3, (B.om[1] + B.mao[1]) / 2 + 4, B.mao[0], B.mao[1]], 7.6, K);
  c.save(); c.translate(B.mao[0], B.mao[1]); c.rotate(B.ang);
  poli(c, [-5, -2.6, 5, -2.8, 5, 2.8, -5, 2.6], K);
  massa(c, [4, -4.4, 20, -6, 33, -7.4, 41, -3, 38, 3.4, 22, 4.4, 4, 4], K);
  massa(c, [7, -2.2, 20, -3.6, 32, -4.8, 37.4, -2.4, 35, 1.3, 21, 2.1, 7, 1.8], P);
  talho(c, 11, 0, 31, -1, 1, K); bola(c, 0, 0, 3.6, K);
  c.restore();
  c.restore();
}

/** Corpo-seco. @param {C} c @param {{pose:'anda'|'arma'|'pula'|'cai', q?:number}} o */
export function corpo(c, o) {
  const q = o.q || 0, pula = o.pose === 'pula', arma = o.pose === 'arma';
  const a = [[-6, 0, 6, -3], [-2, 0, 2, 0], [6, -3, -6, 0], [2, 0, -2, 0]][q % 4];
  c.save();
  if (pula) { c.translate(0, -8); c.rotate(0.35); }
  if (o.pose === 'cai') { c.translate(0, 6); c.scale(1.08, 0.86); }
  if (arma) c.scale(0.95, 1.06);
  // pernas de graveto
  for (const [x, y, s] of [[a[0], a[1], -1], [a[2], a[3], 1]]) {
    risco(c, [s * 3, -22, s * 4 + x * 0.4 + 1.5, -12, s * 3 + x, y - 2], 4.4, T); poli(c, [s * 3 + x - 3, y, s * 3 + x - 1, y - 4, s * 3 + x + 7, y], T);
  }
  // tronco seco, cintura fina
  poli(c, [-8.5, -43, 8.5, -43, 6, -33, 4, -28, 6.5, -19, -6.5, -19, -4, -28, -6, -33], T);
  for (let i = 0; i < 4; i++) { const y = -40.5 + i * 3.7, l = 6 - i * 1.1; talho(c, -0.8, y, -l, y + 1.8, 1.5, P); talho(c, 0.8, y, l, y + 1.8, 1.5, P); }
  talho(c, 0, -26, 0, -20, 1.4, P);
  // braços erguidos, dedos de espinho
  const alto = arma || pula ? 1 : 0;
  for (const s of [-1, 1]) {
    const bx = s * (alto ? 13 : 16), by = alto ? -58 : -45 - (q % 2) * 3 * s, cx = s * (alto ? 15 : 13), cy = alto ? -43 : -36;
    risco(c, [s * 7, -42, cx, cy, bx, by], 4, T);
    for (const d of [-0.7, 0, 0.7]) { const g = -Math.PI / 2 + s * 0.4 + d; talho(c, bx - Math.cos(g) * 2, by - Math.sin(g) * 2, bx + Math.cos(g) * 9, by + Math.sin(g) * 9, 3.6, T); }
  }
  // caveira e cabelo em espinhos
  for (const [x, l] of [[-7, 7], [-3.5, 10.5], [0.5, 12.5], [4.5, 10], [7.5, 6]]) poli(c, [x - 2.2, -56, x * 1.35, -58 - l, x + 2.2, -56], T);
  massa(c, [-9.5, -57, -6, -62, 6, -62, 9.5, -57, 8.5, -49, 5, -44.5, -5, -44.5, -8.5, -49], T);
  massa(c, [-7.2, -56, -4.6, -59.6, 4.6, -59.6, 7.2, -56, 6.6, -49.6, 4, -46.4, -4, -46.4, -6.6, -49.6], P);
  bola(c, -3, -54, 2.3, T, 2.9); bola(c, 3.5, -54, 2.3, T, 2.9); poli(c, [0.3, -52, 1.4, -49.8, -0.8, -49.8], T);
  if (alto) { massa(c, [-4, -49.4, 4, -49.4, 3, -45.6, -3, -45.6], T); for (const x of [-2, 0.2, 2.4]) poli(c, [x - 0.8, -49.6, x + 0.8, -49.6, x, -47.6], P); } else { risco(c, [-3.6, -48, 3.8, -48], 1.1, T); for (const x of [-2, 0.2, 2.4]) risco(c, [x, -49, x, -47], 0.8, T); }
  c.restore();
}
/** Montinho de ossos. @param {C} c @param {number} q 0 parado, 1 tremendo */
export function ossos(c, q) {
  const osso = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ a, /** @type {number} */ l) => {
    c.save(); c.translate(x, y); c.rotate(a); risco(c, [-l, 0, l, 0], 3.2, T);
    for (const s of [-1, 1]) { bola(c, s * l, -1.8, 2.3, T); bola(c, s * l, 1.8, 2.3, T); } talho(c, -l, 0, l, 0, 1, P); c.restore();
  };
  osso(-6, -4, 0.25 + q * 0.3, 9); osso(7, -4, -0.45 - q * 0.3, 8); osso(0, -9, 1.1 + q * 0.5, 6);
  const y = -10 - q * 5;
  massa(c, [-8, y, -6, y - 7, 5, y - 8, 9, y - 1, 6, y + 5, -4, y + 5], T); massa(c, [-6, y, -4, y - 5, 4, y - 6, 7, y - 1, 4.6, y + 3, -3, y + 3], P);
  bola(c, -2, y - 1, 1.9, T); bola(c, 3.4, y - 1.4, 1.9, T);
  if (q) for (const s of [-1, 1]) { talho(c, s * 14, -14, s * 19, -20, 2.4, T); talho(c, s * 15, -6, s * 21, -8, 2.4, T); }
}

/** Mula sem cabeça. @param {C} c @param {{pose:'anda'|'cava'|'corre'|'tonta', q?:number}} o */
export function mula(c, o) {
  const q = o.q || 0, corre = o.pose === 'corre', tonta = o.pose === 'tonta', cava = o.pose === 'cava';
  c.save();
  if (corre) c.translate(0, q % 2 ? -5 : -1);
  if (tonta) c.rotate(q % 2 ? 0.05 : -0.05);
  const pes = corre ? (q % 2 ? [-32, -2, -23, -1, 22, -2, 33, -5] : [-12, 0, -6, -2, 6, -2, 12, 0]) : tonta ? [-25, 0, -11, 0, 12, 0, 26, 0]
    : cava ? [-20, 0, -12, 0, 12, 0, q % 2 ? 24 : 15, q % 2 ? -9 : 0] : [[-20, 0, -11, -3, 12, 0, 18, -3], [-16, -3, -14, 0, 14, -3, 16, 0]][q % 2];
  const anca = [-18, -13, 13, 17];
  for (let i = 0; i < 4; i++) {
    const x = pes[i * 2], y = pes[i * 2 + 1], a = anca[i];
    poli(c, [a - 4.5, -26, a + 4.5, -26, (a + x) / 2 + 3.4, -13 + y / 2, x + 3, y - 4, x + 4.5, y, x - 3.6, y, x - 2.6, y - 5, (a + x) / 2 - 3, -13 + y / 2], T);
    talho(c, x - 3, y - 5, x + 4, y - 5.4, 1.6, P);
  }
  // rabo de fogo
  const w = [0, 3, -3][q % 3];
  massa(c, [-22, -38, -33, -41 + w, -42, -34 + w, -38, -31, -44, -23 + w, -35, -24, -30, -20 - w, -25, -30], V);
  // corpo e costelas
  massa(c, [-24, -38, -14, -43, 4, -40, 18, -44, 24, -36, 23, -25, 12, -21, -4, -20, -18, -20, -25, -27], T);
  for (const x of [-9, -3, 3, 9]) risco(c, [x, -38, x + 2.4, -31, x, -24], 1.7, P);
  risco(c, [-21, -33, -18, -26, -14, -23.4], 1.5, P); risco(c, [16, -40, 20, -33, 18, -26], 1.5, P);
  // cabresto e pescoço cortado
  const b = tonta ? 5 : corre ? 4 : cava ? 3 : 0;
  poli(c, [12, -42, 24, -33, 35 + b, -51 + b, 25 + b, -57 + b], T);
  talho(c, 17, -42, 28 + b, -52 + b, 1.8, P); talho(c, 22, -38.5, 31.5 + b, -50 + b, 1.8, P);
  for (let i = 0; i < 4; i++) poli(c, [12 + i * 4, -44 - i * 4, 5 + i * 4, -49 - i * 4 + w * 0.5, 14 + i * 4, -49 - i * 4], T);
  massa(c, [23 + b, -56 + b, 29 + b, -59 + b, 37 + b, -53 + b, 35 + b, -49 + b, 29 + b, -51 + b], P); risco(c, [24 + b, -55.5 + b, 31 + b, -56 + b, 36 + b, -50.5 + b], 1.5, T);
  c.save(); c.translate(30 + b, -53 + b); c.rotate(corre ? -0.5 : tonta ? 0.4 : 0.15);
  chama(c, 0, 2, tonta ? 19 : cava ? 36 : 30, q); c.restore();
  c.restore();
}

/** Carcará. @param {C} c @param {{pose:'voa'|'mergulha'|'chao', q?:number}} o */
export function carcara(c, o) {
  const q = o.q || 0;
  if (o.pose === 'chao') {
    // de asas abertas, com o bico preso no chão
    c.save(); c.translate(0, q ? -1.5 : 0);
    for (const s of [-1, 1]) {
      poli(c, [s * 5, -24, s * 19, -33 - q * 4, s * 35, -23 - q * 3, s * 30, -20, s * 33, -13, s * 26, -14, s * 26, -7, s * 18, -11, s * 7, -11], T);
      for (const k of [0, 1, 2]) talho(c, s * (12 + k * 5), -25 + k, s * (18 + k * 5), -13 - k, 1.7, P);
    }
    massa(c, [-9, -27, 0, -33, 9, -27, 8, -11, 0, -6, -8, -11], T); for (const y of [-24, -19, -14]) risco(c, [-5, y, 0, y + 3, 5, y], 1.4, P);
    risco(c, [-4, -8, -6, 0], 2.4, T); risco(c, [4, -8, 6, 0], 2.4, T);
    massa(c, [-6, -30, -5, -40, 5, -41, 9, -33, 5, -28], T); massa(c, [-1, -37, 6, -38, 7, -32, 0, -32], P); bola(c, 3, -35.4, 1.5, T);
    poli(c, [6, -37, 17, -30, 7, -30.5], V); poli(c, [-5, -38, -13, -42, -4, -43, -1, -41], T);
    c.restore(); return;
  }
  const m = o.pose === 'mergulha';
  c.save(); if (m) c.rotate(Math.PI * 0.32);
  const up = m ? -4 : [-17, -4, 9, -4][q % 4];
  for (const s of [-1, 1]) {
    const f = m ? 0.55 : 1;
    poli(c, [s * 4, -4, s * 17 * f, up * 0.7 - 7, s * 38 * f, up - 3, s * 33 * f, up + 3, s * 37 * f, up + 9, s * 28 * f, up + 8, s * 28 * f, up + 15, s * 18 * f, up * 0.6 + 10, s * 5, 7], T);
    for (const k of [0, 1, 2]) talho(c, s * (12 + k * 6) * f, up * (0.45 + k * 0.17) - 3, s * (15 + k * 6.5) * f, up * (0.5 + k * 0.17) + 7, 1.7, P);
    talho(c, s * 7, -4, s * 26 * f, up * 0.85 - 2, 1.5, P);
  }
  massa(c, [-6, -8, 0, -11, 6, -8, 5, 8, 0, 13, -5, 8], T); poli(c, [-5, 9, -8, 21, 0, 17, 8, 21, 5, 9], T);
  for (const x of [-3, 0, 3]) talho(c, x, 11, x * 1.5, 18, 1.2, P);
  massa(c, [-5, -9, -5, -17, 4, -18, 7, -12, 4, -7], T); bola(c, 2, -13, 1.9, P); bola(c, 2.4, -13, 0.9, T); poli(c, [5, -15.5, 13, -9.5, 5, -9.5], V);
  c.restore();
}

/** Cascavel. @param {C} c @param {{pose:'monte'|'chocalho'|'bote'|'fora', q?:number}} o */
export function cascavel(c, o) {
  const q = o.q || 0;
  if (o.pose === 'monte' || o.pose === 'chocalho') {
    const ch = o.pose === 'chocalho';
    massa(c, [-21, 0, -15, -8, -4, -12 - (ch ? q * 2 : 0), 8, -10, 18, -4, 21, 0, 0, 3], T);
    talho(c, -13, -4, -3, -8, 1.8, P); talho(c, 2, -8, 12, -4, 1.8, P); talho(c, -6, -2, 6, -3, 1.8, P);
    if (ch) {
      const b = q % 2 ? 4 : -4;
      risco(c, [2, -8, 5 - b, -18, 3 + b, -26], 4.6, T);
      for (let i = 0; i < 4; i++) { bola(c, 3 + b * (1 + i * 0.35), -28 - i * 5, 4.2 - i * 0.65, T, 2.9); talho(c, 0 + b * (1 + i * 0.35), -28 - i * 5, 6 + b * (1 + i * 0.35), -28 - i * 5, 1.1, P); }
      for (const s of [-1, 1]) for (const k of [0, 1]) risco(c, [3 + s * (12 + k * 6), -44 + k, 3 + s * (15 + k * 7), -36, 3 + s * (12 + k * 6), -28 - k], 2.1, V);
    }
    return;
  }
  // corpo em S, com escamas
  const bote = o.pose === 'bote', b = q ? 1.5 : 0;
  const pts = bote ? [[-34, -4], [-24, -9], [-12, -5], [0, -10], [12, -17]] : [[-14, -3], [6, -3], [15, -9], [6, -15], [-9, -16], [-12, -25], [0 + b, -32]];
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) c.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
  c.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
  c.strokeStyle = T; c.lineWidth = 9.5; c.stroke(); c.save(); c.setLineDash([1.7, 3.9]); c.lineCap = 'butt'; c.strokeStyle = P; c.lineWidth = 6; c.stroke(); c.restore();
  const [x0, y0] = pts[0]; for (let i = 0; i < 3; i++) bola(c, x0 - 4 - i * 3.6, y0 - 1 - i * 1.6, 2.9 - i * 0.5, T);
  const [x, y] = pts[pts.length - 1];
  c.save(); c.translate(x, y); if (bote) c.rotate(0.1);
  massa(c, [-7, 3, -7, -6, 2, -9, 15, -8, 19, -4, 9, -2], T); massa(c, [-5, 3, 6, 1, 17, 6, 12, 9, 0, 8], T);
  poli(c, [9, -3, 11.4, 3.6, 12.6, -3.4], P); poli(c, [13.6, -3.6, 15.4, 1.8, 16.8, -4], P);
  bola(c, 4, -5.4, 2.3, P); bola(c, 4.7, -5.2, 1.1, T); risco(c, [12, 2.4, 21, 1, 26, -3], 1.6, V); risco(c, [21, 1, 26, 3.5], 1.6, V);
  poli(c, [-5, -6, -9, -14, -2, -10, 1, -16, 3, -8.4], T);
  c.restore();
}

/** Jagunço fantasma. @param {C} c @param {{pose:'anda'|'mira', q?:number}} o */
export function jagunco(c, o) {
  const q = o.q || 0, w = q % 2 ? 3 : -3, mira = o.pose === 'mira';
  // cauda de assombração, vazada em riscos
  poli(c, [-12, -40, 12, -40, 14, -22, 10 + w, -7, 13 + w * 1.5, 0, 5 + w, -5, 1 + w * 1.4, 2, -4 + w, -5, -11 + w * 1.5, 0, -9 + w * 0.6, -9, -14, -22], T);
  for (let i = 0; i < 5; i++) { const y = -25 + i * 4.8; talho(c, -11 + w * i * 0.2, y, 11 + w * i * 0.2, y + 0.8, 1.2 + i * 0.4, P); }
  // capa, cartucheira
  massa(c, [-12, -45, 0, -50, 12, -45, 17, -31, 9, -26, 0, -29, -9, -26, -17, -31], T); risco(c, [-9, -44, 9, -30], 3, P); risco(c, [-9, -44, 9, -30], 1.1, T);
  // rosto coberto, olhos vazios
  massa(c, [-8, -62, 8, -62, 8.6, -53, 0, -45, -8.6, -53], T); poli(c, [-5.6, -59, 7.6, -59, 7, -54.4, -5, -54.4], P); bola(c, -1.4, -56.8, 1.9, T); bola(c, 4.8, -56.8, 1.9, T);
  risco(c, [-5, -51.4, 0, -49.8, 5, -51.4], 1.3, P);
  // chapéu de aba larga
  massa(c, [-21, -59, -10, -65, 0, -66.5, 10, -65, 21, -59, 0, -61.4], T); massa(c, [-10, -64, -8, -75, 0, -72.6, 8, -75, 10, -64], T); risco(c, [-9, -65.4, 0, -67.4, 9, -65.4], 1.6, P);
  // espingarda
  c.save(); c.translate(2, -39 + (mira ? -2 : 3)); c.rotate(mira ? 0 : -0.55);
  risco(c, [-8, 2, 6, 1, 14, -1], 6, T); poli(c, [-13, -2, 3, -4, 34, -4, 34, -1, 6, 0, -11, 6], T); talho(c, 5, -2.4, 32, -2.5, 1.1, P); bola(c, 13, -0.6, 3.4, T);
  if (mira) estrela(c, 38, -2.5, 4 + (q % 2) * 2, V, 4, 0.3);
  c.restore();
}

// ------------------------------------------------------------------ cenário e objetos
/** Mandacaru. @param {C} c @param {number} v */
export function cacto(c, v) {
  const br = v ? [[-1, -34, -17, -52], [1, -46, 16, -68]] : [[1, -30, 17, -50], [-1, -44, -16, -62]];
  for (const [s, y, x, topo] of br) { risco(c, [0, y, x, y, x, topo], 10.5, T); talho(c, x, topo + 2, x, y - 5, 1.8, P); }
  risco(c, [0, 0, 0, -84 - v * 8], 14, T);
  for (const x of [-3, 3]) for (let i = 0; i < 6; i++) talho(c, x, -8 - i * 13, x, -17 - i * 13, 1.8, P);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) talho(c, s * 5, -12 - i * 13, s * 11.5, -15 - i * 13, 1.7, T);
  if (v) estrela(c, 0, -97, 6, T, 7, 0.45);
}
/** @param {C} c */
export function caveiraBoi(c) {
  risco(c, [-6, -13, -20, -13, -22, -25], 4, T); risco(c, [6, -13, 20, -13, 22, -25], 4, T);
  massa(c, [-9, -16, 0, -19, 9, -16, 6, -6, 4, 2, -4, 2, -6, -6], T); massa(c, [-6.6, -14.6, 0, -16.8, 6.6, -14.6, 4, -6, 2.6, 0, -2.6, 0, -4, -6], P); bola(c, -3.6, -11, 1.8, T); bola(c, 3.6, -11, 1.8, T); talho(c, 0, -7, 0, -1, 1.4, T);
}
/** Porta de capela com o prêmio à mostra. @param {C} c @param {(c:C)=>void} icone @param {string|null} fita */
export function porta(c, icone, fita) {
  massa(c, [-32, 4, -33, -58, -26, -80, 0, -96, 26, -80, 33, -58, 32, 4], T);
  c.beginPath(); c.moveTo(-23, -2); c.lineTo(-23, -56); c.quadraticCurveTo(-21, -80, 0, -84); c.quadraticCurveTo(21, -80, 23, -56); c.lineTo(23, -2); c.closePath(); c.fillStyle = P; c.fill();
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) talho(c, s * 25, -6 - i * 10, s * 31, -9 - i * 10, 2, P);
  for (let i = -3; i <= 3; i++) { const a = -Math.PI / 2 + i * 0.36; talho(c, Math.cos(a) * 25, -61 + Math.sin(a) * 25, Math.cos(a) * 31, -61 + Math.sin(a) * 31, 2, P); }
  poli(c, [-2.6, -96, -2.6, -102, -7, -102, -7, -106, -2.6, -106, -2.6, -112, 2.6, -112, 2.6, -106, 7, -106, 7, -102, 2.6, -102, 2.6, -96], T);
  c.save(); c.translate(0, -43); c.scale(1.05, 1.05); icone(c); c.restore();
  poli(c, [-36, 6, 36, 6, 33, -2, -33, -2], T); talho(c, -30, 2, 30, 2, 1.8, P);
  if (fita) poli(c, [-37, -25, 37, -25, 32, -15.5, 37, -6, -37, -6, -32, -15.5], V);
}
/** Sol talhado, atrás do chefe. @param {C} c @param {number} r @param {number} q */
export function sol(c, r, q) {
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2 + q * 0.112, l = i % 2 ? r * 0.28 : r * 0.62, k = 0.075;
    poli(c, [Math.cos(a - k) * r * 1.1, Math.sin(a - k) * r * 1.1, Math.cos(a) * (r * 1.1 + l), Math.sin(a) * (r * 1.1 + l), Math.cos(a + k) * r * 1.1, Math.sin(a + k) * r * 1.1], V);
  }
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.arc(0, 0, r * 0.82, 0, 7, true); c.fillStyle = V; c.fill();
}

/** @type {Record<string, (c:C, cor?:string)=>void>} ícones de 40 x 40, centro em (0,0) */
export const ICONES = {
  brasa(c) { chama(c, -8, 15, 19, 1); chama(c, 7, 15, 30, 0); },
  buscape(c) {
    c.save(); c.rotate(-0.7); poli(c, [-7, -5, 9, -5, 17, 0, 9, 5, -7, 5], T); talho(c, -4, 0, 8, 0, 2, P); talho(c, 3, -4, 3, 4, 1.8, P);
    chama2(c); c.restore(); for (const [x, y] of [[-15, 3], [-6, 16], [4, 14]]) estrela(c, x, y, 3, T, 4, 0.3);
  },
  redemoinho(c) {
    for (const [y, l, w] of [[-13, 17, 5], [-5, 13, 4.6], [3, 9, 4.2], [10, 5.5, 3.6], [16, 2.6, 3]]) risco(c, [-l, y - 1, 0, y + 6, l, y - 1.5], w, T);
    risco(c, [-14, -17, 0, -21, 15, -16], 3, T); talho(c, -12, -12, 10, -10, 1.6, P);
  },
  raspao(c) { massa(c, [-17, 13, -10, -8, 15, -18, 2, -3, -8, 10], T); talho(c, -13, 8, 8, -12, 2, P); for (const d of [0, 1, 2]) talho(c, -3 + d * 6, 15 - d * 5, 8 + d * 5, 5 - d * 5, 3, T); },
  amolado(c) {
    c.save(); c.rotate(-0.78); massa(c, [-6, -4, 8, -6, 21, -6, 23, 0, 18, 5, -6, 4], T); massa(c, [-3, -1.8, 8, -3.2, 18, -3.4, 19.5, -0.4, 16, 2.4, -3, 1.8], P); poli(c, [-18, -3, -6, -3.4, -6, 3.4, -18, 3], T); talho(c, -16, 0, -8, 0, 1.4, P); c.restore();
    estrela(c, 13, 10, 5, T, 4, 0.25); estrela(c, -8, -12, 4, T, 4, 0.25);
  },
  chapeu(c) {
    massa(c, [-20, 9, -18, -3, -9, -13, 0, -16, 9, -13, 18, -3, 20, 9, 11, 4, 0, 3, -11, 4], T); risco(c, [-15, 1, 0, -4.5, 15, 1], 1.8, P); estrela(c, 0, -9.4, 4, P);
    for (const x of [-8.5, 8.5]) bola(c, x, -7, 1.6, P);
  },
  terco(c) {
    for (let i = 0; i < 11; i++) { const a = Math.PI / 2 + 0.42 + (i / 10) * (Math.PI * 2 - 0.84); bola(c, Math.cos(a) * 13, -4 + Math.sin(a) * 12, 3.2, T); bola(c, Math.cos(a) * 13 - 0.7, -4.7 + Math.sin(a) * 12, 0.9, P); }
    poli(c, [-1.9, 7, 1.9, 7, 1.9, 11, 6, 11, 6, 14.4, 1.9, 14.4, 1.9, 20, -1.9, 20, -1.9, 14.4, -6, 14.4, -6, 11, -1.9, 11], T);
  },
  sino(c) {
    massa(c, [-15, 10, -10, 4, -9, -8, -4, -15, 4, -15, 9, -8, 10, 4, 15, 10], T); bola(c, 0, 13, 3.6, T); bola(c, 0, -17, 3, T); risco(c, [-9.5, 4, 0, 6, 9.5, 4], 1.8, P); talho(c, -5, -9, -6, 1, 2, P);
    for (const s of [-1, 1]) risco(c, [s * 15, -11, s * 19, -4, s * 17, 3], 2, T);
  },
  boitata(c) {
    c.beginPath(); c.moveTo(-15, 13); c.quadraticCurveTo(4, 19, 5, 7); c.quadraticCurveTo(4, -2, -8, 0); c.quadraticCurveTo(-15, -11, 2, -11);
    c.strokeStyle = T; c.lineWidth = 8.4; c.stroke(); c.save(); c.setLineDash([1.8, 3.4]); c.lineCap = 'butt'; c.strokeStyle = P; c.lineWidth = 4.6; c.stroke(); c.restore();
    massa(c, [0, -6, 0, -16, 9, -17, 17, -11, 9, -6], T); bola(c, 7, -12.4, 1.9, P); chama(c, 1, -13, 12, 1, false); chama(c, -13, 3, 11, 0, false); chama(c, 9, 6, 13, 2, false);
  },
  cortavento(c) { massa(c, [-20, 17, -13, 2, 6, -12, 19, -19, 10, -4, -5, 9], T); talho(c, -14, 11, 12, -13, 2.4, P); for (const [x, y] of [[-17, -8], [-9, -14], [6, 14], [14, 7]]) talho(c, x - 5, y + 4, x + 6, y - 5, 4, T); },
  balao(c) {
    poli(c, [0, -20, 15, -6, 10, 8, 4, 12, -4, 12, -10, 8, -15, -6], T); poli(c, [0, -16.6, 5, -6, 3, 9, -3, 9, -5, -6], P); poli(c, [0, -11, 2, -5, 1, 7, -1, 7, -2, -5], T);
    for (const s of [-1, 1]) talho(c, s * 11, -5, s * 7, 7, 1.7, P); chama(c, 0, 21, 9, 1, false);
  },
  laco(c) {
    for (const [r, w, k] of /** @type {[number,number,string][]} */ ([[13, 6.4, T], [13, 1.4, P]])) { c.beginPath(); c.ellipse(-2, -5, r, r * 0.82, -0.3, 0, 7); c.strokeStyle = k; c.lineWidth = w; c.stroke(); }
    risco(c, [8, 3, 16, 8, 12, 18], 5, T); risco(c, [8, 3, 16, 8, 12, 18], 1.2, P); bola(c, 8, 3, 4.2, T); talho(c, 6, 2, 10, 4, 1.4, P);
  },
  espinho(c) {
    for (const [x, h, i] of [[-13, 17, -4], [-5, 26, -2], [4, 32, 1], [13, 20, 4]]) { poli(c, [x - 5, 15, x + i, 15 - h, x + 5, 15], T); talho(c, x - 0.6, 12, x + i * 0.8, 20 - h, 1.7, P); }
    poli(c, [-20, 14, 20, 14, 16, 19, -16, 19], T); for (const [x, y] of [[-17, -8], [15, -13]]) estrela(c, x, y, 3.6, T, 4, 0.3);
  },
  vela(c) { poli(c, [-13, 19, 13, 19, 9, 13, -9, 13], T); poli(c, [-6, 14, 6, 14, 6, -3, 3, 0, 0, -4, -3, 0, -6, -3], T); talho(c, -2.4, 1, -2.4, 12, 2, P); chama(c, 0, -3, 17, 0); },
  curral(c) {
    for (const x of [-16, -5.4, 5.4, 16]) { poli(c, [x - 3.6, 17, x - 3.4, -8, x, -16, x + 3.4, -8, x + 3.6, 17], T); talho(c, x - 0.6, 13, x - 0.6, -7, 1.4, P); }
    for (const y of [-3, 8]) { risco(c, [-20, y, 0, y + 2.6, 20, y], 4, T); risco(c, [-19, y, 0, y + 2.6, 19, y], 1.1, P); }
    for (const x of [-10.6, 0, 10.6]) estrela(c, x, 3.6, 4, V, 4, 0.3);
  },
  procissao(c) {
    for (const [x, y, e] of [[-12, 1, 0.72], [12, 1, 0.72], [0, 5, 1]]) {
      c.save(); c.translate(x, y); c.scale(e, e); massa(c, [-8, -13, 0, -21, 8, -13, 10, 3, 9, 14, 3, 10, -3, 14, -9, 11, -10, 3], T);
      massa(c, [-4.6, -11, 0, -15.6, 4.6, -11, 4.6, -5, 0, -2, -4.6, -5], P); bola(c, -1.7, -8.6, 1.1, T, 1.7); bola(c, 1.9, -8.6, 1.1, T, 1.7); c.restore();
    }
    chama(c, 0, 14, 10, 0, false);
  },
  polvora(c) {
    massa(c, [-18, 17, -13, 7, -5, 0, 1, -3, 8, 2, 15, 9, 19, 17], T); for (const [x, y] of [[-9, 11], [-2, 5], [4, 10], [10, 13], [-3, 13]]) bola(c, x, y, 1.5, P);
    risco(c, [1, -3, 8, -10, 3, -15], 2.6, T); estrela(c, 3, -17, 7.5, V, 8, 0.4); for (const [x, y] of [[-12, -8], [14, -6]]) estrela(c, x, y, 3.4, T, 4, 0.3);
  },
  pipa(c) {
    c.save(); c.translate(4, -5); c.rotate(0.35); poli(c, [0, -16, 13, 0, 0, 15, -13, 0], T); poli(c, [0, -11.6, 9, -1.4, 1.4, -1.4], P); poli(c, [0, 10.6, -9, 1.4, -1.4, 1.4], P); c.restore();
    risco(c, [-1, 9, -10, 11, -15, 20], 2.2, T); for (const [x, y, g] of [[-6, 10.6, 0.3], [-12, 15, 1]]) { c.save(); c.translate(x, y); c.rotate(g); poli(c, [-5, -3, 0, 0, -5, 3], T); poli(c, [5, -3, 0, 0, 5, 3], T); c.restore(); }
  },
  punhais(c) {
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.rotate(0.62); poli(c, [-3.4, 4, -3.8, -10, 0, -22, 3.8, -10, 3.4, 4], T); poli(c, [-1.2, 1, -1.4, -9, 0, -15.5, 1.4, -9, 1.2, 1], P); poli(c, [-8, 3, 8, 3, 7, 7.4, -7, 7.4], T); poli(c, [-2.6, 7, 2.6, 7, 3, 17, -3, 17], T); talho(c, 0, 9, 0, 15, 1.4, P); c.restore(); }
  },
  fita(c) {
    massa(c, [-2, -4, -17, -15, -19, -3, -15, 5, -2, -1], T); massa(c, [2, -4, 17, -15, 19, -3, 15, 5, 2, -1], T); talho(c, -14, -7, -5, -2.6, 2, P); talho(c, 14, -7, 5, -2.6, 2, P);
    poli(c, [-4, 0, 1, 1, -5, 19, -8, 14, -13, 17], T); poli(c, [4, 0, -1, 1, 5, 19, 8, 14, 13, 17], T); talho(c, -2, 4, -6.6, 13, 1.5, P); talho(c, 2, 4, 6.6, 13, 1.5, P); bola(c, 0, -2, 4.6, T); poli(c, [-0.9, -4.8, 0.9, -4.8, 0.9, 0.8, -0.9, 0.8], P); poli(c, [-2.4, -3.2, 2.4, -3.2, 2.4, -1.5, -2.4, -1.5], P);
  },
  saojoao(c) {
    for (const s of [-1, 1]) { risco(c, [s * -14, 18, s * 14, 9], 5.4, T); risco(c, [s * -11, 17, s * 11, 10], 1.2, P); }
    chama(c, 0, 11, 26, 0); for (const [x, y, r] of [[-14, -9, 5.4], [14, -12, 6], [0, -19, 4]]) estrela(c, x, y, r, T, 8, 0.36);
  },
  rabiola(c) {
    c.save(); c.translate(8, -10); c.rotate(0.6); poli(c, [0, -10, 8, 0, 0, 10, -8, 0], T); poli(c, [0, -6, 4.6, -0.6, 0.6, -0.6], P); c.restore();
    risco(c, [2, -4, -8, -2, -4, 6], 2.6, T); risco(c, [-4, 6, 2, 14, 14, 14], 2.6, T);
    for (const [x, y, g] of [[-6, -1, -0.6], [-2, 9, 1], [8, 14, 0.1]]) { c.save(); c.translate(x, y); c.rotate(g); poli(c, [-7, -4.4, 0, 0, -7, 4.4], V); poli(c, [7, -4.4, 0, 0, 7, 4.4], V); bola(c, 0, 0, 1.9, T); c.restore(); }
  },
  coracao(c) { massa(c, [0, 14, -14, 1, -14, -10, -6, -13, 0, -6, 6, -13, 14, -10, 14, 1], T); massa(c, [0, 10.4, -10.8, 0, -10.8, -8, -5.6, -9.6, 0, -2.6, 5.6, -9.6, 10.8, -8, 10.8, 0], COR.vida); talho(c, -7.6, -6, -7, 0, 1.8, P); },
  coracaoVazio(c) { massa(c, [0, 14, -14, 1, -14, -10, -6, -13, 0, -6, 6, -13, 14, -10, 14, 1], T); massa(c, [0, 10.4, -10.8, 0, -10.8, -8, -5.6, -9.6, 0, -2.6, 5.6, -9.6, 10.8, -8, 10.8, 0], P); },
  nivel(c) { estrela(c, 0, 1, 17, T); estrela(c, 0, 1, 10, P); estrela(c, 0, 1, 6, T); },
};
/** @param {C} c */
function chama2(c) { massa(c, [-7, -5, -15, -6, -12, -1, -20, 1, -12, 3, -14, 7, -7, 5], V); }
