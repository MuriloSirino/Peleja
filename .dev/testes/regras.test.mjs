import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../../js/regras/balanco.js';
import { criarMundo, passo, estreias, montarOndas } from '../../js/regras/mundo.js';
import { novaPartida, ofertas, proximaSala } from '../../js/regras/partida.js';
import { LENDAS, fraquezaDe, coroar, chefeDaVez, resumirHabitos, novoCampeao, titulo } from '../../js/regras/linhagem.js';
import { novoInimigo, ferirInimigo, novoAviso, novoTiro, distAviso, ferirHeroi } from '../../js/regras/acoes.js';
import { PODERES, somarPoder, resumir } from '../../js/regras/poderes.js';
import { jogar, criarRobo } from '../robo.mjs';

const vazio = (poderes = [], sala = 1) => {
  const p = { ...novaPartida(3, true), sala, poderes };
  const m = criarMundo(p, LENDAS[0]);
  if (sala < 5) { m.ondas = [{ t: 999, tipo: 'corpo', n: 1, e: 0 }]; m.premioFeito = true; }
  return m;
};
const rodar = (m, s, dir = { x: 0, y: 0 }) => { for (let i = 0; i < s * 60; i++) passo(m, typeof dir === 'function' ? dir(m, i) : dir); };
const pronto = (m, tipo, dx, dy, enc) => { const e = novoInimigo(m, tipo, m.heroi.x + dx, m.heroi.y + dy, enc); e.est = 'anda'; e.espera = 0; return e; };

test('a mesma semente dá a mesma partida', () => {
  const a = jogar('mediano', 42, LENDAS[0]), b = jogar('mediano', 42, LENDAS[0]);
  assert.deepEqual(a, b);
});
test('voltar ao começo da sala repete inimigos e prêmios', () => {
  const p = { ...novaPartida(9), sala: 3, poderes: [{ id: 'sino', nivel: 1 }] };
  assert.deepEqual(montarOndas(p), montarOndas(JSON.parse(JSON.stringify(p))));
  assert.deepEqual(ofertas(p, p.poderes), ofertas(p, p.poderes));
});
test('cada inimigo estreia sozinho e há no máximo três tipos por sala', () => {
  for (let s = 0; s < 200; s++) {
    const conhecidos = new Set(['corpo']);
    for (let sala = 1; sala <= 4; sala++) {
      const o = montarOndas({ ...novaPartida(s), sala });
      const tipos = new Set(o.map((x) => x.tipo));
      assert.ok(tipos.size <= 3);
      if (sala > 1) { assert.equal(o[0].n, 1); assert.ok(!conhecidos.has(o[0].tipo)); }
      tipos.forEach((t) => conhecidos.add(t));
      assert.equal(o.some((x) => x.e > 0), sala === 4);
    }
    assert.equal(new Set(estreias(s)).size, 3);
  }
});
test('corpo-seco levanta uma vez; pisar nos ossos acaba com ele', () => {
  const m = vazio(), e = pronto(m, 'corpo', 200, 0);
  ferirInimigo(m, e, 99); assert.equal(e.est, 'ossos');
  rodar(m, B.corpo.ossos + 0.1); assert.notEqual(e.est, 'ossos'); assert.ok(!e.morto);
  ferirInimigo(m, e, 99); assert.ok(e.morto, 'na segunda vez não levanta');
  const f = pronto(m, 'corpo', 60, 0); ferirInimigo(m, f, 99);
  rodar(m, 0.6, { x: 1, y: 0 }); assert.ok(f.morto, 'pisado');
});
test('mula avisa, dispara, bate na borda e fica tonta', () => {
  const m = vazio(), e = pronto(m, 'mula', 120, 0);
  let avisou = false, tonta = false;
  rodar(m, 4, (w) => { avisou ||= w.avisos.some((a) => a.fonte === 'mula'); tonta ||= e.est === 'tonta'; return { x: 0, y: -1 }; });
  assert.ok(avisou && tonta); assert.equal(m.heroi.vida, 5, 'sair da linha salva');
});
test('carcará acerta quem segue reto e erra quem vira', () => {
  const reto = vazio(); reto.heroi.x = 120; pronto(reto, 'carcara', -40, 0);
  rodar(reto, 2.4, { x: 1, y: 0 }); assert.equal(reto.heroi.vida, 4);
  const vira = vazio(); vira.heroi.x = 120; const e = pronto(vira, 'carcara', -40, 0);
  rodar(vira, 2.4, () => (e.est === 'avisa' ? { x: 0, y: 1 } : { x: 1, y: 0 })); assert.equal(vira.heroi.vida, 5);
});
test('cascavel só pega quem fica parado por perto', () => {
  const m = vazio(); pronto(m, 'cascavel', 60, 0); rodar(m, 1.5); assert.equal(m.heroi.vida, 4);
  const n = vazio(); pronto(n, 'cascavel', 60, 0); rodar(n, 1.5, { x: -1, y: 0 }); assert.equal(n.heroi.vida, 5);
});
test('jagunço recua e pode ser encurralado', () => {
  const m = vazio(), e = pronto(m, 'jagunco', 100, 0); e.espera = 99;
  rodar(m, 1, { x: 1, y: 0 }); assert.ok(e.x - m.heroi.x > 40 && e.x > 380);
  let menor = 999; rodar(m, 4, (w) => { menor = Math.min(menor, Math.hypot(e.x - w.heroi.x, e.y - w.heroi.y)); return { x: e.x - w.heroi.x, y: e.y - w.heroi.y }; });
  assert.ok(menor < 60 || e.morto);
});
test('encantado avisa e explode, ferindo também os outros', () => {
  const m = vazio(), e = pronto(m, 'corpo', 150, 0, true), o = pronto(m, 'corpo', 180, 0); o.espera = 9;
  m.heroi.golpeT = 99; ferirInimigo(m, e, 99);
  assert.ok(m.avisos.some((a) => a.fonte === 'encantado' && a.t >= 0.6));
  o.tonto = 2; rodar(m, 1); assert.equal(o.est, 'ossos');
});
test('golpe tira um coração e protege por cerca de 1 s', () => {
  const m = vazio();
  assert.ok(ferirHeroi(m, 'x', 1, m.heroi)); assert.ok(!ferirHeroi(m, 'x', 1, m.heroi)); assert.equal(m.heroi.vida, 4);
  rodar(m, 1.2); assert.ok(ferirHeroi(m, 'x', 1, m.heroi));
});
test('formas de ataque medem dentro e fora', () => {
  assert.ok(distAviso({ forma: 'circulo', x: 0, y: 0, r: 10 }, 5, 0) < 0);
  assert.ok(distAviso({ forma: 'faixa', x: 0, y: 0, x2: 100, y2: 0, larg: 20 }, 50, 15) > 0);
  assert.ok(distAviso({ forma: 'arco', x: 0, y: 0, r: 50, ang: 0, abre: 2 }, 30, 0) < 0);
  assert.ok(distAviso({ forma: 'arco', x: 0, y: 0, r: 50, ang: 0, abre: 2 }, -30, 0) > 0);
  assert.ok(distAviso({ forma: 'anel', x: 0, y: 0, r1: 20, r: 50 }, 5, 0) > 0);
});

// ---- poderes
test('todo poder faz alguma coisa visível', () => {
  const um = (id) => vazio([{ id, nivel: 1 }]);
  const viu = (m, t) => m.eventos.some((e) => e.tipo === t);
  let m = um('brasa'); rodar(m, 1, { x: 1, y: 0 }); assert.ok(m.fogos.length > 3); 
  m = vazio(); rodar(m, 1, { x: 1, y: 0 }); assert.equal(m.fogos.length, 0);
  m = um('buscape'); rodar(m, 0.5, { x: 1, y: 0 }); rodar(m, 0.1, { x: -1, y: 0 }); assert.ok(viu(m, 'buscape')); assert.ok(m.tiros[0].vx > 0, 'vai para trás');
  m = um('redemoinho'); rodar(m, 2, (_, i) => ({ x: Math.cos(i / 14), y: Math.sin(i / 14) })); assert.ok(viu(m, 'vento'));
  m = um('redemoinho'); rodar(m, 2, { x: 0, y: 1 }); assert.ok(!viu(m, 'vento'), 'andar reto não levanta vento');
  m = um('raspao'); novoTiro(m, { x: m.heroi.x - 60, y: m.heroi.y - 30, vx: 250, vy: 0, r: 5, mal: true, fonte: 'jagunco', avisou: 1 }); rodar(m, 0.6); assert.ok(viu(m, 'corte')); assert.equal(m.heroi.vida, 5);
  m = um('amolado'); rodar(m, 2, { x: 1, y: 0 }); assert.equal(m.heroi.carga, 1); rodar(m, 0.5); assert.equal(m.heroi.carga, 0, 'parar perde a carga');
  m = um('chapeu'); ferirHeroi(m, 'x', 1, m.heroi); assert.equal(m.heroi.vida, 5); assert.equal(m.heroi.chapeu.est, 'chao'); m.heroi.protecao = 0; ferirHeroi(m, 'x', 1, m.heroi); assert.equal(m.heroi.vida, 4);
  rodar(m, 2, (w) => (w.heroi.chapeu.est === 'chao' ? { x: w.heroi.chapeu.x - w.heroi.x, y: w.heroi.chapeu.y - w.heroi.y } : { x: 0, y: 0 })); assert.ok(viu(m, 'chapeuVolta'));
  m = um('terco'); rodar(m, 1, { x: 1, y: 0 }); assert.ok(m.heroi.roda > 50); rodar(m, 1); assert.ok(m.heroi.roda < 25);
  m = um('sino'); m.heroi.golpeT = 99; for (let i = 0; i < 8; i++) ferirInimigo(m, pronto(m, 'corpo', 250, 0), 99); passo(m, { x: 0, y: 0 }); assert.ok(viu(m, 'sino'));
});
test('fusões: Boitatá percorre o caminho e Corta-Vento atravessa a arena', () => {
  let m = vazio([{ id: 'brasa', nivel: 1 }, { id: 'redemoinho', nivel: 1 }]); let g0 = 0; rodar(m, 4, (w, i) => { g0 = Math.max(g0, w.heroi.cobra.gomos.length); return { x: Math.cos(i / 60), y: Math.sin(i / 60) }; });
  assert.ok(g0 > 6);
  for (const g of m.heroi.cobra.gomos) assert.ok(m.heroi.trilha.some((t) => t.x === g.x && t.y === g.y));
  m = vazio([{ id: 'raspao', nivel: 1 }, { id: 'amolado', nivel: 1 }]);
  novoAviso(m, { forma: 'circulo', x: m.heroi.x + 50, y: m.heroi.y, r: 30, t: 0.6, fonte: 'x' }); rodar(m, 0.7);
  const c = m.eventos.find((e) => e.tipo === 'corte' && e.fonte === 'cortavento'); assert.ok(c && Math.hypot(c.x2 - c.x, c.y2 - c.y) >= 559);
});
test('poder repetido sobe até o nível 3; três níveis da família dão bônus', () => {
  let l = []; for (let i = 0; i < 5; i++) l = somarPoder(l, 'brasa');
  assert.deepEqual(l, [{ id: 'brasa', nivel: 3 }]); assert.ok(resumir(l).bonus.fogo); assert.ok(!resumir([{ id: 'brasa', nivel: 2 }]).bonus.fogo);
});
test('as portas oferecem três poderes diferentes e avisam a fusão', () => {
  let avisou = 0;
  for (let s = 0; s < 300; s++) {
    const p = { ...novaPartida(s), sala: 2 }, l = [{ id: 'brasa', nivel: 1 }];
    const o = ofertas(p, l); assert.equal(new Set(o.map((x) => x.id)).size, 3);
    for (const x of o) { assert.equal(x.fusao, x.id === 'redemoinho' ? 'boitata' : null); if (x.fusao) avisou++; }
  }
  assert.ok(avisou > 100); assert.equal(ofertas({ ...novaPartida(1), sala: 4 }, [])[0].niveis, 2);
});
test('os 8 poderes existem, dois por família', () => {
  const f = {}; for (const p of Object.values(PODERES)) f[p.familia] = (f[p.familia] || 0) + 1;
  assert.deepEqual(f, { fogo: 2, vento: 2, ferro: 2, reza: 2 });
});

// ---- rival, chefe e linhagem
test('o rival rouba e foge; alcançá-lo devolve o prêmio', () => {
  const m = vazio([{ id: 'sino', nivel: 1 }]); m.premioFeito = false; m.heroi.vida = 3; m.tempo = 20;
  let roubou = false;
  rodar(m, 12, (w) => { roubou ||= w.eventos.some((e) => e.tipo === 'roubo'); return w.rival && !['saiu', 'pego'].includes(w.rival.est) && roubou ? { x: w.rival.x - w.heroi.x, y: w.rival.y - w.heroi.y } : { x: 0, y: 0 }; });
  assert.ok(roubou); assert.equal(m.heroi.vida, 4); assert.ok(m.eventos.some((e) => e.tipo === 'rivalPego'));
  const n = vazio([{ id: 'sino', nivel: 1 }]); n.premioFeito = false; n.tempo = 20; rodar(n, 14);
  assert.ok(n.eventos.some((e) => e.tipo === 'rivalSai' && e.levou));
});
test('a vida do chefe tem teto e ele usa os poderes do campeão', () => {
  const todos = Object.keys(PODERES).map((id) => ({ id, nivel: 3 }));
  const m = criarMundo({ ...novaPartida(1), sala: 5 }, { ...LENDAS[0], poderes: todos });
  assert.ok(m.chefe.vidaTotal <= B.chefe.vidaMaxima); assert.equal(m.chefe.golpes.length, 10);
  const n = criarMundo({ ...novaPartida(1), sala: 5 }, LENDAS[0]); assert.deepEqual([...n.chefe.golpes].sort(), ['amolado', 'brasa', 'sino']);
});
test('todo golpe de chefe funciona e a brecha sempre vem', () => {
  for (const id of Object.keys(PODERES)) for (const h of [{ dist: 60, lado: 0, parado: 0 }, { dist: 160, lado: 0, parado: 0 }, { dist: 95, lado: -1, parado: 0 }, { dist: 95, lado: 0, parado: 0.9 }]) {
    const m = criarMundo({ ...novaPartida(7), sala: 5 }, { ...LENDAS[0], poderes: [{ id, nivel: 3 }], habitos: h }), robo = criarRobo('bom', 1);
    m.heroi.vida = 99; let b = 0; const usados = new Set();
    for (let i = 0; i < 60 * 25; i++) { passo(m, robo(m)); m.chefe.vida = Math.max(m.chefe.vida, 200); if (m.chefe.golpe) usados.add(m.chefe.golpe); if (m.eventos.some((e) => e.tipo === 'brecha')) b++; m.eventos.length = 0; }
    assert.ok(b >= 2, `${id} ${JSON.stringify(h)}: brechas ${b}`); assert.ok(usados.has(id), id);
  }
});
test('ponto fraco vem do hábito', () => {
  assert.equal(fraquezaDe({ dist: 95, lado: 0.9, parado: 0 }), 'lado'); assert.equal(fraquezaDe({ dist: 95, lado: 0.1, parado: 0.5 }), 'parado');
  assert.equal(fraquezaDe({ dist: 50, lado: 0, parado: 0 }), 'perto'); assert.equal(fraquezaDe({ dist: 170, lado: 0, parado: 0 }), 'longe');
  assert.equal(resumirHabitos({ t: 10, dist: 900, n: 0, esq: 1, dir: 4, parado: 2 }).lado, 0.6);
});
test('vencer coroa o campeão, que vira o próximo chefe com os mesmos poderes', () => {
  let r, s = 1; do r = jogar('bom', s++, LENDAS[0]); while (!r.venceu);
  const l = coroar([], r.campeao); assert.equal(chefeDaVez(l), r.campeao); assert.deepEqual(r.campeao.poderes, r.poderes);
  assert.match(titulo(r.campeao), /^A peleja de Zefa com a Zefa /);
  assert.equal(coroar(coroar(coroar(l, r.campeao), r.campeao), r.campeao).length, 3);
});

// ---- justiça
test('justo: todo golpe avisa por 0,6 s ou mais e vem de dentro da tela', () => {
  let n = 0;
  for (let s = 0; s < 60; s++) for (const nome of ['iniciante', 'mediano']) {
    const r = jogar(nome, s * 97 + 5, LENDAS[0]); assert.ok(!r.travou, 'sala travou');
    for (const g of r.golpes) { n++; assert.ok(g.avisou >= 0.6, `${g.fonte} avisou só ${g.avisou}`); assert.ok(Math.abs(g.dx) < 300 && Math.abs(g.dy) < 300, `${g.fonte} de longe ${g.dx},${g.dy}`); }
  }
  assert.ok(n > 200);
});
test('ficar parado sempre perde', () => {
  for (let s = 0; s < 150; s++) { const r = jogar('parado', s, LENDAS[0]); assert.ok(!r.venceu && !r.travou); }
});
