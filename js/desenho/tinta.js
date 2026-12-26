// @ts-check
// A goiva e a prensa: transforma desenhos lisos em xilogravura, UMA vez, em imagens na memória.
// Durante a partida o jogo só copia essas imagens.
import { criarSorteio } from '../regras/sorteio.js';

/** Dia: tinta preta em papel creme. Noite: tudo ao contrário, com um azul mais claro para o herói. */
const DIA = { papel: '#efe0bd', tinta: '#1b1512', heroi: '#17608a', vida: '#d5361f', apagado: '#b9a988' };
const NOITE = { papel: '#1b1512', tinta: '#efe0bd', heroi: '#6cc0f2', vida: '#e8452c', apagado: '#6d6250' };
/** As cores do andar em uso. */
export const COR = { ...DIA };
/** A cor do perigo muda com o andar: vermelho no Sertão, verde amarelado na Mata, laranja vivo no preto da Noite. */
const PERIGOS = ['#d5361f', '#4d8400', '#ff7a1f'];
/** Quem importa estes nomes enxerga sempre as cores do andar em uso. */
export let perigo = PERIGOS[0], papel = DIA.papel, tinta = DIA.tinta, heroi = DIA.heroi, andarDaCor = 1;
/** @param {number} andar */
export function usarCor(andar) {
  andarDaCor = andar; perigo = PERIGOS[andar - 1] || PERIGOS[0];
  Object.assign(COR, andar === 3 ? NOITE : DIA); ({ papel, tinta, heroi } = COR);
  return perigo;
}

const N = 256;
/** Ruído suave que se repete a cada 256 pontos. @param {number} semente @param {number} celula */
function ruido(semente, celula) {
  const s = criarSorteio(semente), k = N / celula, g = new Float32Array(k * k), r = new Float32Array(N * N);
  for (let i = 0; i < g.length; i++) g[i] = s.n() * 2 - 1;
  for (let y = 0; y < N; y++) {
    const gy = y / celula, y0 = Math.floor(gy), fy = gy - y0, sy = fy * fy * (3 - 2 * fy);
    for (let x = 0; x < N; x++) {
      const gx = x / celula, x0 = Math.floor(gx), fx = gx - x0, sx = fx * fx * (3 - 2 * fx);
      const a = g[(y0 % k) * k + (x0 % k)], b = g[(y0 % k) * k + ((x0 + 1) % k)];
      const c = g[((y0 + 1) % k) * k + (x0 % k)], d = g[((y0 + 1) % k) * k + ((x0 + 1) % k)];
      r[y * N + x] = a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    }
  }
  return r;
}
/** @type {{dx:Float32Array, dy:Float32Array, fx:Float32Array, fy:Float32Array, falha:Uint8Array}|null} */
let R = null;
function ruidos() {
  if (R) return R;
  const falha = new Uint8Array(N * N), s = criarSorteio(99);
  // falhas de impressão: riscos curtos no sentido da madeira e pontinhos
  for (let i = 0; i < 520; i++) {
    const x = s.ate(N), y = s.ate(N), c = 2 + s.ate(9), l = s.n() < 0.22 ? 2 : 1;
    for (let j = 0; j < c; j++) for (let q = 0; q < l; q++) falha[((y + j) % N) * N + ((x + q + (j > c / 2 ? s.ate(2) : 0)) % N)] = 1 + (i % 4);
  }
  return (R = { dx: ruido(1, 16), dy: ruido(2, 16), fx: ruido(3, 4), fy: ruido(4, 4), falha });
}

/** @param {number} l @param {number} a */
export function tela(l, a) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(l)); c.height = Math.max(1, Math.ceil(a));
  return c;
}
/** @param {HTMLCanvasElement} c @returns {CanvasRenderingContext2D} */
export const pincel = (c) => /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));

/** @typedef {{img:HTMLCanvasElement, x:number, y:number, l:number, a:number}} Carimbo imagem e posição em relação ao ponto de apoio */

/**
 * Grava um desenho. As medidas são do desenho; "res" é quantos pixels cada ponto ocupa.
 * @param {{x:number, y:number, l:number, a:number, res:number, faz:(c:CanvasRenderingContext2D)=>void,
 *   semente?:number, torto?:number, falhas?:boolean|number, contorno?:number, corContorno?:string}} o
 * @returns {Carimbo}
 */
export function gravar(o) {
  const { res, semente = 1, torto = 1, falhas = true, contorno = 2, corContorno = COR.papel } = o;
  const L = Math.ceil(o.l * res), A = Math.ceil(o.a * res);
  // os pixels são relidos logo abaixo: fora da placa de vídeo isso é bem mais rápido
  const liso = tela(L, A), c = /** @type {CanvasRenderingContext2D} */ (liso.getContext('2d', { willReadFrequently: true }));
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.setTransform(res, 0, 0, res, -o.x * res, -o.y * res);
  o.faz(c);
  const n = ruidos(), nf = falhas === true ? 4 : Number(falhas); // 0 a 4: quanta falha de impressão
  const de = c.getImageData(0, 0, L, A), para = c.createImageData(L, A);
  const D = new Uint32Array(de.data.buffer), P = new Uint32Array(para.data.buffer);
  const ox = (semente * 73) % N, oy = (semente * 151) % N;
  const e = 2.1 / res, g = 1.0 * res * torto, f = 0.5 * res * torto; // frequência e força do tremido
  const q = 1.35 / res * 1.6;
  for (let y = 0; y < A; y++) {
    const ny = ((((y * e) | 0) + oy) & 255) * N, qy = ((((y * q) | 0) + oy) & 255) * N;
    for (let x = 0; x < L; x++) {
      const i = ny + ((((x * e) | 0) + ox) & 255);
      const sx = (x + n.dx[i] * g + n.fx[i] * f + 0.5) | 0, sy = (y + n.dy[i] * g + n.fy[i] * f + 0.5) | 0;
      if (sx < 0 || sy < 0 || sx >= L || sy >= A) continue;
      let v = D[sy * L + sx];
      if (nf && v >>> 24 > 200) { const w = n.falha[qy + ((((x * q) | 0) + ox) & 255)]; if (w && w <= nf) v = 0; }
      P[y * L + x] = v;
    }
  }
  // contorno de papel: separa a figura do que estiver atrás
  const figura = tela(L, A); pincel(figura).putImageData(para, 0, 0);
  if (contorno <= 0) return { img: figura, x: o.x, y: o.y, l: L / res, a: A / res };
  const sombra = tela(L, A), s = pincel(sombra);
  s.drawImage(liso, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = corContorno; s.fillRect(0, 0, L, A);
  const fim = tela(L, A), k = pincel(fim);
  for (let i = 0; i < 12; i++) k.drawImage(sombra, Math.cos(i * 0.5236) * contorno * res, Math.sin(i * 0.5236) * contorno * res);
  k.drawImage(figura, 0, 0);
  return { img: fim, x: o.x, y: o.y, l: L / res, a: A / res };
}

/** Copia um carimbo. @param {CanvasRenderingContext2D} c @param {Carimbo} s @param {number} x @param {number} y @param {number} [esc] @param {number} [vira] 1 ou -1 */
export function carimbar(c, s, x, y, esc = 1, vira = 1) {
  if (vira === 1) { c.drawImage(s.img, x + s.x * esc, y + s.y * esc, s.l * esc, s.a * esc); return; }
  c.save(); c.translate(x, y); c.scale(-esc, esc); c.drawImage(s.img, s.x, s.y, s.l, s.a); c.restore();
}

// ------------------------------------------------------------------ traços de goiva
/** Polígono. @param {CanvasRenderingContext2D} c @param {number[]} p x,y,x,y... @param {string} cor */
export function poli(c, p, cor) {
  c.beginPath(); c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.closePath(); c.fillStyle = cor; c.fill();
}
/** Forma fechada e macia passando pelos pontos. @param {CanvasRenderingContext2D} c @param {number[]} p @param {string} cor */
export function massa(c, p, cor) {
  const n = p.length / 2;
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const x = p[i * 2], y = p[i * 2 + 1], j = (i + 1) % n, x2 = p[j * 2], y2 = p[j * 2 + 1];
    if (!i) c.moveTo((x + x2) / 2, (y + y2) / 2);
    const k = (i + 1) % n, m = (i + 2) % n;
    c.quadraticCurveTo(p[k * 2], p[k * 2 + 1], (p[k * 2] + p[m * 2]) / 2, (p[k * 2 + 1] + p[m * 2 + 1]) / 2);
  }
  c.closePath(); c.fillStyle = cor; c.fill();
}
/** Traço de largura constante. @param {CanvasRenderingContext2D} c @param {number[]} p @param {number} larg @param {string} cor */
export function risco(c, p, larg, cor) {
  c.beginPath(); c.moveTo(p[0], p[1]);
  if (p.length === 6) c.quadraticCurveTo(p[2], p[3], p[4], p[5]);
  else for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  c.lineWidth = larg; c.strokeStyle = cor; c.stroke();
}
/** Talho: começa e acaba em ponta. @param {CanvasRenderingContext2D} c @param {number} x @param {number} y @param {number} x2 @param {number} y2 @param {number} larg @param {string} cor */
export function talho(c, x, y, x2, y2, larg, cor) {
  const d = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / d * larg / 2, ny = (x2 - x) / d * larg / 2, mx = x + (x2 - x) * 0.4, my = y + (y2 - y) * 0.4;
  poli(c, [x, y, mx + nx, my + ny, x2, y2, mx - nx, my - ny], cor);
}
/** @param {CanvasRenderingContext2D} c @param {number} x @param {number} y @param {number} r @param {string} cor @param {number} [ry] */
export function bola(c, x, y, r, cor, ry = r) {
  c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); c.fillStyle = cor; c.fill();
}
/** @param {CanvasRenderingContext2D} c @param {number} x @param {number} y @param {number} r @param {string} cor @param {number} [pontas] @param {number} [dentro] */
export function estrela(c, x, y, r, cor, pontas = 5, dentro = 0.42) {
  const p = [];
  for (let i = 0; i < pontas * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / pontas, q = i % 2 ? r * dentro : r; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  poli(c, p, cor);
}
