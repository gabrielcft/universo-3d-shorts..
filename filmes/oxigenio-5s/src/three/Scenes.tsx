// Cenas 3D do filme, escolhidas pelo instante t (segundos) e sincronizadas com a narração.
// Edição dinâmica: um plano novo a cada 2–4 s, sempre mostrando literalmente o que a voz diz
// (pessoas, carros, fogão, floresta, avião, cabine, mar...), com "punch-in" e tremor de câmera.
import React, { useMemo } from 'react';
import { Cam, Particles, Glow, V3 } from './kit';
import { starShell } from './cosmos';
import { Earth } from './world';
import { makeEjecta, ejectaAt, ShockRing } from './objects';
import {
  makeAir, airAt, makeFlames, flamesAt, Candle, makeFlights, flightsAt, Plane, clouds,
  makeSchool, Fish, makeBubbles, bubblesAt, makeBlood, BloodCells, vessel, o2Dots, flameSpots, spotsAt,
} from './oxy';
import { Person, looks, Car, carColors, Street, Tree, forest, Bird, Stove, STOVE_BURNERS, EngineCut, Cockpit, Sea, Stopwatch, std } from './life';
import { B, E, W, keys, phase, lerp, clamp01, ease, rng } from '../timeline';
const lin = (x: number) => clamp01(x);

const orbit = (dist: number, el: number, az: number, target: V3 = [0, 0, 0]): V3 => [
  target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az),
];

import { GONE, BACK, O2, HITS, CARS_OK, carDist, shotAt, MONTAGE, MONTAGE_STEP } from '../plan';
export { GONE, BACK, O2, STORY, HITS, SHOTS, shotAt, DAY, MONTAGE, MONTAGE_STEP } from '../plan';

// ---------- câmera com punch-in (entra rápido) + tremor de mão + tremor de impacto ----------
const shakeAmp = (t: number) => HITS().reduce((a, h) => a + (t >= h ? Math.exp(-(t - h) * 5) : 0), 0);
const DCam: React.FC<{ pos: V3; target: V3; fov?: number; roll?: number; L: number; t: number; punch?: number; hand?: number }> = ({ pos, target, fov = 50, roll = 0, L, t, punch = 0.22, hand = 1 }) => {
  const k = 1 + punch * Math.exp(-L * 6);
  const d: V3 = [pos[0] - target[0], pos[1] - target[1], pos[2] - target[2]];
  const len = Math.hypot(...d);
  const sh = shakeAmp(t);
  const a = sh * 0.035 * len + hand * 0.004 * len;
  const n = (f: number, p: number) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.3 + p * 3) * 0.4;
  const off: V3 = [n(sh > 0.05 ? 41 : 1.3, 1) * a, n(sh > 0.05 ? 37 : 1.1, 2) * a, 0];
  return <Cam pos={[target[0] + d[0] * k + off[0], target[1] + d[1] * k + off[1], target[2] + d[2] * k]} target={[target[0] + off[0] * 0.5, target[1] + off[1] * 0.5, target[2]]} fov={fov} roll={roll + sh * 0.02 * Math.sin(t * 29)} />;
};

const Lights: React.FC<{ k?: number }> = ({ k = 1 }) => (
  <>
    <ambientLight intensity={0.35 * k} />
    <directionalLight position={[-6, 10, 8]} intensity={2.2 * k} />
    <directionalLight position={[8, -2, -6]} intensity={0.6 * k} color="#7fa8ff" />
  </>
);
const Day: React.FC<{ sky?: string; fog?: [number, number]; k?: number; warm?: number }> = ({ sky = '#8fd0ff', fog = [60, 260], k = 1, warm = 0 }) => (
  <>
    <color attach="background" args={[sky]} />
    <fog attach="fog" args={[sky, fog[0], fog[1]]} />
    <hemisphereLight args={['#d8ecff', '#8a7a66', 1.15 * k]} />
    <directionalLight position={[30, 50, 25]} intensity={2.3 * k} color={warm ? '#ffb070' : '#fff1dc'} />
    <directionalLight position={[-20, 10, -30]} intensity={0.5 * k} color="#9fc4ff" />
  </>
);

type Data = ReturnType<typeof useData>;
function useData() {
  return {
    stars: useMemo(() => starShell(6000, 700), []),
    air: useMemo(() => makeAir(), []),
    candleF: useMemo(() => makeFlames([[0, 0, 0]], 260, 5, [1.0]), []),
    stoveF: useMemo(() => makeFlames(STOVE_BURNERS, 70, 6, [0.32, 0.32, 0.32, 0.32], true), []),
    trees: useMemo(() => forest(60, 9), []),
    treeF: useMemo(() => { const tr = forest(60, 9).filter((_, i) => i % 2 === 0); return makeFlames(tr.map((x) => [x.p[0], 1.6 * x.s, x.p[2]] as V3), 90, 7, tr.map((x) => 3.2 * x.s)); }, []),
    flights: useMemo(() => makeFlights(), []),
    cl: useMemo(() => clouds(), []),
    school: useMemo(() => makeSchool(), []),
    bub: useMemo(() => makeBubbles(), []),
    blood: useMemo(() => makeBlood(), []),
    vess: useMemo(() => vessel(), []),
    spots: useMemo(() => flameSpots(), []),
    ej: useMemo(() => makeEjecta(5000, 33), []),
    people: useMemo(() => looks(40, 3), []),
    cars: useMemo(() => carColors(16, 5), []),
  };
}

export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const D = useData();
  const shot = shotAt(t);
  if (shot.id === 'montage') {
    const i = Math.floor(shot.local / MONTAGE_STEP);
    const L = shot.local - i * MONTAGE_STEP;
    return render(MONTAGE[i % MONTAGE.length], t, L + 1.2, D);
  }
  return render(shot.id, t, shot.local, D);
};

// ---------- pedaços reutilizados ----------
const walkers = (D: Data, t: number, n: number, opts: { stop?: number; lookUp?: number; throat?: number } = {}) => {
  const { stop = 0, lookUp = 0, throat = 0 } = opts;
  return Array.from({ length: n }, (_, i) => {
    const side = i % 2 ? 1 : -1, dir = i % 4 < 2 ? 1 : -1;
    const x = side * (7.2 + (i % 3) * 1.3);
    const sp = 1.3 + (i % 5) * 0.12;
    const zz = 30 - i * 6.1 + dir * sp * t * (1 - stop);
    const z = ((((zz + 130) % 170) + 170) % 170) - 130;
    return <Person key={i} look={D.people[i % D.people.length]} position={[x, 0.24, z]} rotY={dir > 0 ? 0 : Math.PI} pose={{ walk: t * 6.5 + i, stride: 0.55 * (1 - stop), lookUp: lookUp * (0.7 + 0.3 * Math.sin(i)), throat, turn: stop * Math.sin(i * 3) }} />;
  });
};
const traffic = (D: Data, t: number, opts: { lights?: number; hazard?: number } = {}) => {
  const d = carDist(t);
  const ok = CARS_OK(t);
  return Array.from({ length: 16 }, (_, i) => {
    const dir = i % 2 ? 1 : -1;
    const x = dir > 0 ? -3 : 3;
    const f = 1 + (i % 3) * 0.15;
    const zz = 40 - i * 13 + dir * d * f;
    const z = ((((zz + 200) % 260) + 260) % 260) - 200;
    const sputter = ok < 0.98 && ok > 0.02 ? 1 : 0;
    return <Car key={i} color={D.cars[i]} t={t} position={[x, 0, z]} rotY={dir > 0 ? 0 : Math.PI} wheel={(d * f) / 0.36} lights={opts.lights ?? (0.35 + 0.65 * ok * (sputter && Math.sin(t * 23 + i) > 0.3 ? 0.3 : 1))} hazard={opts.hazard ?? 0} shake={sputter * 3} />;
  });
};
const stars = (D: Data, t: number, o = 0.7) => <Particles data={D.stars} t={t} twinkle={1} opacity={o} />;

function render(id: string, t: number, L: number, D: Data): React.ReactElement | null {
  const o2 = O2(t);
  const atmo = 0.45 + 0.55 * o2;
  switch (id) {
    case 'earth-title':
    case 'earth-people':
    case 'earth-pressure':
    case 'zoomout':
    case 'earth-final': {
      const d = id === 'earth-title' ? lerp(34, 19, ease.outExpo(L / 3.2))
        : id === 'earth-people' ? lerp(26, 20, phase(L, 0, 5))
        : id === 'earth-pressure' ? lerp(26, 21, phase(L, 0, 8))
        : id === 'zoomout' ? lerp(9.5, 30, ease.inOut(L / 2.4))
        : lerp(15, 34, phase(L, 0, 6));
      const shell = id === 'earth-pressure' ? lerp(1, 0.79, phase(t, W('pressao', 'cairia') - 0.2, W('pressao', 'drasticamente') + 0.8)) : 1;
      const red = id === 'earth-people' ? phase(t, W('suficientes', 'destruir') - 0.1, W('suficientes', 'destruir') + 0.3) * (0.7 + 0.3 * Math.sin(t * 9)) : 0;
      const tw = W('titulo', 'desaparecesse');
      const flick = id === 'earth-title' && t > tw && t < tw + 0.6 ? 0.2 + 0.8 * (Math.sin(t * 50) > 0 ? 1 : 0) : 1;
      return (
        <>
          <DCam L={L} t={t} pos={orbit(d, 0.2, -0.4 + t * 0.03)} target={[0, 0, 0]} fov={42} punch={id === 'earth-title' || id === 'zoomout' ? 0 : 0.25} />
          {stars(D, t)}
          <Earth t={t} radius={6} sun={[-160, 60, 200]} spin={0.8 + t * 0.02} atmo={atmo * flick} />
          <Glow size={6 * 2.4 * (0.94 + 0.06 * shell)} color={o2 > 0.5 ? '#6fb0ff' : '#5a7ad8'} opacity={0.35 * atmo * shell * flick} fall={6} />
          {id === 'earth-pressure' && <Glow size={6 * 2.25} color="#ff5a5a" opacity={0.25 * (1 - shell) * 4} fall={7} />}
          {red > 0 && <Glow size={6 * 2.6} color="#ff2a3a" opacity={0.5 * red} fall={5} />}
        </>
      );
    }
    case 'city-walk':
    case 'look-up': {
      const up = id === 'look-up' ? phase(L, 0.4, 1.9) : 0;
      const z = id === 'city-walk' ? 22 - L * 2.2 : 14;
      return (
        <>
          <DCam L={L} t={t} pos={[4.6, lerp(1.9, 1.3, up), z]} target={[lerp(8.5, 2, up), lerp(1.5, 18, up), z - 12]} fov={55} />
          <Day />
          <Street />
          {walkers(D, t, 26, { stop: id === 'look-up' ? 1 : 0, lookUp: up })}
          {traffic(D, t)}
          {id === 'look-up' && <>{[0, 1, 2].map((i) => <Glow key={i} position={[-20 + i * 25, 70 + i * 5, -60 - i * 30]} size={30} color="#ffffff" opacity={0.25} fall={2.5} />)}<Plane t={t} position={[lerp(-30, 30, phase(L, 0, 2.3, (x) => clamp01(x))), 55, -50]} rotation={[0.3, Math.PI / 2, 0]} scale={2} /></>}
        </>
      );
    }
    case 'breath':
    case 'breath-relief': {
      const relief = id === 'breath-relief';
      const notice = relief ? 0 : phase(t, W('respirando', 'perceber') - 0.1, W('respirando', 'perceber') + 0.4, ease.out);
      const panic = relief ? 0 : phase(t, W('respirando', 'não') - 0.2, E('respirando'));
      const br = relief ? Math.sin(L * 1.6) * 1.3 : Math.sin(t * 2.4) * (1 - notice);
      const d = relief ? lerp(2.6, 3.4, phase(L, 0, 3)) : lerp(3.0, 1.9, phase(L, 0, 6)) - notice * 0.3;
      return (
        <>
          <DCam L={L} t={t} pos={[0.6, 1.98, d]} target={[0, 1.82, 0]} fov={40} punch={relief ? 0.3 : 0.15} />
          <Day />
          <Street len={200} />
          <Person look={D.people[4]} position={[0, 0.24, 0]} rotY={0.15} pose={{ breath: br, eyes: relief ? 0 : notice, mouth: relief ? 0.35 + 0.3 * Math.sin(L * 1.6) : notice * 0.7, throat: panic * 0.8, arms: relief ? phase(L, 0.3, 1.4) * 0.55 : 0, lookUp: relief ? 0.25 : 0 }} />
          {walkers(D, t, 10, { stop: notice })}
        </>
      );
    }
    case 'crowd': {
      const r = rng(77);
      const pos = Array.from({ length: 34 }, () => [(r() - 0.5) * 22, -r() * 26 + 4, r() * Math.PI * 2] as [number, number, number]);
      return (
        <>
          <DCam L={L} t={t} pos={orbit(lerp(13, 10, phase(L, 0, 6)), 0.22, 0.4 + L * 0.04, [0, 1, -6])} target={[0, 1.3, -6]} fov={48} />
          <Day />
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={std('#cfc8bb')}><planeGeometry args={[200, 200]} /></mesh>
          {[[-14, -20], [14, -18], [-16, 2], [16, 0]].map(([x, z], i) => <Tree key={i} position={[x, 0, z]} scale={1.3} />)}
          {pos.map(([x, z, a], i) => (
            <Person key={i} look={D.people[(i + 7) % D.people.length]} position={[x, 0, z]} rotY={a + Math.sin(t + i) * 0.6} pose={{ breath: Math.sin(t * 3 + i), turn: Math.sin(t * 1.7 + i * 2), eyes: 0.6, throat: i % 3 === 0 ? 0.25 : 0 }} />
          ))}
        </>
      );
    }
    case 'ears': {
      const k = phase(t, W('ouvidos', 'desconforto') - 0.4, W('ouvidos', 'desconforto') + 0.5, ease.out);
      return (
        <>
          <DCam L={L} t={t} pos={[1.3, 2.05, lerp(2.6, 1.9, phase(L, 0, 4))]} target={[0, 1.9, 0]} fov={40} />
          <Day sky="#9fd8ff" />
          <Street len={160} />
          <Person look={D.people[9]} position={[0, 0.24, 0]} rotY={0.5} pose={{ ears: k, eyes: 0.2, mouth: 0.25 * k, slump: 0.2 * k, breath: Math.sin(t * 3) * 0.3 }} />
          {[0, 1, 2].map((j) => {
            const u = (t * 1.4 + j / 3) % 1;
            return [-1, 1].map((s) => (
              <mesh key={`${j}${s}`} position={[s * 0.2 * Math.cos(0.5), 1.94, -s * 0.2 * Math.sin(0.5)]} rotation={[0, 0.5 + Math.PI / 2, 0]} scale={0.1 + u * 0.4}>
                <torusGeometry args={[1, 0.04, 6, 32]} />
                <meshBasicMaterial color="#ff4d6d" transparent opacity={(1 - u) * 0.8 * k} depthWrite={false} />
              </mesh>
            ));
          })}
        </>
      );
    }
    case 'birds': {
      const wob = phase(L, 0.2, 1.6);
      return (
        <>
          <DCam L={L} t={t} pos={[0, 13, 7]} target={[0, 22, -3]} fov={55} />
          <Day sky="#86c9ff" fog={[30, 140]} />
          {[0, 1, 2].map((i) => <Glow key={i} position={[-22 + i * 20, 18 + i * 6, -40]} size={26} color="#ffffff" opacity={0.3} fall={2.2} />)}
          {Array.from({ length: 16 }, (_, i) => {
            const z = -((i * 1.7 + t * 2.4) % 16), x = Math.sin(i * 2.7) * (3 - z * 0.35), y = 21.5 + Math.cos(i * 1.9) * 1.2 - z * 0.15 - wob * Math.max(0, Math.sin(t * 2 + i)) * 1.2;
            return <group key={i} scale={2.2} position={[x, y, z]}><Bird position={[0, 0, 0]} t={t} ph={i} wobble={wob} rotY={Math.PI / 2} /></group>;
          })}
        </>
      );
    }
    case 'air':
    case 'air-empty':
    case 'air-return':
    case 'dissolved': {
      const ox2 = id === 'dissolved' ? 1 - phase(t, W('sofreriam', 'desaparecesse') - 0.3, W('sofreriam', 'desaparecesse') + 0.6, lin) : o2;
      const { n2, o2: ox } = airAt(D.air, t * 0.6, ox2);
      const z = id === 'air' ? lerp(18, 9, ease.out(L / 4)) : id === 'air-empty' ? lerp(19, 13, phase(L, 0, 7)) : id === 'dissolved' ? lerp(15, 11, phase(L, 0, 3)) : lerp(12, 20, ease.out(L * 1.5));
      return (
        <>
          <DCam L={L} t={t} pos={[Math.sin(t * 0.25) * 3, Math.cos(t * 0.21) * 2, z]} target={[0, 0, 0]} fov={55} punch={0.3} />
          {id === 'dissolved' && <color attach="background" args={['#06304d']} />}
          <Particles data={n2} t={t} opacity={1} dynamic />
          <Particles data={ox} t={t} opacity={1} dynamic />
        </>
      );
    }
    case 'blood': {
      const k = lerp(1, 0.55, phase(t, B('reserva'), E('reserva') + 1));
      return (
        <>
          <DCam L={L} t={t} pos={[Math.sin(t * 0.2) * 0.8, Math.cos(t * 0.17) * 0.8, 6 - L * 1.2]} target={[0, 0, -30]} fov={60} />
          <Lights />
          <Particles data={D.vess} t={t} twinkle={0.4} opacity={0.9} />
          <BloodCells b={D.blood} t={t} />
          <Particles data={o2Dots(D.blood, t, k)} t={t} opacity={1} dynamic />
          <Glow position={[0, 0, -60]} size={40} color="#ff3a3a" opacity={0.25} fall={3} />
        </>
      );
    }
    case 'candle':
    case 'candle-o2':
    case 'candle-out':
    case 'candle-relight': {
      let s = 1, sm = 0;
      if (id === 'candle-out') { const k = phase(t, W('fogo', 'conseguiria') - 0.3, W('fogo', 'queimando') + 0.2); s = 1 - k; sm = k; }
      if (id === 'candle-relight') { const k = phase(t, W('normal', 'chamas') - 0.2, W('normal', 'reacender')); s = k; sm = 1 - k; }
      const d = id === 'candle' ? lerp(9.5, 7.8, ease.out(L)) : lerp(8.5, 7, phase(L, 0, 5));
      const pull = id === 'candle-o2' ? phase(L, 0.2, 2.4) : 0;
      return (
        <>
          <DCam L={L} t={t} pos={[Math.sin(t * 0.3) * 1.5, 0.7, d]} target={[0, 0.5, 0]} fov={45} />
          <Lights k={0.25 + 0.5 * s} />
          {stars(D, t, 0.15)}
          <Candle position={[0, 0, 0]} />
          <Particles data={flamesAt(D.candleF, t, () => s, () => sm)} t={t} opacity={1} dynamic />
          <Glow position={[0, 0.6, 0]} size={6} color="#ff9a3a" opacity={0.18 * s} fall={4} />
          {id === 'candle-o2' && Array.from({ length: 14 }, (_, i) => {
            const a = i * 2.4 + t * 1.5, r = lerp(2.6, 0.5, pull * (0.6 + 0.4 * Math.sin(i))), y = 0.6 + Math.sin(i * 1.7 + t) * 0.7;
            return (
              <group key={i}>
                <Glow position={[Math.cos(a) * r - 0.08, y, Math.sin(a) * r]} size={0.45} color="#ff4b5c" opacity={0.9} fall={6} />
                <Glow position={[Math.cos(a) * r + 0.08, y, Math.sin(a) * r]} size={0.45} color="#ff4b5c" opacity={0.9} fall={6} />
              </group>
            );
          })}
        </>
      );
    }
    case 'stove': {
      return (
        <>
          <DCam L={L} t={t} pos={[1.2, 2.3, lerp(3.4, 2.6, ease.out(L))]} target={[0, 0, 0]} fov={45} />
          <Day sky="#f3e6d3" k={0.8} fog={[20, 60]} />
          <mesh position={[0, 0, -3]} material={std('#d9c7ae')}><boxGeometry args={[20, 12, 0.2]} /></mesh>
          {Array.from({ length: 8 }, (_, i) => <mesh key={i} position={[-5 + i * 1.4, 1.5, -2.88]} material={std(i % 2 ? '#e8ecef' : '#cfd8de')}><boxGeometry args={[1.38, 1.38, 0.02]} /></mesh>)}
          <mesh position={[3.2, -0.9, 0]} material={std('#8a6a4a')}><boxGeometry args={[4, 1.8, 1.6]} /></mesh>
          <mesh position={[-3.2, -0.9, 0]} material={std('#8a6a4a')}><boxGeometry args={[4, 1.8, 1.6]} /></mesh>
          <Stove />
          <Particles data={flamesAt(D.stoveF, t, () => 1)} t={t} opacity={1} dynamic />
          {STOVE_BURNERS.map((b, i) => <Glow key={i} position={b} size={0.9} color="#4a8bff" opacity={0.5} fall={5} />)}
        </>
      );
    }
    case 'forest':
    case 'forest-out':
    case 'forest-smoke': {
      const out = id === 'forest-out' ? phase(t, W('milhoes', 'instantes') - 0.6, W('milhoes', 'milhões') + 0.1) : id === 'forest-smoke' ? 1 : 0;
      const sky = id === 'forest-smoke' ? '#5f6670' : out > 0.5 ? '#2a2c34' : '#3a1a10';
      return (
        <>
          <DCam L={L} t={t} pos={orbit(lerp(26, 21, phase(L, 0, 3)), 0.25, -0.3 + L * 0.05, [0, 2, -24])} target={[0, 3, -24]} fov={50} />
          <color attach="background" args={[sky]} />
          <fog attach="fog" args={[sky, 20, 90]} />
          <hemisphereLight args={['#ffb27a', '#2a1a10', 0.7 + 0.5 * (1 - out)]} />
          <directionalLight position={[10, 20, 10]} intensity={1.2} color="#ffd0a0" />
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={std('#3a2e22')}><planeGeometry args={[200, 200]} /></mesh>
          {D.trees.map((x, i) => <Tree key={i} position={x.p} scale={x.s} burnt={id === 'forest-smoke' ? 1 : 0} color={i % 2 ? '#2f7a3c' : '#3f8a3a'} />)}
          <Particles data={flamesAt(D.treeF, t, () => 1 - out, () => out)} t={t} opacity={1} dynamic />
          {1 - out > 0.01 && <Glow position={[0, 4, -24]} size={60} color="#ff7a2a" opacity={0.35 * (1 - out)} fall={2.5} />}
        </>
      );
    }
    case 'explosion': {
      const u = t - W('fogoes', 'explosões') - 0.05;
      const k = Math.max(0, u);
      return (
        <>
          <DCam L={L} t={t} pos={[0, 6, lerp(60, 52, phase(L, 0, 2))]} target={[0, 6, 0]} fov={50} punch={0} />
          <color attach="background" args={['#120b10']} />
          <hemisphereLight args={['#ff9a5a', '#20100a', 0.6 + 2 * Math.exp(-k * 2) * (u > 0 ? 1 : 0)]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={std('#2a2220')}><planeGeometry args={[400, 400]} /></mesh>
          {[-30, -18, 18, 30].map((x, i) => <mesh key={i} position={[x, 8, -20]} material={std('#3a3540')}><boxGeometry args={[9, 16, 9]} /></mesh>)}
          {u > 0 && (
            <group position={[0, 4, 0]}>
              <Particles data={ejectaAt(D.ej, k * 1.4, 1, 10)} t={t} opacity={0.22} dynamic />
              <Glow size={30 * ease.out(k * 2) + 2} color="#ff8a2a" opacity={0.7 * Math.exp(-k * 0.9)} fall={3.5} />
              <Glow size={10 * ease.out(k * 3) + 1} color="#fff2c0" opacity={0.8 * Math.exp(-k * 1.6)} fall={4} />
              <ShockRing radius={2 + k * 40} opacity={Math.exp(-k * 1.6)} rotation={[Math.PI / 2, 0, 0]} color="#ffd08a" />
            </group>
          )}
        </>
      );
    }
    case 'flame-globe':
    case 'globe-out': {
      const lit = id === 'flame-globe' ? 1 : 1 - phase(L, 0.2, 1.6);
      return (
        <>
          <DCam L={L} t={t} pos={orbit(lerp(21, 15, ease.out(L / 3)), 0.35, 2.7 + t * 0.02)} target={[0, 0, 0]} fov={42} />
          {stars(D, t)}
          <Earth t={t} radius={6} sun={[0.25, 0.1, 1]} spin={1.6} lights={0.35} atmo={atmo} />
          <Particles data={spotsAt(D.spots, t, lit, 6)} t={t} opacity={1} dynamic />
        </>
      );
    }
    case 'street-cars':
    case 'street-restart':
    case 'crash': {
      const crash = id === 'crash';
      return (
        <>
          <DCam L={L} t={t} pos={crash ? orbit(lerp(16, 12, phase(L, 0, 5)), 0.3, 0.7 + L * 0.05, [0, 0.5, -6]) : [-5.6, 0.9, 6 - L * 1.2]} target={crash ? [0, 0.8, -6] : [-2.2, 0.9, -6]} fov={crash ? 48 : 58} />
          <Day warm={crash ? 1 : 0} sky={crash ? '#d9a77a' : '#8fd0ff'} />
          <Street />
          {crash ? (
            <>
              <Car color={D.cars[0]} t={t} position={[-1.6, 0, -4]} rotY={0.7} lights={0.6} hazard={1} />
              <Car color={D.cars[3]} t={t} position={[0.9, 0, -7.4]} rotY={-2.4} lights={0.6} hazard={1} tilt={0.04} />
              <Car color={D.cars[5]} t={t} position={[3, 0, -16]} rotY={Math.PI} lights={0.6} hazard={1} />
              {[0, 1, 2, 3, 4].map((i) => { const u = (t * 0.35 + i / 5) % 1; return <Glow key={i} position={[-0.4 + Math.sin(i) * 0.4, 1 + u * 6, -5.6]} size={2 + u * 5} color="#9aa0a8" opacity={0.18 * (1 - u)} fall={2} />; })}
              {walkers(D, t, 14, { stop: 1 })}
            </>
          ) : (
            <>{traffic(D, t)}{walkers(D, t, 16)}</>
          )}
        </>
      );
    }
    case 'engine': {
      const fail = phase(t, W('motores', 'oxigênio') - 0.2, W('motores', 'combustível') + 0.4, ease.out);
      const ang = t * 14 * (1 - fail * 0.5);
      const spark = Math.sin(ang) > 0.93 ? 1 - fail * 0.85 : 0;
      return (
        <>
          <DCam L={L} t={t} pos={[3.2, 1.6, lerp(8, 6.6, phase(L, 0, 4))]} target={[0, 0.8, 0]} fov={45} />
          <color attach="background" args={['#0e1622']} />
          <Lights k={0.9} />
          <EngineCut t={t} rpm={fail > 0.97 ? Math.PI / 2 : ang} spark={spark} />
          {Array.from({ length: 10 }, (_, i) => { const a = i * 2.1 + t * 2; return <Glow key={i} position={[Math.cos(a) * 0.6, 2.2 + Math.sin(i * 3) * 0.4, Math.sin(a) * 0.6]} size={0.5} color="#ff4b5c" opacity={0.9 * (1 - fail)} fall={6} />; })}
          {Array.from({ length: 8 }, (_, i) => { const a = i * 2.7 - t; return <Glow key={'f' + i} position={[Math.cos(a) * 0.5, 2.0 + Math.sin(i * 5) * 0.3, Math.sin(a) * 0.5]} size={0.4} color="#ffd34a" opacity={0.7} fall={6} />; })}
        </>
      );
    }
    case 'flights': {
      const red = phase(t, W('avioes', 'voando') + 0.3, E('avioes') + 0.3);
      return (
        <>
          <DCam L={L} t={t} pos={orbit(lerp(24, 16, ease.out(L / 3)), 0.5, 3.4 + t * 0.03)} target={[0, 0, 0]} fov={42} />
          {stars(D, t)}
          <Earth t={t} radius={6} sun={[0.6, 0.15, -0.8]} spin={1.6} lights={1} atmo={atmo} />
          <Particles data={flightsAt(D.flights, t, 6, red)} t={t} opacity={1} dynamic />
        </>
      );
    }
    case 'plane':
    case 'plane-glide':
    case 'plane-lift': {
      const eng = 1 - phase(t, W('potencia', 'perderiam') - 0.3, W('potencia', 'perderiam') + 1.2);
      const drop = Math.max(0, t - W('potencia', 'perderiam')) * 0.3;
      const pitch = -0.06 * (1 - eng);
      const cam: V3 = id === 'plane' ? orbit(lerp(34, 26, phase(L, 0, 6)), 0.14, lerp(0.9, 1.5, phase(L, 0, 7)), [0, -drop, 0])
        : id === 'plane-glide' ? orbit(lerp(30, 24, phase(L, 0, 4)), 0.05, Math.PI / 2 + 0.25, [0, -drop, 0])
        : orbit(20, 0.35, 2.5 + L * 0.06, [0, -drop, 0]);
      const lift = id === 'plane-lift' ? phase(L, 0.3, 1.2, ease.outBack) : 0;
      return (
        <>
          <DCam L={L} t={t} pos={cam} target={[0, -drop, 0]} fov={45} />
          <Day sky="#6fb6f0" fog={[80, 400]} />
          <Glow position={[-300, 60, -400]} size={260} color="#fff1c8" opacity={0.35} fall={4} />
          <Particles data={D.cl} t={t} position={[0, -18 - drop * 0.6, ((t * 18) % 200) - 100]} opacity={0.9} />
          <Plane t={t} position={[0, -drop, 0]} rotation={[pitch, 0, Math.sin(t * 0.7) * 0.04]} engines={eng} />
          {lift > 0 && [-3.5, 3.5].map((x) => (
            <group key={x} position={[x, -drop + 0.4, 0.2]} scale={[1, lift, 1]}>
              <mesh position={[0, 1.6, 0]}><cylinderGeometry args={[0.18, 0.18, 3.2, 10]} /><meshBasicMaterial color="#3fe08a" toneMapped={false} /></mesh>
              <mesh position={[0, 3.5, 0]}><coneGeometry args={[0.5, 0.9, 14]} /><meshBasicMaterial color="#3fe08a" toneMapped={false} /></mesh>
            </group>
          ))}
        </>
      );
    }
    case 'cockpit': {
      const tension = phase(L, 0, 0.8);
      return (
        <>
          <DCam L={L} t={t} pos={[0.3 + Math.sin(t * 7) * 0.02, 2.35, 4.2]} target={[0, 1.5, -2]} fov={58} />
          <color attach="background" args={['#7fbaf0']} />
          <hemisphereLight args={['#dceeff', '#3a3f48', 0.9]} />
          <directionalLight position={[0, 6, -10]} intensity={1.6} />
          <Particles data={D.cl} t={t} position={[0, -12, ((t * 30) % 200) - 160]} opacity={0.9} />
          <Cockpit t={t} alarm={1} looks={[D.people[1], D.people[5]]} tension={tension} />
        </>
      );
    }
    case 'ocean-surface': {
      const dive = phase(L, 1.7, 2.45, ease.in);
      return (
        <>
          <DCam L={L} t={t} pos={[0, lerp(6, -1, dive), 30 - L * 7]} target={[0, lerp(2, -6, dive), -L * 7]} fov={55} />
          <Day sky={dive > 0.6 ? '#0b4f7a' : '#8fd0ff'} fog={[60, 200]} />
          <Sea t={t} color="#0a5aa6" />
        </>
      );
    }
    case 'ocean':
    case 'ocean-suffer': {
      const dis = 1 - phase(t, W('sofreriam', 'desaparecesse') - 0.3, W('sofreriam', 'desaparecesse') + 1);
      const vigor = lerp(1, 0.3, phase(t, W('sofreriam', 'sofreriam') - 0.5, E('sofreriam')));
      const redK = id === 'ocean-suffer' ? phase(t, W('sofreriam', 'sofreriam') - 0.4, E('sofreriam')) : 0;
      return (
        <>
          <DCam L={L} t={t} pos={orbit(lerp(22, 15, phase(L, 0, 6)), 0.08, 0.3 + t * 0.05, [0, 0, 0])} target={[0, 1, 0]} fov={52} />
          <Lights k={0.7} />
          <color attach="background" args={['#042a45']} />
          <Glow position={[0, 30, -40]} size={160} color="#1f8fd0" opacity={0.6} fall={2.5} />
          <Glow position={[0, -20, -60]} size={200} color="#03203a" opacity={0.7} fall={2} />
          {[-12, -4, 6, 14].map((x, i) => <Glow key={i} position={[x, 18, -20]} size={50} color="#8fdcff" opacity={0.08 + 0.04 * Math.sin(t + i)} fall={3} stretch={[0.12, 1]} />)}
          <Particles data={bubblesAt(D.bub, t, dis)} t={t} opacity={1} dynamic />
          <Fish s={D.school} t={t} vigor={vigor} />
          {redK > 0 && <Glow size={60} color="#ff2a3a" opacity={0.25 * redK * (0.7 + 0.3 * Math.sin(t * 6))} fall={2} />}
        </>
      );
    }
    case 'countdown':
    case 'stopwatch': {
      const secs = id === 'countdown' ? keys(t, [[B('retorna'), 4.2], [BACK(), 5]], (x) => x) : Math.min(5, Math.max(0, (t - B('detalhe') - 1.2) * 1.4));
      const alarm = id === 'countdown' ? phase(t, BACK() - 0.6, BACK() - 0.1) : 0;
      return (
        <>
          <DCam L={L} t={t} pos={[Math.sin(t * 0.5) * 1.5, 0.5, lerp(11, 8.5, phase(L, 0, 3))]} target={[0, 0.3, 0]} fov={45} />
          <color attach="background" args={[id === 'countdown' ? '#101a2c' : '#14213a']} />
          <hemisphereLight args={['#ffffff', '#445566', 1.2]} />
          <directionalLight position={[4, 6, 8]} intensity={2} />
          {stars(D, t, 0.35)}
          <Stopwatch secs={secs} t={t} alarm={alarm} />
        </>
      );
    }
    case 'earth-alert': {
      return (
        <>
          <DCam L={L} t={t} pos={orbit(lerp(18, 15, phase(L, 0, 4)), 0.3, 2.9 + t * 0.02)} target={[0, 0, 0]} fov={42} />
          {stars(D, t)}
          <Earth t={t} radius={6} sun={[0.25, 0.1, 1]} spin={1.6} lights={1} />
          <AlertPings t={t} a={W('acidentes', 'falhas') - 0.3} />
        </>
      );
    }
  }
  return null;
}

/** marcadores vermelhos pulsando sobre a Terra (acidentes, incêndios, falhas) */
const PINGS: V3[] = Array.from({ length: 26 }, (_, i) => {
  const lat = Math.sin(i * 12.9898) * 0.9, lon = i * 2.39996 + 2.6;
  return [Math.cos(lat) * Math.sin(lon) * 6.05, Math.sin(lat) * 6.05, Math.cos(lat) * Math.cos(lon) * 6.05];
});
const AlertPings: React.FC<{ t: number; a: number }> = ({ t, a }) => (
  <>
    {PINGS.map((p, i) => {
      const k = clamp01((t - a - i * 0.08) / 0.3);
      const pulse = 0.6 + 0.4 * Math.sin(t * 6 + i);
      return <Glow key={i} position={p} size={0.5 * k * (1 + 0.3 * pulse)} color="#ff3b4f" opacity={k * pulse} fall={6} />;
    })}
  </>
);
