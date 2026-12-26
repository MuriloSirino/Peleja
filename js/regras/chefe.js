// @ts-check
// O chefe é um campeão da pessoa: luta com os poderes e os hábitos dela.
import { B } from './balanco.js';
import { dist, angulo, ateBorda, prender, limitar } from './conta.js';
import { folgaDe, evento, novoAviso, novoTiro, novoFogo, novoInimigo, ferirHeroi, raspou } from './acoes.js';
import { resumir } from './poderes.js';
import { fraquezaDe, HEROIS } from './linhagem.js';
import { prever } from './inimigos.js';
import { trechoDe } from './partida.js';

/** @typedef {import('./acoes.js').Mundo} Mundo @typedef {import('./acoes.js').Inimigo} Inimigo */

/** @param {Mundo} m */
export function criarChefe(m) {
  const c = B.chefe, camp = m.campeao;
  const { nivel, fusao, soma } = resumir(camp.poderes, camp.fechados);
  const niveis = Object.values(soma).reduce((a, b) => a + b, 0);
  const vida = Math.min(c.vidaMaxima[m.grau - 1], (c.vida[m.grau - 1] + niveis * c.vidaPorNivel) * (1 + B.fama.chefe * m.fama)) * Math.min(B.fundo.vidaMaxima, 1 + B.fundo.vida * trechoDe(m.sala));
  const golpes = Object.keys(nivel);
  for (const f in fusao) if (fusao[f]) golpes.push(f);
  const e = {
    id: ++m.proximoId, tipo: 'chefe', x: B.arena.l / 2, y: 130, r: c.raio, vida, vidaTotal: vida,
    est: 'entra', t: c.entra, espera: 0, tonto: 0, enc: false, ang: Math.PI / 2, olha: -1, kx: 0, ky: 0,
    ficha: false, imune: {}, morto: false, dor: 0, anda: false, alvo: { x: 0, y: 0 },
    heroi: camp.heroi, basico: HEROIS[camp.heroi].golpe,
    nivel, golpes, fila: /** @type {string[]} */ ([]), saco: /** @type {string[]} */ ([]), aberto: false, golpe: '',
    fase: /** @type {any} */ (null), fraqueza: fraquezaDe(camp.habitos), chamou: 0, bravo: m.vale.includes('ira'), tropecou: false,
    prefere: limitar(camp.habitos.dist, c.distMin, c.distMax), lado: camp.habitos.lado,
  };
  m.inimigos.push(e);
  m.chefe = e;
  evento(m, 'chefeEntra', { x: e.x, y: e.y });
  return e;
}

/** @param {Mundo} m @param {Inimigo} e */
function montarFila(m, e) {
  const n = B.chefe.sequencia[m.grau - 1][e.bravo ? 1 : 0];
  e.fila = [e.basico]; e.tropecou = false;
  while (e.fila.length < n) {
    if (!e.saco.length) e.saco = m.sorte.embaralhar(e.golpes);
    e.fila.push(e.saco.pop() || e.basico);
  }
  e.fila = m.sorte.embaralhar(e.fila);
}

/** Mira onde o herói vai estar: andar reto não basta. @param {Mundo} m @param {Inimigo} e */
const mira = (m, e) => angulo(e, prever(m, B.chefe.antecipa));

/** Alcance em que cada golpe começa: ele se aproxima até aqui, sempre à vista. */
const CHEGA = /** @type {Record<string, number>} */ ({ talho: 92, sino: 105, contas: 130, espinho: 120, lacada: 150, onda: 100, ervas: 84, polvora: 160, pipa: 125, rabiola: 125, punhais: 150, fita: 160, saojoao: 160 });

/**
 * Cada golpe prepara (aviso) e depois age. "fase" guarda o que falta fazer.
 * @type {Record<string, (m:Mundo, e:Inimigo) => void>}
 */
const GOLPES = {
  talho(m, e) { talho(m, e, B.chefe.aviso, e.bravo); },
  lacada(m, e) { lacada(m, e, B.chefe.lacada.aviso, e.bravo); },
  // Tião: a onda sai em anéis, um por batida. Entre no que já passou.
  onda(m, e) { anelar(m, e, 0, e.bravo ? 3 : 2); },
  // Quitéria: três ramos caem em volta dela e depois nos vãos
  ervas(m, e) { ramos(m, e, m.sorte.entre(0, 2), 0); },
  polvora(m, e) { rastilho(m, e, mira(m, e)); },
  saojoao(m, e) {
    const a = mira(m, e), q = B.chefe.foguete, angs = [-0.5, 0.5, Math.PI / 2 + 0.3, -Math.PI / 2 - 0.3].map((v) => a + v);
    rastilho(m, e, a);
    for (const g of angs) linhaCurta(m, e, g, 190, 14, 'foguete');
    e.fase.faz = null;
    const fim = e.fase.t;
    e.fase = { t: B.chefe.aviso, fim: fim - B.chefe.aviso + 0.3, faz: () => { for (const g of angs) tiro(m, e, g, q.vel, q.raio, 'foguete', 'saojoao'); } };
  },
  pipa(m, e) { linhada(m, e, m.sorte.n() < 0.5 ? -1 : 1, 0, 2, 'pipa'); },
  rabiola(m, e) { linhada(m, e, m.sorte.n() < 0.5 ? -1 : 1, 0, e.bravo ? 4 : 3, 'rabiola'); },
  punhais(m, e) {
    // dois cortes lado a lado: o meio é seguro
    const q = B.chefe.punhais, a = mira(m, e), nx = -Math.sin(a) * q.afasta, ny = Math.cos(a) * q.afasta, comp = dist(e, m.heroi) + 150;
    const fs = [-1, 1].map((s) => ({ x: e.x + nx * s, y: e.y + ny * s, x2: e.x + nx * s + Math.cos(a) * comp, y2: e.y + ny * s + Math.sin(a) * comp }));
    for (const f of fs) novoAviso(m, { forma: 'faixa', ...f, larg: q.larg, t: q.aviso, dono: e.id, fonte: 'punhais', visual: 'corte' });
    e.fase = { t: q.aviso, fim: 0.35, faz: () => { for (const f of fs) evento(m, 'corte', { ...f, larg: q.larg, fonte: 'chefe' }); } };
  },
  fita(m, e) {
    // três fitas em triângulo: fique no meio ou saia antes
    const q = B.chefe.fita, h = m.heroi, a = m.sorte.entre(0, 6.28), ps = [0, 1, 2].map((i) => ({ x: h.x + Math.cos(a + i * 2.094) * q.longe, y: h.y + Math.sin(a + i * 2.094) * q.longe }));
    const fs = ps.map((p, i) => ({ x: p.x, y: p.y, x2: ps[(i + 1) % 3].x, y2: ps[(i + 1) % 3].y }));
    for (const f of fs) novoAviso(m, { forma: 'faixa', ...f, larg: q.larg, t: q.aviso, dono: e.id, fonte: 'fita', visual: 'corte' });
    e.fase = { t: q.aviso, fim: 0.35, faz: () => { for (const f of fs) evento(m, 'corte', { ...f, larg: q.larg, fonte: 'chefe' }); } };
  },
  balao(m, e) {
    // três balões, um atrás do outro, onde a pessoa vai estar
    const q = B.chefe.balao, h = m.heroi;
    q.avisos.forEach((t, i) => {
      const p = i ? prever(m, 0.35 * i) : { x: h.x, y: h.y }, a = i ? m.sorte.entre(0, 6.28) : 0, v = i ? 26 : 0;
      novoAviso(m, { forma: 'circulo', x: p.x + Math.cos(a) * v, y: p.y + Math.sin(a) * v, r: q.raio, t, dono: e.id, fonte: 'balao', visual: 'balao' });
    });
    e.fase = { t: q.avisos[2], fim: 0.3 };
  },
  laco(m, e) {
    // primeiro o anel de fora, depois a roda se fecha no meio
    const q = B.chefe.laco, p = prever(m, 0.1);
    novoAviso(m, { forma: 'anel', x: p.x, y: p.y, r1: q.dentro, r: q.fora, t: q.aviso, dono: e.id, fonte: 'laco', visual: 'laco' });
    e.fase = {
      t: q.aviso, fim: 0.05,
      depois: () => {
        novoAviso(m, { forma: 'circulo', x: p.x, y: p.y, r: q.dentro, t: q.fecha, dono: e.id, fonte: 'laco', visual: 'laco' });
        e.fase = { t: q.fecha, fim: 0.3 };
      },
    };
  },
  espinho(m, e) {
    const q = B.chefe.espinho, a0 = mira(m, e);
    for (let i = 0; i < q.pontas; i++) {
      const a = a0 + (i / q.pontas) * Math.PI * 2;
      novoAviso(m, { forma: 'faixa', x: e.x, y: e.y, x2: e.x + Math.cos(a) * q.comp, y2: e.y + Math.sin(a) * q.comp, larg: q.larg, t: q.aviso, dono: e.id, fonte: 'espinho', visual: 'espinho' });
    }
    e.fase = { t: q.aviso, fim: 0.35, faz: () => evento(m, 'espinhos', { x: e.x, y: e.y, r: q.comp, mal: true, ang: a0 }) };
  },
  vela(m, e) {
    const q = B.chefe.vela, h = m.heroi, a0 = m.sorte.entre(0, 6.28);
    const ps = [0, 1, 2].map((i) => { const p = { x: h.x + (i ? Math.cos(a0 + i * 2.6) * q.longe * 1.3 : h.vx * 0.4), y: h.y + (i ? Math.sin(a0 + i * 2.6) * q.longe * 1.3 : h.vy * 0.4) }; prender(p, 14); return p; });
    for (const p of ps) novoAviso(m, { forma: 'circulo', x: p.x, y: p.y, r: q.raio, t: q.aviso, dono: e.id, fonte: 'vela', visual: 'pavio' });
    e.fase = { t: q.aviso, fim: 0.3, faz: () => { for (const p of ps) for (let i = 0; i < 5; i++) novoFogo(m, p.x + (i ? Math.cos(i * 1.57) * 17 : 0), p.y + (i ? Math.sin(i * 1.57) * 14 : 0), q.dura, true, { fonte: 'vela', avisou: q.aviso }); } };
  },
  curral(m, e) {
    // cerca de espinhos com uma porteira aberta, na direção do chefe
    const q = B.chefe.curral, h = m.heroi, x = h.x, y = h.y, a0 = angulo(h, e);
    novoAviso(m, { forma: 'anel', x, y, r1: q.raio - 12, r: q.raio + 12, t: q.aviso, dano: false, dono: e.id, fonte: 'curral', visual: 'laco' });
    e.fase = { t: q.aviso, fim: 0.2, faz: () => { for (let i = 2; i <= q.postes - 2; i++) { const a = a0 + (i / q.postes) * Math.PI * 2, p = { x: x + Math.cos(a) * q.raio, y: y + Math.sin(a) * q.raio }; if (p.x > 8 && p.y > 8 && p.x < B.arena.l - 8 && p.y < B.arena.a - 8) novoFogo(m, p.x, p.y, q.dura, true, { fonte: 'curral', avisou: q.aviso, visual: 'espinho' }); } } };
  },
  procissao(m, e) {
    const q = B.chefe.alma, a = mira(m, e);
    const angs = Array.from({ length: q.quantas }, (_, i) => a + (i - (q.quantas - 1) / 2) * 0.75);
    for (const g of angs) linhaCurta(m, e, g, 80, 12, 'alma');
    e.fase = { t: B.chefe.aviso, fim: 0.4, faz: () => { for (const g of angs) novoTiro(m, { x: e.x, y: e.y, vx: Math.cos(g) * q.vel, vy: Math.sin(g) * q.vel, r: q.raio, vida: q.dura, mal: true, visual: 'alma', fonte: 'procissao', avisou: B.chefe.aviso, segue: q.dura, vira: q.vira }); } };
  },
  brasa(m, e) { corrida(m, e, 1, true); },
  raspao(m, e) { corrida(m, e, e.bravo ? 3 : 2, false); },
  buscape(m, e) {
    const n = 2 + Math.min(3, e.nivel.buscape || 1), a = mira(m, e), q = B.chefe.foguete;
    const angs = Array.from({ length: n }, (_, i) => a + (i - (n - 1) / 2) * 0.36);
    for (const g of angs) linhaCurta(m, e, g, 210, 14, 'foguete');
    e.fase = { t: B.chefe.aviso, fim: 0.3, faz: () => { for (const g of angs) tiro(m, e, g, q.vel, q.raio, 'foguete', 'buscape'); } };
  },
  redemoinho(m, e) {
    const q = B.chefe.redemoinho, p = prever(m, 0.3);
    novoAviso(m, { forma: 'circulo', x: p.x, y: p.y, r: q.raio, t: q.aviso, dono: e.id, fonte: 'redemoinho', visual: 'vento', puxa: q.puxa });
    e.fase = { t: q.aviso, fim: 0.3 };
  },
  amolado(m, e) {
    const q = B.chefe.corte, a = mira(m, e);
    e.ang = a;
    const f = ateBorda(e.x, e.y, a);
    novoAviso(m, { forma: 'faixa', x: e.x, y: e.y, x2: f.x, y2: f.y, larg: q.larg, t: q.aviso, dono: e.id, fonte: 'amolado', visual: 'corte' });
    e.fase = { t: q.aviso, fim: 0.35, faz: () => { evento(m, 'corte', { x: e.x, y: e.y, x2: f.x, y2: f.y, larg: q.larg, fonte: 'chefe' }); } };
  },
  chapeu(m, e) {
    const q = B.chefe.chapeu, a = mira(m, e);
    linhaCurta(m, e, a, 260, 30, 'chapeu');
    e.fase = {
      t: B.chefe.aviso, fim: 0.7,
      faz: () => novoTiro(m, { x: e.x, y: e.y, vx: Math.cos(a) * q.vel, vy: Math.sin(a) * q.vel, r: q.raio, vida: q.dura, mal: true, visual: 'chapeu', fonte: 'chapeu', avisou: B.chefe.aviso, voltaPara: e, freio: q.vel / (q.dura / 2) }),
    };
  },
  terco(m, e) {
    const q = B.chefe.contas, n = q.quantas[Math.min(2, (e.nivel.terco || 1) - 1)], a0 = m.sorte.entre(0, 1);
    const angs = Array.from({ length: n }, (_, i) => a0 + (i / n) * Math.PI * 2);
    for (const g of angs) linhaCurta(m, e, g, 74, 10, 'conta');
    e.fase = { t: B.chefe.aviso, fim: 0.3, faz: () => { for (const g of angs) tiro(m, e, g, q.vel, q.raio, 'conta', 'terco'); } };
  },
  sino(m, e) {
    const q = B.chefe.sino;
    novoAviso(m, { forma: 'circulo', x: e.x, y: e.y, r: q.raio, t: q.aviso, dono: e.id, fonte: 'sino', visual: 'sino' });
    e.fase = {
      t: q.aviso, fim: 0.3,
      faz: () => {
        evento(m, 'sinoChefe', { x: e.x, y: e.y, r: q.raio });
        if ((e.nivel.sino || 1) < 2) return;
        novoAviso(m, { forma: 'anel', x: e.x, y: e.y, r1: q.raio, r: q.fora, t: q.aviso, dono: e.id, fonte: 'sino', visual: 'sino' });
        e.fase = { t: q.aviso, fim: 0.3, faz: () => evento(m, 'sinoChefe', { x: e.x, y: e.y, r: q.fora }) };
      },
    };
  },
  boitata(m, e) {
    const q = B.chefe.cobra;
    novoAviso(m, { forma: 'circulo', x: e.x, y: e.y, r: 34, t: q.aviso, dono: e.id, fonte: 'boitata', visual: 'pavio' });
    e.fase = { t: q.aviso, fim: 0.4, faz: () => { m.cobras.push({ x: e.x, y: e.y, ang: angulo(e, m.heroi), t: q.dura, rastro: 0, gomos: [] }); } };
  },
  cortavento(m, e) {
    const q = B.chefe.vento, h = m.heroi, a = m.sorte.entre(0, Math.PI);
    for (const v of [0, 1]) {
      const ang = a + v * Math.PI / 2, f = ateBorda(h.x, h.y, ang), g = ateBorda(h.x, h.y, ang + Math.PI);
      novoAviso(m, { forma: 'faixa', x: g.x, y: g.y, x2: f.x, y2: f.y, larg: q.larg, t: q.aviso, dono: e.id, fonte: 'cortavento', visual: 'corte' });
      setar(e, g, f);
    }
    const cortes = e.cortes.splice(0);
    e.fase = { t: q.aviso, fim: 0.35, faz: () => { for (const [g, f] of cortes) evento(m, 'corte', { x: g.x, y: g.y, x2: f.x, y2: f.y, larg: q.larg, fonte: 'chefe' }); } };
  },
};

/** @param {Mundo} m @param {Inimigo} e @param {number} i @param {number} total */
function anelar(m, e, i, total) {
  const q = B.chefe.onda;
  if (!i) novoAviso(m, { forma: 'circulo', x: e.x, y: e.y, r: q.aneis[0], t: q.batida, dono: e.id, fonte: 'onda', visual: 'sino' });
  else novoAviso(m, { forma: 'anel', x: e.x, y: e.y, r1: q.aneis[i - 1], r: q.aneis[i], t: q.batida, dono: e.id, fonte: 'onda', visual: 'sino' });
  e.fase = { t: q.batida, fim: i < total - 1 ? 0.02 : 0.3, faz: () => evento(m, 'ondaChefe', { x: e.x, y: e.y, r: q.aneis[i], n: i }), depois: i < total - 1 ? () => anelar(m, e, i + 1, total) : null };
}

/** @param {Mundo} m @param {Inimigo} e @param {number} a @param {number} i */
function ramos(m, e, a, i) {
  const q = B.chefe.ervas, ultima = i >= (e.bravo ? 2 : 1), t = q.avisos[Math.min(i, 1)];
  const ps = [0, 1, 2].map((k) => ({ x: e.x + Math.cos(a + k * 2.094) * q.longe, y: e.y + Math.sin(a + k * 2.094) * q.longe }));
  for (const p of ps) novoAviso(m, { forma: 'circulo', ...p, r: q.raio, t, dono: e.id, fonte: 'ervas', visual: 'erva' });
  e.fase = { t, fim: ultima ? 0.3 : 0.02, faz: () => evento(m, 'ervasChefe', { x: e.x, y: e.y, em: ps, r: q.raio }), depois: ultima ? null : () => ramos(m, e, a + 1.047, i + 1) };
}

/** Pólvora em linha: estoura um monte depois do outro. @param {Mundo} m @param {Inimigo} e @param {number} a */
function rastilho(m, e, a) {
  const q = B.chefe.polvora;
  for (let i = 0; i < q.passos; i++) {
    const d = 46 + i * q.vao, p = { x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d };
    if (p.x < 8 || p.y < 8 || p.x > B.arena.l - 8 || p.y > B.arena.a - 8) continue;
    novoAviso(m, { forma: 'circulo', ...p, r: q.raio, t: q.primeiro + i * q.cada, dono: e.id, fonte: 'polvora', visual: 'pavio' });
  }
  e.fase = { t: q.primeiro + (q.passos - 1) * q.cada, fim: 0.3 };
}

/** A linha da pipa varre um lado e volta pelo outro. @param {Mundo} m @param {Inimigo} e @param {number} lado @param {number} i @param {number} vezes @param {string} fonte */
function linhada(m, e, lado, i, vezes, fonte) {
  const q = B.chefe.pipa, a = mira(m, e) + lado * q.lado, t = q.avisos[Math.min(i, 1)];
  e.ang = a;
  novoAviso(m, { forma: 'arco', x: e.x, y: e.y, r: q.raio, ang: a, abre: q.abre, t, dono: e.id, fonte, visual: 'talho' });
  e.fase = { t, fim: i < vezes - 1 ? 0.04 : 0.3, faz: () => evento(m, 'linhada', { x: e.x, y: e.y, ang: a, abre: q.abre, r: q.raio, lado }), depois: i < vezes - 1 ? () => linhada(m, e, -lado, i + 1, vezes, fonte) : null };
}

/** Facão largo; bravo, emenda um segundo golpe. @param {Mundo} m @param {Inimigo} e @param {number} aviso @param {boolean} emenda */
function talho(m, e, aviso, emenda) {
  const q = B.chefe.talho, a = mira(m, e);
  e.ang = a;
  novoAviso(m, { forma: 'arco', x: e.x, y: e.y, r: q.raio, ang: a, abre: q.abertura, t: aviso, dono: e.id, fonte: 'talho', visual: 'talho' });
  e.fase = {
    t: aviso, fim: emenda ? 0.05 : 0.3,
    faz: () => evento(m, 'talho', { x: e.x, y: e.y, ang: a, r: q.raio }),
    depois: emenda ? () => talho(m, e, q.segundo, false) : null,
  };
}

/** O laço de Damião cai onde a pessoa vai estar. @param {Mundo} m @param {Inimigo} e @param {number} aviso @param {boolean} emenda */
function lacada(m, e, aviso, emenda) {
  const q = B.chefe.lacada, p = prever(m, q.antecipa);
  e.ang = Math.atan2(p.y - e.y, p.x - e.x);
  novoAviso(m, { forma: 'circulo', x: p.x, y: p.y, r: q.raio, t: aviso, dono: e.id, fonte: 'lacada', visual: 'laco' });
  e.fase = {
    t: aviso, fim: emenda ? 0.05 : 0.3,
    faz: () => evento(m, 'lacou', { x: e.x, y: e.y, x2: p.x, y2: p.y, r: q.raio, mal: true }),
    depois: emenda ? () => lacada(m, e, q.segundo, false) : null,
  };
}

/** @param {Inimigo} e @param {any} g @param {any} f */
function setar(e, g, f) { (e.cortes = e.cortes || []).push([g, f]); }

/** @param {Mundo} m @param {Inimigo} e @param {number} ang @param {number} comp @param {number} larg @param {string} visual */
function linhaCurta(m, e, ang, comp, larg, visual) {
  novoAviso(m, { forma: 'faixa', x: e.x, y: e.y, x2: e.x + Math.cos(ang) * comp, y2: e.y + Math.sin(ang) * comp, larg, t: B.chefe.aviso, dano: false, dono: e.id, fonte: visual, visual: 'seta' });
}

/** @param {Mundo} m @param {Inimigo} e @param {number} ang @param {number} vel @param {number} r @param {string} visual @param {string} fonte */
function tiro(m, e, ang, vel, r, visual, fonte) {
  novoTiro(m, { x: e.x, y: e.y, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, r, mal: true, visual, fonte, avisou: B.chefe.aviso, vida: 3 });
}

/** Risca a linha, corre por ela e talvez repita. @param {Mundo} m @param {Inimigo} e @param {number} vezes @param {boolean} fogo */
function corrida(m, e, vezes, fogo) {
  const q = B.chefe.corrida, a = mira(m, e);
  e.ang = a;
  const lim = ateBorda(e.x, e.y, a, e.r + 4);
  const comp = Math.min(Math.hypot(lim.x - e.x, lim.y - e.y), dist(e, m.heroi) + 130);
  const f = { x: e.x + Math.cos(a) * comp, y: e.y + Math.sin(a) * comp };
  const de = { x: e.x, y: e.y };
  novoAviso(m, { forma: 'faixa', x: e.x, y: e.y, x2: f.x, y2: f.y, larg: q.larg, t: B.chefe.aviso, dano: false, dono: e.id, fonte: fogo ? 'brasa' : 'raspao', visual: 'linha' });
  e.fase = {
    t: B.chefe.aviso, fim: comp / q.vel + 0.12,
    faz: () => { e.corre = { ang: a, falta: comp, rastro: 0, fogo, perto: 999, raspou: false, de }; evento(m, 'dispara', { x: e.x, y: e.y }); },
    depois: vezes > 1 ? () => corrida(m, e, vezes - 1, fogo) : null,
  };
}

/** @param {Mundo} m @param {Inimigo} e @param {number} dt */
export function passoChefe(m, e, dt) {
  const c = B.chefe, h = m.heroi;
  e.dor = Math.max(0, e.dor - dt);
  e.anda = false;
  if (e.morto) return;
  if (e.est !== 'corre') e.olha = h.x > e.x ? 1 : -1;

  if (e.est === 'entra') {
    e.t -= dt;
    e.y = Math.min(235, e.y + 62 * dt); e.anda = true;
    if (e.t <= 0) { e.est = 'passeia'; e.t = 0.6; montarFila(m, e); }
    return;
  }
  if (!e.bravo && e.vida < e.vidaTotal * c.bravo) { e.bravo = true; evento(m, 'bravo', { x: e.x, y: e.y }); }
  // chama assombrações para a roda (é o que mantém o Sino e as brasas úteis na luta)
  if (e.chamou < c.chama.length && e.vida < e.vidaTotal * c.chama[e.chamou]) {
    e.chamou++;
    for (let i = 0; i < c.chamados; i++) m.nascer('corpo', false);
  }

  if (e.corre) {
    const r = e.corre, q = c.corrida, p = Math.min(r.falta, q.vel * dt);
    e.x += Math.cos(r.ang) * p; e.y += Math.sin(r.ang) * p;
    r.falta -= p; r.rastro += p; e.anda = true;
    if (r.fogo && r.rastro > 24) { r.rastro = 0; novoFogo(m, e.x, e.y, q.fogo, true, { fonte: 'brasa', avisou: c.aviso }); }
    const d = dist(e, h);
    if (d < e.r + h.r - 2) { ferirHeroi(m, 'corrida', c.aviso, r.de); r.raspou = true; }
    if (d > r.perto && !r.raspou && r.perto < e.r + h.r + B.poderes.raspao.margem) { r.raspou = true; raspou(m, e); }
    r.perto = Math.min(r.perto, d);
    if (r.falta <= 0) e.corre = null;
  }

  if (e.est === 'golpe') {
    const f = e.fase;
    if (f.t > 0) {
      f.t -= dt / folgaDe(m); // no mesmo passo dos avisos dele
      if (f.t <= 0 && f.faz) f.faz();
      return;
    }
    f.fim -= dt;
    if (f.fim > 0) return;
    if (f.depois) { f.depois(); return; }
    e.fase = null; e.golpe = '';
    if (e.fraqueza === 'perto' && e.ultimo === e.basico && e.fila.length > 0) {
      // ponto fraco de quem luta colado: perde o equilíbrio depois do facão
      abrir(m, e, c.fraqueza.perto, false);
      return;
    }
    proximo(e);
    return;
  }

  if (e.est === 'brecha') {
    e.t -= dt;
    if (e.t <= 0) {
      e.aberto = false; e.est = 'passeia'; e.t = c.passeio[e.bravo ? 1 : 0];
      if (!e.fila.length) montarFila(m, e);
      evento(m, 'fecha', { x: e.x, y: e.y });
    }
    return;
  }

  if (e.est === 'foge') {
    // hábito de fuga: corre sempre para o mesmo lado antes de cansar
    e.t -= dt;
    const a = Math.atan2(e.y > h.y ? 0.35 : -0.35, e.lado >= 0 ? 1 : -1);
    // nunca foge para fora da tela: a brecha tem de ser vista
    if (Math.abs(e.x + Math.cos(a) * 9 - h.x) < Math.max(c.fogeAte, Math.abs(e.x - h.x))) { e.x += Math.cos(a) * c.vel * 1.7 * dt; e.y += Math.sin(a) * c.vel * 1.7 * dt; }
    e.anda = true;
    prender(e, e.r + 2);
    const naFrente = (h.x - e.x) * (e.lado >= 0 ? 1 : -1) > 0 && dist(e, h) < c.fraqueza.ladoDist;
    if (e.fraqueza === 'lado' && naFrente) { evento(m, 'tropeca', { x: e.x, y: e.y }); abrir(m, e, c.brecha * c.fraqueza.lado, true); return; }
    if (e.t <= 0) abrir(m, e, c.brecha + (e.fraqueza === 'parado' ? c.fraqueza.parado : 0), true);
    return;
  }

  // passeia: procura a distância em que a pessoa gostava de lutar
  e.t -= dt;
  const g = e.fila[e.fila.length - 1] || e.basico;
  const quer = CHEGA[g] ? Math.min(CHEGA[g], e.prefere) : e.prefere;
  const d = dist(e, h), a = angulo(e, h);
  const v = c.vel * (e.bravo ? 1.2 : 1) * (e.t < 0 ? 1.7 : 1);
  const naBorda = e.x < c.fraqueza.borda || e.y < c.fraqueza.borda || e.x > B.arena.l - c.fraqueza.borda || e.y > B.arena.a - c.fraqueza.borda;
  if (e.fraqueza === 'longe' && naBorda && d < 95 && !e.tropecou) { e.tropecou = true; /* uma vez por sequência: encurralado, ele também ataca */ evento(m, 'tropeca', { x: e.x, y: e.y }); abrir(m, e, c.brecha, false); return; }
  let ax = 0, ay = 0;
  if (d > quer + 12) { ax += Math.cos(a); ay += Math.sin(a); }
  else if (d < quer - 20) { ax -= Math.cos(a); ay -= Math.sin(a); }
  const giro = e.lado >= 0 ? 1 : -1;
  ax += Math.cos(a + giro * Math.PI / 2) * 0.7; ay += Math.sin(a + giro * Math.PI / 2) * 0.7;
  const q = Math.hypot(ax, ay) || 1;
  e.x += (ax / q) * v * dt; e.y += (ay / q) * v * dt;
  e.anda = true;
  prender(e, e.r + 2);
  const pronto = Math.abs(h.x - e.x) < B.campo.x && Math.abs(h.y - e.y) < B.campo.y && d < (CHEGA[g] || 999) + 25;
  if (e.t <= 0 && pronto) {
    e.fila.pop();
    e.ultimo = g; e.golpe = g; e.est = 'golpe';
    GOLPES[g](m, e);
  }
}

/** @param {Inimigo} e */
function proximo(e) {
  if (e.fila.length) { e.est = 'passeia'; e.t = c2(e); return; }
  e.est = 'foge'; e.t = 0.55;
}
/** @param {Inimigo} e */
const c2 = (e) => B.chefe.passeio[e.bravo ? 1 : 0] * 0.6;

/** Abre a guarda. @param {Mundo} m @param {Inimigo} e @param {number} t @param {boolean} fimDeSequencia */
function abrir(m, e, t, fimDeSequencia) {
  e.est = 'brecha'; e.t = t; e.aberto = true; e.fase = null; e.corre = null;
  if (fimDeSequencia) e.fila.length = 0;
  evento(m, 'brecha', { x: e.x, y: e.y, t });
}
