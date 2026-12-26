// @ts-check
// Os bichos e as coisas da Noite. Pés em (0,0), olhando para a direita. Aqui a tinta é creme e o papel, preto.
import { papel as P, tinta as T, perigo as V, poli, massa, risco, talho, bola, estrela } from './tinta.js';

/** @typedef {CanvasRenderingContext2D} C */

/** Lobisomem: homem até a cintura, lobo no resto. @param {C} c @param {{pose:'anda'|'arma'|'salta'|'cansa', q?:number}} o */
export function lobisomem(c, o) {
  const q = o.q || 0, arma = o.pose === 'arma', cansa = o.pose === 'cansa';
  if (o.pose === 'salta') {
    c.save(); c.translate(0, -16); c.rotate(-0.16);
    // esticado no ar, garras à frente
    for (const [x, y] of [[-42, 2], [-36, 12]]) risco(c, [-16, -14, -27, 0, x, y], 7, T);
    massa(c, [-22, -20, -8, -34, 14, -36, 24, -26, 16, -14, -8, -8, -22, -10], T);
    for (let i = 0; i < 8; i++) poli(c, [-18 + i * 5, -29 - Math.sin(i * 0.5) * 4, -25 + i * 5, -40 - Math.sin(i * 0.5) * 4, -13 + i * 5, -31 - Math.sin(i * 0.5) * 4], T);
    for (const [x, y] of [[46, -30], [44, -14]]) { risco(c, [16, -24, 30, -20, x - 6, y], 7, T); for (const d of [-4, 0, 4]) poli(c, [x - 7, y + d - 2, x + 6, y + d * 1.6, x - 7, y + d + 2], T); }
    for (let i = 0; i < 6; i++) talho(c, -14 + i * 5.4, -25 + (i % 2) * 5, -10 + i * 5.4, -17 + (i % 2) * 4, 1.7, P);
    cabeca(c, 26, -34, 0.1, true); c.restore(); return;
  }
  c.save(); if (cansa) c.translate(0, 4 + q); if (arma) c.translate(-2, 3);
  // pernas de bicho, dobradas para trás
  const a = o.pose === 'anda' ? (q ? [[-13, 0], [12, -3]] : [[-5, -3], [5, 0]]) : [[-11, 0], [10, 0]];
  a.forEach(([x, y], i) => { const s = i ? 1 : -1; risco(c, [s * 5, -27, s * 5 + 8, -19, x - 5, -9 + y], 8.4, T); risco(c, [x - 5, -9 + y, x - 2, y - 2], 5.4, T); poli(c, [x - 5, y - 4, x + 5, y - 4, x + 11, y, x - 4, y], T); for (const d of [2, 5.4, 8.4]) talho(c, x + d, y - 2.6, x + d + 1.4, y, 1.1, P); });
  // rabo
  massa(c, [-6, -29, -18, -36, -30, -34, -38, -40, -34, -26, -22, -22, -8, -22], T); talho(c, -12, -27, -29, -31, 1.8, P);
  // tronco curvado, camisa rasgada
  massa(c, [-10, -26, -15, -44, -9, -60, 7, -64, 17, -54, 14, -38, 9, -25], T);
  for (let i = 0; i < 6; i++) { const y = -58 + i * 6; poli(c, [-10 - Math.sin(i * 0.6) * 4, y, -19 - Math.sin(i * 0.6) * 4, y + 2, -11 - Math.sin(i * 0.6) * 4, y + 6], T); }
  for (const [x, y] of [[-6, -52], [0, -54], [-8, -43], [-2, -45], [4, -46], [-5, -35], [1, -36], [6, -37]]) talho(c, x, y, x + 2.4, y + 7, 1.7, P);
  poli(c, [-9, -31, 9, -31, 11, -23, 6, -26, 3, -20, -1, -25, -5, -20, -9, -25, -12, -22], T); talho(c, -9, -29, 9, -29, 1.8, P);
  // braços compridos
  const br = arma ? [[-14, -52, -27, -62, -19, -77], [12, -54, 27, -62, 24, -80]] : cansa ? [[-10, -50, -18, -34, -13, -14], [12, -50, 23, -34, 20, -13]] : [[-10, -50, -20, -40, -17 + q * 3, -24], [12, -50, 25, -44, 28 - q * 3, -28]];
  for (const b of br) { risco(c, b, 7, T); const s = arma ? -1 : 1; for (const d of [-4, 0, 4]) poli(c, [b[4] + d - 1.9, b[5], b[4] + d * 1.6 + 2, b[5] + s * 11, b[4] + d + 1.9, b[5]], T); }
  cabeca(c, 9, -64 + (cansa ? 8 : 0), cansa ? 0.4 : arma ? -0.75 : 0, arma || cansa);
  if (cansa) massa(c, [28, -46, 31, -47, 32, -38, 29, -38], V);
  c.restore();
}
/** Cabeça de lobo. @param {C} c @param {number} x @param {number} y @param {number} g @param {boolean} aberta */
function cabeca(c, x, y, g, aberta) {
  c.save(); c.translate(x, y); c.rotate(g);
  poli(c, [-10, -5, -16, -21, -3, -12], T); poli(c, [-2, -9, 1, -25, 8, -9], T); poli(c, [-11.6, -10, -13.4, -16.4, -6.6, -11.4], P); poli(c, [0.6, -12, 1.8, -19, 5, -11], P);
  massa(c, [-12, 4, -11, -9, 0, -13, 11, -8, 25, -4, 26, 0, 12, 3, 4, 8, -8, 9], T);
  if (aberta) { massa(c, [2, 6, 12, 3, 22, 9, 20, 12, 8, 13, -2, 11], T); for (const [a, b] of [[11, 2], [16, 1], [21, 0]]) poli(c, [a - 2, b, a, b + 6, a + 2, b], P); } else for (const a of [12, 16, 20]) poli(c, [a - 1.6, 0.4, a, 4, a + 1.6, 0.4], T);
  poli(c, [0, -6.6, 8, -4.6, 6, -1.6, 1, -2.6], V); bola(c, 24.6, -3, 2.2, P); risco(c, [10, -1.4, 17, 0, 23, -0.4], 1.3, P); talho(c, -7, -3, -4, 5, 1.6, P); talho(c, -9, 0, -8, 6, 1.4, P);
  c.restore();
}

/** Cuca: velha de cara de jacaré e cabeleira, com um caldeirãozinho de sono. @param {C} c @param {{pose:'anda'|'joga', q?:number}} o */
export function cuca(c, o) {
  const q = o.q || 0, joga = o.pose === 'joga', w = q ? 2 : -2;
  // cauda e saia de trapos
  massa(c, [-6, -14, -20, -10, -32, -14 + w, -40, -8 + w, -30, -3, -14, 0, -2, -4], T); for (const x of [-14, -20, -26, -32]) poli(c, [x - 3, -10 + w * 0.4, x - 2, -17 + w * 0.4, x + 3, -10 + w * 0.4], T);
  poli(c, [-11, -38, 11, -38, 16, -18, 22 + w, 0, 13, -4, 8 + w, 1, 1, -4, -6 + w, 1, -12, -4, -19 + w, 0, -15, -18], T);
  for (const x of [-9, -3, 3, 9]) talho(c, x * 0.8, -32, x * 1.4 + w * 0.4, -8, 1.8, P);
  massa(c, [-12, -56, 11, -56, 14, -44, 10, -34, -10, -34, -14, -44], T); for (let i = 0; i < 4; i++) risco(c, [-6, -52 + i * 4.8, 0, -50 + i * 4.8, 7, -52 + i * 4.8], 1.5, P);
  // cabeleira
  massa(c, [-12, -76, -4, -84, 8, -82, 6, -70, -4, -56, -10, -40, -23 + w, -34, -19, -52, -24 + w, -62], T);
  for (const [x, y, x2, y2] of [[-7, -78, -16, -46], [-11, -70, -19 + w, -42], [-3, -76, -10, -54]]) talho(c, x, y, x2, y2, 1.8, P);
  // focinho de jacaré
  c.save(); c.translate(2, -66); c.rotate(joga ? -0.22 : 0.04);
  massa(c, [-8, -8, 2, -13, 12, -8, 32, -5, 34, 0, 14, 2, -6, 5], T); c.save(); c.rotate(joga ? 0.3 : 0.05); massa(c, [-6, 3, 12, 4, 30, 3, 31, 7, 12, 10, -4, 10], T); c.restore();
  for (let i = 0; i < 5; i++) poli(c, [10 + i * 4.6, 0.4, 12 + i * 4.6, 4.8, 14 + i * 4.6, 0.4], P);
  bola(c, 3, -11, 4.6, T); poli(c, [-0.4, -13, 6.6, -11, 4.6, -8, 0.4, -9], V); bola(c, 30, -4, 1.3, P); for (let i = 0; i < 4; i++) bola(c, 12 + i * 4.6, -4.4, 1, P); c.restore();
  // mãos e frasco
  if (joga) { for (const s of [-1, 1]) { risco(c, [s * 10, -52, s * 22, -60, s * 20 + 2, -76], 5.4, T); for (const d of [-3, 0, 3]) talho(c, s * 20 + 2 + d * 0.5, -74, s * 20 + 2 + d * 1.8, -85, 2.6, T); } for (const [x, y, r] of [[-12, -90, 4.6], [6, -98, 5.4], [24, -92, 4]]) { massa(c, [x - r, y, x, y - r * 1.7, x + r, y, x, y + r], V); } }
  else { risco(c, [10, -50, 21, -46, 22, -36], 5.4, T); massa(c, [14, -36, 30, -36, 32, -27, 27, -20, 17, -20, 12, -27], T); talho(c, 14, -33, 30, -33, 2, P); risco(c, [18, -39, 20 + w, -43, 18, -47], 2, V); risco(c, [25, -39, 27 - w, -44, 25, -49], 2, V); risco(c, [-10, -50, -20, -42, -13, -36], 5.4, T); }
}

/** Cabra-cabriola: três caras no corpo de bode. @param {C} c @param {{pose:'anda'|'arma'|'corre'|'cansa', q?:number}} o */
export function cabra(c, o) {
  const q = o.q || 0, corre = o.pose === 'corre', arma = o.pose === 'arma', cansa = o.pose === 'cansa';
  const pe = corre ? (q ? [-28, -20, 18, 27] : [-10, -4, 3, 10]) : q ? [-18, -8, 7, 17] : [-14, -12, 11, 13];
  c.save(); if (cansa) c.translate(0, 3 + q); if (arma) c.rotate(0.06);
  [-13, -9, 9, 13].forEach((a, i) => { const y = corre && !q ? -5 : 0; risco(c, [a, -22, (a + pe[i]) / 2 + (i < 2 ? -3 : 3), -12, pe[i], y - 3], 4.6, T); poli(c, [pe[i] - 3, y, pe[i] - 2, y - 5, pe[i] + 3.4, y - 5, pe[i] + 4.6, y], T); });
  massa(c, [-20, -20, -19, -36, -4, -40, 12, -39, 21, -32, 17, -20, 0, -17], T);
  for (let i = 0; i < 7; i++) poli(c, [-17 + i * 5, -20, -15.6 + i * 5, -11 - (i % 2) * 2, -12 + i * 5, -20], T);
  for (let i = 0; i < 7; i++) talho(c, -15 + i * 4.8, -34 + (i % 2) * 5, -12.6 + i * 4.8, -27 + (i % 2) * 4, 1.7, P);
  poli(c, [-19, -34, -28, -43, -24, -31], T);
  // a segunda e a terceira cara, no lombo
  for (const [x, y, e, g] of [[-10, -40, 0.62, -0.5], [2, -45, 0.74, -0.25]]) { c.save(); c.translate(x, y); c.rotate(g); c.scale(e, e); cara(c, false); c.restore(); }
  c.save(); c.translate(19, -40 + (arma ? 9 : cansa ? 8 : 0)); c.rotate(arma || corre ? 0.75 : cansa ? 0.4 : 0.05); cara(c, true); c.restore();
  if (cansa) massa(c, [30, -22, 33, -23, 34, -14, 31, -14], V);
  c.restore();
}
/** Cara de bode. @param {C} c @param {boolean} grande */
function cara(c, grande) {
  massa(c, [-12, -9, 5, -14, 21, 0, 21, 10, 9, 12, -6, 12], P); // vão de papel em volta: cada cara se lê sozinha
  for (const s of [0, 1]) { risco(c, [-2 + s * 6, -9, -12 + s * 8, -22, -19 + s * 9, -14], grande ? 4.6 : 5.2, T); }
  poli(c, [-6, -4, -17, -1, -7, 3], T); massa(c, [-7, -8, 5, -10, 17, 1, 17, 7, 9, 8, -3, 8], T);
  poli(c, [1, -4, 7, -1, 4, 1.6, 0, 0], V); bola(c, 14, 3, 1.3, P); risco(c, [8, 6, 12, 5.4, 16, 5.6], 1.3, P); poli(c, [3, 7, 9, 7, 5, 18], T); for (const i of [0, 1, 2]) talho(c, -15 + i * 4, -18 + (i === 1 ? -1 : i) * 1, -13 + i * 4, -14.6, 1.1, P);
}
/** Cabrito. @param {C} c @param {{pose:'anda'|'pula'|'cai', q?:number}} o */
export function cabrito(c, o) {
  const q = o.q || 0, pula = o.pose === 'pula', pe = pula ? [-15, -11, 11, 16] : q ? [-10, -4, 4, 10] : [-7, -6, 6, 7];
  c.save(); if (pula) { c.translate(0, -5); c.rotate(-0.2); } if (o.pose === 'cai') { c.translate(0, 3); c.scale(1.06, 0.84); }
  [-6, -4, 5, 7].forEach((a, i) => risco(c, [a, -13, pe[i], pula ? -6 : -1], 3.6, T));
  massa(c, [-11, -12, -10, -21, 0, -23, 10, -21, 10, -12, 0, -10], T); for (const x of [-6, -1, 4]) talho(c, x, -19, x + 1.6, -14, 1.6, P); poli(c, [-10, -19, -16, -26, -8, -22], T);
  c.save(); c.translate(11, -25); c.scale(0.72, 0.72); c.rotate(0.1); cara(c, true); c.restore(); c.restore();
}

/** Alma penada: lençol, vela torta e boca de grito. @param {C} c @param {{pose:'anda'|'chama'|'grita', q?:number}} o */
export function penada(c, o) {
  const q = o.q || 0, w = q ? 3 : -3, grita = o.pose === 'grita', chama = o.pose === 'chama';
  c.save(); if (grita) c.scale(1.08, 1.04);
  massa(c, [-13, -52, -8, -68, 0, -72, 8, -68, 13, -52, 15, -30, 12 + w, -10, 17 + w * 1.4, 0, 7 + w, -7, 1 + w * 1.4, 3, -5 + w, -7, -14 + w * 1.4, 1, -12 + w * 0.6, -14, -15, -30], T);
  for (const [x, a, b] of [[-9, -44, -16], [-3, -36, -8], [4, -38, -9], [10, -46, -17]]) talho(c, x, a, x + w * 0.8, b, 2, P);
  const olho = grita ? 4 : 3; for (const x of [-4.4, 5]) { massa(c, [x - olho, -60, x, -64, x + olho, -60, x, -54], P); if (chama || grita) bola(c, x, -59, 1.4, V); }
  if (grita || chama) massa(c, [-5, -50, 0.4, -53, 6, -50, 6, -38 + (grita ? 5 : -4), 0.4, -34 + (grita ? 7 : -6), -5, -38 + (grita ? 5 : -4)], P); else bola(c, 0.4, -47, 2.4, P, 3.4);
  if (grita) massa(c, [-2.4, -46, 0.4, -48, 3.4, -46, 3.2, -36, 0.4, -33, -2.2, -36], V);
  if (chama || grita) for (const s of [-1, 1]) { risco(c, [s * 11, -48, s * 23, -52, s * 24, -66], 6, T); for (const d of [-3.4, 0, 3.4]) talho(c, s * 24 + d * 0.5, -64, s * 24 + d * 1.7, -76, 2.8, T); }
  else for (const s of [-1, 1]) risco(c, [s * 12, -44, s * 20, -36, s * 13, -28 + w * 0.4], 5.4, T);
  c.restore();
}

/** Poça de sono: beira lisa, porque não fere. @param {C} c @param {number} r @param {number} q */
export function poca(c, r, q) {
  const forma = (/** @type {number} */ k, /** @type {number} */ g) => { const p = []; for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, d = r * k * (1 + Math.sin(i * 2.3 + g) * 0.07); p.push(Math.cos(a) * d, Math.sin(a) * d * 0.86); } return p; };
  massa(c, forma(1.04, q), V); massa(c, forma(0.97, q), P); c.globalAlpha = 0.45; massa(c, forma(0.72, q + 1), T); massa(c, forma(0.67, q + 1), P); massa(c, forma(0.38, q + 2), T); massa(c, forma(0.33, q + 2), P); c.globalAlpha = 1;
  for (const [x, y, t] of [[-r * 0.5, -r * 0.12, 7], [r * 0.42, r * 0.22, 8.6], [r * 0.08, -r * 0.5, 6]]) { const yy = y - q * 2; risco(c, [x - t * 0.5, yy - t * 0.5, x + t * 0.5, yy - t * 0.5], 2.6, V); risco(c, [x + t * 0.5, yy - t * 0.5, x - t * 0.5, yy + t * 0.5], 2.6, V); risco(c, [x - t * 0.5, yy + t * 0.5, x + t * 0.5, yy + t * 0.5], 2.6, V); }
}

// ------------------------------------------------------------------ coisas dos poderes novos
/** Montinho de pólvora. @param {C} c @param {string} K */
export function monte(c, K) { massa(c, [-10, 3, -6, -3, 0, -7, 6, -3, 10, 3, 0, 5], K); for (const [x, y] of [[-4, 0], [1, -3], [4, 1]]) bola(c, x, y, 1.1, P); risco(c, [0, -6, 4, -10, 1, -13], 1.8, K); }
/** Pipa. O ponto da linha fica em (0,0), e ela aponta para +x. @param {C} c @param {string} K */
export function pipa(c, K) {
  poli(c, [16, 0, 0, 13, -17, 0, 0, -13], K); poli(c, [11.4, -1.2, 1.4, -1.2, 1.4, -9], P); poli(c, [-11.4, 1.2, -1.4, 1.2, -1.4, 9], P); risco(c, [-16, 0, -27, 4, -34, -2], 2, K);
  for (const [x, y, g] of [[-22, 2.6, 0.3], [-30, 1, -0.5]]) { c.save(); c.translate(x, y); c.rotate(g); poli(c, [-5, -4, 0, 0, -5, 4], K); poli(c, [5, -4, 0, 0, 5, 4], K); c.restore(); }
}
/** Laço de fita amarrado em alguém. @param {C} c @param {string} K */
export function lacinho(c, K) { massa(c, [0, -1, -11, -7, -11, 5], K); massa(c, [0, -1, 11, -7, 11, 5], K); poli(c, [-3, 0, 0, 0, -4, 12, -8, 9], K); poli(c, [3, 0, 0, 0, 4, 12, 8, 9], K); talho(c, -9, -1, -3, -1, 1.5, P); talho(c, 9, -1, 3, -1, 1.5, P); bola(c, 0, -0.6, 2.8, K); }

// ------------------------------------------------------------------ cenário
/** Árvore seca com coruja ou enforcada em cipó. @param {C} c @param {number} v */
export function seca(c, v) {
  const s = v ? -1 : 1;
  poli(c, [-12, 4, -6, -9, -5, -56, 6, -56, 7, -9, 14, 4, 5, 1, 0, 5, -5, 1], T); for (const x of [-2, 2.4]) talho(c, x, -5, x + s, -44, 1.6, P);
  for (const p of [[0, -40, s * 14, -50, s * 26, -68], [0, -54, s * -12, -66, s * -18, -88], [s * 2, -55, s * 6, -72, s * 3, -100], [s * 14, -52, s * 24, -52, s * 34, -58], [s * -11, -66, s * -22, -66, s * -30, -74], [s * 5, -78, s * 14, -86, s * 18, -98]]) risco(c, p, 4.4, T);
  if (v) { massa(c, [12, -52, 9, -66, 20, -66, 18, -52], T); poli(c, [9, -64, 9, -71, 13, -66, 17, -71, 20, -64], T); for (const x of [12, 17]) { bola(c, x, -62.4, 2.3, P); bola(c, x, -62.4, 1, V); } } // coruja
}
/** Cruz de beira de estrada, com fita. @param {C} c */
export function cruz(c) { poli(c, [-3.4, 3, -3, -52, 3, -52, 3.4, 3], T); poli(c, [-15, -40, 15, -41, 15, -35, -15, -34], T); talho(c, 0, -2, 0, -48, 1.4, P); massa(c, [-12, 5, -6, -3, 4, -4, 12, 5], T); risco(c, [-9, -35, -13, -26, -8, -18], 2.4, T); risco(c, [9, -35, 13, -27, 9, -20], 2.4, T); estrela(c, 0, -37.6, 3.4, P, 4, 0.3); }
