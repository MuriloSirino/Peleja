// Servidor local que se comporta como o Playloop. Uso: node .dev/servidor.mjs [porta]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TIPOS = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2' };
// Como no Playloop: nenhum outro site pode ser acessado de dentro do jogo.
const CSP = "default-src 'none'; script-src * 'unsafe-inline'; style-src * 'unsafe-inline'; font-src *; img-src * data: blob:; media-src * data: blob:; connect-src *";

export function criarServidor() {
  return http.createServer(async (req, res) => {
    let p = decodeURIComponent(new URL(req.url || '/', 'http://x').pathname);
    if (p === '/') p = '/.dev/moldura.html';
    if (p === '/jogo/playloop.js') p = '/.dev/playloop-falso.js';
    else if (p.startsWith('/jogo/.dev')) p = '/nao-existe'; // o Playloop não importa .dev
    else if (p.startsWith('/jogo/')) p = p.slice(5);
    if (p === '/') p = '/index.html';
    const arq = path.resolve(raiz, '.' + p);
    if (!arq.startsWith(raiz + path.sep) || arq.includes(path.sep + '.git' + path.sep)) { res.writeHead(403).end(); return; }
    try {
      const corpo = await readFile(arq);
      /** @type {Record<string,string>} */
      const h = { 'Content-Type': TIPOS[/** @type {keyof typeof TIPOS} */ (path.extname(arq).slice(1))] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' };
      if ((req.url || '').startsWith('/jogo/')) h['Content-Security-Policy'] = CSP.replaceAll('*', `http://${req.headers.host}`);
      res.writeHead(200, h).end(corpo);
    } catch { res.writeHead(404, { 'Access-Control-Allow-Origin': '*' }).end('não achei ' + p); }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const porta = +(process.argv[2] || 8080);
  criarServidor().listen(porta, () => console.log(`Peleja em http://localhost:${porta}  (só o jogo: /jogo/index.html)`));
}
