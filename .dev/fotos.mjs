// Tira as fotos de apresentação e gera a capa.png. Uso: node .dev/fotos.mjs <pasta>
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirNavegador, abrirJogo } from './piloto.mjs';
import { dadosVazios } from '../js/regras/salvar.js';
import { novaPartida } from '../js/regras/partida.js';

const pasta = process.argv[2] || 'fotos'; mkdirSync(pasta, { recursive: true });
const amb = await abrirNavegador(), P = (l) => l.map(([id, nivel]) => ({ id, nivel }));
const save = (sala, poderes, semente, heroi = 'zefa', mais = {}) => ({ ...dadosVazios(), partidas: 3, melhorSala: sala, heroi, partida: { ...novaPartida(semente, false, heroi), sala, poderes: P(poderes) }, ...mais });
const abrir = async (dados) => { const j = await abrirJogo(amb, { dpr: 2, save: dados }); await j.pronto(); await j.tocar(); return j; };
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
/** Coleção de mentira, só para as fotos do baú. */
const colecao = () => { const N = [['Zefa do Boitatá', 'zefa', 'Donana da Noite Funda', 'zefa', [['brasa', 2], ['redemoinho', 1], ['terco', 3]]], ['Damião do Curral', 'damiao', 'Zefa do Boitatá', 'zefa', [['laco', 3], ['espinho', 2], ['sino', 1]]], ['Tião das Contas Bentas', 'tiao', 'Damião do Curral', 'damiao', [['terco', 3], ['pipa', 1]]], ['Quitéria dos Dois Punhais', 'quiteria', 'Tião das Contas Bentas', 'tiao', [['punhais', 3], ['fita', 2], ['vela', 1]]]]; return Array.from({ length: 8 }, (_, i) => { const [nome, heroi, , contra, p] = N[i % 4], q = N[(i + 3) % 4]; return { nome, heroi, lenda: false, marcos: [], semente: 90 + i * 41, numero: i + 1, poderes: P(p), habitos: { dist: 90, lado: 0, parado: 0 }, titulo: `A peleja de ${nome.split(' ')[0]} com ${q[1] === 'zefa' || q[1] === 'quiteria' ? 'a' : 'o'} ${q[0]}`, contra: q[1] || contra, ...(i > 3 ? { promessas: i - 3 } : {}), ...(i === 7 ? { fundo: 24 } : {}) }; }); };
const TAREFAS = {
  async bau() {
    const f = colecao(), j = await abrirJogo(amb, { dpr: 2, save: { ...dadosVazios(), partidas: 30, vitorias: 8, melhorSala: 24, derrubados: 640, folhetos: f, linhagem: f.slice(-3), promessas: ['cerco', 'ira'], proezas: { chapeu: 1, laco: 1, curral: 1, punhais: 1 } } }); await j.pronto();
    const ap = async (q) => { const b = await j.ver((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q); await j.tocar(...b); await j.pag.waitForTimeout(700); };
    await ap('#abrirBau'); await j.foto(`${pasta}/bau-folhetos.png`); await ap('[data-acao="folheto:7"]'); await j.foto(`${pasta}/bau-folheto.png`); await ap('[data-acao=voltar]'); await ap('[data-acao="aba:proezas"]'); await j.foto(`${pasta}/bau-proezas.png`); await ap('[data-acao="aba:promessas"]'); await j.foto(`${pasta}/bau-promessas.png`);
  },
  async fundo() { const j = await abrir(save(27, [['terco', 2], ['brasa', 2], ['sino', 2], ['amolado', 2]], 12, 'zefa', { vitorias: 1 })); await j.robo('mediano'); await vivo(j); await melhor(j, 'fundo', 24, cheia); },

  async mata() { const j = await abrir(save(8, [['laco', 2], ['brasa', 2], ['sino', 1]], 12, 'damiao')); await j.robo('mediano'); await vivo(j); await melhor(j, 'mata-cheia', 24, cheia); },
  async mata2() { const j = await abrir(save(9, [['vela', 2], ['terco', 2], ['balao', 1]], 29)); await j.robo('mediano'); await vivo(j); await melhor(j, 'mata-zefa', 24, cheia); },
  async saci() { const j = await abrir(save(8, [['sino', 1], ['raspao', 1]], 17)); await j.robo('iniciante'); await vivo(j); await melhor(j, 'saci', 30, () => { const m = __peleja.mundo, e = m.inimigos.find((x) => x.roubou); if (!e) return 0; const d = Math.hypot(e.x - m.heroi.x, e.y - m.heroi.y); return Math.abs(e.x - m.heroi.x) < 140 ? 400 - Math.abs(d - 130) : 1; }); },
  async volta() { const j = await abrir(save(7, [['laco', 2], ['espinho', 1]], 33, 'damiao')); await vivo(j); await j.ver(() => { const el = document.getElementById('mesa'), ev = (t, x, y) => el.dispatchEvent(new PointerEvent(t, { pointerId: 5, clientX: x, clientY: y, bubbles: true })); let a = 0; ev('pointerdown', 200, 400); setInterval(() => { a += 0.09; ev('pointermove', 200 + Math.cos(a) * 4000, 400 + Math.sin(a) * 4000); }, 33); }); await melhor(j, 'curral', 20, () => { const m = __peleja.mundo, k = m.currais[0]; return k && k.t > 0.3 ? 5 + k.presos.size * 6 + m.inimigos.length : 0; }); },
  async chefe() { const j = await abrir(save(10, [['raspao', 1], ['amolado', 2], ['chapeu', 1], ['vela', 1]], 31)); await j.robo('mediano'); await vivo(j); await j.pag.waitForTimeout(3000); await melhor(j, 'chefe-mata', 20, () => { const m = __peleja.mundo, c = m.chefe; if (!c || Math.abs(c.x - m.heroi.x) > 110 || Math.abs(c.y - m.heroi.y) > 230) return 0; const a = m.avisos.find((x) => x.dono === c.id && x.visual !== 'garra'); return a ? 10 + 20 * (1 - a.t / a.total) + (a.visual ? 6 : 0) + Math.min(6, Math.hypot(c.x - m.heroi.x, c.y - m.heroi.y) / 20) : 1; }); },
  async folheto() { const camp = { nome: 'Zefa do Rastro Aceso', heroi: 'zefa', poderes: P([['brasa', 3]]), habitos: { dist: 60, lado: 0, parado: 0 }, semente: 3, numero: 1 }; const j = await abrir(save(15, [['fita', 2], ['terco', 1], ['laco', 1], ['sino', 1]], 61, 'quiteria', { linhagem: [camp], vitorias: 1 })); await j.pag.waitForTimeout(500); await j.foto(`${pasta}/chefe-titulo.png`); await j.ver(() => { const m = __peleja.mundo; m.chefe.vida = 1; m.chefe.x = m.heroi.x + 40; m.chefe.y = m.heroi.y; m.chefe.est = 'passeia'; }); await j.f.waitForSelector('#fim.folheto', { timeout: 15000 }); await j.pag.waitForTimeout(1200); await j.foto(`${pasta}/folheto.png`); },
  async noite() { const j = await abrir(save(13, [['polvora', 2], ['pipa', 1], ['brasa', 1]], 12, 'tiao')); await j.robo('mediano'); await vivo(j); await melhor(j, 'noite-tiao', 24, cheia); },
  async noite2() { const j = await abrir(save(14, [['fita', 2], ['punhais', 1], ['sino', 1]], 29, 'quiteria')); await j.robo('mediano'); await vivo(j); await melhor(j, 'noite-quiteria', 24, cheia); },
  async tiao() { const j = await abrir(save(4, [['polvora', 1]], 21, 'tiao')); await j.robo('bom'); await vivo(j); await melhor(j, 'tiao', 22, () => { const m = __peleja.mundo, h = m.heroi; return h.batida > 0.6 && h.compasso > 0 ? h.compasso * 10 + Math.min(12, m.inimigos.filter((e) => Math.hypot(e.x - h.x, e.y - h.y) < 170).length * 2) : 0; }); },
  async herois() { const j = await abrir({ ...dadosVazios(), partidas: 3, melhorSala: 9, vistos: ['heroi_damiao', 'heroi_tiao', 'heroi_quiteria'] }); await j.f.waitForFunction(() => __peleja.mundo.outros.length === 3, null, { timeout: 9000 }); await j.pag.waitForTimeout(300); await j.foto(`${pasta}/herois.png`); },
  async chefe3() { const j = await abrir(save(15, [['pipa', 2], ['fita', 2], ['raspao', 1]], 31)); await j.robo('mediano'); await vivo(j); await j.pag.waitForTimeout(3000); await melhor(j, 'chefe-noite', 20, () => { const m = __peleja.mundo, c = m.chefe; if (!c || Math.abs(c.x - m.heroi.x) > 110 || Math.abs(c.y - m.heroi.y) > 230) return 0; const a = m.avisos.filter((x) => x.dono === c.id); return a.length ? 10 + a.length * 4 + 20 * (1 - a[0].t / a[0].total) + Math.min(6, Math.hypot(c.x - m.heroi.x, c.y - m.heroi.y) / 20) : 1; }); },
  async capa() {
    const ctx = await amb.nav.newContext({ viewport: { width: 512, height: 512 } }), p = await ctx.newPage(); await p.goto(amb.url + '/.dev/provas/capa.html'); await p.waitForFunction(() => document.title === 'pronta');
    await p.screenshot({ path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../capa.png') });
  },
};
const so = process.argv[3];
await Promise.all(Object.entries(TAREFAS).filter(([n]) => !so || so.split(',').includes(n)).map(async ([n, f]) => { try { await f(); } catch (e) { console.log(n, String(e).slice(0, 300)); process.exitCode = 1; } }));
await amb.fechar();
