// @ts-check
// Os poderes nascem do jeito de andar.
import { B } from './balanco.js';
import { dist, difAng, distSegmento, ateBorda, area, dentro, prender } from './conta.js';
import { atordoar, evento, ferirInimigo, ferirAosPoucos, ferirEmVolta, novoFogo, novoTiro, vulneravel } from './acoes.js';

/** @typedef {import('./acoes.js').Mundo} Mundo */

/** Nome, família e texto de cada poder. "mais" descreve os níveis 2 e 3. */
export const PODERES = /** @type {const} */ ({
  brasa: { nome: 'Rastro de Brasa', familia: 'fogo', texto: 'Andar deixa fogo no chão.', mais: 'O fogo dura e queima mais.' },
  buscape: { nome: 'Busca-pé', familia: 'fogo', texto: 'Virar de repente solta um foguete para trás.', mais: 'Solta mais um foguete.' },
  redemoinho: { nome: 'Redemoinho', familia: 'vento', texto: 'Andar em roda levanta um vento que puxa todos.', mais: 'O vento puxa de mais longe.' },
  raspao: { nome: 'Raspão', familia: 'vento', texto: 'Escapar por um triz solta um corte.', mais: 'O corte vai mais longe.' },
  amolado: { nome: 'Facão Amolado', familia: 'ferro', texto: 'Correr sem parar prepara um golpe enorme.', mais: 'Prepara mais depressa.' },
  chapeu: { nome: 'Chapéu de Couro', familia: 'ferro', texto: 'Segura um golpe e voa longe. Vá buscar.', mais: 'Voa com mais força e volta antes.' },
  terco: { nome: 'Terço', familia: 'reza', texto: 'Contas giram abertas enquanto você anda.', mais: 'Mais contas girando.' },
  sino: { nome: 'Sino', familia: 'reza', texto: 'A cada 8 derrubados, a badalada atordoa.', mais: 'Toca mais vezes e mais longe.' },
  balao: { nome: 'Balão de São João', familia: 'fogo', texto: 'Andar reto solta um balão que estoura à frente.', mais: 'Solta mais um balão.' },
  laco: { nome: 'Laço', familia: 'vento', texto: 'Fechar uma volta amarra quem ficou dentro.', mais: 'Amarra por mais tempo e aperta mais.' },
  espinho: { nome: 'Espinho de Mandacaru', familia: 'ferro', texto: 'Correr e parar de vez faz brotar espinhos.', mais: 'Os espinhos vão mais longe.' },
  vela: { nome: 'Vela', familia: 'reza', texto: 'Parar um instante acende uma vela que queima e segura.', mais: 'Mais uma vela acesa.' },
  polvora: { nome: 'Pólvora', familia: 'fogo', texto: 'Quem cai deixa pólvora. Passe por cima e tudo estoura.', mais: 'O estouro fica maior.' },
  pipa: { nome: 'Pipa', familia: 'vento', texto: 'Voa presa atrás de você. A linha esticada corta.', mais: 'A linha fica mais comprida.' },
  punhais: { nome: 'Punhais', familia: 'ferro', texto: 'Passar no meio de dois inimigos fere os dois.', mais: 'Mais um par de punhais por vez.' },
  fita: { nome: 'Fita Benta', familia: 'reza', texto: 'Passar rente amarra uma fita. Quando um cai, todos sentem.', mais: 'Amarra mais gente de uma vez.' },
});

export const FAMILIAS = {
  fogo: { nome: 'Fogo', bonus: 'Quem cai vira brasa.' },
  vento: { nome: 'Vento', bonus: 'Os seus golpes jogam longe.' },
  ferro: { nome: 'Ferro', bonus: 'Todo terceiro golpe dá a volta inteira.' },
  reza: { nome: 'Reza', bonus: 'Levar um golpe atordoa quem está perto.' },
};

export const FUSOES = {
  boitata: { nome: 'Boitatá', de: ['brasa', 'redemoinho'], texto: 'Uma cobra de fogo percorre o seu caminho.' },
  cortavento: { nome: 'Corta-Vento', de: ['raspao', 'amolado'], texto: 'Escapar por um triz corta a tela toda.' },
  curral: { nome: 'Curral', de: ['laco', 'espinho'], texto: 'A volta fechada vira cerca e fura quem ficou dentro.' },
  procissao: { nome: 'Procissão', de: ['vela', 'sino'], texto: 'Almas aliadas seguem você e atacam.' },
  saojoao: { nome: 'São João', de: ['polvora', 'buscape'], texto: 'Cada estouro de pólvora solta um foguete.' },
  rabiola: { nome: 'Rabiola', de: ['pipa', 'fita'], texto: 'A linha da pipa amarra fitas em quem ela corta.' },
};

/** @typedef {{id:string, nivel:number}} Poder */

/** @param {Poder[]} lista @param {string[]} [fechados] fusões que esta pessoa ainda não abriu */
export function resumir(lista, fechados = []) {
  /** @type {Record<string, number>} */
  const nivel = {};
  /** @type {Record<string, number>} */
  const soma = { fogo: 0, vento: 0, ferro: 0, reza: 0 };
  for (const p of lista) {
    nivel[p.id] = p.nivel;
    soma[/** @type {any} */ (PODERES)[p.id].familia] += p.nivel;
  }
  /** @type {Record<string, boolean>} */
  const bonus = {};
  /** @type {Record<string, boolean>} */
  const fusao = {};
  for (const f in soma) bonus[f] = soma[f] >= B.familia.quantos;
  for (const [id, f] of Object.entries(FUSOES)) fusao[id] = !fechados.includes(id) && f.de.every((d) => nivel[d]);
  return { nivel, bonus, fusao, soma };
}

/** Devolve a lista com o poder somado. @param {Poder[]} lista @param {string} id @param {number} [niveis] @returns {Poder[]} */
export function somarPoder(lista, id, niveis = 1) {
  const c = lista.map((p) => ({ ...p }));
  const p = c.find((q) => q.id === id);
  if (p) p.nivel = Math.min(B.nivelMaximo, p.nivel + niveis);
  else c.push({ id, nivel: Math.min(B.nivelMaximo, niveis) });
  return c;
}

/** Corte reto que atravessa todos. @param {Mundo} m @param {number} x @param {number} y @param {number} x2 @param {number} y2 @param {number} larg @param {number} dano @param {string} fonte */
function cortar(m, x, y, x2, y2, larg, dano, fonte) {
  evento(m, 'corte', { x, y, x2, y2, larg, fonte });
  const ang = Math.atan2(y2 - y, x2 - x);
  for (const e of m.inimigos) {
    if (vulneravel(e) && distSegmento(e.x, e.y, x, y, x2, y2) < larg / 2 + e.r) ferirInimigo(m, e, dano, { fonte, ang, forca: 160 });
  }
}

/** O caminho cruzou com ele mesmo? Quem ficou dentro é amarrado. @param {Mundo} m */
function fecharVolta(m) {
  const h = m.heroi, q = B.poderes.laco, i = h.nivel.laco - 1, l = h.trilha, fim = l.length - 1;
  if (m.tempo < h.esperaLaco) return;
  for (let k = Math.max(0, h.voltaDe - h.trilhaBase); k <= fim - q.minimo; k++) {
    if (Math.hypot(l[k].x - h.x, l[k].y - h.y) > q.pega) continue;
    const volta = l.slice(k).map((/** @type {any} */ p) => ({ x: p.x, y: p.y }));
    if (area(volta) < q.area) return;
    h.voltaDe = h.trilhaBase + fim; h.esperaLaco = m.tempo + q.espera;
    let x = 0, y = 0;
    for (const p of volta) { x += p.x / volta.length; y += p.y / volta.length; }
    const presos = new Set();
    for (const e of m.inimigos.slice()) {
      if (!vulneravel(e) || !dentro(e, volta)) continue;
      presos.add(e.id);
      atordoar(m, e, q.tonto[i]);
      ferirInimigo(m, e, q.dano[i], { fonte: 'laco', ang: Math.atan2(y - e.y, x - e.x), forca: 170 });
    }
    m.feitos.volta = Math.max(m.feitos.volta, presos.size);
    evento(m, 'volta', { x, y, pontos: volta, presos: presos.size });
    if (h.fusao.curral) m.currais.push({ x, y, pontos: volta, presos, t: B.poderes.curral.dura, total: B.poderes.curral.dura });
    return;
  }
}

/** Almas que seguem o caminho do herói e investem em quem chega perto. @param {Mundo} m @param {number} dt */
function procissao(m, dt) {
  const h = m.heroi, q = B.poderes.procissao;
  if (!h.fusao.procissao) { h.almas.length = 0; return; }
  while (h.almas.length < q.almas) h.almas.push({ x: h.x, y: h.y, est: 'segue', t: h.almas.length * 0.25, olha: 1, alvo: 0 });
  h.almas.forEach((/** @type {any} */ a, /** @type {number} */ i) => {
    a.t -= dt;
    const l = h.trilha, casa = l[Math.max(0, l.length - 1 - (i + 1) * q.vao)] || h;
    let alvo = casa, v = 210;
    if (a.est === 'vai') {
      const e = m.inimigos.find((/** @type {any} */ o) => o.id === a.alvo);
      if (!e || !vulneravel(e) || a.t <= 0) { a.est = 'segue'; a.t = q.descanso; } else {
        alvo = e; v = q.vel;
        if (dist(a, e) < e.r + 8) { ferirInimigo(m, e, q.dano, { fonte: 'procissao', ang: Math.atan2(e.y - a.y, e.x - a.x), forca: 90 }); a.est = 'segue'; a.t = q.descanso; }
      }
    } else if (a.t <= 0) {
      let d = q.alcance;
      for (const e of m.inimigos) if (vulneravel(e) && dist(e, h) < d) { d = dist(e, h); a.alvo = e.id; a.est = 'vai'; }
      a.t = a.est === 'vai' ? 0.8 : 0.15;
    }
    const d = dist(a, alvo);
    if (d > 2) { const p = Math.min(d, v * dt); a.olha = alvo.x > a.x ? 1 : -1; a.x += (alvo.x - a.x) / d * p; a.y += (alvo.y - a.y) / d * p; }
  });
}

/** A pipa é arrastada pela linha e balança nas curvas. @param {Mundo} m @param {number} dt */
function empinar(m, dt) {
  const h = m.heroi, q = B.poderes.pipa, nv = h.nivel.pipa;
  if (!nv) { h.pipa = null; return; }
  const p = h.pipa || (h.pipa = { x: h.x, y: h.y + 20, vx: 0, vy: 0, tensa: false }), L = q.linha[nv - 1];
  const ax = p.x, ay = p.y;
  p.vx *= q.solta; p.vy *= q.solta;
  p.x += p.vx * dt; p.y += p.vy * dt;
  const d = Math.max(0.01, dist(p, h));
  if (d > L) { p.x = h.x + (p.x - h.x) / d * L; p.y = h.y + (p.y - h.y) / d * L; }
  p.vx = (p.x - ax) / dt; p.vy = (p.y - ay) / dt;
  p.tensa = d > L * q.estica && Math.hypot(p.vx, p.vy) > 40;
  if (!p.tensa) return;
  for (const e of m.inimigos) {
    const corpo = dist(p, e) < q.corpo + e.r;
    if (!corpo && distSegmento(e.x, e.y, h.x, h.y, p.x, p.y) > q.larg / 2 + e.r) continue;
    if (h.fusao.rabiola && vulneravel(e)) amarrar(m, e);
    ferirAosPoucos(m, e, q.dano[nv - 1] * (corpo ? q.danoCorpo : 1) * (h.fusao.rabiola ? B.poderes.rabiola.dano : 1), 'pipa', q.ritmo, 70);
  }
}

/** @param {Mundo} m @param {any} e */
function amarrar(m, e) {
  if (e.fita || m.inimigos.filter((/** @type {any} */ o) => o.fita).length >= B.poderes.fita.quantas[(m.heroi.nivel.fita || 1) - 1]) return;
  e.fita = true;
  evento(m, 'amarra', { x: e.x, y: e.y });
}

/** Passou pelo meio de dois? Um punhal para cada. @param {Mundo} m */
function apunhalar(m) {
  const h = m.heroi, q = B.poderes.punhais, x0 = h.antes.x, y0 = h.antes.y;
  if (m.tempo < h.esperaPunhais) return;
  const l = m.inimigos.filter((/** @type {any} */ e) => vulneravel(e) && dist(e, h) < q.perto + e.r && (e.imune.punhais || 0) < m.tempo);
  /** @type {{a:any, b:any, d:number}[]} */
  const pares = [];
  for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) {
    const a = l[i], b = l[k], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > q.vao || d < 8) continue;
    const antes = dx * (y0 - a.y) - dy * (x0 - a.x), agora = dx * (h.y - a.y) - dy * (h.x - a.x);
    if (antes * agora > 0 || antes === agora) continue;
    const t = ((h.x - a.x) * dx + (h.y - a.y) * dy) / (d * d);
    if (t > 0.08 && t < 0.92) pares.push({ a, b, d });
  }
  if (!pares.length) return;
  pares.sort((a, b) => a.d - b.d);
  const usados = new Set();
  let n = q.pares[h.nivel.punhais - 1];
  for (const { a, b } of pares) {
    if (!n) break;
    if (usados.has(a) || usados.has(b)) continue;
    usados.add(a).add(b); n--;
    evento(m, 'punhais', { x: h.x, y: h.y, a: { x: a.x, y: a.y }, b: { x: b.x, y: b.y } });
    for (const e of [a, b]) { e.imune.punhais = m.tempo + q.descanso; ferirInimigo(m, e, q.dano[h.nivel.punhais - 1], { fonte: 'punhais', ang: Math.atan2(e.y - h.y, e.x - h.x), forca: 120 }); }
  }
  h.esperaPunhais = m.tempo + q.espera;
}

/** Montinhos de pólvora: pisar ou encostar fogo acende, e um acende o outro. @param {Mundo} m @param {number} dt */
function estourar(m, dt) {
  const h = m.heroi, q = B.poderes.polvora, i = (h.nivel.polvora || 1) - 1;
  for (const p of m.polvoras) {
    p.t -= dt; p.idade += dt;
    if (p.pavio === null) {
      if (p.idade > q.firma && (dist(p, h) < q.pega || m.fogos.some((/** @type {any} */ f) => !f.mal && Math.hypot(f.x - p.x, f.y - p.y) < 18))) p.pavio = q.pavio;
      continue;
    }
    p.pavio -= dt;
    if (p.pavio > 0) continue;
    p.t = 0;
    evento(m, 'estouro', { x: p.x, y: p.y, r: q.raio[i], polvora: true });
    for (const o of m.polvoras) if (o !== p && o.t > 0 && o.pavio === null && dist(o, p) < q.raio[i] * q.alcanca) o.pavio = q.pavio;
    ferirEmVolta(m, p.x, p.y, q.raio[i], q.dano[i], { fonte: 'polvora', forca: 150 });
    if (h.fusao.saojoao) {
      let a = m.sorte.entre(0, Math.PI * 2), d = 230;
      for (const e of m.inimigos) if (vulneravel(e) && dist(e, p) < d) { d = dist(e, p); a = Math.atan2(e.y - p.y, e.x - p.x); }
      novoTiro(m, { x: p.x, y: p.y, vx: Math.cos(a) * B.poderes.saojoao.vel, vy: Math.sin(a) * B.poderes.saojoao.vel, r: 7, vida: 0.7, visual: 'foguete', dano: B.poderes.saojoao.dano, estouro: B.poderes.saojoao.raio, fonte: 'saojoao' });
    }
  }
  m.polvoras = m.polvoras.filter((/** @type {any} */ p) => p.t > 0);
}

/** @param {Mundo} m @param {number} dt */
export function passoPoderes(m, dt) {
  const h = m.heroi, nv = h.nivel, P = B.poderes;
  const andando = h.andando;

  // caminho recente, usado pelo Boitatá e pelo Redemoinho
  if (andando) {
    const u = h.trilha[h.trilha.length - 1];
    if (!u || Math.hypot(u.x - h.x, u.y - h.y) > 6) {
      h.trilha.push({ x: h.x, y: h.y });
      if (h.trilha.length > 95) { h.trilha.shift(); h.trilhaBase++; }
      if (nv.laco) fecharVolta(m);
    }
  }

  if (nv.brasa && andando) {
    h.brasa += B.heroi.vel * dt;
    if (h.brasa >= P.brasa.cada) {
      h.brasa = 0;
      novoFogo(m, h.x, h.y + 4, P.brasa.dura[nv.brasa - 1], false, { dano: P.brasa.dano[nv.brasa - 1] });
    }
  }

  // Busca-pé: compara a direção de agora com a de um instante atrás
  h.rumos.push(andando ? h.rumo : null);
  if (h.rumos.length > 11) h.rumos.shift();
  h.esperaBuscape -= dt;
  if (nv.buscape && andando && h.esperaBuscape <= 0) {
    const antes = h.rumos.find((/** @type {any} */ r) => r !== null);
    if (antes !== undefined && Math.abs(difAng(h.rumo, antes)) > P.buscape.giro) {
      h.esperaBuscape = P.buscape.espera;
      h.rumos.length = 0;
      const n = P.buscape.quantos[nv.buscape - 1];
      for (let i = 0; i < n; i++) {
        const a = antes + (i - (n - 1) / 2) * 0.42;
        novoTiro(m, { x: h.x, y: h.y, vx: Math.cos(a) * P.buscape.vel, vy: Math.sin(a) * P.buscape.vel, r: 7, vida: 0.75, visual: 'foguete', dano: P.buscape.dano[nv.buscape - 1], estouro: P.buscape.raio, fonte: 'buscape' });
      }
      evento(m, 'buscape', { x: h.x, y: h.y });
    }
  }

  // Redemoinho: soma as curvas para o mesmo lado
  h.esperaVento -= dt;
  if (andando && h.rumoAntes !== null) h.giro += difAng(h.rumo, h.rumoAntes);
  h.rumoAntes = andando ? h.rumo : null;
  h.giro *= Math.exp(-0.7 * dt);
  if (nv.redemoinho && h.esperaVento <= 0 && Math.abs(h.giro) > P.redemoinho.giro) {
    h.giro = 0;
    h.esperaVento = P.redemoinho.espera;
    const ult = h.trilha.slice(-24);
    let x = 0, y = 0;
    for (const p of ult) { x += p.x; y += p.y; }
    const i = nv.redemoinho - 1;
    m.ventos.push({ x: x / ult.length, y: y / ult.length, r: P.redemoinho.raio[i], t: P.redemoinho.dura[i], total: P.redemoinho.dura[i], dano: P.redemoinho.dano[i] });
    evento(m, 'vento', { x: x / ult.length, y: y / ult.length });
  }
  for (const v of m.ventos) {
    v.t -= dt;
    for (const e of m.inimigos) {
      const d = dist(v, e);
      if (d > v.r || !vulneravel(e)) continue;
      if (e.tipo !== 'chefe' && e.est !== 'dispara' && d > 6) {
        const f = P.redemoinho.puxa * (e.tipo === 'mula' ? 0.4 : 1) * dt / d;
        e.x += (v.x - e.x) * f; e.y += (v.y - e.y) * f;
      }
      ferirAosPoucos(m, e, v.dano, 'redemoinho', P.redemoinho.ritmo);
    }
  }
  m.ventos = m.ventos.filter((/** @type {any} */ v) => v.t > 0);

  // Raspão e Corta-Vento
  h.esperaRaspao -= dt;
  if (m.raspoes.length) {
    const r = m.raspoes[0];
    evento(m, 'raspou', { x: h.x, y: h.y });
    if (h.fusao.cortavento && h.esperaRaspao <= 0) {
      h.esperaRaspao = P.cortavento.espera;
      const a = andando ? h.rumo : Math.atan2(r.y - h.y, r.x - h.x);
      const f = ateBorda(h.x, h.y, a), g = ateBorda(h.x, h.y, a + Math.PI);
      cortar(m, g.x, g.y, f.x, f.y, P.cortavento.larg, P.cortavento.dano, 'cortavento');
    } else if (nv.raspao && h.esperaRaspao <= 0) {
      h.esperaRaspao = P.raspao.espera;
      const i = nv.raspao - 1;
      // mira no inimigo mais próximo; sem ninguém, segue o rumo
      let alvo = null, d = P.raspao.alcance[i];
      for (const e of m.inimigos) if (vulneravel(e) && dist(e, h) < d) { d = dist(e, h); alvo = e; }
      const a = alvo ? Math.atan2(alvo.y - h.y, alvo.x - h.x) : h.rumo;
      cortar(m, h.x, h.y, h.x + Math.cos(a) * P.raspao.alcance[i], h.y + Math.sin(a) * P.raspao.alcance[i], P.raspao.larg, P.raspao.dano[i], 'raspao');
    }
    m.raspoes.length = 0;
  }

  // Facão Amolado: carrega correndo, some ao parar
  if (nv.amolado) {
    const antes = h.carga;
    h.carga = andando ? Math.min(1, h.carga + dt / P.amolado.carga[nv.amolado - 1]) : Math.max(0, h.carga - dt * 3);
    if (h.carga >= 1 && antes < 1) evento(m, 'carregou', { x: h.x, y: h.y });
  }

  // Chapéu de Couro no chão
  if (nv.chapeu && h.chapeu.est === 'cabeca' && h.chapeu.t > 0) h.chapeu.t -= dt; // firmando na cabeça
  if (nv.chapeu && h.chapeu.est === 'chao') {
    h.chapeu.t -= dt;
    h.chapeu.idade += dt;
    if ((h.chapeu.idade > 0.4 && dist(h, h.chapeu) < 26) || h.chapeu.t <= 0) {
      h.chapeu.est = 'cabeca';
      h.chapeu.t = P.chapeu.firma[nv.chapeu - 1];
      evento(m, 'chapeuVolta', { x: h.x, y: h.y });
    }
  }

  // Terço
  if (nv.terco) {
    const alvo = andando ? P.terco.aberto : P.terco.fechado;
    h.roda += (alvo - h.roda) * Math.min(1, dt * 5);
    h.rodaAng += P.terco.gira * dt;
    const n = P.terco.contas[nv.terco - 1];
    for (let i = 0; i < n; i++) {
      const a = h.rodaAng + (i / n) * Math.PI * 2;
      const c = { x: h.x + Math.cos(a) * h.roda, y: h.y + Math.sin(a) * h.roda };
      for (const e of m.inimigos) {
        if (dist(c, e) < P.terco.raio + e.r) ferirAosPoucos(m, e, P.terco.dano[nv.terco - 1], 'terco', P.terco.ritmo, 90);
      }
    }
  }

  // Balão: andar reto por um tempo solta um que cai lá na frente
  if (nv.balao) {
    if (!andando || Math.abs(difAng(h.rumo, h.rumoReto)) > P.balao.folga) { h.rumoReto = h.rumo; h.reto = 0; }
    if (andando) h.reto += dt;
    if (h.reto >= P.balao.reto) {
      h.reto = 0;
      for (let i = 0; i < P.balao.quantos[nv.balao - 1]; i++) {
        const b = { x: h.x + Math.cos(h.rumo) * (P.balao.longe + i * P.balao.vao), y: h.y + Math.sin(h.rumo) * (P.balao.longe + i * P.balao.vao), deX: h.x, deY: h.y, t: P.balao.cai + i * 0.14, total: P.balao.cai + i * 0.14 };
        prender(b, 14); m.baloes.push(b);
      }
      evento(m, 'balao', { x: h.x, y: h.y });
    }
  }
  for (const b of m.baloes) {
    b.t -= dt;
    if (b.t > 0) continue;
    evento(m, 'estouro', { x: b.x, y: b.y, r: P.balao.raio });
    ferirEmVolta(m, b.x, b.y, P.balao.raio, P.balao.dano[(nv.balao || 1) - 1], { fonte: 'balao', forca: 170 });
  }
  if (m.baloes.length) m.baloes = m.baloes.filter((/** @type {any} */ b) => b.t > 0);

  // Espinho e Vela nascem da parada
  if (andando) { h.correu = Math.min(9, h.correu + dt); h.parou = 0; h.acendeu = false; } else {
    if (nv.espinho && h.correu >= P.espinho.corre) {
      const i = nv.espinho - 1;
      evento(m, 'espinhos', { x: h.x, y: h.y, r: P.espinho.raio[i] });
      ferirEmVolta(m, h.x, h.y, P.espinho.raio[i], P.espinho.dano[i], { fonte: 'espinho', forca: 150 });
    }
    h.correu = 0;
    h.parou += dt;
    if (nv.vela && !h.acendeu && h.parou >= P.vela.para) {
      h.acendeu = true;
      m.velas = m.velas.filter((/** @type {any} */ v) => dist(v, h) > 44).slice(-(P.vela.quantas[nv.vela - 1] - 1) || m.velas.length);
      const t = P.vela.dura[nv.vela - 1];
      m.velas.push({ x: h.x, y: h.y, t, total: t });
      evento(m, 'vela', { x: h.x, y: h.y });
    }
  }
  for (const v of m.velas) {
    v.t -= dt;
    for (const e of m.inimigos) {
      if (dist(v, e) > P.vela.raio + e.r * 0.5) continue;
      e.lento = 0.2;
      ferirAosPoucos(m, e, P.vela.dano[(nv.vela || 1) - 1], 'vela', P.vela.ritmo);
    }
  }
  if (m.velas.length) m.velas = m.velas.filter((/** @type {any} */ v) => v.t > 0);

  // Curral: ninguém sai da cerca
  for (const c of m.currais) {
    c.t -= dt;
    for (const e of m.inimigos) {
      if (!c.presos.has(e.id) || !vulneravel(e)) continue;
      if (!dentro(e, c.pontos)) { const a = Math.atan2(c.y - e.y, c.x - e.x); e.x += Math.cos(a) * 260 * dt; e.y += Math.sin(a) * 260 * dt; }
      ferirAosPoucos(m, e, P.curral.dano, 'curral', P.curral.ritmo);
    }
  }
  if (m.currais.length) m.currais = m.currais.filter((/** @type {any} */ c) => c.t > 0);

  procissao(m, dt);
  empinar(m, dt);
  if (nv.punhais && andando) apunhalar(m);
  if (nv.fita) for (const e of m.inimigos) if (vulneravel(e) && dist(e, h) < e.r + h.r + P.fita.toque) amarrar(m, e);
  if (m.polvoras.length) estourar(m, dt);
  h.antes.x = h.x; h.antes.y = h.y;

  // Quem caiu neste passo: Sino e bônus do Fogo
  if (m.mortes.length) {
    const mortes = m.mortes.splice(0);
    if (h.bonus.fogo) for (const q of mortes) novoFogo(m, q.x, q.y, B.familia.brasa, false, { dano: 6 });
    if (nv.polvora) {
      // quem cai pela própria pólvora não deixa outra: a corrente tem fim
      for (const q of mortes) if (q.fonte !== 'polvora' && q.fonte !== 'saojoao') m.polvoras.push({ x: q.x, y: q.y, t: P.polvora.dura[nv.polvora - 1], idade: 0, pavio: null });
      if (m.polvoras.length > P.polvora.maximo) m.polvoras.splice(0, m.polvoras.length - P.polvora.maximo);
    }
    for (const q of mortes) {
      if (!q.fita || !nv.fita) continue;
      const na = m.inimigos.filter((/** @type {any} */ e) => e.fita && vulneravel(e) && dist(e, q) < P.fita.alcance);
      if (na.length) evento(m, 'fita', { x: q.x, y: q.y, em: na.map((/** @type {any} */ e) => ({ x: e.x, y: e.y })) });
      for (const e of na) ferirInimigo(m, e, P.fita.dano[nv.fita - 1], { fonte: 'fita', ang: Math.atan2(q.y - e.y, q.x - e.x), forca: 60 });
    }
    if (nv.sino) {
      h.sino += mortes.length;
      const i = nv.sino - 1;
      if (h.sino >= P.sino.cada[i]) {
        h.sino = 0; m.feitos.sino++;
        evento(m, 'sino', { x: h.x, y: h.y, r: P.sino.raio[i] });
        ferirEmVolta(m, h.x, h.y, P.sino.raio[i], P.sino.dano[i], { fonte: 'sino', tonto: P.sino.tonto[i] });
      }
    }
  }

  // Boitatá: a cobra corre pela trilha, do começo até o herói, e recomeça
  if (h.fusao.boitata && h.trilha.length > 12) {
    const q = P.boitata;
    const c = h.cobra;
    c.s += (q.vel / 6) * dt;
    const fim = h.trilhaBase + h.trilha.length - 1;
    if (c.s < h.trilhaBase) c.s = h.trilhaBase;
    if (c.s > fim + q.gomos * 2.4) c.s = Math.max(h.trilhaBase, fim - 70);
    c.gomos.length = 0;
    for (let i = 0; i < q.gomos; i++) {
      const k = Math.floor(c.s - i * 2.4) - h.trilhaBase;
      if (k < 0 || k >= h.trilha.length) continue;
      const p = h.trilha[k];
      c.gomos.push({ x: p.x, y: p.y, i });
      for (const e of m.inimigos) if (dist(p, e) < q.raio + e.r) ferirAosPoucos(m, e, q.dano, 'boitata', q.ritmo);
    }
  }
}
