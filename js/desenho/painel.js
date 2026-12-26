// @ts-check
// O painel parado por cima da cena: moldura, sala, corações e poderes.
// Só é redesenhado quando algo muda.
import { B } from '../regras/balanco.js';
import { FUSOES } from '../regras/poderes.js';
import { andarDe, noAndar } from '../regras/partida.js';
import { criarSorteio } from '../regras/sorteio.js';
import { papel as P, tinta as T, COR, perigo as V, gravar, poli, estrela, bola, carimbar } from './tinta.js';

/** @param {HTMLCanvasElement} canvas @param {()=>Record<string, import('./tinta.js').Carimbo>} figuras */
export function criarPainel(canvas, figuras) {
  const c = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  let l = 390, a = 844, dpr = 2, ultimo = '', andar = 1;
  /** @type {Record<string, import('./tinta.js').Carimbo>} */
  let guarda = {};

  /** Placa de papel com ponta de bandeirola. @param {CanvasRenderingContext2D} k @param {number} w @param {number} h @param {boolean} esq @param {boolean} dir */
  function placa(k, w, h, esq, dir) {
    const b = 9, fora = [0, 0, w, 0, dir ? w - b : w, h / 2, w, h, 0, h, esq ? b : 0, h / 2];
    poli(k, fora, T);
    const d = 3.4; poli(k, [d + (esq ? 2.4 : 0), d, w - d - (dir ? 2.4 : 0), d, w - (dir ? b : 0) - d, h / 2, w - d - (dir ? 2.4 : 0), h - d, d + (esq ? 2.4 : 0), h - d, (esq ? b : 0) + d, h / 2], P);
  }
  const fixo = (/** @type {string} */ nome, /** @type {number} */ w, /** @type {number} */ h, /** @type {(k:CanvasRenderingContext2D)=>void} */ faz, /** @type {any} */ op = {}) =>
    guarda[nome] || (guarda[nome] = gravar({ x: -4, y: -4, l: w + 8, a: h + 8, res: dpr, faz, semente: nome.length * 7 + 3, contorno: 1.6, torto: 0.8, ...op }));

  return {
    /** @param {number} larg @param {number} alt @param {number} d */
    medir(larg, alt, d) { l = larg; a = alt; dpr = Math.min(3, d); canvas.width = Math.round(l * dpr); canvas.height = Math.round(a * dpr); guarda = {}; ultimo = ''; },
    esquecer() { ultimo = ''; guarda = {}; },
    /** @param {{sala:number, vida:number, poderes:{id:string,nivel:number}[], fusao:Record<string,boolean>, titulo?:string|null, chefe?:{nome:string, vida:number}|null, semPlaca?:boolean, semVida?:boolean, fama?:number}} e */
    desenhar(e) {
      const chefe = e.chefe ? Math.ceil(e.chefe.vida * 60) : -1;
      const chave = JSON.stringify([e.sala, e.vida, e.poderes, e.titulo, chefe, e.semPlaca, e.semVida, e.fama, l, a]);
      if (chave === ultimo) return;
      ultimo = chave;
      const g = figuras();
      if (andar !== andarDe(e.sala)) { andar = andarDe(e.sala); guarda = {}; } // a cor do perigo mudou
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, l, a);
      // moldura em dentes de serra
      const m = fixo('moldura', l, a, (k) => {
        const s = criarSorteio(3);
        for (let x = -4; x < l + 6; x += 13) { poli(k, [x, -2, x + 13, -2, x + 6.5 + s.entre(-1, 1), s.entre(6.5, 9)], T); poli(k, [x, a + 2, x + 13, a + 2, x + 6.5 + s.entre(-1, 1), a - s.entre(6.5, 9)], T); }
        for (let y = -4; y < a + 6; y += 13) { poli(k, [-2, y, -2, y + 13, s.entre(6, 8.5), y + 6.5 + s.entre(-1, 1)], T); poli(k, [l + 2, y, l + 2, y + 13, l - s.entre(6, 8.5), y + 6.5 + s.entre(-1, 1)], T); }
      }, { contorno: 0, falhas: false });
      carimbar(c, m, 0, 0);
      // placa da sala, no meio: os cantos de cima são dos botões do Playloop
      if (!e.semPlaca) {
        const w = Math.min(212, l - 140), h = 54, x = (l - w) / 2, y = 11;
        const texto = e.chefe ? e.chefe.nome : e.titulo || `Sala ${e.sala}`;
        const na = noAndar(e.sala);
        carimbar(c, fixo('placa' + texto + e.sala, w, h, (k) => {
          placa(k, w, h, true, true);
          k.fillStyle = T; k.textAlign = 'center'; k.textBaseline = 'middle';
          let t = e.chefe ? 16 : 22; k.font = `${t}px "Alfa Slab One", serif`;
          while (k.measureText(texto).width > w - 34 && t > 8) { t--; k.font = `${t}px "Alfa Slab One", serif`; }
          k.fillText(texto, w / 2, 21);
          if (e.chefe) { poli(k, [20, 34, w - 20, 34, w - 23, 45, 23, 45], T); return; }
          for (let i = 1; i <= 5; i++) { const px = w / 2 + (i - 3) * 19, cor = i < na ? V : i === na ? T : COR.apagado; if (i === 5) estrela(k, px, 40, 8, cor); else if (i === na) { bola(k, px, 40, 5.4, T); bola(k, px, 40, 2, P); } else bola(k, px, 40, 4, cor); }
        }, { torto: 0.45, falhas: false }), x, y);
        if (e.chefe) { const q = (w - 50) * Math.max(0, e.chefe.vida); c.fillStyle = V; c.beginPath(); c.moveTo(x + 25, y + 36.4); c.lineTo(x + 25 + q, y + 36.4); c.lineTo(x + 23 + q, y + 42.6); c.lineTo(x + 26, y + 42.6); c.fill(); }
      }
      if (e.semVida) return; // na escolha, o rodapé é dos cartões
      // corações
      const menor = l < 380 ? 21 : 24, wv = menor * B.heroi.vida + 24, hv = 38, yv = a - hv - 11;
      carimbar(c, fixo('vida', wv, hv, (k) => placa(k, wv, hv, false, true), { falhas: false }), 11, yv);
      for (let i = 0; i < B.heroi.vida; i++) carimbar(c, g[i < e.vida ? 'i_coracao' : 'i_coracaoVazio'], 11 + 8 + menor * (i + 0.5), yv + hv / 2, menor / 33);
      if (e.fama) {
        const wf = 58, yf = yv - 31, f = String(e.fama);
        carimbar(c, fixo('fama' + f, wf, 28, (k) => { placa(k, wf, 28, false, true); estrela(k, 16, 14, 8, V); k.fillStyle = T; k.font = '17px "Alfa Slab One", serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(f, 35, 15); }, { torto: 0.4, falhas: false }), 11, yf);
      }
      // poderes: fusões primeiro, da direita para a esquerda
      // (a fusão fica no lugar dos dois poderes que a formam: sobra mais arena à vista)
      const juntas = Object.entries(FUSOES).filter(([f]) => e.fusao[f]), dentro = juntas.flatMap(([, f]) => f.de);
      const itens = [...juntas.map(([id]) => ({ id, nivel: 0 })), ...e.poderes.filter((p) => !dentro.includes(p.id))];
      const tam = itens.length > 8 ? 29 : l < 380 ? 31 : 36, cabem = Math.max(2, Math.floor((l - wv - 34) / (tam + 3)));
      itens.forEach((p, i) => {
        const x = l - 11 - tam - (i % cabem) * (tam + 3), y = a - 11 - tam - Math.floor(i / cabem) * (tam + 3);
        carimbar(c, fixo(p.nivel ? 'caixa' : 'caixaF', tam, tam, (k) => { poli(k, [0, 0, tam, 0, tam, tam, 0, tam], p.nivel ? T : V); poli(k, [2.6, 2.6, tam - 2.6, 2.6, tam - 2.6, tam - 2.6, 2.6, tam - 2.6], P); }, { falhas: false }), x, y);
        carimbar(c, g['i_' + p.id], x + tam / 2, y + tam / 2 - (p.nivel ? 2.5 : 0), tam / 50);
        c.fillStyle = T; for (let k = 0; k < p.nivel; k++) c.fillRect(x + tam / 2 - p.nivel * 3.5 + k * 7 + 1, y + tam - 7, 5, 3);
      });
    },
  };
}
