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
const TELAS = [[320, 440], [360, 640], [390, 844], [430, 930], [740, 360]];
const terminou = (j, t = 40000) => j.pag.waitForFunction(() => registro.some((r) => r[0] === 'complete'), null, { timeout: t });
const estado = (j) => j.ver(() => ({ e: __peleja.estado, sala: __peleja.mundo.sala, t: __peleja.mundo.tempo, vida: __peleja.mundo.heroi.vida, x: __peleja.mundo.heroi.x, y: __peleja.mundo.heroi.y }));
const quaseVencer = (j) => j.ver(() => { const m = __peleja.mundo, c = m.chefe; m.heroi.vida = 5; c.vida = 1; c.x = m.heroi.x + 40; c.y = m.heroi.y; c.est = 'passeia'; });
const sozinho = async (j) => { assert.deepEqual(j.erros, []); await j.fechar(); };

/** Nada escrito pode sair da tela nem entrar nos cantos do Playloop. */
const conferirTextos = (j, onde) => j.ver((onde) => {
  const L = innerWidth, A = innerHeight, ruins = [];
  for (const e of document.querySelectorAll('#fim.on *, #letreiro.on, #cartao.on, #abertura.on h1, #abertura.on svg')) {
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
    await terminou(j); await j.f.waitForSelector('#fim.folheto.pode', { timeout: 15000 });
    const g = await j.pag.evaluate(() => JSON.parse(save)); assert.equal(g.linhagem.length, 1); assert.equal(g.folhetos.length, 1); assert.equal(g.partida, null);
    assert.equal(chefeDoAndar(g.linhagem, 3).nome, g.linhagem[0].nome);
    await j.tocar(); await j.pag.waitForTimeout(400); const e = await j.ver(() => [__peleja.estado, __peleja.mundo.sala, __peleja.mundo.campeao.nome, ...['--perigo', '--papel'].map((v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim())]);
    assert.deepEqual(e, ['jogo', 1, chefeDoAndar(g.linhagem, 1).nome, '#d5361f', '#efe0bd'], 'volta ao dia'); await sozinho(j);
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
  async 'heróis chegam conforme a pessoa avança'() {
    for (const [melhorSala, l] of [[5, ['damiao']], [6, ['damiao', 'tiao']], [8, ['damiao', 'tiao', 'quiteria']]]) { const j = await abrirJogo(amb, { save: save(1, [], 5, 77, { partida: null, melhorSala }) }); await j.pronto(); await j.f.waitForFunction((n) => __peleja.mundo.outros.length === n, l.length, { timeout: 9000 }); assert.deepEqual(await j.ver(() => __peleja.mundo.outros.map((o) => o.heroi)), l); await sozinho(j); }
  },
  async 'Damião: encostar nele troca de herói e o save lembra'() {
    const j = await abrirJogo(amb, { save: save(1, [], 5, 77, { partida: null, melhorSala: 5 }) }); await j.pronto(); await j.f.waitForFunction(() => __peleja.mundo.outros[0]?.heroi === 'damiao', null, { timeout: 9000 }); await j.tocar();
    await j.ver(() => { const m = __peleja.mundo; m.heroi.x = m.outros[0].x; m.heroi.y = m.outros[0].y; }); await j.pag.waitForTimeout(400);
    assert.equal(await j.ver(() => __peleja.mundo.heroi.tipo), 'damiao'); await j.pag.waitForTimeout(900); const g = await j.pag.evaluate(() => JSON.parse(save)); assert.equal(g.heroi, 'damiao'); await sozinho(j);
  },
  async 'quem ainda não chegou ao chefe não vê Damião'() {
    const j = await abrirJogo(amb); await j.pronto(); await j.pag.waitForTimeout(1500); assert.deepEqual(await j.ver(() => __peleja.mundo.outros), []); await sozinho(j);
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
  await terminou(j); await j.f.waitForSelector('#fim.folheto.pode', { timeout: 8000 }); ruins.push(...await conferirTextos(j, 'folheto')); await ft(j, 'folheto'); await sozinho(j);
  assert.deepEqual(ruins, []);
};

let falhas = 0; const fila = Object.entries(TESTES).filter(([n]) => !so || n.includes(so));
const total = fila.length;
await Promise.all(Array.from({ length: 3 }, async () => { for (let t; (t = fila.shift());) { try { await t[1](); console.log('✔', t[0]); } catch (e) { falhas++; console.log('✖', t[0], '\n   ', String(e.message || e).slice(0, 900)); } } }));
console.log(`${total - falhas} de ${total} passaram`);
await amb.fechar(); process.exit(falhas ? 1 : 0);
