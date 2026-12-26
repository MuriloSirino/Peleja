// Uso: node .dev/robos.mjs [partidas por grupo] [--fundo]
// Divide as partidas entre os núcleos do computador (deixa um livre).
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { LENDAS } from '../js/regras/linhagem.js';
import { NIVEIS, jogar } from './robo.mjs';

if (!isMainThread) {
  const saida = workerData.map(({ nome, semente, campeao, op }) => {
    const r = jogar(nome, semente, campeao || LENDAS[0], op);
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
    const chefe = rs.filter((r) => r.sala === 5).length, v = rs.filter((r) => r.venceu).length;
    const t = [0, 1, 2, 3, 4].map((i) => media(rs.map((r) => r.tempos[i]).filter(Boolean)).toFixed(0)).join('/');
    const trav = rs.filter((r) => r.travou).length;
    console.log(rot.padEnd(22), 'chega', pc(chefe, rs.length), '| vence', pc(v, rs.length), '| do chefe', pc(v, chefe), '| s/sala', t.padEnd(14), '| 1º poder', media(rs.map((r) => r.primeiro).filter(Boolean)).toFixed(1) + 's', '| rival pego', pc(rs.reduce((a, r) => a + r.pegou, 0), rs.reduce((a, r) => a + r.pegou + r.fugiu, 0)), trav ? '| TRAVOU ' + trav : '');
  };
  const grupo = (nome, base, passo, campeao, op) => Array.from({ length: N }, (_, i) => ({ nome, semente: base + i * passo, campeao: Array.isArray(campeao) ? campeao[i % campeao.length] : campeao, op }));

  const nomes = Object.keys(NIVEIS);
  const todos = await rodar(nomes.flatMap((n) => grupo(n, 1000, 7919)));
  let campeoes = [];
  nomes.forEach((nome, k) => {
    const rs = todos.slice(k * N, (k + 1) * N);
    relato(nome, rs);
    if (nome !== 'mediano') return;
    campeoes = rs.filter((r) => r.campeao).map((r) => r.campeao);
    for (let s = 1; s <= 5; s++) {
      const q = {}, n = rs.filter((r) => r.sala >= s).length;
      for (const r of rs) for (const g of r.golpes) if (g.sala === s) q[g.fonte] = (q[g.fonte] || 0) + 1;
      console.log(`   sala ${s}: golpes por visita`, Object.entries(q).sort((a, b) => b[1] - a[1]).map(([f, v]) => `${f} ${(v / n).toFixed(2)}`).join(', '), '| perde aqui', pc(rs.filter((r) => r.sala === s && !r.venceu).length, n));
    }
  });
  if (process.argv.includes('--fundo')) {
    const l = campeoes.length ? campeoes : LENDAS;
    const ids = ['brasa', 'buscape', 'redemoinho', 'raspao', 'amolado', 'chapeu', 'terco', 'sino'];
    const f = await rodar([...grupo('mediano', 5e6, 31, l), ...ids.flatMap((id) => grupo('bom', 9e6, 77, null, { proibir: [id] })), ...grupo('bom', 2e6, 13)]);
    console.log('\nContra os próprios campeões:'); relato('mediano x campeões', f.slice(0, N));
    console.log('\nSem cada poder (nenhum pode ser obrigatório):');
    ids.forEach((id, i) => relato('bom sem ' + id, f.slice(N * (i + 1), N * (i + 2))));
    const chefe = [...todos.slice(3 * N), ...f.slice(-N)].filter((r) => r.sala === 5);
    relato('bom com fusão', chefe.filter((r) => r.fusoes.length)); relato('bom sem fusão', chefe.filter((r) => !r.fusoes.length));
  }
}
