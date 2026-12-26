// @ts-check
// Desenha a sala. Só lê o mundo; nunca muda as regras.
import { B } from '../regras/balanco.js';
import { FUSOES, PODERES } from '../regras/poderes.js';
import { HEROIS } from '../regras/linhagem.js';
import { limitar } from '../regras/conta.js';
import { papel as P, tinta as T, heroi as H, perigo as V, usarCor, carimbar, gravar, poli, tela, pincel } from './tinta.js';
import { DESENHO, TAM, MARGEM, prepararChao, prepararGravuras } from './gravuras.js';
import { porta as desenharPorta, ICONES } from './bonecos.js';

/** @typedef {import('../regras/acoes.js').Mundo} Mundo */
const TAU = Math.PI * 2;

/** Começo do nome das figuras de cada herói. @param {string} h */
const fig = (h) => DESENHO[h][0];

/** @param {HTMLCanvasElement} canvas */
export function criarCena(canvas) {
  const c = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d', { alpha: false }));
  /** @type {Record<string, import('./tinta.js').Carimbo>} */
  let g = {};
  /** @type {HTMLCanvasElement} */
  let chao;
  /** @type {CanvasPattern} */
  let hachura;
  let larg = 390, alt = 844, dpr = 2, esc = 1, resGravada = 0, calmo = false, qualidade = 1;
  const cam = { x: B.arena.l / 2, y: B.arena.a / 2, treme: 0 };
  /** @type {any[]} */ let lascas = [];
  /** @type {any[]} */ let manchas = [];
  /** @type {any[]} */ let efeitos = [];
  /** @type {Record<string, import('./tinta.js').Carimbo>} */ let portas = {};
  let relogio = 0;

  /** @param {number} l @param {number} a @param {number} d */
  function medir(l, a, d) {
    larg = l; alt = a; dpr = Math.min(d, qualidade > 0.3 ? 2.5 : 1.5);
    canvas.width = Math.round(l * dpr); canvas.height = Math.round(a * dpr);
    // mesma área de arena em qualquer tela: ninguém enxerga mais por ter celular maior
    esc = Math.sqrt((l * a) / B.visao.area);
  }

  /** Conjuntos gravados ou a caminho. @type {Record<string, Promise<void>>} */
  let prontas = {};
  let emUso = '', ocupado = false;
  // no meio da partida, só pedacinhos de trabalho por vez
  const fatia = () => (ocupado ? 5 : 26);
  /** A Noite tem tinta e azul próprios: quase nada serve de um lado para o outro. @param {number} andar */
  const luz = (andar) => (andar === 3 ? 'n' : 'd');
  /** Nomes dos conjuntos de figuras de uma sala. @param {number} andar @param {string} quem @param {string} heroi @param {string[]} [fora] */
  const nomes = (andar, quem, heroi, fora = []) => ['comuns' + luz(andar), andar + quem, 'azul' + luz(andar) + heroi, ...(fora.length ? ['fora' + andar + fora.join('+')] : [])];
  const doChefe = (/** @type {number} */ andar, /** @type {string} */ quem) => 'chefe' + andar + quem;
  /** Conjuntos já gravados. @type {Record<string, Record<string, import('./tinta.js').Carimbo>>} */
  let feitas = {};

  /**
   * Grava o que falta para um andar. O chefe é gravado por último, sem atrasar as outras salas.
   * @param {number} andar @param {string} quem herói do campeão que espera lá @param {string} heroi quem a pessoa joga @param {boolean} comChefe só termina com o chefe pronto @param {string[]} [fora] quem vem de outros andares
   */
  async function preparar(andar, quem, heroi, comChefe, fora = []) {
    const res = limitar(esc * dpr, 1, 3);
    if (resGravada && res >= resGravada * 1.3) { prontas = {}; feitas = {}; } // a tela cresceu muito: grava de novo
    if (!Object.keys(prontas).length) resGravada = res;
    const guarda = prontas, r = resGravada, base = andar === 3 ? 3 : 1;
    const fazer = (/** @type {string} */ n, /** @type {number} */ a, /** @type {number} */ parte, /** @type {string} */ q) => (guarda[n] ||= prepararGravuras(r, a, parte, q, fatia).then((f) => { if (guarda === prontas) feitas[n] = f; }));
    const [c0, c1, c2, c4] = nomes(andar, quem, heroi, fora);
    await Promise.all([c4 && fazer(c4, andar, 4, fora.join('+')), fazer(c0, base, 0, quem), fazer(c1, andar, 1, quem), fazer(c2, base, 2, heroi)]);
    const c3 = doChefe(andar, quem), chefe = fazer(c3, andar, 3, quem).then(() => juntarChefe(andar, quem));
    if (comChefe) await chefe;
  }
  /** @param {number} andar @param {string} quem */
  function juntarChefe(andar, quem) { const n = doChefe(andar, quem); if (feitas[n] && emUso.includes(',' + andar + quem + ',')) Object.assign(g, feitas[n]); }
  const pronto = (/** @type {number} */ andar, /** @type {string} */ quem, /** @type {string} */ heroi, /** @type {boolean} */ comChefe, /** @type {string[]} */ fora = []) => nomes(andar, quem, heroi, fora).every((n) => feitas[n]) && (!comChefe || !!feitas[doChefe(andar, quem)]);

  /** Troca o andar em uso: cor do perigo, figuras e chão. Só chame com tudo pronto. @param {number} andar @param {string} quem @param {string} heroi @param {string[]} [fora] */
  function usar(andar, quem, heroi, fora = []) {
    const k = nomes(andar, quem, heroi, fora).join();
    usarCor(andar); escuro = andar === 3;
    if (emUso === k + resGravada) { juntarChefe(andar, quem); return; }
    if (!chao || chaoDe !== andar + '/' + resGravada) { chao = prepararChao(Math.min(2, resGravada * 0.8), [7, 12, 21][andar - 1], andar); chaoDe = andar + '/' + resGravada; }
    if (!emUso.startsWith(nomes(andar, quem, heroi)[0] + ',' + andar)) { // andar novo: solta da memória o que ficou para trás
      const ficam = [...nomes(andar, quem, heroi, fora), doChefe(andar, quem), 'comunsd', 'azuld' + heroi]; // o dia da pessoa fica: recomeçar tem de ser rápido
      for (const n of Object.keys(feitas)) if (!ficam.includes(n)) { delete feitas[n]; delete prontas[n]; }
    }
    const h = tela(8 * 2, 8 * 2), q = pincel(h);
    q.strokeStyle = V; q.lineWidth = 3.4;
    q.beginPath(); for (const d of [-16, 0, 16]) { q.moveTo(d - 2, 18); q.lineTo(d + 18, -2); } q.stroke();
    hachura = /** @type {CanvasPattern} */ (c.createPattern(h, 'repeat'));
    hachura.setTransform(new DOMMatrix().scale(0.5));
    g = Object.assign({}, ...nomes(andar, quem, heroi, fora).map((n) => feitas[n])); portas = {}; emUso = k + resGravada; juntarChefe(andar, quem);
  }
  let chaoDe = '', escuro = false;

  /** @param {number} x @param {number} y @param {number} n @param {number} ang @param {number} [forca] @param {number} [abre] */
  function soltarLascas(x, y, n, ang, forca = 190, abre = 1.1) {
    n = Math.round(n * qualidade * (escuro ? 0.6 : 1)); // no preto, lasca clara pesa mais na vista
    for (let i = 0; i < n; i++) {
      if (lascas.length > 170) lascas.shift();
      const a = ang + (Math.random() - 0.5) * 2 * abre, v = forca * (0.35 + Math.random());
      lascas.push({ q: 'lasca' + ((Math.random() * 5) | 0), x, y, z: 12 + Math.random() * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, vz: 60 + Math.random() * 90, r: Math.random() * 6, vr: (Math.random() - 0.5) * 18, t: 0.45 + Math.random() * 0.35 });
    }
  }
  /** @param {number} x @param {number} y @param {number} e */
  const manchar = (x, y, e) => { if (manchas.length > 34) manchas.shift(); manchas.push({ q: 'mancha' + ((Math.random() * 3) | 0), x, y, e, t: 5, v: Math.random() < 0.5 ? 1 : -1 }); };
  const por = (/** @type {string} */ tipo, /** @type {any} */ e, /** @type {number} */ t) => { efeitos.push({ ...e, tipo, t, total: t }); };
  const tremer = (/** @type {number} */ f) => { if (!calmo) cam.treme = Math.min(9, Math.max(cam.treme, f)); };

  /** Reage ao que as regras contaram. Devolve quanto tempo congelar a imagem. @param {any} e @param {Mundo} m */
  function evento(e, m) {
    switch (e.tipo) {
      case 'acerto': soltarLascas(e.x, e.y, e.forte ? 6 : 2, e.ang); por('impacto', { x: e.x + (Math.random() - 0.5) * 8, y: e.y - 20 }, 0.12); return e.fonte === 'facao' ? (e.forte ? 0.06 : 0.025) : 0;
      case 'cai': soltarLascas(e.x, e.y, 6, e.ang, 240); manchar(e.x, e.y, 0.9); return 0;
      case 'facao': por('facao', e, e.forte ? 0.26 : 0.17); if (e.forte) tremer(3); return 0;
      case 'patada': por('facao', { ...e, abre: B.mapinguari.abre, mal: true }, 0.26); tremer(6); soltarLascas(e.x + Math.cos(e.ang) * 60, e.y + Math.sin(e.ang) * 60, 12, e.ang, 230); return 0.04;
      case 'lacou': por('laco', e, e.mal ? 0.34 : 0.28); if (e.forte || e.mal) tremer(3); return 0;
      case 'volta': por('volta', e, 0.5); if (e.presos) tremer(4); return e.presos ? 0.05 : 0;
      case 'espinhos': por('espinhos', e, 0.42); tremer(e.mal ? 5 : 3); return 0.03;
      case 'couro': por('couro', e, 0.16); return 0;
      case 'uivo': por('onda', { x: e.x, y: e.y - 40, r: e.sangue ? 60 : 44, mal: true }, 0.4); if (e.sangue) tremer(3); return 0;
      case 'pocas': soltarLascas(e.x, e.y - 60, 8, 0, 160, 3.2); return 0;
      case 'grito': por('onda', { x: e.x, y: e.y, r: e.r, mal: true }, 0.4); tremer(4); return 0.02;
      case 'sanfona': por('sanfona', e, 0.36); if (e.n > 2 || e.forte) tremer(1.6); return 0;
      case 'compasso': por('compasso', e, 0.4); return 0;
      case 'ervas': por('onda', { x: e.x, y: e.y, r: e.r, bom: true }, 0.4); tremer(3); return 0.02;
      case 'amarra': por('raspou', { x: e.x, y: e.y }, 0.2); return 0;
      case 'punhais': for (const p of [e.a, e.b]) por('corte', { x: e.x, y: e.y - 14, x2: e.x + (p.x - e.x) * 1.35, y2: e.y - 14 + (p.y - e.y) * 1.35, larg: 15, fonte: 'punhais' }, 0.22); return 0.02;
      case 'fita': for (const p of e.em) por('corte', { x: e.x, y: e.y - 12, x2: p.x, y2: p.y - 12, larg: 11, fonte: 'fita' }, 0.26); return e.em.length ? 0.03 : 0;
      case 'ondaChefe': por('onda', { x: e.x, y: e.y, r: e.r, mal: true }, 0.35); tremer(3); return 0;
      case 'ervasChefe': for (const p of e.em) { por('onda', { x: p.x, y: p.y, r: e.r, mal: true }, 0.35); soltarLascas(p.x, p.y, 5, 0, 170, 3.2); } tremer(3); return 0;
      case 'linhada': por('facao', { ...e, mal: true }, 0.26); tremer(3); return 0;
      case 'apito': por('onda', { x: e.x, y: e.y, r: e.r, mal: true }, 0.5); return 0;
      case 'surge': case 'some': soltarLascas(e.x, e.y, 7, -1.57, 150, 2); return 0;
      case 'divide': case 'santoCai': soltarLascas(e.x, e.y, 12, 0, 230, 3.2); por('onda', { x: e.x, y: e.y, r: e.r || 40, mal: true }, 0.35); return 0.04;
      case 'saciRouba': soltarLascas(e.x, e.y, 16, 0, 260, 3.2); por('impacto', { x: e.x, y: e.y - 24 }, 0.22); tremer(6); return 0.09;
      case 'saciSai': case 'outroSai': soltarLascas(e.x, e.y, 10, 0, 170, 3.2); return 0;
      case 'talho': por('facao', { ...e, abre: B.chefe.talho.abertura, mal: true }, 0.24); tremer(4); return 0;
      case 'corte': por('corte', e, 0.3); tremer(e.fonte === 'raspao' ? 2 : 5); return e.fonte === 'cortavento' ? 0.07 : 0.03;
      case 'dor': soltarLascas(e.x, e.y, 12, 0, 260, 3.2); por('dor', e, 0.3); tremer(8); return 0.11;
      case 'pisa': soltarLascas(e.x, e.y, 8, -1.57, 170, 1.6); manchar(e.x, e.y, 0.7); por('impacto', { x: e.x, y: e.y - 4 }, 0.14); return 0.02;
      case 'levanta': soltarLascas(e.x, e.y, 5, -1.57, 120, 1.4); return 0;
      case 'nasce': por('nasce', e, B.nascer); return 0;
      case 'bate': soltarLascas(e.x, e.y, 14, m ? Math.atan2(m.heroi.y - e.y, m.heroi.x - e.x) : 0, 280); tremer(5); return 0.04;
      case 'mergulha': case 'bote': soltarLascas(e.x, e.y, 9, -1.57, 170, 3); tremer(2); return 0;
      case 'enterra': soltarLascas(e.x, e.y, 6, -1.57, 110, 1.5); return 0;
      case 'golpeCai': if (e.fonte === 'encantado') { por('estouro', { x: e.x, y: e.y, r: e.r }, 0.3); soltarLascas(e.x, e.y, 16, 0, 320, 3.2); manchar(e.x, e.y, 1.6); tremer(6); return 0.05; } if (e.visual === 'vento') por('estouro', e, 0.25); return 0;
      case 'estouro': por('estouro', { x: e.x, y: e.y, r: e.r || 30, bom: e.polvora }, 0.24); soltarLascas(e.x, e.y, 8, 0, 240, 3.2); return 0;
      case 'sino': case 'clarao': case 'sinoChefe': por('onda', { x: e.x, y: e.y, r: e.r, mal: e.tipo === 'sinoChefe' }, 0.45); tremer(3); return 0.03;
      case 'chapeuVoa': soltarLascas(e.x, e.y, 10, 0, 240, 3.2); por('impacto', { x: e.x, y: e.y - 40 }, 0.2); tremer(4); return 0.07;
      case 'poder': case 'devolve': case 'troca': case 'venceuAndar': case 'vela': case 'premio': case 'chapeuVolta': por('onda', { x: e.x, y: e.y, r: 52, bom: true }, 0.35); return 0;
      case 'carregou': por('onda', { x: e.x, y: e.y, r: 30, bom: true }, 0.2); return 0;
      case 'roubo': case 'rivalPego': soltarLascas(e.x, e.y, 14, 0, 230, 3.2); por('impacto', { x: e.x, y: e.y - 24 }, 0.2); return 0.05;
      case 'rivalSai': soltarLascas(e.x, e.y, 10, 0, 160, 3.2); return 0;
      case 'raspou': por('raspou', { x: e.x, y: e.y }, 0.25); return 0;
      case 'chefeEntra': tremer(6); return 0;
      case 'tropeca': por('impacto', { x: e.x, y: e.y - 40 }, 0.3); tremer(5); return 0.08;
      case 'chefeCai': soltarLascas(e.x, e.y, 60, 0, 420, 3.2); manchar(e.x, e.y, 2.6); por('estouro', { x: e.x, y: e.y, r: 90 }, 0.5); tremer(9); return 0.3;
      default: return 0;
    }
  }

  // ---------------------------------------------------------------- avisos de perigo
  /** Beira em dentes: a forma do perigo não depende da cor. @param {number} r @param {number} n @param {number} giro @param {number} d @param {number} [a0] @param {number} [a1] */
  function dentes(r, n, giro, d, a0 = 0, a1 = TAU) {
    const inteiro = a1 - a0 > 6.2;
    for (let i = 0; i <= n * 2; i++) { const a = a0 + (i / (n * 2)) * (a1 - a0) + (inteiro ? giro : 0), q = r + (i % 2 ? d : -d * 0.3); if (i) c.lineTo(Math.cos(a) * q, Math.sin(a) * q); else c.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
  }
  /** @param {any} a @param {number} q */
  function aviso(a, q) {
    const f = limitar(1 - a.t / a.total, 0, 1);
    c.save(); c.translate(a.x, a.y); c.lineJoin = 'round';
    const pisca = f > 0.72 && q % 2 === 0;
    if (a.forma === 'faixa') {
      const dx = a.x2 - a.x, dy = a.y2 - a.y, comp = Math.hypot(dx, dy), l = a.larg / 2;
      c.rotate(Math.atan2(dy, dx));
      if (a.visual === 'mira') {
        c.strokeStyle = P; c.lineWidth = 6; c.beginPath(); c.moveTo(14, 0); c.lineTo(comp, 0); c.stroke();
        c.strokeStyle = V; c.lineWidth = pisca ? 4.5 : 2.4; c.setLineDash([12, 6]); c.lineDashOffset = -q * 6; c.beginPath(); c.moveTo(14, 0); c.lineTo(comp, 0); c.stroke();
      } else {
        c.globalAlpha = 0.55; c.fillStyle = P; c.fillRect(0, -l, comp, l * 2); c.globalAlpha = 1;
        c.fillStyle = hachura; c.fillRect(0, -l, comp * f, l * 2);
        c.strokeStyle = V; c.lineWidth = pisca ? 4.5 : 2.8;
        for (const s of [-1, 1]) { c.beginPath(); const n = Math.max(2, Math.round(comp / 15)); for (let i = 0; i <= n * 2; i++) { const x = (i / (n * 2)) * comp, y = s * (l + (i % 2 ? 4 : -1)); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
        // setas dizem para que lado vem
        c.fillStyle = T; for (let x = 24 + (q % 4) * 9; x < comp - 6; x += 36) { c.beginPath(); c.moveTo(x, -l * 0.55); c.lineTo(x + 11, 0); c.lineTo(x, l * 0.55); c.lineTo(x + 4, 0); c.closePath(); c.fill(); }
      }
    } else if (a.forma === 'arco') {
      const a0 = a.ang - a.abre / 2, a1 = a.ang + a.abre / 2;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, a.r, a0, a1); c.closePath(); c.globalAlpha = 0.5; c.fillStyle = P; c.fill(); c.globalAlpha = 1;
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, a.r * f, a0, a1); c.closePath(); c.fillStyle = hachura; c.fill();
      c.beginPath(); dentes(a.r, 13, 0, 7, a0, a1); c.lineTo(0, 0); c.closePath(); c.strokeStyle = V; c.lineWidth = pisca ? 5 : 3; c.stroke();
    } else if (a.forma === 'anel') {
      c.beginPath(); c.arc(0, 0, a.r1 + (a.r - a.r1) * f, 0, TAU); c.arc(0, 0, a.r1, 0, TAU, true); c.fillStyle = hachura; c.fill();
      c.strokeStyle = V; c.lineWidth = pisca ? 5 : 3; for (const r of [a.r1, a.r]) { c.beginPath(); dentes(r, Math.round(r / 5), q * 0.03, 6); c.closePath(); c.stroke(); }
    } else if (a.visual === 'poca') {
      // não fere: beira lisa, sem dentes
      c.globalAlpha = 0.35 + f * 0.45; carimbar(c, g['poca' + q % 2], 0, 0, 0.25 + f * 0.75); c.globalAlpha = 1;
      c.strokeStyle = V; c.lineWidth = 2.6; c.setLineDash([4, 8]); c.lineCap = 'round'; c.lineDashOffset = -q * 3; c.beginPath(); c.ellipse(0, 0, a.r, a.r * 0.88, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    } else {
      const giro = q * (a.visual === 'vento' ? 0.22 : 0.05);
      c.beginPath(); dentes(a.r, Math.max(9, Math.round(a.r / 4)), giro, Math.min(8, 3 + a.r * 0.07)); c.closePath();
      c.globalAlpha = 0.5; c.fillStyle = P; c.fill(); c.globalAlpha = 1;
      c.save(); c.beginPath(); c.arc(0, 0, a.r * f, 0, TAU); c.fillStyle = hachura; c.fill(); c.restore();
      c.beginPath(); dentes(a.r, Math.max(9, Math.round(a.r / 4)), giro, Math.min(8, 3 + a.r * 0.07)); c.closePath();
      c.strokeStyle = V; c.lineWidth = pisca ? 5 : 2.8; c.stroke();
      if (a.visual === 'erva') { c.strokeStyle = T; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 5; i++) { const g2 = giro * 3 + i * TAU / 5; c.moveTo(Math.cos(g2) * a.r * 0.2, Math.sin(g2) * a.r * 0.2); c.quadraticCurveTo(Math.cos(g2 + 0.7) * a.r * 0.5, Math.sin(g2 + 0.7) * a.r * 0.5, Math.cos(g2) * a.r * 0.72, Math.sin(g2) * a.r * 0.72); } c.stroke(); }
      if (a.visual === 'grito') { c.strokeStyle = T; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.globalAlpha = 0.55; c.beginPath(); dentes(a.r * ((f + i / 3) % 1), 14, giro, 3); c.closePath(); c.stroke(); } c.globalAlpha = 1; }
      if (a.visual === 'salto') {
        // risco do pulo e a conta das garras: um risco, depois dois
        c.strokeStyle = V; c.lineWidth = 3; c.setLineDash([9, 7]); c.lineDashOffset = -q * 6; c.beginPath(); c.moveTo(a.deX - a.x, a.deY - a.y); c.quadraticCurveTo((a.deX - a.x) / 2, (a.deY - a.y) / 2 - 34, 0, 0); c.stroke(); c.setLineDash([]);
        c.strokeStyle = T; c.lineWidth = 4.4; c.lineCap = 'round'; c.beginPath(); for (const s of a.vez === 2 ? [-7, 7] : [0]) { c.moveTo(s + 4, -12); c.lineTo(s - 4, 12); } c.stroke();
      }
      if (a.visual === 'vento') { c.strokeStyle = T; c.lineWidth = 3; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, 0, a.r * (0.3 + i * 0.22), giro * 2 + i * 2, giro * 2 + i * 2 + 2.6); c.stroke(); } }
      if (a.visual === 'sombra') { c.globalAlpha = 0.75; carimbar(c, g.carcara_v1, 0, 4, 0.62); c.globalAlpha = 1; }
      if (a.visual === 'bote') { c.fillStyle = T; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 11, -11); c.lineTo(s * 3, -11); c.lineTo(s * 6, 11); c.closePath(); c.fill(); } }
      if (a.visual === 'laco') { c.strokeStyle = T; c.lineWidth = 4; for (const k of [0.94, 1 - 0.42 * f]) { c.beginPath(); c.arc(0, 0, a.r * k, 0, TAU); c.stroke(); } c.strokeStyle = P; c.lineWidth = 1.4; c.setLineDash([5, 5]); c.lineDashOffset = -q * 5; c.beginPath(); c.arc(0, 0, a.r * 0.94, 0, TAU); c.stroke(); }
      if (a.visual === 'balao') carimbar(c, g.balaoMal, 0, 12 - (1 - f) * 130, 1);
      if (a.visual === 'garra') { c.strokeStyle = T; c.lineWidth = 3.4; c.lineCap = 'round'; for (const s of [-7, 0, 7]) { c.beginPath(); c.moveTo(s + 4, -8); c.lineTo(s - 3, 8); c.stroke(); } }
      if (a.visual === 'pavio') carimbar(c, g['chama' + (q % 3)], 0, 10, 1.1);
      if (a.visual === 'sino') { c.strokeStyle = T; c.lineWidth = 3; for (let i = 1; i < 4; i++) { c.beginPath(); c.arc(0, 0, a.r * ((f + i / 3) % 1), 0, TAU); c.globalAlpha = 0.35; c.stroke(); } c.globalAlpha = 1; }
    }
    c.restore();
  }

  // ---------------------------------------------------------------- figuras
  /** @param {number} x @param {number} y @param {number} l */
  function sombra(x, y, l) { c.strokeStyle = T; c.globalAlpha = 0.5; c.lineWidth = 1.7; c.beginPath(); for (let i = 0; i < 3; i++) { const w = l * (1 - i * 0.24); c.moveTo(x - w, y + i * 2.6); c.lineTo(x + w, y + i * 2.6); } c.stroke(); c.globalAlpha = 1; }

  /** @type {Record<string,string>} */
  const NASCE = { curupira: 'curupira_e0', caipora: 'caipora_anda0', mapinguari: 'mapinguari_anda0', saci: 'saci_pula0', lobisomem: 'lobisomem_anda0', cuca: 'cuca_anda0', cabra: 'cabra_anda0', cabrito: 'cabrito_anda0', penada: 'penada_anda0' };

  /** @param {Mundo} m @param {any} e @param {number} q */
  function inimigo(m, e, q) {
    const v = e.olha, dor = (e.dor > 0 ? 1.1 : 1) * (e.mini ? 0.7 : 1), i = e.id;
    let y = e.y + 8, x = e.x + (e.dor > 0.08 ? (q % 2 ? 2 : -2) : 0);
    if (e.est === 'nasce') { if (e.t < 0.2) { c.globalAlpha = 0.6; carimbar(c, g[e.tipo === 'corpo' ? 'corpo_arma' : e.tipo === 'mula' ? 'mula_anda0' : e.tipo === 'carcara' ? 'carcara_v0' : e.tipo === 'cascavel' ? 'cascavel_m' : NASCE[e.tipo] || 'jagunco_a0'], x, y, 1 - e.t * 2); c.globalAlpha = 1; } return; }
    if (e.tipo === 'penada' && e.luz <= 0 && e.est === 'anda') { if ((q + i * 7) % 26 < 2) for (const s of [-1, 1]) { c.fillStyle = T; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(x + s * 4, y - 50, 1.6, 2.6, 0, 0, TAU); c.fill(); c.globalAlpha = 1; } return; }
    if (e.enc && e.est !== 'ossos') carimbar(c, g[(e.enc === 'dois' ? 'duplo' : e.enc === 'santo' ? 'santo' : 'halo') + ((q + i) % 3)], x, y - 24, 1.15);
    if (e.rapido > 0 && e.anda) { c.strokeStyle = V; c.lineWidth = 2.6; c.beginPath(); for (const k of [-26, -14, -4]) { c.moveTo(x - v * 14, y + k); c.lineTo(x - v * (24 + (q + k) % 3 * 3), y + k); } c.stroke(); }
    switch (e.tipo) {
      case 'corpo': {
        if (e.est === 'ossos') { carimbar(c, g['ossos' + (e.t < 0.9 && q % 2 ? 1 : 0)], x, y); return; }
        sombra(x, y, 11);
        if (e.est === 'avisa') {
          const f = 1 - e.t / B.corpo.aviso[m.grau - 1];
          if (f < 0.62) { carimbar(c, g.corpo_arma, x + (q % 2 ? 1 : -1), y, dor, v); return; }
          const k = (f - 0.62) / 0.38; // salto
          carimbar(c, g.corpo_pula, x + (e.alvo.x - e.x) * k, y + (e.alvo.y - e.y) * k - Math.sin(k * Math.PI) * 26, dor, v); return;
        }
        carimbar(c, g[e.est === 'cai' ? 'corpo_cai' : 'corpo_a' + (e.anda ? (q + i) % 4 : 1)], x, y, dor, v); break;
      }
      case 'mula': {
        sombra(x, y, 22);
        const p = e.est === 'dispara' ? 'corre' : e.est === 'tonta' ? 'tonta' : e.est === 'mira' || e.est === 'avisa' ? 'cava' : 'anda';
        carimbar(c, g[`mula_${p}${q % 2}`], x, y, dor, v); break;
      }
      case 'carcara': {
        if (e.est === 'chao') { carimbar(c, g['carcara_c' + (q % 2)], x, y, dor, v); break; }
        // no ar: o que importa é a sombra no chão
        c.globalAlpha = e.ficha ? 0.6 : 0.3; c.fillStyle = T; c.beginPath(); c.ellipse(e.x, e.y, 21, 9, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
        const f = e.est === 'avisa' ? limitar((0.28 - e.t) / 0.28, 0, 1) : 0;
        if (f > 0) carimbar(c, g.carcara_m, x, y - 78 * (1 - f), 1, v); else carimbar(c, g['carcara_v' + ((q + i) % 4)], x, y - 78, 1, v);
        break;
      }
      case 'cascavel': {
        if (e.est === 'avisa') { if (e.t < 0.12) carimbar(c, g.cascavel_b, (x + e.alvo.x) / 2, (y + e.alvo.y + 8) / 2, 1, v); else carimbar(c, g['cascavel_c' + (q % 2)], x, y, 1, v); } else if (e.est === 'fora') carimbar(c, g['cascavel_f' + (q >> 1) % 2], x, y, dor, v);
        else carimbar(c, g.cascavel_m, x, y + (e.anda ? q % 2 : 0), 1, v);
        break;
      }
      case 'jagunco': {
        const mira = e.est === 'mira' || e.est === 'avisa';
        carimbar(c, g[(mira ? 'jagunco_m' : 'jagunco_a') + (q % 2)], x, y + (q >> 1) % 2 * 2, dor, v); break;
      }
      case 'curupira': {
        if (e.est === 'anda') { carimbar(c, g['curupira_e' + ((q >> 2) % 5 ? 0 : 1)], x, y, 1, v); break; }
        if (e.est === 'rastro') break;
        sombra(x, y, 11); carimbar(c, g[(e.est === 'avisa' ? 'curupira_arma' : 'curupira_fora') + q % 2], x, y, dor, v); break;
      }
      case 'caipora': {
        sombra(x, y, 22);
        if (e.est === 'apita') { const f = 1 - e.t / B.caipora.apito; c.strokeStyle = V; c.lineWidth = 3; c.setLineDash([9, 7]); c.lineDashOffset = -q * 4; c.beginPath(); c.arc(e.x, e.y, B.caipora.alcance * f, 0, TAU); c.stroke(); c.setLineDash([]); }
        carimbar(c, g[(e.est === 'apita' ? 'caipora_apita' : 'caipora_anda') + (e.anda || e.est === 'apita' ? q % 2 : 0)], x, y, dor, v); break;
      }
      case 'mapinguari': {
        sombra(x, y + 2, 30);
        if (e.est !== 'boca') {
          // couro grosso: a escama no chão mostra de que lado ele aguenta tudo
          c.lineCap = 'butt'; for (const [cor, w] of /** @type {[string,number][]} */ ([[P, 10], [T, 6.5]])) { c.strokeStyle = cor; c.lineWidth = w; c.setLineDash([13, 4]); c.beginPath(); c.ellipse(e.x, e.y + 2, 60, 42, 0, e.ang - 1.15, e.ang + 1.15); c.stroke(); } c.setLineDash([]); c.lineCap = 'round';
        }
        carimbar(c, g['mapinguari_' + (e.est === 'avisa' ? 'arma0' : e.est === 'boca' ? 'boca' + q % 2 : 'anda' + (e.anda ? (q >> 1) % 2 : 0))], x, y + 4, dor > 1 ? 1.04 : 1, v); break;
      }
      case 'saci': {
        const gira = e.est === 'dispara' || e.est === 'foge' || e.est === 'avisa' || e.est === 'mira';
        sombra(x, y, 10); carimbar(c, g['saci_' + (gira ? 'gira' : e.est === 'ri' ? 'ri' : 'pula') + q % 2], x, y, dor, e.est === 'ri' || !gira || q % 2 ? v : -v);
        if (e.roubou) { const yy = y - 104 - (q % 2) * 3; c.beginPath(); c.arc(x, yy, 18, 0, TAU); c.fillStyle = P; c.fill(); c.strokeStyle = H; c.lineWidth = 3.4; c.stroke(); carimbar(c, g['i_' + e.roubou.id], x, yy, 0.68); }
        break;
      }
      case 'lobisomem': {
        if (e.est === 'avisa') {
          const f = 1 - e.t / e.t0;
          if (f < 0.6) { sombra(x, y, 17); carimbar(c, g.lobisomem_arma, x + (q % 2 ? 1 : -1), y, dor, v); break; }
          const k = (f - 0.6) / 0.4, px = x + (e.alvo.x - e.x) * k, py = y + (e.alvo.y - e.y) * k;
          sombra(px, py, 14); carimbar(c, g.lobisomem_salta, px, py - Math.sin(k * Math.PI) * 34, dor, v); break;
        }
        sombra(x, y, 17); carimbar(c, g[(e.est === 'cansa' ? 'lobisomem_cansa' : 'lobisomem_anda') + (e.anda || e.est === 'cansa' ? (q >> (e.est === 'cansa' ? 1 : 0)) % 2 : 0)], x, y, dor, v); break;
      }
      case 'cuca': sombra(x, y, 19); carimbar(c, g[(e.est === 'avisa' ? 'cuca_joga' : 'cuca_anda') + (e.anda || e.est === 'avisa' ? q % 2 : 0)], x, y, dor, v); break;
      case 'cabra': {
        sombra(x, y, 20); carimbar(c, g['cabra_' + (e.est === 'avisa' ? 'arma0' : (e.est === 'dispara' ? 'corre' : e.est === 'ofega' ? 'cansa' : 'anda') + (e.anda || e.est !== 'anda' ? q % 2 : 0))], x + (e.est === 'avisa' && q % 2 ? 2 : 0), y, dor, v); break;
      }
      case 'cabrito': {
        if (e.est === 'avisa') { const f = 1 - e.t / B.cabrito.aviso, k = Math.max(0, (f - 0.6) / 0.4); carimbar(c, g[k ? 'cabrito_pula' : 'cabrito_cai'], x + (e.alvo.x - e.x) * k, y + (e.alvo.y - e.y) * k - Math.sin(k * Math.PI) * 24, dor, v); break; }
        sombra(x, y, 9); carimbar(c, g[e.est === 'cai' ? 'cabrito_cai' : 'cabrito_anda' + (e.anda ? (q + i) % 2 : 0)], x, y, dor, v); break;
      }
      case 'penada': {
        c.globalAlpha = e.est === 'anda' ? limitar(e.luz / 0.3, 0.25, 1) : 1;
        carimbar(c, g['penada_' + (e.est === 'avisa' ? 'chama' : e.est === 'grita' ? 'grita' : 'anda') + q % 2], x, y - 4 - (q >> 1) % 2 * 2, dor, v); c.globalAlpha = 1;
        if (e.presa) { c.strokeStyle = H; c.lineWidth = 3; c.setLineDash([6, 5]); c.lineDashOffset = q * 3; c.beginPath(); c.ellipse(e.x, y, 20, 8, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
        break;
      }
      case 'chefe': {
        carimbar(c, g['sol' + ((q >> 2) % 2)], e.x, e.y - 42, e.bravo ? 1.15 : 1);
        sombra(x, y + 6, 26);
        let p = 'c_p' + ((q >> 2) % 2);
        if (e.est === 'brecha') p = 'c_x' + ((q >> 1) % 2);
        else if (e.corre) p = 'c_a' + (q % 4);
        else if (e.est === 'golpe') p = e.fase && e.fase.t > 0 ? 'c_g0' : e.fase && e.fase.fim > 0.15 ? 'c_g1' : 'c_g2';
        else if (e.anda) p = 'c_a' + (q % 4);
        carimbar(c, g[p], x, y + 6, dor > 1 ? 1.04 : 1, v);
        break;
      }
    }
    if (e.guardado) carimbar(c, g.guarda, x, y - (e.tipo === 'mapinguari' ? 122 : 66) - q % 2, e.tipo === 'mapinguari' ? 1.4 : 1);
    if (e.tonto > 0 || e.est === 'tonta' || e.aberto) for (let k = 0; k < 3; k++) { const a = q * 0.5 + k * 2.09, r = e.tipo === 'chefe' ? 34 : 17; carimbar(c, g.tontura, e.x + Math.cos(a) * r, y - (e.tipo === 'chefe' ? 126 : 58) + Math.sin(a) * r * 0.35, e.tipo === 'chefe' ? 1.7 : 1); }
  }

  /** Pegadas do curupira: dedos para fora, mas ele vem do outro lado. @param {any} e */
  function rastro(e) {
    for (const p of e.pegadas || []) { const n = p.ang + Math.PI / 2; c.save(); c.translate(p.x + Math.cos(n) * p.lado * 7, p.y + Math.sin(n) * p.lado * 7); c.rotate(p.ang); carimbar(c, g.pegada, 0, 0); c.restore(); }
  }
  /** Quem espera para trocar de lugar. @param {any} o @param {number} q */
  function esperando(o, q) {
    sombra(o.x, o.y + 9, 14);
    carimbar(c, g[fig(o.heroi) + '_p' + (q >> 2) % 2], o.x, o.y + 9, 1, -1);
    c.font = '13px "Alfa Slab One", serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.lineJoin = 'round';
    for (const [t, k] of /** @type {[string, number][]} */ ([['Jogar com', 0], [HEROIS[o.heroi].nome, 14]])) { c.strokeStyle = P; c.lineWidth = 5; c.strokeText(t, o.x, o.y + 17 + k); c.fillStyle = H; c.fillText(t, o.x, o.y + 17 + k); }
  }

  /** @param {Mundo} m @param {number} q */
  function heroi(m, q) {
    const h = m.heroi, y = h.y + 9;
    // marca azul no chão: acha-se a heroína na hora
    c.strokeStyle = H; c.lineWidth = 2.6; c.setLineDash([7, 5]); c.lineDashOffset = -q * 2; c.beginPath(); c.ellipse(h.x, y, 21, 8.5, 0, 0, TAU); c.stroke(); c.setLineDash([]);
    if (h.nivel.amolado && h.carga > 0.05) { c.lineWidth = 5; c.beginPath(); c.ellipse(h.x, y, 26, 11, 0, -Math.PI / 2, -Math.PI / 2 + TAU * h.carga); c.stroke(); }
    if (h.protecao > 0 && h.dor <= 0 && q % 2 === 0) c.globalAlpha = 0.4;
    const k = fig(h.tipo) + (h.nivel.chapeu && h.chapeu.est === 'chao' ? 's_' : '_');
    const dt = m.tempo - h.golpeEm;
    let p = h.andando ? 'a' + (Math.floor(relogio * 11) % 4) : 'p' + (q >> 2) % 2;
    const reza = h.tipo === 'quiteria';
    if (h.dor > 0) p = 'dor'; else if (reza) { if (h.solta > 0) p = h.solta > B.quiteria.dura * 0.75 ? 'g0' : 'g1'; } else if (dt < 0.05) p = 'g0'; else if (dt < 0.14) p = 'g1'; else if (dt < 0.23) p = 'g2';
    carimbar(c, g[k + p], h.x, y, 1, h.olha);
    c.globalAlpha = 1;
    if (h.carga >= 1) for (let i = 0; i < 3; i++) { const a = q * 0.7 + i * 2.1; carimbar(c, g.tontura, h.x + h.olha * 26 + Math.cos(a) * 8, y - 40 + Math.sin(a) * 8, 0.8); }
  }

  /** O ritmo de Tião se vê no chão: um anel fecha no pé a cada batida, e a roda acende na hora de virar. @param {any} h */
  function ritmo(h) {
    const n = B.tiao, falta = Math.min(h.batida, n.batida - h.batida), agora = falta <= n.janela, y = h.y + 9, topo = n.raio.length - 1;
    c.strokeStyle = H; const k = limitar(h.batida / n.batida, 0, 1), rx = 22 + 46 * k;
    c.lineWidth = 2 + (1 - k) * 2.6; c.globalAlpha = 0.35 + (1 - k) * 0.65; c.beginPath(); c.ellipse(h.x, y, rx, rx * 0.44, 0, 0, TAU); c.stroke(); c.globalAlpha = 1;
    if (agora) { c.lineWidth = 5.5; c.beginPath(); c.ellipse(h.x, y, 23, 10, 0, 0, TAU); c.stroke(); }
    // quanto o compasso já cresceu
    for (let i = 0; i < topo; i++) { const a = Math.PI / 2 + (i - (topo - 1) / 2) * -0.42, x = h.x + Math.cos(a) * 33, yy = y + 4 + Math.sin(a) * 12, r = 4.4, cheio = i < h.compasso; poli(c, [x, yy - r - 2, x + r + 2, yy, x, yy + r + 2, x - r - 2, yy], P); poli(c, [x, yy - r, x + r, yy, x, yy + r, x - r, yy], H); if (!cheio) poli(c, [x, yy - 2.2, x + 2.2, yy, x, yy + 2.2, x - 2.2, yy], P); }
  }

  /** @param {any} e */
  function efeito(e) {
    const f = 1 - e.t / e.total;
    c.save(); c.translate(e.x, e.y);
    if (e.tipo === 'impacto') { carimbar(c, g['impacto' + (f > 0.5 ? 1 : 0)], 0, 0, 0.8); }
    else if (e.tipo === 'nasce') { c.strokeStyle = T; c.lineWidth = 2.6; const r = 20 * (1 - f * 0.4); c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + f * 2; c.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.6); c.lineTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.27); } c.stroke(); }
    else if (e.tipo === 'facao') {
      // lua de tinta, em dois quadros
      const abre = Math.min(e.abre, 5.6), k = f < 0.5 ? 0.62 : 1, a0 = e.ang - abre / 2, a1 = a0 + abre * k, r = e.r * (f < 0.5 ? 0.95 : 1.04), gr = (e.forte || e.mal ? 0.34 : 0.27) * (1 - f * 0.55);
      c.translate(0, e.mal ? 0 : -12);
      const lua = (/** @type {number} */ r1, /** @type {number} */ gz, /** @type {string} */ cor) => { c.beginPath(); c.arc(0, 0, r1, a0, a1); for (let i = 28; i >= 0; i--) { const t = i / 28, a = a0 + (a1 - a0) * t; c.lineTo(Math.cos(a) * r1 * (1 - gz * Math.sin(Math.PI * (0.12 + t * 0.8))), Math.sin(a) * r1 * (1 - gz * Math.sin(Math.PI * (0.12 + t * 0.8)))); } c.closePath(); c.fillStyle = cor; c.fill(); };
      lua(r + 3, gr + 0.07, P); lua(r, gr, e.mal ? V : H); lua(r * 0.93, gr * 0.3, P);
    } else if (e.tipo === 'laco') {
      // a corda sai da mão, abre a roda e aperta
      const cor = e.mal ? V : H, dx = e.x2 - e.x, dy = e.y2 - e.y, r = e.r * (f < 0.35 ? 0.75 + f * 0.7 : 1 - (f - 0.35) * 0.9), an = Math.atan2(dy + 30, dx);
      for (const [w, k] of /** @type {[number,string][]} */ ([[8, P], [4.4, cor], [1.2, P]])) {
        c.strokeStyle = k; c.lineWidth = w; c.beginPath(); c.moveTo(0, e.mal ? -62 : -38); c.quadraticCurveTo(dx * 0.5, dy * 0.5 - 34 * (1 - f), dx - Math.cos(an) * r, dy - Math.sin(an) * r * 0.7); c.stroke();
        c.beginPath(); c.ellipse(dx, dy, r, r * 0.72, 0, 0, TAU); c.stroke();
      }
    } else if (e.tipo === 'volta') {
      c.translate(-e.x, -e.y);
      const k = 1 - f * 0.22;
      for (const [w, cor] of /** @type {[number,string][]} */ ([[9 * (1 - f) + 3, P], [6 * (1 - f) + 1, H]])) { c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); for (const p of e.pontos) c.lineTo(e.x + (p.x - e.x) * k, e.y + (p.y - e.y) * k); c.closePath(); c.stroke(); }
    } else if (e.tipo === 'espinhos') {
      const cresce = f < 0.25 ? f * 4 : f > 0.7 ? (1 - f) / 0.3 : 1, cor = e.mal ? V : H;
      const espinho = (/** @type {number} */ a, /** @type {number} */ d, /** @type {number} */ h) => { const x = Math.cos(a) * d, y = Math.sin(a) * d * (e.mal ? 1 : 0.86); poli(c, [x - 7, y + 2, x + Math.cos(a) * 7, y - (h + 5) * cresce, x + 7, y + 2], P); poli(c, [x - 4.6, y, x + Math.cos(a) * 6, y - h * cresce, x + 4.6, y], cor); };
      if (e.mal) for (let i = 0; i < 6; i++) for (let k = 1; k < 9; k++) espinho(e.ang + i * TAU / 6, k * e.r / 8.4, 24); else for (const [d, n] of [[0.42, 7], [0.72, 11], [0.98, 15]]) for (let i = 0; i < n; i++) espinho(i * TAU / n + d * 3, e.r * d, 15 + d * 11);
    } else if (e.tipo === 'couro') {
      c.strokeStyle = T; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 5; i++) { const a = -2.6 + i * 0.52, r = 8 + f * 8; c.moveTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a) * (r + 9), Math.sin(a) * (r + 9)); } c.stroke();
    } else if (e.tipo === 'sanfona') {
      // onda de som: beira macia, diferente dos dentes do perigo
      const r = e.r * (0.42 + 0.58 * Math.sqrt(f)), voltas = 1 + (e.n > 0 ? 1 : 0) + (e.n > 2 ? 1 : 0);
      for (let i = 0; i < voltas; i++) {
        const q = r - i * 15, gros = (e.forte ? 7 : 4.6) * (1 - f) + 1.6 - i * 0.4; if (q < 34) continue;
        for (const [w, cor] of /** @type {[number,string][]} */ ([[gros + 3, P], [gros, H]])) { c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * TAU, d = q + Math.sin(a * 10 + i * 2 + f * 5) * 2.4; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); c.globalAlpha = f > 0.7 ? 0.5 : 1; c.stroke(); }
      }
      c.globalAlpha = 1;
    } else if (e.tipo === 'compasso') {
      // notas sobem quando ele acerta e caem quando perde o passo
      c.strokeStyle = c.fillStyle = H; c.lineWidth = 2.4; for (let i = 0; i < (e.subiu ? 1 + e.n : 1); i++) { const x = (i - (e.subiu ? e.n : 0) / 2) * 15, y = -88 + (e.subiu ? -18 : 18) * f - (i % 2) * 6; c.beginPath(); c.ellipse(x, y, 4.6, 3.4, -0.4, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x + 4, y); c.lineTo(x + 4, y - 14); c.lineTo(x + 9, y - 10); c.stroke(); }
    } else if (e.tipo === 'corte') {
      const comp = Math.hypot(e.x2 - e.x, e.y2 - e.y), l = e.larg * 0.5 * (1 - f * 0.8);
      c.rotate(Math.atan2(e.y2 - e.y, e.x2 - e.x));
      const fuso = (/** @type {number} */ w, /** @type {string} */ cor) => { c.beginPath(); c.moveTo(0, 0); c.lineTo(comp * 0.5, -w); c.lineTo(comp, 0); c.lineTo(comp * 0.5, w); c.closePath(); c.fillStyle = cor; c.fill(); };
      fuso(l + 3, P); fuso(l, e.fonte === 'chefe' ? V : H); fuso(l * 0.4, P);
    } else if (e.tipo === 'onda') {
      const r = e.r * (0.35 + 0.65 * Math.sqrt(f)); c.strokeStyle = e.mal ? V : e.bom ? H : H; c.lineWidth = 7 * (1 - f) + 1.5; c.beginPath(); dentes(r, Math.max(10, Math.round(r / 6)), 0, 4); c.closePath(); c.stroke();
      if (r > 70) { c.lineWidth = 3 * (1 - f) + 1; c.beginPath(); c.arc(0, 0, r * 0.75, 0, TAU); c.stroke(); }
    } else if (e.tipo === 'estouro') {
      const r = e.r * (f < 0.4 ? 0.8 : 1.08); c.globalAlpha = f > 0.7 && !escuro ? 0.5 : 1; // no preto, meio-tom vira cinza sujo: melhor abrir o miolo
      const pontas = (/** @type {number} */ k) => { for (let i = 0; i < 24; i++) { const a = i * TAU / 24 + (f < 0.4 ? 0 : 0.13), d = r * k * (i % 2 ? 0.66 : 1); if (i) c.lineTo(Math.cos(a) * d, Math.sin(a) * d); else c.moveTo(Math.cos(a) * d, Math.sin(a) * d); } c.closePath(); };
      // o estouro da pessoa é um anel vazado: nunca tapa quem está dentro dele
      if (e.bom) { const oco = 0.6 + f * 0.3; for (const [k, dentro, cor] of /** @type {[number,number,string][]} */ ([[1.07, oco - 0.07, P], [1, oco, H]])) { c.beginPath(); pontas(k); pontas(dentro); c.fillStyle = cor; c.fill('evenodd'); } }
      else for (const [k, cor] of /** @type {[number,string][]} */ ([[1.08, P], [1, T], [escuro ? 0.86 : 0.72, V], [escuro ? 0.3 + f * 0.52 : 0.42, P]])) { c.beginPath(); pontas(k); c.fillStyle = cor; c.fill(); }
    } else if (e.tipo === 'raspou') { c.strokeStyle = H; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.42, r = 34 + f * 14; c.moveTo(Math.cos(a) * r, Math.sin(a) * r - 24); c.lineTo(Math.cos(a) * (r + 11), Math.sin(a) * (r + 11) - 24); } c.stroke(); }
    else if (e.tipo === 'dor') { c.strokeStyle = T; c.lineWidth = 5 * (1 - f) + 1; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12, r = 26 + f * 40; c.moveTo(Math.cos(a) * r, Math.sin(a) * r - 20); c.lineTo(Math.cos(a) * (r + 18), Math.sin(a) * (r + 18) - 20); } c.stroke(); }
    c.restore();
  }

  /** @param {any} p @param {number} i @param {Mundo} m @param {number} q */
  function porta(p, i, m, q) {
    const chave = p.id + (p.fusao ? '+' : '');
    if (!portas[chave]) { const s = gravar({ x: -40, y: -116, l: 80, a: 126, res: Math.min(3.5, resGravada * TAM.porta), faz: (k) => desenharPorta(k, ICONES[p.id], p.fusao ? 'sim' : null), semente: i * 31 + 5, contorno: 2.4 }); portas[chave] = { img: s.img, x: s.x * TAM.porta, y: s.y * TAM.porta, l: s.l * TAM.porta, a: s.a * TAM.porta }; }
    const nasce = limitar((B.portas.espera - m.tPorta - i * 0.1) / 0.18, 0, 1);
    if (nasce <= 0) return;
    const perto = Math.hypot(p.x - m.heroi.x, p.y - m.heroi.y) < 90;
    carimbar(c, portas[chave], p.x, p.y + 10, nasce < 1 ? 1.25 - nasce * 0.25 : perto && q % 4 < 2 ? 1.04 : 1);
    if (p.nivel > 1) for (let k = 0; k < p.nivel; k++) carimbar(c, g.tontura, p.x + (k - (p.nivel - 1) / 2) * 13, p.y - 50, 0.95);
    c.font = '11.5px "Alfa Slab One", serif'; c.textAlign = 'center'; c.textBaseline = 'top'; c.lineJoin = 'round';
    const nome = p.id === 'coracao' ? 'Um coração' : /** @type {any} */ (PODERES)[p.id].nome, ps = nome.split(' ');
    const ls = ps.length > 1 ? (ps.length === 3 ? [ps[0] + ' ' + ps[1], ps[2]] : ps) : [nome];
    ls.forEach((/** @type {string} */ t, /** @type {number} */ k) => { c.strokeStyle = P; c.lineWidth = 5; c.strokeText(t, p.x, p.y + 17 + k * 13); c.fillStyle = T; c.fillText(t, p.x, p.y + 17 + k * 13); });
    if (p.fusao) { const t = 'Fusão!'; c.font = '12px "Alfa Slab One", serif'; c.fillStyle = V; c.fillRect(p.x - 25, p.y - 9.6, 50, 14.4); c.fillStyle = P; c.fillText(t, p.x, p.y - 8); }
  }

  /**
   * @param {Mundo} m @param {number} dt tempo desde a última imagem (0 se congelado)
   */
  function desenhar(m, dt) {
    relogio += dt;
    const h = m.heroi, vl = larg / esc, va = alt / esc, { l, a } = B.arena;
    const q = Math.floor(relogio * 9); // poucos quadros por segundo, como carimbos
    // câmera
    let ax = h.x, ay = h.y - 14;
    if (m.fase === 'portas' && m.portas[0]) { ax = ax * 0.4 + m.portas[1 % m.portas.length].x * 0.6; ay += (m.portas[0].y - h.y) * 0.45 - 10; }
    // na entrada do chefe, a câmera garante que ele apareça inteiro abaixo da placa
    if (m.chefe && m.chefe.est === 'entra') ay = Math.min(ay, m.chefe.y - 112 - 62 / esc + va / 2);
    const mx = 34, my = 84;
    ax = vl > l + mx * 2 ? l / 2 : limitar(ax, vl / 2 - mx, l + mx - vl / 2);
    ay = va > a + my * 2 ? a / 2 : limitar(ay, va / 2 - my, a + my - va / 2);
    const s = dt ? 1 - Math.exp(-dt * 9) : 0;
    cam.x += (ax - cam.x) * s; cam.y += (ay - cam.y) * s;
    cam.treme = cam.treme > 0.3 ? cam.treme * Math.exp(-dt * 13) : 0;
    const tx = cam.treme * (Math.random() - 0.5), ty = cam.treme * (Math.random() - 0.5);
    const k = esc * dpr, ox = (vl / 2 - cam.x + tx) * k, oy = (va / 2 - cam.y + ty) * k;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (vl > l + MARGEM * 2 || va > a + MARGEM * 2) { c.fillStyle = m.andar === 3 ? P : T; c.fillRect(0, 0, canvas.width, canvas.height); }
    c.setTransform(k, 0, 0, k, ox, oy);
    c.drawImage(chao, -MARGEM, -MARGEM, l + MARGEM * 2, a + MARGEM * 2);
    const vis = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ f = 90) => Math.abs(x - cam.x) < vl / 2 + f && Math.abs(y - cam.y) < va / 2 + f;

    for (const n of manchas) { n.t -= dt; c.globalAlpha = Math.min(0.75, n.t * 0.5); if (n.t > 0 && vis(n.x, n.y)) carimbar(c, g[n.q], n.x, n.y + 6, n.e, n.v); }
    c.globalAlpha = 1; manchas = manchas.filter((n) => n.t > 0);
    for (const e of m.inimigos) {
      if (e.enc === 'santo' && e.est !== 'nasce' && !e.morto) { c.strokeStyle = V; c.lineWidth = 2.4; c.setLineDash([3, 8]); c.lineCap = 'round'; c.lineDashOffset = q * 3; c.beginPath(); c.arc(e.x, e.y, B.santo.raio, 0, TAU); c.stroke(); c.setLineDash([]); }
      if (e.tipo === 'curupira' && (e.est === 'rastro' || e.est === 'avisa')) rastro(e);
    }
    for (const v of m.velas) { c.strokeStyle = H; c.lineWidth = 2.6; c.globalAlpha = Math.min(1, v.t); c.setLineDash([10, 7]); c.lineDashOffset = -q * 2; c.beginPath(); c.arc(v.x, v.y, B.poderes.vela.raio * (1 + (q % 3) * 0.02), 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; }
    for (const b of m.baloes) { c.strokeStyle = H; c.lineWidth = 2.4; c.setLineDash([6, 6]); c.beginPath(); c.arc(b.x, b.y, B.poderes.balao.raio * 0.8 * (1 - b.t / b.total * 0.6), 0, TAU); c.stroke(); c.setLineDash([]); }
    if (m.andar === 3) {
      carimbar(c, g.luz, h.x, h.y); // até aqui a alma penada aparece
      // os passos do herói ficam acesos por um tempo
      const l2 = h.trilha, n = B.penada.passosDeLuz; c.fillStyle = H;
      for (let i = Math.max(0, l2.length - n); i < l2.length - 2; i += 2) { const p = l2[i], f = 1 - (l2.length - i) / n, r2 = 2 + f * 3; c.globalAlpha = 0.25 + f * 0.6; c.beginPath(); c.moveTo(p.x, p.y + 6 - r2); c.lineTo(p.x + r2 * 0.8, p.y + 6); c.lineTo(p.x, p.y + 6 + r2); c.lineTo(p.x - r2 * 0.8, p.y + 6); c.fill(); }
      c.globalAlpha = 1;
    }
    for (const p of m.pocas) { c.globalAlpha = Math.min(1, p.t * 1.5) * 0.85; carimbar(c, g['poca' + (q >> 1) % 2], p.x, p.y, 1); c.globalAlpha = 1; }
    for (const p of m.polvoras) { const e = p.idade < 0.2 ? 0.4 + p.idade * 3 : p.t < 1 && q % 2 ? 0.8 : 1; carimbar(c, g.polvora, p.x, p.y + 4, p.pavio !== null ? 1.25 : e); if (p.pavio !== null) carimbar(c, g.tontura, p.x + 1, p.y - 9, 1.2); }
    for (const r of m.avisos) aviso(r, q);
    for (const v of m.ventos) {
      c.lineWidth = 3.6; c.lineCap = 'round';
      for (let i = 0; i < 5; i++) { const r = v.r * (0.2 + i * 0.19), a0 = -relogio * (9 - i) + i * 1.3; c.strokeStyle = i % 2 ? T : H; c.globalAlpha = Math.min(1, v.t * 3); c.beginPath(); c.ellipse(v.x, v.y, r, r * 0.8, 0, a0, a0 + 2.5); c.stroke(); }
      c.globalAlpha = 1;
    }
    for (const f of m.fogos) if (vis(f.x, f.y, 30)) { const e = f.t < 0.35 ? 0.35 + f.t * 1.8 : 1; if (f.visual === 'espinho') carimbar(c, g.estacaMal, f.x, f.y + 6, e); else carimbar(c, g[(f.mal ? 'chama' : 'brasa') + ((q + f.id) % 3)], f.x, f.y + 6, e); }

    // tudo que está de pé, de trás para a frente
    /** @type {{y:number, f:()=>void}[]} */
    const fila = [];
    for (const e of m.inimigos) if (vis(e.x, e.y, 120)) fila.push({ y: e.tipo === 'carcara' && e.est !== 'chao' ? 9999 : e.est === 'ossos' || (e.tipo === 'cascavel' && e.est === 'anda') ? e.y - 30 : e.y, f: () => inimigo(m, e, q) });
    if (h.tipo === 'tiao' && m.fase !== 'portas') ritmo(h);
    // fitas ligam quem está amarrado
    const presos = m.inimigos.filter((/** @type {any} */ e) => e.fita && !e.morto);
    for (let i = 0; i + 1 < presos.length; i++) { const a2 = presos[i], b2 = presos[i + 1]; for (const [w, cor] of /** @type {[number,string][]} */ ([[7, P], [4, H], [1.1, P]])) { c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); c.moveTo(a2.x, a2.y - 14); c.quadraticCurveTo((a2.x + b2.x) / 2, (a2.y + b2.y) / 2 + 6 + (q % 3) * 3, b2.x, b2.y - 14); c.stroke(); } }
    for (const e of presos) if (vis(e.x, e.y)) fila.push({ y: e.y + 2, f: () => { if (e.tipo !== 'penada' || e.luz > 0) carimbar(c, g.fita, e.x, e.y - (e.tipo === 'chefe' ? 40 : 16), e.tipo === 'chefe' ? 1.6 : 1); } });
    if (h.pipa) { const p = h.pipa, mx = h.x + h.olha * 12, my = h.y - 34, y2 = p.y - 26; fila.push({ y: p.y + 30, f: () => {
      const cede = p.tensa ? 0 : 26; for (const [w, cor] of /** @type {[number,string][]} */ (p.tensa ? [[7.5, P], [4, H]] : [[2, H]])) { c.strokeStyle = cor; c.lineWidth = w; c.beginPath(); c.moveTo(mx, my); c.quadraticCurveTo((mx + p.x) / 2, (my + y2) / 2 + cede, p.x, y2); c.stroke(); }
      c.save(); c.translate(p.x, y2); c.rotate(Math.atan2(my - y2, mx - p.x)); carimbar(c, g.pipa, 0, 0, 1.1); c.restore();
    } }); }
    if (h.tipo === 'quiteria') h.ervas.forEach((/** @type {any} */ o) => fila.push({ y: o.y + 6, f: () => {
      c.strokeStyle = H; c.lineWidth = 3; c.globalAlpha = 0.6; const d = Math.hypot(o.x - h.x, o.y - h.y); c.beginPath(); c.arc(h.x, h.y - 10, d, o.a - 0.75, o.a - 0.28); c.stroke(); c.globalAlpha = 1;
      c.save(); c.translate(o.x, o.y - 10); c.rotate(o.a + Math.PI * 0.9); carimbar(c, g.ramo, 0, 8, h.solta > 0 ? 1.5 : 1.12); c.restore();
    } }));
    fila.push({ y: h.y + 1, f: () => heroi(m, q) });
    if (m.premio && m.premio.est === 'chao') fila.push({ y: m.premio.y, f: () => { const e = m.premio.t === 0 ? 1 + (q % 4 < 2 ? 0.06 : 0) : 1; carimbar(c, g.premio, m.premio.x, m.premio.y, e); carimbar(c, g[m.premio.tipo === 'coracao' ? 'i_coracao' : 'i_' + m.premio.poder], m.premio.x, m.premio.y + 5, 0.55); } });
    for (const o of m.outros) fila.push({ y: o.y, f: () => esperando(o, q) });
    for (const v of m.velas) fila.push({ y: v.y, f: () => carimbar(c, g['vela' + (q % 2)], v.x, v.y + 5, Math.min(1, 0.4 + v.t)) });
    for (const o of h.almas) fila.push({ y: o.y, f: () => carimbar(c, g['alma' + ((q >> 1) % 2)], o.x, o.y + 6 - (q % 4 < 2 ? 2 : 0), 1, o.olha) });
    for (const o of m.currais) {
      if (!o.postes) { o.postes = []; let falta = 0; o.pontos.forEach((/** @type {any} */ p, /** @type {number} */ i) => { const n = o.pontos[(i + 1) % o.pontos.length], d = Math.hypot(n.x - p.x, n.y - p.y); for (; falta < d; falta += 19) o.postes.push({ x: p.x + (n.x - p.x) * falta / d, y: p.y + (n.y - p.y) * falta / d }); falta -= d; }); }
      const e = Math.min(1, o.t * 4, (o.total - o.t) * 6 + 0.3); for (const p of o.postes) fila.push({ y: p.y, f: () => carimbar(c, g.estaca, p.x, p.y + 4, e) });
    }
    for (const b of m.baloes) { const k = 1 - b.t / b.total; fila.push({ y: 9998, f: () => carimbar(c, g.balao, b.deX + (b.x - b.deX) * k, b.deY + (b.y - b.deY) * k - Math.sin(k * Math.PI) * 60 - 10, 1) }); }
    const r = m.rival;
    if (r && !r.fora) fila.push({ y: r.y, f: () => {
      if (r.est === 'saiu') return;
      if (r.est === 'pego') { if (q % 2) carimbar(c, g.r_dor, r.x, r.y + 8, 1, r.olha); return; }
      sombra(r.x, r.y + 8, 14);
      carimbar(c, g[(m.premio && m.premio.est === 'roubado' ? 'r_s' : 'r_a') + (Math.floor(relogio * 12) % 4)], r.x, r.y + 8, 1, r.olha);
    } });
    if (h.chapeu.est === 'chao' && h.nivel.chapeu) fila.push({ y: h.chapeu.y, f: () => {
      const f = Math.min(1, h.chapeu.idade / 0.4), y = h.chapeu.y - Math.sin(f * Math.PI) * 40;
      c.strokeStyle = H; c.lineWidth = 2.6; c.setLineDash([6, 5]); c.lineDashOffset = q * 2; c.beginPath(); c.arc(h.chapeu.x, h.chapeu.y, 22 + (q % 4), 0, TAU); c.stroke(); c.setLineDash([]);
      carimbar(c, g[fig(h.tipo) + '_chapeu'], h.chapeu.x, y, 1);
    } });
    if (h.nivel.terco) { const n = B.poderes.terco.contas[h.nivel.terco - 1]; for (let i = 0; i < n; i++) { const an = h.rodaAng + (i / n) * TAU, x = h.x + Math.cos(an) * h.roda, y = h.y - 10 + Math.sin(an) * h.roda; fila.push({ y: y + 10, f: () => carimbar(c, g.conta, x, y, 1) }); } }
    for (const o of h.cobra.gomos) if (h.fusao.boitata) fila.push({ y: o.y, f: () => { if (o.i) { carimbar(c, g.gomo, o.x, o.y - 6, 1.05 - o.i * 0.05); if (o.i % 2) carimbar(c, g['brasa' + ((q + o.i) % 3)], o.x, o.y - 10, 0.9); } else carimbar(c, g.cabecaCobra, o.x, o.y - 8, 1.25, (h.cobra.gomos[1] || o).x > o.x ? -1 : 1); } });
    for (const b of m.cobras) b.gomos.forEach((/** @type {any} */ o, /** @type {number} */ i) => fila.push({ y: o.y, f: () => { if (i) { carimbar(c, g.gomo, o.x, o.y - 4, 1.2); if (i % 2) carimbar(c, g['chama' + ((q + i) % 3)], o.x, o.y - 6, 0.9); } else carimbar(c, g.cabecaCobra, o.x, o.y - 6, 1.5, Math.cos(b.ang) < 0 ? -1 : 1); } }));
    m.portas.forEach((/** @type {any} */ p, /** @type {number} */ i) => { if (m.fase === 'portas') fila.push({ y: p.y - 4, f: () => porta(p, i, m, q) }); });
    if (m.brinde) fila.push({ y: m.brinde.y, f: () => { const b = m.brinde, y = b.y - 16 - Math.abs(Math.sin(b.t * 5)) * 8; c.strokeStyle = H; c.lineWidth = 3; c.beginPath(); c.arc(b.x, y, 23 + (q % 3), 0, TAU); c.fillStyle = P; c.fill(); c.stroke(); carimbar(c, g['i_' + b.id], b.x, y, 0.85); } });
    fila.sort((u, w) => u.y - w.y);
    for (const f of fila) f.f();

    // no meio da multidão, uma seta azul por cima de todos
    let em = 0; for (const e of m.inimigos) if (e.est !== 'ossos' && e.y > h.y - 8 && Math.abs(e.x - h.x) < 42 && e.y - h.y < 62) em++;
    if (em > 1) { const y = h.y - 82 - (q % 4 < 2 ? 0 : 3); poli(c, [h.x - 13, y - 13, h.x + 13, y - 13, h.x, y + 6], P); poli(c, [h.x - 9, y - 10.6, h.x + 9, y - 10.6, h.x, y + 2], H); }
    for (const t of m.tiros) {
      if (t.visual === 'alma') { carimbar(c, g['almaMal' + q % 2], t.x, t.y + 16, 1, t.vx > 0 ? 1 : -1); continue; }
      const nome = t.visual === 'conta' ? 'contaMal' : t.visual === 'chapeu' ? 'chapeuMal' : t.visual === 'bala' ? 'bala' : 'foguete';
      if (!g[nome]) continue;
      c.save(); c.translate(t.x, t.y - 4); c.rotate(t.visual === 'chapeu' || t.visual === 'conta' ? relogio * 13 : Math.atan2(t.vy, t.vx)); carimbar(c, g[nome], 0, 0, t.visual === 'bala' ? 1.25 : 1); c.restore();
      if (t.visual === 'foguete' && Math.random() < 0.5 * qualidade) soltarLascas(t.x, t.y, 1, Math.atan2(-t.vy, -t.vx), 60);
    }
    for (const e of efeitos) { e.t -= dt; if (e.t > 0) efeito(e); }
    efeitos = efeitos.filter((e) => e.t > 0);
    for (const p of lascas) {
      p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= 420 * dt; p.r += p.vr * dt;
      if (p.z < 0) { p.z = 0; p.vz *= -0.3; p.vx *= 0.5; p.vy *= 0.5; p.vr *= 0.4; }
      if (p.t <= 0) continue;
      const co = Math.cos(p.r) * k * 0.78, si = Math.sin(p.r) * k * 0.78, s2 = g[p.q];
      c.setTransform(co, si, -si, co, p.x * k + ox, (p.y - p.z) * k + oy); c.drawImage(s2.img, s2.x, s2.y, s2.l, s2.a);
    }
    lascas = lascas.filter((p) => p.t > 0);
    c.setTransform(k, 0, 0, k, ox, oy);
    // o rival e o prêmio fora da tela ganham uma seta na beira
    const ladrao = m.inimigos.find((/** @type {any} */ e) => e.roubou);
    const alvo = m.chefe && !m.chefe.morto && !vis(m.chefe.x, m.chefe.y, -12) ? m.chefe : ladrao || (r && !['saiu', 'pego'].includes(r.est) ? r : m.premio || (h.chapeu.est === 'chao' && h.nivel.chapeu ? h.chapeu : null));
    if (alvo && !vis(alvo.x, alvo.y, -12)) {
      const an = Math.atan2(alvo.y - cam.y, alvo.x - cam.x), rx = vl / 2 - 26, ry = va / 2 - 66, f = Math.min(rx / Math.max(0.01, Math.abs(Math.cos(an))), ry / Math.max(0.01, Math.abs(Math.sin(an))));
      c.save(); c.translate(cam.x + Math.cos(an) * f, cam.y + Math.sin(an) * f); c.rotate(an); c.beginPath(); c.moveTo(14 + (q % 3), 0); c.lineTo(-8, -11); c.lineTo(-3, 0); c.lineTo(-8, 11); c.closePath(); c.fillStyle = T; c.strokeStyle = P; c.lineWidth = 5; c.stroke(); c.fill(); c.restore();
    }
  }

  return {
    medir, preparar, pronto, usar, desenhar, evento,
    /** Nome da figura do chapéu solto. @param {string} h */ chapeu: (h) => g[fig(h) + '_chapeu'],
    /** Quem espera na primeira sala só aparece quando as figuras dele estão gravadas. @param {string} h */
    async chamar(h) { const n = 'azuld' + h; prontas[n] ||= prepararGravuras(resGravada, 1, 2, h, fatia).then((f) => { feitas[n] = f; }); await prontas[n]; },
    /** @param {string} h */ chegou(h) { const f = feitas['azuld' + h]; if (f && !g[fig(h) + '_p0']) Object.assign(g, f); return !!f; },
    /** @param {boolean} v a partida está correndo? */ ocupar(v) { ocupado = v; },
    figuras: () => g,
    /** Onde um ponto da arena aparece na tela. @param {number} x @param {number} y */
    naTela(x, y) { return { x: (x - cam.x) * esc + larg / 2, y: (y - cam.y) * esc + alt / 2 }; },
    limpar() { lascas = []; manchas = []; efeitos = []; cam.treme = 0; },
    /** @param {Mundo} m */ centrar(m) { cam.x = m.heroi.x; cam.y = m.heroi.y; const t = cam.treme; desenhar(m, 1); cam.treme = t; },
    /** @param {boolean} v */ calma(v) { calmo = v; },
    /** @param {number} v 1 = tudo; 0 = quase sem lascas */ detalhe(v) { qualidade = v; },
    get detalhes() { return qualidade; },
    /** @param {Mundo} m quem está perto de qual porta */
    portaPerto(m) { let p = null, d = 1e9; for (const o of m.portas) { const q = Math.hypot(o.x - m.heroi.x, o.y - m.heroi.y); if (q < d) { d = q; p = o; } } return p; },
    nomesFusao: FUSOES,
  };
}
