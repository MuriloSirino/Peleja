// @ts-check
// A capa do folheto de cordel, impressa a cada vitória.
import { criarSorteio } from '../regras/sorteio.js';
import { COR, papel as P, tinta as T, heroi as H, perigo as V, andarDaCor, usarCor, gravar, poli, talho, estrela, bola, massa } from './tinta.js';
import { zefa, sol } from './bonecos.js';
import { seca } from './noite.js';
import { DESENHO } from './gravuras.js';

/** Quebra o texto em linhas que cabem. @param {CanvasRenderingContext2D} c @param {string} t @param {number} l */
function linhas(c, t, l) {
  /** @type {string[]} */
  const r = [];
  let a = '';
  for (const p of t.split(' ')) { const n = a ? a + ' ' + p : p; if (a && c.measureText(n).width > l) { r.push(a); a = p; } else a = n; }
  r.push(a);
  return r;
}

/** Capa de 300 x 410. @param {{titulo:string, semente:number, numero:number, heroi:string, rival:string, promessas?:number}} f @param {number} res */
export function capa(f, res) {
  const s = criarSorteio(f.semente), antes = andarDaCor;
  usarCor(1); // folheto é sempre papel creme; só a gravura do meio vira noite
  const g = gravar({
    x: 0, y: 0, l: 300, a: 410, res, semente: f.semente % 97, contorno: 0, torto: 0.7,
    faz(c) {
      c.fillStyle = P; c.fillRect(0, 0, 300, 410);
      // moldura dupla com dentes
      poli(c, [6, 6, 294, 6, 294, 404, 6, 404], T); poli(c, [10, 10, 290, 10, 290, 400, 10, 400], P);
      for (let i = 0; i < 28; i++) { const x = 11 + i * 9.93; poli(c, [x, 10, x + 10, 10, x + 5, 18], T); poli(c, [x, 400, x + 10, 400, x + 5, 392], T); }
      for (let i = 0; i < 39; i++) { const y = 11 + i * 9.97; poli(c, [10, y, 10, y + 10, 18, y + 5], T); poli(c, [290, y, 290, y + 10, 282, y + 5], T); }
      c.fillStyle = T; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      let t = 27; c.font = `${t}px "Alfa Slab One", serif`;
      const texto = f.titulo.toUpperCase();
      let ls = linhas(c, texto, 246);
      while ((ls.length > 3 || ls.some((q) => c.measureText(q).width > 250)) && t > 12) { t -= 1; c.font = `${t}px "Alfa Slab One", serif`; ls = linhas(c, texto, 246); }
      const topo = 34 + t * 0.8;
      ls.forEach((q, i) => c.fillText(q, 150, topo + i * t * 1.12));
      const y0 = Math.max(118, topo + (ls.length - 1) * t * 1.12 + 14), y1 = 352, meio = (y0 + y1) / 2;
      // quadro da gravura: a peleja final é na Noite
      c.save(); c.beginPath(); c.rect(24, y0, 252, y1 - y0); c.fillStyle = T; c.fill(); c.clip(); usarCor(3);
      c.fillStyle = P; c.fillRect(27, y0 + 3, 246, y1 - y0 - 6);
      c.beginPath(); c.rect(27, y0 + 3, 246, y1 - y0 - 6); c.clip();
      const sx = s.entre(125, 175);
      c.save(); c.translate(sx, meio - 26); sol(c, 66, 0); bola(c, 0, 0, 56, V); c.restore();
      for (let i = 0; i < 46; i++) { const x = s.entre(30, 270), y = s.entre(y0 + 8, meio + 10); if (Math.hypot(x - sx, y - meio + 26) < 116) continue; talho(c, x, y, x + s.entre(8, 18), y - s.entre(-2, 4), 2, T); }
      massa(c, [10, y1 + 10, 20, y1 - 46, 70, y1 - 62, 120, y1 - 50, 180, y1 - 58, 240, y1 - 66, 290, y1 - 44, 300, y1 + 20], T);
      for (let i = 0; i < 44; i++) { const x = s.entre(30, 266), y = s.entre(y1 - 42, y1 - 4); talho(c, x, y, x + s.entre(9, 24), y + s.entre(-1.5, 1.5), 1.9, P); }
      for (const [x, e, v] of [[42, 0.8, 0], [260, 0.9, 1]]) { c.save(); c.translate(x, y1 - 44); c.scale(e, e); seca(c, v); c.restore(); }
      // os dois, frente a frente, com contorno de papel
      const dupla = (/** @type {number} */ x, /** @type {number} */ v, /** @type {any} */ o, /** @type {typeof zefa} */ boneco) => {
        for (const [dx, dy, cor] of /** @type {[number,number,string|null][]} */ ([[-3, 0, P], [3, 0, P], [0, -3, P], [0, 3, P], [2, 2, P], [-2, -2, P], [2, -2, P], [-2, 2, P], [0, 0, null]])) {
          c.save(); c.translate(x + dx, y1 - 26 + dy); c.scale(1.42 * v, 1.42);
          if (cor) { c.shadowColor = P; c.shadowOffsetX = 0; c.shadowBlur = 0; }
          if (!cor) boneco(c, o); else silhueta(c, o, boneco);
          c.restore();
        }
      };
      dupla(88, 1, { cor: H, golpe: 1 }, DESENHO[f.heroi][1]); dupla(214, -1, { cor: T, sombra: true, golpe: 0 }, DESENHO[f.rival][1]);
      estrela(c, 151, meio + 16, 21, P, 9, 0.4); estrela(c, 151, meio + 16, 16, T, 9, 0.4); estrela(c, 151, meio + 16, 8, P, 9, 0.4);
      // uma estrela por Promessa cumprida
      const n = f.promessas || 0; for (let i = 0; i < n; i++) { const x = 150 + (i - (n - 1) / 2) * 25; estrela(c, x, y0 + 19, 12, T, 5, 0.46); estrela(c, x, y0 + 19, 9, V, 5, 0.46); }
      c.restore(); usarCor(1);
      c.fillStyle = T; c.font = '14px "Alfa Slab One", serif'; c.fillText(`Folheto nº ${f.numero}`, 150, 378);
      for (const x of [62, 238]) estrela(c, x, 373, 7, T);
    },
  });
  usarCor(antes);
  return g.img;
}

/** Mancha de papel do tamanho da figura, para separar do fundo. @param {CanvasRenderingContext2D} c @param {any} o @param {(c:CanvasRenderingContext2D, o:any)=>void} boneco */
function silhueta(c, o, boneco) {
  const p = COR.papel;
  const cheio = new Proxy(c, {
    get: (t, k) => { const v = /** @type {any} */ (t)[k]; return typeof v === 'function' ? v.bind(t) : v; },
    set: (t, k, v) => { /** @type {any} */ (t)[k] = k === 'fillStyle' || k === 'strokeStyle' ? p : v; return true; },
  });
  boneco(cheio, o);
}
