// @ts-check
// O rival: o seu último campeão atravessa a sala, rouba um prêmio e foge.
import { B } from './balanco.js';
import { dist, angulo, difAng, prender, limitar } from './conta.js';
import { evento } from './acoes.js';
import { somarPoder } from './poderes.js';
import { noAndar } from './partida.js';

/** @typedef {import('./acoes.js').Mundo} Mundo */

/** @param {Mundo} m */
function por(m) {
  const h = m.heroi, s = m.sorteRival;
  // o prêmio cai longe do herói, mas à vista
  let melhor = { x: B.arena.l / 2, y: B.arena.a / 2 }, nota = Infinity;
  for (let i = 0; i < 12; i++) {
    const p = { x: s.entre(60, B.arena.l - 60), y: s.entre(80, B.arena.a - 80) };
    const n = Math.abs(dist(p, h) - B.rival.distPremio) + (Math.abs(p.y - h.y) > 160 ? 60 : 0);
    if (n < nota) { nota = n; melhor = p; }
  }
  const tipo = h.vida < B.heroi.vida ? 'coracao' : 'nivel';
  const podem = m.poderes.filter((/** @type {any} */ p) => p.nivel < B.nivelMaximo);
  m.premio = { ...melhor, tipo: tipo === 'nivel' && !podem.length ? 'coracao' : tipo, poder: podem.length ? s.um(podem).id : null, est: 'chao', t: 0 };
  const lado = m.premio.x > h.x ? 1 : -1;
  m.rival = { x: lado > 0 ? B.arena.l - 14 : 14, y: limitar(m.premio.y + s.entre(-90, 90), 40, B.arena.a - 40), r: B.rival.raio, est: 'entra', t: 0, olha: -lado, ang: 0, vira: 0 };
  evento(m, 'rivalEntra', { x: m.rival.x, y: m.rival.y });
}

/** @param {Mundo} m @param {string} como */
function ganhar(m, como) {
  const p = m.premio, h = m.heroi;
  if (p.tipo === 'coracao') {
    if (h.vida < B.heroi.vida) h.vida++;
    else m.pontos += B.pontos.coracao;
  } else m.mudarPoderes(somarPoder(m.poderes, p.poder));
  m.pontos += B.pontos.premio;
  evento(m, 'premio', { x: h.x, y: h.y, premio: p.tipo, poder: p.poder, como });
  m.premio = null;
}

/**
 * Foge provocando: mantém distância, mas nunca some de vista.
 * @param {any} r @param {any} h @param {{foge:number, provoca:number}} n @param {number} lado @param {boolean} indoEmbora @param {number} dt
 */
export function fugir(r, h, n, lado, indoEmbora, dt) {
  let fx = r.x - h.x, fy = r.y - h.y;
  const d = Math.hypot(fx, fy) || 1, longe = d > n.provoca, chega = longe ? -1 : 1;
  fx = (fx / d) * chega + lado * (longe ? 0 : 0.35); fy = (fy / d) * chega;
  if (indoEmbora) {
    fx = r.x > B.arena.l / 2 ? 1 : -1; fy = 0;
  } else {
    const f = 90;
    if (r.x < f) fx += (f - r.x) / f * 1.6;
    if (r.x > B.arena.l - f) fx -= (r.x - B.arena.l + f) / f * 1.6;
    if (r.y < f) fy += (f - r.y) / f * 1.6;
    if (r.y > B.arena.a - f) fy -= (r.y - B.arena.a + f) / f * 1.6;
  }
  r.ang += limitar(difAng(Math.atan2(fy, fx), r.ang), -6 * dt, 6 * dt);
  const v = n.foge * (indoEmbora ? 1.6 : longe ? 0.8 : 1);
  r.x += Math.cos(r.ang) * v * dt; r.y += Math.sin(r.ang) * v * dt;
  if (Math.abs(Math.cos(r.ang)) > 0.2) r.olha = Math.cos(r.ang) > 0 ? 1 : -1;
}

/** @param {Mundo} m @param {number} dt */
export function passoRival(m, dt) {
  if (m.chefe) return;
  const h = m.heroi, n = B.rival;
  if (!m.rival) {
    // só entra depois que a pessoa já tem o primeiro poder
    if (!m.premioFeito && m.tempo >= n.quando[noAndar(m.sala) - 1] && !m.brinde) { m.premioFeito = true; por(m); }
    return;
  }
  const r = m.rival;
  if (r.est === 'saiu' || r.est === 'pego') { r.t += dt; if (r.t > 1) r.fora = true; return; }
  r.t += dt;
  if (r.est === 'entra') {
    if (dist(h, m.premio) < 24) {
      ganhar(m, 'antes'); m.feitos.antes++;
      r.est = 'foge'; r.t = n.tempoFuga; // perdeu a corrida: vai embora
      return;
    }
    const a = angulo(r, m.premio);
    r.x += Math.cos(a) * n.entra * dt; r.y += Math.sin(a) * n.entra * dt;
    r.olha = Math.cos(a) > 0 ? 1 : -1;
    if (dist(r, m.premio) < 12) {
      r.est = 'foge'; r.t = 0; m.premio.est = 'roubado';
      r.ang = angulo(h, r);
      evento(m, 'roubo', { x: r.x, y: r.y });
    }
    return;
  }
  // foge do herói, puxando para o lado que a pessoa costumava fugir
  const indoEmbora = r.t >= n.tempoFuga;
  fugir(r, h, n, m.campeao.habitos.lado || 0, indoEmbora, dt);
  if (m.premio && dist(r, h) < n.pegar) {
    m.pontos += n.pontos; m.feitos.pegou++;
    ganhar(m, 'pego');
    r.est = 'pego'; r.t = 0;
    evento(m, 'rivalPego', { x: r.x, y: r.y });
    return;
  }
  if (indoEmbora && (r.x < 12 || r.x > B.arena.l - 12)) {
    r.est = 'saiu'; r.t = 0;
    evento(m, 'rivalSai', { x: r.x, y: r.y, levou: !!m.premio });
    m.premio = null;
    return;
  }
  prender(r, 10);
}
