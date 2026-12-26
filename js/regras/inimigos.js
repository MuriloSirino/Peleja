// @ts-check
// Os inimigos do Sertão, da Mata e da Noite. Cada um pede um jeito diferente de andar.
import { B } from './balanco.js';
import { dist, angulo, ateBorda, difAng, prender, limitar } from './conta.js';
import { devolver, evento, novoAviso, novoTiro, novoFogo, ferirHeroi, ferirInimigo, noCampo, raspou, vulneravel } from './acoes.js';

import { fugir } from './rival.js';

/** @typedef {import('./acoes.js').Mundo} Mundo @typedef {import('./acoes.js').Inimigo} Inimigo */

/** @param {Inimigo} e @param {number} ang @param {number} vel @param {number} dt */
function andar(e, ang, vel, dt) {
  e.x += Math.cos(ang) * vel * dt;
  e.y += Math.sin(ang) * vel * dt;
  if (Math.abs(Math.cos(ang)) > 0.2) e.olha = Math.cos(ang) > 0 ? 1 : -1;
  e.anda = true;
}

/** Onde o herói vai estar daqui a t segundos. @param {Mundo} m @param {number} t */
export function prever(m, t) {
  const h = m.heroi;
  return {
    x: limitar(h.x + h.vx * t, 12, B.arena.l - 12),
    y: limitar(h.y + h.vy * t, 12, B.arena.a - 12),
  };
}

/** Entrega a vez de atacar aos mais próximos, até o limite da sala. @param {Mundo} m */
export function distribuirVez(m) {
  let livres = m.atacantes;
  /** @type {Inimigo[]} */
  const fila = [];
  for (const e of m.inimigos) {
    if (e.tipo === 'chefe' || e.tipo === 'caipora') continue;
    if (e.ficha) livres--;
    else if (!e.morto && e.est === 'anda' && e.espera <= 0 && e.tonto <= 0) fila.push(e);
  }
  if (livres <= 0) return;
  // quem estreia e quem está perto tem preferência
  fila.sort((a, b) => dist(a, m.heroi) - dist(b, m.heroi) + (a.tipo === 'corpo' ? 60 : 0) - (b.tipo === 'corpo' ? 60 : 0));
  for (const e of fila) {
    if (livres-- <= 0) break;
    e.ficha = true;
  }
}

/** @param {Inimigo} e @param {number} espera */
function descansar(e, espera) {
  e.est = 'anda';
  e.espera = espera;
  e.ficha = false;
}

/** @type {Record<string, (m:Mundo, e:Inimigo, dt:number) => void>} */
const PASSOS = {
  // Vem em bando, cerca e pula. Cai, vira ossos e levanta uma vez.
  corpo(m, e, dt) {
    const n = B.corpo, h = m.heroi;
    if (e.est === 'ossos') {
      e.t -= dt;
      if (dist(e, h) < n.pisar) {
        e.morto = true;
        m.pontos += 5;
        evento(m, 'pisa', { x: e.x, y: e.y });
      } else if (e.t <= 0) {
        e.levantou = true;
        e.vida = n.vida;
        descansar(e, 0.7);
        evento(m, 'levanta', { x: e.x, y: e.y });
      }
      return;
    }
    if (e.est === 'avisa') {
      e.t -= dt;
      if (e.t <= 0) {
        e.x = e.alvo.x; e.y = e.alvo.y;
        e.est = 'cai'; e.t = n.descanso;
        e.ficha = false;
      }
      return;
    }
    if (e.est === 'cai') {
      e.t -= dt;
      if (e.t <= 0) descansar(e, m.sorte.entre(n.espera[0], n.espera[1]));
      return;
    }
    const d = dist(e, h);
    if (e.ficha) {
      if (d < n.bote && noCampo(m, e)) {
        const p = prever(m, n.antecipa);
        const a = Math.atan2(p.y - e.y, p.x - e.x), q = Math.min(Math.hypot(p.x - e.x, p.y - e.y), 95);
        e.alvo = { x: e.x + Math.cos(a) * q, y: e.y + Math.sin(a) * q };
        prender(e.alvo, e.r);
        e.olha = Math.cos(a) >= 0 ? 1 : -1;
        e.est = 'avisa'; e.t = Math.max(B.avisoMinimo, n.aviso[m.grau - 1] - B.fama.aviso * m.fama); e.prazo = e.t;
        novoAviso(m, { forma: 'circulo', x: e.alvo.x, y: e.alvo.y, r: n.raioGolpe, t: e.t, dono: e.id, fonte: 'corpo', visual: 'garra' });
        return;
      }
      andar(e, angulo(e, h), n.vel * 1.25, dt);
      return;
    }
    // sem a vez: fecha o cerco em volta do herói
    e.lugar += dt * 0.25;
    const x = h.x + Math.cos(e.lugar) * n.cerco, y = h.y + Math.sin(e.lugar) * n.cerco;
    const falta = Math.hypot(x - e.x, y - e.y);
    if (falta > 10) andar(e, Math.atan2(y - e.y, x - e.x), n.vel, dt);
    else e.olha = h.x > e.x ? 1 : -1;
  },

  // Risca uma linha no chão e dispara até bater na borda.
  mula(m, e, dt) {
    const n = B.mula, h = m.heroi;
    if (e.est === 'mira') {
      e.t -= dt;
      e.ang = angulo(e, h);
      e.olha = Math.cos(e.ang) > 0 ? 1 : -1;
      if (e.t <= 0) {
        const f = ateBorda(e.x, e.y, e.ang, e.r);
        e.alvo = f;
        e.est = 'avisa'; e.t = n.aviso;
        novoAviso(m, { forma: 'faixa', x: e.x, y: e.y, x2: f.x, y2: f.y, larg: n.larg, t: n.aviso, dano: false, dono: e.id, fonte: 'mula', visual: 'linha' });
      }
      return;
    }
    if (e.est === 'avisa') {
      e.t -= dt;
      if (e.t <= 0) {
        e.est = 'dispara'; e.t = 3; e.rastro = 0; e.perto = 999; e.raspou = false; e.atingidos = {};
        evento(m, 'dispara', { x: e.x, y: e.y });
      }
      return;
    }
    if (e.est === 'dispara') {
      e.t -= dt;
      andar(e, e.ang, n.disparo, dt);
      e.rastro += n.disparo * dt;
      if (e.rastro > 26) { e.rastro = 0; novoFogo(m, e.x, e.y, n.fogo, true, { fonte: 'mula', avisou: n.aviso }); }
      const d = dist(e, h);
      if (d < e.r + h.r) { ferirHeroi(m, 'mula', n.aviso, e); e.raspou = true; }
      if (d > e.perto && !e.raspou && e.perto < e.r + h.r + B.poderes.raspao.margem) { e.raspou = true; raspou(m, e); }
      e.perto = Math.min(e.perto, d);
      for (const o of m.inimigos) {
        if (o !== e && !e.atingidos[o.id] && vulneravel(o) && dist(o, e) < o.r + e.r + 4) {
          e.atingidos[o.id] = true;
          ferirInimigo(m, o, n.danoEmOutros, { fonte: 'mula', ang: e.ang, forca: 200 });
        }
      }
      if (e.t <= 0 || e.x <= e.r + 2 || e.x >= B.arena.l - e.r - 2 || e.y <= e.r + 2 || e.y >= B.arena.a - e.r - 2) {
        prender(e, e.r);
        e.est = 'tonta'; e.t = n.tonta; e.ficha = false;
        evento(m, 'bate', { x: e.x, y: e.y });
      }
      return;
    }
    if (e.est === 'tonta') {
      e.t -= dt;
      if (e.t <= 0) descansar(e, n.espera);
      return;
    }
    const d = dist(e, h);
    if (e.ficha && noCampo(m, e) && d > 60) { e.est = 'mira'; e.t = n.mira; return; }
    const a = angulo(e, h);
    if (d > n.dist + 15 || (e.ficha && !noCampo(m, e))) andar(e, a, n.vel * (e.ficha ? 1.5 : 1), dt);
    else if (d < n.dist - 25) andar(e, a + Math.PI, n.vel, dt);
    else andar(e, a + (e.id % 2 ? 1.5 : -1.5), n.vel * 0.7, dt);
    e.olha = h.x > e.x ? 1 : -1;
  },

  // A sombra persegue e mira onde o herói VAI estar. Virar na hora certa engana o bicho.
  carcara(m, e, dt) {
    const n = B.carcara, h = m.heroi;
    if (e.est === 'avisa') {
      e.t -= dt;
      e.x += (e.alvo.x - e.x) * Math.min(1, dt * 9);
      e.y += (e.alvo.y - e.y) * Math.min(1, dt * 9);
      if (e.t <= 0) { e.x = e.alvo.x; e.y = e.alvo.y; e.est = 'chao'; e.t = n.chao; e.ficha = false; evento(m, 'mergulha', { x: e.x, y: e.y }); }
      return;
    }
    if (e.est === 'chao') {
      e.t -= dt;
      if (e.t <= 0) { descansar(e, n.espera); evento(m, 'voa', { x: e.x, y: e.y }); }
      return;
    }
    const d = dist(e, h);
    if (e.ficha) {
      e.cacou = (e.cacou || 0) + dt;
      andar(e, angulo(e, h), n.vel, dt);
      if ((d < 30 || e.cacou > n.caca) && noCampo(m, e)) {
        e.cacou = 0;
        e.alvo = prever(m, n.antecipa);
        e.est = 'avisa'; e.t = n.aviso;
        novoAviso(m, { forma: 'circulo', x: e.alvo.x, y: e.alvo.y, r: n.raioGolpe, t: n.aviso, dono: e.id, fonte: 'carcara', visual: 'sombra' });
      }
      return;
    }
    // plana em círculo, sem atacar
    e.lugar += dt * 0.9;
    const x = h.x + Math.cos(e.lugar) * 125, y = h.y + Math.sin(e.lugar) * 125;
    if (Math.hypot(x - e.x, y - e.y) > 6) andar(e, Math.atan2(y - e.y, x - e.x), n.vel * 0.85, dt);
  },

  // Enterrada, segue o herói devagar. Se ele fica por perto, chacoalha e dá o bote.
  cascavel(m, e, dt) {
    const n = B.cascavel, h = m.heroi;
    if (e.est === 'avisa') {
      e.t -= dt;
      if (e.t <= 0) {
        e.x = e.alvo.x; e.y = e.alvo.y;
        e.est = 'fora'; e.t = n.fora; e.ficha = false;
        evento(m, 'bote', { x: e.x, y: e.y });
      }
      return;
    }
    if (e.est === 'fora') {
      e.t -= dt;
      if (e.t <= 0) { descansar(e, n.espera); evento(m, 'enterra', { x: e.x, y: e.y }); }
      return;
    }
    const d = dist(e, h);
    if (e.ficha && d < n.ouvido && noCampo(m, e)) {
      e.alvo = prever(m, n.antecipa);
      e.olha = e.alvo.x > e.x ? 1 : -1;
      e.est = 'avisa'; e.t = n.aviso;
      novoAviso(m, { forma: 'circulo', x: e.alvo.x, y: e.alvo.y, r: n.raioGolpe, t: n.aviso, dono: e.id, fonte: 'cascavel', visual: 'bote', deX: e.x, deY: e.y });
      return;
    }
    if (d > (e.ficha ? 40 : n.ouvido)) andar(e, angulo(e, h), n.vel, dt);
  },

  // Atira de longe e recua. Na borda, não tem para onde fugir.
  jagunco(m, e, dt) {
    const n = B.jagunco, h = m.heroi;
    const d = dist(e, h);
    if (e.est === 'mira') {
      e.t -= dt;
      const p = prever(m, n.antecipa);
      e.ang = Math.atan2(p.y - e.y, p.x - e.x);
      e.olha = Math.cos(e.ang) > 0 ? 1 : -1;
      if (e.t <= 0) {
        const f = ateBorda(e.x, e.y, e.ang);
        e.est = 'avisa'; e.t = n.aviso;
        novoAviso(m, { forma: 'faixa', x: e.x, y: e.y, x2: f.x, y2: f.y, larg: 8, t: n.aviso, dano: false, dono: e.id, fonte: 'jagunco', visual: 'mira' });
      }
      return;
    }
    if (e.est === 'avisa') {
      e.t -= dt;
      if (e.t <= 0) {
        novoTiro(m, { x: e.x + Math.cos(e.ang) * 14, y: e.y + Math.sin(e.ang) * 14, vx: Math.cos(e.ang) * n.bala, vy: Math.sin(e.ang) * n.bala, r: n.raioBala, mal: true, visual: 'bala', fonte: 'jagunco', avisou: n.aviso });
        evento(m, 'tiro', { x: e.x, y: e.y, ang: e.ang });
        descansar(e, n.espera);
      }
      return;
    }
    if (e.ficha && noCampo(m, e) && d > 50) { e.est = 'mira'; e.t = n.mira; return; }
    const a = angulo(e, h);
    if (d < n.perto) andar(e, a + Math.PI, n.vel, dt);
    else if (d > n.longe || (e.ficha && !noCampo(m, e))) andar(e, a, n.vel, dt);
    e.olha = h.x > e.x ? 1 : -1;
  },

  // ------------------------------------------------------------------ Mata
  // Invisível. As pegadas vão para um lado e ele surge do outro.
  curupira(m, e, dt) {
    const n = B.curupira, h = m.heroi;
    if (e.est === 'rastro') {
      e.t -= dt;
      const feitas = Math.min(n.passos, Math.floor((1 - e.t / n.rastro) * n.passos) + 1);
      while (e.pegadas.length < feitas) {
        const k = e.pegadas.length, d = 34 + k * 15;
        // anda junto com o herói: o rastro sempre começa perto dele
        const p = { x: h.x + Math.cos(e.ang) * d, y: h.y + Math.sin(e.ang) * d, ang: e.ang, lado: k % 2 ? 1 : -1 };
        prender(p, 8); e.pegadas.push(p);
      }
      if (e.t <= 0) {
        const p = { x: h.x - Math.cos(e.ang) * n.surge, y: h.y - Math.sin(e.ang) * n.surge };
        prender(p, e.r + 4);
        e.x = p.x; e.y = p.y;
        const q = prever(m, 0.12), a = Math.atan2(q.y - p.y, q.x - p.x);
        e.olha = Math.cos(a) >= 0 ? 1 : -1;
        e.est = 'avisa'; e.t = n.aviso;
        evento(m, 'surge', { x: e.x, y: e.y });
        novoAviso(m, { forma: 'arco', x: e.x, y: e.y, r: n.raioGolpe, ang: a, abre: n.abre, t: n.aviso, dono: e.id, fonte: 'curupira', visual: 'talho' });
      }
      return;
    }
    if (e.est === 'avisa') {
      e.t -= dt;
      if (e.t <= 0) { e.est = 'fora'; e.t = n.fora; e.ficha = false; evento(m, 'bate', { x: e.x, y: e.y }); }
      return;
    }
    if (e.est === 'fora') {
      e.t -= dt;
      if (e.t <= 0) { e.pegadas = []; descansar(e, n.espera); evento(m, 'some', { x: e.x, y: e.y }); }
      return;
    }
    // escondido na mata, acompanha de longe
    e.lugar += dt * 0.6;
    const x = h.x + Math.cos(e.lugar) * n.ronda, y = h.y + Math.sin(e.lugar) * n.ronda;
    if (Math.hypot(x - e.x, y - e.y) > 6) andar(e, Math.atan2(y - e.y, x - e.x), n.vel, dt);
    if (!e.ficha) return;
    // escolhe um lado em que tanto o rastro quanto o susto caibam na arena
    let melhor = -1;
    for (let i = 0; i < 8; i++) {
      const a = m.sorte.entre(0, Math.PI * 2);
      const folga = Math.min(...[1, -1].flatMap((s) => { const px = h.x + Math.cos(a) * n.surge * s, py = h.y + Math.sin(a) * n.surge * s; return [px, py, B.arena.l - px, B.arena.a - py]; }));
      if (folga > melhor) { melhor = folga; e.ang = a; }
      if (folga > 20) break;
    }
    e.pegadas = [];
    e.est = 'rastro'; e.t = n.rastro;
    evento(m, 'rastro', { x: h.x, y: h.y });
  },

  // Fica atrás da horda. O apito cura, levanta e apressa os outros.
  caipora(m, e, dt) {
    const n = B.caipora, h = m.heroi, d = dist(e, h);
    e.relogio = (e.relogio ?? n.cada * 0.55) - dt;
    if (e.est === 'apita') {
      e.t -= dt;
      if (e.t > 0) return;
      e.est = 'anda'; e.relogio = n.cada;
      evento(m, 'apito', { x: e.x, y: e.y, r: n.alcance });
      for (const o of m.inimigos) {
        if (o === e || o.morto || o.est === 'nasce' || o.tipo === 'caipora' || dist(o, e) > n.alcance) continue;
        o.rapido = n.rapido;
        if (o.est === 'ossos') o.t = Math.min(o.t, 0.25);
        else o.vida = Math.min(o.vidaTotal, o.vida + n.cura);
      }
      return;
    }
    const outros = m.inimigos.some((/** @type {Inimigo} */ o) => o !== e && !o.morto && o.tipo !== 'caipora');
    if (outros && e.relogio <= 0) { e.est = 'apita'; e.t = n.apito; evento(m, 'vaiApitar', { x: e.x, y: e.y }); return; }
    const a = angulo(e, h);
    if (d < n.perto) {
      // recua escorregando pela borda: dá para alcançar
      let x = -Math.cos(a), y = -Math.sin(a); const f = 60;
      if (e.x < f) x += 1.2; if (e.x > B.arena.l - f) x -= 1.2; if (e.y < f) y += 1.2; if (e.y > B.arena.a - f) y -= 1.2;
      andar(e, Math.atan2(y, x), n.vel, dt);
    } else if (d > n.longe) andar(e, a, n.vel * 0.8, dt);
    else e.olha = h.x > e.x ? 1 : -1;
  },

  // Gigante de couro duro. Depois do golpe, a boca da barriga abre.
  mapinguari(m, e, dt) {
    const n = B.mapinguari, h = m.heroi, a = angulo(e, h);
    if (e.est === 'avisa') {
      e.t -= dt;
      if (e.t <= 0) { e.est = 'boca'; e.t = n.boca; e.ficha = false; e.pressa = 0; evento(m, 'patada', { x: e.x, y: e.y, ang: e.ang, r: n.raioGolpe }); }
      return;
    }
    if (e.est === 'boca') {
      e.t -= dt;
      if (e.t <= 0) descansar(e, n.espera);
      return;
    }
    e.ang += limitar(difAng(a, e.ang), -n.vira * dt, n.vira * dt);
    e.olha = Math.cos(e.ang) >= 0 ? 1 : -1;
    const d = dist(e, h);
    if (e.ficha && d < n.chega && noCampo(m, e) && Math.abs(difAng(a, e.ang)) < 0.6) {
      e.ang = a; e.est = 'avisa'; e.t = n.aviso;
      novoAviso(m, { forma: 'arco', x: e.x, y: e.y, r: n.raioGolpe, ang: a, abre: n.abre, t: n.aviso, dono: e.id, fonte: 'mapinguari', visual: 'talho' });
      return;
    }
    // rodeado de longe, perde a paciência e aperta o passo
    e.pressa = Math.min(1.6, (e.pressa || 0) + n.impaciencia * dt);
    const v = n.vel * (1 + e.pressa);
    if (d > n.chega * 0.7) { e.x += Math.cos(e.ang) * v * dt; e.y += Math.sin(e.ang) * v * dt; e.anda = true; }
  },

  // Roda, corre em linha e leva um poder. Alcançá-lo devolve.
  saci(m, e, dt) {
    const n = B.saci, h = m.heroi;
    if (e.est === 'foge') {
      e.t += dt; e.anda = true;
      const arranca = e.t < n.arranca; // sai de perto num redemoinho antes de provocar
      fugir(e, h, arranca ? { foge: n.arranque, provoca: 999 } : n, 0, e.t >= n.tempoFuga, dt);
      if (!arranca && dist(e, h) < n.pegar) { devolver(m, e); e.est = 'ri'; e.t = n.ri; e.tonto = n.tontura; return; }
      if (e.t >= n.tempoFuga && (e.x < 14 || e.x > B.arena.l - 14)) {
        // escapou: o poder volta mais fraco, ou não volta
        const p = e.roubou; e.roubou = null; e.morto = true;
        if (p && p.nivel > 1) m.mudarPoderes([...m.poderes, { id: p.id, nivel: p.nivel - 1 }]);
        evento(m, 'saciSai', { x: e.x, y: e.y, id: p && p.id, perdeu: !p || p.nivel < 2 });
      }
      return;
    }
    if (e.est === 'mira') {
      e.t -= dt; e.ang = Math.atan2(prever(m, 0.2).y - e.y, prever(m, 0.2).x - e.x); e.olha = Math.cos(e.ang) > 0 ? 1 : -1;
      if (e.t <= 0) {
        const f = ateBorda(e.x, e.y, e.ang, e.r), c = Math.min(n.comp, Math.hypot(f.x - e.x, f.y - e.y));
        e.alvo = { x: e.x + Math.cos(e.ang) * c, y: e.y + Math.sin(e.ang) * c };
        e.est = 'avisa'; e.t = n.aviso;
        novoAviso(m, { forma: 'faixa', x: e.x, y: e.y, x2: e.alvo.x, y2: e.alvo.y, larg: n.larg, t: n.aviso, dano: false, dono: e.id, fonte: 'saci', visual: 'linha' });
      }
      return;
    }
    if (e.est === 'avisa') {
      e.t -= dt;
      if (e.t <= 0) { e.est = 'dispara'; e.t = Math.hypot(e.alvo.x - e.x, e.alvo.y - e.y) / n.disparo; e.perto = 999; e.raspou = false; evento(m, 'vento', { x: e.x, y: e.y }); }
      return;
    }
    if (e.est === 'dispara') {
      e.t -= dt;
      andar(e, e.ang, n.disparo, dt);
      const d = dist(e, h);
      if (d < e.r + h.r && h.protecao <= 0) {
        e.raspou = true;
        const temChapeu = h.nivel.chapeu && h.chapeu.est === 'cabeca' && h.chapeu.t <= 0, l = m.poderes;
        if (temChapeu || l.length < 2) ferirHeroi(m, 'saci', n.aviso, e);
        else {
          // leva um poder em vez de um coração
          const p = m.sorte.um(l);
          e.roubou = { id: p.id, nivel: p.nivel };
          m.mudarPoderes(l.filter((/** @type {any} */ q) => q !== p));
          h.protecao = B.heroi.protecao;
          m.golpes.push({ fonte: 'saci', avisou: n.aviso, dx: e.x - h.x, dy: e.y - h.y });
          e.est = 'foge'; e.t = 0; e.ficha = false; e.ang = Math.atan2(e.y - h.y, e.x - h.x);
          evento(m, 'saciRouba', { x: h.x, y: h.y, id: p.id });
          return;
        }
      }
      if (d > e.perto && !e.raspou && e.perto < e.r + h.r + B.poderes.raspao.margem) { e.raspou = true; raspou(m, e); }
      e.perto = Math.min(e.perto, d);
      if (e.t <= 0) { e.est = 'ri'; e.t = n.ri; e.ficha = false; }
      return;
    }
    if (e.est === 'ri') { e.t -= dt; if (e.t <= 0) descansar(e, n.espera); return; }
    if (e.ficha && noCampo(m, e) && dist(e, h) > 55) { e.est = 'mira'; e.t = n.mira; return; }
    e.lugar += dt * 1.1;
    const x = h.x + Math.cos(e.lugar) * n.ronda, y = h.y + Math.sin(e.lugar) * n.ronda;
    if (Math.hypot(x - e.x, y - e.y) > 6) andar(e, Math.atan2(y - e.y, x - e.x), n.vel, dt);
  },

  // ------------------------------------------------------------------ Noite
  // Dois saltos seguidos: o primeiro empurra, o segundo pega quem gastou o espaço todo.
  lobisomem(m, e, dt) {
    const n = B.lobisomem, h = m.heroi;
    if (e.est === 'avisa') {
      e.t -= dt;
      if (e.t > 0) return;
      e.x = e.alvo.x; e.y = e.alvo.y;
      if (e.salto < 2) saltar(m, e); else { e.est = 'cansa'; e.t = n.cansa; e.ficha = false; }
      return;
    }
    if (e.est === 'cansa') { e.t -= dt; if (e.t <= 0) descansar(e, n.espera); return; }
    if (e.ficha && noCampo(m, e) && dist(e, h) < n.chega) { e.salto = 0; evento(m, 'uivo', { x: e.x, y: e.y, sangue: h.vida <= n.sangue }); saltar(m, e); return; }
    rondar(e, h, e.ficha ? 90 : n.ronda, n.vel, 0.7, dt);
  },

  // Joga poças de sono em volta do herói. Não fere: tira as saídas.
  cuca(m, e, dt) {
    const n = B.cuca, h = m.heroi, d = dist(e, h), a = angulo(e, h);
    if (e.est === 'avisa') {
      e.t -= dt;
      if (e.t <= 0) {
        for (const p of e.mira) m.pocas.push({ ...p, r: n.raioPoca, t: n.dura, total: n.dura });
        if (m.pocas.length > n.maximo) m.pocas.splice(0, m.pocas.length - n.maximo);
        evento(m, 'pocas', { x: e.x, y: e.y });
        descansar(e, n.espera);
      }
      return;
    }
    if (e.ficha && noCampo(m, e)) {
      e.est = 'avisa'; e.t = n.aviso;
      const g = h.andando ? h.rumo : m.sorte.entre(0, Math.PI * 2);
      e.mira = Array.from({ length: n.quantas }, (_, i) => { const b = g + (i - 1) * 1.25, p = { x: h.x + Math.cos(b) * n.afasta, y: h.y + Math.sin(b) * n.afasta }; prender(p, 16); return p; });
      for (const p of e.mira) novoAviso(m, { forma: 'circulo', x: p.x, y: p.y, r: n.raioPoca, t: n.aviso, dano: false, dono: e.id, fonte: 'cuca', visual: 'poca' });
      e.olha = h.x > e.x ? 1 : -1;
      return;
    }
    if (d < n.perto) {
      let x = -Math.cos(a), y = -Math.sin(a); const f = 60;
      if (e.x < f) x += 1.2; if (e.x > B.arena.l - f) x -= 1.2; if (e.y < f) y += 1.2; if (e.y > B.arena.a - f) y -= 1.2;
      andar(e, Math.atan2(y, x), n.vel, dt);
    } else if (d > n.longe || (e.ficha && !noCampo(m, e))) andar(e, a, n.vel * 1.3, dt);
    e.olha = h.x > e.x ? 1 : -1;
  },

  // Dá marradas. Ao cair, solta três cabritos: escolha bem a hora de derrubar.
  cabra(m, e, dt) {
    const n = B.cabra, h = m.heroi;
    if (e.est === 'avisa') {
      e.t -= dt;
      if (e.t <= 0) { e.est = 'dispara'; e.t = Math.hypot(e.alvo.x - e.x, e.alvo.y - e.y) / n.disparo; e.perto = 999; e.raspou = false; evento(m, 'dispara', { x: e.x, y: e.y }); }
      return;
    }
    if (e.est === 'dispara') {
      e.t -= dt;
      andar(e, e.ang, n.disparo, dt);
      const d = dist(e, h);
      if (d < e.r + h.r) { ferirHeroi(m, 'cabra', n.aviso, e); e.raspou = true; }
      if (d > e.perto && !e.raspou && e.perto < e.r + h.r + B.poderes.raspao.margem) { e.raspou = true; raspou(m, e); }
      e.perto = Math.min(e.perto, d);
      if (e.t <= 0) { e.est = 'ofega'; e.t = n.ofega; e.ficha = false; }
      return;
    }
    if (e.est === 'ofega') { e.t -= dt; if (e.t <= 0) descansar(e, n.espera); return; }
    if (e.ficha && noCampo(m, e) && dist(e, h) < n.chega) {
      const p = prever(m, 0.2), f = { x: 0, y: 0 };
      e.ang = Math.atan2(p.y - e.y, p.x - e.x); e.olha = Math.cos(e.ang) >= 0 ? 1 : -1;
      const lim = ateBorda(e.x, e.y, e.ang, e.r), c = Math.min(n.comp, Math.hypot(lim.x - e.x, lim.y - e.y));
      f.x = e.x + Math.cos(e.ang) * c; f.y = e.y + Math.sin(e.ang) * c;
      e.alvo = f; e.est = 'avisa'; e.t = n.aviso;
      novoAviso(m, { forma: 'faixa', x: e.x, y: e.y, x2: f.x, y2: f.y, larg: n.larg, t: n.aviso, dano: false, dono: e.id, fonte: 'cabra', visual: 'linha' });
      return;
    }
    rondar(e, h, e.ficha ? 100 : n.ronda, n.vel, -0.6, dt);
  },

  cabrito(m, e, dt) {
    const n = B.cabrito, h = m.heroi;
    if (e.est === 'avisa') { e.t -= dt; if (e.t <= 0) { e.x = e.alvo.x; e.y = e.alvo.y; e.est = 'cai'; e.t = n.descanso; e.ficha = false; } return; }
    if (e.est === 'cai') { e.t -= dt; if (e.t <= 0) descansar(e, m.sorte.entre(n.espera[0], n.espera[1])); return; }
    if (e.ficha && dist(e, h) < n.bote && noCampo(m, e)) {
      e.alvo = prever(m, n.antecipa); e.olha = e.alvo.x > e.x ? 1 : -1;
      e.est = 'avisa'; e.t = n.aviso;
      novoAviso(m, { forma: 'circulo', x: e.alvo.x, y: e.alvo.y, r: n.raioGolpe, t: n.aviso, dono: e.id, fonte: 'cabrito', visual: 'garra' });
      return;
    }
    if (e.ficha) andar(e, angulo(e, h), n.vel, dt); else rondar(e, h, 88, n.vel, e.id % 2 ? 1.3 : -1.3, dt);
  },

  // Invisível longe da luz. O grito avisa sempre, e o fogo do herói a prende no lugar.
  penada(m, e, dt) {
    const n = B.penada, h = m.heroi, d = dist(e, h);
    e.luz = Math.max(0, e.luz - dt);
    e.presa = m.fogos.some((/** @type {any} */ f) => !f.mal && Math.hypot(f.x - e.x, f.y - e.y) < n.luz + 8) || h.cobra.gomos.some((/** @type {any} */ g) => dist(g, e) < n.luz + 10)
      || m.velas.some((/** @type {any} */ v) => dist(v, e) < B.poderes.vela.raio);
    if (e.presa || d < n.ve || m.ventos.some((/** @type {any} */ v) => dist(v, e) < v.r)) e.luz = n.apaga;
    else for (let i = Math.max(0, h.trilha.length - n.passosDeLuz); i < h.trilha.length; i += 2) if (dist(h.trilha[i], e) < n.luz) { e.luz = n.apaga; break; }
    if (e.est === 'avisa') { e.t -= dt; if (e.t <= 0) { e.est = 'grita'; e.t = n.grita; e.ficha = false; evento(m, 'grito', { x: e.x, y: e.y, r: n.raioGolpe }); } return; }
    if (e.est === 'grita') { e.t -= dt; if (e.t <= 0) descansar(e, n.espera); return; }
    if (e.presa) { e.espera = Math.max(e.espera, 0.4); e.ficha = false; return; }
    if (e.ficha && d < n.chega && noCampo(m, e)) {
      e.est = 'avisa'; e.t = n.aviso; e.olha = h.x > e.x ? 1 : -1;
      novoAviso(m, { forma: 'circulo', x: e.x, y: e.y, r: n.raioGolpe, t: n.aviso, dono: e.id, fonte: 'penada', visual: 'grito' });
      return;
    }
    if (e.ficha) andar(e, angulo(e, h), n.vel, dt); else rondar(e, h, n.ronda, n.vel, 0.4, dt);
  },
};

/** Anda em roda do herói. @param {Inimigo} e @param {any} h @param {number} r @param {number} vel @param {number} giro @param {number} dt */
function rondar(e, h, r, vel, giro, dt) {
  e.lugar += dt * giro;
  const x = h.x + Math.cos(e.lugar) * r, y = h.y + Math.sin(e.lugar) * r;
  if (Math.hypot(x - e.x, y - e.y) > 7) andar(e, Math.atan2(y - e.y, x - e.x), vel, dt);
  else e.olha = h.x > e.x ? 1 : -1;
}

/** Marca o próximo salto do lobisomem. @param {Mundo} m @param {Inimigo} e */
function saltar(m, e) {
  const n = B.lobisomem, i = e.salto, t = (m.heroi.vida <= n.sangue ? n.comSangue : n.saltos)[i], p = prever(m, n.antecipa[i]);
  const a = Math.atan2(p.y - e.y, p.x - e.x), c = Math.min(n.longe, Math.hypot(p.x - e.x, p.y - e.y));
  e.alvo = { x: e.x + Math.cos(a) * c, y: e.y + Math.sin(a) * c };
  prender(e.alvo, e.r);
  e.olha = Math.cos(a) >= 0 ? 1 : -1; e.salto = i + 1; e.est = 'avisa'; e.t = e.t0 = t;
  novoAviso(m, { forma: 'circulo', x: e.alvo.x, y: e.alvo.y, r: n.raioGolpe, t, dono: e.id, fonte: 'lobisomem', visual: 'salto', deX: e.x, deY: e.y, vez: e.salto });
}

/** Não ocupa espaço no chão. @param {Inimigo} e */
const semCorpo = (e) => e.tipo === 'carcara' || e.tipo === 'curupira' || e.tipo === 'penada';

/** @param {Mundo} m @param {Inimigo} e @param {number} dt */
export function passoInimigo(m, e, dt) {
  e.anda = false;
  e.dor = Math.max(0, e.dor - dt);
  if (e.est === 'nasce') {
    e.t -= dt;
    if (e.t <= 0) e.est = 'anda';
    return;
  }
  if (e.kx || e.ky) {
    e.x += e.kx * dt; e.y += e.ky * dt;
    const f = Math.exp(-9 * dt);
    e.kx *= f; e.ky *= f;
    if (Math.abs(e.kx) + Math.abs(e.ky) < 4) e.kx = e.ky = 0;
  }
  if (e.tonto > 0) { e.tonto -= dt; prender(e, e.r); return; }
  // vela segura, apito apressa: muda só o andar, nunca o tempo dos avisos
  if (e.lento > 0) e.lento -= dt;
  if (e.rapido > 0) e.rapido -= dt;
  if (e.est === 'anda') dt *= (e.lento > 0 ? B.poderes.vela.freio : 1) * (e.rapido > 0 ? B.caipora.fator : m.ligeiro);
  if (e.espera > 0 && e.est === 'anda') e.espera -= dt;
  PASSOS[e.tipo](m, e, dt);
  prender(e, e.r);
}

/** Inimigos não se empilham. @param {Mundo} m */
export function separar(m) {
  const l = m.inimigos;
  for (let i = 0; i < l.length; i++) {
    const a = l[i];
    if (a.est !== 'anda' || semCorpo(a)) continue;
    for (let j = i + 1; j < l.length; j++) {
      const b = l[j];
      if (b.est !== 'anda' || semCorpo(b)) continue;
      const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r + 8;
      const q = dx * dx + dy * dy;
      if (q >= min * min || q === 0) continue;
      const d = Math.sqrt(q), f = (min - d) * 0.2;
      a.x -= (dx / d) * f; a.y -= (dy / d) * f;
      b.x += (dx / d) * f; b.y += (dy / d) * f;
    }
  }
}
