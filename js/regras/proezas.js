// @ts-check
// Proezas: feitos que abrem heróis, poderes e fusões. Nunca dão vida nem dano.
import { B } from './balanco.js';
import { FUSOES, PODERES } from './poderes.js';

const N = B.proezas;
/** A chave é o que a proeza abre. O texto diz o que fazer. @type {Record<string, {nome:string, texto:string}>} */
export const PROEZAS = {
  damiao: { nome: 'Cara a cara', texto: 'Chegue à peleja do Sertão.' },
  tiao: { nome: 'Sertão vencido', texto: 'Vença a peleja do Sertão.' },
  quiteria: { nome: 'Mato adentro', texto: 'Chegue à terceira sala da Mata.' },
  espinho: { nome: 'Pega ladrão', texto: 'Alcance o rival e tome o prêmio.' },
  balao: { nome: 'Golpe cheio', texto: `Derrube ${N.golpe} com um só golpe.` },
  punhais: { nome: 'Por um triz', texto: `Escape por um triz ${N.triz} vezes em uma sala.` },
  pipa: { nome: 'Pé ligeiro', texto: 'Chegue ao prêmio antes do rival.' },
  vela: { nome: 'Fé no fim', texto: 'Limpe uma sala com um só coração.' },
  laco: { nome: 'Couro fechado', texto: `Limpe ${N.limpas} salas seguidas sem se ferir.` },
  polvora: { nome: 'Fogo amigo', texto: `Derrube ${N.encantado} na explosão de um encantado.` },
  fita: { nome: 'Conta comprida', texto: `Derrube ${N.soma}, somando as partidas.` },
  curral: { nome: 'Volta cheia', texto: `Feche o Laço em volta de ${N.volta}.` },
  procissao: { nome: 'Sino da matriz', texto: `Toque o Sino ${N.sino} vezes em uma descida.` },
  rabiola: { nome: 'Linha e fita', texto: 'Leve a Pipa e a Fita Benta juntas até um chefe.' },
  saojoao: { nome: 'Noite de festa', texto: `Derrube ${N.golpao} com um só golpe.` },
};

/** Poderes e fusões que ainda não podem aparecer. @param {Record<string, number>} feitas @returns {string[]} */
export const fechadosDe = (feitas) => Object.keys(PROEZAS).filter((id) => (id in PODERES || id in FUSOES) && !feitas[id]);

/** O que o mundo conta em cada sala, para as proezas. */
export const contagem = () => ({ golpe: 0, grupo: { t: -1, fonte: '', n: 0 }, encantado: 0, triz: 0, volta: 0, sino: 0, pegou: 0, antes: 0, feridas: 0 });

/**
 * Proezas cumpridas agora e ainda não guardadas.
 * @param {any} m @param {import('./partida.js').Partida} p @param {{proezas:Record<string, number>, derrubados:number}} dados @returns {string[]}
 */
export function conferir(m, p, dados) {
  const f = m.feitos, limpa = m.fase === 'portas' || m.fim === 'porta' || m.fim === 'vitoria';
  const tem = (/** @type {string} */ id) => m.poderes.some((/** @type {any} */ q) => q.id === id);
  /** @type {Record<string, boolean>} */
  const fez = {
    damiao: m.sala >= 5, tiao: m.sala > 5 || (m.sala === 5 && limpa), quiteria: m.sala >= 8,
    espinho: f.pegou > 0, balao: f.golpe >= N.golpe, punhais: f.triz >= N.triz,
    pipa: f.antes > 0, vela: limpa && m.heroi.vida === 1 && !m.chefe,
    laco: limpa && !f.feridas && p.feitos.limpas + 1 >= N.limpas,
    polvora: f.encantado >= N.encantado, fita: dados.derrubados + m.derrubados >= N.soma,
    curral: f.volta >= N.volta, procissao: p.feitos.sino + f.sino >= N.sino, rabiola: !!m.chefe && tem('pipa') && tem('fita'),
    saojoao: f.golpe >= N.golpao,
  };
  return Object.keys(PROEZAS).filter((id) => fez[id] && !dados.proezas[id]);
}

/** Quanto falta, para as que dão para contar aos poucos. @param {string} id @param {{derrubados:number}} dados @returns {string} */
export const quantoFoi = (id, dados) => (id === 'fita' ? `${Math.min(N.soma, dados.derrubados)} de ${N.soma}` : '');
