// @ts-check
// Uma sala, do começo ao fim. Sem tela e sem som: só regras.
import { B } from './balanco.js';
import { criarSorteio, misturar } from './sorteio.js';
import { dist, difAng, angulo, prender, limitar } from './conta.js';
import { evento, novoInimigo, ferirInimigo, ferirEmVolta, ferirAosPoucos, ferirHeroi, distAviso, raspou, vulneravel } from './acoes.js';
import { passoInimigo, distribuirVez, separar } from './inimigos.js';
import { passoPoderes, resumir, somarPoder } from './poderes.js';
import { passoRival } from './rival.js';
import { criarChefe, passoChefe } from './chefe.js';
import { andarDe, noAndar, ofertas, trechoDe, ULTIMA } from './partida.js';
import { MORADORES, valendo, visitas } from './promessas.js';
import { contagem } from './proezas.js';

/** @typedef {import('./acoes.js').Mundo} Mundo */

/**
 * @param {import('./partida.js').Partida} partida
 * @param {import('./linhagem.js').Campeao} campeao o rival, que é também o chefe
 * @param {string[]} [outros] heróis que esperam no começo da primeira sala; encostar em um troca
 * @returns {Mundo}
 */
export function criarMundo(partida, campeao, outros = []) {
  const { l, a } = B.arena;
  const semente = misturar(partida.semente, partida.sala);
  const chefao = noAndar(partida.sala) === B.salasPorAndar;
  const trecho = trechoDe(partida.sala), vale = valendo(partida);
  const m = {
    // grau: força do chefe; depois da peleja final, todos lutam como na Noite
    sala: partida.sala, andar: andarDe(partida.sala), grau: trecho ? B.andares : andarDe(partida.sala), vale, folego: 1 + B.fundo.folego * trecho + B.fundo.folegoMais * trecho * trecho, feitos: contagem(), ultima: partida.sala === ULTIMA, tempo: 0, fase: chefao ? 'chefe' : 'luta', fim: /** @type {null|string} */ (null),
    sorte: criarSorteio(semente), sorteRival: criarSorteio(misturar(semente, 77)),
    campeao, partida, proximoId: 0, atacantes: (trecho ? Math.min(B.fundo.atacantesMaximo, B.fundo.atacantes + B.fundo.maisAtacantes * trecho) : B.atacantes[partida.sala - 1]) + (vale.includes('cerco') ? B.promessas.cerco : 0),
    outros: (partida.sala === 1 ? outros : []).slice(0, 3).map((heroi, i) => ({ heroi, x: l / 2 + B.troca.lugares[i][0], y: a / 2 + B.troca.lugares[i][1], armado: true })),
    heroi: {
      tipo: partida.heroi, x: l / 2, y: chefao ? a * 0.42 : a / 2, vx: 0, vy: 0, r: B.heroi.raio, vida: partida.vida, protecao: 0, dor: 0,
      rumo: -Math.PI / 2, rumoAntes: /** @type {null|number} */ (null), andando: false, olha: 1, golpeT: 0, golpeAng: 0, golpes: 0, golpeEm: -9,
      nivel: {}, bonus: {}, fusao: {}, trilha: [], trilhaBase: 0, brasa: 0, rumos: [], esperaBuscape: 0,
      esperaVento: 0, giro: 0, esperaRaspao: 0, carga: 0, chapeu: { est: 'cabeca', x: 0, y: 0, t: 0, idade: 0 },
      roda: 22, rodaAng: 0, sino: 0, cobra: { s: 0, gomos: [] }, ultimoGolpe: '',
      rumoReto: 0, reto: 0, correu: 0, parou: 0, acendeu: false, voltaDe: 0, esperaLaco: 0, almas: [],
      antes: { x: l / 2, y: chefao ? a * 0.42 : a / 2 }, pipa: /** @type {any} */ (null), esperaPunhais: 0, lento: 0,
      batida: B.tiao.batida, compasso: 0, dentro: 0, fora: 0, rumoPasso: /** @type {null|number} */ (null), contou: true,
      ervas: /** @type {any[]} */ ([]), ervasAng: 0, aperto: 0, solta: 0,
    },
    poderes: partida.poderes.map((p) => ({ ...p })), pontos: partida.pontos,
    inimigos: [], avisos: [], tiros: [], fogos: [], ventos: [], cobras: [], baloes: [], velas: [], currais: [], polvoras: [], pocas: [], mortes: [], raspoes: [],
    eventos: [], golpes: [], derrubados: 0, onda: 0, ondas: /** @type {any[]} */ ([]),
    rival: /** @type {any} */ (null), premio: /** @type {any} */ (null), premioFeito: false,
    brinde: /** @type {any} */ (null), chefe: /** @type {any} */ (null), portas: /** @type {any[]} */ ([]), tPorta: 0, escolha: /** @type {any} */ (null),
    habitos: { t: 0, dist: 0, n: 0, esq: 0, dir: 0, parado: 0 }, vistos: /** @type {Set<string>} */ (new Set()),
    mudarPoderes(/** @type {any[]} */ lista) {
      const antes = resumir(m.poderes, partida.fechados), agora = resumir(lista, partida.fechados);
      m.poderes = lista;
      Object.assign(m.heroi, { nivel: agora.nivel, bonus: agora.bonus, fusao: agora.fusao });
      for (const f in agora.fusao) if (agora.fusao[f] && !antes.fusao[f]) evento(m, 'fusao', { id: f });
      for (const f in agora.bonus) if (agora.bonus[f] && !antes.bonus[f]) evento(m, 'familia', { id: f });
    },
    nascer(/** @type {string} */ tipo, enc = '') { nascer(m, tipo, enc); },
  };
  const r = resumir(m.poderes, partida.fechados);
  Object.assign(m.heroi, { nivel: r.nivel, bonus: r.bonus, fusao: r.fusao });
  if (chefao) criarChefe(m);
  else m.ondas = montarOndas(partida);
  return m;
}

/** Ordem em que os inimigos estreiam nesta partida. @param {number} semente */
export function estreias(semente) {
  return criarSorteio(misturar(semente, 4242)).embaralhar(['cascavel', 'mula', 'carcara', 'jagunco']).slice(0, 3);
}
/** Na Mata, os quatro estreiam, um por sala. @param {number} semente */
export function estreiasDaMata(semente) {
  return criarSorteio(misturar(semente, 9393)).embaralhar(['curupira', 'caipora', 'mapinguari', 'saci']);
}

/** Na Noite também. @param {number} semente */
export function estreiasDaNoite(semente) {
  return criarSorteio(misturar(semente, 1717)).embaralhar(['lobisomem', 'cuca', 'cabra', 'penada']);
}

/** @param {import('./partida.js').Partida} partida */
export function montarOndas(partida) {
  const andar = andarDe(partida.sala), trecho = trechoDe(partida.sala), vale = valendo(partida), n = noAndar(partida.sala);
  // na descida sem fim, a ordem dos moradores muda a cada andar e as ondas são as da Noite
  const ordem = trecho ? criarSorteio(misturar(partida.semente, trecho, 4343)).embaralhar(MORADORES[andar - 1]) : [estreias, estreiasDaMata, estreiasDaNoite][andar - 1](partida.semente);
  const s = criarSorteio(misturar(partida.semente, partida.sala, 9));
  const vez = trecho ? n - 1 : n - (andar > 1 ? 1 : 2);
  const novo = ordem[vez];
  const outro = vez > 0 ? s.um(ordem.slice(0, vez)) : novo;
  const base = B.salas[trecho ? (B.andares - 1) * B.salasPorAndar + n - 1 : partida.sala - 1] || [];
  const horda = Math.min(B.fundo.hordaMaxima, 1 + B.fundo.horda * trecho), fora = visitas(partida), visita = partida.sala > 1 && fora.length ? fora[n % fora.length] : '';
  const temOutro = base.some((/** @type {any} */ o) => o.q === 'outro');
  const fortes = Math.min(B.fundo.fortesMaximo, B.fundo.fortes * trecho), ritmo = 1 - Math.min(B.fundo.pressaMaxima, B.fundo.pressa * trecho);
  let novos = 0;
  return base.map((/** @type {any} */ o) => {
    // quem vem de outro andar toma o lugar do segundo tipo; onde só há um, divide as ondas com ele
    let tipo = o.q === 'novo' ? novo : o.q === 'outro' ? visita || outro : 'corpo';
    if (visita && !temOutro && o.q === 'novo' && novos++ === 1) tipo = visita;
    const corpo = tipo === 'corpo', q = corpo ? Math.round(o.n * horda) : o.n + (o.t ? fortes : 0) + (visita && tipo === visita ? B.promessas.visitas : 0);
    return { t: o.t * ritmo, n: q, e: Math.min(q, (o.e || 0) + (corpo && vale.includes('encanto') ? B.promessas.encantados : 0)), tipo };
  });
}

/** @param {Mundo} m @param {string} tipo @param {string} enc */
function nascer(m, tipo, enc) {
  const h = m.heroi, s = m.sorte;
  let x = 0, y = 0;
  for (let i = 0; i < 20; i++) {
    const a = s.entre(0, Math.PI * 2), d = s.entre(118, 165);
    x = h.x + Math.cos(a) * d; y = h.y + Math.sin(a) * d;
    if (x > 24 && y > 24 && x < B.arena.l - 24 && y < B.arena.a - 24) break;
  }
  const p = { x, y };
  prender(p, 20);
  m.vistos.add(tipo);
  if (enc) m.vistos.add(enc === 'fogo' ? 'encantado' : enc);
  novoInimigo(m, tipo, p.x, p.y, enc);
}

/** Quem está perto de um encantado santo quase não se fere. @param {Mundo} m */
function guardar(m) {
  const santos = m.inimigos.filter((/** @type {any} */ e) => e.enc === 'santo' && !e.morto && e.est !== 'nasce');
  for (const e of m.inimigos) e.guardado = e.enc !== 'santo' && e.tipo !== 'chefe' && santos.some((/** @type {any} */ s) => dist(s, e) < B.santo.raio);
}

/** @param {Mundo} m @param {number} dt */
function passoOndas(m, dt) {
  if (m.fase !== 'luta') return;
  const vivos = m.inimigos.length;
  const falta = m.ondas[m.onda], encantos = (trechoDe(m.sala) ? B.fundo.encantos : B.encantos[m.sala]) || ['fogo'];
  if (falta) {
    if (vivos >= B.maximoVivos) return;
    // sem ninguém na sala, a próxima onda vem logo
    if (!vivos && m.onda > 0) m.adianta = (m.adianta || 0) + dt * 6;
    if (m.tempo + (m.adianta || 0) >= falta.t) {
      for (let i = 0; i < falta.n; i++) nascer(m, falta.tipo, i < falta.e ? encantos[(m.onda + i) % encantos.length] : '');
      m.onda++;
    }
    return;
  }
  const rivalOcupado = m.rival && (m.rival.est === 'entra' || m.rival.est === 'foge');
  if (!vivos && !m.avisos.length && !rivalOcupado && !m.brinde) abrirPortas(m);
}

/** @param {Mundo} m */
function abrirPortas(m) {
  const h = m.heroi, p = B.portas;
  m.fase = 'portas';
  m.currais = [];
  m.pocas = [];
  m.pontos += B.pontos.sala;
  m.fogos = m.fogos.filter((/** @type {any} */ f) => !f.mal);
  m.tiros = [];
  const cima = h.y - p.afasta > 70;
  const y = cima ? h.y - p.afasta : h.y + p.afasta;
  const cx = limitar(h.x, p.vao + 50, B.arena.l - p.vao - 50);
  const lista = ofertas(m.partida, m.poderes, m.vale.includes('porteira') ? B.promessas.portas : 3);
  m.portas = lista.map((o, i) => ({ ...o, x: cx + (i - (lista.length - 1) / 2) * p.vao, y }));
  m.tPorta = p.espera;
  evento(m, 'portas', { x: cx, y });
}

/** @param {Mundo} m @param {number} dt */
function passoPortas(m, dt) {
  if (m.fase !== 'portas') return;
  m.tPorta -= dt;
  if (m.tPorta > 0) return;
  for (const p of m.portas) {
    if (dist(p, m.heroi) < B.portas.raio) {
      m.escolha = p;
      m.fim = 'porta';
      evento(m, 'entraPorta', { x: p.x, y: p.y });
      return;
    }
  }
}

/** @param {Mundo} m @param {number} dt */
function passoGolpe(m, dt) {
  const h = m.heroi, n = B.heroi;
  if (h.tipo === 'tiao') { tocar(m, dt); return; }
  if (h.tipo === 'quiteria') { benzer(m, dt); return; }
  h.golpeT -= dt;
  if (h.golpeT > 0) return;
  const forte = h.nivel.amolado && h.carga >= 1;
  const alcance = n.alcance * (forte ? B.poderes.amolado.alcance : 1);
  if (h.tipo === 'damiao') { lacar(m, !!forte); return; }
  let alvo = null, d = alcance;
  for (const e of m.inimigos) {
    if (!vulneravel(e)) continue;
    const q = dist(e, h) - e.r;
    if (q < d) { d = q; alvo = e; }
  }
  if (!alvo) return;
  h.golpeT = n.intervalo;
  h.golpes++;
  h.golpeEm = m.tempo;
  h.golpeAng = angulo(h, alvo);
  h.olha = Math.cos(h.golpeAng) >= 0 ? 1 : -1;
  const volta = forte || (h.bonus.ferro && h.golpes % B.familia.giroFerro === 0);
  const abre = volta ? Math.PI * 2 : n.abertura;
  const dano = n.dano * (forte ? B.poderes.amolado.dano[h.nivel.amolado - 1] : 1);
  evento(m, 'facao', { x: h.x, y: h.y, ang: h.golpeAng, r: alcance, abre, forte: !!forte });
  if (forte) h.carga = 0;
  const forca = h.bonus.vento ? B.familia.empurrao : n.empurrao;
  for (const e of m.inimigos.slice()) {
    if (!vulneravel(e) || dist(e, h) - e.r > alcance) continue;
    const a = angulo(h, e);
    if (abre < 6 && Math.abs(difAng(a, h.golpeAng)) > abre / 2 + 0.15) continue;
    ferirInimigo(m, e, dano, { fonte: 'facao', ang: a, forca });
  }
}

/** Damião: joga o laço onde há mais gente, aperta e puxa todos para um ponto só. @param {Mundo} m @param {boolean} forte */
function lacar(m, forte) {
  const h = m.heroi, n = B.damiao, P = B.poderes.amolado;
  const roda = h.bonus.ferro && (h.golpes + 1) % B.familia.giroFerro === 0;
  const alcance = n.alcance * (forte ? 1.25 : 1), raio = n.raio * (forte ? P.alcance : roda ? 1.4 : 1);
  const perto = m.inimigos.filter((/** @type {any} */ e) => vulneravel(e) && dist(e, h) - e.r < alcance);
  let alvo = null, nota = 0;
  for (const e of perto) {
    let q = 1 - dist(e, h) * 0.002 + (e.aberto || e.est === 'boca' ? 3 : 0);
    for (const o of perto) if (o !== e && dist(o, e) < raio + o.r * 0.5) q++;
    if (q > nota) { nota = q; alvo = e; }
  }
  if (!alvo) return;
  h.golpeT = n.intervalo; h.golpes++; h.golpeEm = m.tempo;
  h.golpeAng = angulo(h, alvo); h.olha = Math.cos(h.golpeAng) >= 0 ? 1 : -1;
  if (forte) h.carga = 0;
  const c = { x: alvo.x, y: alvo.y }, na = m.inimigos.filter((/** @type {any} */ e) => vulneravel(e) && dist(e, c) < raio + e.r * 0.5);
  const dano = (n.dano + n.porCabeca * Math.min(n.cabecas, na.length - 1)) * (forte ? P.dano[h.nivel.amolado - 1] : 1);
  evento(m, 'lacou', { x: h.x, y: h.y, x2: c.x, y2: c.y, r: raio, forte });
  // puxa para um ponto entre a roda e o herói, sem trazer ninguém para o colo
  const d = Math.max(1, dist(c, h)), k = Math.min(1, 62 / d), px = h.x + (c.x - h.x) * k, py = h.y + (c.y - h.y) * k;
  for (const e of na) ferirInimigo(m, e, dano, { fonte: 'facao', ang: Math.atan2(py - e.y, px - e.x), forca: Math.min(n.puxa * (h.bonus.vento ? 1.7 : 1), Math.hypot(px - e.x, py - e.y) * 9) });
}

/**
 * Tião: uma onda por batida. O passo de dança (virar ou sair do lugar) dado na hora certa aumenta a próxima;
 * passo fora da hora só não aumenta, e uma batida sem passo diminui.
 * @param {Mundo} m @param {number} dt
 */
function tocar(m, dt) {
  const h = m.heroi, n = B.tiao, topo = n.raio.length - 1;
  if (!h.andando) h.rumoPasso = null;
  else if (h.rumoPasso === null || Math.abs(difAng(h.rumo, h.rumoPasso)) > n.passo) {
    h.rumoPasso = h.rumo;
    if (Math.min(h.batida, n.batida - h.batida) <= n.janela) h.dentro++; else h.fora++;
  }
  h.batida -= dt;
  if (!h.contou && n.batida - h.batida > n.janela) {
    h.contou = true;
    const antes = h.compasso;
    if (h.dentro && !h.fora) h.compasso = Math.min(topo, h.compasso + 1);
    else if (!h.dentro) h.compasso = Math.max(0, h.compasso - 1);
    if (h.compasso !== antes) evento(m, 'compasso', { x: h.x, y: h.y, n: h.compasso, subiu: h.compasso > antes });
    h.dentro = h.fora = 0;
  }
  if (h.batida > 0) return;
  h.batida += n.batida; h.contou = false;
  h.golpes++; h.golpeEm = m.tempo;
  const forte = !!(h.nivel.amolado && h.carga >= 1), P = B.poderes.amolado;
  const raio = n.raio[h.compasso] * (forte ? n.forte : h.bonus.ferro && h.golpes % B.familia.giroFerro === 0 ? n.terceira : 1);
  if (forte) h.carga = 0;
  evento(m, 'sanfona', { x: h.x, y: h.y, r: raio, n: h.compasso, forte });
  ferirEmVolta(m, h.x, h.y, raio, n.dano[h.compasso] * (forte ? P.dano[h.nivel.amolado - 1] : 1), { fonte: 'facao', forca: h.bonus.vento ? B.familia.empurrao : n.empurrao });
}

/** Quitéria: ramos girando. No meio da horda, a roda aperta o passo. @param {Mundo} m @param {number} dt */
function benzer(m, dt) {
  const h = m.heroi, n = B.quiteria, P = B.poderes.amolado;
  const viz = Math.min(n.vizinhos, m.inimigos.filter((/** @type {any} */ e) => vulneravel(e) && dist(e, h) < n.perto + e.r).length);
  h.aperto += (viz - h.aperto) * Math.min(1, dt * 6);
  h.ervasAng += (n.giro + n.porVizinho * h.aperto) * dt;
  if (h.nivel.amolado && h.carga >= 1 && viz) { h.carga = 0; h.solta = n.dura; evento(m, 'ervas', { x: h.x, y: h.y, r: n.solta }); }
  h.solta = Math.max(0, h.solta - dt);
  const abre = Math.sin(Math.PI * h.solta / n.dura), raio = n.raio + (n.solta - n.raio) * abre;
  const qtd = n.ramos + (h.bonus.ferro ? 1 : 0), dano = (n.dano + n.danoPorVizinho * h.aperto) * (h.solta > 0 ? P.dano[(h.nivel.amolado || 1) - 1] : 1);
  h.ervas.length = 0;
  for (let i = 0; i < qtd; i++) {
    const a = h.ervasAng + i / qtd * Math.PI * 2, r = { x: h.x + Math.cos(a) * raio, y: h.y + Math.sin(a) * raio, a };
    h.ervas.push(r);
    for (const e of m.inimigos) if (dist(r, e) < n.contato + e.r && ferirAosPoucos(m, e, dano, 'ervas', n.ritmo, h.bonus.vento ? B.familia.empurrao * 0.6 : n.empurrao)) h.golpeEm = m.tempo;
  }
}

/** @param {Mundo} m @param {number} dt */
function passoPerigos(m, dt) {
  const h = m.heroi, margem = B.poderes.raspao.margem;
  for (const a of m.avisos) {
    if (a.cancelado) continue;
    if (a.puxa) {
      const d = dist(a, h);
      if (d < a.r + 40 && d > 4) { h.x += (a.x - h.x) / d * a.puxa * dt; h.y += (a.y - h.y) / d * a.puxa * dt; }
    }
    a.t -= dt;
    if (a.t > 0) continue;
    a.cancelado = true;
    if (!a.dano) continue;
    evento(m, 'golpeCai', { x: a.x, y: a.y, r: a.r, fonte: a.fonte, visual: a.visual, forma: a.forma });
    const d = distAviso(a, h.x, h.y) - h.r * 0.55;
    const dono = m.inimigos.find((/** @type {any} */ e) => e.id === a.dono) || a;
    if (d < 0) ferirHeroi(m, a.fonte, a.total, dono);
    else if (d < margem) raspou(m, a);
    if (a.fereInimigos) ferirEmVolta(m, a.x, a.y, a.r, a.fereInimigos, { fonte: 'encantado', forca: 220 });
  }
  m.avisos = m.avisos.filter((/** @type {any} */ a) => !a.cancelado);

  for (const p of m.tiros) {
    p.idade += dt;
    if (p.segue && p.idade < p.segue) {
      const v = Math.hypot(p.vx, p.vy), g = Math.atan2(p.vy, p.vx), n = g + limitar(difAng(angulo(p, h), g), -p.vira * dt, p.vira * dt);
      p.vx = Math.cos(n) * v; p.vy = Math.sin(n) * v;
    }
    p.vida -= dt;
    if (p.voltaPara) {
      // chapéu do chefe: vai, freia e volta para a mão
      const q = p.idade > B.chefe.chapeu.dura / 2;
      if (q) { const a = angulo(p, p.voltaPara); p.vx = Math.cos(a) * B.chefe.chapeu.vel; p.vy = Math.sin(a) * B.chefe.chapeu.vel; if (dist(p, p.voltaPara) < 20) p.vida = 0; }
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    const fora = p.x < 4 || p.y < 4 || p.x > B.arena.l - 4 || p.y > B.arena.a - 4;
    if (p.mal) {
      const d = dist(p, h) - p.r - h.r;
      if (d < 0) { if (ferirHeroi(m, p.fonte, p.avisou, h)) evento(m, 'some', { x: p.x, y: p.y }); if (!p.voltaPara) p.vida = 0; p.raspou = true; }
      else if (d > p.perto && !p.raspou && p.perto < margem) { p.raspou = true; raspou(m, p); }
      p.perto = Math.min(p.perto, d);
      if (fora && !p.voltaPara) p.vida = 0;
    } else {
      const bateu = m.inimigos.some((/** @type {any} */ e) => vulneravel(e) && dist(e, p) < e.r + p.r);
      if (bateu || fora || p.vida <= 0) {
        p.vida = 0;
        evento(m, 'estouro', { x: p.x, y: p.y, r: p.estouro });
        ferirEmVolta(m, p.x, p.y, p.estouro, p.dano, { fonte: p.fonte, forca: 180 });
      }
    }
  }
  m.tiros = m.tiros.filter((/** @type {any} */ p) => p.vida > 0);

  for (const f of m.fogos) {
    f.t -= dt;
    if (f.mal) {
      if (f.total - f.t > 0.12 && f.t > 0.15 && Math.hypot(f.x - h.x, f.y - h.y) < f.r + h.r * 0.5) ferirHeroi(m, f.fonte === 'vela' || f.fonte === 'curral' ? f.fonte : 'fogo', (f.avisou || 0) + f.total - f.t, f);
    } else {
      for (const e of m.inimigos) if (Math.hypot(f.x - e.x, f.y - e.y) < f.r + e.r) ferirAosPoucosFogo(m, e, f);
    }
  }
  m.fogos = m.fogos.filter((/** @type {any} */ f) => f.t > 0);

  for (const c of m.cobras) {
    const q = B.chefe.cobra;
    c.t -= dt;
    c.ang += limitar(difAng(angulo(c, h), c.ang), -2.6 * dt, 2.6 * dt);
    c.x += Math.cos(c.ang) * q.vel * dt; c.y += Math.sin(c.ang) * q.vel * dt;
    c.rastro += q.vel * dt;
    if (c.rastro > 11) {
      c.rastro = 0;
      c.gomos.unshift({ x: c.x, y: c.y });
      if (c.gomos.length > 11) c.gomos.pop();
    }
    for (const g of c.gomos) if (dist(g, h) < 10 + h.r * 0.6) ferirHeroi(m, 'boitata', q.aviso + q.dura - c.t, g);
  }
  m.cobras = m.cobras.filter((/** @type {any} */ c) => c.t > 0);
}

/** @param {Mundo} m @param {any} e @param {any} f */
function ferirAosPoucosFogo(m, e, f) {
  if ((e.imune.brasa || 0) > m.tempo) return;
  if (ferirInimigo(m, e, f.dano || 5, { fonte: 'brasa' })) e.imune.brasa = m.tempo + B.poderes.brasa.ritmo;
}

/** Anota os hábitos de quem joga. @param {Mundo} m @param {number} dt */
function anotar(m, dt) {
  const h = m.heroi, q = m.habitos;
  let perto = null, d = 260;
  for (const e of m.inimigos) {
    if (e.morto || e.est === 'nasce' || e.est === 'ossos') continue;
    const k = dist(e, h);
    if (k < d) { d = k; perto = e; }
  }
  if (!perto) return;
  q.t += dt; q.dist += d * dt;
  if (!h.andando) q.parado += dt;
  else if (h.vx * (h.x - perto.x) + h.vy * (h.y - perto.y) > 0 && Math.abs(h.vx) > 60) {
    if (h.vx < 0) q.esq += dt; else q.dir += dt;
  }
}

/** Os outros heróis esperam até o primeiro poder cair. @param {Mundo} m */
function passoTroca(m) {
  const h = m.heroi;
  if (!m.outros.length) return;
  for (const o of m.outros) {
    const d = dist(o, h);
    if (!o.armado) o.armado = d > B.troca.solta;
    else if (d < B.troca.pegar) {
      const antes = h.tipo;
      h.tipo = o.heroi; o.heroi = antes; o.armado = false; h.golpeT = 0;
      evento(m, 'troca', { x: h.x, y: h.y, heroi: h.tipo });
    }
  }
  if (m.brinde || m.poderes.length) { for (const o of m.outros) evento(m, 'outroSai', { x: o.x, y: o.y }); m.outros = []; }
}

/** Depois da peleja final, segue para a descida sem fim. @param {Mundo} m */
export function seguir(m) { if (m.fim === 'vitoria') { m.fim = null; m.ultima = false; } }

/** Vencer um chefe do caminho: a sala limpa, corações voltam e as portas abrem. @param {Mundo} m @param {number} dt */
function passoVitoria(m, dt) {
  if (!m.chefe || !m.chefe.morto || m.fase !== 'chefe') return;
  if (m.ultima) { m.fim = 'vitoria'; return; }
  const h = m.heroi;
  if (m.respiro === undefined) {
    m.respiro = B.chefe.respiro;
    for (const e of m.inimigos) if (!e.morto) { e.morto = true; evento(m, 'cai', { x: e.x, y: e.y, ang: 0, quem: e.tipo }); }
    m.avisos = []; m.tiros = []; m.cobras = []; m.pocas = []; m.fogos = m.fogos.filter((/** @type {any} */ f) => !f.mal);
    const antes = h.vida;
    if (!m.vale.includes('jejum')) h.vida = Math.max(h.vida, Math.min(B.heroi.vida, h.vida + B.chefe.cura));
    evento(m, 'venceuAndar', { x: h.x, y: h.y, cura: h.vida - antes });
  }
  h.protecao = Math.max(h.protecao, 0.2);
  m.respiro -= dt;
  if (m.respiro <= 0) abrirPortas(m);
}

/** @param {Mundo} m @param {number} dt */
function passoBrinde(m, dt) {
  // o primeiro poder da partida cai no meio da primeira sala
  if (m.sala === 1 && !m.poderes.length && !m.brinde && m.derrubados >= B.primeiroPoder) {
    const u = m.eventos.filter((/** @type {any} */ e) => e.tipo === 'cai').pop() || m.heroi;
    m.brinde = { x: u.x, y: u.y, t: 0, id: m.partida.primeiro };
    prender(m.brinde, 30);
    evento(m, 'brinde', { x: u.x, y: u.y });
  }
  const b = m.brinde;
  if (!b) return;
  b.t += dt;
  const d = dist(b, m.heroi);
  if (b.t > 0.5 && d > 1) { const v = Math.min(d, (60 + b.t * 130) * dt); b.x += (m.heroi.x - b.x) / d * v; b.y += (m.heroi.y - b.y) / d * v; }
  if (b.t > 0.35 && d < 24) {
    m.mudarPoderes(somarPoder(m.poderes, b.id));
    evento(m, 'poder', { id: b.id, x: b.x, y: b.y });
    m.brinde = null;
  }
}

/**
 * Avança um passo fixo de tempo.
 * @param {Mundo} m @param {{x:number, y:number}} entrada direção do polegar (0,0 = parado)
 */
export function passo(m, entrada) {
  if (m.fim) return;
  const dt = B.passo, h = m.heroi;
  m.tempo += dt;
  const q = Math.hypot(entrada.x, entrada.y);
  h.andando = q > 0.2;
  // poça de sono: o pé pesa enquanto está nela
  for (const p of m.pocas) p.t -= dt;
  if (m.pocas.length) m.pocas = m.pocas.filter((/** @type {any} */ p) => p.t > 0);
  const sono = m.pocas.some((/** @type {any} */ p) => dist(p, h) < p.r);
  if (sono && !h.lento) evento(m, 'sono', { x: h.x, y: h.y });
  h.lento = sono ? 1 : 0;
  const vel = B.heroi.vel * (sono ? B.cuca.freio : 1);
  if (h.andando) {
    h.rumo = Math.atan2(entrada.y, entrada.x);
    h.vx = Math.cos(h.rumo) * vel; h.vy = Math.sin(h.rumo) * vel;
    h.x += h.vx * dt; h.y += h.vy * dt;
    if (m.tempo - h.golpeEm > 0.25 && Math.abs(h.vx) > 30) h.olha = h.vx > 0 ? 1 : -1;
  } else h.vx = h.vy = 0;
  prender(h, h.r);
  h.protecao = Math.max(0, h.protecao - dt);
  h.dor = Math.max(0, h.dor - dt);

  passoOndas(m, dt);
  distribuirVez(m);
  guardar(m);
  for (const e of m.inimigos.slice()) {
    if (e.tipo === 'chefe') passoChefe(m, e, dt); else passoInimigo(m, e, dt);
  }
  separar(m);
  passoGolpe(m, dt);
  passoPerigos(m, dt);
  prender(h, h.r);
  passoPoderes(m, dt);
  passoTroca(m);
  passoBrinde(m, dt);
  passoRival(m, dt);
  if (m.fase !== 'portas') anotar(m, dt);
  m.inimigos = m.inimigos.filter((/** @type {any} */ e) => !e.morto);
  passoPortas(m, dt);
  if (!m.fim) passoVitoria(m, dt);
}
