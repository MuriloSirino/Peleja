// @ts-check
// Ações que todas as partes das regras usam: criar coisas, ferir, avisar.
import { B } from './balanco.js';
import { dist, difAng, distSegmento, angulo, prender } from './conta.js';

/** @typedef {any} Mundo */
/** @typedef {any} Inimigo */

/** Conta ao desenho e ao som o que aconteceu. @param {Mundo} m @param {string} tipo @param {object} [dados] */
export function evento(m, tipo, dados) {
  m.eventos.push({ tipo, ...dados });
}

/** Quanto os avisos do chefe demoram a mais neste andar; a fama tira um pouco. @param {Mundo} m */
export const folgaDe = (m) => Math.max(1, B.chefe.folga[m.grau - 1] - B.fama.pressa * m.fama);

/** @param {Mundo} m @param {string} tipo @param {number} x @param {number} y @param {string} [enc] '' ou o tipo de encanto: fogo, dois, santo @returns {Inimigo} */
export function novoInimigo(m, tipo, x, y, enc = '') {
  const n = /** @type {any} */ (B)[tipo];
  const vida = ((n.vida || 10) + (enc ? B.encantado.vidaExtra : 0) + (enc === 'santo' ? B.santo.vida : 0)) * m.folego;
  const e = {
    id: ++m.proximoId, tipo, x, y, r: n.raio, vida, vidaTotal: vida,
    est: 'nasce', t: B.nascer, espera: m.sorte.entre(0.1, 0.8), tonto: 0, enc, ang: 0, olha: 1,
    kx: 0, ky: 0, ficha: false, levantou: false, lugar: m.sorte.entre(0, Math.PI * 2),
    imune: /** @type {Record<string, number>} */ ({}), morto: false, dor: 0, anda: false,
    alvo: { x, y }, lento: 0, rapido: 0, guardado: false, mini: false, fita: false, luz: 0, salto: 0,
  };
  m.inimigos.push(e);
  evento(m, 'nasce', { x, y, quem: tipo });
  return e;
}

/** Está ao alcance de golpes agora? @param {Inimigo} e */
export function vulneravel(e) {
  if (e.morto || e.est === 'nasce' || e.est === 'ossos' || e.est === 'entra') return false;
  if (e.tipo === 'carcara') return e.est === 'chao';
  if (e.tipo === 'cascavel') return e.est === 'fora';
  if (e.tipo === 'saci' && e.est === 'foge') return e.t > B.saci.arranca;
  if (e.tipo === 'curupira') return e.est === 'fora' || e.est === 'avisa';
  if (e.tipo === 'penada') return e.luz > 0 || e.est !== 'anda';
  return true;
}

/** Dentro da caixa em que um ataque pode começar? @param {Mundo} m @param {{x:number,y:number}} e */
export function noCampo(m, e) {
  return Math.abs(e.x - m.heroi.x) < B.campo.x && Math.abs(e.y - m.heroi.y) < B.campo.y;
}

/**
 * Fere um inimigo.
 * @param {Mundo} m @param {Inimigo} e @param {number} qtd
 * @param {{fonte?:string, ang?:number, forca?:number}} [op]
 */
export function ferirInimigo(m, e, qtd, op = {}) {
  if (!vulneravel(e)) return false;
  if (e.tipo === 'chefe') {
    const c = B.chefe;
    qtd = Math.min(qtd, c.danoMaximoPorGolpe) * (e.aberto ? c.brechaDano : c.defesa);
  } else if (e.tipo === 'mula' && e.est === 'tonta') qtd *= B.mula.danoTonta;
  else if (e.tipo === 'lobisomem' && e.est === 'cansa') qtd *= B.lobisomem.danoCansado;
  else if (e.tipo === 'mapinguari') {
    // couro duro pela frente; a barriga aberta é o ponto fraco
    const n = B.mapinguari;
    if (e.est === 'boca') qtd *= n.bocaDano;
    else if (Math.abs(difAng((op.ang ?? angulo(m.heroi, e)) + Math.PI, e.ang)) < n.leque) {
      qtd *= n.frente;
      if ((e.imune.som || 0) < m.tempo) { e.imune.som = m.tempo + 0.3; evento(m, 'couro', { x: e.x + Math.cos(e.ang) * 20, y: e.y + Math.sin(e.ang) * 12 - 24 }); }
    }
  }
  if (e.guardado) {
    qtd *= B.santo.passa;
    if ((e.imune.som || 0) < m.tempo) { e.imune.som = m.tempo + 0.3; evento(m, 'couro', { x: e.x, y: e.y - 26 }); }
  }
  e.vida -= qtd;
  e.dor = 0.16;
  const ang = op.ang ?? angulo(m.heroi, e);
  if (op.forca && e.tipo !== 'chefe' && e.est !== 'dispara') {
    const peso = e.tipo === 'mula' ? 0.35 : e.tipo === 'mapinguari' ? 0.08 : e.tipo === 'caipora' || e.tipo === 'cuca' ? 0.6 : e.tipo === 'lobisomem' || e.tipo === 'cabra' ? 0.45 : 1;
    e.kx = Math.cos(ang) * op.forca * peso;
    e.ky = Math.sin(ang) * op.forca * peso;
  }
  evento(m, 'acerto', { x: e.x, y: e.y, ang, forte: qtd >= 18, fonte: op.fonte, quem: e.tipo });
  if (e.vida <= 0) derrubar(m, e, ang, op.fonte);
  return true;
}

/** @param {Mundo} m @param {Inimigo} e @param {number} ang @param {string} [fonte] */
function derrubar(m, e, ang, fonte) {
  tirarAvisos(m, e.id);
  e.ficha = false;
  devolver(m, e);
  m.derrubados++;
  // quantos caem no mesmo instante, pelo mesmo golpe
  const f = m.feitos, u = f.grupo;
  if (u.t !== m.tempo || u.fonte !== fonte) { u.t = m.tempo; u.fonte = fonte; u.n = 0; }
  f.golpe = Math.max(f.golpe, ++u.n);
  if (fonte === 'encantado') f.encantado = Math.max(f.encantado, u.n);
  m.mortes.push({ x: e.x, y: e.y, fonte, fita: e.fita });
  e.fita = false;
  if (e.tipo === 'chefe') {
    e.morto = true;
    m.pontos += Math.round(B.pontos.chefe * (1 + m.partida.promessas.length * B.promessas.pontos) * (1 + B.fama.pontos * m.fama));
    evento(m, 'chefeCai', { x: e.x, y: e.y });
    return;
  }
  m.pontos += /** @type {any} */ (B)[e.tipo].pontos + (e.enc ? B.encantado.pontos : 0);
  evento(m, 'cai', { x: e.x, y: e.y, ang, quem: e.tipo, enc: e.enc });
  if (e.enc === 'santo') { e.morto = true; evento(m, 'santoCai', { x: e.x, y: e.y, r: B.santo.raio }); return; }
  if (e.enc === 'dois') {
    e.morto = true;
    for (const s of [-1, 1]) {
      const f = novoInimigo(m, e.tipo, e.x + s * 10, e.y);
      Object.assign(f, { mini: true, levantou: true, est: 'anda', espera: 0.9, r: B.dois.raio, vida: f.vida * B.dois.vida, kx: Math.cos(ang + s * 1.3) * B.dois.salta, ky: Math.sin(ang + s * 1.3) * B.dois.salta });
      f.vidaTotal = f.vida;
    }
    evento(m, 'divide', { x: e.x, y: e.y });
    return;
  }
  if (e.enc) {
    e.morto = true;
    novoAviso(m, {
      forma: 'circulo', x: e.x, y: e.y, r: B.encantado.raio, t: B.encantado.aviso,
      fonte: 'encantado', visual: 'pavio', fereInimigos: B.encantado.dano,
    });
    return;
  }
  if (e.tipo === 'cabra') {
    // três cabritos pulam para fora, já prontos para o bote
    const n = B.cabra;
    e.morto = true;
    for (let i = 0; i < n.filhos; i++) {
      const a = ang + (i - 1) * 2.1, f = novoInimigo(m, 'cabrito', e.x + Math.cos(a) * 12, e.y + Math.sin(a) * 12);
      Object.assign(f, { est: 'anda', espera: 0.5 + i * 0.15, kx: Math.cos(a) * n.salta, ky: Math.sin(a) * n.salta });
    }
    m.vistos.add('cabrito');
    evento(m, 'divide', { x: e.x, y: e.y, cabra: true });
    return;
  }
  if (e.tipo === 'corpo' && !e.levantou) {
    e.est = 'ossos';
    e.t = B.corpo.ossos;
    e.kx = e.ky = 0;
    return;
  }
  e.morto = true;
}

/** O saci larga o poder que levava. @param {Mundo} m @param {Inimigo} e */
export function devolver(m, e) {
  const p = e.roubou;
  if (!p) return;
  e.roubou = null;
  m.mudarPoderes([...m.poderes.filter((/** @type {any} */ q) => q.id !== p.id), p]);
  evento(m, 'devolve', { x: e.x, y: e.y, id: p.id });
}

/** Fere todos em um círculo. @param {Mundo} m @param {number} x @param {number} y @param {number} r @param {number} qtd @param {{fonte?:string, forca?:number, tonto?:number}} [op] */
export function ferirEmVolta(m, x, y, r, qtd, op = {}) {
  let n = 0;
  for (const e of m.inimigos) {
    if (!vulneravel(e) || Math.hypot(e.x - x, e.y - y) > r + e.r) continue;
    if (op.tonto) atordoar(m, e, op.tonto);
    if (ferirInimigo(m, e, qtd, { ...op, ang: Math.atan2(e.y - y, e.x - x) })) n++;
  }
  return n;
}

/** Fere com intervalo entre golpes da mesma fonte. @param {Mundo} m @param {Inimigo} e @param {number} qtd @param {string} fonte @param {number} ritmo @param {number} [forca] */
export function ferirAosPoucos(m, e, qtd, fonte, ritmo, forca = 0) {
  if ((e.imune[fonte] || 0) > m.tempo) return false;
  if (!ferirInimigo(m, e, qtd, { fonte, forca })) return false;
  e.imune[fonte] = m.tempo + ritmo;
  return true;
}

/** @param {Mundo} m @param {Inimigo} e @param {number} t */
export function atordoar(m, e, t) {
  if (e.tipo === 'chefe' || !vulneravel(e) || e.est === 'dispara') return;
  e.tonto = Math.max(e.tonto, t);
  tirarAvisos(m, e.id);
  if (e.tipo === 'mapinguari' && e.est === 'avisa') { e.est = 'anda'; e.espera = 0.5; e.ficha = false; }
  else if (e.tipo === 'curupira') { if (e.est === 'avisa') { e.est = 'fora'; e.t = B.curupira.fora; e.ficha = false; } }
  else if (e.est === 'avisa' || e.est === 'mira') { e.est = 'anda'; e.espera = 0.5; e.ficha = false; }
}

/**
 * Marca no chão um ataque que vai acontecer. Quando t acaba, ele acerta (se "dano").
 * formas: circulo {x,y,r} | faixa {x,y,x2,y2,larg} | arco {x,y,r,ang,abre} | anel {x,y,r1,r}
 * @param {Mundo} m @param {any} a
 */
export function novoAviso(m, a) {
  if (m.chefe && a.dono === m.chefe.id) a.t *= folgaDe(m);
  const v = { id: ++m.proximoId, total: a.t, dano: true, dono: 0, visual: a.forma, ...a };
  m.avisos.push(v);
  evento(m, 'aviso', { x: v.x, y: v.y, fonte: v.fonte, visual: v.visual, t: v.t });
  return v;
}

/** @param {Mundo} m @param {number} dono */
export function tirarAvisos(m, dono) {
  for (const a of m.avisos) if (a.dono === dono) a.cancelado = true;
}

/** Distância do ponto até a beira do ataque; negativa = dentro. @param {any} a @param {number} x @param {number} y */
export function distAviso(a, x, y) {
  if (a.forma === 'faixa') return distSegmento(x, y, a.x, a.y, a.x2, a.y2) - a.larg / 2;
  const d = Math.hypot(x - a.x, y - a.y);
  if (a.forma === 'anel') return Math.max(d - a.r, a.r1 - d);
  if (a.forma === 'arco') {
    const fora = Math.abs(difAng(Math.atan2(y - a.y, x - a.x), a.ang)) - a.abre / 2;
    if (fora > 0) return Math.max(d - a.r, d * Math.sin(Math.min(fora, Math.PI / 2)));
  }
  return d - a.r;
}

/** @param {Mundo} m @param {any} p */
export function novoTiro(m, p) {
  m.tiros.push({ id: ++m.proximoId, vida: 4, mal: false, perto: 999, raspou: false, idade: 0, ...p });
}

/** @param {Mundo} m @param {number} x @param {number} y @param {number} dura @param {boolean} mal @param {any} [op] */
export function novoFogo(m, x, y, dura, mal, op = {}) {
  m.fogos.push({ id: ++m.proximoId, x, y, t: dura, total: dura, mal, r: mal ? 12 : B.poderes.brasa.raio, avisou: 0, ...op });
}

/**
 * Tenta acertar o herói.
 * @param {Mundo} m @param {string} fonte @param {number} avisou segundos de aviso antes do golpe
 * @param {{x:number,y:number}} de
 */
export function ferirHeroi(m, fonte, avisou, de) {
  const h = m.heroi;
  if (h.protecao > 0 || m.fim || m.fase === 'portas') return false;
  h.protecao = B.heroi.protecao;
  m.golpes.push({ fonte, avisou, dx: de.x - h.x, dy: de.y - h.y });
  if (h.nivel.chapeu && h.chapeu.est === 'cabeca' && h.chapeu.t <= 0) {
    const p = B.poderes.chapeu;
    const ang = m.sorte.entre(0, Math.PI * 2);
    h.chapeu = { est: 'chao', x: h.x + Math.cos(ang) * p.voa, y: h.y + Math.sin(ang) * p.voa, t: p.volta[h.nivel.chapeu - 1], idade: 0 };
    prender(h.chapeu, 24);
    evento(m, 'chapeuVoa', { x: h.x, y: h.y });
    ferirEmVolta(m, h.x, h.y, p.raio, p.dano[h.nivel.chapeu - 1], { fonte: 'chapeu', forca: 260 });
    return false;
  }
  h.vida--; m.feitos.feridas++;
  h.dor = 0.35;
  h.ultimoGolpe = fonte;
  evento(m, 'dor', { x: h.x, y: h.y, fonte });
  if (h.bonus.reza) {
    ferirEmVolta(m, h.x, h.y, B.familia.clarao, 5, { fonte: 'reza', forca: 200, tonto: B.familia.tonto });
    evento(m, 'clarao', { x: h.x, y: h.y, r: B.familia.clarao });
  }
  if (h.vida <= 0) { m.fim = 'derrota'; evento(m, 'derrota', { fonte }); }
  return true;
}

/** Um ataque passou rente sem acertar. @param {Mundo} m @param {{x:number,y:number}} de */
export function raspou(m, de) {
  m.feitos.triz++;
  m.raspoes.push({ x: de.x, y: de.y });
}

export { dist };
