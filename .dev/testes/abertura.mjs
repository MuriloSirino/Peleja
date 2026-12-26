// O jogo tem de chamar ready() em até 8 s mesmo com internet, aparelho e save ruins.
// Uso: node .dev/testes/abertura.mjs   (sozinho: outra carga no computador muda a medida)
import { abrirNavegador } from '../piloto.mjs';
import { dadosVazios } from '../../js/regras/salvar.js';
import { novaPartida } from '../../js/regras/partida.js';

const LIMITE = 8000, amb = await abrirNavegador();
const REDES = { rapida: [40, 1250], '4g lenta': [150, 200], '3g': [300, 90] }; // espera em ms, KB por segundo
const CASOS = [
  ['rapida', 4, 100], ['rapida', 4, 'falha'], ['rapida', 4, 'nunca'], ['rapida', 4, 100, 'fora da tela'],
  ['4g lenta', 4, 1500], ['4g lenta', 4, 'nunca'], ['3g', 4, 100], ['3g', 4, 'falha'], ['3g', 4, 'nunca'],
];
let falhas = 0;
for (const [rede, cpu, load, onde] of CASOS) {
  const ctx = await amb.nav.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, hasTouch: true }), pag = await ctx.newPage(), erros = [];
  pag.on('pageerror', (e) => erros.push(String(e)));
  await pag.route('**/playloop.js', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.__reg = {}; const L = ${JSON.stringify(load)}, depois = setTimeout.bind(window);
    window.Playloop = { ready() { __reg.ready ??= performance.now(); }, start() {}, score() {}, complete() {}, save: async () => {}, onPause() {}, onResume() {}, onMuteChange() {},
      load() { __reg.load ??= performance.now(); return new Promise((ok, no) => { if (L === 'falha') depois(() => no(new Error('falha simulada')), 100); else if (L !== 'nunca') depois(() => ok(null), L); }); } };
    ${onde ? 'window.setTimeout = (f, ms, ...a) => depois(f, Math.max(1000, ms || 0), ...a); // o navegador segura os relógios do que não está à vista' : ''}` }));
  const c = await ctx.newCDPSession(pag), [latency, kb] = REDES[rede]; await c.send('Network.enable');
  await c.send('Network.emulateNetworkConditions', { offline: false, latency, downloadThroughput: kb * 1024, uploadThroughput: kb * 1024 }); await c.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await pag.goto(amb.url + '/jogo/index.html', { waitUntil: 'commit' });
  await pag.waitForFunction(() => window.__reg?.ready, null, { timeout: 16000 }).catch(() => {});
  const [l, r] = await pag.evaluate(() => [Math.round(window.__reg?.load || 0), Math.round(window.__reg?.ready || 0)]);
  const jogavel = await pag.waitForFunction(() => __peleja.estado === 'espera', null, { timeout: 12000 }).then(() => pag.evaluate(() => Math.round(performance.now()))).catch(() => 0);
  const ok = r > 0 && r <= LIMITE && jogavel > 0 && !erros.length; if (!ok) falhas++;
  console.log(ok ? '✔' : '✖', `${rede}, aparelho ${cpu}x mais lento, save ${load}${onde ? ', ' + onde : ''}: load em ${l} ms, ready em ${r || 'nunca (16 s)'} ms, dá para jogar em ${jogavel} ms`, erros.join()); await ctx.close();
}
// o save chega depois da abertura: a partida guardada volta inteira e nada é gravado por cima
{
  const guardado = { ...dadosVazios(), partidas: 4, melhorSala: 9, vitorias: 1, partida: { ...novaPartida(9), sala: 3, vida: 4, poderes: [{ id: 'sino', nivel: 2 }] } };
  const ctx = await amb.nav.newContext({ viewport: { width: 390, height: 844 } }), pag = await ctx.newPage();
  await pag.route('**/playloop.js', (r) => r.fulfill({ contentType: 'text/javascript', body: `window.__reg = { saves: 0 }; window.Playloop = { ready() { __reg.ready ??= performance.now(); }, start() {}, score() {}, complete() {}, save: async () => { __reg.saves++; }, onPause() {}, onResume() {}, onMuteChange() {}, load: () => new Promise((ok) => setTimeout(() => ok(${JSON.stringify(guardado)}), 6000)) };` }));
  await pag.goto(amb.url + '/jogo/index.html'); await pag.waitForFunction(() => window.__reg?.ready, null, { timeout: 9000 });
  const antes = await pag.evaluate(() => [Math.round(__reg.ready), __peleja.mundo.sala]);
  await pag.waitForFunction(() => __peleja.mundo.sala === 3, null, { timeout: 9000 }).catch(() => {});
  const [sala, vida, poder, saves] = await pag.evaluate(() => [__peleja.mundo.sala, __peleja.mundo.heroi.vida, __peleja.mundo.poderes[0]?.id, __reg.saves]);
  const ok = antes[0] < 6000 && antes[1] === 1 && sala === 3 && vida === 4 && poder === 'sino' && saves === 0; if (!ok) falhas++;
  console.log(ok ? '✔' : '✖', `save atrasado: ready em ${antes[0]} ms; depois volta à sala ${sala}, vida ${vida}, ${poder}, ${saves} gravações por cima`); await ctx.close();
}
// fora do Playloop, com o playloop.js de mentira da raiz
{
  const ctx = await amb.nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true }), pag = await ctx.newPage(), diz = []; pag.on('console', (m) => diz.push(m.text())); pag.on('pageerror', (e) => diz.push('ERRO ' + e));
  await pag.goto(amb.url + '/index.html'); await pag.waitForFunction(() => window.__peleja?.estado === 'espera', null, { timeout: 9000 }).catch(() => {}); await pag.waitForTimeout(200); await pag.touchscreen.tap(200, 600); await pag.waitForTimeout(400);
  const ok = diz.filter((t) => t.startsWith('Playloop.ready')).length === 1 && diz.some((t) => t.startsWith('Playloop.start')) && !diz.some((t) => t.startsWith('ERRO')); if (!ok) falhas++;
  console.log(ok ? '✔' : '✖', 'abre e joga fora do Playloop', ok ? '' : diz.slice(0, 5).join(' | ')); await ctx.close();
}
const total = CASOS.length + 2;
await amb.fechar(); console.log(`${total - falhas} de ${total} passaram`); process.exit(falhas ? 1 : 0);
