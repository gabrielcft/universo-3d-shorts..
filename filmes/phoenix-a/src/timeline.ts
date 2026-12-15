// Linha do tempo guiada pela narração (src/timeline.json, gerado por tools/timeline.py).
import data from './timeline.json';

export const FPS = 30;
export type Word = { w: string; s: number; e: number };
export type Line = { id: string; start: number; end: number; words: Word[] };
export const LINES: Line[] = data.lines;
export const VO_END = data.duration;
export const TAIL = 3.2; // segundos depois da última fala (cartão final)
export const TOTAL = Math.ceil((VO_END + TAIL) * FPS);

const byId: Record<string, Line> = {};
LINES.forEach((l) => (byId[l.id] = l));
const get = (id: string) => {
  const l = byId[id];
  if (!l) throw new Error(`frase "${id}" não existe`);
  return l;
};
const norm = (w: string) => w.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');

/** início da frase (s) */
export const B = (id: string) => get(id).start;
/** fim da frase (s) */
export const E = (id: string) => get(id).end;
/** instante em que a palavra é dita (s) */
export const W = (id: string, word: string, nth = 0) => {
  const k = norm(word);
  const hits = get(id).words.filter((w) => norm(w.w).startsWith(k));
  return (hits[nth] || hits[0] || get(id).words[0]).s;
};

// ---- utilitários de animação ----
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
export const ease = {
  inOut: (x: number) => { const k = clamp01(x); return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
  out: (x: number) => 1 - Math.pow(1 - clamp01(x), 3),
  in: (x: number) => Math.pow(clamp01(x), 3),
  outBack: (x: number) => { const k = clamp01(x); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  outExpo: (x: number) => { const k = clamp01(x); return k === 1 ? 1 : 1 - Math.pow(2, -10 * k); },
};
/** progresso 0..1 (com easing) entre os instantes a e b */
export const phase = (t: number, a: number, b: number, fn = ease.inOut) => fn((t - a) / Math.max(1e-3, b - a));
/** aparece em a, some em b (fades curtos) */
export const window = (t: number, a: number, b: number, fin = 0.35, fout = 0.3) =>
  Math.min(clamp01((t - a) / fin), clamp01((b - t) / fout));
/** keyframes [[t, v], ...] com suavização entre os pares (tempos forçados a crescer) */
export const keys = (t: number, k: [number, number][], fn = ease.inOut) => {
  const kk = k.map(([a, v]) => [a, v] as [number, number]);
  for (let i = 1; i < kk.length; i++) kk[i][0] = Math.max(kk[i][0], kk[i - 1][0] + 0.05);
  if (t <= kk[0][0]) return kk[0][1];
  for (let i = 0; i < kk.length - 1; i++) {
    const [t0, v0] = kk[i], [t1, v1] = kk[i + 1];
    if (t <= t1) return lerp(v0, v1, fn((t - t0) / (t1 - t0)));
  }
  return kk[kk.length - 1][1];
};
/** pseudo-aleatório com semente */
export const rng = (seed = 1) => {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

// ---- atos do filme ----
export const ACTS = () => ({
  monstro: [0, B('onde') - 0.15],
  onde: [B('onde') - 0.15, B('massa') - 0.15],
  massa: [B('massa') - 0.15, B('curioso') - 0.15],
  estrelas: [B('curioso') - 0.15, B('jatos') - 0.15],
  poder: [B('jatos') - 0.15, B('detalhe') - 0.15],
  misterio: [B('detalhe') - 0.15, VO_END + TAIL],
});
