import test from 'node:test';
import assert from 'node:assert/strict';
import { famaDepois } from '../../js/regras/fama.js';
import { B } from '../../js/regras/balanco.js';
import { criarMundo, passo, seguir, estreias, estreiasDaMata, estreiasDaNoite, montarOndas } from '../../js/regras/mundo.js';
import { andarDe, novaPartida, ofertas, proximaSala, trechoDe } from '../../js/regras/partida.js';
import { conferir, fechadosDe, PROEZAS } from '../../js/regras/proezas.js';
import { estreiaDoTrecho, MORADORES, PROMESSAS, valendo, visitas } from '../../js/regras/promessas.js';
import { LENDAS, fraquezaDe, coroar, chefeDoAndar, comArtigo, HEROIS, resumirHabitos, novoCampeao, titulo } from '../../js/regras/linhagem.js';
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
  o.tonto = 2; rodar(m, B.encantado.aviso + 0.05); assert.equal(o.est, 'ossos');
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
  assert.ok(avisou > 100); const niveis = (jeito, sala) => ofertas({ ...novaPartida(1, false, 'zefa', [], [], jeito), sala }, [])[0].niveis;
  assert.deepEqual([4, 5, 6].map((n) => niveis('braba', n)), [1, 2, 1], 'na Braba, o prêmio dobrado é o do chefe'); assert.equal(niveis('mansa', 4), 2);
});
test('os 16 poderes existem, quatro por família, e nenhuma fusão usa o mesmo poder duas vezes', () => {
  const f = {}; for (const p of Object.values(PODERES)) f[p.familia] = (f[p.familia] || 0) + 1;
  assert.deepEqual(f, { fogo: 4, vento: 4, ferro: 4, reza: 4 });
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
test('fama: sobe para quem não se fere, desce para quem apanha, e cada peleja tem o seu limite', () => {
  const p = (jeito, fama) => ({ ...novaPartida(4, false, 'damiao', [], [], jeito), fama });
  assert.equal(novaPartida(4).jeito, 'braba'); assert.equal(novaPartida(4).fama, 0); assert.equal(novaPartida(4, false, 'zefa', [], [], 'assombrada').fama, B.fama.comeca.assombrada);
  assert.equal(famaDepois(p('braba', 2), 0, 5), 3); assert.equal(famaDepois(p('braba', 2), 1, 4), 2); assert.equal(famaDepois(p('braba', 2), 2, 3), 1); assert.equal(famaDepois(p('braba', 4), 2, 1), 2); assert.equal(famaDepois(p('braba', 0), 4, 1), 0);
  assert.equal(famaDepois(p('mansa', 0), 0, 5), 0, 'a Mansa nunca aperta'); assert.equal(famaDepois(p('assombrada', 3), 4, 1), 3, 'a Assombrada não alivia abaixo do começo');
  assert.equal(famaDepois(p('braba', B.fama.teto.braba), 0, 5), B.fama.teto.braba); assert.ok(famaDepois(p('braba', B.fama.teto.braba), 0, 5, 1) > B.fama.teto.braba, 'mais fundo, sobe mais');
  const m = criarMundo(p('braba', 2), LENDAS[0]); m.escolha = { id: 'sino', niveis: 1 }; const q = proximaSala(m.partida, m); assert.equal(q.fama, 3); assert.equal(q.jeito, 'braba'); assert.equal(q.heroi, 'damiao');
});
test('fama aperta a sala sem passar dos limites: aviso, horda e tipos', () => {
  const com = (sala, fama) => criarMundo({ ...novaPartida(4, false, 'zefa', [], [], 'assombrada'), sala, fama, poderes: [{ id: 'sino', nivel: 1 }] }, LENDAS[0]), horda = (m) => m.ondas.reduce((n, o) => n + o.n, 0);
  for (const sala of [3, 7, 12, 14, 27, 44]) {
    const a = com(sala, 0), b = com(sala, 14); assert.ok(b.atacantes > a.atacantes || a.atacantes >= B.fundo.atacantesMaximo); assert.ok(horda(b) > horda(a)); assert.ok(horda(b) <= horda(a) * 2, `sala ${sala}: ${horda(a)} → ${horda(b)}`); assert.ok(b.folego <= B.fundo.folegoMaximo);
    assert.deepEqual([...new Set(b.ondas.map((o) => o.tipo))].sort(), [...new Set(a.ondas.map((o) => o.tipo))].sort(), 'fama não inventa bicho');
  }
  assert.ok(com(5, 9).chefe.vida > com(5, 0).chefe.vida);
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

// ---- Noite
test('na Noite, os quatro estreiam um por sala, sozinhos, com no máximo três tipos', () => {
  for (let s = 0; s < 200; s++) {
    assert.equal(new Set(estreiasDaNoite(s)).size, 4); const conhecidos = new Set(['corpo']);
    for (let sala = 11; sala <= 14; sala++) { const o = montarOndas({ ...novaPartida(s), sala }), t = new Set(o.map((x) => x.tipo)); assert.ok(t.size <= 3); assert.equal(o[0].n, 1); assert.ok(!conhecidos.has(o[0].tipo)); t.forEach((x) => conhecidos.add(x)); }
  }
});
test('lobisomem dá dois saltos seguidos e cansa; com o herói ferido, avisa por menos tempo', () => {
  const saltos = (vida) => { const m = vazio([], 11), e = pronto(m, 'lobisomem', 120, 0); m.heroi.vida = vida; m.heroi.golpeT = 99; const l = []; rodar(m, 2.4, (w) => { for (const q of w.eventos.splice(0)) if (q.tipo === 'aviso') l.push(q.t); w.heroi.protecao = 1; return { x: 0, y: 1 }; }); assert.equal(e.est, 'cansa'); return l; };
  const a = saltos(5), b = saltos(2); assert.equal(a.length, 2); assert.ok(b[0] < a[0] && b[1] < a[1]); assert.ok([...a, ...b].every((t) => t >= 0.6));
});
test('cuca joga poças que não ferem, mas deixam o passo pesado', () => {
  const m = vazio([], 11), e = pronto(m, 'cuca', 150, 0); m.heroi.golpeT = 99; rodar(m, 1.2, { x: 1, y: 0 }); assert.equal(m.pocas.length, 3); assert.equal(m.heroi.vida, 5); e.espera = 99;
  Object.assign(m.pocas[0], { x: m.heroi.x, y: m.heroi.y }); const x = m.heroi.x; rodar(m, 0.1, { x: 1, y: 0 }); assert.ok(m.heroi.x - x < 0.1 * B.heroi.vel * 0.6);
  rodar(m, B.cuca.dura + 0.1); assert.equal(m.pocas.length, 0);
});
test('cabra-cabriola se divide em três cabritos, que não se dividem mais', () => {
  const m = vazio([], 11), e = pronto(m, 'cabra', 200, 0); m.heroi.golpeT = 99; ferirInimigo(m, e, 999); const f = m.inimigos.filter((o) => o.tipo === 'cabrito'); assert.equal(f.length, 3);
  f.forEach((o) => ferirInimigo(m, o, 99)); assert.ok(f.every((o) => o.morto)); assert.equal(m.inimigos.filter((o) => !o.morto).length, 0);
});
test('alma penada: só é vista perto, na luz dos passos ou do fogo; o fogo a segura', () => {
  const m = vazio([], 11), e = pronto(m, 'penada', 150, 0); e.espera = 99; e.lugar = 0; m.heroi.golpeT = 99; passo(m, { x: 0, y: 0 }); assert.ok(!ferirInimigo(m, e, 1), 'longe, não existe');
  e.x = m.heroi.x + 60; passo(m, { x: 0, y: 0 }); assert.ok(ferirInimigo(m, e, 1), 'perto, aparece');
  const n = vazio([], 11), f = pronto(n, 'penada', 0, 0); f.espera = 99; n.heroi.golpeT = 99; rodar(n, 1, (w) => { Object.assign(f, { x: 280, y: 440, luz: 0 }); void w; return { x: 1, y: 0 }; }); passo(n, { x: 1, y: 0 }); assert.ok(f.luz > 0, 'o caminho recente ilumina');
  const q = vazio([{ id: 'brasa', nivel: 3 }], 11), g = pronto(q, 'penada', 60, 0); q.heroi.golpeT = 99; rodar(q, 0.9, { x: 0, y: 1 }); const c = q.fogos[0]; Object.assign(g, { x: c.x, y: c.y, est: 'anda' }); const x = g.x; rodar(q, 0.4, { x: 0, y: 1 }); assert.ok(g.presa); assert.ok(Math.abs(g.x - x) < 1);
});

// ---- Tião e Quitéria
test('Tião: virar na batida aumenta a onda; virar fora dela ou não virar, não', () => {
  const dancar = (fase, s = 6) => { const m = vazio([], 1, 'tiao'); let a = 0, virou = false; rodar(m, s, (w) => { const h = w.heroi, d = Math.abs(h.batida - fase) < 0.03; if (d && !virou) a += Math.PI / 2; virou = d; return { x: Math.cos(a), y: Math.sin(a) }; }); return m; };
  const certo = dancar(0.05), errado = dancar(B.tiao.batida / 2), reto = vazio([], 1, 'tiao'); rodar(reto, 3, { x: 1, y: 0 });
  assert.equal(certo.heroi.compasso, 4); assert.equal(errado.heroi.compasso, 0); assert.equal(reto.heroi.compasso, 0);
  const o = certo.eventos.filter((q) => q.tipo === 'sanfona'); assert.ok(o[o.length - 1].r > o[0].r * 1.4); assert.ok(o.length >= 7, 'uma onda por batida');
  const roda = vazio([], 1, 'tiao'); rodar(roda, 6, (w, i) => ({ x: Math.cos(i * 0.05), y: Math.sin(i * 0.05) })); assert.ok(roda.heroi.compasso <= 1, 'rodar sem parar não engana o ritmo');
});
test('Quitéria: quanto mais gente em volta, mais depressa e mais forte giram as ervas', () => {
  const dano = (n) => { const m = vazio([], 1, 'quiteria'), l = Array.from({ length: n }, (_, i) => { const a = i / n * 6.28, e = pronto(m, 'mapinguari', Math.cos(a) * 60, Math.sin(a) * 60); e.vida = 1e5; e.est = 'boca'; e.t = 99; return e; }); rodar(m, 3); return (1e5 - l[0].vida); };
  assert.ok(dano(5) > dano(1) * 1.5); const m = vazio([], 1, 'quiteria'); rodar(m, 0.1); assert.equal(m.heroi.ervas.length, 3);
});

// ---- poderes da Noite
test('Pólvora: quem cai deixa um monte; passar por cima estoura em cadeia', () => {
  const m = vazio([{ id: 'polvora', nivel: 1 }]); m.heroi.golpeT = 99; for (const d of [60, 110, 160]) { const e = pronto(m, 'corpo', d, 0); e.levantou = true; ferirInimigo(m, e, 99); } rodar(m, 0.6); assert.equal(m.polvoras.length, 3);
  const v = pronto(m, 'mapinguari', 190, 0); v.espera = 99; v.ang = 0; v.est = 'boca'; v.t = 99; rodar(m, 1.2, (w) => ({ x: w.heroi.x < 330 ? 1 : 0, y: 0 })); assert.equal(m.polvoras.length, 0); assert.equal(m.eventos.filter((q) => q.polvora).length, 3); assert.ok(v.vida < v.vidaTotal);
});
test('Pipa: a linha só corta esticada', () => {
  const m = vazio([{ id: 'pipa', nivel: 1 }]); m.heroi.golpeT = 999; rodar(m, 1); const e = pronto(m, 'caipora', 0, 60); e.tonto = 99; rodar(m, 0.5); assert.equal(e.vida, e.vidaTotal, 'parado, não corta');
  m.heroi.y = 300; m.heroi.pipa = null; e.x = 280; e.y = 440; rodar(m, 2, { x: 0, y: 1 }); assert.ok(e.vida < e.vidaTotal);
});
test('Punhais: passar no meio de dois fere os dois; passar por fora, não', () => {
  const caso = (dx) => { const m = vazio([{ id: 'punhais', nivel: 1 }]); m.heroi.golpeT = 999; const l = [-40, 40].map((x) => { const e = pronto(m, 'caipora', x + dx, 60); e.tonto = 99; return e; }); rodar(m, 0.8, { x: 0, y: 1 }); return l.filter((e) => e.vida < e.vidaTotal).length; };
  assert.equal(caso(0), 2); assert.equal(caso(70), 0);
});
test('Fita Benta: quando um amarrado cai, os outros sentem', () => {
  const m = vazio([{ id: 'fita', nivel: 1 }]); m.heroi.golpeT = 999; const l = [25, -25, 150].map((x) => { const e = pronto(m, 'caipora', x, 0); e.tonto = 99; return e; }); rodar(m, 0.1); assert.deepEqual(l.map((e) => e.fita), [true, true, false]);
  ferirInimigo(m, l[0], 999); rodar(m, 0.1); assert.equal(l[1].vidaTotal - l[1].vida, 12); assert.equal(l[2].vida, l[2].vidaTotal);
});
test('São João solta foguetes dos estouros, e a Rabiola amarra quem a linha corta', () => {
  const m = vazio([{ id: 'polvora', nivel: 1 }, { id: 'buscape', nivel: 1 }]); assert.ok(m.heroi.fusao.saojoao); m.heroi.golpeT = 99; const e = pronto(m, 'corpo', 40, 0); e.levantou = true; ferirInimigo(m, e, 99); rodar(m, 0.5); rodar(m, 0.4, { x: 1, y: 0 }); assert.ok(m.tiros.some((t) => t.fonte === 'saojoao'));
  const n = vazio([{ id: 'pipa', nivel: 1 }, { id: 'fita', nivel: 1 }]); n.heroi.golpeT = 999; n.heroi.y = 300; const o = pronto(n, 'caipora', 40, 140); o.tonto = 99; o.x = n.heroi.x + 42; rodar(n, 1.5, { x: 0, y: 1 }); void o; assert.ok(n.heroi.fusao.rabiola);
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
test('todo golpe de chefe funciona e a brecha sempre vem, com os quatro heróis', () => {
  const casos = [...Object.keys(PODERES).map((id) => [id, [id]]), ...Object.entries(FUSOES).map(([id, f]) => [id, f.de])];
  casos.forEach(([id, ps], k) => [{ dist: 60, lado: 0, parado: 0 }, { dist: 160, lado: 0, parado: 0 }, { dist: 95, lado: -1, parado: 0 }, { dist: 95, lado: 0, parado: 0.9 }].forEach((h, j) => {
    const heroi = Object.keys(HEROIS)[(k + j) % 4];
    const m = criarMundo({ ...novaPartida(7), sala: [5, 10, 15, 15][j] }, { ...LENDAS[0], heroi, poderes: ps.map((q) => ({ id: q, nivel: 3 })), habitos: h }), robo = criarRobo('bom', 1);
    m.heroi.vida = 99; let b = 0; const usados = new Set();
    for (let i = 0; i < 60 * 45; i++) { passo(m, robo(m)); m.chefe.vida = Math.max(m.chefe.vida, 200); if (m.chefe.golpe) usados.add(m.chefe.golpe); if (m.eventos.some((e) => e.tipo === 'brecha')) b++; m.eventos.length = 0; }
    assert.ok(b >= 2, `${id} ${JSON.stringify(h)}: brechas ${b}`); assert.ok(usados.has(id), id); assert.ok(usados.has(HEROIS[heroi].golpe));
  }));
});
test('ponto fraco vem do hábito', () => {
  assert.equal(fraquezaDe({ dist: 95, lado: 0.9, parado: 0 }), 'lado'); assert.equal(fraquezaDe({ dist: 95, lado: 0.1, parado: 0.5 }), 'parado');
  assert.equal(fraquezaDe({ dist: 50, lado: 0, parado: 0 }), 'perto'); assert.equal(fraquezaDe({ dist: 170, lado: 0, parado: 0 }), 'longe');
  assert.equal(resumirHabitos({ t: 10, dist: 900, n: 0, esq: 1, dir: 4, parado: 2 }).lado, 0.6);
});
test('vencer coroa o campeão, que vira o chefe do último andar', () => {
  let r, s = 1; do r = jogar('bom', s++); while (!r.venceu);
  const l = coroar([], r.campeao); assert.deepEqual(chefeDoAndar(l, 3).poderes, r.poderes); assert.deepEqual([chefeDoAndar(l, 1), chefeDoAndar(l, 2)], LENDAS.slice(0, 2), 'lugar vazio fica com a lenda');
  assert.equal(r.campeao.marcos.length, 3); assert.match(titulo(r.campeao), /^A peleja de Zefa com a Zefa /);
  assert.equal(coroar(coroar(coroar(l, r.campeao), r.campeao), r.campeao).length, 3);
});
test('linhagem: o mais novo no último andar, o anterior desce e usa só os poderes daquele andar', () => {
  const c = (nome, heroi) => ({ ...LENDAS[0], nome, heroi, lenda: false, marcos: [[{ id: 'brasa', nivel: 1 }], [{ id: 'brasa', nivel: 1 }, { id: 'terco', nivel: 3 }]], poderes: [{ id: 'brasa', nivel: 1 }, { id: 'terco', nivel: 3 }] });
  const l = coroar(coroar([], c('Zefa do Triz', 'zefa')), c('Damião do Curral', 'damiao'));
  // campeões da Etapa 2 só têm dois marcos: na Noite, valem os poderes do fim
  assert.equal(chefeDoAndar(l, 3).nome, 'Damião do Curral'); assert.equal(chefeDoAndar(l, 2).nome, 'Zefa do Triz'); assert.equal(chefeDoAndar(l, 1), LENDAS[0]);
  assert.equal(chefeDoAndar(l, 3).poderes.length, 2);
  const m3 = [1, 2, 3].map((n) => [{ id: 'brasa', nivel: n }]), t = ['A', 'B', 'C', 'D'].reduce((a, nome) => coroar(a, { ...c(nome, 'tiao'), marcos: m3 }), []);
  assert.deepEqual([1, 2, 3].map((a) => [chefeDoAndar(t, a).nome, chefeDoAndar(t, a).poderes[0].nivel]), [['B', 1], ['C', 2], ['D', 3]], 'o mais antigo no Sertão, cada um com os poderes daquele andar');
  assert.equal(titulo(chefeDoAndar(l, 3), 'damiao'), 'A peleja de Damião com o Damião do Curral'); assert.equal(comArtigo(LENDAS[1]), 'Firmino Laço-Verde');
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
    const r = jogar(nome, s * 97 + 5, [], { heroi: Object.keys(HEROIS)[s % 4] }); assert.ok(!r.travou, 'sala travou');
    for (const g of r.golpes) { n++; assert.ok(g.avisou >= 0.6, `${g.fonte} avisou só ${g.avisou}`); assert.ok(Math.abs(g.dx) < 300 && Math.abs(g.dy) < 300, `${g.fonte} de longe ${g.dx},${g.dy}`); }
  }
  assert.ok(n > 200);
});
test('justo também na Mata e na Noite, com muitos poderes', () => {
  const poderes = ['sino', 'brasa', 'terco', 'polvora'].map((id) => ({ id, nivel: 2 })); let n = 0;
  for (let s = 0; s < 40; s++) { const r = jogar('iniciante', s * 31 + 2, [], { heroi: Object.keys(HEROIS)[s % 4], sala: s % 2 ? 11 : 6, poderes }); assert.ok(!r.travou); for (const g of r.golpes) { n++; assert.ok(g.avisou >= 0.6, `${g.fonte} avisou só ${g.avisou}`); assert.ok(Math.abs(g.dx) < 300 && Math.abs(g.dy) < 300, g.fonte); } }
  assert.ok(n > 100);
});
test('ficar parado sempre perde, com qualquer herói', () => {
  for (let s = 0; s < 160; s++) { const r = jogar('parado', s, [], { heroi: Object.keys(HEROIS)[s % 4] }); assert.ok(!r.venceu && !r.travou); }
});

// ---- Etapa 4
const nada = (mais = {}) => ({ proezas: {}, derrubados: 0, ...mais });
test('o que está fechado não aparece nas portas, não é o primeiro poder e não funde', () => {
  const f = fechadosDe({}); assert.equal(f.length, 12);
  for (let s = 0; s < 300; s++) { const p = { ...novaPartida(s, false, 'zefa', f), sala: 2 + s % 13 }; assert.ok(!f.includes(p.primeiro)); for (const o of ofertas(p, [{ id: 'vela', nivel: 1 }])) { assert.ok(!f.includes(o.id)); assert.notEqual(o.fusao, 'procissao'); } }
  const l = [{ id: 'laco', nivel: 1 }, { id: 'espinho', nivel: 1 }]; assert.ok(resumir(l).fusao.curral); assert.ok(!resumir(l, ['curral']).fusao.curral);
  for (const fam of ['fogo', 'vento', 'ferro', 'reza']) assert.equal(Object.entries(PODERES).filter(([id, p]) => p.familia === fam && !f.includes(id)).length, 2, 'cada família começa com dois');
});
test('toda proeza abre algo que existe, e nenhuma mexe em vida ou dano', () => {
  for (const id of Object.keys(PROEZAS)) assert.ok(id in HEROIS || id in PODERES || id in FUSOES, id);
  const a = criarMundo(novaPartida(5), LENDAS[0]).heroi, b = criarMundo(novaPartida(5, false, 'zefa', fechadosDe({})), LENDAS[0]).heroi; assert.equal(a.vida, b.vida);
});
test('proeza do golpe: só conta quem cai no mesmo instante, pelo mesmo golpe', () => {
  const cair = (juntos) => { const m = vazio(); for (let i = 0; i < 10; i++) { ferirInimigo(m, pronto(m, 'corpo', 200, i * 3), 99, { fonte: 'sino' }); if (!juntos) m.tempo += 0.1; } return conferir(m, m.partida, nada()); };
  assert.ok(cair(true).includes('balao')); assert.ok(!cair(false).includes('balao')); assert.ok(!cair(true).includes('saojoao'));
});
test('proezas de sala: sem se ferir três vezes, um coração, soma e chefe', () => {
  const m = vazio([], 3); m.fase = 'portas'; m.partida.feitos.limpas = 2; assert.ok(conferir(m, m.partida, nada()).includes('laco')); m.feitos.feridas = 1; assert.ok(!conferir(m, m.partida, nada()).includes('laco'));
  m.heroi.vida = 1; assert.ok(conferir(m, m.partida, nada()).includes('vela')); m.fase = 'luta'; assert.ok(!conferir(m, m.partida, nada()).includes('vela'));
  assert.ok(!conferir(m, m.partida, nada({ derrubados: B.proezas.soma - 1 })).includes('fita')); m.derrubados = 1; assert.ok(conferir(m, m.partida, nada({ derrubados: B.proezas.soma - 1 })).includes('fita'));
  const c = vazio([{ id: 'pipa', nivel: 1 }, { id: 'fita', nivel: 1 }], 5); assert.deepEqual(conferir(c, c.partida, nada()).sort(), ['damiao', 'rabiola']); assert.deepEqual(conferir(c, c.partida, nada({ proezas: { damiao: 1, rabiola: 1 } })), [], 'não repete');
});
test('as contas das proezas passam de uma sala para outra', () => {
  const m = vazio([], 2); m.escolha = { id: 'sino', niveis: 1 }; m.feitos.sino = 4; let p = proximaSala(m.partida, m); assert.deepEqual(p.feitos, { limpas: 1, sino: 4 }); m.feitos.feridas = 1; p = proximaSala(p, m); assert.deepEqual(p.feitos, { limpas: 0, sino: 8 });
});
test('cada Promessa muda a descida', () => {
  const com = (l, sala) => ({ ...novaPartida(7, false, 'zefa', [], l), sala, poderes: [{ id: 'sino', nivel: 1 }] }), mundo = (l, sala) => criarMundo(com(l, sala), LENDAS[0]);
  assert.equal(mundo(['cerco'], 3).atacantes, mundo([], 3).atacantes + B.promessas.cerco);
  const enc = (l) => montarOndas(com(l, 3)).reduce((a, o) => a + o.e, 0); assert.ok(enc(['encanto']) > enc([]) + 5);
  assert.ok(mundo(['ira'], 5).chefe.bravo && !mundo([], 5).chefe.bravo);
  const portas = (l) => { const m = mundo(l, 2); m.ondas = []; m.premioFeito = true; passo(m, { x: 0, y: 0 }); return m.portas.length; }; assert.equal(portas(['porteira']), 2); assert.equal(portas([]), 3);
  const cura = (l) => { const m = mundo(l, 5); m.heroi.vida = 2; m.chefe.est = 'passeia'; m.chefe.vida = 0.1; ferirInimigo(m, m.chefe, 5); passo(m, { x: 0, y: 0 }); return m.heroi.vida; }; assert.equal(cura([]), 5); assert.equal(cura(['jejum']), 2);
  for (let s = 0; s < 100; s++) for (const sala of [2, 3, 7, 12]) { const p = { ...com(['visita'], sala), semente: s }, t = new Set(montarOndas(p).map((o) => o.tipo)), casa = MORADORES[andarDe(sala) - 1]; assert.ok([...t].some((q) => q !== 'corpo' && !casa.includes(q)), 'veio visita'); assert.ok(t.size <= 3); assert.ok(!visitas(p).includes('penada')); }
});
test('descida sem fim: os andares voltam, cada um cobra mais uma Promessa, e nada passa do limite', () => {
  assert.deepEqual([1, 5, 6, 15, 16, 20, 21, 26, 31].map(andarDe), [1, 1, 2, 3, 1, 1, 2, 3, 1]); assert.deepEqual([15, 16, 21].map(trechoDe), [0, 1, 2]);
  const p = novaPartida(3, false, 'zefa', [], ['ira']); assert.deepEqual(valendo({ ...p, sala: 15 }), ['ira']);
  let antes = 1; for (const sala of [16, 21, 26, 31, 36]) { const v = valendo({ ...p, sala }); assert.equal(v.length, ++antes); assert.equal(estreiaDoTrecho({ ...p, sala }), v[v.length - 1]); }
  assert.equal(valendo({ ...p, sala: 400 }).length, Object.keys(PROMESSAS).length); assert.equal(estreiaDoTrecho({ ...p, sala: 401 }), null);
  for (let s = 0; s < 60; s++) for (const sala of [16, 18, 22, 29, 44, 199]) { const o = montarOndas({ ...p, semente: s, sala }); assert.ok(o.length); assert.ok(new Set(o.map((q) => q.tipo)).size <= 3); assert.equal(o[0].n, 1, 'quem estreia vem sozinho'); assert.ok(o.every((q) => q.n <= 24 && q.e <= q.n)); }
  const vida = (sala) => criarMundo({ ...p, sala }, LENDAS[2]).chefe.vida; assert.ok(vida(20) > vida(15)); assert.ok(vida(5000) <= B.chefe.vidaMaxima[2] * B.fundo.vidaMaxima, 'chefe tem limite');
});
test('seguir depois da peleja final: cura, portas e sala 16', () => {
  const m = vazio([{ id: 'sino', nivel: 1 }], 15); m.heroi.vida = 1; m.chefe.est = 'passeia'; m.chefe.vida = 0.1; ferirInimigo(m, m.chefe, 5); passo(m, { x: 0, y: 0 }); assert.equal(m.fim, 'vitoria');
  seguir(m); assert.equal(m.fim, null); rodar(m, 2); assert.equal(m.fase, 'portas'); assert.equal(m.heroi.vida, 1 + B.chefe.cura);
  m.escolha = m.portas[0]; const p = proximaSala(m.partida, m); assert.equal(p.sala, 16); assert.equal(criarMundo(p, LENDAS[0]).andar, 1);
});
test('com tudo no máximo, a porta traz um coração', () => {
  const l = Object.keys(PODERES).map((id) => ({ id, nivel: 3 })), p = { ...novaPartida(2), sala: 40, vida: 2, poderes: l }, o = ofertas(p, l); assert.deepEqual(o.map((q) => q.id), ['coracao']);
  const m = criarMundo(p, LENDAS[0]); m.escolha = o[0]; const q = proximaSala(p, m); assert.equal(q.vida, 3); assert.equal(q.poderes.length, 16);
});
test('a descida sem fim termina para o robô bom, sem travar', () => {
  for (const s of [4000, 11919, 19838]) { const r = jogar('bom', s, [], { fundo: true }); assert.ok(!r.travou, 'travou na sala ' + r.sala); assert.ok(r.sala < 200); }
});

test('o aviso dos inimigos comuns começa folgado e encurta a cada andar', () => {
  const a = B.corpo.aviso; assert.equal(a.length, 3); assert.ok(a[0] > a[1] && a[1] > a[2] && a[2] >= B.avisoMinimo);
  for (const [sala, i] of [[2, 0], [7, 1], [12, 2], [17, 2]]) { const m = vazio([], sala); m.heroi.golpeT = 99; const e = pronto(m, 'corpo', 70, 0); e.ficha = true; for (let k = 0; k < 120 && e.est !== 'avisa'; k++) passo(m, { x: 0, y: 0 }); assert.equal(e.est, 'avisa'); assert.ok(Math.abs(e.t - a[i]) < 0.02, `sala ${sala}`); }
});

test('chefe encurralado na borda tropeça uma vez por sequência e volta a atacar', () => {
  const m = criarMundo({ ...novaPartida(7), sala: 10 }, { ...LENDAS[0], heroi: 'damiao', poderes: [{ id: 'brasa', nivel: 3 }], habitos: { dist: 160, lado: 0, parado: 0 } }); m.heroi.vida = 99; m.heroi.golpeT = 999;
  let tropecos = 0, golpes = 0, seguidos = 0, ant = '';
  for (let i = 0; i < 60 * 30; i++) { const c = m.chefe; if (i > 120) { m.heroi.x = c.x - 60; m.heroi.y = c.y; if (c.est === 'passeia') c.x = B.arena.l - 24; } passo(m, { x: 0, y: 0 }); m.heroi.vida = 99; for (const e of m.eventos) if (e.tipo === 'tropeca') { tropecos++; seguidos++; } if (c.golpe && c.golpe !== ant) { golpes++; seguidos = 0; } ant = c.golpe; m.eventos.length = 0; assert.ok(seguidos <= 2, 'preso em tropeços'); }
  assert.ok(tropecos >= 1); assert.ok(golpes >= 5, `só ${golpes} golpes`);
});
