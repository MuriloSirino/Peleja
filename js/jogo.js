// @ts-check
// Junta tudo: toque, tempo, telas e as conversas entre regras, desenho, som e Playloop.
import { B } from './regras/balanco.js';
import { criarMundo, passo } from './regras/mundo.js';
import { andarDe, noAndar, novaPartida, proximaSala, somarHabitos } from './regras/partida.js';
import { chefeDoAndar, comArtigo, coroar, HEROIS, novoCampeao, titulo } from './regras/linhagem.js';
import { caber, dadosVazios, lerDados } from './regras/salvar.js';
import { quadra, versoDoRival } from './regras/versos.js';
import { FAMILIAS, FUSOES, PODERES, resumir } from './regras/poderes.js';
import { criarPonte } from './ponte.js';
import { criarSom } from './som.js';
import { criarCena } from './desenho/cena.js';
import { criarPainel } from './desenho/painel.js';
import { capa } from './desenho/folheto.js';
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
/** 'carrega' | 'espera' (primeiro toque) | 'jogo' | 'vira' | 'fim' */
let estado = 'carrega';
let pausado = false, precisaToque = false, podeSalvar = false, podeRecomecar = false;
let quadro = 0, antes = 0, sobra = 0, congela = 0, alvoSeta = '';
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

const salvar = () => { if (podeSalvar) ponte.salvar(caber({ ...dados, partida: estado === 'fim' ? null : partida })); };
/** Cada herói aparece para quem já chegou a uma certa sala. */
const conhecidos = () => Object.keys(HEROIS).filter((h) => dados.vitorias > 0 || dados.melhorSala >= HEROIS[h].sala);
const campeaoDaqui = () => chefeDoAndar(dados.linhagem, andarDe(partida.sala));
const novaSemente = () => crypto.getRandomValues(new Uint32Array(1))[0];

// ------------------------------------------------------------------ toque
let dedo = -1, ox = 0, oy = 0;
const direcao = { x: 0, y: 0 };
/** @param {PointerEvent} e */
function encostar(e) {
  e.preventDefault();
  som.acordar();
  if (pausado) return;
  if (precisaToque) { precisaToque = false; $('retomar').classList.remove('on'); }
  if (estado === 'fim') { if (!podeRecomecar || !recomecar()) return; }
  if (estado === 'espera') comecar();
  if (dedo >= 0 || estado === 'carrega') return;
  dedo = e.pointerId; ox = e.clientX; oy = e.clientY;
  try { mesa.setPointerCapture(e.pointerId); } catch { /* sem captura, segue igual */ }
  polegar.classList.add('on'); mostrarPolegar(0, 0);
}
/** @param {number} dx @param {number} dy */
function mostrarPolegar(dx, dy) { polegar.style.transform = `translate(${ox}px,${oy}px)`; /** @type {HTMLElement} */ (polegar.firstElementChild).style.transform = `translate(${dx}px,${dy}px)`; }
/** @param {PointerEvent} e */
function arrastar(e) {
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
function soltar(e) { som.acordar(); if (e.pointerId === dedo) largar(); } // no toque, o navegador só libera o som quando o dedo sobe
function largar() { dedo = -1; direcao.x = direcao.y = 0; polegar.classList.remove('on'); }
mesa.addEventListener('pointerdown', encostar); mesa.addEventListener('pointermove', arrastar);
mesa.addEventListener('pointerup', soltar); mesa.addEventListener('pointercancel', soltar);
for (const t of ['contextmenu', 'touchstart', 'touchmove', 'gesturestart', 'dblclick']) document.addEventListener(t, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
// teclado, só para testar no computador
/** @type {Set<string>} */ const teclas = new Set();
const SETAS = /** @type {Record<string, [number, number]>} */ ({ ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] });
addEventListener('keydown', (e) => { if (!SETAS[e.key] || pausado) return; teclas.add(e.key); if (precisaToque) { precisaToque = false; $('retomar').classList.remove('on'); } if (estado === 'espera') comecar(); else if (estado === 'fim' && podeRecomecar && !e.repeat && recomecar()) comecar(); });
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
  const q = PODERES[/** @type {keyof typeof PODERES} */ (p.id)], f = FAMILIAS[/** @type {keyof typeof FAMILIAS} */ (q.familia)];
  cartao.replaceChildren();
  const por = (/** @type {string} */ tag, /** @type {string} */ t, c = '') => { const e = document.createElement(tag); e.textContent = t; e.className = c; cartao.append(e); };
  por('b', q.nome); por('small', p.novo ? (p.nivel > 1 ? `${f.nome} · já no nível ${p.nivel}` : f.nome) : `${f.nome} · sobe para o nível ${p.nivel}`);
  por('p', p.novo ? q.texto : q.mais);
  if (p.fusao) { const u = FUSOES[/** @type {keyof typeof FUSOES} */ (p.fusao)]; por('p', `Completa o ${u.nome}: ${u.texto.toLowerCase()}`, 'fusao'); } else if (p.familia) por('p', `Três de ${FAMILIAS[/** @type {keyof typeof FAMILIAS} */ (p.familia)].nome}: ${FAMILIAS[/** @type {keyof typeof FAMILIAS} */ (p.familia)].bonus.toLowerCase()}`, 'fusao');
}

// ------------------------------------------------------------------ andamento
function montarSala() {
  mundo = criarMundo(partida, campeaoDaqui());
  cena.limpar(); sobra = 0; congela = 0;
  aCaminho = partida.sala === 1 && !partida.poderes.length ? conhecidos().filter((h) => h !== partida.heroi).map((heroi, i) => ({ heroi, x: B.arena.l / 2 + B.troca.lugares[i][0], y: B.arena.a / 2 + B.troca.lugares[i][1] })) : [];
  receberHerois();
  (async () => { for (const o of aCaminho) await cena.chamar(o.heroi); })();
}
/** Heróis que ainda estão sendo gravados para a primeira sala. @type {{heroi:string, x:number, y:number}[]} */
let aCaminho = [];
function receberHerois() {
  if (!aCaminho.length) return;
  if (mundo.brinde || mundo.poderes.length || mundo.sala > 1) { aCaminho = []; return; }
  aCaminho = aCaminho.filter((o) => { if (!cena.chegou(o.heroi)) return true; mundo.outros.push({ ...o, armado: Math.hypot(o.x - mundo.heroi.x, o.y - mundo.heroi.y) > B.troca.solta }); return false; });
}
/** Põe em uso as figuras do andar desta sala, gravando antes se faltarem. */
async function vestirAndar() {
  const a = andarDe(partida.sala), q = campeaoDaqui().heroi;
  await cena.preparar(a, q, partida.heroi, noAndar(partida.sala) === B.salasPorAndar);
  if (andarPronto()) vestir();
}
/** Só com tudo gravado. */
function vestir() {
  cena.usar(andarDe(partida.sala), campeaoDaqui().heroi, partida.heroi); painel.esquecer();
  const e = document.documentElement.style;
  e.setProperty('--perigo', perigo); e.setProperty('--papel', COR.papel); e.setProperty('--tinta', COR.tinta); e.setProperty('--heroi', COR.heroi);
  document.documentElement.classList.toggle('noite', andarDe(partida.sala) === 3);
}
const andarPronto = () => cena.pronto(andarDe(partida.sala), campeaoDaqui().heroi, partida.heroi, noAndar(partida.sala) === B.salasPorAndar);
/** Grava o próximo andar aos poucos, quando a luta já acabou. */
function adiantarAndar() {
  const a = andarDe(partida.sala) + 1;
  const b = a <= B.andares ? a : 1; // na Noite, já deixa o Sertão pronto: recomeçar tem de ser rápido
  cena.preparar(b, chefeDoAndar(dados.linhagem, b).heroi, partida.heroi, false);
}
/** Sala da Noite em que isso já foi feito. @type {any} */ let adiantado = null;
/** Primeiro toque da partida. */
function comecar() {
  estado = 'jogo';
  $('abertura').classList.remove('on');
  ponte.comecar(); ponte.pontuar(mundo.pontos);
  if (partida.sala === 1) dados.partidas++;
  salvar();
  anunciarSala();
}
const ANDARES = ['O Sertão', 'A Mata', 'A Noite'], COR_DO_PERIGO = ['vermelho', 'verde', 'laranja'], NO_ANDAR = ['no Sertão', 'na Mata', 'na Noite'];
function anunciarSala() {
  if (mundo.chefe) avisar(titulo(mundo.campeao, partida.heroi), '', B.chefe.entra, 'peleja');
  else if (noAndar(partida.sala) === 1 && partida.sala > 1) avisar(ANDARES[mundo.andar - 1], `O perigo aqui é ${COR_DO_PERIGO[mundo.andar - 1]}.`, 2.2, 'andar');
  else if (partida.sala === 1 && !partida.poderes.length) {
    const novos = conhecidos().filter((h) => h !== 'zefa' && h !== partida.heroi && !dados.vistos.includes('heroi_' + h)), ele = novos.length === 1 ? HEROIS[novos[0]].ela : '';
    if (novos.length) { dados.vistos.push(...novos.map((h) => 'heroi_' + h)); avisar(`${lista(novos.map((h) => HEROIS[h].nome))} ${ele ? 'chegou' : 'chegaram'}`, ele ? `Encoste n${ele} para jogar com ${ele}.` : 'Encoste em alguém para trocar.', 3); }
  }
}

/** "a, b e c". @param {string[]} l */
const lista = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0]);

function recomecar() {
  fim.className = ''; fim.replaceChildren(); podeRecomecar = false;
  partida = novaPartida(novaSemente(), !dados.vitorias && dados.partidas < 1, dados.heroi);
  liberados = conhecidos();
  if (!andarPronto()) return false;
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

function acabou() {
  for (const v of mundo.vistos) if (!dados.vistos.includes(v)) { dados.vistos.push(v); novidades.push(v); }
  if (mundo.fim === 'porta') {
    partida = proximaSala(partida, mundo);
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
    vencido = mundo.campeao; aposentado = dados.linhagem.length >= B.andares ? dados.linhagem[0] : null;
    dados.linhagem = coroar(dados.linhagem, c); dados.folhetos.push(c);
  }
  salvar();
  ponte.terminar(pontos);
  cena.preparar(1, chefeDoAndar(dados.linhagem, 1).heroi, dados.heroi, false); // a próxima partida começa no Sertão
}
/** @type {string[]} */ let novidades = [];
/** @type {any} */ let vencido = null;
/** @type {any} */ let aposentado = null;
let tFim = 0;

/** @param {string} tag @param {string} [t] @param {string} [c] @param {HTMLElement} [pai] */
function por(tag, t = '', c = '', pai = fim) { const e = document.createElement(tag); e.textContent = t; if (c) e.className = c; pai.append(e); return e; }
/** @param {string[]} v @param {HTMLElement} pai @param {string} [cite] */
function versos(v, pai, cite) { const q = por('blockquote', '', '', pai); v.forEach((l) => por('div', l, '', q)); if (cite) por('cite', cite, '', q); }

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
  fim.replaceChildren(); fim.className = 'on';
  const c = mundo.campeao, chefao = !!mundo.chefe, nome = HEROIS[mundo.heroi.tipo].nome, n = noAndar(partida.sala);
  fim.append(retrato(chefao));
  por('h2', chefao ? `${c.nome} venceu a peleja` : `${nome} caiu ${NO_ANDAR[mundo.andar - 1]}, sala ${partida.sala}`);
  const t = por('div', '', 'trilho'); t.setAttribute('aria-hidden', 'true');
  for (let i = 1; i <= B.andares * B.salasPorAndar; i++) por('i', '', (i < partida.sala ? 'foi' : i === partida.sala ? 'aqui' : '') + (noAndar(i) === B.salasPorAndar ? ' chefe' : ''), t);
  const falta = B.salasPorAndar - n, resto = Math.max(1, Math.round((mundo.chefe ? mundo.chefe.vida / mundo.chefe.vidaTotal : 1) * 100));
  por('p', chefao ? `${resto === 1 ? 'Faltou' : 'Faltaram'} ${resto}% da vida ${HEROIS[c.heroi].dela}.` : `${falta === 1 ? 'Faltou 1 sala' : `Faltaram ${falta} salas`} para a peleja com ${comArtigo(c)}.`, 'falta');
  if (chefao) versos(versoDoRival(c), fim, `canta ${c.nome}`);
  const novos = conhecidos().filter((h) => !liberados.includes(h)).map((h) => HEROIS[h]);
  if (novos.length === 1) por('p', `${novos[0].nome}, ${novos[0].art} ${novos[0].oficio}, ouviu falar de você. ${novos[0].ela === 'ele' ? 'Ele' : 'Ela'} espera na primeira sala.`, 'nova');
  else if (novos.length) por('p', `${lista(novos.map((h) => h.nome))} ouviram falar de você. Esperam na primeira sala.`, 'nova');
  const d = DICAS[mundo.heroi.ultimoGolpe];
  if (d) { const p = por('p', '', 'dica'); por('b', d[0] + ': ', '', p); p.append(d[1]); }
  const nomes = novidades.filter((v) => DICAS[v] && v !== mundo.heroi.ultimoGolpe).map((v) => DICAS[v][0]);
  if (nomes.length && !chefao) por('p', 'Você conheceu: ' + nomes.slice(0, 4).join(', ') + '.', 'pontos');
  por('p', `${mundo.pontos} pontos`, 'pontos');
  por('div', 'Toque para recomeçar', 'toque');
  novidades = [];
}

function telaDoFolheto() {
  fim.replaceChildren(); fim.className = 'on folheto';
  const l = dados.linhagem, c = dados.folhetos[dados.folhetos.length - 1], nomeFolheto = titulo(vencido, c.heroi);
  const img = capa({ titulo: nomeFolheto, semente: c.semente, numero: c.numero, heroi: c.heroi, rival: vencido.heroi }, Math.min(3, (devicePixelRatio || 1) * 1.2));
  img.className = 'capa'; img.setAttribute('role', 'img'); img.setAttribute('aria-label', `Folheto número ${c.numero}: ${nomeFolheto}`);
  fim.append(img);
  const t = por('div', '', 'texto');
  por('h2', c.nome, '', t);
  const ic = por('div', '', 'icones', t), g = cena.figuras(), { fusao } = resumir(c.poderes);
  for (const id of [...Object.keys(FUSOES).filter((f) => fusao[f]), ...c.poderes.map((p) => p.id)]) {
    const k = tela(80, 80); const q = pincel(k); q.scale(2, 2); carimbar(q, g['i_' + id], 20, 20, 0.84); k.className = id in FUSOES ? 'fusao' : '';
    k.setAttribute('role', 'img'); k.setAttribute('aria-label', (/** @type {any} */ (PODERES)[id] || /** @type {any} */ (FUSOES)[id]).nome); ic.append(k);
  }
  versos(quadra(c), t);
  const maiuscula = (/** @type {string} */ s) => s[0].toUpperCase() + s.slice(1), meio = l[l.length - 2], velho = l[l.length - 3];
  por('p', `Agora ${HEROIS[c.heroi].ela} guarda a Noite.` + (meio ? ` ${maiuscula(comArtigo(meio))} desce para a Mata${velho ? ` e ${comArtigo(velho)}, para o Sertão` : ''}.` : '') + (aposentado ? ` ${maiuscula(comArtigo(aposentado))} se aposenta.` : ''), 'pontos', t);
  por('div', 'Toque para descer de novo', 'toque', t);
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
    else if (e.tipo === 'venceuAndar') { avisar(mundo.campeao.nome + ' caiu!', (e.cura ? `+${e.cura} ${e.cura > 1 ? 'corações' : 'coração'}. ` : '') + ANDARES[mundo.andar] + ' espera.', 3); adiantarAndar(); }
    else if (e.tipo === 'troca') { const q = HEROIS[e.heroi]; dados.heroi = partida.heroi = e.heroi; avisar(`${q.nome}, ${q.oficio}`, q.texto, 3); salvar(); }
  }
}

function atualizarPainel() {
  const chefe = mundo.chefe && mundo.fase === 'chefe' ? { nome: mundo.campeao.nome, vida: mundo.chefe.vida / mundo.chefe.vidaTotal } : null;
  painel.desenhar({ sala: mundo.sala, vida: mundo.heroi.vida, poderes: mundo.poderes, fusao: mundo.heroi.fusao, chefe, semPlaca: innerHeight < 520 && innerWidth > innerHeight && (mundo.fase === 'portas' || estado === 'espera') });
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
  if (precisaToque) return;
  if (esperaAndar && andarPronto()) { esperaAndar = false; vestir(); cena.centrar(mundo); virarFolha(); }
  if (estado === 'vira' && !esperaAndar && (tVira -= dt) <= 0) { estado = 'jogo'; folha.className = ''; anunciarSala(); }
  cena.ocupar(estado === 'jogo');
  if (esperaAndar) return;
  receberHerois();
  if (mundo.andar === B.andares && mundo.fase === 'portas' && adiantado !== mundo) { adiantado = mundo; adiantarAndar(); }
  let dtCena = estado === 'vira' ? 0 : dt;
  if (congela > 0) { congela -= dt; dtCena = 0; } else if (estado === 'jogo') {
    sobra += dt;
    const e = entrada();
    while (sobra >= B.passo && !mundo.fim && congela <= 0) { sobra -= B.passo; passo(mundo, e); entregarEventos(); }
    if (congela > 0) sobra = 0;
    ponte.pontuar(mundo.pontos);
    const vivos = mundo.inimigos.filter((/** @type {any} */ i) => i.est !== 'ossos').length;
    som.clima(mundo.chefe && !mundo.chefe.morto ? 3 : mundo.fase === 'portas' ? 0 : vivos > 8 ? 3 : vivos > 3 ? 2 : 1, !!mundo.chefe && !mundo.chefe.morto, mundo.andar, mundo.heroi.tipo === 'tiao');
  }
  cena.desenhar(mundo, dtCena);
  atualizarPainel(); atualizarCartao();
  if (estado === 'jogo' && mundo.fim && congela <= 0) acabou();
  if (estado === 'fim') {
    if (tFim > 0) { som.clima(0, false, mundo.andar); if ((tFim -= dt) <= 0) { letreiro.className = ''; if (mundo.fim === 'vitoria') telaDoFolheto(); else telaDeDerrota(); tPode = mundo.fim === 'vitoria' ? 1.1 : 0.45; } }
    else if (!podeRecomecar && (tPode -= dt) <= 0 && cena.pronto(1, chefeDoAndar(dados.linhagem, 1).heroi, dados.heroi, false)) { podeRecomecar = true; fim.classList.add('pode'); }
  }
}
let tPode = 0;
function ligarRelogio() { if (!quadro && !pausado && estado !== 'carrega') { antes = performance.now(); quadro = requestAnimationFrame(girar); } }

let larguraFeita = 0, alturaFeita = 0;
function ajustarTela() {
  const l = Math.max(200, mesa.clientWidth || innerWidth), a = Math.max(200, mesa.clientHeight || innerHeight), d = window.devicePixelRatio || 1;
  larguraFeita = l; alturaFeita = a;
  cena.medir(l, a, d); painel.medir(l, a, d);
  if (mundo) { vestirAndar().then(() => { if (!quadro) { cena.centrar(mundo); atualizarPainel(); } }); cena.centrar(mundo); atualizarPainel(); }
}
new ResizeObserver(() => { if (estado !== 'carrega' && (mesa.clientWidth !== larguraFeita || mesa.clientHeight !== alturaFeita)) { largar(); ajustarTela(); } }).observe(mesa);

// ------------------------------------------------------------------ Playloop
ponte.aoPausar(() => {
  pausado = true; som.pausar(); largar(); teclas.clear();
  if (quadro) { cancelAnimationFrame(quadro); quadro = 0; }
  if (estado === 'jogo' || estado === 'vira') precisaToque = true;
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
  if (estado === 'espera' && !dados.partidas) { dados = d; partida = d.partida || partida; liberados = conhecidos(); vestirAndar().then(() => { if (estado !== 'espera') return; montarSala(); cena.centrar(mundo); atualizarPainel(); }); return; }
  // já está jogando: soma a linhagem guardada e segue a partida atual
  const meus = dados;
  dados = { ...d, linhagem: [...d.linhagem, ...meus.linhagem].slice(-3), folhetos: [...d.folhetos, ...meus.folhetos.map((f, i) => ({ ...f, numero: d.vitorias + i + 1 }))], vistos: [...new Set([...d.vistos, ...meus.vistos])], partidas: d.partidas + meus.partidas, vitorias: d.vitorias + meus.vitorias, melhorSala: Math.max(d.melhorSala, meus.melhorSala), melhorPontos: Math.max(d.melhorPontos, meus.melhorPontos) };
  salvar();
}
async function insistir() { for (;;) { const r = await ponte.carregar(20000); if (r.ok) { adotar(r.dados); return; } await new Promise((ok) => setTimeout(ok, 5000)); if (!(/** @type {any} */ (globalThis).Playloop)) return; } }

/** O Playloop dá 8 s para o jogo abrir, contados desde o começo do download: save e letras só são esperados até aqui. */
const ESPERA = 3800, resta = (/** @type {number} */ minimo) => Math.max(minimo, ESPERA - performance.now());
async function abrir() {
  const l = Math.max(200, mesa.clientWidth || innerWidth), a = Math.max(200, mesa.clientHeight || innerHeight);
  larguraFeita = l; alturaFeita = a;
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
  partida = dados.partida || novaPartida(novaSemente(), dados.partidas === 0, dados.heroi);
  liberados = conhecidos();
  await vestirAndar();
  montarSala();
  estado = 'espera';
  $('abertura').classList.add('on');
  if (mesa.clientWidth !== l || mesa.clientHeight !== a) ajustarTela(); else { cena.centrar(mundo); atualizarPainel(); }
  ponte.pronto();
  ligarRelogio();
  if (!lido.ok) insistir();
}
// janela para os testes do navegador; não muda nada no jogo
/** @type {any} */ (globalThis).__peleja = { get mundo() { return mundo; }, get estado() { return estado; }, get dados() { return dados; }, get partida() { return partida; }, get precisaToque() { return precisaToque; }, get detalhe() { return cena.detalhes; }, naTela: (/** @type {number} */ x, /** @type {number} */ y) => cena.naTela(x, y), som, avancar: quadroDoJogo };
abrir();
