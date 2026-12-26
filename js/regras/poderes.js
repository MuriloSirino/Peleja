// @ts-check
// Os poderes nascem do jeito de andar.
import { B } from './balanco.js';
import { dist, difAng, distSegmento, ateBorda } from './conta.js';
import { evento, ferirInimigo, ferirAosPoucos, ferirEmVolta, novoFogo, novoTiro, vulneravel } from './acoes.js';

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
});

export const FAMILIAS = {
  fogo: { nome: 'Fogo', bonus: 'Quem cai vira brasa.' },
  vento: { nome: 'Vento', bonus: 'O facão empurra longe.' },
  ferro: { nome: 'Ferro', bonus: 'Todo terceiro golpe dá a volta inteira.' },
  reza: { nome: 'Reza', bonus: 'Levar um golpe atordoa quem está perto.' },
};

export const FUSOES = {
  boitata: { nome: 'Boitatá', de: ['brasa', 'redemoinho'], texto: 'Uma cobra de fogo percorre o seu caminho.' },
  cortavento: { nome: 'Corta-Vento', de: ['raspao', 'amolado'], texto: 'Escapar por um triz corta a tela toda.' },
};

/** @typedef {{id:string, nivel:number}} Poder */

/** @param {Poder[]} lista */
export function resumir(lista) {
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
  for (const [id, f] of Object.entries(FUSOES)) fusao[id] = f.de.every((d) => nivel[d]);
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

  // Quem caiu neste passo: Sino e bônus do Fogo
  if (m.mortes.length) {
    const mortes = m.mortes.splice(0);
    if (h.bonus.fogo) for (const q of mortes) novoFogo(m, q.x, q.y, B.familia.brasa, false, { dano: 6 });
    if (nv.sino) {
      h.sino += mortes.length;
      const i = nv.sino - 1;
      if (h.sino >= P.sino.cada[i]) {
        h.sino = 0;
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
