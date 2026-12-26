// @ts-check
// Peças pequenas das telas de papel.
import { HEROIS } from './regras/linhagem.js';
import { FUSOES, PODERES } from './regras/poderes.js';

/** Cria um elemento dentro de outro. @param {HTMLElement} pai @param {string} tag @param {string} [t] @param {string} [c] */
export function por(pai, tag, t = '', c = '') { const e = document.createElement(tag); e.textContent = t; if (c) e.className = c; pai.append(e); return e; }
/** Botão: "acao" diz ao jogo o que fazer. @param {HTMLElement} pai @param {string} t @param {string} acao @param {string} [c] */
export function botao(pai, t, acao, c = '') { const e = por(pai, 'div', t, 'botao ' + c); e.dataset.acao = acao; e.setAttribute('role', 'button'); return e; }
/** @param {string[]} v @param {HTMLElement} pai @param {string} [cite] */
export function versos(v, pai, cite) { const q = por(pai, 'blockquote'); v.forEach((l) => por(q, 'div', l)); if (cite) por(q, 'cite', cite); }

/** Nome do que uma proeza abre. @param {string} id @returns {string} */
export const nomeDe = (id) => (id in HEROIS ? HEROIS[id].nome : (/** @type {any} */ (PODERES)[id] || /** @type {any} */ (FUSOES)[id]).nome);
