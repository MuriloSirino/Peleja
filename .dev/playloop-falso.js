// SDK de mentira, só para testes. O Playloop de verdade fornece o arquivo dele.
(() => {
  /** @type {any} */ const ouvintes = { pause: [], resume: [], mute: [] };
  let n = 0; const espera = new Map();
  const falar = (tipo, dado) => parent.postMessage({ peleja: 1, tipo, dado }, '*');
  const pedir = (tipo, dado) => new Promise((ok, erro) => { const id = ++n; espera.set(id, { ok, erro }); parent.postMessage({ peleja: 1, tipo, dado, id }, '*'); });
  addEventListener('message', (e) => {
    const m = e.data; if (!m || m.moldura !== 1) return;
    if (m.id) { const p = espera.get(m.id); espera.delete(m.id); if (p) m.erro ? p.erro(new Error(m.erro)) : p.ok(m.dado); return; }
    if (m.tipo === 'mute') ouvintes.mute.forEach((f) => f(m.dado)); else (ouvintes[m.tipo] || []).forEach((f) => f());
  });
  window.Playloop = {
    ready: () => falar('ready'), start: () => falar('start'), score: (v) => falar('score', v), complete: () => falar('complete'),
    save: (d) => { const s = JSON.stringify(d); if (s.length > 100 * 1024) return Promise.reject(new Error('passou de 100 KB')); return pedir('save', s); },
    load: () => pedir('load').then((s) => (s ? JSON.parse(s) : null)),
    onPause: (f) => { ouvintes.pause.push(f); falar('ouve', 'pause'); }, onResume: (f) => ouvintes.resume.push(f), onMuteChange: (f) => ouvintes.mute.push(f),
  };
})();
