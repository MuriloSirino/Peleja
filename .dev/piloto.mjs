// Ajuda dos testes de navegador: abre a moldura e deixa um robô jogar com toques de verdade.
import { createRequire } from 'node:module';
import { criarServidor } from './servidor.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

export async function abrirNavegador() {
  const srv = criarServidor(); await new Promise((ok) => srv.listen(0, ok));
  const url = `http://localhost:${srv.address().port}`;
  const nav = await chromium.launch({ args: ['--autoplay-policy=user-gesture-required'] });
  return { url, nav, fechar: async () => { await nav.close(); srv.close(); } };
}
/** @param {any} amb @param {{l?:number,a?:number,dpr?:number,busca?:string,calmo?:boolean,save?:any}} [o] */
export async function abrirJogo(amb, o = {}) {
  const { l = 390, a = 844, dpr = 1 } = o;
  const ctx = await amb.nav.newContext({ viewport: { width: Math.max(l + 330, 700), height: a + 30 }, deviceScaleFactor: dpr, hasTouch: true, reducedMotion: o.calmo ? 'reduce' : 'no-preference' });
  const pag = await ctx.newPage(); const erros = [];
  pag.on('pageerror', (e) => erros.push(String(e))); pag.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  if (o.save) await pag.addInitScript((s) => { if (window === window.top) try { localStorage.setItem('peleja-save-de-teste', s); } catch { /* */ } }, JSON.stringify(o.save));
  await pag.goto(amb.url + '/' + (o.busca || ''));
  await pag.evaluate(([l, a]) => { document.getElementById('tela').style.cssText = `width:${l}px;height:${a}px`; }, [l, a]);
  const jogo = async () => { const h = await pag.waitForSelector('iframe'); return h.contentFrame(); };
  const f = await jogo();
  const pronto = () => pag.waitForFunction(() => registro.some((r) => r[0] === 'ready'), null, { timeout: 9000 });
  const registro = () => pag.evaluate(() => registro.map((r) => [r[0], r[1]]));
  /** liga um robô que move o dedo dentro da página */
  const robo = (nivel) => f.evaluate(async ([url, nivel]) => {
    const { criarRobo } = await import(url + '/.dev/robo.mjs');
    const mesa = document.getElementById('mesa'); let r = criarRobo(nivel, 7), m = null, baixo = false;
    const ev = (t, x, y) => mesa.dispatchEvent(new PointerEvent(t, { pointerId: 5, clientX: x, clientY: y, bubbles: true, cancelable: true, pointerType: 'touch' }));
    clearInterval(window.__robo);
    window.__robo = setInterval(() => {
      const p = window.__peleja; if (p.estado !== 'jogo') { if (baixo) { ev('pointerup', 0, 0); baixo = false; } return; }
      if (m !== p.mundo) { m = p.mundo; r = criarRobo(nivel, m.sala * 13); }
      let d = { x: 0, y: 0 }; for (let i = 0; i < 2; i++) d = r(m);
      const q = Math.hypot(d.x, d.y);
      if (q < 0.1) { if (baixo) { ev('pointerup', 200, 400); baixo = false; } return; }
      if (!baixo) { ev('pointerdown', 200, 400); baixo = true; }
      ev('pointermove', 200 + d.x / q * 4000, 400 + d.y / q * 4000);
    }, 33);
  }, [amb.url, nivel]);
  const tocar = async (x = l / 2, y = a * 0.7) => { const b = await (await pag.$('iframe')).boundingBox(); await pag.touchscreen.tap(b.x + x, b.y + y); };
  const foto = async (arq) => (await pag.$('#tela')).screenshot({ path: arq });
  const ver = (fn, arg) => f.evaluate(fn, arg);
  return { pag, f, erros, pronto, registro, robo, tocar, foto, ver, fechar: () => ctx.close() };
}
