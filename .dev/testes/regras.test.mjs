import test from 'node:test';
import assert from 'node:assert/strict';
import { B } from '../../js/regras/balanco.js';
import { criarMundo, passo, estreias, estreiasDaMata, montarOndas } from '../../js/regras/mundo.js';
import { novaPartida, ofertas, proximaSala } from '../../js/regras/partida.js';
import { LENDAS, fraquezaDe, coroar, chefeDoAndar, comArtigo, resumirHabitos, novoCampeao, titulo } from '../../js/regras/linhagem.js';
import { novoInimigo, ferirInimigo, novoAviso, novoTiro, distAviso, ferirHeroi } from '../../js/regras/acoes.js';
import { FUSOES, PODERES, somarPoder, resumir } from '../../js/regras/poderes.js';
import { jogar, criarRobo } from '../robo.mjs';

const vazio = (poderes = [], sala = 1, heroi = 'zefa') => {
  const p = { ...novaPartida(3, true, heroi), sala, poderes };
  const m = criarMundo(p, LENDAS[0]);
  if (!m.chefe) { m.ondas = [{ t: 999, tipo: 'corpo', n: 1, e: 0 }]; m.premioFeito = true; }
  return m;
};
const rodar = (m, s, dir = { x: 0, y: 0 }) => { for (let i = 0; i < s * 60; i++) passo(m, typeof dir === 'function' ? dir(m, i) : dir); };
const pronto = (m, tipo, dx, dy, enc) => { const e = novoInimigo(m, tipo, m.heroi.x + dx, m.heroi.y + dy, enc); e.est = 'anda'; e.espera = 0; return e; };

test('a mesma semente dá a mesma partida', () => {
  const a = jogar('mediano', 42), b = jogar('mediano', 42);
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
  const m = vazio(), e = pronto(m, 'corpo', 150, 0, 'fogo'), o = pronto(m, 'corpo', 180, 0); o.espera = 9;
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
test('os 12 poderes existem, três por família, e nenhuma fusão usa o mesmo poder duas vezes', () => {
  const f = {}; for (const p of Object.values(PODERES)) f[p.familia] = (f[p.familia] || 0) + 1;
  assert.deepEqual(f, { fogo: 3, vento: 3, ferro: 3, reza: 3 });
  const usados = Object.values(FUSOES).flatMap((x) => x.de); assert.equal(new Set(usados).size, usados.length);
});
test('balão: andar reto solta; andar em zigue-zague não', () => {
  const m = vazio([{ id: 'balao', nivel: 1 }]), e = pronto(m, 'corpo', 200, 0); e.tonto = 9; m.heroi.golpeT = 99;
  rodar(m, 1.6, { x: 1, y: 0 }); assert.ok(m.eventos.some((q) => q.tipo === 'balao'));
  const n = vazio([{ id: 'balao', nivel: 1 }]); rodar(n, 3, (_, i) => ({ x: 1, y: Math.floor(i / 24) % 2 ? 1 : -1 })); assert.ok(!n.eventos.some((q) => q.tipo === 'balao'));
});
const volta = (r) => (_, i) => ({ x: Math.cos(i / r), y: Math.sin(i / r) });
test('laço: só a volta fechada amarra, e só quem ficou dentro', () => {
  const m = vazio([{ id: 'laco', nivel: 1 }]); m.heroi.golpeT = 999;
  const dentro = pronto(m, 'mapinguari', 0, 50), fora = pronto(m, 'mapinguari', 0, 230); dentro.espera = fora.espera = 99; dentro.tonto = fora.tonto = 0.5;
  let t = 0; rodar(m, 2.8, (w, i) => { t = Math.max(t, dentro.tonto); return volta(20)(w, i); });
  assert.ok(m.eventos.some((q) => q.tipo === 'volta')); assert.ok(t > 1.5); assert.equal(fora.vida, fora.vidaTotal);
  const n = vazio([{ id: 'laco', nivel: 1 }]); rodar(n, 3, { x: 0, y: 1 }); assert.ok(!n.eventos.some((q) => q.tipo === 'volta'));
});
test('Curral: a volta vira cerca, fura e não deixa sair', () => {
  const m = vazio([{ id: 'laco', nivel: 1 }, { id: 'espinho', nivel: 1 }]); m.heroi.golpeT = 999; assert.ok(m.heroi.fusao.curral);
  const e = pronto(m, 'mapinguari', 0, 50); e.espera = 99;
  rodar(m, 2.6, volta(20)); assert.ok(m.currais.length); const v = e.vida; rodar(m, 0.8, { x: -1, y: 0 }); assert.ok(e.vida < v);
});
test('espinho nasce da freada, e a vela, da parada', () => {
  let m = vazio([{ id: 'espinho', nivel: 1 }]); rodar(m, 1, { x: 1, y: 0 }); assert.ok(!m.eventos.some((q) => q.tipo === 'espinhos')); rodar(m, 0.1); assert.ok(m.eventos.some((q) => q.tipo === 'espinhos'));
  m = vazio([{ id: 'vela', nivel: 1 }]); rodar(m, 1, { x: 1, y: 0 }); assert.equal(m.velas.length, 0); rodar(m, 0.6); assert.equal(m.velas.length, 1);
  rodar(m, 1, { x: 1, y: 0 }); rodar(m, 0.6); assert.equal(m.velas.length, 1, 'nível 1 mantém uma vela');
  m = vazio([{ id: 'vela', nivel: 3 }]); for (let i = 0; i < 4; i++) { rodar(m, 0.8, { x: i % 2 ? 1 : -1, y: i > 1 ? 1 : 0 }); rodar(m, 0.5); } assert.equal(m.velas.length, 3);
});
test('Procissão: cinco almas seguem o caminho e atacam', () => {
  const m = vazio([{ id: 'vela', nivel: 1 }, { id: 'sino', nivel: 1 }]); m.heroi.golpeT = 999; rodar(m, 2, { x: 1, y: 0 });
  assert.equal(m.heroi.almas.length, 5); const e = pronto(m, 'mapinguari', -60, 0); e.espera = 99; e.ang = 0; const v = e.vida; rodar(m, 2); assert.ok(e.vida < v);
});

// ---- Damião
test('o laço de Damião alcança longe, puxa e aperta mais quando há mais gente', () => {
  const dano = (n) => { const m = vazio([], 1, 'damiao'); const l = Array.from({ length: n }, (_, i) => pronto(m, 'corpo', 110, i * 14 - 20)); l.forEach((e) => { e.tonto = 9; e.vida = 99; }); passo(m, { x: 0, y: 0 }); assert.ok(m.eventos.some((q) => q.tipo === 'lacou')); const antes = l[0].x; rodar(m, 0.3); assert.ok(l[0].x < antes, 'puxou'); return 99 - l[0].vida; };
  assert.ok(dano(4) > dano(1));
  const z = vazio(); pronto(z, 'corpo', 110, 0).tonto = 9; passo(z, { x: 0, y: 0 }); assert.ok(!z.eventos.some((q) => q.tipo === 'facao'), 'o facão de Zefa não chega lá');
});
test('encostar em quem espera troca de herói, e a partida guarda a troca', () => {
  const p = novaPartida(4), m = criarMundo(p, LENDAS[0], 'damiao'); m.ondas = [{ t: 999, tipo: 'corpo', n: 1, e: 0 }];
  rodar(m, 1.2, (w) => (w.outro && w.outro.armado ? { x: w.outro.x - w.heroi.x, y: w.outro.y - w.heroi.y } : { x: 0, y: 0 }));
  assert.equal(m.heroi.tipo, 'damiao'); assert.equal(m.outro.heroi, 'zefa');
  m.escolha = { id: 'sino', niveis: 1 }; assert.equal(proximaSala(p, m).heroi, 'damiao');
  m.mudarPoderes([{ id: 'sino', nivel: 1 }]); rodar(m, 0.1); assert.equal(m.outro, null, 'depois do primeiro poder, vai embora');
  assert.equal(criarMundo({ ...p, sala: 2 }, LENDAS[0], 'damiao').outro, null);
});

// ---- Mata
test('na Mata, os quatro estreiam um por sala, sozinhos, com no máximo três tipos', () => {
  for (let s = 0; s < 200; s++) {
    assert.equal(new Set(estreiasDaMata(s)).size, 4); const conhecidos = new Set(['corpo']);
    for (let sala = 6; sala <= 9; sala++) { const o = montarOndas({ ...novaPartida(s), sala }), t = new Set(o.map((x) => x.tipo)); assert.ok(t.size <= 3); assert.equal(o[0].n, 1); assert.ok(!conhecidos.has(o[0].tipo)); t.forEach((x) => conhecidos.add(x)); }
  }
  const novos = [4, 6, 7].map((n) => B.encantos[n]); assert.ok(novos.every((l) => l.length === 1), 'cada encanto estreia sem mistura'); assert.equal(new Set(novos.flat()).size, 3);
});
test('curupira surge do lado oposto ao rastro; só então dá para acertar', () => {
  const m = vazio([], 6), e = pronto(m, 'curupira', 100, 0); m.heroi.golpeT = 99; rodar(m, 0.3); assert.equal(e.est, 'rastro'); assert.ok(!ferirInimigo(m, e, 5));
  const h = m.heroi; rodar(m, 1); const r = e.pegadas[e.pegadas.length - 1];
  assert.ok((r.x - h.x) * (e.x - h.x) + (r.y - h.y) * (e.y - h.y) < 0, 'lados opostos'); assert.equal(e.est, 'avisa'); assert.ok(ferirInimigo(m, e, 5));
  const fuga = vazio([], 6), f = pronto(fuga, 'curupira', 100, 0); let d = null;
  rodar(fuga, 2.4, () => { if (f.est === 'rastro') d = f.ang; return d === null ? { x: 0, y: 0 } : { x: Math.cos(d), y: Math.sin(d) }; }); assert.equal(fuga.heroi.vida, 5, 'andar para o lado das pegadas salva');
});
test('caipora apressa, cura e levanta os outros, mas não ataca', () => {
  const m = vazio([], 6), c = pronto(m, 'caipora', 0, 170), e = pronto(m, 'corpo', 60, 150), o = pronto(m, 'corpo', 90, 150); m.heroi.golpeT = 99; e.espera = o.espera = 99;
  o.vida = 1; ferirInimigo(m, e, 99); e.t = 50; o.vida = 3; c.relogio = 0.1; rodar(m, 1.05); assert.ok(o.rapido > 0 && o.vida > 3); rodar(m, 0.4); assert.notEqual(e.est, 'ossos');
  assert.ok(!m.avisos.some((a) => a.fonte === 'caipora'));
});
test('mapinguari resiste pela frente e sofre em dobro de boca aberta', () => {
  const m = vazio([], 6), e = pronto(m, 'mapinguari', 60, 0); e.ang = Math.PI; m.heroi.golpeT = 99;
  ferirInimigo(m, e, 10, { ang: 0 }); assert.equal(e.vidaTotal - e.vida, 10 * B.mapinguari.frente); let v = e.vida;
  ferirInimigo(m, e, 10, { ang: Math.PI }); assert.equal(v - e.vida, 10, 'pelas costas'); rodar(m, 1.2, { x: -1, y: 0 }); assert.equal(e.est, 'boca'); v = e.vida;
  ferirInimigo(m, e, 10, { ang: 0 }); assert.equal(v - e.vida, 20);
});
test('saci rouba um poder; alcançá-lo devolve; se fugir, o poder volta mais fraco', () => {
  const novo = (persegue) => { const m = vazio([{ id: 'sino', nivel: 2 }, { id: 'terco', nivel: 2 }], 6); m.heroi.golpeT = 999; const e = pronto(m, 'saci', 90, 0); m.heroi.rodaAng = 0;
    let roubou = 0; rodar(m, 16, (w) => { m.heroi.golpeT = 999; for (const o of w.inimigos) o.imune.terco = 1e9; if (w.eventos.some((q) => q.tipo === 'saciRouba')) roubou = 1; if (roubou && persegue && e.roubou) return { x: e.x - w.heroi.x, y: e.y - w.heroi.y }; if (roubou && !e.roubou) { e.espera = 99; } return { x: 0, y: 0 }; });
    assert.ok(roubou); assert.equal(m.heroi.vida, 5, 'leva o poder, não o coração'); return m; };
  const a = novo(true); assert.ok(a.eventos.some((q) => q.tipo === 'devolve')); assert.equal(a.poderes.reduce((s, p) => s + p.nivel, 0), 4);
  const b = novo(false); assert.ok(b.eventos.some((q) => q.tipo === 'saciSai')); assert.equal(b.poderes.reduce((s, p) => s + p.nivel, 0), 3);
});
test('encantados: um se divide em dois, outro guarda os vizinhos', () => {
  const m = vazio([], 6), e = pronto(m, 'corpo', 200, 0, 'dois'); m.heroi.golpeT = 99; ferirInimigo(m, e, 99);
  assert.ok(e.morto); const f = m.inimigos.filter((o) => o.mini); assert.equal(f.length, 2); f.forEach((o) => ferirInimigo(m, o, 99)); assert.ok(f.every((o) => o.morto), 'os pequenos não voltam');
  const n = vazio([], 7), s = pronto(n, 'corpo', 200, 0, 'santo'), v = pronto(n, 'corpo', 220, 0); n.heroi.golpeT = 99; s.tonto = v.tonto = 9; passo(n, { x: 0, y: 0 }); assert.ok(v.guardado);
  ferirInimigo(n, v, 10); assert.ok(v.vidaTotal - v.vida < 2); ferirInimigo(n, s, 999); passo(n, { x: 0, y: 0 }); assert.ok(!v.guardado);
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
  assert.ok(m.chefe.vidaTotal <= B.chefe.vidaMaxima[0]); assert.equal(m.chefe.golpes.length, Object.keys(PODERES).length + Object.keys(FUSOES).length);
  const n = criarMundo({ ...novaPartida(1), sala: 5 }, LENDAS[0]); assert.deepEqual([...n.chefe.golpes].sort(), ['amolado', 'brasa', 'sino']);
});
test('todo golpe de chefe funciona e a brecha sempre vem, com Zefa e com Damião', () => {
  const casos = [...Object.keys(PODERES).map((id) => [id, [id]]), ...Object.entries(FUSOES).map(([id, f]) => [id, f.de])];
  casos.forEach(([id, ps], k) => [{ dist: 60, lado: 0, parado: 0 }, { dist: 160, lado: 0, parado: 0 }, { dist: 95, lado: -1, parado: 0 }, { dist: 95, lado: 0, parado: 0.9 }].forEach((h, j) => {
    const heroi = (k + j) % 2 ? 'zefa' : 'damiao';
    const m = criarMundo({ ...novaPartida(7), sala: j % 2 ? 5 : 10 }, { ...LENDAS[0], heroi, poderes: ps.map((q) => ({ id: q, nivel: 3 })), habitos: h }), robo = criarRobo('bom', 1);
    m.heroi.vida = 99; let b = 0; const usados = new Set();
    for (let i = 0; i < 60 * 30; i++) { passo(m, robo(m)); m.chefe.vida = Math.max(m.chefe.vida, 200); if (m.chefe.golpe) usados.add(m.chefe.golpe); if (m.eventos.some((e) => e.tipo === 'brecha')) b++; m.eventos.length = 0; }
    assert.ok(b >= 2, `${id} ${JSON.stringify(h)}: brechas ${b}`); assert.ok(usados.has(id), id); assert.ok(usados.has(heroi === 'zefa' ? 'talho' : 'lacada'));
  }));
});
test('ponto fraco vem do hábito', () => {
  assert.equal(fraquezaDe({ dist: 95, lado: 0.9, parado: 0 }), 'lado'); assert.equal(fraquezaDe({ dist: 95, lado: 0.1, parado: 0.5 }), 'parado');
  assert.equal(fraquezaDe({ dist: 50, lado: 0, parado: 0 }), 'perto'); assert.equal(fraquezaDe({ dist: 170, lado: 0, parado: 0 }), 'longe');
  assert.equal(resumirHabitos({ t: 10, dist: 900, n: 0, esq: 1, dir: 4, parado: 2 }).lado, 0.6);
});
test('vencer coroa o campeão, que vira o chefe do último andar', () => {
  let r, s = 1; do r = jogar('bom', s++); while (!r.venceu);
  const l = coroar([], r.campeao); assert.deepEqual(chefeDoAndar(l, 2).poderes, r.poderes); assert.equal(chefeDoAndar(l, 1), LENDAS[0], 'lugar vazio fica com a lenda');
  assert.equal(r.campeao.marcos.length, 2); assert.match(titulo(r.campeao), /^A peleja de Zefa com a Zefa /);
  assert.equal(coroar(coroar(coroar(l, r.campeao), r.campeao), r.campeao).length, 3);
});
test('linhagem: o mais novo no último andar, o anterior desce e usa só os poderes daquele andar', () => {
  const c = (nome, heroi) => ({ ...LENDAS[0], nome, heroi, lenda: false, marcos: [[{ id: 'brasa', nivel: 1 }], [{ id: 'brasa', nivel: 1 }, { id: 'terco', nivel: 3 }]], poderes: [{ id: 'brasa', nivel: 1 }, { id: 'terco', nivel: 3 }] });
  const l = coroar(coroar([], c('Zefa do Triz', 'zefa')), c('Damião do Curral', 'damiao'));
  assert.equal(chefeDoAndar(l, 2).nome, 'Damião do Curral'); assert.equal(chefeDoAndar(l, 1).nome, 'Zefa do Triz');
  assert.deepEqual(chefeDoAndar(l, 1).poderes, [{ id: 'brasa', nivel: 1 }]); assert.equal(chefeDoAndar(l, 2).poderes.length, 2);
  assert.equal(titulo(chefeDoAndar(l, 2), 'damiao'), 'A peleja de Damião com o Damião do Curral'); assert.equal(comArtigo(LENDAS[1]), 'Firmino Laço-Verde');
});
test('vencer o chefe do Sertão devolve corações e abre as portas para a Mata', () => {
  const p = { ...novaPartida(5), sala: 5, vida: 2, poderes: [{ id: 'sino', nivel: 1 }] }, m = criarMundo(p, LENDAS[0]);
  m.heroi.vida = 2; rodar(m, B.chefe.entra + 0.2); m.heroi.vida = 2; m.chefe.vida = 1; m.chefe.aberto = true; ferirInimigo(m, m.chefe, 50); rodar(m, 2);
  assert.equal(m.fase, 'portas'); assert.equal(m.fim, null); assert.equal(m.heroi.vida, Math.min(5, 2 + B.chefe.cura)); assert.equal(m.portas.length, 3);
  m.escolha = m.portas[0]; const q = proximaSala(p, m); assert.equal(q.sala, 6); assert.deepEqual(q.marcos, [[{ id: 'sino', nivel: 1 }]]);
});

// ---- justiça
test('justo: todo golpe avisa por 0,6 s ou mais e vem de dentro da tela', () => {
  let n = 0;
  for (let s = 0; s < 60; s++) for (const nome of ['iniciante', 'mediano']) {
    const r = jogar(nome, s * 97 + 5, [], { heroi: s % 2 ? 'zefa' : 'damiao' }); assert.ok(!r.travou, 'sala travou');
    for (const g of r.golpes) { n++; assert.ok(g.avisou >= 0.6, `${g.fonte} avisou só ${g.avisou}`); assert.ok(Math.abs(g.dx) < 300 && Math.abs(g.dy) < 300, `${g.fonte} de longe ${g.dx},${g.dy}`); }
  }
  assert.ok(n > 200);
});
test('ficar parado sempre perde', () => {
  for (let s = 0; s < 150; s++) { const r = jogar('parado', s); assert.ok(!r.venceu && !r.travou); }
});
