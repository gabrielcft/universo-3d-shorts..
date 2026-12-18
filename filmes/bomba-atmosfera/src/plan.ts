// Plano do filme (sem React): momentos-chave, lista de planos e estado da história.
// Usado pelas cenas 3D, pela camada de texto e pelo roteiro de efeitos sonoros.
import { B, E, W, keys, clamp01 } from './timeline';

/** detonação da bomba e o teste Trinity (flashback) */
export const DET = () => W('imagine', 'detonada');
export const TRINITY = () => W('assustador', 'explodirem') + 0.35;

const sm = (x: number) => { const k = clamp01(x); return k * k * (3 - 2 * k); };
/** quanto o fogo já cobriu da atmosfera (ângulo em rad a partir do ponto da explosão; π = planeta inteiro) */
export const SPREAD = (t: number) => keys(t, [
  [W('titulo', 'fogo') - 0.2, 0], [E('titulo') + 0.3, 0.9],
  [E('titulo') + 0.35, 0], [B('parar') + 0.1, 0.05], [E('parar') + 0.6, 1.1],
  [B('fonte'), 1.4], [E('fonte'), Math.PI],
  [W('pessoas', 'impedir') - 0.1, 1.2], [E('abrigos'), 2.4], [W('perigo', 'perigo'), Math.PI],
  [B('unica'), Math.PI], [B('unica') + 0.05, 0.02], [B('interessante') + 0.05, Math.PI], [E('interessante') + 0.2, 0],
], sm);

/** momentos de impacto (tremor de câmera, clarão, boom) */
export const HITS = () => [
  DET(), W('diferente', 'diferente'), W('parar', 'parar'), W('perigo', 'perigo'),
  W('descontrolada', 'descontrolada'), W('unica', 'explosão'), W('descartada', 'descartada'), TRINITY(),
];

export const SHOTS = (): [string, number][] => [
  ['earth-title', 0],
  ['desert', B('imagine') - 0.1],
  ['detonate', DET() - 0.05],
  ['fireball-odd', B('diferente') - 0.1],
  ['mushroom', B('energia') - 0.1],
  ['heat-air', W('energia', 'aquecendo') - 0.1],
  ['bunker-sci', B('cientistas') - 0.1],
  ['sky-ignite', W('cientistas', 'reação') - 0.15],
  ['earth-spread', B('parar') - 0.1],
  ['heat-air2', B('calor') - 0.1],
  ['fusion', W('calor', 'reações') - 0.1],
  ['air-mix', W('calor', 'elementos') - 0.1],
  ['n2-close', W('calor', 'nitrogênio') - 0.15],
  ['scared-sci', B('medo') - 0.1],
  ['chain', W('medo', 'reações') - 0.1],
  ['atmo-source', B('fonte') - 0.1],
  ['sky-city', B('ceu') - 0.1],
  ['control-room', B('instrumentos') - 0.1],
  ['monitor', W('instrumentos', 'instrumentos') - 0.1],
  ['control-room2', W('instrumentos', 'entender') - 0.1],
  ['tv-news', B('noticias') - 0.1],
  ['phones', W('noticias', 'espalhar') - 0.15],
  ['houses', B('pessoas') - 0.1],
  ['war-room', W('pessoas', 'governos') - 0.1],
  ['war-earth', W('pessoas', 'impedir') - 0.1],
  ['fire-front', B('abrigos') - 0.1],
  ['mountains', W('abrigos', 'montanhas') - 0.1],
  ['ocean-fire', W('abrigos', 'oceanos') - 0.1],
  ['bunker-door', W('abrigos', 'abrigos') - 0.1],
  ['crowd-sky', W('abrigos', 'humanidade') - 0.2],
  ['earth-engulf', B('perigo') - 0.1],
  ['earth-burn', B('descontrolada') - 0.1],
  ['surface', B('superficie') - 0.1],
  ['life', B('vida') - 0.1],
  ['montage', B('onde') - 0.1],
  ['earth-ring', W('onde', 'ameaça') - 0.1],
  ['single', B('unica') - 0.1],
  ['rewind', B('interessante') - 0.1],
  ['archive', B('inventada') - 0.1],
  ['losalamos', B('manhattan') - 0.1],
  ['old-sci', W('manhattan', 'cientistas') - 0.1],
  ['chalk-earth', W('manhattan', 'possibilidade') - 0.1],
  ['chalk-eq', B('nitrogenio') - 0.1],
  ['chain-sepia', W('nitrogenio', 'autossustentáveis') - 0.2],
  ['calc', B('calculos') - 0.1],
  ['fizzle', B('cadeia') - 0.1],
  ['report', B('descartada') - 0.1],
  ['trinity-wait', B('assustador') - 0.1],
  ['trinity', W('assustador', 'explodirem') - 0.05],
  ['earth-fragile', W('assustador', 'destruir') - 0.1],
  ['earth-final', B('final') - 0.1],
];
let _shots: [string, number][] | null = null;
export function shotAt(t: number) {
  const cuts = (_shots ??= SHOTS());
  let cur = cuts[0];
  for (const c of cuts) if (t >= c[1]) cur = c;
  return { id: cur[0], t0: cur[1], local: t - cur[1] };
}
export const shotStart = (id: string) => (_shots ??= SHOTS()).find((s) => s[0] === id)![1];
export const shotEnd = (id: string) => { const s = (_shots ??= SHOTS()); const i = s.findIndex((x) => x[0] === id); return s[i + 1]?.[1] ?? 9999; };

/** planos "de dia" (menos bloom), em sépia (flashback 1942–1946) e no espaço */
export const DAY = ['houses', 'sky-city', 'phones', 'mountains', 'ocean-fire', 'crowd-sky', 'fire-front', 'tv-news', 'war-room', 'control-room', 'control-room2'];
export const SEPIA = ['archive', 'losalamos', 'old-sci', 'chalk-earth', 'chalk-eq', 'chain-sepia', 'calc', 'report', 'trinity-wait', 'trinity'];
export const SPACE = ['earth-title', 'earth-spread', 'atmo-source', 'earth-engulf', 'earth-burn', 'earth-ring', 'single', 'rewind', 'earth-fragile', 'earth-final', 'war-earth'];

export const MONTAGE = ['sky-city', 'ocean-fire', 'mountains', 'houses', 'surface', 'fire-front'];
export const MONTAGE_STEP = 0.5;
