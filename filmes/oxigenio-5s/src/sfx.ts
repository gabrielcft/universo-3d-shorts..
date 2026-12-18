// Roteiro de efeitos sonoros, sincronizado com os mesmos instantes que movem o vídeo.
// Gera uma lista {t, f, v, len?, fade?, rate?}: tools/sfx_cli.ts imprime em JSON e tools/mix.py mistura.
// f = arquivo em public/sfx (sem .wav) ou "@sine:freq" (tom gerado na mixagem).
import { B, E, W, VO_END } from './timeline';
import { GONE, BACK, SHOTS, MONTAGE_STEP } from './plan';

export type Cue = { t: number; f: string; v: number; len?: number; fade?: number; rate?: number };

export function cues(): Cue[] {
  const c: Cue[] = [];
  const add = (t: number, f: string, v = 0.5, o: Partial<Cue> = {}) => c.push({ t, f, v, ...o });
  /** ambiente em loop entre a e b (com fades) */
  const amb = (a: number, b: number, f: string, v: number, loop = 20) => {
    for (let s = a; s < b; s += loop - 0.5) add(s, f, v, { len: Math.min(loop, b - s + 0.4), fade: 0.4 });
  };
  const steps = (ts: number[], v = 0.35) => ts.forEach((t, i) => add(t, `tone-step-${Math.min(5, i + 1)}`, v));

  // ---- cortes: whoosh em cada troca de plano (alternando) ----
  const shots = SHOTS();
  shots.forEach(([id, t], i) => {
    if (i === 0) return;
    const w = ['whoosh-fast-medium', 'whoosh-medium-medium', 'whoosh-fast-hard', 'whoosh-medium-hard'][i % 4];
    add(t - 0.12, w, 0.3);
    if (id === 'montage') {
      const next = shots[i + 1][1];
      for (let s = t + MONTAGE_STEP, k = 0; s < next - 0.1; s += MONTAGE_STEP, k++) { add(s - 0.08, k % 2 ? 'whoosh-fast-hard' : 'digital-glitch-clear', 0.28); }
    }
  });
  const shotT = (id: string) => shots.find((s) => s[0] === id)![1];
  const next = (id: string) => { const i = shots.findIndex((s) => s[0] === id); return shots[i + 1]?.[1] ?? VO_END + 3; };

  // ---- abertura ----
  add(0.05, 'whoosh-slow-hard', 0.45);
  add(W('titulo', 'cinco') - 2.15, 'riser-2s-strong', 0.35);
  add(W('titulo', 'cinco') - 0.05, 'cinematic-drum-big', 0.6);
  add(W('titulo', 'desaparecesse'), 'digital-glitch-clear', 0.4);

  // ---- cidade e o sumiço do O2 ----
  amb(shotT('city-walk'), shotT('air') + 0.3, 'city', 0.45);
  add(shotT('city-walk') + 0.9, 'horn', 0.18);
  add(shotT('air') + 0.3, 'data-chart-reveal', 0.4);
  add(GONE() - 0.85, 'reverse-whoosh-medium-strong', 0.5);
  add(GONE(), 'boom-hit-strong', 0.6);
  add(GONE() + 0.05, 'digital-power-down', 0.4);
  for (let k = 0; k < 7; k++) add(GONE() + 0.08 + k * 0.11, k % 2 ? 'pop-small-in' : 'pop-medium-out', 0.25);
  add(GONE() + 0.1, 'data-decrease-short', 0.4);
  add(GONE() + 0.3, 'time-clock-fast', 0.22, { len: 2.4, fade: 0.5 });

  // ---- pessoa respirando ----
  amb(shotT('breath'), shotT('earth-people'), 'city', 0.25);
  add(W('respirando', 'perceber') - 0.05, 'gasp', 0.7);
  add(W('respirando', 'perceber') - 0.02, 'pop-large-in', 0.5);
  add(W('respirando', 'perceber'), 'notification-error-clear', 0.35);
  add(W('respirando', 'não') - 0.1, 'digital-denied', 0.35);
  // humanidade: contador
  add(B('suficientes') + 0.25, 'data-countup-medium', 0.5);
  add(B('suficientes') + 1.55, 'data-number-land', 0.6);
  add(W('suficientes', 'destruir') - 0.1, 'impact-heavy-hard', 0.6);
  add(W('suficientes', 'destruir'), 'digital-breach', 0.3);
  // ninguém morre na hora
  amb(shotT('crowd'), shotT('blood'), 'crowd', 0.4);
  add(W('ninguem', 'ninguém') - 0.1, 'notification-success-chime', 0.45);
  // sangue
  amb(shotT('blood'), shotT('earth-pressure'), 'heart', 0.55, 3.4);
  steps([W('reserva', 'sangue') - 0.1, W('reserva', 'tecidos') - 0.1, W('reserva', 'tecidos') + 0.4]);
  // pressão
  add(B('pressao'), 'data-chart-reveal', 0.4);
  add(W('pressao', 'cairia') - 0.2, 'data-decrease-long', 0.55);
  add(W('pressao', 'cairia') - 0.1, 'fall-air', 0.45);
  add(W('pressao', 'drasticamente') + 0.6, 'data-number-land', 0.5);
  add(W('pressao', 'aproximadamente') - 0.2, 'pop-medium-in', 0.35);
  // ouvidos: zumbido + alerta
  amb(shotT('ears'), shotT('birds'), 'city', 0.2);
  add(W('ouvidos', 'desconforto') - 0.3, '@sine:3800', 0.05, { len: 3.0, fade: 0.8 });
  add(W('ouvidos', 'desconforto') - 0.1, 'notification-alert-clear', 0.4);
  // pássaros
  amb(shotT('birds'), shotT('zoomout'), 'wind', 0.4, 12);
  add(W('ouvidos', 'animais') - 0.15, 'pop-medium-in', 0.4);
  add(shotT('birds') + 0.6, 'air-pass', 0.35);
  // apenas o começo
  add(shotT('zoomout') - 1.2, 'riser-2s-strong', 0.3);
  add(W('comeco', 'começo'), 'cinematic-metal-big', 0.55);
  add(W('comeco', 'começo'), 'bass-sub-drop-medium', 0.6);

  // ---- chamas ----
  amb(shotT('flame-globe'), shotT('candle-out') + 0.5, 'fire-large', 0.35, 12);
  add(shotT('flame-globe') + 0.2, 'fire-whoosh', 0.5);
  add(B('fogoes') - 0.05, 'data-chart-reveal', 0.35);
  add(shotT('stove') + 0.05, 'stove', 0.8);
  add(shotT('candle') + 0.05, 'match', 0.6);
  add(shotT('forest') + 0.05, 'fire-whoosh', 0.7);
  add(W('fogoes', 'explosões') + 0.05, 'cinematic-drum-massive', 0.65);
  add(W('fogoes', 'explosões') + 0.05, 'boom-drop-strong', 0.55);
  steps([W('fogoes', 'Fogões') - 0.1, W('fogoes', 'velas') - 0.1, W('fogoes', 'incêndios') - 0.1, W('fogoes', 'explosões') - 0.1], 0.3);
  add(W('fogoes', 'oxidante') - 0.3, 'shimmer-medium-soft', 0.3);
  // apaga
  add(W('fogo', 'conseguiria') - 0.3, 'fall-air', 0.5);
  add(W('fogo', 'queimando'), 'appear-poof', 0.6);
  for (let k = 0; k < 4; k++) add(W('fogo', 'conseguiria') + k * 0.18, 'notification-failure-pluck', 0.25);
  amb(shotT('forest-out'), shotT('globe-out'), 'fire-large', 0.45, 12);
  add(W('milhoes', 'instantes') - 0.6, 'appear-dissolve', 0.5);
  add(W('milhoes', 'milhões') - 0.15, 'data-decrease-medium', 0.45);
  add(W('milhoes', 'milhões') - 0.1, 'impact-deep-hard', 0.55);

  // ---- carros ----
  amb(shotT('street-cars'), shotT('engine'), 'city', 0.45);
  add(shotT('street-cars') + 0.1, 'car-pass', 0.6);
  add(W('motores', 'falhar') - 0.4, 'sputter', 0.7);
  add(W('motores', 'falhar') - 0.1, 'digital-power-down', 0.45);
  add(W('motores', 'falhar') - 0.1, 'digital-denied', 0.4);
  add(W('motores', 'porque') - 0.05, 'data-chart-reveal', 0.35);
  add(W('motores', 'oxigênio'), 'sputter', 0.5, { len: 1.6, fade: 0.5 });
  add(W('motores', 'combustível'), 'notification-error-clear', 0.45);
  // céu
  amb(shotT('look-up'), shotT('flights'), 'wind', 0.3, 12);
  add(shotT('look-up') + 0.6, 'air-pass', 0.55);
  add(W('avioes', 'milhares') - 0.15, 'data-countup-long', 0.5);
  add(W('avioes', 'milhares') + 1.5, 'data-number-land', 0.55);
  add(W('avioes', 'voando') + 0.3, 'notification-alert-soft', 0.4);

  // ---- aviões ----
  amb(shotT('plane'), shotT('cockpit'), 'wind', 0.45, 12);
  add(B('potencia') - 0.05, 'data-chart-reveal', 0.35);
  add(W('potencia', 'perderiam') - 0.2, 'digital-power-down', 0.55);
  add(W('potencia', 'perderiam') - 0.1, 'faller-2s-strong', 0.4);
  add(W('cairiam', 'não') - 0.1, 'notification-success-chime', 0.45);
  steps([W('pilotos', 'velocidade') - 0.1, W('pilotos', 'sustentação') - 0.1, W('pilotos', 'pilotos') - 0.1]);
  add(shotT('plane-lift') + 0.3, 'data-bar-grow', 0.5);
  add(shotT('plane-lift') + 0.45, 'data-bar-grow', 0.45);
  for (let k = 0; k < 3; k++) add(shotT('cockpit') + 0.05 + k * 1.0, 'digital-breach', 0.35);

  // ---- oceanos ----
  amb(shotT('ocean-surface'), shotT('ocean-surface') + 2.0, 'waves', 0.55);
  add(shotT('ocean-surface') + 1.85, 'splash', 0.7);
  amb(shotT('ocean-surface') + 2.0, shotT('air-empty'), 'underwater', 0.5);
  for (let s = shotT('ocean'); s < shotT('air-empty') - 0.5; s += 1.3) add(s + 0.3, 'bubbles', 0.3);
  add(W('peixes', 'dissolvido') - 0.2, 'data-chart-reveal', 0.35);
  add(W('sofreriam', 'desaparecesse') - 0.1, 'digital-signal-drop', 0.5);
  amb(W('sofreriam', 'sofreriam') - 0.5, shotT('air-empty'), 'heart', 0.4, 3.4);

  // ---- processos ----
  add(B('processos') - 0.05, 'data-chart-reveal', 0.35);
  add(B('processos') + 0.2, 'digital-process-subtle', 0.35);
  steps([0, 1, 2, 3].map((i) => B('processos') - 0.05 + 0.5 + i * 0.6));

  // ---- volta ----
  add(shotT('countdown') + 0.1, 'time-clock-fast', 0.45, { len: BACK() - shotT('countdown') - 0.4, fade: 0.2 });
  add(BACK() - 2.3, 'riser-2s-strong', 0.4);
  add(BACK() - 0.35, 'time-timer', 0.55);
  add(BACK(), 'boom-hit-strong', 0.55);
  add(BACK(), 'shimmer-long-bright', 0.5);
  add(BACK() + 0.05, 'appear-materialise', 0.45);
  add(BACK() + 0.1, 'sting-bright-long', 0.4);
  add(W('normal', 'pessoas') - 0.2, 'pant', 0.35, { len: 2.2, fade: 0.6 });
  [W('normal', 'respirar'), W('normal', 'motores'), W('normal', 'chamas')].forEach((t, i) => add(t - 0.1, ['notification-success-soft', 'notification-success-pluck', 'notification-success-sparkle'][i], 0.4));
  amb(shotT('street-restart'), shotT('candle-relight'), 'city', 0.35);
  add(W('normal', 'motores') - 0.1, 'car-start', 0.65);
  add(W('normal', 'chamas') - 0.25, 'match', 0.7);
  add(W('normal', 'reacender') - 0.1, 'fire-whoosh', 0.4);

  // ---- depois ----
  add(W('magica', 'problemas'), 'digital-glitch-clear', 0.5);
  add(W('magica', 'problemas'), 'notification-failure-thud', 0.5);
  amb(shotT('crash'), shotT('forest-smoke'), 'city', 0.3);
  add(shotT('crash') + 0.4, 'horn', 0.3);
  [W('acidentes', 'acidentes'), W('acidentes', 'incêndios'), W('acidentes', 'transporte')].forEach((t) => add(t - 0.1, 'notification-error-soft', 0.4));
  add(W('acidentes', 'acidentes') - 0.05, 'impact-deep-hard', 0.4);
  amb(shotT('forest-smoke'), shotT('earth-alert'), 'wind', 0.4, 12);
  for (let k = 0; k < 10; k++) add(W('acidentes', 'falhas') - 0.3 + k * 0.16, 'digital-blip-clear', 0.18);
  add(W('acidentes', 'falhas') - 0.2, 'digital-breach', 0.3);

  // ---- detalhe e final ----
  add(B('detalhe') + 1.1, 'time-stopwatch', 0.45);
  add(B('detalhe') + 1.3, 'time-clock', 0.35, { len: 3.0, fade: 0.3 });
  add(W('detalhe', 'cinco') - 0.15, 'cinematic-drum-big', 0.5);
  add(W('detalhe', 'suficientes') - 0.2, 'pop-medium-in', 0.35);
  add(B('final') - 0.1, 'sting-bold-short', 0.5);
  add(VO_END + 0.15, 'sting-tech-short', 0.45);
  add(E('final') + 0.2, 'pop-large-in', 0.4);
  return c.sort((a, b) => a.t - b.t);
}
