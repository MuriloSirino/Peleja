// @ts-check
// Formato do save: versão, validação campo a campo e migração. Não fala com o Playloop.
import { B } from './balanco.js';
import { PODERES } from './poderes.js';
import { anotacaoVazia, ULTIMA } from './partida.js';
import { HEROIS } from './linhagem.js';

export const VERSAO = 3;
export const LIMITE = 90 * 1024; // folga abaixo dos 100 KB do Playloop
export const MAX_FOLHETOS = 60;

/**
 * @typedef {{versao:number, partida:import('./partida.js').Partida|null, linhagem:import('./linhagem.js').Campeao[],
 *   folhetos:import('./linhagem.js').Campeao[], proezas:Record<string,number>, vistos:string[],
 *   heroi:string, partidas:number, vitorias:number, melhorSala:number, melhorPontos:number}} Dados
 */

/** @returns {Dados} */
export const dadosVazios = () => ({
  versao: VERSAO, partida: null, linhagem: [], folhetos: [], proezas: {}, vistos: [], heroi: 'zefa',
  partidas: 0, vitorias: 0, melhorSala: 0, melhorPontos: 0,
});

/** Migrações: a chave é a versão antiga; a função devolve os dados na versão seguinte. @type {Record<number, (d:any)=>any>} */
export const MIGRACOES = {
  // versão 0: rascunho sem número de versão, com um campeão só
  0: (d) => ({ ...d, versao: 1, linhagem: Array.isArray(d.linhagem) ? d.linhagem : d.campeao ? [d.campeao] : [] }),
  // versão 1: só havia o Sertão e a Zefa; quem venceu ali tinha um marco só
  1: (d) => {
    const c = (/** @type {any} */ l) => (Array.isArray(l) ? l.map((q) => (q && typeof q === 'object' ? { ...q, heroi: 'zefa', marcos: [q.poderes] } : q)) : l);
    return { ...d, versao: 2, heroi: 'zefa', linhagem: c(d.linhagem), folhetos: c(d.folhetos), partida: d.partida ? { ...d.partida, heroi: 'zefa', marcos: [] } : null };
  },
  // versão 2: ainda não havia a Noite, Tião e Quitéria; os campeões de dois andares continuam valendo
  2: (d) => ({ ...d, versao: 3 }),
};

const num = (/** @type {any} */ v, /** @type {number} */ min, /** @type {number} */ max, /** @type {number} */ padrao) =>
  (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : padrao);
const int = (/** @type {any} */ v, /** @type {number} */ min, /** @type {number} */ max, /** @type {number} */ padrao) => Math.floor(num(v, min, max, padrao));

/** @param {any} l */
function lerPoderes(l) {
  if (!Array.isArray(l)) return [];
  const ja = new Set();
  return l.filter((p) => p && typeof p.id === 'string' && Object.hasOwn(PODERES, p.id) && !ja.has(p.id) && ja.add(p.id))
    .map((p) => ({ id: p.id, nivel: int(p.nivel, 1, B.nivelMaximo, 1) }));
}

const lerHeroi = (/** @type {any} */ h) => (typeof h === 'string' && Object.hasOwn(HEROIS, h) ? h : 'zefa');
const lerMarcos = (/** @type {any} */ l) => (Array.isArray(l) ? l.slice(0, B.andares).map(lerPoderes) : []);

/** @param {any} c @returns {import('./linhagem.js').Campeao|null} */
function lerCampeao(c) {
  if (!c || typeof c !== 'object' || typeof c.nome !== 'string') return null;
  const poderes = lerPoderes(c.poderes), h = c.habitos || {};
  if (!poderes.length) return null;
  return {
    nome: c.nome.slice(0, 40), heroi: lerHeroi(c.heroi), lenda: false, semente: int(c.semente, 0, 4294967295, 1), numero: int(c.numero, 0, 1e6, 1),
    marcos: lerMarcos(c.marcos), poderes, habitos: { dist: num(h.dist, 30, 260, 95), lado: num(h.lado, -1, 1, 0), parado: num(h.parado, 0, 1, 0) },
  };
}

/** @param {any} p @returns {import('./partida.js').Partida|null} */
function lerPartida(p) {
  if (!p || typeof p !== 'object' || typeof p.semente !== 'number' || !Number.isFinite(p.semente)) return null;
  const sala = int(p.sala, 0, 99, 0), vida = int(p.vida, 0, B.heroi.vida, 0);
  if (sala < 1 || sala > ULTIMA || vida < 1) return null;
  const habitos = anotacaoVazia();
  for (const k of /** @type {(keyof typeof habitos)[]} */ (Object.keys(habitos))) habitos[k] = num(p.habitos && p.habitos[k], 0, 1e7, 0);
  return {
    semente: int(p.semente, 0, 4294967295, 1), sala, vida, pontos: int(p.pontos, 0, 1e9, 0),
    primeiro: Object.hasOwn(PODERES, p.primeiro) ? p.primeiro : 'brasa', poderes: lerPoderes(p.poderes), habitos,
    heroi: lerHeroi(p.heroi), marcos: lerMarcos(p.marcos),
  };
}

/**
 * Lê o que veio do Playloop. "futuro" = save feito por uma versão mais nova do jogo: não pode ser sobrescrito.
 * @param {any} bruto @returns {{dados:Dados, futuro:boolean}}
 */
export function lerDados(bruto) {
  const d0 = dadosVazios();
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return { dados: d0, futuro: false };
  let d = bruto, v = int(bruto.versao, 0, 1e6, 0);
  if (v > VERSAO) return { dados: d0, futuro: true };
  while (v < VERSAO) { d = MIGRACOES[v](d); v++; }
  const lista = (/** @type {any} */ l) => /** @type {any[]} */ (Array.isArray(l) ? l.map(lerCampeao).filter(Boolean) : []);
  /** @type {Record<string, number>} */
  const proezas = {};
  if (d.proezas && typeof d.proezas === 'object') for (const [k, n] of Object.entries(d.proezas).slice(0, 100)) if (k.length < 30 && typeof n === 'number' && Number.isFinite(n)) proezas[k] = n;
  return {
    futuro: false,
    dados: {
      versao: VERSAO, partida: lerPartida(d.partida), linhagem: lista(d.linhagem).slice(-3), folhetos: lista(d.folhetos).slice(-MAX_FOLHETOS), proezas,
      vistos: Array.isArray(d.vistos) ? [...new Set(d.vistos.filter((/** @type {any} */ x) => typeof x === 'string' && x.length < 20))].slice(0, 90) : [],
      heroi: lerHeroi(d.heroi), partidas: int(d.partidas, 0, 1e9, 0), vitorias: int(d.vitorias, 0, 1e9, 0),
      melhorSala: int(d.melhorSala, 0, ULTIMA, 0), melhorPontos: int(d.melhorPontos, 0, 1e9, 0),
    },
  };
}

const bytes = (/** @type {any} */ o) => new TextEncoder().encode(JSON.stringify(o)).length;

/** Corta os folhetos mais antigos até caber. @param {Dados} d @returns {Dados} */
export function caber(d) {
  const c = { ...d, folhetos: d.folhetos.slice(-MAX_FOLHETOS) };
  while (c.folhetos.length > 1 && bytes(c) > LIMITE) c.folhetos = c.folhetos.slice(1);
  return c;
}
