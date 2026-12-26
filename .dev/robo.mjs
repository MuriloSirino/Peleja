// Robôs que jogam sem tela. Servem para ajustar números, não para medir diversão.
import { B } from '../js/regras/balanco.js';
import { criarMundo, passo, seguir } from '../js/regras/mundo.js';
import { andarDe, novaPartida, proximaSala, somarHabitos } from '../js/regras/partida.js';
import { criarSorteio, misturar } from '../js/regras/sorteio.js';
import { distAviso, vulneravel } from '../js/regras/acoes.js';
import { distSegmento } from '../js/regras/conta.js';
import { chefeDoAndar, novoCampeao } from '../js/regras/linhagem.js';

/** reacao: s até notar um perigo | atencao: chance de notar | ritmo: s entre decisões | tremor: erro na direção */
export const NIVEIS = {
  parado: { parado: true },
  iniciante: { reacao: 0.5, atencao: 0.45, ritmo: 0.36, tremor: 0.9, caca: 0.4, rival: 0.3 },
  mediano: { reacao: 0.42, atencao: 0.65, ritmo: 0.26, tremor: 0.6, caca: 0.7, rival: 0.6, danca: 0.45 },
  bom: { reacao: 0.32, atencao: 0.88, ritmo: 0.16, tremor: 0.3, caca: 1, rival: 0.9, danca: 0.8 },
  mestre: { reacao: 0.25, atencao: 0.96, ritmo: 0.12, tremor: 0.15, caca: 1, rival: 1, danca: 0.95 }, // só entra na medição das pelejas
};

export function criarRobo(nome, semente) {
  const n = NIVEIS[nome], s = criarSorteio(misturar(semente, 555));
  const notou = new Map();
  let t = 0, dir = { x: 0, y: 0 }, porta = -1, querRival = s.n() < (n.rival || 0);
  const ve = (id, idade) => {
    if (!notou.has(id)) notou.set(id, s.n() < n.atencao);
    return notou.get(id) && idade > n.reacao;
  };
  return (m) => {
    const h = m.heroi;
    if (m.fase === 'portas') {
      if (porta < 0) porta = s.ate(m.portas.length);
      const p = m.portas[porta];
      return { x: p.x - h.x, y: p.y - h.y };
    }
    if (n.parado) return { x: 0, y: 0 };
    t -= B.passo;
    if (t > 0) return dir;
    t = n.ritmo * s.entre(0.7, 1.3);
    // para onde quer ir
    let alvo = null, quer = 48;
    let melhor = 1e9;
    const longe = { damiao: 96, tiao: 58, quiteria: 24 }[h.tipo] || 48;
    for (const e of m.inimigos) {
      if (e.morto) continue;
      let d = Math.hypot(e.x - h.x, e.y - h.y);
      if (e.est === 'ossos') { if (d > 90) continue; d -= 30; } else if (!vulneravel(e)) d += 150;
      if (e.aberto || e.est === 'boca') d -= 400;
      if (e.tipo === 'caipora' && n.caca > 0.6) d -= 45;
      if (e.enc === 'santo') d -= 55 * n.caca; else if (e.guardado) d += 40;
      if (e.roubou) d -= 300 * n.rival;
      if (e.tipo === 'mapinguari' && e.est !== 'boca') d += 60;
      if (d < melhor) { melhor = d; alvo = e; quer = e.est === 'ossos' ? 0 : !vulneravel(e) ? 100 : e.roubou ? 0 : (e.tipo === 'chefe' && !e.aberto) || (e.tipo === 'mapinguari' && e.est !== 'boca') ? 135 : longe; }
    }
    if (h.golpeT > 0.25 && quer === 48 && !(alvo && (alvo.aberto || alvo.est === 'boca'))) quer = 88;
    if (m.brinde) { alvo = m.brinde; quer = 0; }
    if (querRival && m.premio && m.rival) { alvo = m.premio.est === 'chao' ? m.premio : m.rival; quer = 0; }
    if (h.chapeu.est === 'chao') { alvo = h.chapeu; quer = 0; }
    let nota = -1e9, sai = { x: 0, y: 0 };
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI * 2, par = i === 14;
      const vx = par ? 0 : Math.cos(a) * B.heroi.vel, vy = par ? 0 : Math.sin(a) * B.heroi.vel;
      let v = s.n() * 6;
      for (const q of [0.2, 0.45, 0.7]) {
        const x = Math.max(11, Math.min(B.arena.l - 11, h.x + vx * q)), y = Math.max(11, Math.min(B.arena.a - 11, h.y + vy * q));
        for (const r of m.avisos) if (r.fonte !== 'x' && ve(r.id, r.total - r.t)) { const d = distAviso(r, x, y); if (d < 14) v -= (40 - d) * (r.t < q + 0.25 ? 2.2 : 0.8); }
        for (const f of m.fogos) if (f.mal && Math.hypot(f.x - x, f.y - y) < 24) v -= 60;
        for (const c of m.cobras) for (const g of c.gomos) if (Math.hypot(g.x - x, g.y - y) < 34) v -= 60;
        for (const p of m.tiros) if (p.mal && ve(p.id, p.idade + n.reacao * 0.6) && distSegmento(x, y, p.x, p.y, p.x + p.vx * 0.5, p.y + p.vy * 0.5) < p.r + 20) v -= 70;
        for (const e of m.inimigos) if (e.est === 'dispara' && distSegmento(x, y, e.x, e.y, e.alvo.x, e.alvo.y) < 32) v -= 120;
        const perto = m.inimigos.filter((e) => e.est === 'anda' && e.tipo === 'corpo' && Math.hypot(e.x - x, e.y - y) < 60).length;
        if (perto > 2) v -= (perto - 2) * (h.tipo === 'quiteria' ? 5 : 14);
        for (const r of m.pocas) if (Math.hypot(r.x - x, r.y - y) < r.r) v -= 16;
        if (x < 45 || y < 45 || x > B.arena.l - 45 || y > B.arena.a - 45) v -= 14;
      }
      if (alvo) {
        const d = Math.hypot(alvo.x - h.x - vx * 0.35, alvo.y - h.y - vy * 0.35);
        v -= Math.abs(d - quer) * n.caca;
      }
      if (par) v -= 20;
      if (v > nota) { nota = v; const b = a + (s.n() - 0.5) * 2 * n.tremor; sai = par ? { x: 0, y: 0 } : { x: Math.cos(b), y: Math.sin(b) }; }
    }
    // Tião: sem perigo por perto, segura o rumo e só vira na batida
    if (h.tipo === 'tiao' && s.n() < (n.danca || 0) && !m.avisos.some((r) => ve(r.id, r.total - r.t) && distAviso(r, h.x, h.y) < 30)) {
      const falta = Math.min(h.batida, B.tiao.batida - h.batida);
      if (falta > B.tiao.janela * 0.8) { t = Math.max(0.02, h.batida - B.tiao.janela * 0.4); return dir; }
    }
    dir = sai;
    return dir;
  };
}

/** Joga uma partida inteira. */
export function jogar(nome, semente, linhagem = [], op = {}) {
  let p = novaPartida(semente, op.estreia, op.heroi, op.fechados, op.promessas, op.jeito);
  if (op.sala) { p.sala = op.sala; p.poderes = op.poderes; p.vida = op.vida || 5; }
  if (op.proibir) p.primeiro = op.proibir.includes(p.primeiro) ? (op.proibir.includes('sino') ? 'chapeu' : 'sino') : p.primeiro;
  const r = { sala: 1, venceu: false, tempos: [], golpes: [], poderes: [], primeiro: 0, pegou: 0, fugiu: 0, causa: '', pontos: 0, campeao: null, feitos: {}, derrubados: 0, vivos: 0, vidas: [], fusoes: [], travou: false, roubos: 0, famas: [] };
  for (;;) {
    const m = criarMundo(p, chefeDoAndar(linhagem, andarDe(p.sala))), robo = criarRobo(nome, misturar(semente, p.sala));
    let luta = 0;
    for (let i = 0; i < 60 * 180 && !m.fim; i++) {
      if (op.proibir && m.fase === 'portas') m.portas = m.portas.filter((q) => !op.proibir.includes(q.id));
      if (m.fase === 'portas' && !m.portas.length) { m.escolha = { id: p.poderes[0].id, niveis: 0 }; m.fim = 'porta'; break; }
      passo(m, robo(m));
      if (m.fase !== 'portas') luta = m.tempo;
      r.vivos = Math.max(r.vivos, m.inimigos.length);
      if (op.fundo && m.fim === 'vitoria') { r.venceu = true; r.campeao = novoCampeao(p, m, somarHabitos(p.habitos, m.habitos), 1); linhagem = [...linhagem, r.campeao].slice(-3); seguir(m); }
      for (const e of m.eventos) {
        if (e.tipo === 'poder' && !r.primeiro) r.primeiro = m.tempo;
        if (e.tipo === 'rivalPego') r.pegou++;
        if (e.tipo === 'rivalSai') r.fugiu++;
        if (e.tipo === 'saciRouba') r.roubos++;
      }
      m.eventos.length = 0;
    }
    r.sala = p.sala; r.tempos[p.sala - 1] = luta; r.vidas[p.sala - 1] = m.heroi.vida; r.pontos = m.pontos;
    r.derrubados += m.derrubados; r.famas[p.sala - 1] = p.fama;
    for (const k of ['golpe', 'encantado', 'triz', 'volta', 'sino', 'pegou', 'antes']) r.feitos[k] = Math.max(r.feitos[k] || 0, m.feitos[k]);
    r.feitos.limpas = Math.max(r.feitos.limpas || 0, p.feitos.limpas + (m.feitos.feridas || m.fim === 'derrota' ? 0 : 1)); r.feitos.sinos = p.feitos.sino + m.feitos.sino;
    if (m.fim === 'porta' && m.heroi.vida === 1) r.feitos.umCoracao = 1;
    for (const g of m.golpes) r.golpes.push({ ...g, sala: p.sala });
    r.poderes = m.poderes; r.fusoes = Object.keys(m.heroi.fusao).filter((f) => m.heroi.fusao[f]);
    if (!m.fim) { r.travou = true; r.onde = m; return r; }
    if (m.fim === 'derrota') { r.causa = m.heroi.ultimoGolpe; if (m.chefe) r.faltou = m.chefe.vida / m.chefe.vidaTotal; return r; }
    if (m.fim === 'vitoria') { r.venceu = true; r.campeao = novoCampeao(p, m, somarHabitos(p.habitos, m.habitos), 1); return r; }
    p = proximaSala(p, m);
  }
}
