// Cenas 3D do filme, escolhidas pelo instante t (segundos) e sincronizadas com a narração.
import React, { useMemo } from 'react';
import { Cam, Particles, Glow, V3 } from './kit';
import { starShell } from './cosmos';
import { Earth } from './world';
import {
  makeAir, airAt, makeFlames, flamesAt, Candle, makeRoad, roadAt, makeFlights, flightsAt, Plane, clouds,
  makeSchool, Fish, makeBubbles, bubblesAt, makeBlood, BloodCells, vessel, o2Dots, flameSpots, spotsAt,
} from './oxy';
import { B, E, W, keys, phase, lerp, clamp01 } from '../timeline';

const orbit = (dist: number, el: number, az: number, target: V3 = [0, 0, 0]): V3 => [
  target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az),
];

/** instante em que o oxigênio some e em que volta */
export const GONE = () => W('imagine', 'desaparecesse');
export const BACK = () => W('retorna', 'retornaria');
/** oxigênio na atmosfera (1 = normal, 0 = sumiu) */
const lin = (x: number) => clamp01(x);
export const O2 = (t: number) => (t < BACK() ? 1 - phase(t, GONE() - 0.1, GONE() + 0.9, lin) : phase(t, BACK() - 0.1, BACK() + 1.1, lin));
/** "relógio da história": quantos dos 5 segundos já se passaram */
export const STORY = (t: number) => keys(t, [[GONE(), 0], [B('ninguem'), 0.2], [B('chamas'), 1], [B('ceu'), 2], [B('oceanos'), 3], [B('retorna'), 4.6], [BACK(), 5]], (x) => x);

export function shotAt(t: number) {
  const cuts: [string, number][] = [
    ['earth-title', 0],
    ['air', B('imagine') - 0.1],
    ['earth-wide', B('suficientes') - 0.1],
    ['blood', B('ninguem') - 0.1],
    ['earth-pressure', B('pressao') - 0.1],
    ['candle', B('chamas') - 0.1],
    ['flame-globe', B('fogoes') - 0.1],
    ['candle-out', B('fogo') - 0.1],
    ['globe-out', B('milhoes') - 0.1],
    ['road', B('motores') - 0.1],
    ['flights', B('ceu') - 0.1],
    ['plane', B('potencia') - 0.1],
    ['ocean', B('oceanos') - 0.1],
    ['air-empty', B('processos') - 0.1],
    ['air-return', B('retorna') - 0.1],
    ['candle-relight', B('normal') - 0.1],
    ['earth-alert', B('magica') - 0.1],
    ['earth-final', B('detalhe') - 0.1],
  ];
  let cur = cuts[0];
  for (const c of cuts) if (t >= c[1]) cur = c;
  return { id: cur[0], t0: cur[1], local: t - cur[1] };
}

const Lights: React.FC<{ k?: number }> = ({ k = 1 }) => (
  <>
    <ambientLight intensity={0.35 * k} />
    <directionalLight position={[-6, 10, 8]} intensity={2.2 * k} />
    <directionalLight position={[8, -2, -6]} intensity={0.6 * k} color="#7fa8ff" />
  </>
);

export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const stars = useMemo(() => starShell(6000, 700), []);
  const air = useMemo(() => makeAir(), []);
  const candleF = useMemo(() => makeFlames([[0, 0, 0]], 260, 5, [1.0]), []);
  const road = useMemo(() => makeRoad(), []);
  const flights = useMemo(() => makeFlights(), []);
  const cl = useMemo(() => clouds(), []);
  const school = useMemo(() => makeSchool(), []);
  const bub = useMemo(() => makeBubbles(), []);
  const blood = useMemo(() => makeBlood(), []);
  const vess = useMemo(() => vessel(), []);
  const spots = useMemo(() => flameSpots(), []);
  const shot = shotAt(t);
  const L = shot.local;
  const o2 = O2(t);
  const atmo = 0.45 + 0.55 * o2;

  switch (shot.id) {
    case 'earth-title':
    case 'earth-wide':
    case 'earth-pressure':
    case 'earth-final': {
      const id = shot.id;
      const d = id === 'earth-title' ? lerp(24, 19, phase(L, 0, 4)) : id === 'earth-wide' ? lerp(30, 24, phase(L, 0, 4)) : id === 'earth-pressure' ? lerp(26, 21, phase(L, 0, 12)) : lerp(15, 34, phase(L, 0, 14));
      // a "camada" de ar encolhe quando a pressão cai (21% a menos)
      const shell = id === 'earth-pressure' ? lerp(1, 0.79, phase(t, W('pressao', 'cairia') - 0.2, W('pressao', 'drasticamente') + 0.8)) : 1;
      return (
        <>
          <Cam pos={orbit(d, 0.2, -0.4 + t * 0.012)} target={[0, 0, 0]} fov={42} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.7} />
          <Earth t={t} radius={6} sun={[-160, 60, 200]} spin={0.8 + t * 0.02} atmo={atmo} />
          <Glow size={6 * 2.4 * (0.94 + 0.06 * shell)} color={o2 > 0.5 ? '#6fb0ff' : '#5a7ad8'} opacity={0.35 * atmo * shell} fall={6} />
          {id === 'earth-pressure' && <Glow size={6 * 2.25} color="#ff5a5a" opacity={0.25 * (1 - shell) * 4} fall={7} />}
        </>
      );
    }
    case 'air':
    case 'air-empty':
    case 'air-return': {
      const { n2, o2: ox } = airAt(air, t * 0.6, o2);
      const z = shot.id === 'air' ? lerp(16, 9, phase(L, 0, 10)) : shot.id === 'air-empty' ? lerp(17, 13, phase(L, 0, 8)) : lerp(14, 18, phase(L, 0, 6));
      return (
        <>
          <Cam pos={[Math.sin(t * 0.08) * 3, Math.cos(t * 0.07) * 2, z]} target={[0, 0, 0]} fov={55} />
          <Particles data={n2} t={t} opacity={1} dynamic />
          <Particles data={ox} t={t} opacity={1} dynamic />
        </>
      );
    }
    case 'blood': {
      const k = lerp(1, 0.55, phase(t, B('reserva'), E('reserva') + 1));
      return (
        <>
          <Cam pos={[Math.sin(t * 0.2) * 0.8, Math.cos(t * 0.17) * 0.8, 6]} target={[0, 0, -30]} fov={60} />
          <Lights />
          <Particles data={vess} t={t} twinkle={0.4} opacity={0.9} />
          <BloodCells b={blood} t={t} />
          <Particles data={o2Dots(blood, t, k)} t={t} opacity={1} dynamic />
          <Glow position={[0, 0, -60]} size={40} color="#ff3a3a" opacity={0.25} fall={3} />
        </>
      );
    }
    case 'candle':
    case 'candle-out':
    case 'candle-relight': {
      let s = 1, sm = 0;
      if (shot.id === 'candle-out') { const k = phase(t, W('fogo', 'conseguiria') - 0.3, W('fogo', 'queimando') + 0.2); s = 1 - k; sm = k; }
      if (shot.id === 'candle-relight') { const k = phase(t, W('normal', 'chamas') - 0.3, W('normal', 'reacender')); s = k; sm = 1 - k; }
      const d = lerp(9, 7.5, phase(L, 0, 6));
      return (
        <>
          <Cam pos={[Math.sin(t * 0.1) * 1.2, 0.6, d]} target={[0, 0.4, 0]} fov={45} />
          <Lights k={0.25 + 0.5 * s} />
          <Particles data={stars} t={t} opacity={0.15} />
          <Candle position={[0, 0, 0]} />
          <Particles data={flamesAt(candleF, t, () => s, () => sm)} t={t} opacity={1} dynamic />
          <Glow position={[0, 0.6, 0]} size={6} color="#ff9a3a" opacity={0.18 * s} fall={4} />
        </>
      );
    }
    case 'flame-globe':
    case 'globe-out': {
      const lit = shot.id === 'flame-globe' ? 1 : 1 - phase(L, 0.3, E('milhoes') - B('milhoes'));
      return (
        <>
          <Cam pos={orbit(lerp(19, 16, phase(L, 0, 8)), 0.35, 2.7 + t * 0.01)} target={[0, 0, 0]} fov={42} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.7} />
          <Earth t={t} radius={6} sun={[0.25, 0.1, 1]} spin={1.6} lights={0.35} atmo={atmo} />
          <Particles data={spotsAt(spots, t, lit, 6)} t={t} opacity={1} dynamic />
        </>
      );
    }
    case 'road': {
      // os carros desaceleram até parar (motores falham); faróis continuam (são elétricos)
      const t0 = W('motores', 'falhar') - 0.5;
      const dist = t < t0 ? t * 30 : t0 * 30 + 30 * Math.min(3, (1 - Math.exp(-(t - t0) * 0.9)) / 0.9);
      return (
        <>
          <Cam pos={[0, 9, 30]} target={[0, 0, -60]} fov={50} />
          <Particles data={stars} t={t} opacity={0.4} />
          <Particles data={roadAt(road, dist, 1)} t={t} opacity={1} dynamic />
          {/* postes */}
          {Array.from({ length: 16 }, (_, i) => <Glow key={i} position={[i % 2 ? 13 : -13, 7, 20 - Math.floor(i / 2) * 40]} size={5} color="#ffb860" opacity={0.6} fall={5} />)}
          <Glow position={[0, -2, -300]} size={300} color="#2a3550" opacity={0.4} fall={3} />
        </>
      );
    }
    case 'flights': {
      const red = phase(t, W('avioes', 'voando') + 0.3, E('avioes') + 0.3);
      return (
        <>
          <Cam pos={orbit(lerp(21, 17, phase(L, 0, 6)), 0.5, 3.4 + t * 0.01)} target={[0, 0, 0]} fov={42} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.7} />
          <Earth t={t} radius={6} sun={[0.6, 0.15, -0.8]} spin={1.6} lights={1} atmo={atmo} />
          <Particles data={flightsAt(flights, t, 6, red)} t={t} opacity={1} dynamic />
        </>
      );
    }
    case 'plane': {
      // motores perdem potência; o avião continua planando e desce devagar
      const eng = 1 - phase(t, W('potencia', 'perderiam') - 0.3, W('potencia', 'perderiam') + 1.2);
      const drop = Math.max(0, L - 2) * 0.35;
      const pitch = -0.06 * (1 - eng);
      const camAz = keys(L, [[0, 0.9], [E('pilotos') - B('potencia'), 2.2]]);
      return (
        <>
          <Cam pos={orbit(lerp(38, 30, phase(L, 0, 10)), 0.14, camAz, [0, -drop, 0])} target={[0, -drop, 0]} fov={45} />
          <Lights k={0.6} />
          <color attach="background" args={['#0a1630']} />
          <Particles data={stars} t={t} opacity={0.5} />
          <Glow position={[-300, 60, -400]} size={260} color="#ffcf8a" opacity={0.45} fall={4} />
          <Particles data={cl} t={t} position={[0, -18 - drop * 0.2, ((t * 14) % 200) - 100]} opacity={0.9} />
          <Plane t={t} position={[0, -drop, 0]} rotation={[pitch, 0, Math.sin(t * 0.7) * 0.04]} engines={eng} />
        </>
      );
    }
    case 'ocean': {
      const dis = 1 - phase(t, W('sofreriam', 'desaparecesse') - 0.3, W('sofreriam', 'desaparecesse') + 1);
      const vigor = lerp(1, 0.35, phase(t, W('sofreriam', 'sofreriam') - 0.5, E('sofreriam')));
      return (
        <>
          <Cam pos={orbit(lerp(24, 19, phase(L, 0, 10)), 0.08, 0.3 + t * 0.03, [0, 0, 0])} target={[0, 1, 0]} fov={52} />
          <Lights k={0.7} />
          <color attach="background" args={['#042a45']} />
          <Glow position={[0, 30, -40]} size={160} color="#1f8fd0" opacity={0.6} fall={2.5} />
          <Glow position={[0, -20, -60]} size={200} color="#03203a" opacity={0.7} fall={2} />
          {[-12, -4, 6, 14].map((x, i) => <Glow key={i} position={[x, 18, -20]} size={50} color="#8fdcff" opacity={0.08 + 0.04 * Math.sin(t + i)} fall={3} stretch={[0.12, 1]} />)}
          <Particles data={bubblesAt(bub, t, dis)} t={t} opacity={1} dynamic />
          <Fish s={school} t={t} vigor={vigor} />
        </>
      );
    }
    case 'earth-alert': {
      return (
        <>
          <Cam pos={orbit(lerp(18, 15, phase(L, 0, 10)), 0.3, 2.9 + t * 0.01)} target={[0, 0, 0]} fov={42} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.7} />
          <Earth t={t} radius={6} sun={[0.25, 0.1, 1]} spin={1.6} lights={1} />
          <AlertPings t={t} a={W('acidentes', 'acidentes') - 0.3} />
        </>
      );
    }
  }
  return null;
};

/** marcadores vermelhos pulsando sobre a Terra (acidentes, incêndios, falhas) */
const PINGS: V3[] = Array.from({ length: 26 }, (_, i) => {
  const lat = Math.sin(i * 12.9898) * 0.9, lon = i * 2.39996 + 2.6;
  return [Math.cos(lat) * Math.sin(lon) * 6.05, Math.sin(lat) * 6.05, Math.cos(lat) * Math.cos(lon) * 6.05];
});
const AlertPings: React.FC<{ t: number; a: number }> = ({ t, a }) => (
  <>
    {PINGS.map((p, i) => {
      const k = clamp01((t - a - i * 0.12) / 0.3);
      const pulse = 0.6 + 0.4 * Math.sin(t * 6 + i);
      return <Glow key={i} position={p} size={0.5 * k * (1 + 0.3 * pulse)} color="#ff3b4f" opacity={k * pulse} fall={6} />;
    })}
  </>
);

