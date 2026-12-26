// Uso: node .dev/robos.mjs [partidas por grupo] [--fundo] [--golpes [--bom]] [--heroi=zefa,tiao] [--quarta]
// --quarta: só o que a Etapa 4 trouxe (começo com poderes fechados, Promessas e descida sem fim).
// Divide as partidas entre os núcleos do computador (deixa um livre).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { PODERES } from '../js/regras/poderes.js';
import { fechadosDe } from '../js/regras/proezas.js';
import { PELEJAS } from '../js/regras/fama.js';
import { PROMESSAS } from '../js/regras/promessas.js';
import { NIVEIS, jogar } from './robo.mjs';

if (!isMainThread) {
  const saida = workerData.map(({ nome, semente, linhagem, op }) => {
    const r = jogar(nome, semente, linhagem || [], op);
    delete r.onde;
    return r;
  });
  parentPort.postMessage(saida);
} else {
  const N = +(process.argv[2] || 300);
  const pc = (a, b) => (b ? ((100 * a) / b).toFixed(0) + '%' : '-').padStart(5);
  const media = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
  /** Roda os trabalhos em paralelo e devolve na mesma ordem. */
  const rodar = async (trabalhos) => {
    const k = Math.max(1, os.cpus().length - 1), saida = new Array(trabalhos.length);
    await Promise.all(Array.from({ length: k }, (_, w) => new Promise((ok, erro) => {
      const meus = trabalhos.map((_, i) => i).filter((i) => i % k === w);
      if (!meus.length) return ok(null);
      const t = new Worker(fileURLToPath(import.meta.url), { workerData: meus.map((i) => trabalhos[i]) });
      t.on('message', (rs) => { rs.forEach((r, j) => { saida[meus[j]] = r; }); ok(null); });
      t.on('error', erro);
    })));
    return saida;
  };
  const relato = (rot, rs) => {
    const n = (s) => rs.filter((r) => r.sala >= s).length, v = rs.filter((r) => r.venceu).length;
    const t = Array.from({ length: 15 }, (_, i) => media(rs.map((r) => r.tempos[i]).filter(Boolean)).toFixed(0)).join('/');
    const trav = rs.filter((r) => r.travou).length;
    console.log(rot.padEnd(22), 'chefe 1', pc(n(5), rs.length), '| Mata', pc(n(6), rs.length), '| chefe 2', pc(n(10), rs.length), '| Noite', pc(n(11), rs.length), '| chefe 3', pc(n(15), rs.length), '| vence', pc(v, rs.length), '| s/sala', t, '| rival pego', pc(rs.reduce((a, r) => a + r.pegou, 0), rs.reduce((a, r) => a + r.pegou + r.fugiu, 0)), trav ? '| TRAVOU ' + trav : '');
  };
  const grupo = (nome, base, passo, linhagem, op) => Array.from({ length: N }, (_, i) => ({ nome, semente: base + i * passo, linhagem: linhagem ? [linhagem[i % linhagem.length], linhagem[(i * 7 + 3) % linhagem.length]] : null, op }));

  const heroi = (process.argv.find((a) => a.startsWith('--heroi=')) || '').slice(8);
  if (process.argv.includes('--pelejas')) {
    // o que cada peleja faz com quem começa do zero, e até onde vai a descida sem fim
    const gs = Object.keys(PELEJAS).flatMap((jeito) => ['iniciante', 'mediano', 'bom', 'mestre'].map((n) => ({ jeito, n })));
    const rs = await rodar(gs.flatMap(({ jeito, n }) => grupo(n, 4000, 7919, null, { jeito, heroi: heroi || 'zefa', fechados: fechadosDe({}), fundo: process.argv.includes('--fundo') })));
    gs.forEach(({ jeito, n }, i) => {
      const l = rs.slice(i * N, (i + 1) * N), s = l.filter((r) => r.venceu).map((r) => r.sala).sort((a, b) => a - b);
      relato(jeito + ' ' + n, l);
      if (process.argv.includes('--fundo') && s.length) console.log(`   sem fim: metade até a sala ${s[(s.length - 1) >> 1]}, máximo ${s[s.length - 1]}`);
    });
    process.exit(0);
  }
  if (process.argv.includes('--quarta')) {
    const ids = Object.keys(PROMESSAS), gs = [
      ['mediano no começo', 'mediano', { fechados: fechadosDe({}) }], ['iniciante no começo', 'iniciante', { fechados: fechadosDe({}) }], ['bom no começo', 'bom', { fechados: fechadosDe({}) }],
      ...ids.map((id) => ['bom, ' + PROMESSAS[id].nome, 'bom', { promessas: [id] }]), ['bom, as seis', 'bom', { promessas: ids }], ['bom, descida sem fim', 'bom', { fundo: true }], ['mediano, sem fim', 'mediano', { fundo: true }],
    ];
    const rs = await rodar(gs.flatMap(([, n, op]) => grupo(n, 4000, 7919, null, op)));
    gs.forEach(([rot, , op], i) => {
      const l = rs.slice(i * N, (i + 1) * N);
      if (!op.fundo) return relato(rot, l);
      const s = l.filter((r) => r.venceu).map((r) => r.sala).sort((a, b) => a - b), q = (p) => s[Math.floor((s.length - 1) * p)];
      console.log(rot.padEnd(22), `${s.length} venceram; pararam na sala: metade até ${q(0.5)}, 90% até ${q(0.9)}, máximo ${q(1)}`, l.some((r) => r.travou) ? '| TRAVOU' : '');
    });
    process.exit(0);
  }
  const nomes = Object.keys(NIVEIS).filter((n) => n !== 'mestre'), herois = heroi ? heroi.split(',') : ['zefa', 'damiao', 'tiao', 'quiteria'];
  const todos = await rodar(herois.flatMap((heroi) => nomes.flatMap((n) => grupo(n, 1000, 7919, null, { heroi }))));
  let campeoes = [];
  herois.forEach((heroi, j) => nomes.forEach((nome, k) => {
    const rs = todos.slice((j * nomes.length + k) * N, (j * nomes.length + k + 1) * N);
    relato(heroi + ' ' + nome, rs);
    if (nome === 'bom') campeoes.push(...rs.filter((r) => r.campeao).map((r) => r.campeao));
    if (nome !== (process.argv.includes('--bom') ? 'bom' : 'mediano') || !process.argv.includes('--golpes')) return;
    for (let s = 1; s <= 15; s++) {
      const q = {}, n = rs.filter((r) => r.sala >= s).length;
      if (n < 8) break;
      for (const r of rs) for (const g of r.golpes) if (g.sala === s) q[g.fonte] = (q[g.fonte] || 0) + 1;
      console.log(`   sala ${s}: golpes`, Object.entries(q).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([f, v]) => `${f} ${(v / n).toFixed(2)}`).join(', '), '| perde aqui', pc(rs.filter((r) => r.sala === s && !r.venceu).length, n), `(${n})`);
    }
  }));
  if (process.argv.includes('--fundo')) {
    const ids = Object.keys(PODERES);
    const f = await rodar([...grupo('mediano', 5e6, 31, campeoes), ...ids.flatMap((id) => grupo('bom', 9e6, 77, null, { proibir: [id] }))]);
    console.log('\nContra os próprios campeões:'); relato('mediano x campeões', f.slice(0, N));
    console.log('\nSem cada poder (nenhum pode ser obrigatório):');
    ids.forEach((id, i) => relato('bom sem ' + id, f.slice(N * (i + 1), N * (i + 2))));
  }
}
