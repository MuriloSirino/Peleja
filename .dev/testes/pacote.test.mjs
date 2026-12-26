// O que o Playloop exige dos arquivos do jogo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '../..'), ler = (p) => readFileSync(path.join(raiz, p), 'utf8');
const arquivos = execSync('git ls-files -co --exclude-standard', { cwd: raiz, encoding: 'utf8' }).trim().split('\n').filter((p) => !p.startsWith('.dev/') && p !== 'README.md');

test('index.html adianta exatamente os módulos que o jogo importa', () => {
  const vistos = new Set();
  const anda = (p) => { if (vistos.has(p)) return; vistos.add(p); for (const m of ler(p).matchAll(/^(?:import|export)[^;]*?from '(\.[^']+)'/gm)) anda(path.posix.normalize(path.posix.join(path.posix.dirname(p), m[1]))); };
  anda('js/jogo.js');
  assert.deepEqual([...ler('index.html').matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]).sort(), [...vistos].sort());
});
test('playloop.js vem antes de qualquer código do jogo', () => { assert.equal([...ler('index.html').matchAll(/<script[^>]*src="([^"]+)"/g)][0][1], 'playloop.js'); });
test('tamanho, quantidade, tipos e nomes', () => {
  assert.ok(arquivos.length <= 100); let total = 0;
  for (const p of arquivos) { const t = statSync(path.join(raiz, p)).size; total += t; assert.ok(t <= 4e6, p); assert.match(p, /^[\w./-]+\.(html|js|mjs|css|json|txt|svg|png|jpg|gif|webp|mp3|ogg|wav|m4a|woff2?|ttf|otf)$/); }
  assert.ok(total <= 5e6, `${total}`);
});
test('nada proibido: guarda do navegador, avisos, outros sites', () => {
  for (const p of arquivos.filter((x) => /\.(js|html|css)$/.test(x))) assert.doesNotMatch(ler(p), /localStorage|sessionStorage|indexedDB|document\.cookie|\b(alert|confirm|prompt|open)\(|https?:\/\/|<form|<a\b/, p);
});
test('ficha do jogo', () => {
  const f = JSON.parse(ler('playloop.json')), png = readFileSync(path.join(raiz, f.image));
  assert.ok(f.name.length <= 20 && f.tagline.length <= 32); assert.match(f.color, /^#[0-9a-f]{6}$/i);
  assert.ok(png.length <= 1e6 && !f.image.includes('/')); assert.equal(png.readUInt32BE(16), png.readUInt32BE(20), 'capa quadrada');
});
