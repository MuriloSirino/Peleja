// @ts-check
// Sorteio por semente: a mesma semente dá sempre a mesma partida.

/** @param {number} semente */
export function criarSorteio(semente) {
  let s = semente >>> 0;
  const r = {
    /** número de 0 a 1 */
    n() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    /** @param {number} a @param {number} b */
    entre(a, b) { return a + (b - a) * r.n(); },
    /** @param {number} n inteiro de 0 a n-1 */
    ate(n) { return Math.floor(r.n() * n); },
    /** @template T @param {T[]} l @returns {T} */
    um(l) { return l[r.ate(l.length)]; },
    /** @template T @param {T[]} l @returns {T[]} */
    embaralhar(l) {
      const c = l.slice();
      for (let i = c.length - 1; i > 0; i--) {
        const j = r.ate(i + 1);
        [c[i], c[j]] = [c[j], c[i]];
      }
      return c;
    },
  };
  return r;
}

/** Junta números em uma semente nova. @param {...number} ns */
export function misturar(...ns) {
  let h = 2166136261;
  for (const n of ns) {
    h = Math.imul(h ^ (n >>> 0), 16777619);
    h ^= h >>> 13;
    h = Math.imul(h, 1540483477);
    h ^= h >>> 15;
  }
  return h >>> 0;
}
