// Cenas 3D do filme, escolhidas pelo instante t (segundos) e sincronizadas com a narração.
import React, { useMemo } from 'react';
import { Cam, Particles, Glow, Shell, V3 } from './kit';
import { Star, Sky } from './Star';
import { Ball, NeutronStar, SugarCube, Grid, cityLights, makeEjecta, ejectaAt, ShockRing } from './objects';
import { milkyWay, deepField, starShell } from './cosmos';
import { B, E, W, keys, phase, lerp, ease, clamp01, VO_END } from '../timeline';

const orbit = (dist: number, el: number, az: number, target: V3 = [0, 0, 0]): V3 => [
  target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az),
];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
/** tremor de câmera determinístico */
const shake = (t: number, amp: number): V3 => [
  amp * (Math.sin(t * 37.1) * 0.6 + Math.sin(t * 61.7) * 0.4), amp * (Math.sin(t * 29.3 + 1.0) * 0.6 + Math.sin(t * 53.9) * 0.4), amp * Math.sin(t * 41.3 + 2.0) * 0.5,
];
/** a fatia aberta da estrela fica virada para a câmera (um pouco de lado, para ver as duas faces) */
const faceCut = (camAz: number) => Math.PI / 2 - camAz + 0.45;

/** instante da explosão */
export const BOOM = () => B('supernova') + 0.25;

/** Qual "plano" está no ar (cortes secos entre eles). */
export function shotAt(t: number) {
  const cuts: [string, number][] = [
    ['star-intro', 0],
    ['galaxy-sn', W('precisar', 'explosão') - 0.1],
    ['star-orbit', B('avental') - 0.1],
    ['star-ingred', B('ingred') - 0.1],
    ['star-timelapse', B('ing2') - 0.1],
    ['gravity', B('ing3') - 0.1],
    ['star-cut', B('ing4') - 0.1],
    ['far', B('atencao') - 0.1],
    ['cook', B('cozinhar') - 0.1],
    ['iron', B('problema') - 0.1],
    ['collapse', B('importante') - 0.1],
    ['micro', B('neutrons') - 0.1],
    ['supernova', B('supernova') - 0.1],
    ['remnant', B('estabiliza') - 0.1],
    ['ns-reveal', B('resultado') - 0.1],
    ['sugar', B('acucar') - 0.1],
    ['city', B('tamanho') - 0.1],
    ['ns-hero', B('pronta') - 0.1],
    ['pulsar', B('pulsar') - 0.1],
    ['pullback', B('saber') - 0.1],
  ];
  let cur = cuts[0];
  for (const c of cuts) if (t >= c[1]) cur = c;
  return { id: cur[0], t0: cur[1], local: t - cur[1] };
}

// pares próton + elétron que viram nêutrons
const PAIRS = Array.from({ length: 12 }, (_, i) => {
  const a = i * 2.399, r = 0.9 + (i % 4) * 0.55, y = ((i * 37) % 11) / 11 - 0.5;
  return { p: [Math.cos(a) * r, y * 2.2, Math.sin(a) * r * 0.8] as V3, e: [Math.cos(a + 1.3) * (r + 2.2), y * 2.2 + 1.2, Math.sin(a + 1.3) * (r + 2.2)] as V3, d: i * 0.045 };
});

export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const mw = useMemo(() => milkyWay(), []);
  const deep = useMemo(() => deepField(), []);
  const city = useMemo(() => cityLights(), []);
  // fundo estrelado em pontos: nas cenas com partículas o céu do shader da estrela deixava a imagem preta
  const stars = useMemo(() => starShell(6000, 700), []);
  const ej = useMemo(() => makeEjecta(), []);
  const shot = shotAt(t);
  const L = shot.local;

  switch (shot.id) {
    // ---------------- 01 · INTRODUÇÃO ----------------
    case 'star-intro': {
      const dist = keys(t, [[0, 160], [B('precisar'), 60], [W('precisar', 'explosão'), 50]], ease.out);
      const az = -0.5 + t * 0.03;
      return <><Cam pos={orbit(dist, 0.1, az)} target={[0, 0, 0]} fov={48} /><Star t={t} R={10} sky={0.3} /></>;
    }
    case 'galaxy-sn': {
      const sn = phase(t, W('precisar', 'explosão') + 0.1, W('precisar', 'ofuscar') + 0.25, ease.outExpo);
      const decay = Math.exp(-Math.max(0, t - W('precisar', 'galáxia') - 0.4) * 0.8);
      const p: V3 = [13, 0.3, -7];
      return (
        <>
          <Cam pos={orbit(80 - L * 2, 0.62, 0.9 + L * 0.04)} target={[2, 0, -1]} fov={50} />
          <Particles data={stars} t={t} opacity={0.7} twinkle={0.3} />
          <Particles data={mw} t={t} opacity={0.32} twinkle={0.3} />
          <Glow position={[0, 0, 0]} size={16} color="#ffd9a0" opacity={0.25} fall={5} />
          <Glow position={p} size={2 + 14 * sn * decay} color="#ffffff" opacity={1.2 * sn * decay} fall={7} />
          <Glow position={p} size={1 + 6 * sn * decay} color="#bfe0ff" opacity={1.6 * sn * decay} fall={4} />
        </>
      );
    }
    case 'star-orbit': {
      const az = 0.6 + L * 0.12;
      return <><Cam pos={orbit(46 - L * 1.2, 0.18, az)} target={[0, 0, 0]} fov={50} roll={0.04} /><Star t={t} R={10} sky={0.28} /></>;
    }
    // ---------------- 02 · INGREDIENTES ----------------
    case 'star-ingred': {
      const az = 0.25 + L * 0.03;
      const sun = phase(t, W('ing1', 'massa') - 0.3, W('ing1', 'sol'), ease.outBack);
      return (
        <>
          <Cam pos={orbit(52, 0.08, az, [6, 0, 0])} target={[6, 0, 0]} fov={46} />
          <Star t={t} R={10} sky={0.3} />
          <group position={[20, 1, 6]}>
            <Glow size={9 * sun} color="#ffd36b" opacity={0.9 * sun} fall={5} />
            <Ball radius={1.2 * sun} color="#ffd36b" rim="#fff2c0" emit={0.9} t={t} noise={0.3} />
          </group>
        </>
      );
    }
    case 'star-timelapse': {
      const az = 1.2 + L * 0.55;
      return <><Cam pos={orbit(40, 0.25, az)} target={[0, 0, 0]} fov={50} /><Star t={t * 3} R={10} gran={4} sky={0.25} /></>;
    }
    case 'gravity': {
      const d = phase(t, B('ing3') + 0.1, W('ing3', 'gravidade') + 0.4, ease.outBack);
      return (
        <>
          <Cam pos={orbit(56 - L * 2, 0.42, 0.3 + L * 0.05, [0, -6, 0])} target={[0, -6, 0]} fov={50} />
          <Star t={t} R={6} sky={0.22} corona={0.8} />
          <Grid depth={16 * d} y={-8} size={90} soft={7} opacity={0.75} />
        </>
      );
    }
    case 'star-cut': {
      const az = 0.5 + L * 0.06;
      const cut = phase(t, B('ing4') + 0.1, W('ing4', 'pitada') + 0.2);
      const fe = phase(t, W('ing4', 'ferro') - 0.1, W('ing4', 'núcleo') + 0.2, ease.outBack);
      return <><Cam pos={orbit(lerp(46, 34, cut), 0.32, az)} target={[0, 0, 0]} fov={50} /><Star t={t} R={10} cut={cut} cutAz={faceCut(az)} onion={1} fe={fe * 0.9} sky={0.25} /></>;
    }
    case 'far': {
      const dist = lerp(60, 170, phase(t, B('atencao'), E('atencao') + 0.3, ease.inOut));
      return <><Cam pos={orbit(dist, 0.15, 1.6 + L * 0.02)} target={[0, 0, 0]} fov={46} /><Star t={t} R={10} sky={0.35} /></>;
    }
    // ---------------- 03 · PASSO 1: COZIMENTO ----------------
    case 'cook': {
      const az = -0.3 + L * 0.05;
      const cut = phase(t, B('cozinhar') + 0.2, E('cozinhar'));
      const onion = phase(t, B('fusao') + 0.4, E('fusao') - 0.3, (x) => clamp01(x));
      return <><Cam pos={orbit(lerp(46, 34, phase(t, B('cozinhar'), E('fusao'))), 0.3, az)} target={[0, 0, 0]} fov={50} /><Star t={t} R={10} cut={cut} cutAz={faceCut(az)} onion={onion} fe={0} sky={0.25} /></>;
    }
    case 'iron': {
      const az = 0.35 + L * 0.03;
      const fe = phase(t, W('problema', 'ferro') - 0.2, E('ferro'), (x) => clamp01(x));
      const warn = phase(t, B('perde'), B('perde') + 1.2);
      const dist = keys(t, [[B('problema'), 32], [W('problema', 'ferro'), 22], [E('perde'), 15]]);
      return <><Cam pos={add(orbit(dist, 0.3, az), shake(t, warn * 0.05))} target={[0, 0, 0]} fov={50} /><Star t={t} R={10} cut={1} cutAz={faceCut(az)} onion={1} fe={0.35 + 0.95 * fe} warn={warn} sky={0.25} /></>;
    }
    // ---------------- 04 · PASSO 2: O COLAPSO ----------------
    case 'collapse': {
      const az = 0.5 + L * 0.02;
      const k = phase(t, W('gravidade', 'agir') - 0.1, E('desaba') + 0.1, ease.in);
      const dist = keys(t, [[B('importante'), 15], [W('gravidade', 'agir'), 14], [E('desaba'), 11]]);
      const flash = phase(t, E('desaba') - 0.3, E('desaba') + 0.15);
      return (
        <>
          <Cam pos={add(orbit(dist, 0.3, az), shake(t, 0.05 + k * 0.35))} target={[0, 0, 0]} fov={50 + k * 6} />
          <Star t={t} R={10} cut={1} cutAz={faceCut(az)} onion={1} fe={1.3} warn={1} collapse={k} bright={0.8 + flash * 1.5} sky={0.25} />
          <Glow size={3 + 10 * flash} color="#bfe0ff" opacity={flash * 1.5} fall={5} />
        </>
      );
    }
    case 'micro': {
      const m = phase(t, B('neutrons') + 0.6, W('neutrons', 'formando') + 0.4, (x) => clamp01(x));
      const az = 0.2 + L * 0.08;
      return (
        <>
          <Cam pos={add(orbit(13 - L * 0.25, 0.25, az), shake(t, 0.02))} target={[0, 0.2, 0]} fov={48} />
          <Particles data={stars} t={t} opacity={0.6} twinkle={0.3} />
          {PAIRS.map((pp, i) => {
            const raw = m * 1.5 - pp.d * 6;
            const k = clamp01(raw);
            const kk = ease.inOut(k);
            const ep: V3 = [lerp(pp.e[0], pp.p[0], kk), lerp(pp.e[1], pp.p[1], kk), lerp(pp.e[2], pp.p[2], kk)];
            const merged = raw >= 0.98;
            const after = Math.max(0, raw - 1);
            const pop = merged ? Math.exp(-after * 6) : 0;
            const nu: V3 = add(pp.p, [(pp.p[0] + 0.2) * after * 6, 12 * after, 0]);
            return (
              <group key={i}>
                <Ball position={pp.p} radius={0.36} color={merged ? '#aab4c2' : '#ff4f5e'} rim={merged ? '#e6eeff' : '#ffb0b8'} emit={merged ? 0.15 : 0.3} />
                {!merged && <><Ball position={ep} radius={0.13} color="#4fb2ff" rim="#c8ecff" emit={0.8} /><Glow position={ep} size={0.9} color="#4fb2ff" opacity={0.8} /></>}
                {merged && <Glow position={pp.p} size={0.8 + pop * 3} color="#ffffff" opacity={pop * 1.4} />}
                {merged && pop > 0.02 && <Glow position={nu} size={0.5} color="#d9fff0" opacity={pop * 1.2} />}
              </group>
            );
          })}
        </>
      );
    }
    case 'supernova':
    case 'remnant': {
      const u = t - BOOM();
      const data = ejectaAt(ej, u);
      const pre = clamp01(1 - u / 0.12);
      const shellR = 6 + 26 * (1 - Math.exp(-Math.max(0, u) * 0.7));
      const shellO = u > 0 ? Math.exp(-u * 0.35) * 0.9 : 0;
      const core = u > 0 ? Math.exp(-u * 0.9) : 0;
      const rem = shot.id === 'remnant';
      const ns = phase(t, B('estabiliza') + 0.3, E('estabiliza'));
      const dist = rem ? keys(t, [[B('estabiliza'), 130], [E('estabiliza') + 0.3, 34]], ease.inOut) : keys(t, [[B('supernova'), 46], [BOOM() + 0.6, 95], [E('pronto'), 130]], ease.out);
      const az = 0.4 + (t - B('supernova')) * 0.05;
      return (
        <>
          <Cam pos={add(orbit(dist, 0.22, az), shake(t, core * 0.9))} target={[0, 0, 0]} fov={52} />
          {u <= 0 ? <Star t={t} R={10 * (1 - 0.15 * phase(t, B('supernova'), BOOM()))} bright={0.8 + 4 * phase(t, B('supernova'), BOOM(), ease.in)} sky={0.22} exposure={1 + pre} /> : <Particles data={stars} t={t} opacity={0.7} twinkle={0.3} />}
          {u > 0 && <Particles data={data} t={t} opacity={1} dynamic maxPx={120} />}
          {u > 0 && <Shell radius={shellR} color="#ff9a6b" opacity={shellO} power={2.2} />}
          {u > 0 && <Shell radius={shellR * 0.78} color="#7fb6ff" opacity={shellO * 0.6} power={3} />}
          <ShockRing radius={shellR * 1.08} opacity={u > 0 ? Math.exp(-u * 0.6) * 0.9 : 0} />
          <Glow size={10 + 120 * core} color="#ffffff" opacity={core * 2.2} fall={6} />
          <Glow size={8 + 40 * core} color="#ffd9a0" opacity={core * 1.2} fall={3} />
          {rem && <NeutronStar t={t} radius={0.9 * ns} field={0} glow={1.4} opacity={ns} spin={t * 2} />}
        </>
      );
    }
    // ---------------- 05 · PASSO 3: COMPACTAÇÃO ----------------
    case 'ns-reveal': {
      const f = phase(t, B('resultado') + 0.5, E('resultado') + 0.3);
      return (
        <>
          <Cam pos={orbit(lerp(13, 8, phase(t, B('resultado'), E('resultado') + 0.4)), 0.2, 0.3 + L * 0.15)} target={[0, 0, 0]} fov={46} />
          <Sky t={t} sky={0.25} />
          <NeutronStar t={t} spin={t * 1.5} field={f * 0.8} />
        </>
      );
    }
    case 'sugar': {
      const heat = phase(t, W('acucar', 'bilhão') - 0.2, W('acucar', 'bilhão') + 0.3) * (1 - phase(t, E('acucar') - 0.4, E('acucar')));
      const drop = keys(t, [[B('acucar'), 3.2], [W('acucar', 'cubo') - 0.1, 0]], ease.outBack);
      return (
        <>
          <Cam pos={add(orbit(5.2 - L * 0.06, 0.32, 0.6 + L * 0.1), shake(t, heat * 0.03))} target={[0, 0, 0]} fov={42} />
          <Sky t={t} sky={0.22} />
          <NeutronStar t={t} position={[-8, 2.5, -16]} radius={1.3} spin={t} field={0.4} />
          <SugarCube t={t} position={[0, drop, 0]} size={1} rot={[0.5 + L * 0.2, 0.7 + L * 0.35, 0.1]} heat={heat} />
          <Glow size={2.6} color="#bfe0ff" opacity={0.08 + heat * 0.5} fall={4} />
        </>
      );
    }
    case 'city': {
      const appear = phase(t, W('km', 'ela') - 0.1, W('km', 'quilômetros') + 0.2, ease.outBack);
      const ring = phase(t, W('km', '20') - 0.2, W('km', 'diâmetro'));
      const dist = keys(t, [[B('tamanho'), 95], [W('km', 'ela'), 70], [E('km'), 62]]);
      return (
        <>
          <Cam pos={orbit(dist, 0.72, 0.2 + L * 0.03, [0, 4, 0])} target={[0, 4, 0]} fov={48} />
          <Particles data={stars} t={t} opacity={0.5} twinkle={0.3} />
          <Particles data={city} t={t} opacity={1} twinkle={0.2} />
          <ShockRing radius={10} opacity={ring * 0.9} rotation={[-Math.PI / 2, 0, 0]} color="#4fe3ff" />
          <NeutronStar t={t} position={[0, 14, 0]} radius={10 * appear} spin={t * 0.6} glow={0.15} opacity={clamp01(appear)} />
        </>
      );
    }
    // ---------------- 06 · PRATO PRONTO ----------------
    case 'ns-hero': {
      return (
        <>
          <Cam pos={orbit(9 - L * 0.1, 0.18 + Math.sin(L * 0.3) * 0.1, 1.2 + L * 0.12)} target={[0, 0, 0]} fov={46} roll={-0.05} />
          <Sky t={t} sky={0.25} />
          <NeutronStar t={t} spin={t * 1.2} field={1} />
        </>
      );
    }
    case 'pulsar':
    case 'pullback': {
      const beams = shot.id === 'pulsar' ? phase(t, B('pulsar') + 0.2, W('pulsar', 'feixes') + 0.2) : 1;
      const out = phase(t, B('saber'), VO_END + 2.5, ease.inOut);
      const dist = shot.id === 'pulsar' ? 15 + L * 0.3 : Math.exp(lerp(Math.log(17), Math.log(420), out));
      return (
        <>
          <Cam pos={orbit(dist, 0.16 + out * 0.3, 0.9 + t * 0.02)} target={[0, 0, 0]} fov={50} />
          <Particles data={stars} t={t} opacity={0.7} twinkle={0.3} />
          {out > 0.2 && <Particles data={deep} t={t} opacity={clamp01((out - 0.2) * 2) * 0.8} />}
          <NeutronStar t={t} spin={t * 4.2} tilt={0.5} field={0.6 * (1 - out)} beams={beams} />
        </>
      );
    }
  }
  return null;
};
