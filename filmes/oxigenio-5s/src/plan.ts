// Plano do filme (sem React): momentos-chave, lista de planos e estado da história.
// Usado pelas cenas 3D, pela camada de texto e pelo roteiro de efeitos sonoros.
import { B, E, W, keys, phase, clamp01, ease } from './timeline';

/** instante em que o oxigênio some e em que volta */
export const GONE = () => W('imagine', 'desaparecesse');
export const BACK = () => W('retorna', 'retornaria');
const lin = (x: number) => clamp01(x);
/** oxigênio na atmosfera (1 = normal, 0 = sumiu) */
export const O2 = (t: number) => (t < BACK() ? 1 - phase(t, GONE() - 0.1, GONE() + 0.9, lin) : phase(t, BACK() - 0.1, BACK() + 1.1, lin));
/** "relógio da história": quantos dos 5 segundos já se passaram */
export const STORY = (t: number) => keys(t, [[GONE(), 0], [B('ninguem'), 0.2], [B('chamas'), 1], [B('ceu'), 2], [B('oceanos'), 3], [B('retorna'), 4.6], [BACK(), 5]], (x) => x);

/** momentos de impacto (tremor de câmera, clarão, boom) */
export const HITS = () => [GONE(), BACK(), W('fogoes', 'explosões') + 0.05, W('comeco', 'começo'), W('magica', 'problemas'), W('suficientes', 'destruir')];
/** carros: 1 = andando, 0 = parados (motores falham e depois voltam) */
export const CARS_OK = (t: number) => (t < W('motores', 'falhar') - 0.3 ? 1 : t < W('normal', 'motores') ? 1 - phase(t, W('motores', 'falhar') - 0.3, W('motores', 'falhar') + 1.6, ease.out) : phase(t, W('normal', 'motores'), W('normal', 'funcionar') + 0.6));
export const carDist = (t: number) => { let d = 0; for (let s = 0; s < t; s += 0.05) d += CARS_OK(s) * 0.05; return d * 13; };

export const SHOTS = (): [string, number][] => [
  ['earth-title', 0],
  ['city-walk', B('imagine') - 0.1],
  ['air', W('imagine', 'todo') - 0.15],
  ['breath', B('respirando') - 0.1],
  ['earth-people', B('suficientes') - 0.1],
  ['crowd', B('ninguem') - 0.1],
  ['blood', B('reserva') - 0.1],
  ['earth-pressure', B('pressao') - 0.1],
  ['ears', B('ouvidos') - 0.1],
  ['birds', W('ouvidos', 'animais') - 0.25],
  ['zoomout', B('comeco') - 0.1],
  ['flame-globe', B('chamas') - 0.1],
  ['stove', W('fogoes', 'fogões') - 0.15],
  ['candle', W('fogoes', 'velas') - 0.12],
  ['forest', W('fogoes', 'incêndios') - 0.12],
  ['explosion', W('fogoes', 'explosões') - 0.15],
  ['candle-o2', W('fogoes', 'perderiam') - 0.15],
  ['candle-out', B('fogo') - 0.1],
  ['forest-out', B('milhoes') - 0.1],
  ['globe-out', W('milhoes', 'milhões') - 0.1],
  ['street-cars', B('motores') - 0.1],
  ['engine', W('motores', 'porque') - 0.1],
  ['look-up', B('ceu') - 0.1],
  ['flights', B('avioes') - 0.1],
  ['plane', B('potencia') - 0.1],
  ['plane-glide', B('cairiam') - 0.1],
  ['plane-lift', B('pilotos') - 0.1],
  ['cockpit', W('pilotos', 'pilotos') - 0.4],
  ['ocean-surface', B('oceanos') - 0.1],
  ['ocean', B('peixes') - 0.1],
  ['dissolved', W('peixes', 'dissolvido') - 0.3],
  ['ocean-suffer', B('sofreriam') - 0.1],
  ['air-empty', B('processos') - 0.1],
  ['countdown', B('retorna') - 0.1],
  ['air-return', BACK() - 0.05],
  ['breath-relief', B('normal') - 0.1],
  ['street-restart', W('normal', 'motores') - 0.15],
  ['candle-relight', W('normal', 'chamas') - 0.3],
  ['crash', B('magica') - 0.1],
  ['forest-smoke', W('acidentes', 'incêndios') - 0.1],
  ['earth-alert', W('acidentes', 'falhas') - 0.1],
  ['stopwatch', B('detalhe') - 0.1],
  ['montage', W('detalhe', 'interromper') - 0.1],
  ['earth-final', B('final') - 0.1],
];
let _shots: [string, number][] | null = null;
export function shotAt(t: number) {
  const cuts = (_shots ??= SHOTS());
  let cur = cuts[0];
  for (const c of cuts) if (t >= c[1]) cur = c;
  return { id: cur[0], t0: cur[1], local: t - cur[1] };
}
/** planos "de dia" (pedem menos bloom) */
export const DAY = ['city-walk', 'look-up', 'breath', 'crowd', 'ears', 'birds', 'stove', 'street-cars', 'engine', 'plane', 'plane-glide', 'plane-lift', 'cockpit', 'ocean-surface', 'breath-relief', 'street-restart', 'crash', 'stopwatch', 'montage', 'countdown'];

export const MONTAGE = ['city-walk', 'stove', 'plane-lift', 'ocean', 'cockpit', 'street-cars', 'crowd', 'forest'];
export const MONTAGE_STEP = 0.55;

