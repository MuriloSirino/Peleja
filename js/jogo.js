// @ts-check
// Junta tudo: toque, tempo, telas e as conversas entre regras, desenho, som e Playloop.
import { B } from './regras/balanco.js';
import { criarMundo, passo, seguir } from './regras/mundo.js';
import { andarDe, noAndar, novaPartida, proximaSala, somarHabitos, trechoDe, ULTIMA } from './regras/partida.js';
import { chefeDoAndar, comArtigo, coroar, HEROIS, novoCampeao, titulo } from './regras/linhagem.js';
import { caber, dadosVazios, lerDados } from './regras/salvar.js';
import { quadra, versoDoRival } from './regras/versos.js';
import { FAMILIAS, FUSOES, PODERES } from './regras/poderes.js';
import { conferir, fechadosDe, PROEZAS, quantoFoi } from './regras/proezas.js';
import { famaDepois, PELEJAS } from './regras/fama.js';
import { estreiaDoTrecho, PROMESSAS, visitas } from './regras/promessas.js';
import { criarSom } from './som.js';
import { criarPonte } from './ponte.js';
import { criarCena } from './desenho/cena.js';
import { criarPainel } from './desenho/painel.js';
import { botao, nomeDe, por as porEm, versos } from './papel.js';
import { carimbar, COR, perigo, pincel, tela } from './desenho/tinta.js';

const $ = (/** @type {string} */ id) => /** @type {HTMLElement} */ (document.getElementById(id));
const mesa = $('mesa'), folha = /** @type {HTMLCanvasElement} */ ($('folha')), polegar = $('polegar'), letreiro = $('letreiro'), cartao = $('cartao'), fim = $('fim');
const cenaEl = /** @type {HTMLCanvasElement} */ ($('cena'));
const cena = criarCena(cenaEl), painel = criarPainel(/** @type {HTMLCanvasElement} */ ($('painel')), cena.figuras), som = criarSom(), ponte = criarPonte();

/** Quem derrubou e como evitar da próxima vez. @type {Record<string, [string, string]>} */
const DICAS = {
  corpo: ['Corpo-seco', 'Ele pula onde você vai estar. Mude o rumo e pise nos ossos.'],
  mula: ['Mula sem cabeça', 'Saia da linha. Quando ela bate na borda, fica tonta.'],
  fogo: ['Fogo no chão', 'Ele queima por alguns segundos. Dê a volta.'],
  carcara: ['Carcará', 'Quando a sombra travar no chão, vire para o outro lado.'],
  cascavel: ['Cascavel', 'Ouviu ou viu o chocalho? Não pare por perto.'],
  jagunco: ['Jagunço fantasma', 'Cruze a linha de mira e encurrale ele na borda.'],
  encantado: ['Encantado de fogo', 'O que tem coroa de fogo explode ao cair. Bata e saia.'],
  dois: ['Encantado duplo', 'Ao cair, vira dois pequenos. Guarde um golpe para eles.'],
  santo: ['Encantado guardião', 'Dentro da roda dele ninguém se fere. Derrube ele primeiro.'],
  curupira: ['Curupira', 'As pegadas mentem: ele surge do outro lado. Fuja para onde elas apontam.'],
  caipora: ['Caipora', 'O apito dela cura e apressa os outros. Fure a horda até ela.'],
  mapinguari: ['Mapinguari', 'Pela frente nada fere. Ataque quando a boca da barriga abrir.'],
  saci: ['Saci', 'Saia da linha dele. Se levar um poder, alcance-o para recuperar.'],
  lobisomem: ['Lobisomem', 'São dois saltos seguidos. Guarde espaço para o segundo.'],
  cuca: ['Cuca', 'As poças de sono não ferem, mas pesam o passo. Não perca as saídas.'],
  cabra: ['Cabra-cabriola', 'Saia da linha dela. Ao cair, vira três cabritos.'],
  cabrito: ['Cabritos', 'Não derrube a cabra quando estiver cercado.'],
  penada: ['Alma penada', 'Os seus passos deixam luz. Passe onde já pisou para enxergá-la.'],
  onda: ['Sanfona do rival', 'Entre no anel que já passou.'],
  ervas: ['Ramos do rival', 'Depois do primeiro golpe, corra para onde ele caiu.'],
  polvora: ['Pólvora do rival', 'Ela estoura em fila. Saia para o lado.'],
  saojoao: ['São João do rival', 'Saia do lado da pólvora, entre os foguetes.'],
  pipa: ['Linha da pipa', 'Ela varre um lado e depois o outro. Troque de lado.'],
  rabiola: ['Rabiola', 'Um lado, depois o outro, e de novo. Troque a cada vez.'],
  punhais: ['Punhais do rival', 'O meio, entre os dois cortes, é seguro.'],
  fita: ['Fitas do rival', 'Fique bem no meio do triângulo.'],
  lacada: ['Laço do rival', 'Mude o rumo assim que a roda aparecer no chão.'],
  balao: ['Balões', 'Eles caem um depois do outro. Continue andando.'],
  laco: ['Volta fechada', 'Entre no meio do anel e saia antes que ele se feche.'],
  espinho: ['Espinhos do chefe', 'Fique entre duas pontas da estrela.'],
  vela: ['Velas do chefe', 'O fogo fica um tempo no chão. Dê a volta.'],
  curral: ['Curral do chefe', 'A cerca tem uma porteira aberta do lado dele.'],
  procissao: ['Almas', 'Elas viram devagar. Faça curvas fechadas.'],
  talho: ['Facão largo', 'Saia do leque ou passe para as costas.'],
  corrida: ['Corrida do rival', 'Saia de lado: a corrida é sempre reta.'],
  sino: ['Badalada', 'Afaste-se antes que o círculo encha.'],
  amolado: ['Corte longo', 'Ande de lado, nunca para trás.'],
  buscape: ['Busca-pé', 'Passe entre as setas.'], redemoinho: ['Redemoinho', 'Ele puxa. Saia cedo.'], chapeu: ['Chapéu voador', 'Ele vai e volta pelo mesmo caminho.'],
  terco: ['Contas do terço', 'Fique longe e passe entre elas.'], boitata: ['Boitatá', 'Faça curvas: ele vira devagar.'], cortavento: ['Corta-Vento', 'Saia da cruz e fique em um dos quatro cantos.'],
};

/** @type {import('./regras/salvar.js').Dados} */ let dados = dadosVazios();
/** @type {import('./regras/partida.js').Partida} */ let partida;
/** @type {any} */ let mundo;
/** Depois da peleja final, até a pessoa escolher. */ let decidir = false;
/** A sala 16 já garantida, enquanto a pessoa escolhe a porta da 15. @type {import('./regras/partida.js').Partida|null} */ let reserva = null;
/** 'carrega' | 'espera' (primeiro toque) | 'jogo' | 'vira' | 'fim' */
let estado = 'carrega';
let pausado = false, precisaToque = false, podeSalvar = false, podeRecomecar = false;
let quadro = 0, antes = 0, sobra = 0, congela = 0, alvoSeta = '';
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

const salvar = () => { if (podeSalvar) ponte.salvar(caber({ ...dados, partida: estado === 'fim' ? null : reserva || partida })); };
/** Zefa está sempre; os outros chegam com as proezas. */
const conhecidos = () => Object.keys(HEROIS).filter((h) => !HEROIS[h].sala || dados.proezas[h]);
const campeaoDaqui = () => chefeDoAndar(dados.linhagem, andarDe(partida.sala));
/** O que a cena precisa ter gravado para uma sala: andar, chefe, herói, se é a sala do chefe e quem vem de fora. @param {import('./regras/partida.js').Partida} p @returns {[number, string, string, boolean, string[]]} */
const elenco = (p) => [andarDe(p.sala), chefeDoAndar(dados.linhagem, andarDe(p.sala)).heroi, p.heroi, noAndar(p.sala) === B.salasPorAndar, visitas(p)];
const novaDescida = () => novaPartida(novaSemente(), !dados.vitorias && dados.partidas < 1, dados.heroi, fechadosDe(dados.proezas), dados.promessas, dados.jeito);
const novaSemente = () => crypto.getRandomValues(new Uint32Array(1))[0];

// ------------------------------------------------------------------ toque
let dedo = -1, ox = 0, oy = 0;
const direcao = { x: 0, y: 0 };
/** @param {PointerEvent} e */
function encostar(e) {
  e.preventDefault();
  som.acordar();
  if (pausado) return;
  const b = /** @type {HTMLElement|null} */ (/** @type {Element} */ (e.target).closest('[data-acao]'));
  if (b && !precisaToque) {
    if (e.timeStamp - folhaDesde < (mundo.fim === 'vitoria' ? 600 : 450) && !bau.aberto) return; // a tela final acabou de chegar: o dedo ainda era da luta
    soltarBotao(); apertado = { b, id: e.pointerId, x: e.clientX, y: e.clientY }; b.classList.add('aperta'); return;
  }
  if (bau.aberto) return;
  if (!precisaToque && estado === 'espera' && /** @type {Element} */ (e.target).closest('#escolha')) return; // entre os cartões, não começa sem querer
  if (precisaToque) { precisaToque = false; $('retomar').classList.remove('on'); }
  if (estado === 'fim') { if (!podeRecomecar || !recomecar()) return; }
  if (estado === 'espera' && !comecar()) return;
  if (dedo >= 0 || estado === 'carrega') return;
  dedo = e.pointerId; ox = e.clientX; oy = e.clientY;
  try { mesa.setPointerCapture(e.pointerId); } catch { /* sem captura, segue igual */ }
  polegar.classList.add('on'); mostrarPolegar(0, 0);
}
/** @param {number} dx @param {number} dy */
function mostrarPolegar(dx, dy) { polegar.style.transform = `translate(${ox}px,${oy}px)`; /** @type {HTMLElement} */ (polegar.firstElementChild).style.transform = `translate(${dx}px,${dy}px)`; }
/** @param {PointerEvent} e */
function arrastar(e) {
  if (apertado && e.pointerId === apertado.id && Math.hypot(e.clientX - apertado.x, e.clientY - apertado.y) > 14 && !apertado.b.closest('#escolha')) {
    // arrastou a partir do botão da abertura: queria andar, não abrir o baú
    const { x, y, id } = apertado; soltarBotao();
    if (estado === 'espera' && !bau.aberto && comecar()) { dedo = id; ox = x; oy = y; polegar.classList.add('on'); }
  }
  if (e.pointerId !== dedo) return;
  e.preventDefault();
  let dx = e.clientX - ox, dy = e.clientY - oy;
  const d = Math.hypot(dx, dy), max = 44;
  // o centro acompanha o dedo: inverter a direção é sempre rápido
  if (d > max) { ox += dx * (1 - max / d); oy += dy * (1 - max / d); dx *= max / d; dy *= max / d; }
  if (d < 7) direcao.x = direcao.y = 0; else { direcao.x = dx / Math.hypot(dx, dy); direcao.y = dy / Math.hypot(dx, dy); }
  mostrarPolegar(dx, dy);
}
/** @param {PointerEvent} e */
function soltar(e) {
  som.acordar();
  if (apertado && e.pointerId === apertado.id) { const { b } = apertado; soltarBotao(); if (e.type === 'pointerup' && b.isConnected) agir(b.dataset.acao || ''); return; }
  if (e.pointerId === dedo) largar(); } // no toque, o navegador só libera o som quando o dedo sobe
/** Quando a tela final apareceu. */ let folhaDesde = -9999;
/** Botão sob o dedo. @type {{b:HTMLElement, id:number, x:number, y:number}|null} */ let apertado = null;
function soltarBotao() { if (apertado) apertado.b.classList.remove('aperta'); apertado = null; }
function largar() { dedo = -1; soltarBotao(); direcao.x = direcao.y = 0; polegar.classList.remove('on'); }
mesa.addEventListener('pointerdown', encostar); mesa.addEventListener('pointermove', arrastar);
mesa.addEventListener('pointerup', soltar); mesa.addEventListener('pointercancel', soltar);
for (const t of ['contextmenu', 'touchstart', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
// teclado, só para testar no computador
/** @type {Set<string>} */ const teclas = new Set();
const SETAS = /** @type {Record<string, [number, number]>} */ ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] });
addEventListener('keydown', (e) => { if (!SETAS[e.key] || pausado || bau.aberto) return; teclas.add(e.key); if (precisaToque) { precisaToque = false; $('retomar').classList.remove('on'); } if (estado === 'espera') comecar(); else if (estado === 'fim' && podeRecomecar && !e.repeat && recomecar()) comecar(); });
addEventListener('keyup', (e) => teclas.delete(e.key)); addEventListener('blur', () => teclas.clear());
function entrada() {
  if (!teclas.size) return direcao;
  let x = 0, y = 0; for (const t of teclas) { x += SETAS[t][0]; y += SETAS[t][1]; }
  return { x, y };
}

// ------------------------------------------------------------------ textos na tela
let tLetreiro = 0;
/** @param {string} a @param {string} [b] @param {number} [seg] @param {string} [classe] */
function avisar(a, b = '', seg = 2.2, classe = '') {
  /** @type {HTMLElement} */ (letreiro.children[0]).textContent = a; /** @type {HTMLElement} */ (letreiro.children[1]).textContent = b;
  letreiro.className = ''; void letreiro.offsetWidth; letreiro.className = 'on ' + classe; tLetreiro = seg;
}
function atualizarCartao() {
  const p = mundo.fase === 'portas' && mundo.tPorta <= 0 && estado === 'jogo' ? cena.portaPerto(mundo) : null;
  const chave = p ? p.id : '';
  if (chave === alvoSeta) return;
  alvoSeta = chave; cartao.className = p ? 'on' : '';
  if (!p) return;
  if (p.id === 'coracao') { cartao.replaceChildren(); porEm(cartao, 'b', 'Um coração'); porEm(cartao, 'p', mundo.heroi.vida < B.heroi.vida ? 'Todos os seus poderes já estão no máximo.' : 'Você já está com todos.'); return; }
  const q = PODERES[/** @type {keyof typeof PODERES} */ (p.id)], f = FAMILIAS[/** @type {keyof typeof FAMILIAS} */ (q.familia)];
  cartao.replaceChildren();
  const por = (/** @type {string} */ tag, /** @type {string} */ t, c = '') => { const e = document.createElement(tag); e.textContent = t; e.className = c; cartao.append(e); };
  por('b', q.nome); por('small', p.novo ? (p.nivel > 1 ? `${f.nome} · já no nível ${p.nivel}` : f.nome) : `${f.nome} · sobe para o nível ${p.nivel}`);
  por('p', p.novo ? q.texto : q.mais);
  if (p.fusao) { const u = FUSOES[/** @type {keyof typeof FUSOES} */ (p.fusao)]; por('p', `Completa o ${u.nome}: ${u.texto.toLowerCase()}`, 'fusao'); } else if (p.familia) por('p', `Três de ${FAMILIAS[/** @type {keyof typeof FAMILIAS} */ (p.familia)].nome}: ${FAMILIAS[/** @type {keyof typeof FAMILIAS} */ (p.familia)].bonus.toLowerCase()}`, 'fusao');
}

// ------------------------------------------------------------------ andamento
function montarSala() {
  mundo = criarMundo(partida, campeaoDaqui()); famaVista = false;
  cena.limpar(); sobra = 0; congela = 0;
}
/** Põe em uso as figuras do andar desta sala, gravando antes se faltarem. */
async function vestirAndar() {
  await cena.preparar(...elenco(partida));
  if (andarPronto()) vestir();
}
/** Só com tudo gravado. */
function vestir() {
  const [a, q, h, , fora] = elenco(partida);
  cena.usar(a, q, h, fora); painel.esquecer();
  const e = document.documentElement.style;
  e.setProperty('--perigo', perigo); e.setProperty('--papel', COR.papel); e.setProperty('--tinta', COR.tinta); e.setProperty('--heroi', COR.heroi);
  document.documentElement.classList.toggle('noite', andarDe(partida.sala) === 3);
}
const andarPronto = () => cena.pronto(...elenco(partida));
/** Grava o próximo andar aos poucos, quando a luta já acabou. */
function adiantarAndar() {
  // depois da Noite vem o Sertão, seja para recomeçar ou para seguir na descida sem fim
  const seguinte = { ...partida, sala: partida.sala + B.salasPorAndar - noAndar(partida.sala) + 1 };
  const [a, q, h, , fora] = elenco(seguinte);
  cena.preparar(a, q, h, false, partida.sala < ULTIMA && a === 1 ? [] : fora);
}
/** Sala da Noite em que isso já foi feito. @type {any} */ let adiantado = null;
/** A descida seguinte, sorteada antes para as figuras já estarem prontas. @type {import('./regras/partida.js').Partida|null} */ let proxima = null;
function prepararProxima() {
  proxima = novaDescida();
  const [a, q, h, , fora] = elenco(proxima);
  cena.preparar(a, q, h, false, fora);
}
/** Primeiro toque da partida. Falso: ainda está gravando as figuras. */
function comecar() {
  if (!andarPronto()) return false;
  if (mundo.partida !== partida) { vestir(); montarSala(); cena.centrar(mundo); } // acabou de trocar de herói ou de peleja
  estado = 'jogo';
  $('abertura').classList.remove('on'); atualizarPainel();
  ponte.comecar(); ponte.pontuar(mundo.pontos);
  if (partida.sala === 1) dados.partidas++;
  salvar();
  anunciarSala();
  return true;
}
const ANDARES = ['O Sertão', 'A Mata', 'A Noite'], COR_DO_PERIGO = ['vermelho', 'verde', 'laranja'], NO_ANDAR = ['no Sertão', 'na Mata', 'na Noite'];
function anunciarSala() {
  if (mundo.chefe) avisar(titulo(mundo.campeao, partida.heroi), '', B.chefe.entra, 'peleja');
  else if (noAndar(partida.sala) === 1 && trechoDe(partida.sala)) { const e = estreiaDoTrecho(partida); avisar(`${ANDARES[mundo.andar - 1]}, mais fundo`, e ? `${PROMESSAS[e].nome}: ${PROMESSAS[e].texto[0].toLowerCase()}${PROMESSAS[e].texto.slice(1)}` : 'A horda cresce mais uma vez.', 3.2, 'andar'); }
  else if (noAndar(partida.sala) === 1 && partida.sala > 1) avisar(ANDARES[mundo.andar - 1], `O perigo aqui é ${COR_DO_PERIGO[mundo.andar - 1]}.`, 2.2, 'andar');
  else if (partida.sala === 1 && !partida.poderes.length) {
    if (partida.promessas.length) avisar(`${partida.promessas.length} ${partida.promessas.length > 1 ? 'Promessas' : 'Promessa'}`, lista(partida.promessas.map((p) => PROMESSAS[p].nome.split(' ').pop() || '')), 2.2);
  }
}

/** "a, b e c". @param {string[]} l */
const lista = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0]);

function recomecar() {
  if (!proxima || !proximaPronta(proxima)) return false;
  fim.className = 'folha'; fim.replaceChildren(); podeRecomecar = false;
  partida = proxima; proxima = null; reserva = null;
  liberados = conhecidos(); cumpridas = []; fila.length = 0;
  vestir(); montarSala(); cena.centrar(mundo); atualizarPainel();
  estado = 'espera'; // o mesmo toque já começa a andar
  return true;
}
/** Quem já podia aparecer quando a partida começou. @type {string[]} */ let liberados = [];

function virarPagina() {
  folha.width = cenaEl.width; folha.height = cenaEl.height;
  pincel(folha).drawImage(cenaEl, 0, 0);
  folha.className = 'fica';
  estado = 'vira';
  if (andarPronto()) virarFolha();
}
function virarFolha() {
  folha.className = ''; void folha.offsetWidth; folha.className = 'vira';
  som.evento({ tipo: 'pagina' });
  tVira = calmo.matches ? 0.25 : 0.5;
}
let tVira = 0, esperaAndar = false;

/** Proezas feitas nesta partida, e as que ainda faltam mostrar. */
/** @type {string[]} */ let cumpridas = [];
/** @type {(string|string[])[]} */ const fila = [];
function olharProezas() {
  const novas = conferir(mundo, partida, dados);
  if (!novas.length) return;
  for (const id of novas) { dados.proezas[id] = 1; cumpridas.push(id); fila.push(id); }
  if (mundo.fim !== 'porta' && estado === 'jogo') salvar();
}
/** Já contou o que esta sala fez com a fama? */ let famaVista = false;
/** Quanto ela vale agora: com as portas abertas, já é a da próxima sala. */
const famaAgora = () => (mundo.fase === 'portas' ? famaDepois(partida, mundo.feitos.feridas, mundo.heroi.vida, trechoDe(partida.sala)) : partida.fama);
function olharFama() {
  if (famaVista || mundo.fase !== 'portas') return;
  famaVista = true;
  const f = famaAgora(), subiu = f > partida.fama;
  if (f === partida.fama) return;
  if (subiu && f !== 1 && f % 3) return; // o número no canto já mostra; o aviso só vem de vez em quando
  fila.push(subiu ? ['Sua fama cresceu', f === 1 ? 'Limpou sem se ferir: a horda vem mais forte e vale mais.' : `Fama ${f}: a horda vem mais forte e vale mais.`] : ['Sua fama caiu', 'A próxima sala alivia um pouco.']);
}
/** Mostra uma por vez, sem cobrir outro aviso nem a luta com um chefe. */
function anunciarProeza() {
  if (!fila.length || tLetreiro > 0 || (mundo.chefe && !mundo.chefe.morto)) return;
  const id = /** @type {string|string[]} */ (fila.shift());
  if (typeof id !== 'string') { avisar(id[0], id[1], 2.6); return; }
  avisar('Proeza: ' + PROEZAS[id].nome, abriu([id]), 3, 'proeza'); som.evento({ tipo: 'premio' });
}
/** O que as proezas abriram, em uma frase. @param {string[]} ids */
function abriu(ids) {
  const um = ids.length === 1, h = ids.every((id) => id in HEROIS), f = ids.every((id) => id in FUSOES), n = lista(ids.map(nomeDe));
  return h ? `${n} ${um ? 'já pode' : 'já podem'} descer.` : f ? `${um ? 'Nova fusão' : 'Novas fusões'}: ${n}.` : `${n} ${um ? 'já aparece' : 'já aparecem'} ${ids.some((id) => id in HEROIS || id in FUSOES) ? 'na descida' : 'nas portas'}.`;
}

function acabou() {
  olharProezas(); dados.derrubados += mundo.derrubados;
  for (const v of mundo.vistos) if (!dados.vistos.includes(v)) { dados.vistos.push(v); novidades.push(v); }
  if (mundo.fim === 'porta') {
    partida = proximaSala(partida, mundo); reserva = null;
    partida.fechados = partida.fechados.filter((id) => !dados.proezas[id]); // o que abriu agora já pode sair na próxima sala
    dados.melhorSala = Math.max(dados.melhorSala, partida.sala); dados.heroi = partida.heroi;
    virarPagina(); salvar();
    if (andarPronto()) { vestir(); montarSala(); cena.centrar(mundo); } else { montarSala(); esperaAndar = true; vestirAndar(); }
    return;
  }
  dados.heroi = mundo.heroi.tipo;
  const pontos = mundo.pontos, venceu = mundo.fim === 'vitoria';
  estado = 'fim'; podeRecomecar = false; tFim = venceu ? 1.3 : 0.9; largar();
  dados.melhorPontos = Math.max(dados.melhorPontos, pontos); dados.melhorSala = Math.max(dados.melhorSala, partida.sala);
  if (venceu) {
    dados.vitorias++;
    const c = novoCampeao(partida, mundo, somarHabitos(partida.habitos, mundo.habitos), dados.vitorias);
    aposentado = dados.linhagem.length >= B.andares ? dados.linhagem[0] : null;
    dados.linhagem = coroar(dados.linhagem, c);
    // o folheto guarda o que a capa precisa e deixa de fora o que só o chefe usa
    dados.folhetos.push({ ...c, marcos: [], jeito: partida.jeito, titulo: titulo(mundo.campeao, c.heroi), contra: mundo.campeao.heroi, ...(partida.promessas.length ? { promessas: partida.promessas.length } : {}) });
    decidir = true; ponte.pontuar(pontos); // a partida só acaba quando a pessoa encerra
  } else {
    const f = trechoDe(partida.sala) ? dados.folhetos.find((q) => q.semente === partida.semente && q.titulo) : null;
    if (f) f.fundo = partida.sala; // o folheto guarda até onde o campeão desceu
    marcado = f || null;
  }
  salvar();
  if (!venceu) ponte.terminar(pontos);
  prepararProxima();
}
/** Folheto da descida que passou da peleja final. @type {any} */ let marcado = null;

/** Depois da peleja final: encerra aqui. */
function encerrar() { if (!decidir) return; decidir = false; ponte.terminar(mundo.pontos); }
/** Ou continua, com o campeão já guardado. */
function continuar() {
  if (!decidir) return;
  decidir = false; proxima = null;
  fim.className = 'folha'; fim.replaceChildren(); podeRecomecar = false;
  ponte.comecar(); ponte.pontuar(mundo.pontos); // se a pausa já tinha encerrado, começa outra vez
  seguir(mundo); reserva = proximaSala(partida, mundo);
  estado = 'jogo'; antes = performance.now(); sobra = 0;
  salvar();
}

/** O baú e as capas chegam logo depois da abertura; até lá, um baú que não abre. */
/** @type {typeof import('./bau.js')|null} */ let estante = null;
let bau = { aberto: false, abrir() {}, fechar() {}, redesenhar() {}, fazer: (/** @type {string} */ _) => false };
/** Se a internet falhar, tenta outra vez; o jogo segue sem ele. @param {number} [vez] */
async function buscarBau(vez = 0) {
  try { estante = await import(vez ? './bau.js?' + vez : './bau.js'); } catch { setTimeout(() => buscarBau(vez + 1), Math.min(30000, 2000 * 2 ** vez)); return; }
  if (estante) bau = estante.criarBau(pedidosDoBau);
  mostrarBau();
}
/** @type {Parameters<typeof import('./bau.js').criarBau>[0]} */
const pedidosDoBau = {
  el: $('bau'), figuras: cena.figuras, dados: () => dados,
  aviso: () => (estado === 'espera' && partida.sala > 1 ? 'Valem na próxima descida.' : ''),
  aoEscolher() {
    if (podeEscolher()) refazer();
    else if (estado === 'fim') prepararProxima();
    salvar();
  },
};
/** A escolha de herói e de peleja: só antes de uma descida nova, e só para quem já jogou uma vez. */
const podeEscolher = () => estado === 'espera' && dados.partidas > 0 && partida.sala === 1 && !partida.poderes.length;
/** Herói, peleja ou Promessas mudaram antes do primeiro toque: monta a primeira sala de novo. */
function refazer() {
  partida = { ...novaPartida(partida.semente, false, dados.heroi, partida.fechados, dados.promessas, dados.jeito), primeiro: partida.primeiro };
  vestirAndar().then(() => { if (estado !== 'espera' || !andarPronto()) return; if (mundo.partida !== partida) montarSala(); cena.centrar(mundo); atualizarPainel(); });
}
/** Rostos já gravados. @type {Map<string, HTMLCanvasElement>} */ const rostos = new Map();
let tExplica = 0;
/** @param {string} [diz] o que explicar em cima dos cartões */
function mostrarEscolha(diz = '') {
  const el = $('escolha'), pode = podeEscolher();
  clearTimeout(tExplica); if (diz) tExplica = setTimeout(mostrarEscolha, 3500); // depois de explicar, o convite volta
  $('abertura').classList.toggle('escolhe', pode); el.replaceChildren();
  if (!pode) return;
  por('p', diz || 'Toque na tela e arraste para jogar', diz ? '' : 'convite', el);
  const hs = por('div', '', 'herois', el), ps = por('div', '', 'pelejas', el), livres = conhecidos();
  for (const h of Object.keys(HEROIS)) {
    const livre = livres.includes(h), b = botao(hs, '', 'heroi:' + h, (h === partida.heroi ? 'esta' : '') + (livre ? '' : ' preso')), k = h + livre;
    if (estante && !rostos.has(k)) rostos.set(k, estante.rosto(h, livre, Math.min(3, devicePixelRatio || 1) * 1.1));
    const r = rostos.get(k); if (r) { r.setAttribute('aria-hidden', 'true'); b.append(r); }
    por('b', HEROIS[h].nome, '', b); b.setAttribute('aria-pressed', String(h === partida.heroi));
  }
  for (const [j, q] of Object.entries(PELEJAS)) botao(ps, q.nome, 'jeito:' + j, j === partida.jeito ? 'esta' : '').setAttribute('aria-pressed', String(j === partida.jeito));
  (async () => { for (const h of livres) await cena.chamar(h); })(); // adianta as figuras: trocar fica na hora
}
/** Da tela final para a abertura, para trocar de herói ou de peleja. */
function voltarParaAbertura() {
  if (estado !== 'fim' || decidir || !recomecar()) return;
  $('abertura').classList.add('on'); mostrarBau(); atualizarPainel();
}
/** @param {string} acao @returns {boolean} */
function escolher(acao) {
  const [k, v] = acao.split(':');
  if ((k !== 'heroi' && k !== 'jeito') || !podeEscolher()) return false;
  if (k === 'jeito') dados.jeito = partida.jeito === v ? dados.jeito : /** @type {import('./regras/fama.js').Jeito} */ (v);
  else if (!conhecidos().includes(v)) { mostrarEscolha(`${HEROIS[v].nome} ainda não chegou. ${PROEZAS[v].texto}`); som.evento({ tipo: 'pagina' }); return true; }
  else dados.heroi = v;
  refazer(); salvar(); som.evento({ tipo: 'troca' });
  mostrarEscolha(k === 'jeito' ? PELEJAS[partida.jeito].texto : HEROIS[v].texto);
  return true;
}
/** O que cada botão faz. @param {string} acao */
function agir(acao) {
  if (escolher(acao)) return;
  if (acao === 'mudar') { voltarParaAbertura(); som.evento({ tipo: 'pagina' }); return; }
  if (bau.fazer(acao)) { som.evento({ tipo: 'pagina' }); return; }
  if (acao === 'voltar') { bau.fechar(); som.evento({ tipo: 'pagina' }); }
  else if (acao === 'bau') { bau.abrir(); som.evento({ tipo: 'pagina' }); }
  else if (acao === 'seguir') continuar();
  else if (acao === 'encerrar') { encerrar(); telaDoFolheto(); fim.classList.add('parado'); }
}
/** @type {string[]} */ let novidades = [];
/** @type {any} */ let aposentado = null;
let tFim = 0;

/** @param {string} tag @param {string} [t] @param {string} [c] @param {HTMLElement} [pai] */
const por = (tag, t = '', c = '', pai = fim) => porEm(pai, tag, t, c);

/** Figura de cada causa de derrota: nome, y e tamanho. @type {Record<string, [string, number, number]>} */
const RETRATOS = {
  corpo: ['corpo_arma', 146, 1.75], mula: ['mula_corre1', 146, 1.35], fogo: ['mula_anda0', 146, 1.35], carcara: ['carcara_c0', 146, 1.75], cascavel: ['cascavel_f0', 132, 1.75], jagunco: ['jagunco_m1', 146, 1.75],
  encantado: ['corpo_pula', 146, 1.75], lobisomem: ['lobisomem_arma', 160, 1.5], cabra: ['cabra_arma0', 150, 1.7], cabrito: ['cabrito_pula', 136, 2.2], penada: ['penada_grita0', 158, 1.65], curupira: ['curupira_arma0', 160, 1.6], mapinguari: ['mapinguari_arma0', 188, 1.25], saci: ['saci_gira0', 172, 1.5],
};
/** Gravura de quem derrubou. @param {boolean} chefao */
function retrato(chefao) {
  const g = cena.figuras(), k = tela(560, 400), q = pincel(k);
  const u = mundo.heroi.ultimoGolpe, [nome, y, e] = RETRATOS[u] || RETRATOS.corpo;
  q.scale(2, 2); q.save(); q.translate(140, 104); q.scale(0.98, 0.98); carimbar(q, g.sol0, 0, 0); q.restore();
  if (chefao) carimbar(q, g.c_p0, 140, 168, 1.12); else { if (u === 'encantado') carimbar(q, g.halo0, 140, 100, 2.3); carimbar(q, g[nome] || g.corpo_arma, nome.startsWith('mula') ? 136 : 140, y, e); }
  carimbar(q, cena.chapeu(mundo.heroi.tipo), 40, 180, 1.35); carimbar(q, g.mancha1, 66, 188, 1);
  k.className = 'retrato'; k.setAttribute('aria-hidden', 'true');
  return k;
}

function telaDeDerrota() {
  fim.replaceChildren(); fim.className = 'folha on';
  const c = mundo.campeao, chefao = !!mundo.chefe, nome = HEROIS[mundo.heroi.tipo].nome, n = noAndar(partida.sala);
  fim.append(retrato(chefao));
  por('h2', chefao ? `${c.nome} venceu a peleja` : `${nome} caiu ${NO_ANDAR[mundo.andar - 1]}, sala ${partida.sala}`);
  const t = por('div', '', 'trilho'); t.setAttribute('aria-hidden', 'true');
  const trecho = trechoDe(partida.sala), de = trecho ? partida.sala - n + 1 : 1, ate = trecho ? de + B.salasPorAndar - 1 : ULTIMA;
  for (let i = de; i <= ate; i++) por('i', '', (i < partida.sala ? 'foi' : i === partida.sala ? 'aqui' : '') + (noAndar(i) === B.salasPorAndar ? ' chefe' : ''), t);
  const falta = B.salasPorAndar - n, resto = Math.max(1, Math.round((mundo.chefe ? mundo.chefe.vida / mundo.chefe.vidaTotal : 1) * 100));
  por('p', chefao ? `${resto === 1 ? 'Faltou' : 'Faltaram'} ${resto}% da vida ${HEROIS[c.heroi].dela}.` : `${falta === 1 ? 'Faltou 1 sala' : `Faltaram ${falta} salas`} para a peleja com ${comArtigo(c)}.`, 'falta');
  if (trecho) por('p', `${partida.sala - ULTIMA === 1 ? 'Uma sala' : `${partida.sala - ULTIMA} salas`} depois da peleja da Noite.` + (marcado ? ` O folheto nº ${marcado.numero} guarda a marca.` : ''), 'falta');
  if (chefao) versos(versoDoRival(c), fim, `canta ${c.nome}`);
  const novos = conhecidos().filter((h) => !liberados.includes(h)).map((h) => HEROIS[h]), soHerois = cumpridas.every((id) => id in HEROIS);
  if (cumpridas.length && !soHerois) por('p', (cumpridas.length === 1 ? `Proeza: ${PROEZAS[cumpridas[0]].nome}. ` : `${cumpridas.length} proezas! `) + abriu(cumpridas), 'nova');
  else if (novos.length === 1) por('p', `${novos[0].nome}, ${novos[0].art} ${novos[0].oficio}, ouviu falar de você e quer descer.`, 'nova');
  else if (novos.length) por('p', `${lista(novos.map((h) => h.nome))} ouviram falar de você e querem descer.`, 'nova');
  const d = DICAS[mundo.heroi.ultimoGolpe];
  if (d) { const p = por('p', '', 'dica'); por('b', d[0] + ': ', '', p); p.append(d[1]); }
  const nomes = novidades.filter((v) => DICAS[v] && v !== mundo.heroi.ultimoGolpe).map((v) => DICAS[v][0]);
  const aperto = !dados.vitorias && partida.jeito !== 'mansa' && dados.partidas > 3 && dados.partidas % 2 === 0;
  const dela = !cumpridas.length && !trecho ? (aperto ? 'Muito apertado? Toque em Mudar e escolha a peleja Mansa.' : sugestao()) : '';
  if (dela && !(nomes.length && !chefao)) por('p', dela, 'pontos proeza');
  if (nomes.length && !chefao) por('p', 'Você conheceu: ' + nomes.slice(0, 4).join(', ') + '.', 'pontos');
  por('p', `Peleja ${PELEJAS[partida.jeito].nome}${partida.fama ? `, fama ${partida.fama}` : ''}: ${mundo.pontos} pontos`, 'pontos');
  rodape('Recomeçar', fim);
  novidades = [];
}

/** Uma proeza que falta, para dar um rumo. Muda a cada partida. */
function sugestao() {
  const precisa = /** @type {Record<string, string[]>} */ ({ curral: ['laco'], rabiola: ['pipa', 'fita'], saojoao: ['polvora'] });
  const l = Object.keys(PROEZAS).filter((id) => !(id in HEROIS) && !dados.proezas[id] && (precisa[id] || []).every((q) => dados.proezas[q])).slice(0, 4);
  if (!l.length) return '';
  const id = l[dados.partidas % l.length], q = quantoFoi(id, dados);
  return `Proeza: ${PROEZAS[id].texto[0].toLowerCase()}${PROEZAS[id].texto.slice(1, -1)}${q ? ` (${q})` : ''}.`;
}
/** @param {string} texto @param {HTMLElement} pai */
function rodape(texto, pai) { const r = por('div', '', 'rodape', pai); por('div', texto, 'toque', r); botao(r, 'Mudar', 'mudar'); if (estante) botao(r, 'Baú', 'bau'); }

function telaDoFolheto() {
  fim.replaceChildren(); fim.className = 'folha on folheto';
  const l = dados.linhagem, c = dados.folhetos[dados.folhetos.length - 1], t = estante ? estante.folhetoInteiro(fim, c, cena.figuras()) : por('div', '', 'texto');
  if (!estante) { por('h2', c.nome, '', t); versos(quadra(c), t); } // sem internet desde a abertura: fica sem a capa
  const maiuscula = (/** @type {string} */ s) => s[0].toUpperCase() + s.slice(1), meio = l[l.length - 2], velho = l[l.length - 3];
  por('p', `Agora ${HEROIS[c.heroi].ela} guarda a Noite.` + (meio ? ` ${maiuscula(comArtigo(meio))} desce para a Mata${velho ? ` e ${comArtigo(velho)}, para o Sertão` : ''}.` : '') + (aposentado ? ` ${maiuscula(comArtigo(aposentado))} se aposenta.` : ''), 'pontos', t);
  if (cumpridas.length) por('p', abriu(cumpridas), 'nova', t);
  if (decidir) {
    const r = por('div', '', 'rodape', t);
    botao(r, 'Descer mais fundo', 'seguir', 'forte'); botao(r, 'Encerrar', 'encerrar');
  } else {
    if (dados.vitorias === 1) por('p', 'As Promessas se abriram no baú.', 'nova', t);
    rodape('Descer de novo', t);
  }
  novidades = [];
}

const nomePoder = (/** @type {string} */ id) => /** @type {any} */ (PODERES)[id].nome;
/** Regras → desenho, som e letreiros. */
function entregarEventos() {
  const l = mundo.eventos; mundo.eventos = [];
  for (const e of l) {
    congela = Math.max(congela, cena.evento(e, mundo));
    som.evento(e);
    if (e.tipo === 'poder') { const p = PODERES[/** @type {keyof typeof PODERES} */ (e.id)]; avisar(p.nome, p.texto, 3); }
    else if (e.tipo === 'fusao') { const f = FUSOES[/** @type {keyof typeof FUSOES} */ (e.id)]; avisar(f.nome + '!', f.texto, 3, 'fusao'); }
    else if (e.tipo === 'familia') { const f = FAMILIAS[/** @type {keyof typeof FAMILIAS} */ (e.id)]; avisar('Três de ' + f.nome, f.bonus, 2.8); }
    else if (e.tipo === 'roubo') avisar(mundo.campeao.nome, 'roubou o seu prêmio! Alcance!', 2.4);
    else if (e.tipo === 'premio') avisar(e.como === 'pego' ? 'Prêmio recuperado!' : 'Você chegou antes!', e.premio === 'coracao' ? '+1 coração' : `${/** @type {any} */ (PODERES)[e.poder].nome} subiu de nível`, 2);
    else if (e.tipo === 'rivalSai' && e.levou) avisar(`${HEROIS[mundo.campeao.heroi].ela === 'ele' ? 'Ele' : 'Ela'} fugiu com o prêmio`, '', 1.6);
    else if (e.tipo === 'saciRouba') avisar('O saci levou ' + nomePoder(e.id), 'Alcance-o para recuperar!', 2.6);
    else if (e.tipo === 'devolve') avisar(nomePoder(e.id) + ' voltou!', '', 1.6);
    else if (e.tipo === 'saciSai') avisar('O saci escapou', e.perdeu ? `${nomePoder(e.id)} se foi.` : `${nomePoder(e.id)} voltou mais fraco.`, 2.2);
    else if (e.tipo === 'venceuAndar') { if (reserva) { reserva = proximaSala(partida, mundo); salvar(); } avisar(mundo.campeao.nome + ' caiu!', (e.cura ? `+${e.cura} ${e.cura > 1 ? 'corações' : 'coração'}. ` : '') + (mundo.sala >= ULTIMA && mundo.andar === B.andares ? 'O Sertão espera, mais fundo.' : ANDARES[mundo.andar] + ' espera.'), 3); adiantarAndar(); }
  }
}

function atualizarPainel() {
  const chefe = mundo.chefe && mundo.fase === 'chefe' ? { nome: mundo.campeao.nome, vida: mundo.chefe.vida / mundo.chefe.vidaTotal } : null;
  painel.desenhar({ sala: mundo.sala, vida: mundo.heroi.vida, poderes: mundo.poderes, fusao: mundo.heroi.fusao, chefe, fama: famaAgora(), semVida: estado === 'espera' && podeEscolher(), semPlaca: innerHeight < 520 && innerWidth > innerHeight && (mundo.fase === 'portas' || estado === 'espera') });
}

// ------------------------------------------------------------------ relógio
let media = 16, conta = 0;
/** @param {number} agora */
function girar(agora) {
  quadro = 0;
  if (pausado) return;
  quadro = requestAnimationFrame(girar);
  const bruto = agora - antes; antes = agora;
  const dt = Math.min(0.1, Math.max(0, bruto / 1000));
  // aparelho lento: primeiro caem as lascas, depois a nitidez; nunca os inimigos
  if (bruto > 0 && bruto < 200 && estado === 'jogo') { media += (bruto - media) * 0.03; if (++conta > 90 && media > 20.5) { conta = 0; media = 17; const d = cena.detalhes; if (d > 0.3) { cena.detalhe(d > 0.6 ? 0.5 : 0.25); if (cena.detalhes <= 0.3) ajustarTela(); } } }
  quadroDoJogo(dt);
}
/** @param {number} dt */
function quadroDoJogo(dt) {
  if (tLetreiro > 0 && !precisaToque && (tLetreiro -= dt) <= 0) letreiro.className = '';
  if (precisaToque || bau.aberto) return;
  if (esperaAndar && andarPronto()) { esperaAndar = false; vestir(); cena.centrar(mundo); virarFolha(); }
  if (estado === 'vira' && !esperaAndar && (tVira -= dt) <= 0) { estado = 'jogo'; folha.className = ''; anunciarSala(); }
  cena.ocupar(estado === 'jogo');
  if (esperaAndar) return;
  if (mundo.andar === B.andares && mundo.fase === 'portas' && adiantado !== mundo) { adiantado = mundo; adiantarAndar(); }
  let dtCena = estado === 'vira' ? 0 : dt;
  if (congela > 0) { congela -= dt; dtCena = 0; } else if (estado === 'jogo') {
    sobra += dt;
    const e = entrada();
    while (sobra >= B.passo && !mundo.fim && congela <= 0) { sobra -= B.passo; passo(mundo, e); entregarEventos(); }
    olharProezas(); olharFama(); anunciarProeza();
    if (congela > 0) sobra = 0;
    ponte.pontuar(mundo.pontos);
    const vivos = mundo.inimigos.filter((/** @type {any} */ i) => i.est !== 'ossos').length;
    som.clima(mundo.chefe && !mundo.chefe.morto ? 3 : mundo.fase === 'portas' ? 0 : vivos > 8 ? 3 : vivos > 3 ? 2 : 1, !!mundo.chefe && !mundo.chefe.morto, mundo.andar, mundo.heroi.tipo === 'tiao');
  }
  cena.desenhar(mundo, dtCena);
  atualizarPainel(); atualizarCartao();
  if (estado === 'jogo' && mundo.fim && congela <= 0) acabou();
  if (estado === 'fim') {
    if (tFim > 0) { som.clima(0, false, mundo.andar); if ((tFim -= dt) <= 0) { letreiro.className = ''; folhaDesde = performance.now(); if (mundo.fim === 'vitoria') telaDoFolheto(); else telaDeDerrota(); tPode = mundo.fim === 'vitoria' ? 1.1 : 0.45; } }
    else if (!podeRecomecar && !decidir && proxima && (tPode -= dt) <= 0 && proximaPronta(proxima)) { podeRecomecar = true; fim.classList.add('pode'); }
  }
}
let tPode = 0;
/** @param {import('./regras/partida.js').Partida} p */
const proximaPronta = (p) => cena.pronto(...elenco(p));
function ligarRelogio() { if (!quadro && !pausado && estado !== 'carrega') { antes = performance.now(); quadro = requestAnimationFrame(girar); } }

let larguraFeita = 0, alturaFeita = 0;
function ajustarTela() {
  const l = Math.max(200, mesa.clientWidth || innerWidth), a = Math.max(200, mesa.clientHeight || innerHeight), d = window.devicePixelRatio || 1;
  larguraFeita = l; alturaFeita = a;
  cena.medir(l, a, d); painel.medir(l, a, d); bau.redesenhar();
  if (mundo) { vestirAndar().then(() => { if (!quadro) { cena.centrar(mundo); atualizarPainel(); } }); cena.centrar(mundo); atualizarPainel(); }
}
new ResizeObserver(() => { if (estado !== 'carrega' && (mesa.clientWidth !== larguraFeita || mesa.clientHeight !== alturaFeita)) { largar(); ajustarTela(); } }).observe(mesa);

// ------------------------------------------------------------------ Playloop
ponte.aoPausar(() => {
  pausado = true; som.pausar(); largar(); teclas.clear();
  if (quadro) { cancelAnimationFrame(quadro); quadro = 0; }
  if (estado === 'jogo' || estado === 'vira') precisaToque = true;
  if (decidir) ponte.terminar(mundo.pontos); // saiu sem escolher: a vitória conta do mesmo jeito
});
ponte.aoVoltar(() => {
  pausado = false; som.voltar();
  $('retomar').classList.toggle('on', precisaToque);
  ligarRelogio();
});
ponte.aoMudarSom((m) => som.mudo(m !== false));
const mudarCalma = () => cena.calma(calmo.matches); mudarCalma(); calmo.addEventListener('change', mudarCalma);

/** Save que só chegou depois que o jogo abriu. @param {any} bruto */
function adotar(bruto) {
  const { dados: d, futuro } = lerDados(bruto);
  podeSalvar = !futuro;
  if (futuro) return;
  // ninguém tocou ainda: assume tudo, inclusive a partida guardada
  if (estado === 'espera' && !dados.partidas) { dados = d; partida = d.partida || novaDescida(); mostrarBau(); liberados = conhecidos(); vestirAndar().then(() => { if (estado !== 'espera') return; montarSala(); cena.centrar(mundo); atualizarPainel(); }); return; }
  // já está jogando: soma a linhagem guardada e segue a partida atual
  const meus = dados;
  dados = { ...d, linhagem: [...d.linhagem, ...meus.linhagem].slice(-3), folhetos: [...d.folhetos, ...meus.folhetos.map((f, i) => ({ ...f, numero: d.vitorias + i + 1 }))], vistos: [...new Set([...d.vistos, ...meus.vistos])], proezas: { ...d.proezas, ...meus.proezas }, derrubados: d.derrubados + meus.derrubados, partidas: d.partidas + meus.partidas, vitorias: d.vitorias + meus.vitorias, melhorSala: Math.max(d.melhorSala, meus.melhorSala), melhorPontos: Math.max(d.melhorPontos, meus.melhorPontos) };
  salvar();
}
/** O baú só aparece para quem já jogou. */
function mostrarBau() { $('abrirBau').classList.toggle('on', !!estante && dados.partidas > 0); mostrarEscolha(); }
async function insistir() { for (;;) { const r = await ponte.carregar(20000); if (r.ok) { adotar(r.dados); return; } await new Promise((ok) => setTimeout(ok, 5000)); if (!(/** @type {any} */ (globalThis).Playloop)) return; } }

/** O Playloop dá 8 s para o jogo abrir, contados desde o começo do download: save e letras só são esperados até aqui. */
const ESPERA = 3800, resta = (/** @type {number} */ minimo) => Math.max(minimo, ESPERA - performance.now());
async function abrir() {
  const l = Math.max(200, mesa.clientWidth || innerWidth), a = Math.max(200, mesa.clientHeight || innerHeight);
  larguraFeita = l; alturaFeita = a;
  // aparelho e internet muito lentos: mostra o título e avisa o Playloop a tempo; a sala termina de ser gravada em seguida
  setTimeout(() => { if (estado === 'carrega') { $('abertura').classList.add('on', 'gravando'); ponte.pronto(); } }, Math.max(0, 6500 - performance.now()));
  cena.medir(l, a, devicePixelRatio || 1); painel.medir(l, a, devicePixelRatio || 1);
  const fontes = Promise.all(['20px "Alfa Slab One"', '600 16px "Zilla Slab"'].map((f) => document.fonts.load(f, 'Peleja ção'))).catch(() => {});
  const letras = Promise.race([fontes, new Promise((ok) => setTimeout(ok, resta(50)))]);
  fontes.then(() => { if (mundo) { painel.esquecer(); atualizarPainel(); } }); // chegaram atrasadas: escreve de novo
  partida = novaPartida(novaSemente(), true);
  // quase sempre o save chega logo e só o andar certo é gravado; se demora, adianta o Sertão
  const carga = ponte.carregar(resta(150));
  await Promise.race([carga, new Promise((ok) => setTimeout(ok, Math.min(300, resta(0))))]).then((r) => r || cena.preparar(1, campeaoDaqui().heroi, 'zefa', false));
  const [lido] = await Promise.all([carga, letras]);
  if (lido.ok) { const r = lerDados(lido.dados); dados = r.dados; podeSalvar = !r.futuro; }
  partida = dados.partida || novaDescida();
  liberados = conhecidos();
  await vestirAndar();
  montarSala();
  estado = 'espera';
  $('abertura').classList.remove('gravando'); $('abertura').classList.add('on'); mostrarBau();
  if (mesa.clientWidth !== l || mesa.clientHeight !== a) ajustarTela(); else { cena.centrar(mundo); atualizarPainel(); }
  ponte.pronto();
  ligarRelogio();
  buscarBau();
  if (!lido.ok) insistir();
}
// janela para os testes do navegador; não muda nada no jogo
/** @type {any} */ (globalThis).__peleja = { get mundo() { return mundo; }, get estado() { return estado; }, get dados() { return dados; }, get partida() { return partida; }, get precisaToque() { return precisaToque; }, get detalhe() { return cena.detalhes; }, naTela: (/** @type {number} */ x, /** @type {number} */ y) => cena.naTela(x, y), som, avancar: quadroDoJogo };
abrir();
