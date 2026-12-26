// @ts-check
// Os bichos e as árvores da Mata. Pés em (0,0), olhando para a direita.
import { COR, perigo as V, poli, massa, risco, talho, bola, estrela } from './tinta.js';
import { chama } from './bonecos.js';

/** @typedef {CanvasRenderingContext2D} C */
const { papel: P, tinta: T } = COR;

/** Curupira: menino de cabelo em fogo e pés virados. @param {C} c @param {{pose:'moita'|'arma'|'fora', q?:number}} o */
export function curupira(c, o) {
  const q = o.q || 0;
  if (o.pose === 'moita') {
    // só os olhos entre as folhas
    for (const [x, h, l] of [[-15, 15, -9], [-8, 21, -4], [0, 24, 0], [8, 21, 5], [15, 14, 10]]) massa(c, [x - 5, 2, x + l * 0.4 - 5, -h * 0.6, x + l, -h - 4, x + l * 0.4 + 5, -h * 0.6, x + 5, 2], T);
    for (const [x, h, l] of [[-12, 13, -5], [0, 6, 0], [12, 12, 6]]) talho(c, x, -1, x + l, -h, 1.5, P);
    if (!q) for (const x of [-4.4, 4.4]) { bola(c, x, -13, 3.1, P); bola(c, x, -13, 1.5, V); }
    return;
  }
  const arma = o.pose === 'arma';
  c.save(); if (arma) c.translate(0, -2 - q * 2); else c.rotate(q ? 0.05 : -0.03);
  // pernas e pés para trás
  for (const s of [-1, 1]) {
    risco(c, [s * 4, -21, s * 7.5, -12, s * 6, -3], 6, T);
    massa(c, [s * 6 + 4, -4.6, s * 6 + 4.6, 0.4, s * 6 - 5, 1, s * 6 - 14, 0.6, s * 6 - 14, -2.8, s * 6 - 4, -5.4], T);
    for (let i = 0; i < 3; i++) talho(c, s * 6 - 13 + i * 2.7, -2, s * 6 - 11.6 + i * 2.7, 0.6, 1, P);
  }
  // corpo miúdo com tanga de folhas
  massa(c, [-8, -42, 8, -42, 9, -30, 7, -19, -7, -19, -9, -30], T);
  for (const x of [-7, -2.4, 2.4, 7]) { massa(c, [x - 3.4, -24, x + 3.4, -24, x + 1.4, -12, x - 1.4, -12], T); talho(c, x, -22, x, -14, 1.3, P); }
  risco(c, [-5, -38, 0, -35.6, 5, -38], 1.3, P); talho(c, 0, -34, 0, -27, 1.2, P);
  // braços
  if (arma) for (const s of [-1, 1]) { risco(c, [s * 7, -40, s * 17, -46, s * 14, -60], 5, T); for (const d of [-3, 0, 3]) talho(c, s * 14 + d * 0.4, -58, s * 14 + d * 1.5, -68, 2.6, T); }
  else { risco(c, [-7, -40, -18, -33, -11, -26], 5, T); risco(c, [7, -40, 17, -33, 10, -27], 5, T); }
  // cabelo em chamas
  const w = q ? 2 : -2;
  massa(c, [-12, -50, -18 + w, -62, -11, -64, -13 + w, -78, -4, -71, 1 + w, -87, 6, -72, 14 + w, -79, 12, -65, 19 + w, -62, 12, -50], V);
  massa(c, [-7, -56, -8, -66, -2, -64, 1 + w * 0.6, -75, 4, -65, 9, -67, 8, -56], T);
  // rosto
  massa(c, [-10, -58, 0, -62, 10, -58, 10.6, -49, 6, -42, -6, -42, -10.6, -49], T);
  massa(c, [-7.8, -56, 0, -58.6, 7.8, -56, 8, -49.6, 4.6, -44.2, -4.6, -44.2, -8, -49.6], P);
  poli(c, [-6.4, -55, -0.8, -52, -2.4, -49.8, -6, -51], V); poli(c, [7, -55, 1.4, -52, 3, -49.8, 6.6, -51], V);
  massa(c, [-5, -48.6, 0.4, -47.4, 5.8, -48.6, 3.6, -45.2, -3, -45.2], T); for (const x of [-2.6, 0.2, 3]) poli(c, [x - 1, -48, x + 1, -48, x, -46.2], P);
  c.restore();
}

/** Pegada virada. A ponta dos dedos fica em +x. @param {C} c */
export function pegada(c) {
  massa(c, [-9, -3, -4, -4.4, 4, -5, 6, 0, 4, 5, -4, 4.4, -9, 3], V);
  for (const [x, y, r] of [[9.4, -5, 1.9], [10.8, -1.7, 2.1], [10.6, 1.8, 2], [9, 5, 1.8]]) bola(c, x, y, r, V);
  massa(c, [-6, -1.4, 2, -2.4, 3, 0, 2, 2.4, -6, 1.4], T);
}

/** Caipora: dona da mata, montada num porco-do-mato. @param {C} c @param {{pose:'anda'|'apita', q?:number}} o */
export function caipora(c, o) {
  const q = o.q || 0, ap = o.pose === 'apita', b = ap ? 0 : q ? -2 : 0;
  // pernas do caititu
  const pe = ap ? [-15, -8, 8, 15] : q ? [-19, -5, 5, 19] : [-13, -10, 11, 14];
  [-13, -8, 8, 13].forEach((a, i) => { poli(c, [a - 3.4, -14, a + 3.4, -14, pe[i] + 2.6, -3, pe[i] + 3.4, 0, pe[i] - 2.6, 0], T); });
  c.save(); c.translate(0, b);
  massa(c, [-23, -18, -20, -30, -4, -34, 12, -32, 24, -26, 34, -17, 32, -11, 20, -11, 8, -10, -14, -10], T);
  for (let i = 0; i < 9; i++) poli(c, [-21 + i * 4.6, -29 - Math.sin(i * 0.38) * 3.4, -23.4 + i * 4.6, -37 - Math.sin(i * 0.38) * 4, -17.4 + i * 4.6, -30 - Math.sin(i * 0.38) * 3.4], T);
  for (let i = 0; i < 7; i++) talho(c, -17 + i * 4.8, -25 + (i % 2) * 4, -12 + i * 4.8, -21 + (i % 2) * 4, 1.6, P);
  bola(c, 23, -21, 2, P); bola(c, 23.4, -21, 1, T); poli(c, [27, -13, 31, -21, 30, -12.6], P); talho(c, -23, -24, -31, -31, 2.6, T);
  // corpo peludo
  poli(c, [-9, -50, 7, -50, 10, -36, 8, -24, 11, -16, 2, -20, -4, -14, -8, -21, -13, -17, -11, -32], T);
  for (const [x, y] of [[-6, -44], [2, -45], [-7, -35], [0, -36], [5, -32], [-3, -27]]) talho(c, x, y, x + 2, y + 6, 1.6, P);
  // braço e apito, ou lança
  if (ap) {
    risco(c, [6, -47, 18, -46, 12, -56], 5, T); poli(c, [9, -59, 21, -61, 21, -56, 9, -55.6], T); bola(c, 15, -58.4, 1.3, P);
    for (const k of [0, 1, 2]) { c.beginPath(); c.arc(20, -58.6, 7 + k * 6 + q * 2, -0.6, 0.6); c.strokeStyle = V; c.lineWidth = 3 - k * 0.4; c.stroke(); }
  } else { risco(c, [6, -47, 15, -42, 17, -36], 5, T); risco(c, [12, -14, 23, -76], 2.6, T); poli(c, [22.6, -74, 19, -80, 25.4, -92, 27.6, -79], T); talho(c, 23.6, -77, 25, -87, 1.3, P); }
  // cabeleira até a sela e rosto
  massa(c, [-10, -76, 3, -80, 12, -73, 11, -62, 6, -54, -2, -50, -9, -38, -19, -34, -17, -50, -17, -66], T);
  for (const [x, y, x2, y2] of [[-8, -73, -13, -52], [-11, -62, -15, -42], [-4, -76, -9, -60]]) talho(c, x, y, x2, y2, 1.7, P);
  massa(c, [-3, -70, 4, -73, 10, -69, 9.6, -61, 4, -57, -2, -60], P);
  poli(c, [-0.8, -67.6, 3.4, -66, 2.4, -64, -0.4, -64.6], V); poli(c, [9.4, -67.6, 5.6, -66, 6.4, -64, 9, -64.6], V); risco(c, [2, -60.6, 4.6, -61.4, 7, -60.6], 1.3, T);
  massa(c, [-9, -75, -6, -84, -1, -79, 3, -88, 6, -79, 12, -82, 10, -73, 0, -77], V); // cocar de penas
  c.restore();
}

/** Mapinguari: um olho, couro duro e a boca na barriga. @param {C} c @param {{pose:'anda'|'arma'|'boca', q?:number}} o */
export function mapinguari(c, o) {
  const q = o.q || 0, arma = o.pose === 'arma', boca = o.pose === 'boca';
  const d = o.pose === 'anda' ? (q ? 4 : -4) : 0;
  c.save(); if (boca) c.translate(0, q ? 1.6 : 0); else if (arma) c.scale(1, 1.03);
  for (const s of [-1, 1]) {
    poli(c, [s * 6, -34, s * 25, -34, s * 23 + d * s, -4, s * 27 + d * s, 0, s * 7 + d * s, 0, s * 8, -14], T);
    for (const x of [11, 16, 21]) poli(c, [s * x + d * s - 1.6, 0, s * x + d * s, -5, s * x + d * s + 1.6, 0], P);
  }
  // corpo de pelo em pontas
  const p = [];
  for (let i = 0; i <= 26; i++) { const a = (i / 26) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 1.1 : 0.98; p.push(Math.cos(a) * 34 * r, -56 + Math.sin(a) * 39 * r); }
  poli(c, p, T);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.55 + (i % 5) * 0.09, x = Math.cos(a) * 32 * r, y = -58 + Math.sin(a) * 36 * r; if (Math.hypot(x, (y + 47) * 0.8) < 19 || y < -84) continue; talho(c, x, y, x + 2, y + 7, 1.9, P); }
  // braços até o chão, ou erguidos
  for (const s of [-1, 1]) {
    const pts = arma ? [s * 26, -78, s * 48, -88, s * 40, -112] : boca ? [s * 27, -76, s * 50, -62, s * 44, -36] : [s * 27, -76, s * 47, -56, s * 38 + d, -24];
    risco(c, pts, 14, T); const mx = pts[4], my = pts[5], g = arma ? -1 : 1;
    for (const k of [-5, 0, 5]) poli(c, [mx + k - 2.6, my + g * 3, mx + k * 1.6, my + g * 17, mx + k + 2.6, my + g * 3], T);
    talho(c, pts[0] + s * 7, (pts[1] + pts[3]) / 2 - 3, (pts[2] + mx) / 2, (pts[3] + my) / 2, 1.9, P);
  }
  // cabeça afundada, um olho só
  massa(c, [-15, -88, -12, -103, 0, -108, 12, -103, 15, -88, 0, -82], T); for (const x of [-9, 0, 9]) poli(c, [x - 4, -103, x * 1.3, -114, x + 4, -103], T);
  massa(c, [-9, -94, 0, -101, 9, -94, 0, -87.6], P); bola(c, 1.6, -94, 4.2, V); bola(c, 2, -94, 1.8, T); risco(c, [-10, -99, 0, -103, 10, -99], 1.6, P);
  // a boca
  if (boca) {
    massa(c, [0, -76, 15, -66, 20, -48, 14, -30, 0, -22, -14, -30, -20, -48, -15, -66], P);
    massa(c, [0, -72, 12, -64, 16, -48, 11, -32, 0, -26, -11, -32, -16, -48, -12, -64], V);
    massa(c, [0, -62, 6, -52, 6, -40, 0, -33, -6, -40, -6, -52], T);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const y = -67 + i * 7.6, x = s * (16.5 - Math.abs(i - 2.5) * 2.6); poli(c, [x, y - 3.4, x - s * 8, y, x, y + 3.4], P); }
  } else { risco(c, [0, -71, -4, -48, 0, -28], 3.4, P); for (let i = 0; i < 5; i++) talho(c, -7, -65 + i * 8, 5, -63 + i * 8, 2, P); }
  c.restore();
}

/** Saci. @param {C} c @param {{pose:'pula'|'gira'|'ri', q?:number}} o */
export function saci(c, o) {
  const q = o.q || 0, gira = o.pose === 'gira';
  if (gira) {
    for (const [y, l, w] of [[0, 9, 4], [-9, 15, 4.6], [-19, 20, 5], [-30, 24, 5.4], [-42, 25, 5]]) { risco(c, [-l + (q ? 5 : 0), y - 2, 0, y + 7, l - (q ? 0 : 5), y - 3], w, T); talho(c, -l * 0.6, y + 1, l * 0.5, y + 1.6, 1.5, P); }
    for (const [x, y] of [[-27, -20], [28, -34], [-24, -46], [25, -10]]) massa(c, [x - 4, y, x, y - 3 - q, x + 4, y, x, y + 2], T);
  } else {
    const h = o.pose === 'pula' && q ? -7 : 0; c.save(); c.translate(0, h);
    risco(c, [0, -24, 3 - h * 0.3, -13, 0, -3], 7.4, T); massa(c, [-5, -4, 1, -5, 11, -2.6, 12, 0.4, -4, 0.6], T);
    poli(c, [-9, -28, 9, -28, 8, -18, 2, -20, -8, -17], T); talho(c, -6, -22, 5, -24, 1.6, P);
    c.restore();
  }
  const y0 = gira ? -2 : o.pose === 'pula' && q ? -7 : 0;
  c.save(); c.translate(gira ? (q ? 1.5 : -1.5) : 0, y0);
  massa(c, [-9, -48, 9, -48, 9.6, -36, 7, -26, -7, -26, -9.6, -36], T); risco(c, [-5, -42, 0, -40, 5, -42], 1.4, P); talho(c, 0, -38, 0, -30, 1.3, P);
  if (o.pose === 'ri') { risco(c, [-8, -45, -21, -39, -8, -32], 5.4, T); risco(c, [8, -45, 21, -39, 8, -32], 5.4, T); } else { risco(c, [-8, -45, -20, -50, -23, -61], 5.4, T); risco(c, [8, -45, 21, -44, 25, -54], 5.4, T); for (const [x, y] of [[-23, -61], [25, -54]]) for (const d of [-3, 0, 3]) talho(c, x, y + 2, x + d * 1.4, y - 6, 2.4, T); }
  massa(c, [-10, -66, 10, -66, 11, -57, 6, -48, -6, -48, -11, -57], T);
  poli(c, [-6, -59.6, -1.2, -58.4, -1.8, -56.4, -5.4, -57], P); poli(c, [8.6, -59.6, 3.4, -58.4, 4, -56.4, 8, -57], P);
  risco(c, [-6.4, -61.8, -1, -60.8], 1.2, P); risco(c, [8.8, -62.4, 3.4, -60.8], 1.2, P); talho(c, 1.4, -57, 2.2, -54.6, 1.1, P);
  risco(c, [-1.4, -52.2, 2.6, -50.8, 6.6, -53], 1.4, P);
  // cachimbo e gorro
  risco(c, [7, -52, 14, -50], 1.8, T); poli(c, [13, -55, 19, -55, 18, -48, 14, -48], T); if (o.pose === 'ri') for (const k of [0, 1]) risco(c, [16 + k * 3, -58 - k * 6, 13 + k * 3, -62 - k * 6, 17 + k * 3, -65 - k * 6], 1.8, T);
  massa(c, [-12, -63, -11, -74, -2, -84, -14, -91, -20, -84, -22, -92, -12, -99, 4, -90, 12, -74, 12, -63, 0, -66], V);
  risco(c, [-11, -65, 0, -68, 11.5, -65], 2, P); talho(c, -5, -74, 1, -83, 1.7, P);
  c.restore();
}

/** Alma da procissão. @param {C} c @param {string} cor @param {number} q */
export function alma(c, cor, q) {
  const w = q ? 2 : -2;
  massa(c, [-8, -30, 0, -37, 8, -30, 10, -14, 8 + w, 0, 3, -5, -1 + w, 1, -5, -5, -10 + w, 0, -10, -14], cor);
  massa(c, [-5, -28, 0, -32, 5, -28, 5, -21, 0, -18, -5, -21], P); bola(c, -1.4, -25.4, 1.2, cor, 1.7); bola(c, 2.6, -25.4, 1.2, cor, 1.7);
  risco(c, [7, -16, 12, -17], 2.6, cor); poli(c, [10.6, -17, 14, -17, 14, -25, 10.6, -25], P); poli(c, [11.2, -25, 13.6, -25, 12.6, -31], cor);
}

/** Vela acesa. @param {C} c @param {number} q @param {string} cor */
export function vela(c, q, cor) {
  poli(c, [-7, 0, 7, 0, 5, -4, -5, -4], T); poli(c, [-4, -3, 4, -3, 4, -20, 2, -18, 0, -21, -2, -18, -4, -20], cor); talho(c, -1.6, -17, -1.6, -6, 1.6, P); chama(c, 0, -19, 15, q, true);
}
/** Balão de São João. @param {C} c @param {string} cor */
export function balao(c, cor) {
  poli(c, [0, -44, 15, -30, 11, -14, 4, -8, -4, -8, -11, -14, -15, -30], cor); poli(c, [0, -41, 5, -30, 3, -12, -3, -12, -5, -30], P); poli(c, [0, -36, 2, -30, 1, -15, -1, -15, -2, -30], cor);
  for (const s of [-1, 1]) talho(c, s * 11, -29, s * 7, -15, 1.7, P); poli(c, [-5, -9, 5, -9, 4, -4, -4, -4], T); chama(c, 0, 4, 9, 1, false);
}
/** Estaca da cerca, com espinhos. @param {C} c @param {string} cor */
export function estaca(c, cor) {
  poli(c, [-4.4, 1, -4, -24, 0, -31, 4, -24, 4.4, 1], cor); for (const y of [-7, -14, -21]) { talho(c, -2, y, -2, y - 5, 1.3, P); for (const s of [-1, 1]) talho(c, s * 3, y, s * 10, y - 4, 2.4, cor); }
}

/** Árvore da mata. @param {C} c @param {number} v */
export function arvore(c, v) {
  const s = v ? -1 : 1;
  poli(c, [-13, 4, -7, -10, -6, -58, 7, -58, 8, -10, 15, 4, 6, 1, 0, 5, -6, 1], T); for (const x of [-3, 1, 4.6]) talho(c, x, -6, x + s, -46, 1.7, P);
  risco(c, [0, -46, s * 12, -56, s * 20, -68], 6, T);
  for (const [x, y, r] of [[-15, -72, 17], [13, -78, 19], [-2, -93, 18], [s * 22, -66, 12]]) {
    const p = []; for (let i = 0; i < 22; i++) { const a = i * Math.PI / 11, k = i % 2 ? r : r * 0.82; p.push(x + Math.cos(a) * k, y + Math.sin(a) * k * 0.9); } poli(c, p, T);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + v, k = r * 0.52; talho(c, x + Math.cos(a) * k - 3, y + Math.sin(a) * k * 0.8 + 1, x + Math.cos(a) * k + 4, y + Math.sin(a) * k * 0.8 - 2, 2, P); }
  }
}
/** Samambaia. @param {C} c */
export function samambaia(c) {
  for (const [a, l] of [[-2.7, 30], [-2.2, 38], [-1.57, 42], [-0.95, 38], [-0.45, 30]]) {
    const x = Math.cos(a) * l, y = Math.sin(a) * l; risco(c, [0, 0, x * 0.45, y * 0.8, x, y * 0.82], 2.4, T);
    for (let i = 1; i < 7; i++) { const t = i / 7, px = x * t * (0.7 + t * 0.3), py = y * t * (1.15 - t * 0.33); for (const s of [-1, 1]) talho(c, px, py, px + Math.cos(a + s * 1.1) * (10 - i), py + Math.sin(a + s * 1.1) * (10 - i), 2.8, T); }
  }
}
