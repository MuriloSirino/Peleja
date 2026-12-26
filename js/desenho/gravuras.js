// @ts-check
// Prepara todas as imagens do jogo de uma vez, antes da partida.
import { COR, gravar, tela, pincel, poli, talho, risco, bola, estrela, massa } from './tinta.js';
import * as b from './bonecos.js';
import { B } from '../regras/balanco.js';
import { criarSorteio } from '../regras/sorteio.js';

/** @typedef {import('./tinta.js').Carimbo} Carimbo */
/** Tamanho de cada figura na arena. */
export const TAM = { zefa: 0.74, rival: 0.76, chefe: 1.22, corpo: 0.78, mula: 0.84, carcara: 0.84, cascavel: 0.86, jagunco: 0.8, porta: 0.8, icone: 0.6, sol: 1 };
export const MARGEM = 170; // quanto do lado de fora da arena é desenhado

/** Lista de gravuras: nome, tamanho, caixa e desenho. */
function lista() {
  /** @type {[string, number, number[], (c:CanvasRenderingContext2D)=>void, any?][]} */
  const l = [];
  const cz = [-50, -100, 124, 112], cm = [-52, -116, 126, 128];
  for (const sem of [false, true]) {
    const z = (/** @type {string} */ n, /** @type {any} */ o) => l.push([(sem ? 'zs_' : 'z_') + n, TAM.zefa, cz, (c) => b.zefa(c, { cor: COR.heroi, semChapeu: sem, ...o })]);
    z('p0', {}); z('p1', { respira: 1 });
    for (let i = 0; i < 4; i++) z('a' + i, { passo: i });
    for (let i = 0; i < 3; i++) z('g' + i, { golpe: i });
    z('dor', { dor: true });
  }
  for (let i = 0; i < 4; i++) {
    l.push(['r_a' + i, TAM.rival, cm, (c) => b.zefa(c, { cor: COR.tinta, sombra: true, passo: i })]);
    l.push(['r_s' + i, TAM.rival, cm, (c) => b.zefa(c, { cor: COR.tinta, sombra: true, passo: i, saco: true })]);
    l.push(['c_a' + i, TAM.chefe, cm, (c) => b.zefa(c, { cor: COR.tinta, sombra: true, passo: i })]);
  }
  l.push(['r_dor', TAM.rival, cm, (c) => b.zefa(c, { cor: COR.tinta, sombra: true, dor: true })]);
  for (let i = 0; i < 2; i++) {
    l.push(['c_p' + i, TAM.chefe, cm, (c) => b.zefa(c, { cor: COR.tinta, sombra: true, respira: i })]);
    l.push(['c_x' + i, TAM.chefe, cm, (c) => { c.rotate(i ? 0.05 : -0.03); b.zefa(c, { cor: COR.tinta, sombra: true, cansada: true }); }]);
  }
  for (let i = 0; i < 3; i++) l.push(['c_g' + i, TAM.chefe, cm, (c) => b.zefa(c, { cor: COR.tinta, sombra: true, golpe: i })]);

  const cc = [-30, -78, 60, 88];
  for (let i = 0; i < 4; i++) l.push(['corpo_a' + i, TAM.corpo, cc, (c) => b.corpo(c, { pose: 'anda', q: i })]);
  for (const p of /** @type {const} */ (['arma', 'pula', 'cai'])) l.push(['corpo_' + p, TAM.corpo, [-36, -82, 72, 94], (c) => b.corpo(c, { pose: p })]);
  for (let i = 0; i < 2; i++) l.push(['ossos' + i, TAM.corpo, [-26, -34, 52, 42], (c) => b.ossos(c, i)]);
  const mu = [-50, -98, 100, 108];
  for (let i = 0; i < 2; i++) for (const p of /** @type {const} */ (['anda', 'cava', 'corre', 'tonta'])) l.push([`mula_${p}${i}`, TAM.mula, mu, (c) => b.mula(c, { pose: p, q: i })]);
  for (let i = 0; i < 4; i++) l.push(['carcara_v' + i, TAM.carcara, [-44, -26, 88, 54], (c) => b.carcara(c, { pose: 'voa', q: i })]);
  l.push(['carcara_m', TAM.carcara, [-36, -36, 72, 72], (c) => b.carcara(c, { pose: 'mergulha' })]);
  for (let i = 0; i < 2; i++) l.push(['carcara_c' + i, TAM.carcara, [-42, -50, 84, 58], (c) => b.carcara(c, { pose: 'chao', q: i })]);
  const cv = [-50, -58, 100, 68];
  l.push(['cascavel_m', TAM.cascavel, cv, (c) => b.cascavel(c, { pose: 'monte' })]);
  for (let i = 0; i < 2; i++) { l.push(['cascavel_c' + i, TAM.cascavel, cv, (c) => b.cascavel(c, { pose: 'chocalho', q: i })]); l.push(['cascavel_f' + i, TAM.cascavel, cv, (c) => b.cascavel(c, { pose: 'fora', q: i })]); }
  l.push(['cascavel_b', TAM.cascavel, cv, (c) => b.cascavel(c, { pose: 'bote' })]);
  for (let i = 0; i < 2; i++) { l.push(['jagunco_a' + i, TAM.jagunco, [-36, -86, 88, 98], (c) => b.jagunco(c, { pose: 'anda', q: i })]); l.push(['jagunco_m' + i, TAM.jagunco, [-36, -86, 88, 98], (c) => b.jagunco(c, { pose: 'mira', q: i })]); }

  // fogo, objetos e marcas
  for (let i = 0; i < 3; i++) {
    l.push(['chama' + i, 1, [-14, -30, 28, 34], (c) => b.chama(c, 0, 0, 25, i), { contorno: 1.4 }]);
    // o fogo do herói tem a base azul: dá para saber de quem é
    l.push(['brasa' + i, 1, [-12, -24, 24, 30], (c) => { b.chama(c, 0, 0, 19, i); talho(c, -8, 2.4, 8, 2.4, 3, COR.heroi); }, { contorno: 1.2 }]);
    l.push(['halo' + i, 1, [-36, -36, 72, 72], (c) => { const r = i * 0.13; for (let k = 0; k < 12; k++) { const a = r + k * Math.PI / 6; talho(c, Math.cos(a) * 21, Math.sin(a) * 21, Math.cos(a) * (k % 2 ? 29 : 34), Math.sin(a) * (k % 2 ? 29 : 34), 5, COR.perigo); } c.beginPath(); c.arc(0, 0, 20, 0, 7); c.lineWidth = 2.4; c.strokeStyle = COR.perigo; c.stroke(); }, { contorno: 1 }]);
  }
  for (let i = 0; i < 2; i++) l.push(['sol' + i, 1, [-96, -96, 192, 192], (c) => b.sol(c, 52, i), { contorno: 0 }]);
  l.push(['gomo', 1, [-13, -13, 26, 26], (c) => { bola(c, 0, 0, 9.5, COR.tinta); talho(c, -6, -2, 6, -3, 2.4, COR.papel); talho(c, -5, 3, 5, 2.6, 2.4, COR.papel); }, { contorno: 1 }]);
  l.push(['cabecaCobra', 1, [-18, -20, 40, 36], (c) => { b.chama(c, -8, -2, 17, 1, false); massa(c, [-10, -7, 4, -10, 17, -4, 15, 4, 3, 8, -10, 6], COR.tinta); bola(c, 4, -3, 2.6, COR.papel); bola(c, 5, -3, 1.2, COR.tinta); poli(c, [9, 4, 11, 9, 12.6, 3], COR.papel); }, { contorno: 1.2 }]);
  l.push(['bala', 1, [-12, -7, 24, 14], (c) => { massa(c, [-9, 0, 0, -4.6, 8, 0, 0, 4.6], COR.perigo); bola(c, 2, 0, 2, COR.tinta); }, { contorno: 1.4, falhas: false }]);
  l.push(['foguete', 1, [-20, -9, 36, 18], (c) => { massa(c, [-5, -4, -16, -3, -11, 0, -17, 3, -5, 4], COR.perigo); poli(c, [-6, -4.4, 6, -4.4, 13, 0, 6, 4.4, -6, 4.4], COR.tinta); talho(c, -4, 0, 7, 0, 1.8, COR.papel); }, { contorno: 1.2 }]);
  l.push(['contaMal', 1, [-11, -11, 22, 22], (c) => { estrela(c, 0, 0, 10, COR.perigo, 8, 0.62); bola(c, 0, 0, 3.4, COR.tinta); }, { contorno: 1.2, falhas: false }]);
  l.push(['conta', 1, [-10, -10, 20, 20], (c) => { bola(c, 0, 0, 7, COR.heroi); poli(c, [-1.3, -4.6, 1.3, -4.6, 1.3, -1.6, 4, -1.6, 4, 0.8, 1.3, 0.8, 1.3, 4.8, -1.3, 4.8, -1.3, 0.8, -4, 0.8, -4, -1.6, -1.3, -1.6], COR.papel); }, { contorno: 1.4, falhas: false }]);
  l.push(['chapeuAzul', 1, [-24, -20, 48, 34], (c) => { c.save(); c.scale(0.95, 0.95); massa(c, [-20, 9, -18, -3, -9, -13, 0, -16, 9, -13, 18, -3, 20, 9, 11, 4, 0, 3, -11, 4], COR.heroi); risco(c, [-15, 1, 0, -4.5, 15, 1], 1.8, COR.papel); estrela(c, 0, -9.4, 4, COR.papel); c.restore(); }]);
  l.push(['chapeuMal', 1, [-28, -24, 56, 40], (c) => { c.save(); c.scale(1.2, 1.2); b.ICONES.chapeu(c); c.restore(); for (const x of [-20, -7, 7, 20]) talho(c, x, 8, x * 1.1, 15, 3, COR.perigo); }]);
  for (const id of Object.keys(b.ICONES)) l.push(['i_' + id, 1, [-22, -24, 44, 46], b.ICONES[id], { contorno: 0 }]);
  l.push(['premio', 1, [-26, -30, 52, 58], (c) => { poli(c, [-19, -8, 19, -8, 17, 17, -17, 17], COR.tinta); poli(c, [-22, -13, 22, -13, 21, -5, -21, -5], COR.tinta); poli(c, [-16, -4, 16, -4, 14.6, 14, -14.6, 14], COR.papel); talho(c, -18, -9, 18, -9, 1.8, COR.papel); poli(c, [-2, -13, 2, -13, 2, -28, -2, -28], COR.tinta); poli(c, [-7, -20, 7, -20, 7, -24, -7, -24], COR.tinta); }]);
  // lascas de madeira e pingos
  const s = criarSorteio(5);
  for (let i = 0; i < 5; i++) { const w = 5 + i * 1.6; l.push(['lasca' + i, 1, [-14, -6, 28, 12], (c) => poli(c, [-w, s.entre(-1, 1), -w * 0.2, -2.6 - i * 0.2, w, s.entre(-1, 1), w * 0.1, 2.2], COR.tinta), { contorno: 0, falhas: false }]); }
  for (let i = 0; i < 3; i++) l.push(['mancha' + i, 1, [-24, -16, 48, 32], (c) => { for (let k = 0; k < 11; k++) { const a = s.entre(0, 6.3), d = s.n() * s.n() * 19; bola(c, Math.cos(a) * d, Math.sin(a) * d * 0.6, s.entre(0.9, 5 - d * 0.17), COR.tinta); } }, { contorno: 0 }]);
  for (let i = 0; i < 2; i++) l.push(['impacto' + i, 1, [-30, -30, 60, 60], (c) => { estrela(c, 0, 0, i ? 26 : 19, COR.tinta, 9, 0.42); estrela(c, 0, 0, i ? 17 : 11, COR.papel, 9, 0.42); }, { contorno: 1 }]);
  l.push(['tontura', 1, [-8, -8, 16, 16], (c) => { estrela(c, 0, 0, 6.6, COR.tinta, 5, 0.42); estrela(c, 0, 0, 2.8, COR.papel, 5, 0.42); }, { contorno: 1.2, falhas: false }]);
  return l;
}

/** Aos poucos, para não travar a página. @param {number} res pixels por ponto da arena @returns {Promise<Record<string, Carimbo>>} */
export async function prepararGravuras(res) {
  /** @type {Record<string, Carimbo>} */
  const g = {};
  let t = performance.now(), i = 0;
  for (const [nome, esc, [x, y, l, a], faz, op] of lista()) {
    const s = gravar({ x, y, l, a, res: Math.min(4, res * esc), faz, semente: ++i * 17, contorno: 2 / Math.max(0.8, esc), torto: esc < 0.9 ? 0.66 : 0.85, falhas: esc < 0.8 ? 1 : esc < 0.9 ? 2 : 4, ...op });
    g[nome] = { img: s.img, x: s.x * esc, y: s.y * esc, l: s.l * esc, a: s.a * esc };
    if (performance.now() - t > 24) { await new Promise((ok) => setTimeout(ok, 0)); t = performance.now(); }
  }
  return g;
}

/** Veio de madeira sobre o papel. @param {CanvasRenderingContext2D} c @param {number} l @param {number} a @param {number} semente */
export function papel(c, l, a, semente) {
  const s = criarSorteio(semente);
  c.fillStyle = COR.papel; c.fillRect(0, 0, l, a);
  for (let i = 0; i < l * a / 620; i++) {
    const y = s.entre(0, a), x = s.entre(-60, l), w = s.entre(20, 190);
    c.fillStyle = s.n() < 0.5 ? 'rgba(150,115,60,.10)' : 'rgba(255,248,222,.30)';
    c.fillRect(x, y, w, s.entre(0.5, 1.5));
  }
}

/** O chão inteiro, com a borda talhada. @param {number} res @param {number} semente */
export function prepararChao(res, semente) {
  const { l, a } = B.arena, M = MARGEM, s = criarSorteio(semente);
  const t = tela((l + 2 * M) * res, (a + 2 * M) * res), c = pincel(t);
  c.scale(res, res);
  c.fillStyle = COR.tinta; c.fillRect(0, 0, l + 2 * M, a + 2 * M);
  // fora da arena: noite talhada, com estrelas e mandacarus
  c.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = s.entre(0, l + 2 * M), y = s.entre(0, a + 2 * M);
    if (x > M - 26 && x < M + l + 26 && y > M - 26 && y < M + a + 26) continue;
    c.globalAlpha = s.entre(0.12, 0.4); talho(c, x, y, x + s.entre(6, 16), y + s.entre(-2, 2), 1.4, COR.papel);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 46; i++) { const x = s.entre(0, l + 2 * M), y = s.entre(0, a + 2 * M); if (x > M - 44 && x < M + l + 44 && y > M - 44 && y < M + a + 44) continue; estrela(c, x, y, s.entre(3, 8), COR.papel, 4 + s.ate(3), 0.36); }
  c.save(); c.translate(M, M);
  const p = tela(l * res, a * res), k = pincel(p); k.scale(res, res); papel(k, l, a, semente);
  // borda em dentes de serra, irregular
  c.beginPath(); c.moveTo(-10, -10);
  const lado = (/** @type {number} */ n, /** @type {(t:number, f:number)=>[number,number]} */ f) => { for (let i = 0; i <= n; i++) { c.lineTo(...f(i / n, s.entre(-2, 2) - 9)); c.lineTo(...f((i + 0.5) / n, s.entre(5, 10))); } };
  lado(34, (q, f) => [q * l, f]); lado(54, (q, f) => [l - f, q * a]); lado(34, (q, f) => [l - q * l, a - f]); lado(54, (q, f) => [f, a - q * a]);
  c.closePath(); c.save(); c.clip(); c.fillStyle = COR.papel; c.fillRect(-20, -20, l + 40, a + 40); c.drawImage(p, 0, 0, l, a);
  // riscos de goiva girando em torno do centro
  for (let i = 0; i < 520; i++) {
    const x = s.entre(14, l - 14), y = s.entre(14, a - 14), g = Math.atan2(y - a / 2, x - l / 2) + Math.PI / 2 + s.entre(-0.35, 0.35), q = s.entre(5, 13);
    c.globalAlpha = s.entre(0.22, 0.5); talho(c, x, y, x + Math.cos(g) * q, y + Math.sin(g) * q, s.entre(1.2, 2.4), COR.tinta);
  }
  // chão rachado
  c.globalAlpha = 0.3;
  for (let i = 0; i < 15; i++) {
    const x = s.entre(50, l - 50), y = s.entre(50, a - 50), n = 3 + s.ate(3), g0 = s.entre(0, 6);
    for (let j = 0; j < n; j++) { const g = g0 + j * 6.283 / n + s.entre(-0.3, 0.3), q = s.entre(12, 26), x2 = x + Math.cos(g) * q, y2 = y + Math.sin(g) * q * 0.7; risco(c, [x, y, x2, y2], 1.3, COR.tinta); for (const w of [-0.6, 0.6]) risco(c, [x2, y2, x2 + Math.cos(g + w) * q * 0.6, y2 + Math.sin(g + w) * q * 0.42], 1, COR.tinta); }
  }
  // capim seco e pedras
  c.globalAlpha = 0.85;
  for (let i = 0; i < 30; i++) {
    const x = s.entre(26, l - 26), y = s.entre(30, a - 26);
    if (i % 3) { for (let j = -2; j <= 2; j++) talho(c, x + j * 1.8, y, x + j * 4.6, y - s.entre(6, 13) + Math.abs(j) * 1.6, 2.3, COR.tinta); } else { massa(c, [x - 8, y, x - 5, y - 6, x + 3, y - 7, x + 8, y - 1, x + 3, y + 2, x - 4, y + 2], COR.tinta); talho(c, x - 4, y - 3, x + 4, y - 4, 1.7, COR.papel); }
  }
  c.restore(); c.globalAlpha = 1;
  // moldura viva: mandacarus e caveiras montados na borda
  const por = (/** @type {(c:CanvasRenderingContext2D)=>void} */ faz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ e) => {
    const g = gravar({ x: -34, y: -118, l: 68, a: 128, res: Math.min(3, res * e), faz, semente: s.ate(999), contorno: 2.6 }); c.drawImage(g.img, x + g.x * e, y + g.y * e, g.l * e, g.a * e);
  };
  for (const [x, y, v] of [[-4, 150, 0], [l + 4, 260, 1], [-2, 470, 1], [l + 2, 600, 0], [-6, 760, 0], [l + 4, 850, 1], [120, 4, 1], [430, 2, 0]]) por((q) => b.cacto(q, v), x, y, s.entre(0.7, 0.95));
  for (const [x, y] of [[270, 2], [6, 610], [l - 6, 420]]) por((q) => b.caveiraBoi(q), x, y, 0.9);
  c.restore();
  return t;
}
