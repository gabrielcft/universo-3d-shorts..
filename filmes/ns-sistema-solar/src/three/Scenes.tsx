// Cenas 3D do filme, escolhidas pelo instante t (segundos) e sincronizadas com a narração.
import React, { useMemo } from 'react';
import { Cam, Particles, Glow, V3 } from './kit';
import { starShell } from './cosmos';
import { NeutronStar, Grid, cityLights } from './objects';
import { Earth, Sun, SolarSystem, makeBelt, beltAt, makeDebris, debrisAt, rogues, planetPos } from './world';
import { B, E, W, keys, phase, lerp, ease, clamp01 } from '../timeline';

const orbit = (dist: number, el: number, az: number, target: V3 = [0, 0, 0]): V3 => [
  target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az),
];
const shake = (t: number, k: number): V3 => [Math.sin(t * 63) * k, Math.sin(t * 71 + 1) * k, Math.sin(t * 57 + 2) * k];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** trajetória da estrela de nêutrons no mapa (0 = além do Cinturão de Kuiper, 1 = perto da Terra) */
export const nsPath = (p: number): V3 => {
  const P0: V3 = [118, 6, -78], P1: V3 = [46, 2, 18], P2: V3 = [12, 0, 4];
  const u = clamp01(p), a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u;
  return [a * P0[0] + b * P1[0] + c * P2[0], a * P0[1] + b * P1[1] + c * P2[1], a * P0[2] + b * P1[2] + c * P2[2]];
};

/** instante do momento da destruição da Terra */
export const DESTROY = () => W('destruir', 'destruir') - 0.15;

/** Qual "plano" está no ar (cortes secos entre eles). */
export function shotAt(t: number) {
  const cuts: [string, number][] = [
    ['ns-cold', 0],
    ['earth-morning', B('manha') - 0.1],
    ['ns-close', B('comum') - 0.1],
    ['ns-toward', B('pior') - 0.1],
    ['map-detect', B('telescopios') - 0.1],
    ['earth-night', B('noticia') - 0.1],
    ['map-calc', B('governos') - 0.1],
    ['earth-night2', B('redes') - 0.1],
    ['belt-perturb', B('perturba') - 0.1],
    ['grid', B('influencia') - 0.1],
    ['map-orbits', B('serios') - 0.1],
    ['map-track', B('tempo') - 0.1],
    ['sky', B('ceu') - 0.1],
    ['tide', B('mare') - 0.1],
    ['radiation', B('radiacao') - 0.1],
    ['news-earth', B('tv') - 0.1],
    ['map-calc2', B('calculos') - 0.1],
    ['dark', B('pior2') - 0.1],
    ['orbit-shift', B('destruir') - 0.1],
    ['destroy', DESTROY()],
    ['ns-city', B('absurda') - 0.1],
    ['ns-hero', W('absurda', 'possui') - 0.1],
    ['pullback', B('ameaca') - 0.1],
    ['unknown', B('final') - 0.1],
  ];
  let cur = cuts[0];
  for (const c of cuts) if (t >= c[1]) cur = c;
  return { id: cur[0], t0: cur[1], local: t - cur[1] };
}

export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const stars = useMemo(() => starShell(6000, 700), []);
  const far = useMemo(() => starShell(5000, 2400, 4), []);
  const belt = useMemo(() => makeBelt(), []);
  const debris = useMemo(() => makeDebris(), []);
  const city = useMemo(() => cityLights(), []);
  const rog = useMemo(() => rogues(), []);
  const shot = shotAt(t);
  const L = shot.local;

  switch (shot.id) {
    // ---------------- ABERTURA ----------------
    case 'ns-cold': {
      const d = keys(t, [[0, 16], [E('titulo'), 11]]);
      return (
        <>
          <Cam pos={orbit(d, 0.18, 0.6 + t * 0.12)} target={[0, 0, 0]} fov={45} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.8} />
          <NeutronStar t={t} spin={t * 2.2} field={phase(t, 0.3, 1.6)} beams={phase(t, 1.2, 2.2)} glow={0.55} />
        </>
      );
    }
    case 'earth-morning': {
      const blip = phase(t, W('manha', 'aproximando') - 0.2, W('manha', 'aproximando') + 0.6);
      return (
        <>
          <Cam pos={orbit(lerp(23, 18, phase(L, 0, 8)), 0.15, -0.5 + L * 0.03)} target={[0, 0, 0]} fov={42} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.7} />
          <Sun t={t} position={[-260, 60, 120]} radius={4} glow={0.8} />
          <Earth t={t} radius={6} sun={[-160, 60, 200]} spin={0.8 + t * 0.02} />
          {/* um ponto azul novo no céu */}
          <Glow position={[-70, 38, -150]} size={10} color="#8fc7ff" opacity={0.9 * blip * (0.75 + 0.25 * Math.sin(t * 6))} fall={9} />
        </>
      );
    }
    case 'ns-close': {
      const d = keys(L, [[0, 15], [E('ns') - B('comum'), 10.5]]);
      return (
        <>
          <Cam pos={orbit(d, 0.25 - L * 0.01, 2.2 + L * 0.09)} target={[0, 0, 0]} fov={45} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.8} />
          <NeutronStar t={t} spin={t * 2.2} field={1} beams={0.9} glow={0.45} />
        </>
      );
    }
    case 'ns-toward': {
      // atrás da estrela, olhando para o Sol lá na frente: ela avança, as estrelas passam
      const z = -L * 6;
      return (
        <>
          <Cam pos={[2.6, 1.8, 9 + z]} target={[0, 0, -40 + z]} fov={55} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.8} position={[0, 0, z * 0.5]} />
          <Sun t={t} position={[0, -6, -900]} radius={3} glow={0.7} />
          <NeutronStar t={t} position={[0, 0, z]} spin={t * 2.2} field={1} beams={0.6} glow={0.5} />
        </>
      );
    }

    // ---------------- DESCOBERTA ----------------
    case 'map-detect': {
      const ns = nsPath(0.02 + 0.06 * phase(t, B('telescopios'), E('conclusao')));
      const zoom = phase(t, W('conclusao', 'conclusão') - 1, E('conclusao') - 0.3);
      const target: V3 = [lerp(20, ns[0], zoom), 0, lerp(-10, ns[2], zoom)];
      const dist = lerp(lerp(190, 160, phase(L, 0, 6)), 30, zoom);
      const revealed = phase(t, W('conclusao', 'nêutrons') - 0.2, W('conclusao', 'nêutrons') + 0.5);
      return (
        <>
          <Cam pos={orbit(dist, lerp(0.95, 0.5, zoom), -0.25 + L * 0.01, target)} target={target} fov={46} />
          <Particles data={far} t={t} twinkle={1} opacity={0.6} />
          <SolarSystem t={t} />
          <Particles data={beltAt(belt, t, null, 0)} t={t} opacity={0.8} dynamic />
          <Glow position={ns} size={7 + 3 * Math.sin(t * 5)} color={revealed > 0.5 ? '#8fc7ff' : '#ff5a4a'} opacity={0.9} fall={6} />
          {revealed > 0.01 && <NeutronStar t={t} position={ns} radius={1.2} spin={t * 2} field={revealed} beams={revealed * 0.5} glow={revealed} />}
        </>
      );
    }
    case 'map-calc':
    case 'map-calc2': {
      const second = shot.id === 'map-calc2';
      const p0 = second ? 0.8 : 0.1;
      const ns = nsPath(p0);
      const target: V3 = second ? [8, 0, 4] : [30, 0, -10];
      const dist = second ? lerp(52, 40, phase(L, 0, 5)) : lerp(170, 140, phase(L, 0, 6));
      // leque de trajetórias possíveis (convergem quando os cálculos melhoram)
      const conv = second ? phase(L, 0.5, 4) : phase(L, 1, 5) * 0.4;
      const fan = Array.from({ length: 13 }, (_, i) => (i - 6) / 6);
      return (
        <>
          <Cam pos={orbit(dist, second ? 0.75 : 0.9, -0.3 + L * 0.015, target)} target={target} fov={46} />
          <Particles data={far} t={t} twinkle={1} opacity={0.6} />
          <SolarSystem t={t} highlight={2} />
          {!second && <Particles data={beltAt(belt, t, null, 0)} t={t} opacity={0.7} dynamic />}
          {fan.map((f, i) => {
            const spread = f * (1 - conv) * 0.9;
            return Array.from({ length: 22 }, (_, k) => {
              const u = p0 + (1 - p0) * (k / 21) * 1.15;
              const p = nsPath(u);
              const off = spread * (u - p0) * 40;
              const vis = clamp01((L * 0.9 - (k / 21) * 1.2) * 2);
              const main = Math.abs(f) < 0.2;
              return <Glow key={`${i}-${k}`} position={[p[0] - off * 0.5, 0, p[2] + off]} size={second ? 0.7 : 1.6} color={main ? '#ff6a4a' : '#4fe3ff'} opacity={0.55 * vis * (main ? 1 : 0.55)} fall={6} />;
            });
          })}
          <NeutronStar t={t} position={ns} radius={second ? 0.6 : 1.4} spin={t * 2} field={0.6} beams={0.3} glow={1} />
        </>
      );
    }
    case 'earth-night':
    case 'earth-night2':
    case 'news-earth': {
      const v = shot.id === 'earth-night' ? 0 : shot.id === 'earth-night2' ? 1 : 2;
      const d = [lerp(22, 17, phase(L, 0, 6)), lerp(17, 14, phase(L, 0, 12)), lerp(20, 16, phase(L, 0, 10))][v];
      return (
        <>
          <Cam pos={orbit(d, [0.25, 0.3, 0.1][v], [2.6, 4.1, 2.9][v] + L * 0.02)} target={[0, v === 1 ? 1 : 0, 0]} fov={42} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.7} />
          <Earth t={t} radius={6} sun={v === 1 ? [0.6, 0.15, -0.8] : [0.25, 0.1, 1]} spin={1.6 + t * 0.02} lights={1} />
          <Sun t={t} position={[150, 30, 600]} radius={5} glow={0.35} />
        </>
      );
    }
    case 'belt-perturb': {
      const ns = nsPath(0.18 + 0.1 * phase(t, B('perturba'), E('perturba') + 0.5));
      const k = phase(t, B('perturba') + 1, E('perturba'), ease.inOut);
      const target: V3 = [ns[0], 0, ns[2]];
      return (
        <>
          <Cam pos={orbit(lerp(42, 34, phase(L, 0, 7)), 0.35, -0.8 + L * 0.03, target)} target={target} fov={50} />
          <Particles data={far} t={t} twinkle={1} opacity={0.6} />
          <Particles data={beltAt(belt, t, ns, k)} t={t} opacity={1} dynamic />
          <NeutronStar t={t} position={ns} radius={1.3} spin={t * 2} field={1} beams={0.5} glow={1.1} />
          <Sun t={t} radius={1.6} glow={0.6} />
        </>
      );
    }
    case 'grid': {
      const len = E('influencia') - B('influencia');
      const ns = nsPath(0.28 + 0.12 * phase(L, 0, len));
      const depth = lerp(6, 16, phase(L, 0, len));
      return (
        <>
          <Cam pos={orbit(lerp(120, 95, phase(L, 0, 5)), 0.42, -0.9 + L * 0.03, [25, -8, -5])} target={[25, -8, -5]} fov={48} />
          <Particles data={far} t={t} twinkle={1} opacity={0.5} />
          <group position={[ns[0], 0, ns[2]]}>
            <Grid depth={depth} size={170} y={-6} soft={9} opacity={0.75} color="#4fa8ff" />
          </group>
          <SolarSystem t={t} />
          <NeutronStar t={t} position={[ns[0], -6 - depth + 2.5, ns[2]]} radius={1.8} spin={t * 2} field={0.8} beams={0.4} glow={1.2} />
        </>
      );
    }
    case 'map-orbits':
    case 'map-track': {
      const track = shot.id === 'map-track';
      const p = track ? 0.52 + 0.14 * phase(L, 0, 6) : 0.42 + 0.1 * phase(t, B('serios'), E('orbitas'));
      const ns = nsPath(p);
      const k = track ? 0.8 : phase(t, B('orbitas'), E('orbitas'));
      const ep = planetPos(2, t);
      const gap = Math.hypot(ns[0] - ep[0], ns[2] - ep[2]);
      const target: V3 = track ? [(ns[0] + ep[0]) / 2, 0, (ns[2] + ep[2]) / 2] : [10, 0, 0];
      return (
        <>
          <Cam pos={track ? orbit(gap * lerp(1.5, 1.25, phase(L, 0, 6)), 0.75, 0.9 + L * 0.03, target) : orbit(lerp(115, 95, phase(L, 0, 8)), 0.85, -0.2 + L * 0.02, target)} target={target} fov={48} />
          <Particles data={far} t={t} twinkle={1} opacity={0.6} />
          <SolarSystem t={t} pull={ns} pullK={k} warp={k * 0.22} warpAng={Math.atan2(ns[2], ns[0])} highlight={track ? 2 : -1} />
          <Particles data={beltAt(belt, t, ns, 0.3)} t={t} opacity={0.6} dynamic />
          <NeutronStar t={t} position={ns} radius={track ? 0.9 : 1.6} spin={t * 2} field={1} beams={0.5} glow={1.1} />
        </>
      );
    }

    // ---------------- NA TERRA ----------------
    case 'sky': {
      // câmera no chão (à noite), olhando para o céu
      const look = keys(t, [[B('ceu'), 0.15], [B('problema'), 0.35], [E('problema'), 0.42]]);
      const zoom = phase(t, W('problema', 'pequena') - 0.3, E('problema'));
      return (
        <>
          <Cam pos={[0, 0.25, 0]} target={[Math.sin(L * 0.04) * 8, 30 * look, -60]} fov={lerp(62, 20, zoom)} near={0.05} />
          <Particles data={stars} t={t} twinkle={1.4} opacity={1} />
          <Glow position={[0, 6, -1500]} size={900} color="#1a3a7a" opacity={0.35} fall={3} />
          {(() => {
            const tg: V3 = [Math.sin(L * 0.04) * 8, 30 * look, -60];
            const fov = lerp(62, 20, zoom), dist = Math.hypot(tg[0], tg[1] - 0.25, tg[2]);
            const off = dist * Math.tan((fov * Math.PI) / 360) * (200 / 960);
            return <Glow position={[tg[0], tg[1] + off, tg[2]]} size={dist * Math.tan((fov * Math.PI) / 360) * 0.03} color="#b8dcff" opacity={0.95} fall={9} />;
          })()}
        </>
      );
    }
    case 'tide': {
      const len = E('mare') - B('mare');
      const tide = 0.36 * phase(L, 0.3, len * 0.8);
      const q0 = W('mare', 'terremotos') - 0.2;
      const quake = clamp01((t - q0) / 0.3) * (0.6 + 0.4 * Math.sin(t * 9));
      const ocean = phase(t, W('mare', 'oceanos') - 0.4, W('mare', 'oceanos') + 0.6);
      const crack = 0.6 * phase(t, q0, E('mare'));
      const nsPos: V3 = [lerp(-34, -17, phase(L, 0, len)), 3, -4];
      return (
        <>
          <Cam pos={add(orbit(lerp(26, 22, phase(L, 0, len)), 0.12, 0.2 + L * 0.015, [-8, 0, -1]), shake(t, quake * 0.25))} target={[-8, 0, -1]} fov={50} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.7} />
          <Earth t={t} radius={5} sun={nsPos} spin={2.4 + t * 0.03} tideDir={nsPos} tide={tide} quake={quake} crack={crack} ocean={ocean} />
          <NeutronStar t={t} position={nsPos} radius={0.9} spin={t * 2.2} field={1} beams={0.6} glow={1.4} />
        </>
      );
    }
    case 'radiation': {
      const sweep = t * 1.1;
      return (
        <>
          <Cam pos={orbit(lerp(10, 8, phase(L, 0, 5)), 0.15, 1.1 + L * 0.04)} target={[-2, 0, -6]} fov={50} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.7} />
          <NeutronStar t={t} radius={0.8} spin={sweep} tilt={1.0} field={1} beams={1.4} glow={1.6} />
          <Earth t={t} position={[-9, -1, -22]} radius={3.2} sun={[9, 1, 22]} spin={2 + t * 0.03} crack={0.15} />
          <Glow position={[-9, -1, -22]} size={12} color="#a070ff" opacity={0.25 + 0.2 * Math.max(0, Math.sin(sweep))} fall={4} />
        </>
      );
    }

    // ---------------- FINAL ----------------
    case 'dark': {
      return (
        <>
          <Cam pos={[0, 0, lerp(30, 18, phase(L, 0, 3))]} target={[0, 0, 0]} fov={40} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.35} />
          <NeutronStar t={t} spin={t * 2} field={0.5} beams={0.3} glow={0.7} opacity={0.8} />
        </>
      );
    }
    case 'orbit-shift': {
      // a Terra é desviada da órbita pela passagem da estrela
      const u = phase(L, 0, DESTROY() - B('destruir'), ease.in);
      const e0 = planetPos(2, t);
      const ns: V3 = [lerp(26, 13, u), 0, lerp(-14, 2, u)];
      const ep: V3 = [lerp(e0[0], ns[0] - 1.5, u * u * 0.6), 0, lerp(e0[2], ns[2] - 1, u * u * 0.6)];
      return (
        <>
          <Cam pos={orbit(lerp(46, 34, u), 0.8, -0.2 + L * 0.02, [6, 0, 0])} target={[6, 0, 0]} fov={48} />
          <Particles data={far} t={t} twinkle={1} opacity={0.6} />
          <Sun t={t} radius={1.6} />
          <Glow position={ep} size={4} color="#4fe3ff" opacity={0.8} fall={5} />
          <Earth t={t} position={ep} radius={0.7} sun={[-ep[0], 0, -ep[2]]} spin={t * 0.1} tideDir={[ns[0] - ep[0], 0, ns[2] - ep[2]]} tide={u * 0.4} crack={u * 0.5} />
          {Array.from({ length: 30 }, (_, k) => {
            const a = (k / 30) * Math.PI * 2;
            return <Glow key={k} position={[Math.cos(a) * 10.5, 0, Math.sin(a) * 10.5]} size={0.5} color="#4fe3ff" opacity={0.35} fall={6} />;
          })}
          <NeutronStar t={t} position={ns} radius={0.9} spin={t * 2} field={1} beams={0.6} glow={1.3} />
        </>
      );
    }
    case 'destroy': {
      const u = phase(L, 0, B('absurda') - DESTROY() - 0.3, (x) => 1 - Math.pow(1 - clamp01(x), 2));
      const nsPos: V3 = [-9, 1.5, -4];
      return (
        <>
          <Cam pos={add(orbit(lerp(15, 24, u), 0.2, 0.4 + L * 0.03, [-3, 0, 0]), shake(t, 0.35 * Math.exp(-L * 0.8)))} target={[-3, 0, 0]} fov={48} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.7} />
          {u < 0.08 && <Earth t={t} radius={3} sun={nsPos} tideDir={nsPos} tide={0.4 + u * 4} crack={1} quake={1} />}
          <Particles data={debrisAt(debris, Math.max(0, u - 0.03), [0, 0, 0], nsPos, 3)} t={t} opacity={1} dynamic />
          <Glow size={lerp(14, 4, u)} color="#ff7a2a" opacity={0.5 * (1 - u)} fall={4} />
          <NeutronStar t={t} position={nsPos} radius={0.8} spin={t * 2} field={1} beams={0.6} glow={1.4} />
        </>
      );
    }
    case 'ns-city': {
      // ~20 km de diâmetro sobre uma cidade grande (~28 km de largura)
      return (
        <>
          <Cam pos={orbit(lerp(95, 82, phase(L, 0, 4)), 0.38, 0.3 + L * 0.04, [0, 5, 0])} target={[0, 5, 0]} fov={46} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.5} />
          <Particles data={city} t={t} opacity={1} />
          <NeutronStar t={t} position={[0, 11, 0]} radius={10} spin={t * 1.5} field={0.3} beams={0} glow={0.1} />
        </>
      );
    }
    case 'ns-hero': {
      return (
        <>
          <Cam pos={orbit(lerp(13, 10, phase(L, 0, 5)), 0.2, 4 + L * 0.1)} target={[0, 0, 0]} fov={45} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.8} />
          <NeutronStar t={t} spin={t * 2.2} field={1} beams={1} glow={0.6} />
        </>
      );
    }
    case 'pullback': {
      const k = phase(L, 0, E('ameaca') - B('ameaca'), ease.inOut);
      const d = Math.exp(lerp(Math.log(7), Math.log(260), k));
      const e = planetPos(2, t);
      const target: V3 = [lerp(e[0], 15, k), 0, lerp(e[2], 0, k)];
      return (
        <>
          <Cam pos={orbit(d, lerp(0.2, 0.9, k), 0.4, target)} target={target} fov={46} near={0.02} />
          <Particles data={far} t={t} twinkle={1} opacity={0.6} />
          <SolarSystem t={t} highlight={2} />
          <Particles data={beltAt(belt, t, null, 0)} t={t} opacity={0.7} dynamic />
        </>
      );
    }
    case 'unknown': {
      return (
        <>
          <Cam pos={[0, 0, 40 - L * 1.2]} target={[0, 0, -100 - L * 1.2]} fov={55} />
          <Particles data={stars} t={t} twinkle={1} opacity={0.7} />
          {Array.from({ length: rog.p.length / 3 }, (_, i) => {
            const blue = i % 9 === 0;
            return <Glow key={i} position={[rog.p[i * 3] + rog.v[i * 3] * L, rog.p[i * 3 + 1] + rog.v[i * 3 + 1] * L, rog.p[i * 3 + 2] + rog.v[i * 3 + 2] * L]} size={blue ? 18 : 11} color={blue ? '#8fc7ff' : '#e0d0c0'} opacity={1} fall={8} />;
          })}
        </>
      );
    }
  }
  return null;
};
