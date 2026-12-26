// @ts-check
// Contas de geometria usadas por todas as regras.
import { B } from './balanco.js';

export const VOLTA = Math.PI * 2;
/** @param {number} v @param {number} a @param {number} b */
export const limitar = (v, a, b) => (v < a ? a : v > b ? b : v);
/** Menor diferença entre dois ângulos, de -PI a PI. @param {number} a @param {number} b */
export function difAng(a, b) {
  let d = (a - b) % VOLTA;
  if (d > Math.PI) d -= VOLTA;
  if (d < -Math.PI) d += VOLTA;
  return d;
}
/** @param {{x:number,y:number}} a @param {{x:number,y:number}} b */
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** @param {{x:number,y:number}} a @param {{x:number,y:number}} b */
export const angulo = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);

/** Distância de um ponto a um segmento. @param {number} px @param {number} py @param {number} x1 @param {number} y1 @param {number} x2 @param {number} y2 */
export function distSegmento(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const q = dx * dx + dy * dy;
  const t = q ? limitar(((px - x1) * dx + (py - y1) * dy) / q, 0, 1) : 0;
  return Math.hypot(px - x1 - dx * t, py - y1 - dy * t);
}

/** Ponto onde uma reta bate na borda da arena. @param {number} x @param {number} y @param {number} ang @param {number} [folga] */
export function ateBorda(x, y, ang, folga = 0) {
  const c = Math.cos(ang), s = Math.sin(ang);
  const { l, a } = B.arena;
  let t = Infinity;
  if (c > 1e-6) t = Math.min(t, (l - folga - x) / c);
  if (c < -1e-6) t = Math.min(t, (folga - x) / c);
  if (s > 1e-6) t = Math.min(t, (a - folga - y) / s);
  if (s < -1e-6) t = Math.min(t, (folga - y) / s);
  t = Math.max(0, t);
  return { x: x + c * t, y: y + s * t };
}

/** Área de um laço de pontos. @param {{x:number,y:number}[]} p */
export function area(p) {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j].x * p[i].y - p[i].x * p[j].y;
  return Math.abs(s / 2);
}
/** O ponto está dentro da volta? @param {{x:number,y:number}} o @param {{x:number,y:number}[]} p */
export function dentro(o, p) {
  let d = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i].y > o.y) !== (p[j].y > o.y) && o.x < (p[j].x - p[i].x) * (o.y - p[i].y) / (p[j].y - p[i].y) + p[i].x) d = !d;
  }
  return d;
}

/** Prende um corpo dentro da arena. @param {{x:number,y:number}} o @param {number} r */
export function prender(o, r) {
  o.x = limitar(o.x, r, B.arena.l - r);
  o.y = limitar(o.y, r, B.arena.a - r);
}
