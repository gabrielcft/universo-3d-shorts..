// Cenas 3D do filme "E se uma bomba nuclear colocasse fogo na atmosfera?", escolhidas pelo instante t.
// Edição dinâmica: um plano novo a cada 2–4 s mostrando literalmente o que a voz diz
// (bomba, cogumelo, moléculas, cientistas, TV, casas, governo, montanhas, mar, abrigo, quadro-negro...).
import React, { useMemo } from 'react';
import { Cam, Particles, Glow, V3 } from './kit';
import { starShell } from './cosmos';
import { Earth } from './world';
import { ShockRing } from './objects';
import { makeFlames, flamesAt } from './oxy';
import { Person, looks, Look, Street, Tree, forest, Bird, Sea, std, flat } from './life';
import {
  makeBalls, BallsView, makeMushroom, mushroomAt, BlastGlow, makeLattice, latticeAt, FireAtmo, Sky, Desert, Tower,
  Mountains, House, Room, Screen, Console, useCanvas, drawInstrument, drawNews, drawChalk, drawReport, BunkerDoor, Barracks, Scorched, makeSmoke, smokeAt,
} from './nuke';
import { B, E, W, keys, phase, lerp, clamp01, ease, rng } from '../timeline';
import { DET, TRINITY, SPREAD, HITS, shotAt, shotStart, MONTAGE, MONTAGE_STEP } from '../plan';
export { HITS, SHOTS, shotAt, DAY, SEPIA, SPACE, MONTAGE, MONTAGE_STEP } from '../plan';
const lin = (x: number) => clamp01(x);

const orbit = (dist: number, el: number, az: number, target: V3 = [0, 0, 0]): V3 => [
  target[0] + dist * Math.cos(el) * Math.sin(az), target[1] + dist * Math.sin(el), target[2] + dist * Math.cos(el) * Math.cos(az),
];

// ---------- câmera com punch-in + tremor de mão + tremor de impacto ----------
const shakeAmp = (t: number) => HITS().reduce((a, h) => a + (t >= h ? Math.exp(-(t - h) * 4) : 0), 0);
const DCam: React.FC<{ pos: V3; target: V3; fov?: number; roll?: number; L: number; t: number; punch?: number; hand?: number; shake?: number }> = ({ pos, target, fov = 50, roll = 0, L, t, punch = 0.22, hand = 1, shake = 1 }) => {
  const k = 1 + punch * Math.exp(-L * 6);
  const d: V3 = [pos[0] - target[0], pos[1] - target[1], pos[2] - target[2]];
  const len = Math.hypot(...d);
  const sh = shakeAmp(t) * shake;
  const a = sh * 0.03 * len + hand * 0.004 * len;
  const n = (f: number, p: number) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.3 + p * 3) * 0.4;
  const off: V3 = [n(sh > 0.05 ? 41 : 1.3, 1) * a, n(sh > 0.05 ? 37 : 1.1, 2) * a, 0];
  return <Cam pos={[target[0] + d[0] * k + off[0], target[1] + d[1] * k + off[1], target[2] + d[2] * k]} target={[target[0] + off[0] * 0.5, target[1] + off[1] * 0.5, target[2]]} fov={fov} roll={roll + sh * 0.02 * Math.sin(t * 29)} />;
};

const Lights: React.FC<{ k?: number; warm?: boolean }> = ({ k = 1, warm }) => (
  <>
    <ambientLight intensity={0.4 * k} />
    <directionalLight position={[-6, 10, 8]} intensity={2.0 * k} color={warm ? '#ffc890' : '#ffffff'} />
    <directionalLight position={[8, -2, -6]} intensity={0.6 * k} color="#7fa8ff" />
  </>
);
const Hemi: React.FC<{ sky: string; ground: string; k?: number; sun?: V3; sunCol?: string; sunK?: number }> = ({ sky, ground, k = 1, sun = [30, 50, 25], sunCol = '#fff1dc', sunK = 2 }) => (
  <>
    <hemisphereLight args={[sky, ground, 1.1 * k]} />
    <directionalLight position={sun} intensity={sunK * k} color={sunCol} />
  </>
);

// ---------- figurinos ----------
const COAT = (l: Look): Look => ({ ...l, shirt: '#f2f2f0', pants: '#cfd3da' });
const SUIT = (l: Look): Look => ({ ...l, shirt: '#2a3448', pants: '#1f2533' });
const OLD = (l: Look, i: number): Look => ({ ...l, shirt: ['#6b5a48', '#4a4a50', '#7a6a58', '#3d3d44'][i % 4], pants: '#3a3430', hair: i % 3 ? '#3a2a1e' : '#9a9a9a', long: false });
const DARK: Look = { skin: '#1a1210', shirt: '#140e0c', pants: '#100a08', hair: '#0a0606' };
/** óculos escuros de proteção na cabeça de uma pessoa (de frente para +z ou -z) */
const Goggles: React.FC<{ p: V3; back?: boolean; scale?: number }> = ({ p, back, scale = 1 }) => (
  <mesh position={[p[0], p[1] + 1.74 * scale, p[2] + (back ? -0.14 : 0.14) * scale]} scale={scale} material={std('#0c0c0e', 0.2, 0.6)}><boxGeometry args={[0.3, 0.08, 0.06]} /></mesh>
);
/** celular segurado na mão (tela voltada para o rosto, +z local) */
const HandPhone: React.FC<{ t: number; i: number }> = ({ t, i }) => (
  <group scale={1.5}>
    <mesh material={std('#111317', 0.3, 0.5)}><boxGeometry args={[0.09, 0.17, 0.012]} /></mesh>
    <mesh position={[0, 0, 0.007]} material={flat(Math.sin(t * 3 + i) > 0.6 ? '#ff5a5a' : '#cfe6ff')}><planeGeometry args={[0.08, 0.155]} /></mesh>
    <Glow position={[0, 0, 0.05]} size={0.7} color="#bcd9ff" opacity={0.7} fall={5} />
    <pointLight position={[0, 0, 0.12]} color="#bcd9ff" intensity={0.6} distance={0.8} decay={2} />
  </group>
);

const O_EARTH: V3 = [-0.35, 0.38, 0.86];
const EARTH_AZ = Math.atan2(O_EARTH[0], O_EARTH[2]);

type Data = ReturnType<typeof useData>;
function useData() {
  return {
    stars: useMemo(() => starShell(6000, 700), []),
    mush: useMemo(() => makeMushroom(1), []),
    puffs: useMemo(() => makeBalls(makeMushroom(1).n, 0.35, 2), []),
    mol: useMemo(() => makeBalls(2 * 260, 0, 2), []),
    nuc: useMemo(() => makeBalls(28, 0, 2), []),
    lat: useMemo(() => makeLattice(160, [16, 26, 10], 7, 0.21), []),
    latN: useMemo(() => makeLattice(260, [26, 40, 14], 9, 0), []),
    people: useMemo(() => looks(40, 3), []),
    smoke: useMemo(() => makeSmoke(700, 5, 220), []),
    front: useMemo(() => makeFlames(Array.from({ length: 34 }, (_, i) => [-170 + i * 10, 0, 0] as V3), 70, 11, Array.from({ length: 34 }, (_, i) => 16 + (i % 3) * 5)), []),
    trees: useMemo(() => forest(60, 9), []),
    treeF: useMemo(() => { const tr = forest(60, 9).filter((_, i) => i % 2 === 0); return makeFlames(tr.map((x) => [x.p[0], 1.6 * x.s, x.p[2]] as V3), 90, 7, tr.map((x) => 3.2 * x.s)); }, []),
  };
}

export const Scenes: React.FC<{ t: number }> = ({ t }) => {
  const D = useData();
  const shot = shotAt(t);
  if (shot.id === 'montage') {
    const i = Math.floor(shot.local / MONTAGE_STEP);
    const L = shot.local - i * MONTAGE_STEP;
    return render(MONTAGE[i % MONTAGE.length], t, L + 1.2, D, true);
  }
  return render(shot.id, t, shot.local, D, false);
};

const stars = (D: Data, t: number, o = 0.7) => <Particles data={D.stars} t={t} twinkle={1} opacity={o} />;

// ---------- Terra vista do espaço com fogo na atmosfera ----------
const EarthFire: React.FC<{ D: Data; t: number; L: number; d: number; spread: number; az?: number; el?: number; intensity?: number; crack?: number; punch?: number; ring?: number; point?: number; shake?: number }> = ({ D, t, L, d, spread, az = EARTH_AZ, el = 0.32, intensity = 1, crack = 0, punch = 0.2, ring = 0, point = 0, shake = 1 }) => {
  const R = 6;
  const cov = clamp01(spread / Math.PI);
  const o: V3 = [O_EARTH[0] * R * 1.02, O_EARTH[1] * R * 1.02, O_EARTH[2] * R * 1.02];
  return (
    <>
      <DCam L={L} t={t} pos={orbit(d, el, az)} target={[0, 0, 0]} fov={42} punch={punch} shake={shake} />
      {stars(D, t)}
      <Earth t={t} radius={R} sun={[-160, 60, 200]} spin={0.4 + t * 0.01} atmo={1 - cov * 0.6} crack={crack} lights={1 - cov} day={1 - 0.45 * cov} />
      <FireAtmo t={t} radius={R} origin={O_EARTH} spread={spread} intensity={intensity} />
      {point > 0 && <><Glow position={o} size={1.4 + point * 2} color="#fff2c0" opacity={point} fall={6} /><Glow position={o} size={4} color="#ff8a30" opacity={point * 0.5} fall={5} /></>}
      {ring > 0 && [0, 1, 2].map((k) => <ShockRing key={k} radius={R * (1.25 + k * 0.18)} opacity={0.5 * ring} rotation={[Math.PI / 2.3 + k * 0.4, t * (0.5 + k * 0.3), 0.3 + k]} color="#ff7a2a" />)}
    </>
  );
};

// ---------- deserto + bomba (vários planos) ----------
const DesertScene: React.FC<{ D: Data; t: number; L: number; age: number | null; S?: number; cam: V3; target: V3; fov?: number; punch?: number; skyFire?: number; fireO?: V3; dawn?: number; sepia?: boolean; observers?: boolean; tower?: boolean }> = ({ D, t, L, age, S = 14, cam, target, fov = 50, punch = 0, skyFire = 0, fireO = [0, 1, 0], dawn = 0.15, sepia = false, observers = false, tower = true }) => {
  const live = age !== null && age >= 0;
  const a = live ? age! : 0;
  const m = live ? mushroomAt(D.mush, D.puffs, a, S, { sepia: sepia ? 0.3 : 0 }) : null;
  const flash = live ? Math.exp(-a * 2.6) : 0;
  const glowK = live ? m!.cool : 0;
  const hor = sepia ? '#8a7a66' : lerp(0, 1, dawn) > 0.5 ? '#d88a5a' : '#4a3f6a';
  return (
    <>
      <DCam L={L} t={t} pos={cam} target={target} fov={fov} punch={punch} />
      <Sky t={t} top={sepia ? '#2e2a26' : '#0a1230'} hor={live ? '#c06a3a' : hor} bot="#2a241e" sunDir={[0.6, 0.02, -1]} sunCol="#ff9a5a" sun={dawn} stars={live ? 0.15 : 0.7} clouds={0.15} fire={skyFire} fireO={fireO} flash={flash * 0.45} />
      <hemisphereLight args={[live ? '#ffb070' : '#8090c8', '#4a3a2a', (live ? 0.5 : 1.1) + glowK * 0.5]} />
      <directionalLight position={[300, 40, -600]} intensity={0.4 + dawn} color="#ff9a6a" />
      {!live && <><ambientLight intensity={0.7} color="#8a90c0" /><directionalLight position={[-200, 300, 300]} intensity={0.8} color="#aab4ff" /></>}
      <Desert tint={live ? '#ffffff' : '#b0b0cc'} mountains={sepia ? '#7a6a5a' : '#4e4a66'} />
      {tower && (!live || a < 0.05) && <Tower h={10} on={1} />}
      {!live && <Glow position={[0, 12, 0]} size={3} color="#ff3030" opacity={0.6 * (Math.sin(t * 5) > 0 ? 1 : 0.2)} fall={6} />}
      {live && <><BallsView b={D.puffs} t={t} light={{ dir: [0.5, 0.15, -1], col: '#ffb27a', amb: sepia ? '#5a5048' : '#4a3a44', glowPos: m!.fc, glow: 30 * m!.cool, glowCol: '#ff7a2a', fog: ['#5a4050', 1600, 4200] }} /><BlastGlow at={m!} age={a} S={S} /></>}
      {live && a < 3 && <ShockRing radius={S * (2 + a * 40)} opacity={0.5 * Math.exp(-a * 1.2)} rotation={[Math.PI / 2, 0, 0]} color="#fff0c0" />}
      {observers && Array.from({ length: 7 }, (_, i) => {
        const p: V3 = [cam[0] + (i % 2 ? 1 : -1) * (1.6 + Math.floor(i / 2) * 1.7), 0.05, cam[2] - 4.5 - (i % 3) * 1.4];
        return <group key={i}><Person look={sepia ? OLD(D.people[i], i) : COAT(D.people[i])} position={p} rotY={Math.PI} pose={{ lookUp: 0.15, eyes: 0.5, breath: Math.sin(t * 3 + i) * 0.4, turn: Math.sin(i) * 0.2 }} /><Goggles p={p} back /></group>;
      })}
    </>
  );
};

// ---------- moléculas do ar ----------
const MolScene: React.FC<{ D: Data; t: number; L: number; lat: 'lat' | 'latN'; heat: number; trig?: (i: number) => number | null; cam: V3; target?: V3; bg: string; glow?: number; show?: (i: number) => boolean; fov?: number }> = ({ D, t, L, lat, heat, trig, cam, target = [0, 0, 0], bg, glow = 0, show, fov = 55 }) => {
  const Lt = D[lat];
  const sp = latticeAt(Lt, D.mol, t, { heat, trig, show });
  for (let i = Lt.n * 2; i < D.mol.n; i++) D.mol.scale[i] = 0;
  return (
    <>
      <DCam L={L} t={t} pos={cam} target={target} fov={fov} punch={0.25} />
      <color attach="background" args={[bg]} />
      <BallsView b={D.mol} t={t} light={{ dir: [-0.4, 0.7, 0.6], col: '#ffffff', amb: '#3a4060', glowPos: [0, 0, 0], glow: glow * 6, glowCol: '#ff6a20', heatK: 1.4 }} />
      <Particles data={sp} t={t} opacity={0.55} dynamic />
      {glow > 0 && <Glow position={[0, 0, -12]} size={70} color="#ff5a1a" opacity={0.18 * glow} fall={2.5} />}
    </>
  );
};
/** gatilhos da reação em cadeia: cresce exponencialmente a partir do centro */
const chainTrig = (Lt: Data['latN'], t0: number, rate = 1.25, d0 = 2.2) => (i: number) => t0 + Math.log(1 + Lt.dist[i] / d0) / rate + Lt.rnd[i] * 0.25;
/** reação que "morre": cada geração dispara menos */
const fizzleTrig = (Lt: Data['latN'], t0: number) => (i: number) => (Lt.dist[i] < 0.01 || Lt.rnd[i] < Math.exp(-Lt.dist[i] / 3.2) ? t0 + Math.log(1 + Lt.dist[i] / 2.2) / 0.8 + Lt.rnd[i] * 0.3 : null);

// ---------- quadro-negro e relatório (texturas desenhadas por quadro) ----------
type ChalkLine = { s: string; k: number; size?: number; x?: number; y: number; col?: string };
const Chalkboard: React.FC<{ lines: ChalkLine[]; extra?: (g: CanvasRenderingContext2D) => void; position?: V3; rotation?: V3; size?: [number, number] }> = ({ lines, extra, position = [0, 2.2, -5.9], rotation = [0, 0, 0], size = [5, 2.5] }) => {
  const cv = useCanvas(1024, 512);
  drawChalk(cv.g, 1024, 512, lines, extra);
  cv.tex.needsUpdate = true;
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.06]} material={std('#5a3e26', 0.8)}><boxGeometry args={[size[0] + 0.3, size[1] + 0.3, 0.1]} /></mesh>
      <mesh><planeGeometry args={size} /><meshStandardMaterial map={cv.tex} roughness={0.95} /></mesh>
    </group>
  );
};
const ReportPage: React.FC<{ stamp: number; position?: V3; rotation?: V3; scale?: number }> = ({ stamp, position = [0, 0.02, 0], rotation = [-Math.PI / 2, 0, 0.08], scale = 1 }) => {
  const cv = useCanvas(512, 680);
  drawReport(cv.g, 512, 680, stamp);
  cv.tex.needsUpdate = true;
  return <mesh position={position} rotation={rotation} scale={scale}><planeGeometry args={[2.1, 2.8]} /><meshStandardMaterial map={cv.tex} roughness={0.9} /></mesh>;
};
const NewsTV: React.FC<{ t: number; position?: V3 }> = ({ t, position = [0, 1.6, -5.4] }) => {
  const cv = useCanvas(640, 360);
  drawNews(cv.g, 640, 360, t);
  cv.tex.needsUpdate = true;
  return (
    <group position={position}>
      <Screen tex={cv.tex} size={[3.2, 1.8]} frame="#111" glow="#ff8a4a" glowK={0.3} />
      <mesh position={[0, -1.25, 0.2]} material={std('#5a4030', 0.7)}><boxGeometry args={[3.6, 0.7, 0.8]} /></mesh>
    </group>
  );
};
const BigScreen: React.FC<{ t: number; kind: number; alarm: number; position: V3; size: [number, number]; sepia?: boolean }> = ({ t, kind, alarm, position, size, sepia }) => {
  const cv = useCanvas(512, 300);
  drawInstrument(cv.g, 512, 300, t, kind, alarm, sepia);
  cv.tex.needsUpdate = true;
  return <Screen tex={cv.tex} position={position} size={size} glow={alarm > 0.5 ? '#ff4030' : '#57ffa8'} glowK={0.2} />;
};

// ---------- rua / casas com céu alaranjado ----------
const fireSky = (t: number, fire: number, extra: Partial<React.ComponentProps<typeof Sky>> = {}) => (
  <Sky t={t} top="#3a1010" hor="#ff8a40" bot="#3a2a20" sunDir={[0, 0.25, -1]} sunCol="#ffb060" sun={0.6} fire={fire} fireO={[0, 0.6, -1]} clouds={0.6} {...extra} />
);
const WarmFog: React.FC<{ c?: string; near?: number; far?: number }> = ({ c = '#d86a3a', near = 60, far = 320 }) => <fog attach="fog" args={[c, near, far]} />;

function render(id: string, t: number, L: number, D: Data, montage: boolean): React.ReactElement | null {
  switch (id) {
    // ================= abertura =================
    case 'earth-title': {
      const d = lerp(34, 19, ease.outExpo(L / 3.2));
      const sp = SPREAD(t);
      return <EarthFire D={D} t={t} L={L} d={d} spread={sp} punch={0} point={sp > 0.01 ? 0.8 : 0} az={EARTH_AZ - 0.15 + t * 0.03} />;
    }
    // ================= o início do pesadelo =================
    case 'desert':
      return <DesertScene D={D} t={t} L={L} age={null} cam={[lerp(26, 18, phase(L, 0, 4)), lerp(2.2, 3.2, phase(L, 0, 4)), lerp(40, 28, phase(L, 0, 4))]} target={[0, 7, 0]} fov={45} punch={0.15} dawn={0.1} />;
    case 'detonate': {
      const age = (t - DET()) * 1.15;
      return <DesertScene D={D} t={t} L={L} age={age} cam={[60, 18, lerp(560, 520, phase(L, 0, 3))]} target={[0, 70, 0]} fov={45} dawn={0.1} />;
    }
    case 'fireball-odd': {
      const age = 1.6 + L * 0.7;
      const wd = W('diferente', 'diferente');
      const fire = phase(t, wd - 0.3, wd + 2.2, ease.out) * 0.9;
      return <DesertScene D={D} t={t} L={L} age={age} cam={[160, 6, 420]} target={[0, 170, 0]} fov={55} punch={0.25} skyFire={fire} fireO={[-0.3, 0.75, -0.6]} dawn={0.1} />;
    }
    case 'mushroom': {
      const age = 3 + L * 1.4;
      return <DesertScene D={D} t={t} L={L} age={age} cam={orbit(lerp(640, 560, phase(L, 0, 4)), 0.04, 0.3 + L * 0.03, [0, 0, 0])} target={[0, 200, 0]} fov={58} dawn={0.2} />;
    }
    case 'heat-air':
      return <MolScene D={D} t={t} L={L} lat="lat" heat={phase(L, 0.2, 2.8)} cam={[Math.sin(t * 0.3) * 2, 1, lerp(15, 10, ease.out(L / 3))]} bg={phase(L, 0, 3) > 0.5 ? '#1a0604' : '#05060c'} glow={phase(L, 0.5, 3)} />;
    case 'bunker-sci': {
      const turn = phase(t, W('cientistas', 'assustador') - 0.3, W('cientistas', 'assustador') + 0.3, ease.out);
      const ppl: V3[] = [[-1.6, 0, -1], [0, 0, -1.4], [1.6, 0, -0.9]];
      return (
        <>
          <DCam L={L} t={t} pos={[lerp(2.4, 1.6, phase(L, 0, 3)), 2.1, 3.4]} target={[0, 1.9, -2]} fov={48} />
          <ambientLight intensity={0.25} />
          <pointLight position={[0, 2.4, -3.2]} intensity={30} color="#ff9a4a" distance={12} />
          <Room w={9} d={8} h={3.2} floor="#4a4844" wall="#6e6b66" />
          <mesh position={[0, 2.0, -3.95]} material={flat('#ffb060')}><planeGeometry args={[5, 0.5]} /></mesh>
          <Glow position={[0, 2.0, -3.7]} size={7} color="#ff8a3a" opacity={0.7 * (0.85 + 0.15 * Math.sin(t * 13))} fall={4} />
          <Console t={t} position={[-3.2, 0, -2.4]} rotY={0.5} alarm={phase(t, W('cientistas', 'reação') - 0.5, W('cientistas', 'reação'))} />
          {ppl.map((p, i) => (
            <group key={i}>
              <Person look={COAT(D.people[i + 2])} position={p} rotY={Math.PI + turn * (i === 1 ? -2.6 : i ? -0.8 : 0.9)} pose={{ eyes: turn, mouth: turn * 0.5, breath: Math.sin(t * 3 + i) * (0.3 + turn), turn: turn * (i - 1) * 0.6 }} />
              {turn < 0.5 && <Goggles p={p} back />}
            </group>
          ))}
        </>
      );
    }
    case 'sky-ignite': {
      const age = 9 + L * 0.8;
      const fire = lerp(0.25, 1.9, phase(L, 0, 3.4, ease.inOut));
      return <DesertScene D={D} t={t} L={L} age={age} cam={[260, 4, 520]} target={[0, 330, 0]} fov={62} punch={0.2} skyFire={fire} fireO={[-0.38, 0.82, -0.42]} dawn={0.1} />;
    }
    case 'earth-spread':
      return <EarthFire D={D} t={t} L={L} d={lerp(19, 25, phase(L, 0, 3))} spread={SPREAD(t)} punch={0.3} az={EARTH_AZ + 0.2 - L * 0.06} />;

    // ================= a reação começa =================
    case 'heat-air2':
      return <MolScene D={D} t={t} L={L} lat="lat" heat={lerp(0.6, 1, phase(L, 0, 2))} cam={[Math.sin(t * 0.5) * 3, Math.cos(t * 0.4) * 2, lerp(12, 8, phase(L, 0, 3))]} bg="#200704" glow={1} />;
    case 'fusion': {
      // dois núcleos de nitrogênio (7 prótons + 7 nêutrons) colidem e se fundem
      const tf = 1.0;
      const k = phase(L, 0, tf, ease.in);
      const r = rng(31);
      const off = Array.from({ length: 14 }, () => { const v = [r() - 0.5, r() - 0.5, r() - 0.5]; const l = Math.hypot(...v) || 1; const s = 0.55 * Math.cbrt(r()); return v.map((x) => (x / l) * s); });
      const N = D.nuc;
      for (let i = 0; i < 28; i++) {
        const side = i < 14 ? -1 : 1, o = off[i % 14];
        const cx = L < tf ? side * lerp(4.5, 0.55, k) : side * 0.35 * Math.exp(-(L - tf) * 2);
        const wob = L > tf ? Math.sin(t * 30 + i) * 0.04 : 0;
        N.pos.set([cx + o[0] + wob, o[1] + wob, o[2]], i * 3);
        N.scale[i] = 0.3;
        const proton = i % 2 === 0;
        N.col.set(proton ? [1, 0.32, 0.3] : [0.75, 0.78, 0.85], i * 3);
        N.heat[i] = L > tf ? Math.min(0.9, 0.3 + 0.6 * Math.exp(-(L - tf) * 1.5)) : 0;
      }
      const boom = L > tf ? Math.exp(-(L - tf) * 2.5) : 0;
      return (
        <>
          <DCam L={L} t={t} pos={[Math.sin(t * 0.4) * 1.5, 1.2, lerp(9, 6.5, phase(L, 0, 2))]} target={[0, 0, 0]} fov={45} punch={0.2} />
          <color attach="background" args={['#06040a']} />
          <BallsView b={N} t={t} light={{ dir: [-0.4, 0.8, 0.6], col: '#ffffff', amb: '#404060', glow: 0, heatK: 2 }} />
          <Glow size={2 + boom * 14} color="#fff0c0" opacity={0.3 + boom * 0.9} fall={4} />
          {L > tf && [0, 1].map((q) => <ShockRing key={q} radius={1 + (L - tf) * (6 + q * 3)} opacity={0.6 * Math.exp(-(L - tf) * 1.5)} rotation={[Math.PI / 2 + q * 0.6, 0, q]} color="#ffd080" />)}
          {stars(D, t, 0.2)}
        </>
      );
    }
    case 'air-mix':
      return <MolScene D={D} t={t} L={L} lat="lat" heat={0.15} cam={[Math.sin(t * 0.2) * 4, 2, lerp(9, 17, ease.out(L / 2.5))]} bg="#05060c" />;
    case 'n2-close':
      return <MolScene D={D} t={t} L={L} lat="latN" heat={phase(L, 0.3, 2.5) * 0.6} cam={[0.6 + Math.sin(t * 0.6) * 0.5, 0.4, lerp(3.4, 2.6, phase(L, 0, 3))]} bg="#030614" show={(i) => i === 0} glow={phase(L, 1, 3) * 0.4} fov={42} />;
    case 'scared-sci': {
      const fear = phase(L, 0.3, 1.5, ease.out);
      return (
        <>
          <DCam L={L} t={t} pos={[0.55, 1.8, lerp(1.9, 1.4, phase(L, 0, 3))]} target={[0, 1.62, 0]} fov={40} punch={0.15} />
          <ambientLight intensity={0.25} />
          <pointLight position={[1.5, 2.4, 1.5]} intensity={12 * (0.8 + 0.2 * Math.sin(t * 17))} color="#ff8a40" distance={8} />
          <pointLight position={[-1.5, 2.2, 1]} intensity={4} color="#7fd0ff" distance={6} />
          <Room w={8} d={8} h={3.2} floor="#3a3f4a" wall="#4a5260" />
          <Person look={COAT(D.people[6])} position={[0, 0, 0]} rotY={0.25} pose={{ eyes: fear, mouth: fear * 0.6, breath: Math.sin(t * 5) * (0.4 + fear), slump: -0.1 }} />
          <BigScreen t={t} kind={0} alarm={1} position={[-1.6, 2.1, -3.8]} size={[2.4, 1.4]} />
          <Glow position={[1.8, 2.8, -2]} size={3} color="#ff2a2a" opacity={0.5 * (Math.sin(t * 8) > 0 ? 1 : 0.1)} fall={4} />
        </>
      );
    }
    case 'chain': {
      const t0 = shotStart('chain') + 0.35;
      return <MolScene D={D} t={t} L={L} lat="latN" heat={0.25} trig={chainTrig(D.latN, t0)} cam={[Math.sin(t * 0.3) * 3, 1.5, lerp(7, 30, phase(L, 0.3, 4.5, ease.inOut))]} bg="#07040a" glow={phase(L, 1.5, 4)} />;
    }
    case 'atmo-source':
      return <EarthFire D={D} t={t} L={L} d={lerp(20, 32, phase(L, 0, 4.5))} spread={SPREAD(t)} intensity={lerp(0.9, 1.4, phase(L, 1, 4))} punch={0.2} az={EARTH_AZ - 0.3 + L * 0.05} />;
    case 'sky-city': {
      const fire = lerp(0.5, 2.2, phase(L, 0, 3));
      const up = phase(L, 0.2, 1.4);
      return (
        <>
          <DCam L={L} t={t} pos={[4.4, lerp(1.6, 1.2, up), 16]} target={[lerp(6, 1, up), lerp(2, 22, up), 2]} fov={58} />
          {fireSky(t, fire)}
          <WarmFog />
          <Hemi sky="#ffb080" ground="#4a3020" k={0.9} sun={[0, 30, -60]} sunCol="#ff9a5a" />
          <Street len={260} night={0.6} />
          {Array.from({ length: 22 }, (_, i) => {
            const s = i % 2 ? 1 : -1, z = 22 - i * 4.2, x = s * (7.4 + (i % 3) * 1.1);
            return <Person key={i} look={D.people[i]} position={[x, 0.24, z]} rotY={Math.PI + Math.sin(i) * 0.6} pose={{ lookUp: up * (0.7 + 0.3 * Math.sin(i)), eyes: up, mouth: up * 0.3, turn: Math.sin(i * 3) * 0.3 }} />;
          })}
        </>
      );
    }
    // ================= o mundo percebe =================
    case 'control-room':
    case 'control-room2': {
      const two = id === 'control-room2';
      const alarm = two ? 1 : phase(L, 1.5, 3);
      return (
        <>
          <DCam L={L} t={t} pos={two ? orbit(7, 0.25, 0.6 - L * 0.08, [0, 1.6, -1]) : [lerp(-3, 1, phase(L, 0, 4)), 2.6, lerp(8, 6, phase(L, 0, 4))]} target={[0, 1.6, -2]} fov={52} />
          <ambientLight intensity={0.35} />
          <pointLight position={[0, 3.6, 1]} intensity={16} color="#dfe8ff" distance={14} />
          <Room w={16} d={12} h={4.2} floor="#2e333c" wall="#46505e" />
          <BigScreen t={t} kind={0} alarm={alarm} position={[-2.4, 2.6, -5.9]} size={[4, 2.2]} />
          <BigScreen t={t + 3} kind={2} alarm={alarm} position={[2.4, 2.6, -5.9]} size={[4, 2.2]} />
          <Console t={t} position={[-3.5, 0, -2.6]} rotY={0.2} alarm={alarm} seed={1} />
          <Console t={t} position={[0.3, 0, -3]} alarm={alarm} seed={2} />
          <Console t={t} position={[4, 0, -2.4]} rotY={-0.25} alarm={alarm} seed={3} />
          {[[-3.4, -1.5], [0.4, -1.9], [3.9, -1.3], [-1.4, 0.4], [2, 0.6]].map(([x, z], i) => (
            <Person key={i} look={COAT(D.people[i + 10])} position={[x, 0, z]} rotY={two ? (i % 2 ? 2.4 : -2.4) + Math.sin(t * 2 + i) * 0.2 : Math.PI + Math.sin(i) * 0.2} pose={{ eyes: alarm, turn: two ? Math.sin(t * 3 + i) * 0.5 : 0, breath: Math.sin(t * 4 + i) * 0.5, slump: i === 1 ? 0.25 : 0 }} />
          ))}
          {alarm > 0.5 && [-5, 5].map((x) => <Glow key={x} position={[x, 3.9, -5]} size={5} color="#ff2020" opacity={0.6 * Math.max(0, Math.sin(t * 7 + x))} fall={4} />)}
        </>
      );
    }
    case 'monitor': {
      const alarm = phase(L, 0.4, 1.8);
      return (
        <>
          <DCam L={L} t={t} pos={[0.2, 1.62, lerp(1.6, 1.15, phase(L, 0, 2.5))]} target={[0, 1.6, -0.25]} fov={45} punch={0.3} />
          <ambientLight intensity={0.3} />
          <Console t={t} position={[0, 0, 0]} alarm={alarm} seed={2} />
          <color attach="background" args={['#05070a']} />
        </>
      );
    }
    case 'tv-news':
      return (
        <>
          <DCam L={L} t={t} pos={[lerp(1.0, 0.3, phase(L, 0, 2.5)), 1.75, lerp(4.8, 2.4, phase(L, 0, 2.5, ease.inOut))]} target={[0, 1.6, -5.4]} fov={48} />
          <ambientLight intensity={0.3} />
          <pointLight position={[0, 1.8, -4]} intensity={8} color="#ff9a5a" distance={9} />
          <pointLight position={[2, 3, 3]} intensity={3} color="#ffe0b0" distance={10} />
          <Room w={10} d={11} h={3.4} floor="#6a5040" wall="#c9b49a" />
          <NewsTV t={t} />
          <mesh position={[0, 0.45, 2.4]} material={std('#3d5a7a', 0.9)}><boxGeometry args={[3.6, 0.9, 1.2]} /></mesh>
          {[-1.7, 1.6].map((x, i) => <Person key={i} look={D.people[20 + i]} position={[x, 0, 0.4]} rotY={Math.PI} pose={{ eyes: 0.8, breath: Math.sin(t * 3 + i) * 0.5, turn: i ? 0.3 : -0.3 }} />)}
        </>
      );
    case 'phones': {
      const pp: V3[] = Array.from({ length: 12 }, (_, i) => [((i % 4) - 1.5) * 1.6 + Math.sin(i * 7) * 0.4, 0.24, -Math.floor(i / 4) * 2 + Math.cos(i) * 0.5]);
      return (
        <>
          <DCam L={L} t={t} pos={[lerp(-1.2, 0.8, phase(L, 0, 3)), 2.2, 3.8]} target={[0, 1.6, -2]} fov={50} />
          {fireSky(t, 1.2)}
          <WarmFog near={30} far={200} />
          <Hemi sky="#ff9a6a" ground="#3a2820" k={0.7} sun={[0, 20, -40]} sunCol="#ff8a4a" />
          <Street len={200} night={0.8} />
          {pp.map((p, i) => <group key={i}><Person look={D.people[i + 5]} position={p} rotY={(i % 2 ? 1 : -1) * (0.7 + 0.3 * Math.sin(i * 3))} pose={{ phone: 1, lookUp: -0.35, eyes: 0.6, breath: Math.sin(t * 3 + i) * 0.4 }} hold={<HandPhone t={t} i={i} />} /></group>)}
        </>
      );
    }
    case 'houses': {
      const fire = lerp(0.8, 1.6, phase(L, 0, 4));
      const door = phase(L, 0.1, 0.7);
      return (
        <>
          <DCam L={L} t={t} pos={[lerp(1.5, -0.5, phase(L, 0, 4)), 1.7, 7]} target={[0, lerp(1.8, 5, phase(L, 1.2, 3.5)), -6]} fov={55} />
          {fireSky(t, fire)}
          <WarmFog near={40} far={260} />
          <Hemi sky="#ffb080" ground="#4a3020" k={0.85} sun={[0, 30, -60]} sunCol="#ff9a5a" />
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={std('#5f7a3e', 0.95)}><planeGeometry args={[400, 400]} /></mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={std('#4a4c52', 0.9)}><planeGeometry args={[7, 400]} /></mesh>
          {Array.from({ length: 8 }, (_, i) => {
            const s = i % 2 ? 1 : -1, z = -Math.floor(i / 2) * 11;
            return <House key={i} position={[s * 10, 0, z]} rotY={-s * Math.PI / 2} color={i} door={door} />;
          })}
          {Array.from({ length: 8 }, (_, i) => {
            const s = i % 2 ? 1 : -1, z = -Math.floor(i / 2) * 11 + (i % 3) * 0.8 - 0.8;
            const out = phase(L, 0.3 + (i % 4) * 0.2, 1.6 + (i % 4) * 0.2);
            const x = s * lerp(7.2, 4.2, out);
            const look = phase(L, 1.4 + (i % 3) * 0.2, 2.4 + (i % 3) * 0.2);
            return <Person key={i} look={D.people[i + 12]} position={[x, 0, z]} rotY={-s * Math.PI / 2 + look * s * 0.9} pose={{ walk: L * 7 + i, stride: 0.5 * (1 - look), lookUp: look * 0.9, eyes: look, mouth: look * 0.4 }} />;
          })}
        </>
      );
    }
    case 'war-room':
    case 'war-earth': {
      const close = id === 'war-earth';
      const sp = SPREAD(t);
      return (
        <>
          {close
            ? <DCam L={L} t={t} pos={orbit(lerp(3.4, 2.6, phase(L, 0, 2.5)), 0.25, EARTH_AZ + 0.4 - L * 0.1, [0, 2.0, 0])} target={[0, 2.0, 0]} fov={45} />
            : <DCam L={L} t={t} pos={orbit(lerp(9, 7.5, phase(L, 0, 3)), 0.35, 0.8 + L * 0.06, [0, 1.2, 0])} target={[0, 1.6, 0]} fov={50} />}
          <color attach="background" args={['#05070c']} />
          <ambientLight intensity={0.3} />
          <pointLight position={[0, 2.2, 0]} intensity={10} color="#6fb6ff" distance={10} />
          <pointLight position={[0, 4, 4]} intensity={6} color="#ffffff" distance={12} />
          <Room w={16} d={14} h={4.4} floor="#1d222b" wall="#283040" />
          <mesh position={[0, 0.85, 0]} material={std('#3a2a22', 0.5, 0.1)}><boxGeometry args={[7, 0.12, 2.6]} /></mesh>
          <mesh position={[0, 0.4, 0]} material={std('#2a1e18', 0.6)}><boxGeometry args={[6.4, 0.8, 2.0]} /></mesh>
          {Array.from({ length: 8 }, (_, i) => {
            const s = i % 2 ? 1 : -1, x = -2.6 + Math.floor(i / 2) * 1.75;
            return <Person key={i} look={SUIT(D.people[i + 22])} position={[x, 0, s * 1.9]} rotY={s > 0 ? Math.PI : 0} pose={{ eyes: 0.6, lookUp: 0.25, breath: Math.sin(t * 3 + i) * 0.4, turn: Math.sin(t * 1.5 + i) * 0.3 }} />;
          })}
          <group position={[0, 2.0, 0]} scale={0.12}>
            <Earth t={t} radius={6} sun={[-160, 60, 200]} spin={0.4 + t * 0.05} atmo={0.6} lights={0.5} />
            <FireAtmo t={t} radius={6} origin={O_EARTH} spread={sp} intensity={1.2} />
          </group>
          <Glow position={[0, 2.0, 0]} size={3} color="#4fb0ff" opacity={0.3} fall={3} />
          <BigScreen t={t} kind={1} alarm={1} position={[0, 2.8, -6.9]} size={[6, 2.4]} />
        </>
      );
    }
    case 'fire-front': {
      const z = lerp(-260, -90, phase(L, 0, 3.5, lin));
      const fl = flamesAt(D.front, t, () => 1, () => 0, 1);
      return (
        <>
          <DCam L={L} t={t} pos={[0, 6, 40]} target={[0, 12, -100]} fov={55} />
          {fireSky(t, 1.8, { top: '#2a0806', hor: '#ff6a2a' })}
          <WarmFog c="#b04a2a" near={80} far={520} />
          <Hemi sky="#ff8a50" ground="#2a1a10" k={0.7} sun={[0, 20, -80]} sunCol="#ff7a3a" />
          <Desert tint="#a08070" mountains="#3a2a2a" />
          <group position={[0, 0, z]}><Particles data={fl} t={t} opacity={1} dynamic /></group>
          <Glow position={[0, 20, z]} size={360} color="#ff6a1a" opacity={0.45} fall={3} stretch={[1.6, 0.4]} />
          <Particles data={smokeAt(D.smoke, t, [0.9, 0.35, 0.1], 1.2)} t={t} position={[0, 0, z - 20]} opacity={1} dynamic />
        </>
      );
    }
    case 'mountains': {
      const fire = lerp(0.9, 2.3, phase(L, 0, 3));
      return (
        <>
          <DCam L={L} t={t} pos={[lerp(-30, 10, phase(L, 0, 3.5)), 20, 120]} target={[0, 60, -150]} fov={50} />
          {fireSky(t, fire, { fireO: [0, 0.5, -1] })}
          <WarmFog c="#c86a40" near={150} far={600} />
          <Hemi sky="#ff9a6a" ground="#3a2a20" k={0.9} sun={[0, 40, -100]} sunCol="#ff8a4a" />
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={std('#4a5a3a', 0.95)}><planeGeometry args={[2000, 2000]} /></mesh>
          <Mountains />
          <Glow position={[0, 40, -320]} size={500} color="#ff5a1a" opacity={0.5} fall={2.5} stretch={[1.5, 0.35]} />
        </>
      );
    }
    case 'ocean-fire':
      return (
        <>
          <DCam L={L} t={t} pos={[0, 7, 30 - L * 3]} target={[0, 8, -100]} fov={55} />
          {fireSky(t, lerp(1, 2.2, phase(L, 0, 3)), { fireO: [0, 0.4, -1], hor: '#ff7a3a' })}
          <Sea t={t} size={600} color="#3a1a1a" />
          <Glow position={[0, 10, -280]} size={600} color="#ff5a1a" opacity={0.5} fall={2.5} stretch={[1.6, 0.3]} />
          <Glow position={[0, 1, -60]} size={120} color="#ff8a3a" opacity={0.25} fall={3} stretch={[0.3, 1.5]} />
        </>
      );
    case 'bunker-door': {
      const open = 1 - phase(L, 0.3, 1.3, ease.in);
      return (
        <>
          <DCam L={L} t={t} pos={[1.5, 2.2, 9]} target={[0, 2.2, 0]} fov={50} />
          <color attach="background" args={['#0a0806']} />
          <ambientLight intensity={0.15} />
          <pointLight position={[0, 2.2, 1.5]} intensity={40 * (0.15 + 0.85 * open)} color="#ff8a3a" distance={14} />
          <pointLight position={[0, 5.5, 6]} intensity={4} color="#ffe8c0" distance={10} />
          <BunkerDoor open={open} />
          {[-2.6, 2.4, 3.8].map((x, i) => <Person key={i} look={D.people[i + 30]} position={[x, -0.95, 4 + i * 0.5]} rotY={Math.PI + Math.sin(i) * 0.4} pose={{ eyes: 0.8, breath: Math.sin(t * 5 + i) * 0.6, throat: i === 1 ? 0.4 : 0 }} />)}
        </>
      );
    }
    case 'crowd-sky': {
      const r = rng(77);
      const pos = Array.from({ length: 40 }, () => [(r() - 0.5) * 40, -r() * 30, r()] as [number, number, number]);
      return (
        <>
          <DCam L={L} t={t} pos={[0, 1.2, lerp(12, 9, phase(L, 0, 3))]} target={[0, 6, -20]} fov={55} />
          {fireSky(t, 2.4, { top: '#5a1408', hor: '#ffb060' })}
          <WarmFog c="#ff8a40" near={60} far={300} />
          <hemisphereLight args={['#ffb080', '#100806', 0.3]} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={std('#140e0c', 0.95)}><planeGeometry args={[400, 400]} /></mesh>
          {pos.map(([x, z, a], i) => <Person key={i} look={DARK} position={[x, 0, z]} rotY={Math.PI + (a - 0.5) * 0.6} pose={{ lookUp: 0.6 + 0.3 * a, arms: i % 7 === 0 ? 0.3 : 0, throat: i % 5 === 0 ? 0.4 : 0 }} />)}
        </>
      );
    }
    case 'earth-engulf':
      return <EarthFire D={D} t={t} L={L} d={lerp(22, 31, phase(L, 0, 2.5))} spread={SPREAD(t)} intensity={1.1} punch={0.25} az={EARTH_AZ + 0.5 + L * 0.08} />;

    // ================= uma catástrofe global =================
    case 'earth-burn': {
      const k = phase(L, 0, 3);
      return <EarthFire D={D} t={t} L={L} d={lerp(30, 22, phase(L, 0, 5))} spread={Math.PI} intensity={1.1 + 0.35 * Math.sin(t * 6) * k} crack={k} punch={0.2} az={EARTH_AZ + L * 0.12} ring={phase(t, W('descontrolada', 'descontrolada') - 0.1, W('descontrolada', 'descontrolada') + 0.4)} />;
    }
    case 'surface': {
      const z = 20 - L * 3;
      return (
        <>
          <DCam L={L} t={t} pos={[0, 1.6, z]} target={[2, 2.5, z - 20]} fov={55} />
          {fireSky(t, 2.6, { top: '#3a0804', hor: '#ff5a1a', sun: 0 })}
          <fog attach="fog" args={['#9a3a1a', 30, 220]} />
          <hemisphereLight args={['#ff7a4a', '#100604', 0.5]} />
          <Scorched glow={phase(L, 0, 1.2) * 1.2 + (montage ? 1 : 0)} t={t} />
          {D.trees.slice(0, 30).map((x, i) => <Tree key={i} position={[x.p[0] * 2.2, 0, x.p[2] * 2 + 10]} scale={x.s} burnt={1} />)}
          <Particles data={smokeAt(D.smoke, t, [1, 0.4, 0.12], 1.5)} t={t} position={[0, 0, 0]} opacity={1} dynamic />
        </>
      );
    }
    case 'life': {
      const burn = phase(L, 0.9, 1.6, lin);
      return (
        <>
          <DCam L={L} t={t} pos={orbit(lerp(26, 21, phase(L, 0, 3)), 0.25, -0.3 + L * 0.05, [0, 2, -24])} target={[0, 3, -24]} fov={50} />
          {burn < 0.5 ? <Sky t={t} top="#3d7fd6" hor="#bfe0ff" clouds={0.4} /> : fireSky(t, 2.6, { top: '#3a0a06', hor: '#ff6a2a' })}
          <fog attach="fog" args={[burn < 0.5 ? '#bfe0ff' : '#a04a2a', 30, 160]} />
          <Hemi sky={burn < 0.5 ? '#d8ecff' : '#ff8a5a'} ground="#3a2a1a" k={1} sun={[10, 30, 10]} sunCol={burn < 0.5 ? '#fff1dc' : '#ff8a4a'} />
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={std(burn < 0.5 ? '#4a8a3a' : '#2a2018')}><planeGeometry args={[400, 400]} /></mesh>
          {D.trees.map((x, i) => <Tree key={i} position={x.p} scale={x.s} burnt={burn > 0.5 ? 1 : 0} color={i % 2 ? '#2f7a3c' : '#3f8a3a'} />)}
          {burn > 0.02 && <Particles data={flamesAt(D.treeF, t, () => Math.min(1, burn * 2) * (1 - phase(L, 2.2, 3.4)), () => phase(L, 2, 3))} t={t} opacity={1} dynamic />}
          {burn < 0.6 && Array.from({ length: 7 }, (_, i) => <group key={i} scale={1.8}><Bird position={[-8 + ((t * 3 + i * 3) % 18), 6 + Math.sin(i) * 1.5, -20 - i * 1.5]} t={t} ph={i} wobble={burn} /></group>)}
        </>
      );
    }
    case 'earth-ring':
      return <EarthFire D={D} t={t} L={L} d={lerp(28, 23, phase(L, 0, 3))} spread={Math.PI} intensity={1.1} crack={0.6} az={EARTH_AZ + 1 + L * 0.35} ring={1} punch={0.25} />;
    case 'single': {
      const we = W('unica', 'explosão');
      const pt = t > we ? 1 + 2 * Math.exp(-(t - we) * 3) : 0.35 + 0.15 * Math.sin(t * 9);
      return <EarthFire D={D} t={t} L={L} d={lerp(26, 9.5, phase(L, 0, 2.8, ease.inOut))} spread={0} point={pt} el={0.39} az={EARTH_AZ} punch={0} />;
    }
    // ================= a revelação =================
    case 'rewind':
      return <EarthFire D={D} t={t} L={L} d={lerp(22, 28, phase(L, 0, 2))} spread={SPREAD(t)} intensity={1} az={EARTH_AZ + 1.2 - L * 0.8} punch={0} />;
    case 'archive': {
      return (
        <>
          <DCam L={L} t={t} pos={[0.4, lerp(4.2, 3.2, phase(L, 0, 3)), 1.6]} target={[0, 0.9, 0]} fov={45} />
          <color attach="background" args={['#120e0a']} />
          <ambientLight intensity={0.3} />
          <pointLight position={[-1.4, 2.6, 0.4]} intensity={14} color="#ffd8a0" distance={8} />
          <mesh position={[0, 0.4, 0]} material={std('#4a3020', 0.6)}><boxGeometry args={[5, 0.8, 3]} /></mesh>
          <ReportPage stamp={0} position={[0.4, 0.82, 0]} rotation={[-Math.PI / 2, 0, -0.12]} scale={0.6} />
          {[[-1.2, 0.3, 0.3], [1.5, -0.6, -0.2], [-0.6, -0.8, 0.5]].map(([x, z, r], i) => <mesh key={i} position={[x, 0.81 + i * 0.002, z]} rotation={[-Math.PI / 2, 0, r]} material={std('#e8dcc0', 0.9)}><planeGeometry args={[1.1, 1.4]} /></mesh>)}
          <group position={[-1.6, 0.8, -0.8]}>
            <mesh position={[0, 0.03, 0]} material={std('#222')}><cylinderGeometry args={[0.25, 0.3, 0.06, 16]} /></mesh>
            <mesh position={[0, 0.5, 0]} rotation={[0, 0, 0.3]} material={std('#222')}><cylinderGeometry args={[0.03, 0.03, 1, 8]} /></mesh>
            <mesh position={[0.25, 0.95, 0]} rotation={[0, 0, -0.8]} material={std('#2a4a2a', 0.5, 0.4)}><coneGeometry args={[0.3, 0.4, 16, 1, true]} /></mesh>
            <Glow position={[0.3, 0.8, 0]} size={1.2} color="#ffd8a0" opacity={0.7} fall={5} />
          </group>
        </>
      );
    }
    case 'losalamos':
      return (
        <>
          <DCam L={L} t={t} pos={[lerp(-40, -10, phase(L, 0, 4)), lerp(40, 28, phase(L, 0, 4)), 50]} target={[0, 0, -20]} fov={50} />
          <Sky t={t} top="#5a7aa0" hor="#d8d0b8" bot="#6a5a48" sunDir={[0.5, 0.5, -1]} clouds={0.6} />
          <Hemi sky="#e8e0d0" ground="#6a5a48" k={1} />
          <Desert tint="#c8b8a0" mountains="#6a6a78" />
          <Barracks />
          {Array.from({ length: 10 }, (_, i) => <Person key={i} look={OLD(D.people[i], i)} position={[-30 + i * 6, 0, -2 - (i % 3) * 8]} rotY={i % 2 ? 1.2 : -1.6} pose={{ walk: t * 6 + i, stride: 0.5 }} />)}
        </>
      );
    case 'old-sci':
    case 'calc': {
      const calc = id === 'calc';
      const s0 = shotStart(id);
      const lines: ChalkLine[] = calc
        ? Array.from({ length: 7 }, (_, i) => ({ s: ['σ(N+N) ≈ 10⁻²⁹ cm²', 'T ≈ 10⁷ K → ?', 'E_ger = n²·σv·Q', 'E_perd = radiação + expansão', 'E_ger / E_perd ≪ 1', '⇒ NÃO SE SUSTENTA', 'margem: enorme'][i], k: phase(t, s0 + i * 0.35, s0 + i * 0.35 + 0.6, lin), y: 50 + i * 66, size: 50, col: i === 5 ? 'rgba(255,220,120,.95)' : undefined }))
        : [{ s: '¹⁴N + ¹⁴N → ?', k: 1, y: 120, size: 80 }, { s: 'T ≈ 10.000.000 °C', k: 1, y: 260, size: 60 }, { s: 'atmosfera = 78% N₂', k: 1, y: 380, size: 60 }];
      return (
        <>
          {calc
            ? <DCam L={L} t={t} pos={[lerp(-0.4, 0.4, phase(L, 0, 3)), 2.2, lerp(4.2, 3.4, phase(L, 0, 3))]} target={[0, 2.2, -5.9]} fov={50} />
            : <DCam L={L} t={t} pos={[lerp(3.5, 2, phase(L, 0, 3)), 2.1, 4.5]} target={[0, 1.9, -3]} fov={50} />}
          <ambientLight intensity={0.4} />
          <pointLight position={[0, 3.5, 1]} intensity={14} color="#ffe0b0" distance={12} />
          <Room w={12} d={12} h={4} floor="#5a4636" wall="#8a7a62" />
          <Chalkboard lines={lines} />
          {!calc && [[-2.2, -3.6, 0.3], [-0.6, -2.6, Math.PI + 0.3], [1.2, -2.8, Math.PI - 0.4], [2.6, -1.8, Math.PI - 0.8]].map(([x, z, r], i) => (
            <Person key={i} look={OLD(D.people[i + 3], i)} position={[x, 0, z]} rotY={r} pose={{ turn: Math.sin(t * 2 + i) * 0.4, breath: Math.sin(t * 3 + i) * 0.3, arms: i === 0 ? 0.25 + 0.1 * Math.sin(t * 4) : 0, mouth: i === 1 ? 0.3 + 0.3 * Math.sin(t * 9) : 0 }} />
          ))}
        </>
      );
    }
    case 'chalk-earth':
    case 'chalk-eq': {
      const eq = id === 'chalk-eq';
      const s0 = shotStart(id);
      const p = (a: number, b: number) => phase(t, s0 + a, s0 + b, lin);
      const lines: ChalkLine[] = eq
        ? [
          { s: '¹⁴N + ¹⁴N', k: p(0.1, 0.8), y: 110, size: 86, x: 60 },
          { s: '→ ²⁴Mg + α + ENERGIA', k: p(0.8, 1.8), y: 230, size: 64, x: 60 },
          { s: 'ENERGIA → nova reação → ...?', k: p(2.0, 3.0), y: 380, size: 52, x: 60, col: 'rgba(255,210,120,.95)' },
        ]
        : [{ s: 'ATMOSFERA', k: p(1.0, 1.6), y: 70, size: 56, x: 620 }, { s: 'IGNIÇÃO?', k: p(1.8, 2.4), y: 440, size: 72, x: 600, col: 'rgba(255,190,120,.95)' }];
      const extra = eq ? undefined : (g: CanvasRenderingContext2D) => {
        g.strokeStyle = 'rgba(245,245,235,.9)'; g.lineWidth = 7;
        g.beginPath(); g.arc(320, 256, 150, 0, Math.PI * 2 * p(0, 0.8)); g.stroke();
        g.setLineDash([14, 12]); g.lineWidth = 4;
        g.beginPath(); g.arc(320, 256, 195, 0, Math.PI * 2 * p(0.7, 1.4)); g.stroke(); g.setLineDash([]);
        const f = p(1.4, 2.6);
        g.strokeStyle = 'rgba(255,190,120,.95)'; g.lineWidth = 5;
        for (let i = 0; i < Math.floor(f * 14); i++) {
          const a = -Math.PI / 2 + (i - 7) * 0.32, x = 320 + Math.cos(a) * 200, y = 256 + Math.sin(a) * 200;
          g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 30 + 14, y + Math.sin(a) * 30, x + Math.cos(a) * 55, y + Math.sin(a) * 55); g.stroke();
        }
      };
      return (
        <>
          <DCam L={L} t={t} pos={[lerp(0.4, -0.3, phase(L, 0, 3)), 2.2, lerp(4.2, 3.5, phase(L, 0, 3))]} target={[0, 2.2, -5.9]} fov={50} />
          <ambientLight intensity={0.45} />
          <pointLight position={[0, 3.5, -2]} intensity={12} color="#ffe0b0" distance={10} />
          <Room w={12} d={12} h={4} floor="#5a4636" wall="#8a7a62" />
          <Chalkboard lines={lines} extra={extra} />
        </>
      );
    }
    case 'chain-sepia': {
      const t0 = shotStart('chain-sepia') + 0.2;
      return <MolScene D={D} t={t} L={L} lat="latN" heat={0.2} trig={chainTrig(D.latN, t0, 1.6)} cam={[Math.sin(t * 0.3) * 3, 1, lerp(8, 26, phase(L, 0.2, 2.8))]} bg="#0a0806" glow={0.3 * phase(L, 1, 2.5)} />;
    }
    case 'fizzle': {
      const t0 = shotStart('fizzle') + 0.3;
      return <MolScene D={D} t={t} L={L} lat="latN" heat={0.2} trig={fizzleTrig(D.latN, t0)} cam={[Math.sin(t * 0.3) * 3, 1, lerp(10, 18, phase(L, 0, 4))]} bg="#04060c" />;
    }
    case 'report': {
      const wd = W('descartada', 'descartada');
      const stamp = t < wd - 0.05 ? 0 : clamp01((t - wd + 0.05) / 0.18);
      return (
        <>
          <DCam L={L} t={t} pos={[0.1, lerp(3.4, 2.9, phase(L, 0, 3)), 0.35]} target={[0, 0.8, 0]} fov={45} punch={0.1} />
          <color attach="background" args={['#120e0a']} />
          <ambientLight intensity={0.35} />
          <pointLight position={[-1, 2.6, 0.6]} intensity={12} color="#ffe0b0" distance={8} />
          <mesh position={[0, 0.4, 0]} material={std('#4a3020', 0.6)}><boxGeometry args={[5, 0.8, 3]} /></mesh>
          <ReportPage stamp={stamp} position={[0, 0.81, 0]} rotation={[-Math.PI / 2, 0, 0.04]} scale={0.62} />
        </>
      );
    }
    case 'trinity-wait':
      return <DesertScene D={D} t={t} L={L} age={null} cam={[0, 1.7, lerp(260, 254, phase(L, 0, 3))]} target={[0, 8, 0]} fov={40} sepia observers dawn={0.05} />;
    case 'trinity': {
      const age = (t - TRINITY()) * 1.1;
      return <DesertScene D={D} t={t} L={L} age={age < 0 ? null : age} S={9} cam={[0, 1.7, 254]} target={[0, lerp(10, 60, phase(L, 0.4, 3)), 0]} fov={45} sepia observers dawn={0.05} />;
    }
    case 'earth-fragile':
      return <EarthFire D={D} t={t} L={L} d={lerp(13, 17, phase(L, 0, 3))} spread={0} az={EARTH_AZ - 0.6 + L * 0.05} punch={0.15} />;
    case 'earth-final':
      return <EarthFire D={D} t={t} L={L} d={lerp(15, 32, phase(L, 0, 7))} spread={0} az={EARTH_AZ - 0.8 + L * 0.04} punch={0} />;
  }
  return null;
}
void B; void E; void keys;
