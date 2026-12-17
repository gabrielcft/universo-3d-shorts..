// Cenas 3D do filme, escolhidas pelo instante t (segundos) e sincronizadas com a narração.
import React, { useMemo } from 'react';
import { BlackHole } from './BlackHole';
import { Cam, Particles, Glow, Shell, Jet, V3 } from './kit';
import { milkyWay, starShell, cluster, deepField, starKnots, filamentCurves, filamentParticles } from './cosmos';
import { B, E, W, keys, phase, lerp, ease, clamp01, VO_END } from '../timeline';

const orbit = (dist: number, el: number, az: number, target: V3 = [0, 0, 0]): V3 => [
  target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az),
];

/** Qual "plano" está no ar (cortes secos entre eles). */
export function shotAt(t: number) {
  const cuts: [string, number][] = [
    ['bh-intro', 0],
    ['milkyway', B('onde') - 0.1],
    ['cluster', W('onde', 'aglomerado') - 0.1],
    ['cluster-dim', B('luz') - 0.1],
    ['bh-close', B('massa') - 0.1],
    ['scale', B('sgr') - 0.1],
    ['cluster-in', B('curioso') - 0.1],
    ['galaxy', B('formacao') - 0.1],
    ['bh-jets', B('jatos') - 0.1],
    ['feedback', W('jatos', 'aquecendo') - 0.1],
    ['cooling', B('resfria') - 0.1],
    ['bh-mystery', B('detalhe') - 0.1],
    ['bh-hero', B('fascinante') - 0.1],
    ['deep', B('final') - 0.1],
  ];
  let cur = cuts[0];
  for (const c of cuts) if (t >= c[1]) cur = c;
  return { id: cur[0], t0: cur[1], local: t - cur[1] };
}

export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const mw = useMemo(() => milkyWay(), []);
  const shell = useMemo(() => starShell(5000, 600), []);
  const cl = useMemo(() => cluster(), []);
  const deep = useMemo(() => deepField(), []);
  const knots = useMemo(() => starKnots(1100, W('formacao', 'atividade'), E('rapido')), []);
  const knotsLate = useMemo(() => starKnots(700, B('ativa'), E('ativa') + 0.5, 77, 22), []);
  const curves = useMemo(() => filamentCurves(), []);
  const shot = shotAt(t);
  const L = shot.local;

  switch (shot.id) {
    // ---------------- 01 · O MONSTRO ----------------
    case 'bh-intro': {
      const dist = keys(t, [[0, 70], [B('nome'), 26], [B('onde'), 21]], ease.out);
      const el = keys(t, [[0, 0.22], [B('nome'), 0.1], [B('onde'), 0.07]]);
      return <BlackHole t={t} cam={orbit(dist, el, -0.35 + t * 0.03)} fov={52} sky={0.24} exposure={0.85} roll={0.05} />;
    }
    case 'bh-close': {
      const dist = keys(L, [[0, 15], [E('cem') - B('massa'), 11.5]]);
      return <BlackHole t={t} cam={orbit(dist, 0.05 + L * 0.004, 0.6 + L * 0.05)} fov={56} sky={0.21} exposure={0.9} roll={-0.08} />;
    }
    case 'bh-jets': {
      const j = phase(t, B('jatos') + 0.2, W('jatos', 'jatos') + 0.3);
      return <BlackHole t={t} cam={orbit(30 - L * 1.2, 0.32, 1.1 + L * 0.06)} fov={58} sky={0.18} jets={j * 1.4} exposure={0.85} />;
    }
    case 'bh-mystery': {
      const dim = keys(t, [[B('detalhe'), 0.55], [B('extrema'), 0.28], [E('menores'), 0.28]]);
      return <BlackHole t={t} cam={orbit(24 + L * 0.6, 0.16, 2.2 + L * 0.03)} fov={52} sky={0.18} exposure={dim} />;
    }
    case 'bh-hero': {
      const dist = keys(L, [[0, 34], [E('fascinante') - B('fascinante') + 0.3, 19]], ease.inOut);
      return <BlackHole t={t} cam={orbit(dist, 0.1, -0.9 + L * 0.09)} fov={54} sky={0.27} exposure={0.95} roll={0.06} />;
    }

    // ---------------- 02 · ONDE ELE ESTÁ ----------------
    case 'milkyway': {
      const p = ease.inOut(clamp01(L / (W('onde', 'aglomerado') - B('onde'))));
      const dist = lerp(38, 95, p);
      return (
        <>
          <Cam pos={orbit(dist, lerp(0.95, 0.6, p), 0.4 + L * 0.08)} target={[0, 0, 0]} fov={50} />
          <Particles data={shell} t={t} twinkle={1} />
          <Particles data={mw} t={t} rotation={[0, -t * 0.04, 0]} />
          <Glow size={16} color="#ffcf8a" opacity={0.55} fall={5} />
        </>
      );
    }
    case 'cluster':
    case 'cluster-dim':
    case 'cluster-in': {
      const dim = shot.id === 'cluster-dim' ? keys(L, [[0, 1], [0.8, 0.45]]) : 1;
      let dist: number, el: number, az: number;
      if (shot.id === 'cluster') { dist = keys(L, [[0, 700], [2.2, 230]], ease.outExpo); el = 0.25; az = 0.3 + L * 0.03; }
      else if (shot.id === 'cluster-dim') { dist = 230 + L * 4; el = 0.25; az = 0.4 + L * 0.03; }
      else { dist = keys(L, [[0, 240], [E('curioso') - B('curioso') + 0.4, 120]], ease.inOut); el = 0.18; az = 1.2 + L * 0.05; }
      return (
        <>
          <Cam pos={orbit(dist, el, az)} target={[0, 0, 0]} fov={50} far={100000} />
          <Particles data={deep} t={t} opacity={dim} />
          <Particles data={cl} t={t} opacity={0.7 * dim} />
          <Glow size={210} color="#7a4dff" opacity={0.16 * dim} fall={3} />
          <Glow size={110} color="#ff9fe0" opacity={0.1 * dim} fall={4} />
          <Glow size={26} color="#ffe3b0" opacity={0.6 * dim} fall={6} />
          <Glow size={8} color="#ffffff" opacity={0.6 * dim} fall={8} />
        </>
      );
    }

    // ---------------- 03 · O TAMANHO ----------------
    case 'scale': {
      // zoom logarítmico: de colado em Sgr A* (minúsculo) até ver o horizonte gigante de Phoenix A
      const SGR: V3 = [-34, 0, 0];
      const RPH = 10, RSGR = RPH * (4.3e6 / 1e11);
      const p = phase(t, E('sgr') - 0.4, W('vezes', 'massivo') + 0.2, ease.inOut);
      const d = Math.exp(lerp(Math.log(RSGR * 9), Math.log(95), p));
      const target: V3 = [lerp(SGR[0], -12, p), 0, 0];
      const neptune = RPH * (30 / 1970);
      return (
        <>
          {/* câmera atrás de Sgr A*, olhando para Phoenix A: o gigante fica sempre ao fundo durante o zoom */}
          <Cam pos={[target[0] - d * 0.97, d * 0.2, d * 0.14]} target={target} fov={50} near={RSGR * 0.5} far={5000} />
          <Particles data={shell} t={t} twinkle={1} opacity={0.7} />
          {/* Phoenix A: horizon (esfera escura com anel de fótons) */}
          <Glow size={RPH * 4.4} color="#ff8a3a" opacity={0.45} fall={3.2} />
          <mesh><sphereGeometry args={[RPH, 64, 32]} /><meshBasicMaterial color="#000000" /></mesh>
          <mesh rotation={[Math.PI / 2 - 0.25, 0, 0]}><torusGeometry args={[RPH * 1.55, RPH * 0.05, 8, 128]} /><meshBasicMaterial color="#ffb070" transparent opacity={0.9} /></mesh>
          {/* órbita de Netuno, para escala */}
          <mesh position={[-RPH * 1.01, 0, 0]} rotation={[0, -Math.PI / 2, 0]}><ringGeometry args={[neptune * 0.92, neptune, 64]} /><meshBasicMaterial color="#5ff3ff" transparent opacity={phase(t, W('vezes', 'massivo'), W('vezes', 'massivo') + 0.4)} depthTest={false} /></mesh>
          {/* Sgr A* */}
          <group position={SGR}>
            <Glow size={RSGR * 5} color="#ff9a5a" opacity={0.8} fall={3} />
            <mesh><sphereGeometry args={[RSGR, 32, 16]} /><meshBasicMaterial color="#000000" /></mesh>
            <mesh rotation={[Math.PI / 2 - 0.25, 0, 0]}><torusGeometry args={[RSGR * 1.55, RSGR * 0.06, 8, 64]} /><meshBasicMaterial color="#ffc08a" /></mesh>
          </group>
        </>
      );
    }

    // ---------------- 04 · FÁBRICA DE ESTRELAS / 05 · O PODER ----------------
    case 'galaxy':
    case 'feedback':
    case 'cooling': {
      const az = 0.3 + t * 0.045;
      let dist = 62, el = 0.25;
      if (shot.id === 'galaxy') dist = keys(L, [[0, 70], [E('rapido') - B('formacao'), 46]]);
      if (shot.id === 'feedback') { dist = keys(L, [[0, 85], [B('resfria') - W('jatos', 'aquecendo'), 95]]); el = 0.15; }
      if (shot.id === 'cooling') { dist = keys(L, [[0, 70], [E('ativa') - B('resfria'), 48]]); el = 0.3; }
      const jets = shot.id === 'feedback' ? phase(L, 0, 0.8) : shot.id === 'cooling' ? 0.35 : 0;
      const bub = shot.id === 'feedback' ? ease.out(clamp01(L / 3)) : shot.id === 'cooling' ? 1 : 0;
      const filaments = shot.id === 'cooling' ? phase(L, 0.2, 1.4) : 0;
      return (
        <>
          <Cam pos={orbit(dist, el, az)} target={[0, 0, 0]} fov={52} far={100000} />
          <Particles data={shell} t={t} twinkle={1} opacity={0.6} />
          <Particles data={deep} t={t} opacity={0.5} />
          {/* galáxia elíptica gigante central */}
          <Glow size={70} color="#ffcf9a" opacity={0.22} fall={3.5} />
          <Glow size={26} color="#ffe6c4" opacity={0.42} fall={5} />
          <Glow size={5} color="#ffffff" opacity={0.8} fall={8} />
          {/* gás quente do aglomerado */}
          <Glow size={160} color="#6f4dff" opacity={0.08} fall={2.5} />
          {(shot.id === 'galaxy' || shot.id === 'cooling') && <Particles data={knots} t={t} twinkle={0.6} opacity={0.55} />}
          {shot.id === 'cooling' && <Particles data={knotsLate} t={t} twinkle={0.6} opacity={0.55} />}
          {jets > 0 && <Jet t={t} length={40} width={1.1} opacity={jets} />}
          {bub > 0 && (
            <>
              <Shell position={[0, 26 * bub, 0]} radius={4 + 11 * bub} color="#8fc7ff" opacity={0.85 * bub} power={2.2} scale={[1, 0.85, 1]} />
              <Shell position={[0, -26 * bub, 0]} radius={4 + 11 * bub} color="#8fc7ff" opacity={0.85 * bub} power={2.2} scale={[1, 0.85, 1]} />
            </>
          )}
          {filaments > 0 && <Particles data={filamentParticles(curves, t)} t={t} opacity={filaments} />}
        </>
      );
    }

    // ---------------- 06 · O MISTÉRIO (final) ----------------
    case 'deep':
    default: {
      const dist = keys(L, [[0, 120], [VO_END + 3 - B('final'), 900]], ease.inOut);
      return (
        <>
          <Cam pos={orbit(dist, 0.3, 0.8 + L * 0.03)} target={[0, 0, 0]} fov={52} far={100000} />
          <Particles data={deep} t={t} twinkle={0.4} />
          <Particles data={cl} t={t} twinkle={0.6} />
          <Glow size={26} color="#ffe3b0" opacity={0.9} fall={6} />
          <Glow size={210} color="#7a4dff" opacity={0.14} fall={3} />
        </>
      );
    }
  }
};
