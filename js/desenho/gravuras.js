// @ts-check
// Prepara todas as imagens do jogo de uma vez, antes da partida.
import { COR, perigo as V, andarDaCor, usarCor, gravar, tela, pincel, poli, talho, risco, bola, estrela, massa } from './tinta.js';
import * as b from './bonecos.js';
import * as mt from './mata.js';
import * as nt from './noite.js';
import { damiao } from './damiao.js';
import { tiao, palha } from './tiao.js';
import { quiteria, lenco, galho } from './quiteria.js';
import { B } from '../regras/balanco.js';
import { criarSorteio } from '../regras/sorteio.js';

/** @typedef {import('./tinta.js').Carimbo} Carimbo */
/** Começo do nome das figuras e desenho de cada herói. @type {Record<string, [string, (c:CanvasRenderingContext2D, o:any)=>void]>} */
export const DESENHO = { zefa: ['z', b.zefa], damiao: ['d', damiao], tiao: ['t', tiao], quiteria: ['q', quiteria] };
/** Tamanho de cada figura na arena. */
export const TAM = { zefa: 0.74, rival: 0.76, chefe: 1.22, corpo: 0.78, mula: 0.84, carcara: 0.84, cascavel: 0.86, jagunco: 0.8, curupira: 0.84, caipora: 0.86, mapinguari: 0.98, saci: 0.82, lobisomem: 0.92, cuca: 0.88, cabra: 0.86, cabrito: 0.8, penada: 0.86, porta: 0.8, icone: 0.6, sol: 1 };
export const MARGEM = 170; // quanto do lado de fora da arena é desenhado

/**
 * Lista de gravuras: nome, tamanho, caixa e desenho.
 * parte 0: não muda de cor e serve em qualquer andar. parte 1: o que é daquele andar ou usa a cor do perigo. parte 2: um herói jogável. parte 3: o chefe do andar. parte 4: quem vem de outro andar ("quem" traz os nomes, juntos por +).
 * @param {number} andar @param {number} parte @param {string} quem herói do campeão daquele andar (partes 1 e 3) ou o jogável (parte 2)
 */
function lista(andar, parte, quem) {
  /** @type {Lista} */
  const l = [];
  if (parte === 4) {
    sertao(l); mata(l); noite(l);
    // cada um traz também o que larga pelo caminho
    const traz = quem.split('+').flatMap((t) => [t + '_', ...(({ cabra: ['cabrito_'], cuca: ['poca'], curupira: ['pegada'] })[t] || [])]);
    return l.filter(([n]) => traz.some((t) => n.startsWith(t)));
  }
  if (!parte) comuns(l); else if (parte === 2) jogavel(l, quem); else if (parte === 3) chefe(l, quem); else {
    porCor(l, quem);
    [sertao, mata, noite][andar - 1](l);
  }
  return l;
}

/** @typedef {[string, number, number[], (c:CanvasRenderingContext2D)=>void, any?][]} Lista */

/** @param {Lista} l @param {string} quem */
function jogavel(l, quem) {
  const [p, faz] = DESENHO[quem];
  const cz = quem === 'tiao' || quem === 'quiteria' ? [-54, -114, 112, 126] : [-50, -112, 124, 124];
  const solto = /** @type {Record<string, (c:CanvasRenderingContext2D)=>void>} */ ({ zefa: chapeuDeZefa, damiao: chapeuDeDamiao, tiao: (c) => palha(c, COR.heroi), quiteria: (c) => lenco(c, COR.heroi) });
  l.push([p + '_chapeu', 1, [-30, -26, 60, 40], solto[quem]]);
  if (quem === 'quiteria') l.push(['ramo', 0.9, [-13, -30, 26, 40], (c) => galho(c, COR.heroi), { contorno: 1.8 }]);
  for (const sem of [false, true]) {
    const z = (/** @type {string} */ n, /** @type {any} */ o) => l.push([p + (sem ? 's_' : '_') + n, TAM.zefa, cz, (c) => faz(c, { cor: COR.heroi, semChapeu: sem, ...o })]);
    z('p0', {}); z('p1', { respira: 1 });
    for (let i = 0; i < 4; i++) z('a' + i, { passo: i });
    for (let i = 0; i < 3; i++) z('g' + i, { golpe: i });
    z('dor', { dor: true });
  }
}

/** @param {CanvasRenderingContext2D} c */
function chapeuDeZefa(c) { c.save(); c.scale(0.95, 0.95); massa(c, [-20, 9, -18, -3, -9, -13, 0, -16, 9, -13, 18, -3, 20, 9, 11, 4, 0, 3, -11, 4], COR.heroi); risco(c, [-15, 1, 0, -4.5, 15, 1], 1.8, COR.papel); estrela(c, 0, -9.4, 4, COR.papel); c.restore(); }
/** @param {CanvasRenderingContext2D} c */
function chapeuDeDamiao(c) { massa(c, [-19, 5, -23, 0, -12, -3, 0, -4, 12, -3, 23, 0, 19, 5, 8, 3, -8, 3], COR.heroi); massa(c, [-13, -1, -14, -11, -7, -19, 0, -20, 7, -19, 14, -11, 13, -1, 0, -3], COR.heroi); risco(c, [-12, -4, 0, -6.6, 12, -4], 1.8, COR.papel); for (const x of [-6, 0, 6]) risco(c, [x * 0.5, -18, x, -9], 1.3, COR.papel); }

/** @param {Lista} l */
function comuns(l) {
  const cc = [-30, -78, 60, 88];
  for (let i = 0; i < 4; i++) l.push(['corpo_a' + i, TAM.corpo, cc, (c) => b.corpo(c, { pose: 'anda', q: i })]);
  for (const p of /** @type {const} */ (['arma', 'pula', 'cai'])) l.push(['corpo_' + p, TAM.corpo, [-36, -82, 72, 94], (c) => b.corpo(c, { pose: p })]);
  for (let i = 0; i < 2; i++) l.push(['ossos' + i, TAM.corpo, [-26, -34, 52, 42], (c) => b.ossos(c, i)]);
  l.push(['gomo', 1, [-13, -13, 26, 26], (c) => { bola(c, 0, 0, 9.5, COR.tinta); talho(c, -6, -2, 6, -3, 2.4, COR.papel); talho(c, -5, 3, 5, 2.6, 2.4, COR.papel); }, { contorno: 1 }]);
  l.push(['conta', 1, [-10, -10, 20, 20], (c) => { bola(c, 0, 0, 7, COR.heroi); poli(c, [-1.3, -4.6, 1.3, -4.6, 1.3, -1.6, 4, -1.6, 4, 0.8, 1.3, 0.8, 1.3, 4.8, -1.3, 4.8, -1.3, 0.8, -4, 0.8, -4, -1.6, -1.3, -1.6], COR.papel); }, { contorno: 1.4, falhas: false }]);
  l.push(['polvora', 1, [-14, -18, 28, 26], (c) => nt.monte(c, COR.heroi), { contorno: 1.6 }], ['pipa', 1, [-38, -17, 58, 34], (c) => nt.pipa(c, COR.heroi), { contorno: 1.8 }], ['fita', 0.9, [-14, -11, 28, 26], (c) => nt.lacinho(c, COR.heroi), { contorno: 1.8 }]);
  l.push(['premio', 1, [-26, -30, 52, 58], (c) => { poli(c, [-19, -8, 19, -8, 17, 17, -17, 17], COR.tinta); poli(c, [-22, -13, 22, -13, 21, -5, -21, -5], COR.tinta); poli(c, [-16, -4, 16, -4, 14.6, 14, -14.6, 14], COR.papel); talho(c, -18, -9, 18, -9, 1.8, COR.papel); poli(c, [-2, -13, 2, -13, 2, -28, -2, -28], COR.tinta); poli(c, [-7, -20, 7, -20, 7, -24, -7, -24], COR.tinta); }]);
  // lascas de madeira e pingos
  const s = criarSorteio(5);
  for (let i = 0; i < 5; i++) { const w = 5 + i * 1.6; l.push(['lasca' + i, 1, [-14, -6, 28, 12], (c) => poli(c, [-w, s.entre(-1, 1), -w * 0.2, -2.6 - i * 0.2, w, s.entre(-1, 1), w * 0.1, 2.2], COR.tinta), { contorno: 0, falhas: false }]); }
  for (let i = 0; i < 3; i++) l.push(['mancha' + i, 1, [-24, -16, 48, 32], (c) => { for (let k = 0; k < 11; k++) { const a = s.entre(0, 6.3), d = s.n() * s.n() * 19; bola(c, Math.cos(a) * d, Math.sin(a) * d * 0.6, s.entre(0.9, 5 - d * 0.17), COR.tinta); } }, { contorno: 0 }]);
  for (let i = 0; i < 2; i++) l.push(['impacto' + i, 1, [-30, -30, 60, 60], (c) => { estrela(c, 0, 0, i ? 26 : 19, COR.tinta, 9, 0.42); estrela(c, 0, 0, i ? 17 : 11, COR.papel, 9, 0.42); }, { contorno: 1 }]);
  l.push(['tontura', 1, [-8, -8, 16, 16], (c) => { estrela(c, 0, 0, 6.6, COR.tinta, 5, 0.42); estrela(c, 0, 0, 2.8, COR.papel, 5, 0.42); }, { contorno: 1.2, falhas: false }]);
  for (let i = 0; i < 2; i++) l.push(['alma' + i, 0.9, [-18, -42, 38, 48], (c) => mt.alma(c, COR.heroi, i), { contorno: 1.6 }]);
  l.push(['estaca', 1, [-14, -36, 28, 40], (c) => mt.estaca(c, COR.heroi), { contorno: 1.6 }]);
}

/** O campeão em tamanho de chefe. @param {Lista} l @param {string} quem */
function chefe(l, quem) {
  const cm = [-52, -126, 126, 138], faz = DESENHO[quem][1];
  for (let i = 0; i < 4; i++) l.push(['c_a' + i, TAM.chefe, cm, (c) => faz(c, { cor: COR.tinta, sombra: true, passo: i })]);
  for (let i = 0; i < 2; i++) {
    l.push(['c_p' + i, TAM.chefe, cm, (c) => faz(c, { cor: COR.tinta, sombra: true, respira: i })]);
    l.push(['c_x' + i, TAM.chefe, cm, (c) => { c.rotate(i ? 0.05 : -0.03); faz(c, { cor: COR.tinta, sombra: true, cansada: true }); }]);
  }
  for (let i = 0; i < 3; i++) l.push(['c_g' + i, TAM.chefe, cm, (c) => faz(c, { cor: COR.tinta, sombra: true, golpe: i })]);
}

/** Tudo que leva a cor do perigo. @param {Lista} l @param {string} quem */
function porCor(l, quem) {
  const cm = [-52, -126, 126, 138];
  const faz = DESENHO[quem][1];
  for (let i = 0; i < 4; i++) {
    l.push(['r_a' + i, TAM.rival, cm, (c) => faz(c, { cor: COR.tinta, sombra: true, passo: i })]);
    l.push(['r_s' + i, TAM.rival, cm, (c) => faz(c, { cor: COR.tinta, sombra: true, passo: i, saco: true })]);
  }
  l.push(['r_dor', TAM.rival, cm, (c) => faz(c, { cor: COR.tinta, sombra: true, dor: true })]);
  for (let i = 0; i < 3; i++) {
    l.push(['chama' + i, 1, [-14, -30, 28, 34], (c) => b.chama(c, 0, 0, 25, i), { contorno: 1.4 }]);
    // o fogo do herói tem a base azul: dá para saber de quem é
    l.push(['brasa' + i, 1, [-12, -24, 24, 30], (c) => { b.chama(c, 0, 0, 19, i); talho(c, -8, 2.4, 8, 2.4, 3, COR.heroi); }, { contorno: 1.2 }]);
    l.push(['halo' + i, 1, [-36, -36, 72, 72], (c) => { const r = i * 0.13; for (let k = 0; k < 12; k++) { const a = r + k * Math.PI / 6; talho(c, Math.cos(a) * 21, Math.sin(a) * 21, Math.cos(a) * (k % 2 ? 29 : 34), Math.sin(a) * (k % 2 ? 29 : 34), 5, V); } c.beginPath(); c.arc(0, 0, 20, 0, 7); c.lineWidth = 2.4; c.strokeStyle = V; c.stroke(); }, { contorno: 1 }]);
  }
  for (let i = 0; i < 2; i++) l.push(['sol' + i, 1, [-96, -96, 192, 192], (c) => b.sol(c, 52, i), { contorno: 0 }]);
  l.push(['cabecaCobra', 1, [-18, -20, 40, 36], (c) => { b.chama(c, -8, -2, 17, 1, false); massa(c, [-10, -7, 4, -10, 17, -4, 15, 4, 3, 8, -10, 6], COR.tinta); bola(c, 4, -3, 2.6, COR.papel); bola(c, 5, -3, 1.2, COR.tinta); poli(c, [9, 4, 11, 9, 12.6, 3], COR.papel); }, { contorno: 1.2 }]);
  l.push(['bala', 1, [-12, -7, 24, 14], (c) => { massa(c, [-9, 0, 0, -4.6, 8, 0, 0, 4.6], V); bola(c, 2, 0, 2, COR.tinta); }, { contorno: 1.4, falhas: false }]);
  l.push(['foguete', 1, [-20, -9, 36, 18], (c) => { massa(c, [-5, -4, -16, -3, -11, 0, -17, 3, -5, 4], V); poli(c, [-6, -4.4, 6, -4.4, 13, 0, 6, 4.4, -6, 4.4], COR.tinta); talho(c, -4, 0, 7, 0, 1.8, COR.papel); }, { contorno: 1.2 }]);
  l.push(['contaMal', 1, [-11, -11, 22, 22], (c) => { estrela(c, 0, 0, 10, V, 8, 0.62); bola(c, 0, 0, 3.4, COR.tinta); }, { contorno: 1.2, falhas: false }]);
  l.push(['chapeuMal', 1, [-28, -24, 56, 40], (c) => { c.save(); c.scale(1.2, 1.2); b.ICONES.chapeu(c); c.restore(); for (const x of [-20, -7, 7, 20]) talho(c, x, 8, x * 1.1, 15, 3, V); }]);
  for (const id of Object.keys(b.ICONES)) l.push(['i_' + id, 1, [-22, -24, 44, 46], b.ICONES[id], { contorno: 0 }]);
  // encantos: cada um tem a sua auréola
  for (let i = 0; i < 3; i++) {
    l.push(['duplo' + i, 1, [-40, -36, 80, 72], (c) => { for (const s of [-1, 1]) { c.beginPath(); c.arc(s * (7 + i), 0, 23, s > 0 ? -1.25 : 1.9, s > 0 ? 1.25 : 4.4); c.lineWidth = 5; c.strokeStyle = V; c.stroke(); for (const a of [-0.8, 0, 0.8]) talho(c, s * (7 + i + Math.cos(a) * 25), Math.sin(a) * 25, s * (7 + i + Math.cos(a) * 33), Math.sin(a) * 31, 5, V); } }, { contorno: 1 }]);
    l.push(['santo' + i, 1, [-36, -36, 72, 72], (c) => { c.beginPath(); c.arc(0, 0, 24, 0, 7); c.lineWidth = 4.6; c.strokeStyle = V; c.stroke(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; talho(c, Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a) * (33 - i), Math.sin(a) * (33 - i), 7, V); } for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 + i * 0.12; bola(c, Math.cos(a) * 30, Math.sin(a) * 30, 1.8, V); } }, { contorno: 1 }]);
  }
  l.push(['guarda', 1, [-20, -16, 40, 24], (c) => { massa(c, [-15, 2, -9, -9, 0, -13, 9, -9, 15, 2, 8, -3, 0, -6, -8, -3], V); }, { contorno: 1.4 }]);
  l.push(['almaMal0', 1, [-18, -42, 38, 48], (c) => mt.alma(c, V, 0), { contorno: 1.6 }], ['almaMal1', 1, [-18, -42, 38, 48], (c) => mt.alma(c, V, 1), { contorno: 1.6 }]);
  l.push(['balaoMal', 1, [-20, -50, 40, 60], (c) => mt.balao(c, COR.tinta)], ['balao', 0.92, [-20, -50, 40, 60], (c) => mt.balao(c, COR.heroi)], ['estacaMal', 1, [-14, -36, 28, 40], (c) => mt.estaca(c, V), { contorno: 1.6 }]);
  for (let i = 0; i < 2; i++) l.push(['vela' + i, 1.1, [-12, -42, 24, 46], (c) => mt.vela(c, i, COR.heroi), { contorno: 1.6 }]);
}

/** @param {Lista} l */
function sertao(l) {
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
}

/** @param {Lista} l */
function mata(l) {
  for (let i = 0; i < 2; i++) {
    l.push(['curupira_e' + i, TAM.curupira, [-28, -36, 56, 42], (c) => mt.curupira(c, { pose: 'moita', q: i })]);
    for (const p of /** @type {const} */ (['arma', 'fora'])) l.push([`curupira_${p}${i}`, TAM.curupira, [-34, -96, 68, 102], (c) => mt.curupira(c, { pose: p, q: i })]);
    for (const p of /** @type {const} */ (['anda', 'apita'])) l.push([`caipora_${p}${i}`, TAM.caipora, [-36, -98, 82, 104], (c) => mt.caipora(c, { pose: p, q: i })]);
    for (const p of /** @type {const} */ (['anda', 'arma', 'boca'])) l.push([`mapinguari_${p}${i}`, TAM.mapinguari, [-58, -136, 116, 142], (c) => mt.mapinguari(c, { pose: p, q: i })]);
    for (const p of /** @type {const} */ (['pula', 'gira', 'ri'])) l.push([`saci_${p}${i}`, TAM.saci, [-36, -114, 74, 122], (c) => mt.saci(c, { pose: p, q: i })]);
  }
  l.push(['pegada', 1.15, [-13, -9, 28, 18], mt.pegada, { contorno: 1.8 }]);
}

/** @param {Lista} l */
function noite(l) {
  const lb = [-50, -112, 104, 120], cb = [-46, -88, 96, 96], pn = [-38, -86, 76, 96];
  for (let i = 0; i < 2; i++) {
    l.push(['lobisomem_anda' + i, TAM.lobisomem, lb, (c) => nt.lobisomem(c, { pose: 'anda', q: i })], ['lobisomem_cansa' + i, TAM.lobisomem, lb, (c) => nt.lobisomem(c, { pose: 'cansa', q: i })]);
    for (const p of /** @type {const} */ (['anda', 'joga'])) l.push([`cuca_${p}${i}`, TAM.cuca, [-46, -112, 86, 118], (c) => nt.cuca(c, { pose: p, q: i })]);
    for (const p of /** @type {const} */ (['anda', 'corre', 'cansa'])) l.push([`cabra_${p}${i}`, TAM.cabra, cb, (c) => nt.cabra(c, { pose: p, q: i })]);
    l.push(['cabrito_anda' + i, TAM.cabrito, [-24, -52, 56, 58], (c) => nt.cabrito(c, { pose: 'anda', q: i })]);
    for (const p of /** @type {const} */ (['anda', 'chama', 'grita'])) l.push([`penada_${p}${i}`, TAM.penada, pn, (c) => nt.penada(c, { pose: p, q: i })]);
    l.push(['poca' + i, 1, [-52, -46, 104, 92], (c) => nt.poca(c, B.cuca.raioPoca, i), { contorno: 0, falhas: 2 }]);
  }
  l.push(['lobisomem_arma', TAM.lobisomem, lb, (c) => nt.lobisomem(c, { pose: 'arma' })], ['lobisomem_salta', TAM.lobisomem, [-52, -92, 110, 100], (c) => nt.lobisomem(c, { pose: 'salta' })]);
  l.push(['cabra_arma0', TAM.cabra, cb, (c) => nt.cabra(c, { pose: 'arma' })]);
  for (const p of /** @type {const} */ (['pula', 'cai'])) l.push(['cabrito_' + p, TAM.cabrito, [-26, -56, 60, 62], (c) => nt.cabrito(c, { pose: p })]);
  // a luz em volta do herói: riscos de goiva em roda, até onde a alma penada aparece
  l.push(['luz', 1, [-92, -92, 184, 184], (c) => { for (let i = 0; i < 64; i++) { const a = i * Math.PI / 32, d = B.penada.ve - (i % 4 ? 9 : 16), f = B.penada.ve + (i % 2 ? 2 : 8); talho(c, Math.cos(a) * f, Math.sin(a) * f, Math.cos(a) * d, Math.sin(a) * d, 2, COR.tinta); } }, { contorno: 0 }]);
}

/** Dá a vez ao navegador sem usar relógio: fora da tela (o próximo jogo do feed), cada setTimeout pode levar 1 segundo. */
const ceder = () => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); ok(undefined); }; c.port2.postMessage(0); });

/**
 * Aos poucos, para não travar a página nem a partida.
 * @param {number} res pixels por ponto da arena @param {number} andar @param {number} parte @param {string} quem @param {()=>number} fatia milissegundos seguidos de trabalho permitidos agora
 * @returns {Promise<Record<string, Carimbo>>}
 */
export async function prepararGravuras(res, andar, parte, quem, fatia) {
  /** @type {Record<string, Carimbo>} */
  const g = {};
  let t = performance.now(), i = 0;
  for (const [nome, esc, [x, y, l, a], faz, op] of lista(andar, parte, quem)) {
    const antes = andarDaCor; usarCor(andar); // a tela pode estar usando outra cor neste momento
    const s = gravar({ x, y, l, a, res: Math.min(4, res * esc), faz, semente: ++i * 17, contorno: 2 / Math.max(0.8, esc), torto: esc < 0.9 ? 0.66 : 0.85, falhas: esc < 0.8 ? 1 : esc < 0.9 ? 2 : 4, ...op });
    g[nome] = { img: s.img, x: s.x * esc, y: s.y * esc, l: s.l * esc, a: s.a * esc };
    usarCor(antes);
    if (performance.now() - t > fatia()) { await (fatia() < 20 ? new Promise((ok) => setTimeout(ok, 8)) : ceder()); t = performance.now(); }
  }
  return g;
}

/** Veio de madeira sobre o papel. @param {CanvasRenderingContext2D} c @param {number} l @param {number} a @param {number} semente */
export function papel(c, l, a, semente) {
  const s = criarSorteio(semente);
  const escuro = andarDaCor === 3;
  c.fillStyle = COR.papel; c.fillRect(0, 0, l, a);
  for (let i = 0; i < l * a / 620; i++) {
    const y = s.entre(0, a), x = s.entre(-60, l), w = s.entre(20, 190);
    c.fillStyle = s.n() < 0.5 ? (escuro ? 'rgba(239,224,189,.045)' : 'rgba(150,115,60,.10)') : escuro ? 'rgba(0,0,0,.35)' : 'rgba(255,248,222,.30)';
    c.fillRect(x, y, w, s.entre(0.5, 1.5));
  }
}

/** Folhas caídas, raízes, mudas e cogumelos. @param {CanvasRenderingContext2D} c @param {any} s @param {number} l @param {number} a */
function chaoDaMata(c, s, l, a) {
  c.globalAlpha = 0.34;
  for (let i = 0; i < 9; i++) { // raízes
    let x = s.entre(40, l - 40), y = s.entre(40, a - 40), g = s.entre(0, 6.3);
    for (let k = 0; k < 5; k++) { const x2 = x + Math.cos(g) * 20, y2 = y + Math.sin(g) * 14; risco(c, [x, y, x2, y2], 4.6 - k * 0.8, COR.tinta); if (k === 2) risco(c, [x2, y2, x2 + Math.cos(g + 1) * 18, y2 + Math.sin(g + 1) * 12], 2, COR.tinta); x = x2; y = y2; g += s.entre(-0.7, 0.7); }
  }
  for (let i = 0; i < 260; i++) { // folhas
    const x = s.entre(20, l - 20), y = s.entre(20, a - 20), g = s.entre(0, 6.3), q = s.entre(4, 8), dx = Math.cos(g) * q, dy = Math.sin(g) * q * 0.8;
    c.globalAlpha = s.entre(0.3, 0.55); massa(c, [x - dx, y - dy, x - dy * 0.5, y + dx * 0.5, x + dx, y + dy, x + dy * 0.5, y - dx * 0.5], COR.tinta); talho(c, x - dx * 0.7, y - dy * 0.7, x + dx * 0.7, y + dy * 0.7, 1.2, COR.papel);
  }
  c.globalAlpha = 0.8;
  for (let i = 0; i < 44; i++) {
    const x = s.entre(30, l - 30), y = s.entre(36, a - 30);
    if (i % 4 === 3) { talho(c, x, y, x, y - 7, 3, COR.tinta); massa(c, [x - 6, y - 5, x - 4, y - 11, x + 4, y - 11, x + 6, y - 5], COR.tinta); talho(c, x - 3, y - 8, x + 3, y - 8.4, 1.4, COR.papel); } else { c.save(); c.translate(x, y); { const e = s.entre(0.3, 0.5); c.scale(e, e); } mt.samambaia(c); c.restore(); }
  }
}

/** Capim ralo, luar, pedras e vaga-lumes no preto. @param {CanvasRenderingContext2D} c @param {any} s @param {number} l @param {number} a */
function chaoDaNoite(c, s, l, a) {
  // luar: riscos claros espalhados em roda, em dois clarões
  for (const [lx, ly, r] of [[l * 0.3, a * 0.27, 150], [l * 0.7, a * 0.72, 170]]) for (let i = 0; i < 230; i++) {
    const g = s.entre(0, 6.3), d = r * Math.sqrt(s.n()), x = lx + Math.cos(g) * d, y = ly + Math.sin(g) * d * 0.8, q = s.entre(5, 13);
    c.globalAlpha = 0.5 * (1 - d / r) + 0.06; talho(c, x, y, x - Math.sin(g) * q, y + Math.cos(g) * q * 0.8, 2, COR.tinta);
  }
  c.globalAlpha = 0.5;
  for (let i = 0; i < 40; i++) {
    const x = s.entre(26, l - 26), y = s.entre(30, a - 26);
    if (i % 4 === 3) { massa(c, [x - 8, y, x - 5, y - 6, x + 3, y - 7, x + 8, y - 1, x + 3, y + 2, x - 4, y + 2], COR.tinta); talho(c, x - 4, y - 3, x + 4, y - 4, 1.7, COR.papel); } else for (let j = -2; j <= 2; j++) talho(c, x + j * 1.8, y, x + j * 5, y - s.entre(7, 15) + Math.abs(j) * 1.6, 2, COR.tinta);
  }
  c.globalAlpha = 0.6; for (let i = 0; i < 34; i++) estrela(c, s.entre(20, l - 20), s.entre(20, a - 20), s.entre(2, 3.6), COR.tinta, 4, 0.3);
}

/** O chão inteiro, com a borda talhada. @param {number} res @param {number} semente @param {number} andar */
export function prepararChao(res, semente, andar) {
  const mata = andar === 2, noite = andar === 3, antes = andarDaCor; usarCor(andar);
  const { l, a } = B.arena, M = MARGEM, s = criarSorteio(semente);
  const t = tela((l + 2 * M) * res, (a + 2 * M) * res), c = pincel(t);
  c.scale(res, res);
  const fora = noite ? COR.papel : COR.tinta, fio = noite ? COR.tinta : COR.papel;
  c.fillStyle = fora; c.fillRect(0, 0, l + 2 * M, a + 2 * M);
  // fora da arena: noite talhada, com estrelas e mandacarus
  c.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = s.entre(0, l + 2 * M), y = s.entre(0, a + 2 * M);
    if (x > M - 26 && x < M + l + 26 && y > M - 26 && y < M + a + 26) continue;
    c.globalAlpha = s.entre(0.12, 0.4); talho(c, x, y, x + s.entre(6, 16), y + s.entre(-2, 2), 1.4, fio);
  }
  c.globalAlpha = 1;
  for (let i = 0; i < 46; i++) { const x = s.entre(0, l + 2 * M), y = s.entre(0, a + 2 * M); if (x > M - 44 && x < M + l + 44 && y > M - 44 && y < M + a + 44) continue; estrela(c, x, y, s.entre(3, 8), fio, 4 + s.ate(3), 0.36); }
  c.save(); c.translate(M, M);
  const p = tela(l * res, a * res), k = pincel(p); k.scale(res, res); papel(k, l, a, semente);
  // borda em dentes de serra, irregular
  c.beginPath(); c.moveTo(-10, -10);
  const lado = (/** @type {number} */ n, /** @type {(t:number, f:number)=>[number,number]} */ f) => { for (let i = 0; i <= n; i++) { c.lineTo(...f(i / n, s.entre(-2, 2) - 9)); c.lineTo(...f((i + 0.5) / n, s.entre(5, 10))); } };
  lado(34, (q, f) => [q * l, f]); lado(54, (q, f) => [l - f, q * a]); lado(34, (q, f) => [l - q * l, a - f]); lado(54, (q, f) => [f, a - q * a]);
  c.closePath(); if (noite) { c.strokeStyle = COR.tinta; c.lineWidth = 8; c.stroke(); }
  c.save(); c.clip(); c.fillStyle = COR.papel; c.fillRect(-20, -20, l + 40, a + 40); c.drawImage(p, 0, 0, l, a);
  // riscos de goiva girando em torno do centro
  for (let i = 0; i < 520; i++) {
    const x = s.entre(14, l - 14), y = s.entre(14, a - 14), g = Math.atan2(y - a / 2, x - l / 2) + Math.PI / 2 + s.entre(-0.35, 0.35), q = s.entre(5, 13);
    c.globalAlpha = noite ? s.entre(0.1, 0.24) : s.entre(0.22, 0.5); talho(c, x, y, x + Math.cos(g) * q, y + Math.sin(g) * q, s.entre(1.2, 2.4), COR.tinta);
  }
  if (noite) chaoDaNoite(c, s, l, a); else if (mata) chaoDaMata(c, s, l, a); else {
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
  }
  c.restore(); c.globalAlpha = 1;
  // moldura viva: mandacarus e caveiras montados na borda
  const por = (/** @type {(c:CanvasRenderingContext2D)=>void} */ faz, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ e) => {
    const g = gravar({ x: -50, y: -118, l: 100, a: 128, res: Math.min(3, res * e), faz, semente: s.ate(999), contorno: 2.6 }); c.drawImage(g.img, x + g.x * e, y + g.y * e, g.l * e, g.a * e);
  };
  if (noite) {
    for (const [x, y, v] of [[-8, 140, 0], [l + 8, 230, 1], [-6, 430, 1], [l + 8, 540, 0], [-8, 720, 0], [l + 6, 830, 1], [100, 6, 1], [440, 4, 0], [210, a + 78, 0], [410, a + 80, 1]]) por((q) => nt.seca(q, v), x, y, s.entre(0.85, 1.1));
    for (const [x, y] of [[270, 4], [6, 590], [l - 6, 400], [330, a + 30]]) por(nt.cruz, x, y, 0.95);
  } else if (mata) {
    for (const [x, y, v] of [[-10, 130, 0], [l + 10, 210, 1], [-8, 420, 1], [l + 8, 520, 0], [-10, 700, 0], [l + 8, 800, 1], [90, 6, 1], [300, 0, 0], [470, 8, 1], [200, a + 74, 0], [400, a + 78, 1]]) por((q) => mt.arvore(q, v), x, y, s.entre(0.95, 1.2));
    for (const [x, y] of [[190, 4], [390, 6], [8, 290], [l - 8, 360], [6, 570], [l - 6, 660]]) por(mt.samambaia, x, y, 0.8);
  } else {
  for (const [x, y, v] of [[-4, 150, 0], [l + 4, 260, 1], [-2, 470, 1], [l + 2, 600, 0], [-6, 760, 0], [l + 4, 850, 1], [120, 4, 1], [430, 2, 0]]) por((q) => b.cacto(q, v), x, y, s.entre(0.7, 0.95));
  for (const [x, y] of [[270, 2], [6, 610], [l - 6, 420]]) por((q) => b.caveiraBoi(q), x, y, 0.9);
  }
  c.restore(); usarCor(antes);
  return t;
}
