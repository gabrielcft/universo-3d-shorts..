// Roteiro de efeitos sonoros, sincronizado com os mesmos instantes que movem o vídeo.
// Gera uma lista {t, f, v, len?, fade?, rate?}: tools/sfx_cli.ts imprime em JSON e tools/mix.py mistura.
// f = arquivo em public/sfx (sem .wav) ou "@sine:freq" (tom gerado na mixagem).
import { B, E, W, VO_END } from './timeline';
import { DET, TRINITY, SHOTS, MONTAGE_STEP } from './plan';

export type Cue = { t: number; f: string; v: number; len?: number; fade?: number; rate?: number };

export function cues(): Cue[] {
  const c: Cue[] = [];
  const add = (t: number, f: string, v = 0.5, o: Partial<Cue> = {}) => c.push({ t, f, v, ...o });
  const amb = (a: number, b: number, f: string, v: number, loop = 20) => {
    for (let s = a; s < b; s += loop - 0.5) add(s, f, v, { len: Math.min(loop, b - s + 0.4), fade: 0.4 });
  };
  const steps = (ts: number[], v = 0.35) => ts.forEach((t, i) => add(t, `tone-step-${Math.min(5, i + 1)}`, v));
  const shots = SHOTS();
  const S = (id: string) => shots.find((s) => s[0] === id)![1];
  const N = (id: string) => { const i = shots.findIndex((s) => s[0] === id); return shots[i + 1]?.[1] ?? VO_END + 3; };
  const SEP = ['archive', 'losalamos', 'old-sci', 'chalk-earth', 'chalk-eq', 'chain-sepia', 'calc', 'report', 'trinity-wait', 'trinity'];

  // ---- cortes ----
  shots.forEach(([id, t], i) => {
    if (i === 0) return;
    if (['detonate', 'trinity'].includes(id)) return;
    const w = ['whoosh-fast-medium', 'whoosh-medium-medium', 'whoosh-fast-hard', 'whoosh-medium-hard'][i % 4];
    add(t - 0.12, w, SEP.includes(id) ? 0.2 : 0.3);
    if (id === 'montage') for (let s = t + MONTAGE_STEP, k = 0; s < N('montage') - 0.1; s += MONTAGE_STEP, k++) add(s - 0.08, k % 2 ? 'whoosh-fast-hard' : 'digital-glitch-clear', 0.28);
  });

  // ---- abertura ----
  add(0.05, 'whoosh-slow-hard', 0.45);
  add(0.3, 'bass-rumble-long', 0.4);
  add(W('titulo', 'fogo') - 1.9, 'riser-2s-strong', 0.35);
  add(W('titulo', 'fogo') - 0.05, 'cinematic-drum-big', 0.6);
  add(W('titulo', 'fogo'), 'fire-whoosh', 0.55);
  add(W('titulo', 'fogo') + 0.1, 'fire-roar', 0.4);

  // ---- deserto, contagem e detonação ----
  amb(S('desert'), DET(), 'wind', 0.3, 12);
  for (let s = DET() - 0.8333; s > S('desert'); s -= 0.8333) add(s, 'beep', 0.22);
  add(DET() - 2.1, 'riser-2s-strong', 0.4);
  add(DET() - 0.35, 'reverse-whoosh-short-strong', 0.4);
  add(DET(), 'nuke-huge', 0.95);
  add(DET(), 'boom-drop-strong', 0.7);
  add(DET() + 0.02, 'cinematic-drum-massive', 0.6);
  add(DET() + 0.4, 'nuke-blast', 0.7);
  add(DET() + 0.5, 'thunder', 0.55);
  add(DET() + 0.3, 'bass-rumble-long', 0.6);
  amb(DET() + 2, S('heat-air'), 'fire-large', 0.3, 12);
  add(W('diferente', 'diferente') - 0.1, 'digital-glitch-clear', 0.45);
  add(W('diferente', 'diferente'), 'impact-deep-hard', 0.55);
  add(W('diferente', 'diferente') + 0.1, 'fire-roar', 0.45);
  add(S('mushroom') + 0.1, 'thunder', 0.5);
  add(S('mushroom') + 0.2, 'wind-strong', 0.3, { len: 3, fade: 0.8 });
  // termômetro
  add(S('heat-air') + 0.15, 'data-chart-reveal', 0.4);
  add(S('heat-air') + 0.3, 'data-countup-long', 0.55);
  add(S('heat-air') + 0.3, 'riser-4s-strong', 0.3);
  add(N('heat-air') - 0.5, 'data-number-land', 0.6);
  // cientistas
  amb(S('bunker-sci'), S('sky-ignite'), 'electric-hum', 0.0);
  add(S('bunker-sci') + 0.2, 'geiger', 0.35, { len: 3, fade: 0.4 });
  add(W('cientistas', 'assustador') - 0.1, 'gasp', 0.55);
  add(W('cientistas', 'assustador') - 0.05, 'sting-bold-short', 0.45);
  // removido a pedido:   add(W('cientistas', 'reação') - 0.1, 'klaxon', 0.4);
  add(S('sky-ignite') + 0.1, 'fire-roar', 0.55);
  add(S('sky-ignite') + 0.3, 'fire-large', 0.45, { len: 3, fade: 0.6 });
  // e se não parar?
  add(B('parar') - 0.3, 'reverse-whoosh-medium-strong', 0.45);
  add(W('parar', 'parar'), 'boom-hit-strong', 0.65);
  add(W('parar', 'parar'), 'fire-whoosh', 0.55);
  add(W('parar', 'parar') + 0.2, 'bass-sub-drop-medium', 0.55);

  // ---- a reação começa ----
  add(S('heat-air2') + 0.1, 'fire-large', 0.35, { len: 2.5, fade: 0.5 });
  add(S('heat-air2') + 0.05, 'pop-medium-in', 0.4);
  const tf = S('fusion') + 1.0;
  add(tf - 0.9, 'riser-2s-strong', 0.25, { len: 1.0, fade: 0.2 });
  add(tf, 'impact-heavy-hard', 0.6);
  add(tf, 'shimmer-medium-bright', 0.45);
  add(tf + 0.02, 'boom-hit-strong', 0.45);
  add(S('air-mix') + 0.1, 'data-chart-reveal', 0.4);
  [0, 1, 2].forEach((i) => add(S('air-mix') + 0.15 + i * 0.25, 'data-bar-grow', 0.4));
  add(S('air-mix') + 1.05, 'data-number-land', 0.45);
  add(W('calor', 'nitrogênio') - 0.1, 'pop-large-in', 0.5);
  add(W('calor', 'nitrogênio') + 0.2, 'appear-materialise', 0.35);
  add(S('scared-sci') + 0.2, 'heart', 0.5, { len: 3, fade: 0.4 });
  add(B('medo') + 0.1, 'sting-bold-short', 0.4);
  // reação em cadeia: blips cada vez mais rápidos
  const t0 = S('chain') + 0.35;
  for (let k = 0; k < 34; k++) { const tt = t0 + Math.log(1 + k * 0.9) / 1.0; if (tt < N('chain') - 0.1) add(tt, k % 3 ? 'pop-small-in' : 'digital-blip-clear', 0.22 + Math.min(0.15, k * 0.005)); }
  add(t0, 'impact-deep-hard', 0.4);
  add(t0 + 0.3, 'data-countup-long', 0.4);
  add(t0 + 0.5, 'riser-4s-strong', 0.4);
  add(N('chain') - 0.6, 'fire-whoosh', 0.5);
  // fonte de energia
  add(S('atmo-source') + 0.2, 'data-progress-long', 0.5);
  add(S('atmo-source') + 0.2, 'fire-large', 0.4, { len: 4, fade: 0.8 });
  add(W('fonte', 'energia') + 0.2, 'cinematic-metal-big', 0.55);
  add(W('fonte', 'energia') + 0.25, 'notification-alert-clear', 0.4);
  // céu ameaça
  amb(S('sky-city'), N('sky-city'), 'city', 0.35);
  add(S('sky-city') + 0.2, 'wind-strong', 0.35, { len: 3, fade: 0.6 });
  add(B('ceu') + 0.6, 'crowd-panic', 0.35, { len: 2.5, fade: 0.6 });
  add(W('ceu', 'ameaça') - 0.1, 'impact-heavy-hard', 0.5);

  // ---- o mundo percebe ----
  amb(S('control-room'), S('tv-news'), 'geiger', 0.18, 1.9);
  for (let s = S('control-room') + 0.4; s < S('tv-news') - 0.3; s += 0.55) add(s, 'beep', 0.12);
  add(S('control-room') + 0.2, 'keyboard-typing-quick-medium', 0.3);
  add(S('monitor') + 0.1, 'digital-scan-clear', 0.4);
  add(S('monitor') + 0.5, 'data-progress-short', 0.4);
  // removido a pedido:   add(S('monitor') + 1.6, 'klaxon', 0.4);
  // removido a pedido:   add(S('control-room2') + 0.1, 'siren', 0.25, { len: 3, fade: 0.6 });
  // notícias
  add(S('tv-news') + 0.05, 'digital-static', 0.35);
  add(S('tv-news') + 0.2, 'sting-tech-short', 0.45);
  add(S('tv-news') + 0.3, 'digital-radio', 0.25, { len: 1.8, fade: 0.4 });
  [0, 1, 2].forEach((i) => { add(W('noticias', 'espalhar') + 0.05 + i * 0.4, 'notification-alert-soft', 0.45); add(W('noticias', 'espalhar') + 0.08 + i * 0.4, 'phone-vibrate-hand', 0.35); });
  // casas
  amb(S('houses'), S('war-room'), 'crowd-panic', 0.35);
  add(S('houses') + 0.15, 'mechanical-latch-light', 0.4);
  add(S('houses') + 0.25, 'props-doorbell', 0.0);
  // removido a pedido:   add(S('houses') + 0.4, 'siren-pass', 0.35);
  add(W('pessoas', 'olham') - 0.1, 'gasp', 0.4);
  // governo
  add(S('war-room') + 0.1, 'digital-power-up', 0.4);
  // removido a pedido:   add(S('war-room') + 0.2, 'klaxon', 0.3);
  add(S('war-earth') + 0.05, 'digital-scan-clear', 0.45);
  add(S('war-earth') + 0.3, 'data-countup-medium', 0.45);
  // sem refúgio
  amb(S('fire-front'), S('bunker-door'), 'fire-large', 0.45, 12);
  add(S('fire-front') + 0.1, 'fire-roar', 0.55);
  add(S('fire-front'), 'wind-strong', 0.4, { len: 3.5, fade: 0.6 });
  ['montanhas', 'oceanos', 'abrigos'].forEach((w) => { add(W('abrigos', w) - 0.1, 'pop-medium-in', 0.35); add(W('abrigos', w) + 0.35, 'digital-denied', 0.4); });
  add(S('ocean-fire') + 0.1, 'waves', 0.4, { len: 2, fade: 0.5 });
  add(S('bunker-door') + 0.3, 'mechanical-lock-heavy', 0.6);
  add(S('bunker-door') + 1.3, 'door-heavy', 0.8);
  add(S('bunker-door') + 1.35, 'impact-deep-hard', 0.45);
  add(S('crowd-sky') + 0.1, 'crowd-panic', 0.4, { len: 2.5, fade: 0.6 });
  // removido a pedido:   add(S('crowd-sky') + 0.2, 'siren', 0.3, { len: 3, fade: 0.8 });
  add(W('perigo', 'perigo') - 0.1, 'cinematic-drum-massive', 0.65);
  add(W('perigo', 'perigo'), 'boom-drop-strong', 0.5);
  // removido a pedido:   add(W('perigo', 'perigo') + 0.1, 'klaxon', 0.4);

  // ---- catástrofe global ----
  amb(S('earth-burn'), S('surface'), 'fire-large', 0.45, 12);
  add(S('earth-burn') + 0.2, 'bass-rumble-long', 0.55);
  add(W('descontrolada', 'descontrolada') - 0.1, 'digital-glitch-clear', 0.5);
  add(W('descontrolada', 'descontrolada'), 'nuke-blast', 0.6);
  add(W('descontrolada', 'descontrolada'), 'impact-heavy-hard', 0.55);
  amb(S('surface'), S('life'), 'wind-strong', 0.45);
  add(S('surface') + 0.3, 'fire-camp', 0.35, { len: 3, fade: 0.6 });
  add(S('life') + 0.1, 'wind', 0.3, { len: 1, fade: 0.3 });
  add(S('life') + 0.9, 'fire-whoosh', 0.6);
  add(S('life') + 1.0, 'fire-roar', 0.5);
  add(S('life') + 1.2, 'data-decrease-long', 0.45);
  add(S('earth-ring') + 0.05, 'fire-roar', 0.45);
  add(S('earth-ring') + 0.1, 'whoosh-slow-hard', 0.45);
  // única explosão
  add(S('single') + 0.1, 'reverse-whoosh-long-strong', 0.4);
  add(W('unica', 'explosão'), 'nuke-huge', 0.7);
  add(W('unica', 'única') - 0.1, 'sting-bold-short', 0.4);

  // ---- a revelação ----
  add(S('rewind'), 'rewind', 0.6, { len: N('rewind') - S('rewind'), fade: 0.3 });
  add(S('rewind') + 0.05, 'digital-signal-drop', 0.4);
  add(B('interessante') + 0.1, 'pop-large-in', 0.4);
  amb(S('archive'), S('chain-sepia'), 'vinyl', 0.5, 12);
  add(S('archive') + 0.3, 'props-page-turn', 0.5);
  add(W('inventada', 'inventada') - 0.05, 'stamp', 0.85);
  add(W('inventada', 'inventada') - 0.03, 'impact-heavy-hard', 0.4);
  add(B('manhattan') + 0.1, 'typewriter', 0.55, { len: 1.8, fade: 0.2 });
  add(S('losalamos') + 0.4, 'wind', 0.25, { len: 3, fade: 0.6 });
  add(S('old-sci') + 0.2, 'crowd', 0.25, { len: 2.5, fade: 0.5 });
  add(S('old-sci') + 0.3, 'writing-chalk-tick', 0.4);
  add(S('chalk-earth') + 0.05, 'writing-chalk-draw', 0.55);
  add(S('chalk-earth') + 1.0, 'writing-chalk-write', 0.5);
  add(S('chalk-earth') + 1.8, 'writing-chalk-write', 0.45);
  add(W('manhattan', 'incendiar') - 0.05, 'fire-whoosh', 0.35);
  add(S('chalk-eq') + 0.1, 'writing-chalk-write', 0.55);
  add(S('chalk-eq') + 0.8, 'writing-chalk-write', 0.5);
  add(S('chalk-eq') + 2.0, 'writing-chalk-draw', 0.45);
  const t1 = S('chain-sepia') + 0.2;
  for (let k = 0; k < 16; k++) { const tt = t1 + Math.log(1 + k * 0.9) / 1.3; if (tt < N('chain-sepia')) add(tt, 'pop-small-in', 0.22); }
  add(W('nitrogenio', 'autossustentáveis') - 0.1, 'riser-2s-strong', 0.3);

  // ---- o que a ciência descobriu ----
  amb(S('calc'), S('fizzle'), 'vinyl', 0.45, 12);
  for (let k = 0; k < 7; k++) add(S('calc') + k * 0.35, 'writing-chalk-tick', 0.4);
  add(S('calc') + 0.2, 'data-countup-medium', 0.3);
  add(W('calculos', 'não') - 0.1, 'notification-success-chime', 0.5);
  add(W('calculos', 'não') - 0.05, 'cinematic-drum-big', 0.5);
  const t2 = S('fizzle') + 0.3;
  [0, 0.55, 1.3, 2.4].forEach((d, k) => add(t2 + d, 'pop-small-in', 0.3 - k * 0.05));
  add(B('cadeia') + 0.35, 'data-chart-reveal', 0.4);
  add(B('cadeia') + 0.4, 'data-bar-grow', 0.4);
  add(B('cadeia') + 1.0, 'data-progress-long', 0.45);
  add(W('cadeia', 'reação') - 0.1, 'digital-power-down', 0.5);
  add(W('cadeia', 'reação'), 'notification-success-soft', 0.4);
  amb(S('report'), S('trinity-wait'), 'vinyl', 0.45, 12);
  add(S('report') + 0.1, 'foley-paper-slide', 0.5);
  add(W('descartada', 'descartada') - 0.05, 'stamp', 0.95);
  add(W('descartada', 'descartada') - 0.03, 'impact-heavy-hard', 0.5);
  // Trinity
  amb(S('trinity-wait'), TRINITY(), 'wind', 0.35, 12);
  add(S('trinity-wait') + 0.1, 'vinyl', 0.4, { len: TRINITY() - S('trinity-wait') + 3, fade: 0.4 });
  add(S('trinity-wait') + 0.3, 'time-clock', 0.4, { len: TRINITY() - S('trinity-wait') - 0.6, fade: 0.2 });
  add(TRINITY() - 2.1, 'riser-2s-strong', 0.4);
  add(TRINITY(), 'nuke-huge', 0.9);
  add(TRINITY() + 0.03, 'boom-drop-strong', 0.6);
  add(TRINITY() + 0.6, 'thunder', 0.5);
  add(TRINITY() + 0.4, 'bass-rumble-long', 0.5);
  add(W('assustador', 'destruir') - 0.1, 'cinematic-metal-big', 0.5);

  // ---- final ----
  add(B('final') - 0.1, 'shimmer-long-bright', 0.45);
  add(B('final') + 0.05, 'sting-bright-long', 0.4);
  add(VO_END + 0.15, 'sting-tech-short', 0.45);
  add(E('final') + 0.2, 'pop-large-in', 0.4);
  void steps;
  return c.filter((k) => k.v > 0).sort((a, b) => a.t - b.t);
}
