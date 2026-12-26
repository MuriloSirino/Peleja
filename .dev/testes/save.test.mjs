import test from 'node:test';
import assert from 'node:assert/strict';
import { lerDados, dadosVazios, caber, LIMITE, VERSAO, MAX_FOLHETOS } from '../../js/regras/salvar.js';
import { novaPartida } from '../../js/regras/partida.js';
import { PROEZAS, fechadosDe } from '../../js/regras/proezas.js';
import { LENDAS } from '../../js/regras/linhagem.js';
import { criarPonte } from '../../js/ponte.js';
import { ABERTURAS, ABERTURAS_DE, FECHOS, FECHOS_DE, quadra, versoDoRival } from '../../js/regras/versos.js';
import { PODERES, FUSOES } from '../../js/regras/poderes.js';

const camp = { ...LENDAS[0], lenda: false, nome: 'Zefa do Triz', marcos: [LENDAS[0].poderes, LENDAS[0].poderes] };
test('o que foi salvo volta igual', () => {
  const d = { ...dadosVazios(), partida: { ...novaPartida(8, false, 'damiao'), sala: 23, marcos: [[{ id: 'sino', nivel: 1 }]], vida: 2, poderes: [{ id: 'sino', nivel: 2 }], fechados: ['laco', 'curral'], promessas: ['ira'], feitos: { limpas: 2, sino: 7 } }, linhagem: [{ ...camp, fechados: ['curral'] }], folhetos: [{ ...camp, titulo: 'A peleja de Zefa', contra: 'tiao', promessas: 2, fundo: 31 }], vistos: ['corpo'], vitorias: 1, melhorSala: 31, promessas: ['cerco', 'jejum'], derrubados: 77, proezas: { damiao: 1, tiao: 1, quiteria: 1, vela: 1 } };
  assert.deepEqual(lerDados(JSON.parse(JSON.stringify(d))).dados, d);
});
test('lixo não derruba o jogo', () => {
  for (const x of [null, 5, 'a', [], {}, { versao: 'x' }, { versao: 1, partida: { semente: NaN }, linhagem: [null, 3, { nome: 1 }], folhetos: 'z', vistos: [1, {}] }, { versao: 1, partida: { semente: 1, sala: 0, vida: 5 } }, { versao: 1, partida: { semente: 1, sala: 2, vida: 0 } }]) {
    const { dados } = lerDados(x); assert.equal(dados.versao, VERSAO); assert.equal(dados.partida, null); assert.deepEqual(dados.linhagem, []);
  }
  const { dados } = lerDados({ versao: 1, partida: { semente: 1, sala: 2, vida: 77, poderes: [{ id: '__proto__' }, { id: 'sino', nivel: 99 }, { id: 'sino' }] } });
  assert.equal(dados.partida.vida, 5); assert.deepEqual(dados.partida.poderes, [{ id: 'sino', nivel: 3 }]);
});
test('migra a versão antiga e respeita a mais nova', () => {
  assert.equal(lerDados({ campeao: camp }).dados.linhagem[0].nome, 'Zefa do Triz');
  assert.equal(lerDados({ versao: VERSAO + 1 }).futuro, true);
});
test('save da Etapa 1 continua valendo: linhagem, folhetos e partida', () => {
  const { marcos, ...antigo } = camp, { marcos: _m, heroi: _h, ...sala3 } = { ...novaPartida(8), sala: 3, vida: 2, poderes: [{ id: 'sino', nivel: 2 }] };
  const { dados: d } = lerDados({ versao: 1, partida: sala3, linhagem: [antigo], folhetos: [antigo, antigo], proezas: {}, vistos: ['corpo'], partidas: 9, vitorias: 2, melhorSala: 5, melhorPontos: 4321 });
  assert.equal(d.versao, VERSAO); assert.equal(d.linhagem[0].nome, 'Zefa do Triz'); assert.deepEqual(d.linhagem[0].marcos, [antigo.poderes]); assert.equal(d.folhetos.length, 2);
  assert.equal(d.partida.sala, 3); assert.equal(d.partida.heroi, 'zefa'); assert.deepEqual(d.partida.marcos, []); assert.equal(d.melhorPontos, 4321); assert.equal(d.vitorias, 2); void marcos;
});
test('save da Etapa 2 continua valendo, com Damião e a partida na Mata', () => {
  const c = { ...camp, heroi: 'damiao', nome: 'Damião do Curral' }, p = { ...novaPartida(8, false, 'damiao'), sala: 10, vida: 3, poderes: [{ id: 'laco', nivel: 2 }], marcos: [[{ id: 'laco', nivel: 1 }]] };
  const { dados: d, futuro } = lerDados({ ...dadosVazios(), versao: 2, heroi: 'damiao', partida: p, linhagem: [camp, c], folhetos: [camp, c], melhorSala: 10, vitorias: 2 });
  assert.ok(!futuro); assert.deepEqual(d.partida, p); assert.deepEqual(d.linhagem, [camp, c]); assert.equal(d.folhetos.length, 2); assert.equal(d.heroi, 'damiao'); assert.equal(d.melhorSala, 10);
});
test('a coleção nunca passa do limite', () => {
  const grande = { ...camp, nome: 'ã'.repeat(40), poderes: Object.keys(PODERES).map((id) => ({ id, nivel: 3 })) };
  const c = caber({ ...dadosVazios(), folhetos: Array(5000).fill(grande) });
  assert.ok(c.folhetos.length <= MAX_FOLHETOS); assert.ok(Buffer.byteLength(JSON.stringify(c)) < LIMITE);
});
test('ponte: erro no load não vira save vazio', async () => {
  let n = 0;
  const p = criarPonte({ load: async () => { if (++n < 3) throw new Error('rede'); return { a: 1 }; } });
  assert.deepEqual(await p.carregar(4000), { ok: true, dados: { a: 1 } });
  assert.deepEqual(await criarPonte({ load: async () => { throw new Error('x'); } }).carregar(500), { ok: false });
  assert.deepEqual(await criarPonte({ load: () => new Promise(() => {}) }).carregar(400), { ok: false });
  assert.deepEqual(await criarPonte({ load: async () => null }).carregar(400), { ok: true, dados: null });
});
test('ponte: no máximo 2 saves por segundo, sempre com o último, e insiste se falhar', async () => {
  const q = []; let falhar = true;
  const p = criarPonte({ save: async (d) => { q.push([Date.now(), d.n]); if (falhar) { falhar = false; throw new Error('x'); } } });
  for (let n = 1; n <= 20; n++) p.salvar({ n });
  await new Promise((r) => setTimeout(r, 3200));
  assert.equal(q[q.length - 1][1], 20); assert.ok(q.length <= 4); for (let i = 1; i < q.length; i++) assert.ok(q[i][0] - q[i - 1][0] >= 500);
});
test('ponte: start, score e complete na ordem, uma vez por partida', () => {
  const l = [], p = criarPonte({ ready: () => l.push('ready'), start: () => l.push('start'), score: (n) => l.push(n), complete: () => l.push('fim') });
  p.pronto(); p.pronto(); p.pontuar(3); p.comecar(); p.comecar(); p.pontuar(10); p.terminar(15); p.terminar(15); p.comecar();
  assert.deepEqual(l, ['ready', 'start', 10, 15, 'fim', 'start']);
});
test('versos: há fecho para cada poder e fusão, e as rimas batem', () => {
  for (const r of ['ao', 'ar']) {
    const fim = r === 'ao' ? /ão[.:]$/ : /ar[.:]$/;
    for (const a of [...ABERTURAS[r], ...Object.values(ABERTURAS_DE).flatMap((h) => h[r]), ...Object.values(FECHOS_DE).flatMap((h) => Object.values(h[r]))]) assert.match(a[1], fim);
    for (const id of [...Object.keys(PODERES), ...Object.keys(FUSOES)]) assert.match(FECHOS[r][id][1], fim);
  }
  for (let s = 0; s < 50; s++) assert.equal(quadra({ ...camp, semente: s }).length, 4);
  for (let s = 0; s < 50; s++) for (const p of Object.keys(PODERES)) {
    const q = (heroi) => quadra({ ...camp, heroi, semente: s, poderes: [{ id: p, nivel: 1 }] }).join(' ');
    for (const h of ['damiao', 'tiao']) assert.doesNotMatch(q(h), /Zefa|Quitéria|\bela\b|dela|facão/i);
    assert.doesNotMatch(q('quiteria'), /Zefa|Damião|Tião|\bele\b|dele|facão|ferrão/i);
  }
  assert.match(versoDoRival({ ...camp, habitos: { dist: 95, lado: 0.9, parado: 0 } })[0], /direita/);
});

test('versão 3: o que a pessoa já levou a uma vitória continua aberto; o resto vira proeza', () => {
  const velho = { nome: 'Damião do Curral', heroi: 'damiao', semente: 4, numero: 1, habitos: {}, marcos: [], poderes: [{ id: 'laco', nivel: 2 }, { id: 'espinho', nivel: 1 }, { id: 'pipa', nivel: 1 }] };
  const p = { ...novaPartida(8), sala: 7, poderes: [{ id: 'vela', nivel: 1 }] }; for (const k of ['fechados', 'promessas', 'feitos']) delete p[k];
  const { dados: d } = lerDados({ versao: 3, partida: p, linhagem: [velho], folhetos: [velho, { ...velho, numero: 2, heroi: 'zefa' }], proezas: {}, vistos: [], heroi: 'damiao', partidas: 5, vitorias: 2, melhorSala: 15, melhorPontos: 10 });
  assert.deepEqual(Object.keys(d.proezas).sort(), ['curral', 'damiao', 'espinho', 'laco', 'pipa', 'quiteria', 'tiao', 'vela']);
  assert.deepEqual(d.partida.fechados, [], 'a partida pela metade segue como estava'); assert.equal(d.partida.sala, 7);
  assert.equal(d.folhetos[0].titulo, 'A peleja de Damião com Donana da Noite Funda'); assert.equal(d.folhetos[1].contra, 'damiao'); assert.deepEqual(d.promessas, []);
  assert.ok(fechadosDe(d.proezas).includes('fita')); assert.ok(!fechadosDe(d.proezas).includes('laco'));
});
test('proezas e Promessas estranhas no save são ignoradas', () => {
  const { dados: d } = lerDados({ ...dadosVazios(), proezas: { laco: 1, __proto__: 1, toString: 1, vela: 'x', pipa: 7, xis: 1 }, promessas: ['ira', 'ira', 3, 'constructor'], vitorias: 0 });
  assert.deepEqual(d.proezas, { laco: 1 }); assert.deepEqual(d.promessas, [], 'Promessas só depois da primeira vitória');
  assert.deepEqual(lerDados({ ...dadosVazios(), vitorias: 1, promessas: ['ira', 'ira', 3, 'constructor'] }).dados.promessas, ['ira']);
  assert.ok(Object.keys(PROEZAS).length === 15);
});
test('60 folhetos cheios cabem no save sem cortar nenhum', () => {
  const f = { ...camp, marcos: [], nome: 'Quitéria dos Ramos Ligeiros', titulo: 'A peleja de Quitéria com a Quitéria dos Ramos Ligeiros', contra: 'quiteria', promessas: 6, fundo: 120, poderes: Object.keys(PODERES).map((id) => ({ id, nivel: 3 })) };
  const c = caber({ ...dadosVazios(), folhetos: Array(80).fill(f), linhagem: [f, f, f] }); assert.equal(c.folhetos.length, MAX_FOLHETOS); assert.ok(Buffer.byteLength(JSON.stringify(c)) < LIMITE);
});

test('versão 4: o Chapéu volta a ser de todos e ninguém perde o Espinho', () => {
  const { dados: d } = lerDados({ ...dadosVazios(), versao: 4, partidas: 3, partida: { ...novaPartida(8, false, 'zefa', ['chapeu', 'laco']), sala: 3 } });
  assert.equal(d.proezas.espinho, 1); assert.deepEqual(d.partida.fechados, ['laco']); const f = fechadosDe(d.proezas); assert.ok(!f.includes('chapeu') && !f.includes('espinho'));
  assert.ok(fechadosDe(dadosVazios().proezas).includes('espinho'), 'quem chega agora abre com a proeza');
});
test('versão 5: quem já jogava segue na Braba, sem fama; peleja e fama estranhas são consertadas', () => {
  const { jeito: _a, ...velho } = dadosVazios(), { jeito: _b, fama: _c, ...partida } = novaPartida(4);
  const { dados } = lerDados({ ...velho, versao: 5, partidas: 9, heroi: 'tiao', partida: { ...partida, sala: 7, vida: 3 } });
  assert.equal(dados.versao, VERSAO); assert.equal(dados.jeito, 'braba'); assert.equal(dados.heroi, 'tiao'); assert.equal(dados.partida.sala, 7); assert.equal(dados.partida.jeito, 'braba'); assert.equal(dados.partida.fama, 0);
  const ler = (jeito, fama) => { const p = lerDados({ ...dadosVazios(), jeito, partida: { ...novaPartida(4), jeito, fama } }).dados; return [p.jeito, p.partida.jeito, p.partida.fama]; };
  assert.deepEqual(ler('__proto__', 3), ['braba', 'braba', 3]); assert.deepEqual(ler('mansa', 50), ['mansa', 'mansa', 0]); assert.deepEqual(ler('assombrada', -4), ['assombrada', 'assombrada', 3]); assert.deepEqual(ler('assombrada', 7), ['assombrada', 'assombrada', 7]);
});
