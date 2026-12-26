// @ts-check
// Promessas: dificuldades que a pessoa escolhe depois da primeira vitória.
// Na descida sem fim, cada andar cobra mais uma.
import { B } from './balanco.js';
import { criarSorteio, misturar } from './sorteio.js';
import { andarDe, trechoDe } from './partida.js';

/** Cada uma muda o comportamento da descida, nunca só a vida dos inimigos. A ordem é a da descida sem fim. */
export const PROMESSAS = /** @type {Record<string, {nome:string, texto:string}>} */ ({
  cerco: { nome: 'Promessa do Cerco', texto: 'Mais assombrações atacam ao mesmo tempo.' },
  jejum: { nome: 'Promessa do Jejum', texto: 'Vencer um chefe não devolve corações.' },
  visita: { nome: 'Promessa da Visita', texto: 'Aparecem assombrações de outros andares.' },
  encanto: { nome: 'Promessa do Encanto', texto: 'Vêm muito mais encantados em cada sala.' },
  ira: { nome: 'Promessa da Ira', texto: 'Todo chefe já começa bravo.' },
  porteira: { nome: 'Promessa da Porteira', texto: 'No fim da sala, duas portas em vez de três.' },
});

/** A promessa que o andar desta sala acrescenta na descida sem fim. @param {{sala:number, promessas:string[]}} p @returns {string[]} */
function cobradas(p) {
  const n = trechoDe(p.sala);
  return n > 0 ? Object.keys(PROMESSAS).filter((k) => !p.promessas.includes(k)).slice(0, n) : [];
}
/** Todas as que valem nesta sala. @param {{sala:number, promessas:string[]}} p @returns {string[]} */
export const valendo = (p) => [...p.promessas, ...cobradas(p)];
/** A que estreia no andar desta sala, se houver. @param {{sala:number, promessas:string[]}} p @returns {string|null} */
export function estreiaDoTrecho(p) { const n = trechoDe(p.sala), l = cobradas(p); return n > 0 && l.length === n ? l[n - 1] : null; }

/** Quem mora em cada andar. */
export const MORADORES = [['cascavel', 'mula', 'carcara', 'jagunco'], ['curupira', 'caipora', 'mapinguari', 'saci'], ['lobisomem', 'cuca', 'cabra', 'penada']];
/**
 * Quem vem de outro andar nas cinco salas em volta desta. A alma penada nunca viaja: ela precisa do escuro.
 * @param {{semente:number, sala:number, promessas:string[]}} p @returns {string[]}
 */
export function visitas(p) {
  if (!valendo(p).includes('visita')) return [];
  const a = andarDe(p.sala), fora = MORADORES.filter((_, i) => i !== a - 1).map((l) => l.filter((t) => t !== 'penada'));
  const s = criarSorteio(misturar(p.semente, Math.ceil(p.sala / B.salasPorAndar), 555));
  return fora.map((l) => s.um(l));
}
