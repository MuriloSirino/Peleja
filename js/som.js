// @ts-check
// Som feito por código. Começa mudo e só acorda depois de um toque.

/** Melodia própria, em compassos de 8 semicolcheias. Números = meios-tons acima do ré; null = pausa. */
const MELODIA = [
  [12, null, 9, 10, 9, null, 7, null], [5, null, 7, 9, 7, null, null, null], [10, null, 9, 7, 5, null, 7, 9], [7, null, 4, null, 2, null, null, null],
  [12, null, 14, 12, 10, null, 9, null], [10, 9, 7, null, 9, null, 5, null], [4, null, 5, 7, 9, 7, 5, 4], [2, null, 0, null, 2, null, null, null],
];
/** Na Mata a melodia é outra: mais grave, em lamento. */
const MELODIA_MATA = [
  [0, null, null, 3, 2, null, 0, null], [-2, null, 0, null, null, 3, null, null], [5, null, null, 7, 5, null, 3, 2], [3, null, 2, null, 0, null, null, null],
  [7, null, 10, 9, 7, null, 5, null], [3, null, 5, 7, null, 5, 3, null], [2, 3, 5, null, 3, null, 2, 0], [-2, null, 2, null, 0, null, null, null],
];
/** Na Noite, quase tudo é silêncio: notas soltas de rabeca. */
const MELODIA_NOITE = [
  [0, null, null, null, 1, null, 0, null], [null, null, 7, null, null, null, 5, null], [8, null, null, 7, null, null, 5, null], [4, null, null, null, null, null, null, null],
  [12, null, null, null, 13, null, 12, null], [10, null, 8, null, 7, null, null, null], [5, null, 7, 8, null, 5, 4, null], [1, null, null, 0, null, null, null, null],
];
const BAIXO_NOITE = [0, 0, 1, 0, 0, -2, 1, 0];
const BAIXO_MATA = [0, -2, 5, 0, 0, 3, -2, 0];
const BAIXO = [0, 0, 5, 7, 0, 5, 7, 0];

export function criarSom() {
  /** @type {AudioContext|null} */ let ctx = null;
  /** @type {GainNode} */ let geral;
  /** @type {GainNode} */ let musica;
  /** @type {AudioBuffer} */ let chiado;
  let mudo = true, parado = false, relogio = 0, proximo = 0, passo = 0, nivel = 0, chefe = false, andarDoSom = 1, xote = false, ultimaBatida = -9;
  /** @type {Record<string, number>} */ const ultimo = {};

  function acordar() {
    if (mudo || parado) return;
    try {
      if (!ctx) {
        const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
        if (!AC) return;
        ctx = /** @type {AudioContext} */ (new AC());
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.connect(ctx.destination);
        geral = ctx.createGain(); geral.gain.value = 0.8; geral.connect(comp);
        musica = ctx.createGain(); musica.gain.value = 0.5; musica.connect(geral);
        chiado = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        relogio = window.setInterval(agendar, 60);
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch (e) { console.warn('som', e); }
  }
  function ajustar() {
    if (!ctx) return;
    if (mudo || parado) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {});
  }

  /** Nota. @param {number} f @param {number} t @param {number} d @param {number} v @param {OscillatorType} [tipo] @param {number} [f2] @param {AudioNode} [saida] @param {number} [corte] */
  function nota(f, t, d, v, tipo = 'square', f2 = f, saida = geral, corte = 0) {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2 !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    if (corte) { const q = ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = corte; o.connect(q); q.connect(g); } else o.connect(g);
    g.connect(saida); o.start(t); o.stop(t + d + 0.02);
  }
  /** Ruído filtrado. @param {number} t @param {number} d @param {number} v @param {number} f @param {number} [q] @param {BiquadFilterType} [tipo] @param {AudioNode} [saida] @param {number} [f2] */
  function sopro(t, d, v, f, q = 1, tipo = 'bandpass', saida = geral, f2 = f) {
    if (!ctx) return;
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = chiado; s.loop = true; b.type = tipo; b.frequency.setValueAtTime(f, t); if (f2 !== f) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(b); b.connect(g); g.connect(saida); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.02);
  }
  const RE = 293.66, st = (/** @type {number} */ n) => RE * 2 ** (n / 12);

  /** Um passo da música (semicolcheia). @param {number} n @param {number} t */
  function tocar(n, t) {
    const p = n % 8, comp = Math.floor(n / 8), m = musica, mata = andarDoSom === 2, noite = andarDoSom === 3;
    // triângulo: sempre presente, abre no contratempo
    const aberto = p === 2 || p === 6;
    nota(4180, t, aberto ? 0.22 : 0.05, (aberto ? 0.05 : 0.026) * (noite && !aberto ? 0.4 : 1), 'triangle', 4180, m); nota(6270, t, aberto ? 0.16 : 0.03, 0.014, 'sine', 6270, m);
    if (nivel >= 1) { // zabumba no baião
      if (p === 0 || p === 3) nota(p ? 86 : 74, t, 0.26, p ? 0.42 : 0.55, 'sine', 42, m);
      if (p === 6) sopro(t, 0.05, 0.16, 1900, 1.2, 'bandpass', m);
      if (chefe && (p === 5 || p === 7)) nota(95, t, 0.14, 0.32, 'sine', 55, m);
    }
    if (nivel >= 2) { sopro(t, p % 4 === 2 ? 0.1 : 0.035, p % 4 === 2 ? 0.17 : 0.07, 7600, 0.8, 'highpass', m); if (p === 4) nota(210, t, 0.09, 0.14, 'triangle', 150, m); } // pandeiro
    if (nivel >= 1 && (p === 0 || p === 3 || p === 6)) { const f = st((noite ? BAIXO_NOITE : mata ? BAIXO_MATA : BAIXO)[comp % 8] - 24); nota(f, t, 0.2, 0.16, 'triangle', f, m); if (mata && p === 0 && comp % 4 === 3) nota(1180, t + 0.1, 0.16, 0.018, 'sine', 1560, m); } // baixo da sanfona
    const q = (noite ? MELODIA_NOITE : mata ? MELODIA_MATA : MELODIA)[(chefe ? comp + 4 : comp) % 8][p];
    if (q !== null && (nivel >= 3 || (nivel === 2 && comp % 16 < 8) || nivel === 0 || noite)) { // sanfona: duas palhetas quase afinadas
      const v = nivel === 0 ? 0.028 : 0.05;
      for (const d of [0.996, 1.004]) nota(st(q) * d, t, 0.23, v, 'sawtooth', st(q) * d, m, 2300);
      if (noite) nota(st(q) * 1.003, t, 0.55, 0.03, 'sawtooth', st(q), m, 1500); // rabeca arrastada
      if (chefe) nota(st(q + 12), t, 0.17, 0.022, 'sawtooth', st(q + 12) * 1.01, m, 3200); // rabeca
    }
  }
  function agendar() {
    if (!ctx || ctx.state !== 'running') { proximo = 0; return; }
    if (xote && ctx.currentTime - ultimaBatida < 1.1) { proximo = 0; return; } // quem marca o tempo é a sanfona de Tião
    if (proximo < ctx.currentTime) proximo = ctx.currentTime + 0.05;
    const dur = 60 / (chefe ? 122 : 106) / 4;
    while (proximo < ctx.currentTime + 0.2) { tocar(passo++, proximo); proximo += dur; }
  }

  /** Xote: quatro semicolcheias a cada batida da sanfona, para o ouvido e o anel no chão dizerem a mesma coisa. @param {number} t @param {number} n */
  function tocarXote(t, n) {
    ultimaBatida = t; const m = musica, k = passo++, comp = Math.floor(k / 2) % 8, forte = k % 2 === 0, base = (andarDoSom === 3 ? BAIXO_NOITE : andarDoSom === 2 ? BAIXO_MATA : BAIXO)[comp] - 24, mel = andarDoSom === 3 ? MELODIA_NOITE : andarDoSom === 2 ? MELODIA_MATA : MELODIA;
    nota(forte ? 72 : 92, t, 0.3, 0.6, 'sine', 40, m); sopro(t, 0.04, 0.12, 1900, 1.2, 'bandpass', m);
    for (let i = 0; i < 4; i++) { const q = t + i * 0.2, ab = i === 2; nota(4180, q, ab ? 0.24 : 0.05, ab ? 0.055 : 0.026, 'triangle', 4180, m); if (nivel >= 2 && i) sopro(q, ab ? 0.1 : 0.035, ab ? 0.17 : 0.07, 7600, 0.8, 'highpass', m); }
    nota(st(base), t, 0.3, 0.17, 'triangle', st(base), m); if (chefe) nota(95, t + 0.6, 0.14, 0.34, 'sine', 55, m);
    for (let i = 0; i < 4; i++) { const v = mel[comp][(forte ? 0 : 4) + i]; if (v !== null) for (const d of [0.996, 1.004]) nota(st(v) * d, t + i * 0.2, 0.26, 0.035 + n * 0.006, 'sawtooth', st(v) * d, m, 2000 + n * 350); }
  }

  /** Efeito, com intervalo mínimo para não virar barulho. @param {string} n @param {number} min @param {(t:number)=>void} f */
  function so(n, min, f) {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if ((ultimo[n] || 0) + min > t) return;
    ultimo[n] = t; f(t);
  }
  /** Cada aviso tem a sua voz. @type {Record<string, (t:number, d:number)=>void>} */
  const AVISOS = {
    corpo: (t) => { for (let i = 0; i < 3; i++) nota(520 - i * 60, t + i * 0.05, 0.04, 0.07, 'square'); },
    mula: (t, d) => { for (let i = 0; i < 6; i++) nota(120, t + i * d / 6, 0.06, 0.2, 'triangle', 60); sopro(t, d, 0.05, 500, 2, 'bandpass', geral, 1500); },
    carcara: (t) => { nota(1500, t, 0.3, 0.09, 'sawtooth', 900); nota(1700, t + 0.32, 0.24, 0.09, 'sawtooth', 950); },
    cascavel: (t, d) => { for (let i = 0; i < 16; i++) sopro(t + i * d / 16, 0.025, 0.16, 5200, 3); },
    jagunco: (t) => { sopro(t, 0.03, 0.3, 2600, 4); sopro(t + 0.13, 0.03, 0.3, 1900, 4); },
    encantado: (t, d) => { sopro(t, d, 0.08, 3000, 1, 'highpass'); nota(300, t, d, 0.05, 'sawtooth', 1200); },
    sino: (t) => nota(330, t, 0.5, 0.14, 'sine'),
    curupira: (t) => { for (let i = 0; i < 4; i++) nota(900 + i * 170, t + i * 0.06, 0.07, 0.08, 'triangle', 1300 + i * 170); },
    mapinguari: (t, d) => { nota(70, t, d, 0.34, 'sawtooth', 130, geral, 500); sopro(t, d, 0.12, 300, 1, 'lowpass'); },
    saci: (t, d) => sopro(t, d, 0.2, 500, 4, 'bandpass', geral, 2400),
    lobisomem: (t, d) => { nota(180, t, d * 0.9, 0.16, 'sawtooth', 460, geral, 900); sopro(t, d, 0.07, 600, 3); },
    cuca: (t, d) => { for (let i = 0; i < 5; i++) nota(240 + (i % 2) * 90, t + i * d / 5, 0.14, 0.09, 'sine', 420 + (i % 2) * 90); },
    cabra: (t, d) => { for (let i = 0; i < 7; i++) nota(410 + (i % 2) * 45, t + i * 0.05, 0.05, 0.09, 'sawtooth', 380, geral, 1600); sopro(t + 0.35, d - 0.35, 0.1, 500, 2); },
    cabrito: (t) => { for (let i = 0; i < 4; i++) nota(760 + (i % 2) * 70, t + i * 0.045, 0.04, 0.05, 'sawtooth', 700, geral, 2200); },
    penada: (t, d) => { nota(520, t, d, 0.08, 'sine', 1040); nota(523, t, d, 0.07, 'triangle', 1100); },
    onda: (t) => { for (const f of [147, 220, 294]) nota(f, t, 0.5, 0.07, 'sawtooth', f, geral, 1300); },
    ervas: (t, d) => { for (let i = 0; i < 6; i++) sopro(t + i * d / 6, 0.09, 0.14, 2600 + i * 300, 2); },
    polvora: (t, d) => sopro(t, d, 0.12, 5200, 2, 'highpass'),
    pipa: (t, d) => sopro(t, d, 0.16, 900, 5, 'bandpass', geral, 3000),
    punhais: (t) => { nota(1900, t, 0.3, 0.07, 'triangle', 2300); nota(2100, t + 0.14, 0.3, 0.07, 'triangle', 2600); },
    fita: (t, d) => { nota(660, t, d, 0.07, 'sine', 990); nota(880, t, d, 0.05, 'sine', 1320); },
    lacada: (t, d) => { for (let i = 0; i < 4; i++) sopro(t + i * d / 4, 0.12, 0.18, 900 + i * 260, 3); },
    balao: (t) => nota(620, t, 0.4, 0.07, 'sine', 300),
    padrao: (t, d) => { nota(180, t, d, 0.1, 'sawtooth', 420, geral, 900); },
  };

  return {
    acordar,
    /** @param {boolean} v */ mudo(v) { mudo = v; ajustar(); },
    pausar() { parado = true; ajustar(); },
    voltar() { parado = false; ajustar(); },
    /** @param {number} n 0 a 3 @param {boolean} c luta de chefe @param {number} [andar] @param {boolean} [tiao] */ clima(n, c, andar = 1, tiao = false) { nivel = n; chefe = c; andarDoSom = andar; xote = tiao; },
    estado: () => ({ criado: !!ctx, estado: ctx ? ctx.state : 'nenhum', mudo, relogio, passo }),
    /** @param {any} e */
    evento(e) {
      switch (e.tipo) {
        case 'aviso': so('a' + e.fonte, 0.12, (t) => (AVISOS[e.fonte] || AVISOS.padrao)(t, Math.min(1, e.t))); break;
        case 'facao': so('facao', 0.05, (t) => { sopro(t, e.forte ? 0.26 : 0.12, e.forte ? 0.4 : 0.2, e.forte ? 900 : 1500, 1.4, 'bandpass', geral, 4200); if (e.forte) nota(700, t, 0.4, 0.09, 'triangle', 1400); }); break;
        case 'sanfona': if (ctx && ctx.state === 'running') { tocarXote(ctx.currentTime, e.n); so('sanfona', 0.05, (t) => { for (const n of [0, 4, 7, 12].slice(0, 2 + Math.min(2, e.n))) nota(st(n - 5), t, 0.2 + e.n * 0.04, 0.05 + e.n * 0.008, 'sawtooth', st(n - 5) * 1.006, geral, 1500 + e.n * 400); if (e.forte) sopro(t, 0.3, 0.35, 900, 1.2, 'bandpass', geral, 3800); }); } break;
        case 'compasso': so('compasso', 0.1, (t) => { if (e.subiu) nota(st(12 + e.n * 3), t, 0.16, 0.07, 'triangle'); else nota(st(3), t, 0.12, 0.04, 'triangle', st(0)); }); break;
        case 'ervas': so('ervas', 0.1, (t) => { sopro(t, 0.45, 0.32, 1400, 1.6, 'bandpass', geral, 4600); nota(660, t, 0.5, 0.06, 'sine', 990); }); break;
        case 'uivo': so('uivo', 0.4, (t) => { nota(330, t, 0.22, 0.13, 'sawtooth', 620, geral, 1500); nota(620, t + 0.2, 0.5, 0.13, 'sawtooth', 430, geral, 1500); }); break;
        case 'pocas': so('pocas', 0.1, (t) => { for (let i = 0; i < 3; i++) nota(420 - i * 60, t + i * 0.07, 0.12, 0.12, 'sine', 170); }); break;
        case 'sono': so('sono', 0.6, (t) => { nota(300, t, 0.5, 0.12, 'sine', 120); }); break;
        case 'grito': so('grito', 0.1, (t) => { nota(980, t, 0.6, 0.14, 'sawtooth', 520, geral, 2600); sopro(t, 0.5, 0.25, 1800, 2, 'bandpass', geral, 700); }); break;
        case 'amarra': so('amarra', 0.05, (t) => nota(990, t, 0.08, 0.05, 'triangle', 1320)); break;
        case 'fita': so('fita', 0.08, (t) => { nota(784, t, 0.3, 0.09, 'sine'); nota(1175, t + 0.05, 0.3, 0.07, 'sine'); }); break;
        case 'punhais': so('punhais', 0.06, (t) => { nota(2400, t, 0.12, 0.08, 'triangle', 1500); nota(2700, t + 0.05, 0.14, 0.08, 'triangle', 1700); sopro(t, 0.1, 0.3, 4200, 1.4); }); break;
        case 'linhada': so('linhada', 0.1, (t) => sopro(t, 0.24, 0.45, 3200, 2, 'bandpass', geral, 700)); break;
        case 'ondaChefe': so('ondachefe', 0.1, (t) => { nota(85, t, 0.35, 0.5, 'sine', 36); for (const f of [147, 175, 220]) nota(f, t, 0.35, 0.08, 'sawtooth', f, geral, 1200); }); break;
        case 'ervasChefe': so('ervaschefe', 0.1, (t) => { nota(90, t, 0.25, 0.42, 'sine', 38); sopro(t, 0.2, 0.35, 2400, 1); }); break;
        case 'lacou': so('lacou', 0.05, (t) => { sopro(t, 0.16, 0.26, 700, 2, 'bandpass', geral, 2600); nota(240, t + 0.09, 0.09, 0.14, 'triangle', 120); }); break;
        case 'volta': so('volta', 0.1, (t) => { sopro(t, 0.2, e.presos ? 0.4 : 0.15, 1600, 2, 'bandpass', geral, 500); if (e.presos) { nota(392, t, 0.12, 0.12, 'triangle'); nota(587, t + 0.08, 0.2, 0.12, 'triangle'); } }); break;
        case 'espinhos': so('espinhos', 0.1, (t) => { for (let i = 0; i < 4; i++) sopro(t + i * 0.03, 0.06, 0.28, 1500 + i * 700, 2); nota(150, t, 0.16, 0.3, 'triangle', 60); }); break;
        case 'balao': so('balao', 0.1, (t) => nota(330, t, 0.35, 0.07, 'sine', 700)); break;
        case 'vela': so('vela', 0.1, (t) => { sopro(t, 0.2, 0.14, 2600, 2); nota(784, t, 0.4, 0.06, 'sine'); }); break;
        case 'couro': so('couro', 0.12, (t) => { nota(140, t, 0.06, 0.24, 'square', 90, geral, 800); }); break;
        case 'rastro': so('rastro', 0.2, (t) => { for (let i = 0; i < 6; i++) nota(210, t + i * 0.15, 0.05, 0.13, 'triangle', 110); }); break;
        case 'vaiApitar': so('vaiapitar', 0.2, (t) => sopro(t, 0.7, 0.08, 1800, 6, 'bandpass', geral, 2600)); break;
        case 'apito': so('apito', 0.2, (t) => { nota(1650, t, 0.14, 0.12, 'square', 1500, geral, 3000); nota(1980, t + 0.17, 0.34, 0.12, 'square', 1820, geral, 3000); }); break;
        case 'patada': so('patada', 0.1, (t) => { nota(80, t, 0.4, 0.6, 'sine', 28); sopro(t, 0.25, 0.4, 500, 0.5, 'lowpass'); }); break;
        case 'saciRouba': so('sacirouba', 0.2, (t) => [12, 15, 14, 18].forEach((n, i) => nota(st(n), t + i * 0.08, 0.12, 0.11, 'square', st(n), geral, 2400))); break;
        case 'divide': case 'santoCai': so(e.tipo, 0.08, (t) => { nota(620, t, 0.1, 0.12, 'triangle', 300); nota(820, t + 0.07, 0.1, 0.12, 'triangle', 420); }); break;
        case 'acerto': so('acerto', 0.045, (t) => { sopro(t, 0.07, 0.34, 1100, 0.9); nota(190, t, 0.09, 0.2, 'triangle', 80); }); break;
        case 'cai': so('cai', 0.06, (t) => { for (let i = 0; i < 3; i++) nota(700 - Math.random() * 300, t + i * 0.035, 0.04, 0.08, 'square'); }); break;
        case 'pisa': so('pisa', 0.05, (t) => { sopro(t, 0.12, 0.4, 1700, 0.8); nota(420, t, 0.05, 0.12, 'square', 160); }); break;
        case 'levanta': so('levanta', 0.2, (t) => nota(140, t, 0.3, 0.09, 'sawtooth', 320, geral, 900)); break;
        case 'dor': so('dor', 0.1, (t) => { nota(330, t, 0.35, 0.34, 'sawtooth', 70, geral, 1400); sopro(t, 0.2, 0.5, 500, 0.7); }); break;
        case 'tiro': so('tiro', 0.05, (t) => { sopro(t, 0.22, 0.6, 1300, 0.5, 'lowpass'); nota(160, t, 0.16, 0.3, 'square', 45, geral, 700); }); break;
        case 'dispara': so('dispara', 0.2, (t) => { for (let i = 0; i < 9; i++) nota(110 + (i % 3) * 22, t + i * 0.075, 0.06, 0.24, 'triangle', 55); }); break;
        case 'bate': case 'talho': case 'sinoChefe': so(e.tipo, 0.1, (t) => { nota(95, t, 0.35, 0.5, 'sine', 35); sopro(t, 0.2, 0.35, 700, 0.6); if (e.tipo === 'sinoChefe') { nota(220, t, 1, 0.2, 'sine'); nota(543, t, 0.7, 0.09, 'sine'); } }); break;
        case 'mergulha': case 'bote': so(e.tipo, 0.1, (t) => { sopro(t, 0.16, 0.4, 900, 0.8, 'bandpass', geral, 300); nota(130, t, 0.16, 0.28, 'sine', 50); }); break;
        case 'golpeCai': if (e.fonte !== 'encantado') break; // explosão
        // falls through
        case 'estouro': so('estouro', 0.06, (t) => { sopro(t, 0.35, 0.55, 700, 0.4, 'lowpass', geral, 120); nota(120, t, 0.3, 0.4, 'sine', 32); }); break;
        case 'corte': so('corte', 0.06, (t) => { sopro(t, 0.3, 0.45, 5200, 1.2, 'bandpass', geral, 900); nota(1300, t, 0.25, 0.08, 'triangle', 420); }); break;
        case 'raspou': so('raspou', 0.2, (t) => { nota(1250, t, 0.09, 0.08, 'triangle', 1900); }); break;
        case 'buscape': so('buscape', 0.1, (t) => sopro(t, 0.4, 0.22, 1200, 3, 'bandpass', geral, 5200)); break;
        case 'vento': so('vento', 0.2, (t) => sopro(t, 0.9, 0.22, 380, 3, 'bandpass', geral, 1100)); break;
        case 'sino': case 'clarao': so('sino', 0.2, (t) => { for (const [f, v] of [[587, 0.2], [1409, 0.1], [2230, 0.05], [294, 0.13]]) nota(f, t, 1.3, v, 'sine'); }); break;
        case 'brinde': so('brinde', 0.2, (t) => [0, 4, 7].forEach((n, i) => nota(st(n + 12), t + i * 0.07, 0.14, 0.09, 'triangle'))); break;
        case 'poder': case 'premio': case 'entraPorta': so('poder', 0.1, (t) => [0, 5, 9, 12].forEach((n, i) => nota(st(n + 7), t + i * 0.07, 0.24, 0.1, 'triangle'))); break;
        case 'fusao': so('fusao', 0.1, (t) => [0, 4, 7, 10, 12, 16].forEach((n, i) => { nota(st(n), t + i * 0.08, 0.5, 0.08, 'sawtooth', st(n), geral, 2400); nota(st(n + 12), t + i * 0.08, 0.4, 0.07, 'triangle'); })); break;
        case 'familia': case 'carregou': so(e.tipo, 0.1, (t) => { nota(880, t, 0.12, 0.08, 'triangle'); nota(1318, t + 0.08, 0.2, 0.08, 'triangle'); }); break;
        case 'roubo': case 'rivalEntra': so(e.tipo, 0.2, (t) => [10, 9, 6, 3].forEach((n, i) => nota(st(n), t + i * 0.09, 0.14, 0.1, 'sawtooth', st(n), geral, 1700))); break;
        case 'rivalPego': case 'devolve': case 'troca': so('pego', 0.2, (t) => [3, 7, 10, 15].forEach((n, i) => nota(st(n), t + i * 0.06, 0.18, 0.12, 'square', st(n), geral, 2200))); break;
        case 'chapeuVoa': so('chapeu', 0.1, (t) => { nota(260, t, 0.4, 0.2, 'triangle', 900); sopro(t, 0.15, 0.4, 900, 0.8); }); break;
        case 'portas': so('portas', 0.2, (t) => [0, 7, 12].forEach((n, i) => { nota(74, t + i * 0.1, 0.2, 0.4, 'sine', 40); nota(st(n), t + i * 0.1, 0.4, 0.09, 'triangle'); })); break;
        case 'pagina': so('pagina', 0.2, (t) => sopro(t, 0.4, 0.3, 700, 0.7, 'bandpass', geral, 3400)); break;
        case 'chefeEntra': case 'bravo': so(e.tipo, 0.2, (t) => { nota(110, t, 0.9, 0.3, 'sawtooth', 55, geral, 700); nota(65, t, 0.8, 0.5, 'sine', 36); }); break;
        case 'brecha': case 'tropeca': so('brecha', 0.2, (t) => { nota(520, t, 0.35, 0.12, 'triangle', 260); nota(390, t + 0.16, 0.3, 0.1, 'triangle', 200); }); break;
        case 'chefeCai': so('fim', 1, (t) => { sopro(t, 1, 0.6, 900, 0.4, 'lowpass', geral, 80); [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => nota(st(n), t + 0.35 + i * 0.12, 0.35, 0.13, 'sawtooth', st(n), geral, 2600)); }); break;
        case 'derrota': so('derrota', 1, (t) => [7, 5, 3, 2, 0, -5].forEach((n, i) => nota(st(n - 5), t + 0.2 + i * 0.16, 0.3, 0.13, 'sawtooth', st(n - 5), geral, 1500))); break;
      }
    },
  };
}
