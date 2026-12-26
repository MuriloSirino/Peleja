// @ts-check
// Os cinco inimigos do Sertão. Cada um pede um jeito diferente de andar.
import { B } from './balanco.js';
import { dist, angulo, ateBorda, prender, limitar } from './conta.js';
import { evento, novoAviso, novoTiro, novoFogo, ferirHeroi, ferirInimigo, noCampo, raspou, vulneravel } from './acoes.js';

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
    if (e.tipo === 'chefe') continue;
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
        e.est = 'avisa'; e.t = n.aviso;
        novoAviso(m, { forma: 'circulo', x: e.alvo.x, y: e.alvo.y, r: n.raioGolpe, t: n.aviso, dono: e.id, fonte: 'corpo', visual: 'garra' });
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
};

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
  if (e.espera > 0 && e.est === 'anda') e.espera -= dt;
  PASSOS[e.tipo](m, e, dt);
  prender(e, e.r);
}

/** Inimigos não se empilham. @param {Mundo} m */
export function separar(m) {
  const l = m.inimigos;
  for (let i = 0; i < l.length; i++) {
    const a = l[i];
    if (a.est !== 'anda' || a.tipo === 'carcara') continue;
    for (let j = i + 1; j < l.length; j++) {
      const b = l[j];
      if (b.est !== 'anda' || b.tipo === 'carcara') continue;
      const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r + 8;
      const q = dx * dx + dy * dy;
      if (q >= min * min || q === 0) continue;
      const d = Math.sqrt(q), f = (min - d) * 0.2;
      a.x -= (dx / d) * f; a.y -= (dy / d) * f;
      b.x += (dx / d) * f; b.y += (dy / d) * f;
    }
  }
}
