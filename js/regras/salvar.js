// @ts-check
// Formato do save: versão, validação campo a campo e migração. Não fala com o Playloop.
import { B } from './balanco.js';
import { FUSOES, PODERES } from './poderes.js';
import { anotacaoVazia, trechoDe } from './partida.js';
import { HEROIS, LENDAS, titulo } from './linhagem.js';
import { PROEZAS } from './proezas.js';
import { PROMESSAS } from './promessas.js';
import { PELEJAS, tetoDe } from './fama.js';

export const VERSAO = 6;
export const LIMITE = 90 * 1024; // folga abaixo dos 100 KB do Playloop
export const MAX_FOLHETOS = 60;
const SALA_MAXIMA = 9999;

/**
 * @typedef {{versao:number, partida:import('./partida.js').Partida|null, linhagem:import('./linhagem.js').Campeao[],
 *   folhetos:import('./linhagem.js').Campeao[], proezas:Record<string,number>, vistos:string[],
 *   promessas:string[], derrubados:number,
 *   jeito:import('./fama.js').Jeito, heroi:string, partidas:number, vitorias:number, melhorSala:number, melhorPontos:number}} Dados
 *   proezas: as cumpridas (1); promessas: as escolhidas para a próxima descida; derrubados: a soma de todas as partidas
 */

/** @returns {Dados} */
export const dadosVazios = () => ({
  versao: VERSAO, partida: null, linhagem: [], folhetos: [], proezas: {}, vistos: [], promessas: [], derrubados: 0, heroi: 'zefa', jeito: 'braba',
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
  // versão 3: tudo aparecia desde o começo; o que a pessoa já levou até uma vitória, ou leva agora, continua aberto
  3: (d) => {
    const l = (/** @type {any} */ q) => (Array.isArray(q) ? q.filter((c) => c && typeof c === 'object') : []);
    const folhetos = l(d.folhetos).map((c, i, t) => {
      const ant = t[i - 1], v = ant && typeof ant.nome === 'string' ? { ...ant, heroi: lerHeroi(ant.heroi), lenda: false } : LENDAS[2];
      return { ...c, marcos: [], titulo: titulo(v, lerHeroi(c.heroi)), contra: v.heroi };
    });
    /** @type {Record<string, number>} */
    const proezas = {};
    for (const c of [...folhetos, ...l(d.linhagem), ...l([d.partida])]) {
      const ids = lerPoderes(c.poderes).map((p) => p.id);
      for (const id of [...ids, ...Object.entries(FUSOES).filter(([, f]) => f.de.every((q) => ids.includes(q))).map(([f]) => f)]) if (id in PROEZAS) proezas[id] = 1;
    }
    return { ...d, versao: 4, folhetos, proezas };
  },
  // o Chapéu passou a vir aberto e o Espinho virou proeza: quem já jogava fica com os dois
  4: (d) => { const p = d.partida, x = /** @type {string[]} */ (['espinho', 'chapeu']); return { ...d, versao: 5, proezas: { ...d.proezas, espinho: 1 }, partida: p && Array.isArray(p.fechados) ? { ...p, fechados: p.fechados.filter((/** @type {string} */ id) => !x.includes(id)) } : p }; },
  // chegou a escolha da peleja: quem já jogava segue na Braba, sem fama nenhuma
  5: (d) => ({ ...d, versao: 6 }),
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
const lerJeito = (/** @type {any} */ j) => /** @type {import('./fama.js').Jeito} */ (typeof j === 'string' && Object.hasOwn(PELEJAS, j) ? j : 'braba');
const lerChaves = (/** @type {any} */ l, /** @type {object} */ validas) => /** @type {string[]} */ (Array.isArray(l) ? [...new Set(l.filter((k) => typeof k === 'string' && Object.hasOwn(validas, k)))] : []);
const lerMarcos = (/** @type {any} */ l) => (Array.isArray(l) ? l.slice(0, B.andares).map(lerPoderes) : []);

/** @param {any} c @returns {import('./linhagem.js').Campeao|null} */
function lerCampeao(c) {
  if (!c || typeof c !== 'object' || typeof c.nome !== 'string') return null;
  const poderes = lerPoderes(c.poderes), h = c.habitos || {};
  if (!poderes.length) return null;
  const fechados = lerChaves(c.fechados, FUSOES);
  return {
    ...(fechados.length ? { fechados } : {}),
    ...(typeof c.titulo === 'string' && c.titulo ? { titulo: c.titulo.slice(0, 90), contra: lerHeroi(c.contra) } : {}),
    ...(c.jeito ? { jeito: lerJeito(c.jeito) } : {}),
    ...(c.promessas ? { promessas: int(c.promessas, 0, 9, 0) } : {}), ...(c.fundo ? { fundo: int(c.fundo, 0, SALA_MAXIMA, 0) } : {}),
    nome: c.nome.slice(0, 40), heroi: lerHeroi(c.heroi), lenda: false, semente: int(c.semente, 0, 4294967295, 1), numero: int(c.numero, 0, 1e6, 1),
    marcos: lerMarcos(c.marcos), poderes, habitos: { dist: num(h.dist, 30, 260, 95), lado: num(h.lado, -1, 1, 0), parado: num(h.parado, 0, 1, 0) },
  };
}

/** @param {any} p @returns {import('./partida.js').Partida|null} */
function lerPartida(p) {
  if (!p || typeof p !== 'object' || typeof p.semente !== 'number' || !Number.isFinite(p.semente)) return null;
  const sala = int(p.sala, 0, SALA_MAXIMA, 0), vida = int(p.vida, 0, B.heroi.vida, 0);
  if (sala < 1 || vida < 1) return null;
  const jeito = lerJeito(p.jeito);
  const habitos = anotacaoVazia();
  for (const k of /** @type {(keyof typeof habitos)[]} */ (Object.keys(habitos))) habitos[k] = num(p.habitos && p.habitos[k], 0, 1e7, 0);
  return {
    semente: int(p.semente, 0, 4294967295, 1), sala, vida, pontos: int(p.pontos, 0, 1e9, 0),
    primeiro: Object.hasOwn(PODERES, p.primeiro) ? p.primeiro : 'brasa', poderes: lerPoderes(p.poderes), habitos,
    heroi: lerHeroi(p.heroi), marcos: lerMarcos(p.marcos), fechados: lerChaves(p.fechados, PROEZAS), promessas: lerChaves(p.promessas, PROMESSAS),
    feitos: { limpas: int(p.feitos && p.feitos.limpas, 0, 1e6, 0), sino: int(p.feitos && p.feitos.sino, 0, 1e6, 0) },
    jeito, fama: int(p.fama, B.fama.comeca[jeito], tetoDe(jeito, trechoDe(sala)), B.fama.comeca[jeito]),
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
  if (d.proezas && typeof d.proezas === 'object') for (const [k, n] of Object.entries(d.proezas)) if (n === 1 && Object.hasOwn(PROEZAS, k)) proezas[k] = 1;
  // os heróis dependem só de até onde a pessoa já desceu
  const vitorias = int(d.vitorias, 0, 1e9, 0), melhorSala = int(d.melhorSala, 0, SALA_MAXIMA, 0);
  for (const [h, q] of Object.entries(HEROIS)) if (q.sala && (vitorias || melhorSala >= q.sala)) proezas[h] = 1;
  return {
    futuro: false,
    dados: {
      versao: VERSAO, partida: lerPartida(d.partida), linhagem: lista(d.linhagem).slice(-3), folhetos: lista(d.folhetos).slice(-MAX_FOLHETOS), proezas,
      vistos: Array.isArray(d.vistos) ? [...new Set(d.vistos.filter((/** @type {any} */ x) => typeof x === 'string' && x.length < 20))].slice(0, 90) : [],
      heroi: lerHeroi(d.heroi), jeito: lerJeito(d.jeito), partidas: int(d.partidas, 0, 1e9, 0), vitorias,
      promessas: vitorias ? lerChaves(d.promessas, PROMESSAS) : [], derrubados: int(d.derrubados, 0, 1e12, 0), melhorSala, melhorPontos: int(d.melhorPontos, 0, 1e9, 0),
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
