// @ts-check
// Chega depois da abertura, para não atrasar o primeiro toque (jogo.js, buscarBau).
// O baú: folhetos na corda, proezas e Promessas. Só toques, sem rolagem: o que não cabe vai para outra página.
import { B } from './regras/balanco.js';
import { HEROIS, titulo, LENDAS } from './regras/linhagem.js';
import { FUSOES, PODERES, resumir } from './regras/poderes.js';
import { PROEZAS, quantoFoi } from './regras/proezas.js';
import { PELEJAS } from './regras/fama.js';
import { PROMESSAS } from './regras/promessas.js';
import { quadra } from './regras/versos.js';
import { capa } from './desenho/folheto.js';
import { rosto, selo } from './desenho/selos.js';
import { botao, nomeDe, por, versos } from './papel.js';
import { andarDaCor, carimbar, pincel, tela } from './desenho/tinta.js';

export { rosto };

/** @typedef {import('./regras/linhagem.js').Campeao} Campeao */

const nitidez = () => Math.min(3, (devicePixelRatio || 1) * 1.2);

/** Capa de um campeão guardado. @param {Campeao} c @param {number} res */
export function capaDe(c, res) {
  const nome = c.titulo || titulo(LENDAS[2], c.heroi);
  const img = capa({ titulo: nome, semente: c.semente, numero: c.numero, heroi: c.heroi, rival: c.contra || LENDAS[2].heroi, promessas: c.promessas }, res);
  img.className = 'capa'; img.setAttribute('role', 'img'); img.setAttribute('aria-label', `Folheto número ${c.numero}: ${nome}`);
  return img;
}
/**
 * O folheto por inteiro: capa, nome, poderes e versos.
 * @param {HTMLElement} pai @param {Campeao} c @param {Record<string, import('./desenho/tinta.js').Carimbo>} g figuras em uso @returns {HTMLElement} onde vai o resto do texto
 */
export function folhetoInteiro(pai, c, g) {
  pai.append(capaDe(c, nitidez()));
  const t = por(pai, 'div', '', 'texto');
  por(t, 'h2', c.nome);
  const ic = por(t, 'div', '', 'icones'), { fusao } = resumir(c.poderes, c.fechados);
  for (const id of [...Object.keys(FUSOES).filter((f) => fusao[f]), ...c.poderes.map((p) => p.id)]) {
    const k = tela(80, 80), q = pincel(k); q.scale(2, 2); carimbar(q, g['i_' + id], 20, 20, 0.84); k.className = id in FUSOES ? 'fusao' : '';
    k.setAttribute('role', 'img'); k.setAttribute('aria-label', nomeDe(id)); ic.append(k);
  }
  versos(quadra(c), t);
  return t;
}

const ABAS = /** @type {Record<string, string>} */ ({ folhetos: 'Folhetos', proezas: 'Proezas', promessas: 'Promessas' });

/**
 * @param {{el:HTMLElement, figuras:()=>Record<string, import('./desenho/tinta.js').Carimbo>, dados:()=>import('./regras/salvar.js').Dados,
 *   aoEscolher:()=>void, aviso:()=>string}} o aoEscolher: mudou uma Promessa; aviso: a partir de quando ela vale
 */
export function criarBau({ el, figuras, dados, aoEscolher, aviso }) {
  let aba = 'folhetos', pagina = 0, aberto = false, olhando = -1, vez = 0;
  /** Capas pequenas já impressas. @type {Map<string, HTMLCanvasElement>} */ const capas = new Map();
  /** @type {Record<string, HTMLCanvasElement>} */ const selos = {};
  const guardar = (/** @type {string} */ k, /** @type {()=>HTMLCanvasElement} */ faz) => (selos[k + andarDaCor] ||= faz());

  /** Copia para uma telinha nova: a mesma figura pode aparecer em mais de um lugar. @param {string} id */
  function icone(id) {
    const k = tela(88, 92), q = pincel(k), d = dados();
    if (id in PROMESSAS) q.drawImage(guardar('s' + id, () => selo(id, 2)), 0, 0);
    else if (id in HEROIS) q.drawImage(guardar((d.proezas[id] ? 'h' : 'v') + id, () => rosto(id, !!d.proezas[id], 2)), 0, 0);
    else { q.scale(2, 2); carimbar(q, figuras()['i_' + id], 22, 24); }
    k.className = 'icone'; k.setAttribute('aria-hidden', 'true');
    return k;
  }

  /** Quantos cabem: mede o miolo vazio. @param {HTMLElement} miolo @param {number} l @param {number} a */
  const cabem = (miolo, l, a) => { const r = miolo.getBoundingClientRect(); return [Math.max(1, Math.floor((r.width + 1) / l)), Math.max(1, Math.floor((r.height + 1) / a)), r.width, r.height]; };

  function desenhar() {
    const d = dados(), minha = ++vez;
    el.replaceChildren(); el.className = 'folha on ' + (olhando >= 0 ? 'folheto' : 'lista');
    if (olhando >= 0) { umFolheto(d.folhetos[olhando]); return; }
    const total = d.folhetos.length, feitas = Object.keys(PROEZAS).filter((id) => d.proezas[id]).length, n = d.promessas.length;
    por(el, 'h2', ABAS[aba]);
    por(el, 'p', aba === 'folhetos' ? (total ? `${d.vitorias} ${d.vitorias > 1 ? 'vitórias' : 'vitória'}` : 'Nenhum ainda') : aba === 'proezas' ? `${feitas} de ${Object.keys(PROEZAS).length}` : n ? `${n} ${n > 1 ? 'feitas' : 'feita'}` : 'Você escolhe', 'sub');
    const miolo = por(el, 'div', '', 'miolo'), pe = por(el, 'div', '', 'pe');
    const nav = por(pe, 'div', '', 'abas');
    for (const k in ABAS) { const b = botao(nav, ABAS[k], 'aba:' + k, k === aba ? 'esta' : ''); b.setAttribute('aria-pressed', String(k === aba)); }
    const paginas = aba === 'folhetos' ? corda(miolo, minha) : aba === 'proezas' ? asProezas(miolo) : asPromessas(miolo);
    rodape(pe, paginas > 1, `${pagina + 1} de ${paginas}`);
  }
  /** @param {HTMLElement} pe @param {boolean} setas @param {string} [onde] */
  function rodape(pe, setas, onde = '') {
    const l = por(pe, 'div', '', 'volta');
    if (setas) botao(l, '‹', 'pagina:-1', 'seta').setAttribute('aria-label', 'Anterior');
    botao(l, 'Voltar', 'voltar', 'forte');
    if (setas) botao(l, '›', 'pagina:1', 'seta').setAttribute('aria-label', 'Próxima');
    if (setas && onde) por(l, 'small', onde);
  }
  /** Ajusta a página pedida ao que existe. @param {number} n @param {number} porPagina */
  function paginar(n, porPagina) { const p = Math.max(1, Math.ceil(n / porPagina)); pagina = (pagina % p + p) % p; return p; }

  /** Folhetos pendurados na corda, do mais novo ao mais antigo. @param {HTMLElement} miolo @param {number} minha */
  function corda(miolo, minha) {
    const l = dados().folhetos;
    miolo.classList.add('corda');
    if (!l.length) {
      const f = por(por(miolo, 'div', '', 'fio'), 'div', '', 'vaga'); por(f, 'b', 'nº 1');
      por(miolo, 'p', 'Vença a peleja da Noite e o primeiro folheto fica pendurado aqui.', 'vazio');
      return 1;
    }
    const [colunas, fios, larg, alt] = cabem(miolo, 96, 158), porPagina = colunas * fios, n = paginar(l.length, porPagina);
    const larguraCapa = Math.min(larg / colunas - 14, (alt / fios - 26) * 300 / 410, 150);
    /** @type {(()=>void)[]} */ const falta = [];
    const estes = l.map((c, i) => ({ c, i })).reverse().slice(pagina * porPagina, (pagina + 1) * porPagina);
    for (let f = 0; f < estes.length; f += colunas) {
      const fio = por(miolo, 'div', '', 'fio');
      for (const { c, i } of estes.slice(f, f + colunas)) {
        const b = botao(fio, '', 'folheto:' + i, 'preso'); b.style.width = larguraCapa + 'px'; b.style.height = larguraCapa * 410 / 300 + 'px'; b.setAttribute('aria-label', c.titulo || c.nome);
        const res = Math.round(Math.min(1.6, larguraCapa / 300 * nitidez()) * 20) / 20, k = `${c.numero}/${c.semente}/${res}`, ja = capas.get(k);
        if (ja) b.append(ja); else falta.push(() => { const img = capaDe(c, res); capas.set(k, img); b.append(img); });
      }
    }
    if (capas.size > 60) capas.clear();
    // uma por quadro: a tela aparece logo e as capas vão chegando
    const uma = () => { if (minha !== vez || !aberto) return; const f = falta.shift(); if (f) { f(); requestAnimationFrame(uma); } };
    if (falta.length) requestAnimationFrame(uma);
    return n;
  }
  /** @param {Campeao} c */
  function umFolheto(c) {
    const t = folhetoInteiro(el, c, figuras()), n = c.promessas || 0;
    const fatos = [c.jeito ? `Peleja ${PELEJAS[c.jeito].nome}.` : '', c.fundo ? `Desceu até a sala ${c.fundo}.` : '', n ? `Cumpriu ${n} ${n > 1 ? 'Promessas' : 'Promessa'}.` : ''].filter(Boolean).join(' ');
    if (fatos) por(t, 'p', fatos, 'pontos');
    rodape(por(t, 'div', '', 'pe'), dados().folhetos.length > 1);
  }

  /** Uma linha da lista: figura, título e texto. @param {HTMLElement} miolo @param {string} id @param {string} nome @param {string} texto @param {string} c @param {string} [abre] */
  function linha(miolo, id, nome, texto, c, abre) {
    const e = por(miolo, 'div', '', 'linha ' + c); e.append(icone(id));
    const t = por(e, 'div'), b = por(t, 'b', nome); if (abre) b.prepend(Object.assign(document.createElement('em'), { textContent: abre })); por(t, 'span', texto);
    return e;
  }
  /** @param {HTMLElement} miolo @param {number} n */
  function grade(miolo, n) {
    const [, linhas, larg] = cabem(miolo, 1, innerWidth < 350 ? 54 : 50), colunas = larg > 520 ? 2 : 1, porPagina = colunas * linhas, p = paginar(n, porPagina);
    miolo.style.gridTemplateColumns = `repeat(${colunas}, minmax(0, 1fr))`; miolo.classList.add('grade');
    return { p, de: pagina * porPagina, ate: (pagina + 1) * porPagina };
  }
  /** Primeiro as que faltam. @param {HTMLElement} miolo */
  function asProezas(miolo) {
    const d = dados(), ids = Object.keys(PROEZAS).sort((a, b) => (d.proezas[a] || 0) - (d.proezas[b] || 0)), { p, de, ate } = grade(miolo, ids.length);
    for (const id of ids.slice(de, ate)) {
      const conta = d.proezas[id] ? '' : quantoFoi(id, d);
      linha(miolo, id, PROEZAS[id].nome, PROEZAS[id].texto + (conta ? ` (${conta})` : ''), d.proezas[id] ? 'feita' : '', nomeDe(id));
    }
    return p;
  }
  /** @param {HTMLElement} miolo */
  function asPromessas(miolo) {
    const d = dados();
    if (!d.vitorias) { miolo.classList.add('corda'); por(miolo, 'p', 'Vença a peleja da Noite para fazer Promessas: dificuldades que você escolhe para a próxima descida.', 'vazio'); return 1; }
    const nota = por(miolo.parentElement || miolo, 'p', d.promessas.length ? `Chefes valem +${Math.round(d.promessas.length * B.promessas.pontos * 100)}% de pontos. ${aviso()}` : 'Cada uma deixa a descida mais difícil e vale mais pontos.', 'nota');
    miolo.after(nota);
    const ids = Object.keys(PROMESSAS), { p, de, ate } = grade(miolo, ids.length);
    for (const id of ids.slice(de, ate)) {
      const sim = d.promessas.includes(id), e = linha(miolo, id, PROMESSAS[id].nome.replace('Promessa ', '').replace(/^d/, 'D'), PROMESSAS[id].texto, 'botao promessa' + (sim ? ' sim' : ''));
      e.dataset.acao = 'promessa:' + id; e.setAttribute('role', 'switch'); e.setAttribute('aria-checked', String(sim)); por(e, 'i');
    }
    return p;
  }

  return {
    get aberto() { return aberto; },
    /** @param {string} [qual] */
    abrir(qual) { aberto = true; if (qual) { aba = qual; pagina = 0; } olhando = -1; desenhar(); },
    fechar() { aberto = false; vez++; el.className = 'folha'; el.replaceChildren(); },
    redesenhar() { if (aberto) desenhar(); },
    /** @param {string} acao @returns {boolean} falso: não é daqui */
    fazer(acao) {
      const [k, v] = acao.split(':'), d = dados();
      if (k === 'aba') { aba = v; pagina = 0; } else if (k === 'folheto') olhando = +v;
      else if (k === 'pagina') { if (olhando >= 0) { const n = d.folhetos.length; olhando = (olhando - +v + n) % n; } else pagina += +v; }
      else if (k === 'promessa') { d.promessas = d.promessas.includes(v) ? d.promessas.filter((q) => q !== v) : Object.keys(PROMESSAS).filter((q) => q === v || d.promessas.includes(q)); aoEscolher(); }
      else if (k === 'voltar' && olhando >= 0) olhando = -1;
      else return false;
      desenhar();
      return true;
    },
  };
}
