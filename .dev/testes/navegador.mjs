// Testes no Chromium, dentro da moldura que imita o Playloop.
// Uso: node .dev/testes/navegador.mjs [pasta para as fotos]
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { abrirNavegador, abrirJogo } from '../piloto.mjs';
import { dadosVazios } from '../../js/regras/salvar.js';
import { chefeDoAndar } from '../../js/regras/linhagem.js';
import { novaPartida } from '../../js/regras/partida.js';

const pasta = process.argv[2]; if (pasta) mkdirSync(pasta, { recursive: true });
const so = process.argv[3];
const amb = await abrirNavegador();
const P = (l) => l.map(([id, nivel]) => ({ id, nivel }));
const save = (sala, poderes, vida = 5, semente = 77, mais = {}) => ({ ...dadosVazios(), partidas: 3, partida: { ...novaPartida(semente), sala, vida, poderes: P(poderes) }, ...mais });
const nomes = (r) => r.map((x) => x[0]);
const TELAS = [[320, 440], [360, 445], [360, 640], [390, 844], [430, 930], [740, 360]];
const terminou = (j, t = 40000) => j.pag.waitForFunction(() => registro.some((r) => r[0] === 'complete'), null, { timeout: t });
const estado = (j) => j.ver(() => ({ e: __peleja.estado, sala: __peleja.mundo.sala, t: __peleja.mundo.tempo, vida: __peleja.mundo.heroi.vida, x: __peleja.mundo.heroi.x, y: __peleja.mundo.heroi.y }));
const quaseVencer = (j) => j.ver(() => { const m = __peleja.mundo, c = m.chefe; m.heroi.vida = 5; c.vida = 1; c.x = m.heroi.x + 40; c.y = m.heroi.y; c.est = 'passeia'; });
/** Toca no meio de um botão, com um toque de verdade. */
const apertar = async (j, q) => { if (q === '#abrirBau') q = '#abrirBau.on'; await j.f.waitForSelector(q, { timeout: 15000 }); if (q.includes('seguir') || q.includes('encerrar')) await j.pag.waitForTimeout(800); const b = await j.ver((q) => { const r = document.querySelector(q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q); await j.tocar(...b); await j.pag.waitForTimeout(120); };
const contar = async (j, n) => nomes(await j.registro()).filter((x) => x === n).length;
/** A moldura recebe o start por mensagem, um pouco depois. */
const comecou = async (j, n) => { await j.pag.waitForFunction((n) => registro.filter((r) => r[0] === 'start').length >= n, n, { timeout: 3000 }); assert.equal(await contar(j, 'start'), n); };
const lerSave = async (j) => { await j.pag.waitForTimeout(800); return j.pag.evaluate(() => JSON.parse(save)); };
const folheto = (i, mais = {}) => ({ nome: ['Zefa do Boitatá', 'Damião do Curral', 'Tião das Contas Bentas', 'Quitéria dos Dois Punhais'][i % 4], heroi: ['zefa', 'damiao', 'tiao', 'quiteria'][i % 4], lenda: false, marcos: [], semente: 100 + i * 37, numero: i + 1, poderes: P([['brasa', 2], ['redemoinho', 1], ['terco', 3], ['sino', 1], ['laco', 2]]), habitos: { dist: 90, lado: 0, parado: 0 }, titulo: 'A peleja de Quitéria com a Quitéria dos Ramos Ligeiros', contra: 'tiao', ...mais });
const veterano = (n = 9, mais = {}) => { const f = Array.from({ length: n }, (_, i) => folheto(i, i % 2 ? { promessas: 1 + i % 6, fundo: 16 + i } : {})); return { ...dadosVazios(), partidas: 20, vitorias: n, melhorSala: 15, derrubados: 412, folhetos: f, linhagem: f.slice(-3), proezas: { chapeu: 1, balao: 1 }, ...mais }; };
const sozinho = async (j) => { assert.deepEqual(j.erros, []); await j.fechar(); };

/** Nada escrito pode sair da tela nem entrar nos cantos do Playloop. */
const conferirTextos = (j, onde) => j.ver((onde) => {
  const L = innerWidth, A = innerHeight, ruins = [];
  for (const e of document.querySelectorAll('#fim.on *, #bau.on *, #abrirBau.on, #letreiro.on, #cartao.on, #abertura.on h1, #abertura.on svg, #abertura.escolhe #escolha *')) {
    if (!e.textContent.trim() && !['CANVAS', 'svg'].includes(e.tagName)) continue;
    const faixa = document.createRange(); faixa.selectNodeContents(e); const caixas = e.tagName === 'CANVAS' || e.tagName === 'svg' ? [e.getBoundingClientRect()] : [...faixa.getClientRects()];
    for (const r of caixas) {
      if (!r.width) continue;
      if (r.left < -1 || r.top < -1 || r.right > L + 1 || r.bottom > A + 1) ruins.push(`${onde}: ${e.tagName}.${e.className} sai da tela ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
      if (e.className === 'retrato') continue;
      if ((r.left < 64 && r.top < 104) || (r.right > L - 64 && r.top < 64)) ruins.push(`${onde}: "${e.textContent.slice(0, 20)}" invade o canto ${[r.left, r.top, r.right].map(Math.round)}`);
    }
  }
  return ruins;
}, onde);

/** Nenhuma linha do baú pode vazar do seu lugar nem passar por baixo dos botões. */
const linhasInteiras = (j, onde) => j.ver((onde) => { const pe = document.querySelector('#bau .nota, #bau .pe').getBoundingClientRect().top, r = []; for (const e of document.querySelectorAll('#bau .linha')) { const q = e.getBoundingClientRect(); if (e.scrollHeight > e.clientHeight + 2 || q.bottom > pe + 1) r.push(`${onde}: linha "${e.textContent.slice(0, 18)}" não cabe (${e.scrollHeight}/${e.clientHeight}, ${Math.round(q.bottom)}/${Math.round(pe)})`); } return r; }, onde);

const TESTES = {
  async 'abre pronto, sem start antes do toque; o primeiro toque já joga'() {
    const j = await abrirJogo(amb), externos = [];
    j.pag.on('request', (r) => { if (!r.url().startsWith(amb.url)) externos.push(r.url()); });
    await j.pronto(); await j.pag.waitForTimeout(400);
    assert.deepEqual(nomes(await j.registro()), ['load', 'ready']);
    await j.tocar(); await j.robo('bom');
    await j.f.waitForFunction(() => __peleja.mundo.poderes.length > 0, null, { timeout: 15000 });
    const q = await j.ver(() => ({ t: __peleja.mundo.tempo, n: __peleja.mundo.derrubados, p: __peleja.mundo.poderes }));
    assert.ok(q.t <= 10, `primeiro poder em ${q.t}`); assert.ok(q.n >= 5); assert.equal(q.p[0].id, 'brasa');
    const r = nomes(await j.registro()); assert.equal(r[2], 'start'); assert.equal(r.filter((x) => x === 'start').length, 1);
    assert.deepEqual(externos, []); await sozinho(j);
  },
  async 'arrastar anda, soltar para'() {
    const j = await abrirJogo(amb, { save: save(5, []) }); await j.pronto();
    const b = await (await j.pag.$('iframe')).boundingBox(), m = j.pag.mouse;
    const a = await estado(j); await m.move(b.x + 200, b.y + 600); await m.down(); await m.move(b.x + 260, b.y + 600, { steps: 3 }); await j.pag.waitForTimeout(500);
    const d = await estado(j); assert.ok(d.x > a.x + 40, `${a.x} → ${d.x}`); assert.ok(Math.abs(d.y - a.y) < 8);
    await m.up(); await j.pag.waitForTimeout(80); const e = await estado(j); await j.pag.waitForTimeout(250); const f = await estado(j); assert.ok(Math.abs(f.x - e.x) < 1); await sozinho(j);
  },
  async 'pausar para tudo e voltar espera um toque; girar não perde a partida'() {
    const j = await abrirJogo(amb, { save: save(2, [['sino', 1]]) }); await j.pronto(); await j.tocar(); await j.pag.waitForTimeout(700);
    await j.pag.click('#pausa'); await j.pag.waitForTimeout(150); const a = await estado(j); await j.pag.waitForTimeout(500); assert.equal((await estado(j)).t, a.t);
    await j.pag.click('#pausa'); await j.pag.waitForTimeout(400); assert.equal((await estado(j)).t, a.t, 'só volta com um toque');
    if (pasta) await j.foto(`${pasta}/retomar.png`);
    await j.pag.click('#gira'); await j.pag.waitForTimeout(400); const b = await estado(j); assert.equal(b.t, a.t); assert.equal(b.x, a.x);
    await j.tocar(300, 200); await j.pag.waitForTimeout(400); assert.ok((await estado(j)).t > a.t); await j.pag.click('#gira'); await j.pag.waitForTimeout(200); assert.equal((await estado(j)).sala, 2); await sozinho(j);
  },
  async 'nasce pausado: fica pronto e só joga depois'() {
    const j = await abrirJogo(amb, { busca: '?np=1' }); await j.pronto(); assert.equal((await estado(j)).t, 0);
    await j.tocar(); await j.pag.waitForTimeout(200); assert.ok(!nomes(await j.registro()).includes('start'));
    await j.pag.click('#pausa'); await j.pag.waitForTimeout(150); await j.tocar(); await j.pag.waitForTimeout(400); assert.ok((await estado(j)).t > 0); await sozinho(j);
  },
  async 'som: nada antes do toque, obedece ao mudo'() {
    const j = await abrirJogo(amb, { save: save(1, []) }); await j.pronto(); const s = () => j.ver(() => __peleja.som.estado());
    assert.equal((await s()).criado, false); await j.tocar(); await j.pag.waitForTimeout(150); assert.equal((await s()).criado, false, 'começa mudo');
    await j.pag.click('#som'); await j.pag.waitForTimeout(100); await j.tocar(); await j.pag.waitForTimeout(700); const a = await s(); assert.equal(a.estado, 'running'); assert.ok(a.passo > 1, 'a música anda');
    await j.pag.click('#som'); await j.pag.waitForTimeout(250); assert.equal((await s()).estado, 'suspended');
    await j.pag.click('#som'); await j.pag.waitForTimeout(250); assert.equal((await s()).estado, 'running'); await j.pag.click('#pausa'); await j.pag.waitForTimeout(250); assert.equal((await s()).estado, 'suspended', 'pausa cala'); await sozinho(j);
  },
  async 'sair no meio da sala volta ao começo dela, igual'() {
    const j = await abrirJogo(amb, { save: save(3, [['brasa', 1]], 4) }); await j.pronto(); const o = () => j.pag.frames()[1].evaluate(() => JSON.stringify([__peleja.mundo.ondas, __peleja.mundo.sala, __peleja.mundo.heroi.vida, __peleja.mundo.poderes, __peleja.partida.semente]));
    const a = await o(); await j.tocar(); await j.pag.waitForTimeout(1500); await j.pag.click('#recarrega'); await j.pag.waitForTimeout(300);
    await j.pag.waitForFunction(() => registro.filter((r) => r[0] === 'ready').length === 2, null, { timeout: 9000 }); assert.equal(await o(), a); await sozinho(j);
  },
  async 'passar pela porta vira a página, soma o poder e salva'() {
    const j = await abrirJogo(amb, { save: save(1, [['brasa', 1]]) }); await j.pronto(); await j.tocar();
    await j.ver(() => { const m = __peleja.mundo; m.onda = 99; m.inimigos.length = 0; m.premioFeito = true; }); await j.pag.waitForTimeout(1100);
    if (pasta) await j.foto(`${pasta}/portas.png`);
    assert.deepEqual(await conferirTextos(j, 'portas'), []);
    await j.ver(() => { const m = __peleja.mundo; m.heroi.x = m.portas[0].x; m.heroi.y = m.portas[0].y; }); await j.pag.waitForTimeout(250); if (pasta) await j.foto(`${pasta}/pagina.png`); await j.pag.waitForTimeout(900);
    const q = await j.ver(() => [__peleja.partida.sala, __peleja.partida.poderes.reduce((a, p) => a + p.nivel, 0), __peleja.estado]); assert.deepEqual(q, [2, 2, 'jogo']);
    const g = await j.pag.evaluate(() => JSON.parse(save)); assert.equal(g.partida.sala, 2); await sozinho(j);
  },
  async 'load falhando: o jogo abre, não grava por cima e recupera o progresso'() {
    const guardado = save(4, [['sino', 2]], 3, 5, { vitorias: 2, linhagem: [{ nome: 'Zefa do Triz', poderes: P([['raspao', 2]]), habitos: { dist: 90, lado: 0, parado: 0 }, semente: 3, numero: 2 }] });
    const j = await abrirJogo(amb, { save: guardado, busca: '?fl=1' }); await j.pronto(); await j.tocar(); await j.pag.waitForTimeout(500);
    assert.ok(!nomes(await j.registro()).includes('save'), 'não salva sem ter lido');
    await j.pag.uncheck('#fl'); await j.pag.waitForFunction(() => registro.some((r) => r[0] === 'save'), null, { timeout: 12000 });
    const g = await j.pag.evaluate(() => JSON.parse(save)); assert.equal(g.linhagem[0].nome, 'Zefa do Triz'); assert.equal(g.vitorias, 2); await sozinho(j);
  },
  async 'save falhando: o jogo continua e tenta de novo'() {
    const j = await abrirJogo(amb); await j.pronto(); await j.pag.check('#fs'); await j.tocar(); await j.pag.waitForTimeout(900); const a = await estado(j); await j.pag.waitForTimeout(300); assert.ok((await estado(j)).t > a.t);
    await j.pag.uncheck('#fs'); await j.pag.waitForFunction(() => save, null, { timeout: 9000 }); await sozinho(j);
  },
  async 'save de versão mais nova nunca é sobrescrito'() {
    const j = await abrirJogo(amb, { save: { versao: 99, tesouro: 1 } }); await j.pronto(); await j.tocar(); await j.pag.waitForTimeout(900); assert.equal(await j.pag.evaluate(() => JSON.parse(save).tesouro), 1); await sozinho(j);
  },
  async 'perder: complete uma vez e um toque recomeça'() {
    const j = await abrirJogo(amb, { save: save(3, [['sino', 1]], 1) }); await j.pronto(); await j.tocar(); await terminou(j);
    await j.f.waitForSelector('#fim.pode', { timeout: 6000 }); assert.equal(await j.pag.evaluate(() => JSON.parse(save).partida), null, 'partida encerrada no save');
    await j.tocar(); await j.pag.waitForTimeout(500); const r = nomes(await j.registro()).filter((x) => x === 'start' || x === 'complete'); assert.deepEqual(r, ['start', 'complete', 'start']); const e = await estado(j); assert.equal(e.e, 'jogo'); assert.equal(e.sala, 1); await sozinho(j);
  },
  async 'vencer os três andares: folheto, e o campeão passa a guardar a Noite'() {
    const j = await abrirJogo(amb, { save: save(15, [['raspao', 2], ['amolado', 1], ['brasa', 1]]) }); await j.pronto(); await j.tocar(); await quaseVencer(j);
    await j.f.waitForSelector('#fim.folheto', { timeout: 15000 }); await j.tocar(20, 300); await j.pag.waitForTimeout(700); assert.equal(await contar(j, 'complete'), 0, 'espera a escolha');
    await apertar(j, '[data-acao=encerrar]'); assert.equal(await contar(j, 'complete'), 1); await j.f.waitForSelector('#fim.folheto.pode', { timeout: 15000 });
    const g = await lerSave(j); assert.equal(g.linhagem.length, 1); assert.equal(g.folhetos.length, 1); assert.equal(g.partida, null);
    assert.equal(chefeDoAndar(g.linhagem, 3).nome, g.linhagem[0].nome);
    await j.tocar(); await j.pag.waitForTimeout(400); const e = await j.ver(() => [__peleja.estado, __peleja.mundo.sala, __peleja.mundo.campeao.nome, ...['--perigo', '--papel'].map((v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim())]);
    assert.deepEqual(e, ['jogo', 1, chefeDoAndar(g.linhagem, 1).nome, '#d5361f', '#efe0bd'], 'volta ao dia'); await sozinho(j);
  },
  async 'descer mais fundo: campeão garantido, sala 16 guardada e um complete só no fim'() {
    const j = await abrirJogo(amb, { save: save(15, [['raspao', 2], ['amolado', 1]]) }); await j.pronto(); await j.tocar(); await quaseVencer(j); await apertar(j, '[data-acao=seguir]');
    await j.f.waitForFunction(() => __peleja.mundo.fase === 'portas' && __peleja.mundo.portas.length, null, { timeout: 12000 });
    let g = await lerSave(j); assert.equal(g.folhetos.length, 1); assert.equal(g.partida.sala, 16, 'quem sai agora não repete a peleja'); assert.equal(await contar(j, 'complete'), 0);
    await j.ver(() => { const m = __peleja.mundo; m.heroi.x = m.portas[0].x; m.heroi.y = m.portas[0].y; });
    await j.f.waitForFunction(() => __peleja.estado === 'jogo' && __peleja.mundo.sala === 16, null, { timeout: 12000 }); if (pasta) { await j.pag.waitForTimeout(500); await j.foto(`${pasta}/fundo.png`); }
    assert.equal(await j.ver(() => getComputedStyle(document.documentElement).getPropertyValue('--perigo').trim()), '#d5361f');
    await j.ver(() => { __peleja.mundo.heroi.vida = 1; }); await terminou(j); await j.f.waitForSelector('#fim.pode', { timeout: 8000 }); if (pasta) await j.foto(`${pasta}/fundo-derrota.png`);
    g = await lerSave(j); assert.equal(g.folhetos[0].fundo, 16); assert.equal(g.vitorias, 1); assert.equal(g.linhagem.length, 1); assert.equal(g.partida, null); assert.deepEqual([await contar(j, 'start'), await contar(j, 'complete')], [1, 1]); await sozinho(j);
  },
  async 'o dedo que ainda estava na luta não escolhe nada na tela da vitória'() {
    const j = await abrirJogo(amb, { save: save(15, [['raspao', 2]]) }); await j.pronto(); await j.tocar(); await quaseVencer(j);
    const r = await j.ver(() => new Promise((ok) => { const f = () => { const b = document.querySelector('[data-acao=encerrar]'); if (!b) return requestAnimationFrame(f); for (const t of ['pointerdown', 'pointerup']) b.dispatchEvent(new PointerEvent(t, { pointerId: 9, bubbles: true })); ok(!!document.querySelector('[data-acao=encerrar]')); }; f(); }));
    assert.equal(r, true); assert.equal(await contar(j, 'complete'), 0); await apertar(j, '[data-acao=encerrar]'); assert.equal(await contar(j, 'complete'), 1); await sozinho(j);
  },
  async 'pausar antes de escolher encerra a partida; dá para seguir depois mesmo assim'() {
    const j = await abrirJogo(amb, { save: save(15, [['raspao', 2]]) }); await j.pronto(); await j.tocar(); await quaseVencer(j); await j.f.waitForSelector('[data-acao=seguir]', { timeout: 15000 });
    await j.pag.click('#pausa'); await j.pag.waitForTimeout(200); assert.equal(await contar(j, 'complete'), 1); await j.pag.click('#pausa'); await j.pag.waitForTimeout(200);
    await apertar(j, '[data-acao=seguir]'); assert.deepEqual([await contar(j, 'start'), await contar(j, 'complete')], [2, 1]); assert.equal((await estado(j)).e, 'jogo'); await sozinho(j);
  },
  async 'cinco andares no fundo: as figuras de fora aparecem sem erro'() {
    for (const [sala, promessas] of [[17, []], [27, []], [33, ['ira']], [3, ['visita', 'encanto']]]) {
      const j = await abrirJogo(amb, { save: save(sala, [['sino', 2], ['terco', 2], ['chapeu', 2]], 5, 9 + sala, { vitorias: 1, partida: { ...novaPartida(9 + sala, false, 'zefa', [], promessas), sala, vida: 5, poderes: P([['sino', 2], ['terco', 2]]) } }) }); await j.pronto(); await j.tocar();
      await j.ver(async (url) => { const { novoInimigo } = await import(url + '/js/regras/acoes.js'), { visitas } = await import(url + '/js/regras/promessas.js'); const m = __peleja.mundo; for (const t of visitas(__peleja.partida)) for (const s of [-1, 1]) novoInimigo(m, t, m.heroi.x + s * 120, m.heroi.y + 90 * s); }, amb.url);
      await j.robo('bom'); await j.pag.waitForTimeout(6000); if (pasta) await j.foto(`${pasta}/visita-${sala}.png`); await sozinho(j);
    }
  },
  async 'proeza no meio da partida: avisa, guarda e abre na sala seguinte'() {
    const j = await abrirJogo(amb, { save: save(2, [['sino', 1]], 5, 77, { partida: { ...novaPartida(77, false, 'zefa', ['balao', 'laco', 'curral']), sala: 2, poderes: P([['sino', 1]]) } }) }); await j.pronto(); await j.tocar(); await j.pag.waitForTimeout(300);
    await j.ver(() => { const m = __peleja.mundo; m.feitos.golpe = 11; m.onda = 99; m.inimigos.length = 0; m.premioFeito = true; }); await j.f.waitForSelector('#letreiro.on.proeza', { timeout: 6000 }); if (pasta) await j.foto(`${pasta}/proeza.png`);
    await j.f.waitForFunction(() => __peleja.mundo.portas.length, null, { timeout: 6000 }); await j.ver(() => { const m = __peleja.mundo; m.tPorta = 0; m.heroi.x = m.portas[1].x; m.heroi.y = m.portas[1].y; });
    await j.f.waitForFunction(() => __peleja.mundo.sala === 3, null, { timeout: 9000 }); const g = await lerSave(j); assert.equal(g.proezas.balao, 1); assert.deepEqual(g.partida.fechados, ['laco', 'curral']); await sozinho(j);
  },
  async 'baú: só para quem já jogou; abrir e folhear não começa a partida'() {
    let j = await abrirJogo(amb); await j.pronto(); assert.equal(await j.ver(() => getComputedStyle(document.getElementById('abrirBau')).display), 'none'); await sozinho(j);
    j = await abrirJogo(amb, { save: veterano() }); await j.pronto(); await apertar(j, '#abrirBau'); await j.f.waitForFunction(() => document.querySelectorAll('#bau .preso canvas').length === 9, null, { timeout: 5000 });
    await apertar(j, '[data-acao="folheto:8"]'); assert.equal(await j.ver(() => document.querySelector('#bau h2').textContent), 'Zefa do Boitatá'); await apertar(j, '[data-acao="pagina:1"]'); assert.equal(await j.ver(() => document.querySelector('#bau h2').textContent), 'Quitéria dos Dois Punhais');
    await apertar(j, '[data-acao=voltar]'); await apertar(j, '[data-acao="aba:proezas"]'); assert.ok(await j.ver(() => document.querySelectorAll('#bau .linha').length >= 8)); await apertar(j, '[data-acao=voltar]');
    assert.equal(await j.ver(() => document.getElementById('bau').children.length), 0); assert.equal(await contar(j, 'start'), 0); await j.tocar(); await j.pag.waitForTimeout(300); assert.equal((await estado(j)).e, 'jogo'); assert.equal(await contar(j, 'start'), 1); await sozinho(j);
  },
  async 'o baú não chegou: joga, vence e tenta buscar de novo'() {
    const j = await abrirJogo(amb, { save: { ...veterano(1), partida: { ...novaPartida(5), sala: 15, poderes: P([['sino', 1]]) } } }); let caido = true; await j.pag.route('**/bau.js*', (r) => (caido ? r.abort() : r.continue())); await j.pronto(); await j.pag.evaluate(() => { registro.length = 0; }); await j.pag.click('#recarrega'); await j.pag.waitForFunction(() => registro.some((r) => r[0] === 'ready'), null, { timeout: 15000 }); j.f = j.pag.frames()[1]; j.ver = (...a) => j.f.evaluate(...a);
    await j.pag.waitForTimeout(300); assert.equal(await j.ver(() => getComputedStyle(document.getElementById('abrirBau')).display), 'none'); await j.tocar(); await quaseVencer(j); await j.f.waitForSelector('[data-acao=encerrar]', { timeout: 15000 }); assert.ok(await j.ver(() => document.querySelector('#fim blockquote').children.length >= 4)); caido = false;
    await j.pag.waitForTimeout(8500); await apertar(j, '[data-acao=encerrar]'); assert.ok(await j.f.$('#fim .capa')); assert.ok(await j.f.$('#fim [data-acao=bau]')); await j.fechar();
  },
  async 'arrastar a partir do botão do baú anda, não abre o baú'() {
    const j = await abrirJogo(amb, { save: veterano(1) }); await j.pronto(); const b = await (await j.pag.$('iframe')).boundingBox(), r = await j.ver(() => { const q = document.getElementById('abrirBau').getBoundingClientRect(); return [q.left + 20, q.top + 15]; }), a = await estado(j);
    await j.pag.mouse.move(b.x + r[0], b.y + r[1]); await j.pag.mouse.down(); await j.pag.mouse.move(b.x + r[0] - 80, b.y + r[1], { steps: 6 }); await j.pag.waitForTimeout(500); const d = await estado(j); assert.equal(d.e, 'jogo'); assert.ok(d.x < a.x - 30); assert.equal(await j.ver(() => document.getElementById('bau').children.length), 0); await sozinho(j);
  },
  async 'Promessas: escolher vale na mesma hora, fica no save e aparece no folheto'() {
    const j = await abrirJogo(amb, { save: veterano(1) }); await j.pronto(); await apertar(j, '#abrirBau'); await apertar(j, '[data-acao="aba:promessas"]'); await apertar(j, '[data-acao="promessa:porteira"]'); await apertar(j, '[data-acao="promessa:visita"]'); await apertar(j, '[data-acao="promessa:cerco"]'); await apertar(j, '[data-acao="promessa:cerco"]');
    let g = await lerSave(j); assert.deepEqual(g.promessas, ['visita', 'porteira']); await apertar(j, '[data-acao=voltar]'); await j.pag.waitForTimeout(500); await j.tocar(); await j.pag.waitForTimeout(300);
    assert.deepEqual(await j.ver(() => [__peleja.estado, ...__peleja.mundo.vale]), ['jogo', 'visita', 'porteira']); await sozinho(j);
    const k = await abrirJogo(amb, { save: { ...veterano(1), partida: { ...novaPartida(5, false, 'zefa', [], ['ira', 'cerco']), sala: 15, poderes: P([['sino', 1]]) } } }); await k.pronto(); await k.tocar(); await quaseVencer(k); await apertar(k, '[data-acao=encerrar]'); g = await lerSave(k); assert.equal(g.folhetos[1].promessas, 2); await sozinho(k);
  },
  async 'baú na tela final: muda a Promessa e um toque recomeça já com ela'() {
    const j = await abrirJogo(amb, { save: { ...veterano(2), partida: { ...novaPartida(5), sala: 3, vida: 1, poderes: P([['sino', 1]]) } } }); await j.pronto(); await j.tocar(); await terminou(j); await j.f.waitForSelector('#fim.pode', { timeout: 9000 });
    await apertar(j, '#fim [data-acao=bau]'); await apertar(j, '[data-acao="aba:promessas"]'); await apertar(j, '[data-acao="promessa:visita"]'); await apertar(j, '[data-acao=voltar]'); assert.equal(await contar(j, 'start'), 1); await j.pag.waitForTimeout(1500);
    await j.tocar(40, 500); await j.pag.waitForTimeout(300); assert.deepEqual(await j.ver(() => [__peleja.estado, __peleja.mundo.sala, ...__peleja.mundo.vale]), ['jogo', 1, 'visita']); await sozinho(j);
  },
  async 'vencer o chefe do Sertão abre as portas e leva à Mata, sem encerrar a partida'() {
    const j = await abrirJogo(amb, { save: save(5, [['brasa', 2]], 2) }); await j.pronto(); await j.tocar(); await quaseVencer(j);
    await j.f.waitForFunction(() => __peleja.mundo.fase === 'portas' && __peleja.mundo.portas.length, null, { timeout: 12000 });
    await j.ver(() => { const m = __peleja.mundo; m.heroi.x = m.portas[0].x; m.heroi.y = m.portas[0].y; });
    await j.f.waitForFunction(() => __peleja.estado === 'jogo' && __peleja.mundo.sala === 6, null, { timeout: 12000 }); await j.pag.waitForTimeout(200);
    assert.equal(await j.ver(() => getComputedStyle(document.documentElement).getPropertyValue('--perigo').trim()), '#4d8400');
    assert.ok(!nomes(await j.registro()).includes('complete')); assert.equal((await j.pag.evaluate(() => JSON.parse(save))).partida.sala, 6); await sozinho(j);
  },
  async 'vencer o chefe da Mata leva à Noite: papel preto, tinta creme, perigo laranja'() {
    const j = await abrirJogo(amb, { save: save(10, [['brasa', 2]], 2) }); await j.pronto(); await j.tocar(); await quaseVencer(j);
    await j.f.waitForFunction(() => __peleja.mundo.fase === 'portas' && __peleja.mundo.portas.length, null, { timeout: 12000 });
    await j.ver(() => { const m = __peleja.mundo; m.heroi.x = m.portas[0].x; m.heroi.y = m.portas[0].y; });
    await j.f.waitForFunction(() => __peleja.estado === 'jogo' && __peleja.mundo.sala === 11, null, { timeout: 15000 }); await j.pag.waitForTimeout(200);
    assert.deepEqual(await j.ver(() => ['--papel', '--tinta', '--perigo'].map((v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim())), ['#1b1512', '#efe0bd', '#ff7a1f']);
    const claro = await j.ver(() => { const c = document.getElementById('cena'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 40) if (d[i] > 150) n++; return n / (d.length / 40); }); assert.ok(claro < 0.3, `a sala ficou escura: ${claro}`);
    assert.ok(!nomes(await j.registro()).includes('complete')); await sozinho(j);
  },
  async 'os quatro heróis jogam na Noite sem erro, com todos os poderes'() {
    const todos = ['brasa', 'buscape', 'redemoinho', 'raspao', 'amolado', 'chapeu', 'terco', 'sino', 'balao', 'laco', 'espinho', 'vela', 'polvora', 'pipa', 'punhais', 'fita'].map((id) => [id, 2]);
    for (const heroi of ['zefa', 'damiao', 'tiao', 'quiteria']) { const j = await abrirJogo(amb, { save: { ...dadosVazios(), heroi, partida: { ...novaPartida(5, false, heroi), sala: 14, poderes: P(todos) } } }); await j.pronto(); await j.tocar(); await j.robo('bom'); await j.pag.waitForTimeout(6000); assert.equal(await j.ver(() => __peleja.mundo.heroi.tipo), heroi); if (pasta) await j.foto(`${pasta}/tudo-${heroi}.png`); await sozinho(j); }
  },
  async 'Tião com som: a música segue a batida da sanfona'() {
    const j = await abrirJogo(amb, { save: { ...dadosVazios(), heroi: 'tiao', partida: { ...novaPartida(5, false, 'tiao'), sala: 2, poderes: P([['sino', 1]]) } } }); await j.pronto(); await j.pag.click('#som'); await j.pag.waitForTimeout(100); await j.tocar(); await j.pag.waitForTimeout(1200);
    const a = await j.ver(() => [__peleja.som.estado().passo, __peleja.mundo.heroi.golpes]); await j.pag.waitForTimeout(3300); const b = await j.ver(() => [__peleja.som.estado().passo, __peleja.mundo.heroi.golpes]);
    assert.equal(b[0] - a[0], b[1] - a[1], 'um passo do xote por batida'); assert.ok(b[1] - a[1] >= 3); await sozinho(j);
  },
  async 'escolha: quem já chegou pode ser escolhido, e tocar nos cartões não começa a partida'() {
    const j = await abrirJogo(amb, { l: 360, a: 445, save: save(1, [], 5, 77, { partida: null, melhorSala: 6 }) }); await j.pronto(); await j.f.waitForSelector('.herois canvas', { timeout: 9000 });
    assert.deepEqual(await j.ver(() => [...document.querySelectorAll('.herois .botao')].map((b) => b.classList.contains('preso'))), [false, false, false, true]);
    await apertar(j, '[data-acao="heroi:quiteria"]'); assert.match(await j.ver(() => document.querySelector('#escolha p').textContent), /Quitéria ainda não chegou/); assert.equal(await j.ver(() => __peleja.partida.heroi), 'zefa');
    await apertar(j, '[data-acao="heroi:damiao"]'); await apertar(j, '[data-acao="jeito:assombrada"]'); await j.f.waitForFunction(() => __peleja.mundo.heroi.tipo === 'damiao' && __peleja.mundo.fama === 1, null, { timeout: 9000 });
    // no vão entre os cartões, e arrastando em cima deles, também não começa
    const v = await j.ver(() => { const a = document.querySelectorAll('.herois .botao')[1].getBoundingClientRect(); return [a.right + 2, a.top + 20]; }); await j.tocar(...v); await j.pag.waitForTimeout(200);
    await j.pag.mouse.move(...v); await j.pag.mouse.down(); await j.pag.mouse.move(v[0] - 60, v[1] - 90, { steps: 5 }); await j.pag.mouse.up();
    assert.equal(await j.ver(() => __peleja.estado), 'espera'); assert.equal(await contar(j, 'start'), 0);
    await j.tocar(180, 150); await j.f.waitForFunction(() => __peleja.estado === 'jogo', null, { timeout: 5000 }); assert.deepEqual(await j.ver(() => [__peleja.mundo.heroi.tipo, __peleja.partida.jeito, __peleja.partida.fama]), ['damiao', 'assombrada', 3]);
    const g = await lerSave(j); assert.equal(g.heroi, 'damiao'); assert.equal(g.jeito, 'assombrada'); assert.equal(g.partida.heroi, 'damiao'); await comecou(j, 1); await sozinho(j);
  },
  async 'escolha: trocar e começar no mesmo instante já entra com o herói certo'() {
    const j = await abrirJogo(amb, { save: save(1, [], 5, 77, { partida: null, melhorSala: 9 }) }); await j.pronto(); await apertar(j, '[data-acao="heroi:tiao"]');
    await j.ver(() => { const el = document.getElementById('mesa'); window.vez = setInterval(() => { if (__peleja.estado === 'jogo') return clearInterval(window.vez); for (const t of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: 200, clientY: 200, bubbles: true })); }, 16); });
    await j.f.waitForFunction(() => __peleja.estado === 'jogo', null, { timeout: 9000 }); assert.deepEqual(await j.ver(() => [__peleja.mundo.heroi.tipo, __peleja.partida.heroi, __peleja.mundo.partida === __peleja.partida]), ['tiao', 'tiao', true]); await j.pag.waitForTimeout(500); await sozinho(j);
  },
  async 'na estreia e no meio de uma partida não há escolha: o toque joga'() {
    for (const s of [undefined, save(4, [['sino', 1]])]) { const j = await abrirJogo(amb, { save: s }); await j.pronto(); await j.pag.waitForTimeout(1200); assert.equal(await j.ver(() => getComputedStyle(document.getElementById('escolha')).display), 'none'); await j.tocar(); await j.f.waitForFunction(() => __peleja.estado === 'jogo', null, { timeout: 5000 }); await sozinho(j); }
  },
  async 'tela final: Mudar volta à escolha, e tocar fora recomeça na hora'() {
    const j = await abrirJogo(amb, { save: save(3, [['sino', 1]], 1, 77, { melhorSala: 6 }) }); await j.pronto(); await j.tocar(); await terminou(j); await j.f.waitForSelector('#fim.pode', { timeout: 8000 }); await j.pag.waitForTimeout(700);
    await apertar(j, '[data-acao=mudar]'); await j.pag.waitForTimeout(400); assert.equal(await j.ver(() => __peleja.estado), 'espera'); assert.equal(await contar(j, 'start'), 1); await apertar(j, '[data-acao="heroi:damiao"]');
    await apertar(j, '[data-acao="jeito:mansa"]'); await j.pag.waitForTimeout(500); await j.tocar(200, 200); await j.f.waitForFunction(() => __peleja.estado === 'jogo', null, { timeout: 5000 }); assert.deepEqual(await j.ver(() => [__peleja.mundo.heroi.tipo, __peleja.partida.jeito]), ['damiao', 'mansa']); await comecou(j, 2);
    await j.ver(() => { __peleja.mundo.heroi.vida = 1; }); await terminou(j); await j.f.waitForSelector('#fim.pode', { timeout: 30000 }); await j.pag.waitForTimeout(700); await j.tocar(200, 120); await j.f.waitForFunction(() => __peleja.estado === 'jogo', null, { timeout: 5000 }); await comecou(j, 3); await sozinho(j);
  },
  async 'fama: sala limpa sem se ferir avisa, mostra o número e vai para o save'() {
    const j = await abrirJogo(amb, { save: save(2, [['sino', 1]]) }); await j.pronto(); await j.tocar(); await j.ver(() => { const m = __peleja.mundo; m.ondas = []; m.inimigos.length = 0; m.heroi.protecao = 99; });
    await j.f.waitForFunction(() => /fama cresceu/.test(document.querySelector('#letreiro').textContent), null, { timeout: 15000 }); await j.pag.waitForTimeout(300); if (pasta) await j.pag.screenshot({ path: `${pasta}/fama.png` }); await j.ver(() => { const m = __peleja.mundo; m.heroi.x = m.portas[0].x; m.heroi.y = m.portas[0].y; }); await j.f.waitForFunction(() => __peleja.partida.sala === 3, null, { timeout: 5000 }); const g = await lerSave(j); assert.equal(g.partida.fama, 1); assert.equal(g.partida.sala, 3); await sozinho(j);
  },
  async 'save da Etapa 1 continua valendo'() {
    const { heroi, ...velho } = save(4, [['sino', 2]], 3, 5, { vitorias: 1, melhorSala: 5, linhagem: [{ nome: 'Zefa do Triz', poderes: P([['raspao', 2]]), habitos: { dist: 90, lado: 0, parado: 0 }, semente: 3, numero: 1 }] }); velho.versao = 1; delete velho.partida.heroi; delete velho.partida.marcos;
    const j = await abrirJogo(amb, { save: velho }); await j.pronto(); assert.deepEqual(await j.ver(() => [__peleja.mundo.sala, __peleja.mundo.heroi.vida, __peleja.mundo.heroi.tipo, __peleja.mundo.poderes[0].id]), [4, 3, 'zefa', 'sino']); await j.tocar(); await j.pag.waitForTimeout(900);
    const g = await j.pag.evaluate(() => JSON.parse(save)); if (g.versao !== 1) assert.equal(g.linhagem[0].nome, 'Zefa do Triz'); await sozinho(j);
  },
  async 'menos movimento: sem página girando'() {
    const j = await abrirJogo(amb, { calmo: true, save: save(1, [['brasa', 1]]) }); await j.pronto(); await j.tocar(); await j.ver(() => { const m = __peleja.mundo; m.onda = 99; m.inimigos.length = 0; m.premioFeito = true; }); await j.pag.waitForTimeout(1000);
    await j.ver(() => { const m = __peleja.mundo; m.heroi.x = m.portas[0].x; m.heroi.y = m.portas[0].y; }); await j.f.waitForSelector('#folha.vira', { timeout: 3000 }); assert.equal(await j.ver(() => getComputedStyle(document.getElementById('folha')).animationName), 'some'); await sozinho(j);
  },
};
for (const [l, a] of TELAS) TESTES[`cabe em ${l} x ${a}: abertura, chefe, derrota e folheto`] = async () => {
  const ruins = [], ft = async (j, n) => { if (pasta) await j.foto(`${pasta}/${l}x${a}-${n}.png`); };
  const camp = { nome: 'Zefa das Contas Bentas', poderes: P([['terco', 3], ['sino', 2]]), habitos: { dist: 60, lado: 0, parado: 0 }, semente: 3, numero: 1 };
  let j = await abrirJogo(amb, { l, a, dpr: pasta ? 2 : 1 }); await j.pronto(); await j.pag.waitForTimeout(300); ruins.push(...await conferirTextos(j, 'abertura')); await ft(j, 'abertura');
  await j.tocar(); await j.ver(() => { const m = __peleja.mundo; m.mudarPoderes([{ id: 'brasa', nivel: 1 }]); m.onda = 99; m.inimigos.length = 0; m.premioFeito = true; }); await j.pag.waitForTimeout(1200); ruins.push(...await conferirTextos(j, 'portas')); await ft(j, 'portas'); await sozinho(j);
  j = await abrirJogo(amb, { l, a, dpr: pasta ? 2 : 1, save: save(5, [['sino', 1]], 1, 77, { linhagem: [camp], vitorias: 1 }) }); await j.pronto(); await j.tocar(); await j.pag.waitForTimeout(500); ruins.push(...await conferirTextos(j, 'chefe')); await ft(j, 'chefe');
  ruins.push(...await j.ver(() => { const c = __peleja.mundo.chefe, p = __peleja.naTela(c.x, c.y - 60), q = document.querySelector('#letreiro.on').getBoundingClientRect(); return p.y > 56 && p.y < innerHeight && !(p.y > q.top && p.y < q.bottom) ? [] : [`chefe escondido na entrada: rosto em ${Math.round(p.y)}, faixa ${Math.round(q.top)}–${Math.round(q.bottom)}`]; }));
  await terminou(j); await j.f.waitForSelector('#fim.pode', { timeout: 8000 }); ruins.push(...await conferirTextos(j, 'derrota')); await ft(j, 'derrota'); await sozinho(j);
  j = await abrirJogo(amb, { l, a, dpr: pasta ? 2 : 1, save: save(6, [['laco', 1]], 1, 77, { melhorSala: 6 }) }); await j.pronto(); await j.tocar(); await j.pag.waitForTimeout(400); ruins.push(...await conferirTextos(j, 'mata')); await ft(j, 'mata');
  await j.ver(() => { __peleja.mundo.heroi.ultimoGolpe = 'mapinguari'; }); await terminou(j); await j.f.waitForSelector('#fim.pode', { timeout: 8000 }); ruins.push(...await conferirTextos(j, 'derrota na Mata')); await ft(j, 'derrota-mata'); await sozinho(j);
  j = await abrirJogo(amb, { l, a, dpr: pasta ? 2 : 1, save: save(12, [['sino', 1], ['polvora', 1]], 1, 77, { melhorSala: 12 }) }); await j.pronto(); await j.tocar(); await j.pag.waitForTimeout(400); ruins.push(...await conferirTextos(j, 'noite')); await ft(j, 'noite');
  await j.ver(() => { __peleja.mundo.heroi.ultimoGolpe = 'penada'; }); await terminou(j); await j.f.waitForSelector('#fim.pode', { timeout: 8000 }); ruins.push(...await conferirTextos(j, 'derrota na Noite')); await ft(j, 'derrota-noite'); await sozinho(j);
  // o pior caso do folheto: três campeões na linhagem e muitos poderes
  const muitos = [['raspao', 2], ['amolado', 1], ['brasa', 1], ['redemoinho', 1], ['terco', 1], ['laco', 2], ['vela', 1], ['sino', 1], ['polvora', 1], ['buscape', 1], ['pipa', 1], ['fita', 1]];
  j = await abrirJogo(amb, { l, a, dpr: pasta ? 2 : 1, save: save(15, [], 5, 78, { linhagem: [camp, { ...camp, nome: 'Tião das Contas Bentas', heroi: 'tiao' }, { ...camp, nome: 'Quitéria dos Dois Punhais', heroi: 'quiteria' }], vitorias: 3, heroi: 'quiteria', partida: { ...novaPartida(78, false, 'quiteria'), sala: 15, vida: 5, poderes: P(muitos) } }) }); await j.pronto(); await j.tocar(); await quaseVencer(j);
  await j.f.waitForSelector('#fim.folheto', { timeout: 8000 }); await j.pag.waitForTimeout(900); ruins.push(...await conferirTextos(j, 'escolha')); await ft(j, 'escolha');
  await apertar(j, '[data-acao=encerrar]'); await j.f.waitForSelector('#fim.folheto.pode', { timeout: 8000 }); ruins.push(...await conferirTextos(j, 'folheto')); await ft(j, 'folheto'); await sozinho(j);
  // o baú, com a coleção cheia e vazia
  j = await abrirJogo(amb, { l, a, dpr: pasta ? 2 : 1, save: veterano(23, { promessas: ['cerco', 'ira'] }) }); await j.pronto(); await j.pag.waitForTimeout(300); ruins.push(...await conferirTextos(j, 'botão do baú')); await ft(j, 'inicio'); await apertar(j, '#abrirBau'); await j.pag.waitForTimeout(900); ruins.push(...await conferirTextos(j, 'folhetos')); await ft(j, 'bau-folhetos');
  await apertar(j, '[data-acao="folheto:21"]'); await j.pag.waitForTimeout(700); ruins.push(...await conferirTextos(j, 'um folheto')); await ft(j, 'bau-folheto'); await apertar(j, '[data-acao=voltar]');
  for (const aba of ['proezas', 'promessas']) { await apertar(j, `[data-acao="aba:${aba}"]`); const n = await j.ver(() => +((document.querySelector('#bau .volta small') || {}).textContent || '1').split(' ').pop()); for (let i = 0; i < n; i++) { ruins.push(...await conferirTextos(j, aba + i), ...await linhasInteiras(j, aba + i)); if (!i) await ft(j, 'bau-' + aba); if (n > 1) await apertar(j, '[data-acao="pagina:1"]'); } }
  await sozinho(j);
  j = await abrirJogo(amb, { l, a, save: { ...dadosVazios(), partidas: 1 } }); await j.pronto(); await apertar(j, '#abrirBau'); ruins.push(...await conferirTextos(j, 'baú vazio')); await ft(j, 'bau-vazio'); await apertar(j, '[data-acao="aba:promessas"]'); ruins.push(...await conferirTextos(j, 'sem promessas')); await sozinho(j);
  assert.deepEqual(ruins, []);
};

let falhas = 0; const fila = Object.entries(TESTES).filter(([n]) => !so || n.includes(so));
const total = fila.length;
await Promise.all(Array.from({ length: 5 }, async () => { for (let t; (t = fila.shift());) { try { await t[1](); console.log('✔', t[0]); } catch (e) { falhas++; console.log('✖', t[0], '\n   ', String(e.message || e).slice(0, 900)); } } }));
console.log(`${total - falhas} de ${total} passaram`);
await amb.fechar(); process.exit(falhas ? 1 : 0);
