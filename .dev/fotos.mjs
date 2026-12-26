// Tira as fotos de apresentação e gera a capa.png. Uso: node .dev/fotos.mjs <pasta>
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirNavegador, abrirJogo } from './piloto.mjs';
import { dadosVazios } from '../js/regras/salvar.js';
import { novaPartida } from '../js/regras/partida.js';

const pasta = process.argv[2] || 'fotos'; mkdirSync(pasta, { recursive: true });
const amb = await abrirNavegador(), P = (l) => l.map(([id, nivel]) => ({ id, nivel }));
const save = (sala, poderes, semente, mais = {}) => ({ ...dadosVazios(), partidas: 3, partida: { ...novaPartida(semente), sala, poderes: P(poderes) }, ...mais });
/** Joga e guarda a melhor foto segundo uma nota. */
async function melhor(j, nome, seg, nota) {
  let max = 0;
  for (let i = 0; i < seg * 5; i++) {
    const n = await j.ver(nota);
    if (n > max) { max = n; await j.foto(`${pasta}/${nome}.png`); }
    await j.pag.waitForTimeout(120);
  }
  console.log(nome, 'nota', max, j.erros.length ? j.erros : '');
}
const vivo = (j) => j.ver(() => { setInterval(() => { const h = __peleja.mundo.heroi; h.vida = Math.max(3, h.vida); }, 60); });
const cheia = () => { const m = __peleja.mundo, h = m.heroi; if (__peleja.estado !== 'jogo') return 0; const v = m.inimigos.filter((e) => Math.abs(e.x - h.x) < 165 && Math.abs(e.y - h.y) < 300 && e.est !== 'nasce'); return v.filter((e) => e.est !== 'ossos').length + new Set(v.map((e) => e.tipo)).size * 4 + Math.min(3, m.avisos.length) * 2 + (h.protecao > 0 ? -4 : 0); };
const TAREFAS = {
  async sala() { const j = await abrirJogo(amb, { dpr: 2, save: save(4, [['brasa', 2], ['redemoinho', 1], ['terco', 1]], 12) }); await j.pronto(); await j.tocar(); await j.robo('mediano'); await vivo(j); await melhor(j, 'sala-cheia', 24, cheia); },
  async sala3() { const j = await abrirJogo(amb, { dpr: 2, save: save(3, [['buscape', 1], ['chapeu', 1]], 21) }); await j.pronto(); await j.tocar(); await j.robo('iniciante'); await vivo(j); await melhor(j, 'sala-3', 24, cheia); },
  async rival() { const j = await abrirJogo(amb, { dpr: 2, save: save(2, [['sino', 1], ['raspao', 1]], 17) }); await j.pronto(); await j.tocar(); await j.robo('mediano'); await vivo(j); await melhor(j, 'rival', 30, () => { const m = __peleja.mundo, r = m.rival; if (!r || r.est !== 'foge' || !m.premio) return 0; const d = Math.hypot(r.x - m.heroi.x, r.y - m.heroi.y); return Math.abs(r.x - m.heroi.x) < 150 ? 300 - d + m.inimigos.length : 0; }); },
  async chefe() { const j = await abrirJogo(amb, { dpr: 2, save: save(5, [['raspao', 1], ['amolado', 2], ['chapeu', 1]], 31) }); await j.pronto(); await j.tocar(); await j.robo('mediano'); await vivo(j); await j.pag.waitForTimeout(3000); await melhor(j, 'chefe', 20, () => { const m = __peleja.mundo, c = m.chefe; if (!c || Math.abs(c.x - m.heroi.x) > 110 || Math.abs(c.y - m.heroi.y) > 230) return 0; const a = m.avisos.find((x) => x.dono === c.id && x.visual !== 'garra'); return a ? 10 + 20 * (1 - a.t / a.total) + (a.forma === 'arco' ? 6 : 0) + Math.min(6, Math.hypot(c.x - m.heroi.x, c.y - m.heroi.y) / 20) : 1; }); },
  async folheto() { const camp = { nome: 'Zefa do Rastro Aceso', poderes: P([['brasa', 3]]), habitos: { dist: 60, lado: 0, parado: 0 }, semente: 3, numero: 1 }; const j = await abrirJogo(amb, { dpr: 2, save: save(5, [['raspao', 2], ['amolado', 2], ['sino', 1], ['brasa', 1]], 61, { linhagem: [camp], vitorias: 1 }) }); await j.pronto(); await j.tocar(); await j.pag.waitForTimeout(500); await j.foto(`${pasta}/chefe-titulo.png`); await j.ver(() => { const m = __peleja.mundo; m.chefe.vida = 1; m.chefe.x = m.heroi.x + 40; m.chefe.y = m.heroi.y; m.chefe.est = 'passeia'; }); await j.f.waitForSelector('#fim.folheto.pode', { timeout: 9000 }); await j.foto(`${pasta}/folheto.png`); },
  async capa() {
    const ctx = await amb.nav.newContext({ viewport: { width: 512, height: 512 } }), p = await ctx.newPage(); await p.goto(amb.url + '/.dev/provas/capa.html'); await p.waitForFunction(() => document.title === 'pronta');
    await p.screenshot({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../capa.png') });
  },
};
const so = process.argv[3];
await Promise.all(Object.entries(TAREFAS).filter(([n]) => !so || so.split(',').includes(n)).map(async ([n, f]) => { try { await f(); } catch (e) { console.log(n, String(e).slice(0, 300)); process.exitCode = 1; } }));
await amb.fechar();
