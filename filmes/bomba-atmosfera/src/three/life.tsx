// Mundo "do dia a dia" em estilo cartoon 3D: pessoas, carros, ruas com prédios, árvores, fogão,
// pássaros, cabine de avião, motor (pistão), mar visto de cima e cronômetro.
// Tudo feito com formas simples e materiais padrão (precisa de luzes na cena).
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Glow, V3 } from './kit';
import { rng } from '../timeline';

const cache = new Map<string, THREE.Material>();
/** material padrão com cache (cor fixa) */
export const std = (color: string, rough = 0.62, metal = 0) => {
  const k = `${color}|${rough}|${metal}`;
  let m = cache.get(k);
  if (!m) { m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal }); cache.set(k, m); }
  return m;
};
/** material sem luz (telas, faróis, janelas acesas) */
export const flat = (color: string) => {
  const k = `flat|${color}`;
  let m = cache.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); cache.set(k, m); }
  return m;
};

const SKIN = ['#f2c7a5', '#d9a27c', '#a86f4c', '#7a4a2e', '#ffd9bd'];
const SHIRT = ['#ff5a5f', '#2f86ff', '#ffc531', '#3fcf8e', '#9b6bff', '#ff8a3d', '#f4f4f4', '#2bc4d8', '#e84393'];
const PANTS = ['#2b3550', '#3a3a44', '#46607e', '#5a4636', '#1f2a3a'];
const HAIR = ['#2a1a12', '#5a3a22', '#111111', '#c9a26b', '#8a3b1c'];

export type Look = { skin: string; shirt: string; pants: string; hair: string; long?: boolean };
export const looks = (n: number, seed = 3): Look[] => {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({
    skin: SKIN[Math.floor(r() * SKIN.length)], shirt: SHIRT[Math.floor(r() * SHIRT.length)],
    pants: PANTS[Math.floor(r() * PANTS.length)], hair: HAIR[Math.floor(r() * HAIR.length)], long: r() < 0.45,
  }));
};

/** pose: walk = fase da passada (rad), stride = amplitude; ears/throat = mãos nos ouvidos/no peito (0..1);
 *  breath = respiração (-1..1); eyes = olhos arregalados (0..1); mouth = boca aberta (0..1); lookUp = cabeça para cima;
 *  arms = braços abertos (alívio); slump = curvar o tronco */
const lerpN = (a: number, b: number, k: number) => a + (b - a) * k;
export type Pose = { walk?: number; stride?: number; ears?: number; throat?: number; breath?: number; eyes?: number; mouth?: number; lookUp?: number; arms?: number; slump?: number; turn?: number; phone?: number };

export const Person: React.FC<{ look: Look; position?: V3; rotY?: number; scale?: number; pose?: Pose; hold?: React.ReactNode }> = ({ look, position = [0, 0, 0], rotY = 0, scale = 1, pose = {}, hold }) => {
  const { walk = 0, stride = 0, ears = 0, throat = 0, breath = 0, eyes = 0, mouth = 0, lookUp = 0, arms = 0, slump = 0, turn = 0, phone = 0 } = pose;
  const sw = Math.sin(walk) * stride;
  const bob = Math.abs(Math.cos(walk)) * stride * 0.05;
  const skin = std(look.skin, 0.7), shirt = std(look.shirt, 0.75), pants = std(look.pants, 0.8), hair = std(look.hair, 0.9);
  const shoe = std('#222831', 0.6), eye = std('#14161c', 0.3), white = std('#ffffff', 0.4);
  const ch = 1 + 0.05 * breath;
  // braço: rotação do ombro (x = frente/trás, z = abrir) e do cotovelo
  const arm = (side: 1 | -1) => {
    const sx = -sw * 0.8 * (side === 1 ? 1 : -1) * (1 - ears) * (1 - throat) - throat * 0.9 - ears * 0.25;
    const sz = side * (0.12 + ears * 1.85 + throat * -0.35 + arms * 1.9);
    const ex = -0.25 * stride - throat * 1.7;
    const ez = side * (-ears * 2.35);
    const ph = side === 1 ? phone : 0;
    return (
      <group position={[side * 0.25, 0.6, 0]} rotation={[lerpN(sx, -0.35, ph), 0, lerpN(sz, side * 0.06, ph)]}>
        <mesh position={[0, -0.16, 0]} material={shirt}><capsuleGeometry args={[0.07, 0.2, 4, 10]} /></mesh>
        <group position={[0, -0.33, 0]} rotation={[lerpN(ex, -1.5, ph), 0, lerpN(ez, 0, ph)]}>
          <mesh position={[0, -0.15, 0]} material={skin}><capsuleGeometry args={[0.058, 0.2, 4, 10]} /></mesh>
          <mesh position={[0, -0.32, 0]} material={skin}><sphereGeometry args={[0.07, 12, 10]} /></mesh>
          {ph > 0 && hold ? <group position={[0, -0.36, 0.02]} rotation={[-0.64, 0, 0]}>{hold}</group> : null}
        </group>
      </group>
    );
  };
  const leg = (side: 1 | -1) => (
    <group position={[side * 0.1, 0.9, 0]} rotation={[sw * 0.7 * side, 0, 0]}>
      <mesh position={[0, -0.4, 0]} material={pants}><capsuleGeometry args={[0.08, 0.62, 4, 10]} /></mesh>
      <mesh position={[0, -0.85, 0.06]} material={shoe}><boxGeometry args={[0.13, 0.09, 0.26]} /></mesh>
    </group>
  );
  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, rotY, 0]} scale={scale}>
      {leg(1)}{leg(-1)}
      <group position={[0, 0.9, 0]} rotation={[slump * 0.5, turn * 0.3, 0]}>
        <mesh position={[0, 0.02, 0]} material={pants}><boxGeometry args={[0.34, 0.16, 0.2]} /></mesh>
        <mesh position={[0, 0.33, 0]} scale={[1.08 * ch, 1, 0.72 * ch]} material={shirt}><capsuleGeometry args={[0.18, 0.34, 6, 14]} /></mesh>
        {arm(1)}{arm(-1)}
        {/* cabeça */}
        <group position={[0, 0.8, 0]} rotation={[-lookUp * 0.6, turn * 0.5, 0]}>
          <mesh material={skin}><sphereGeometry args={[0.16, 20, 16]} /></mesh>
          <mesh position={[0, 0.06, -0.025]} scale={[1.06, 0.78, 1.06]} material={hair}><sphereGeometry args={[0.165, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} /></mesh>
          {look.long && <mesh position={[0, -0.05, -0.08]} scale={[1, 1.3, 0.6]} material={hair}><sphereGeometry args={[0.16, 14, 10]} /></mesh>}
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.058, 0.02, 0.138]}>
              <mesh scale={1 + eyes * 0.9} material={white}><sphereGeometry args={[0.028, 10, 8]} /></mesh>
              <mesh position={[0, 0, 0.018]} scale={1 - eyes * 0.25} material={eye}><sphereGeometry args={[0.017, 8, 6]} /></mesh>
            </group>
          ))}
          <mesh position={[0, -0.075, 0.145]} scale={[1 - mouth * 0.3, 0.25 + mouth * 1.1, 0.4]} material={eye}><sphereGeometry args={[0.03, 10, 8]} /></mesh>
          {[-1, 1].map((s) => <mesh key={s} position={[s * 0.16, 0, 0]} material={skin}><sphereGeometry args={[0.035, 8, 6]} /></mesh>)}
        </group>
      </group>
    </group>
  );
};

// ---------------- carros ----------------
const CARC = ['#e63946', '#2f86ff', '#ffc531', '#f4f4f4', '#3fcf8e', '#1d2b3a', '#ff8a3d', '#8e9aaf'];
export const carColors = (n: number, seed = 5) => { const r = rng(seed); return Array.from({ length: n }, () => CARC[Math.floor(r() * CARC.length)]); };

/** carro ao longo de +Z (frente). wheel = ângulo das rodas; lights = faróis; hazard = pisca-alerta; smoke = fumaça do escape */
export const Car: React.FC<{ color: string; position?: V3; rotY?: number; t: number; wheel?: number; lights?: number; hazard?: number; shake?: number; scale?: number; tilt?: number }> = ({ color, position = [0, 0, 0], rotY = 0, t, wheel = 0, lights = 1, hazard = 0, shake = 0, scale = 1, tilt = 0 }) => {
  const body = std(color, 0.35, 0.25), glass = std('#1a2433', 0.15, 0.6), tire = std('#16181d', 0.9), rim = std('#c9ced6', 0.3, 0.7), dark = std('#2a2f38', 0.7);
  const jit = shake * 0.025 * Math.sin(t * 71) ;
  const blink = hazard > 0 && Math.sin(t * 9) > 0 ? 1 : 0;
  return (
    <group position={[position[0], position[1] + jit, position[2]]} rotation={[0, rotY, tilt]} scale={scale}>
      <mesh position={[0, 0.58, 0]} material={body}><boxGeometry args={[1.86, 0.52, 4.1]} /></mesh>
      <mesh position={[0, 0.58, 2.06]} material={dark}><boxGeometry args={[1.7, 0.22, 0.04]} /></mesh>
      <mesh position={[0, 1.04, -0.25]} material={body}><boxGeometry args={[1.66, 0.46, 2.0]} /></mesh>
      <mesh position={[0, 1.04, 0.77]} rotation={[0.55, 0, 0]} material={glass}><boxGeometry args={[1.58, 0.5, 0.06]} /></mesh>
      <mesh position={[0, 1.04, -1.27]} rotation={[-0.45, 0, 0]} material={glass}><boxGeometry args={[1.58, 0.46, 0.06]} /></mesh>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.84, 1.06, -0.25]} material={glass}><boxGeometry args={[0.02, 0.34, 1.7]} /></mesh>)}
      {[[-1, 1.33], [1, 1.33], [-1, -1.33], [1, -1.33]].map(([s, z], i) => (
        <group key={i} position={[s * 0.92, 0.36, z]} rotation={[wheel, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} material={tire}><cylinderGeometry args={[0.36, 0.36, 0.26, 18]} /></mesh>
          <mesh position={[s * 0.135, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={rim}><cylinderGeometry args={[0.2, 0.2, 0.02, 6]} /></mesh>
        </group>
      ))}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.65, 0.66, 2.06]} material={flat(lights > 0.3 ? '#fff6d8' : '#8a8a80')}><boxGeometry args={[0.34, 0.14, 0.03]} /></mesh>
          <Glow position={[s * 0.65, 0.66, 2.3]} size={1.6} color="#fff2c8" opacity={0.55 * lights} fall={6} />
          <mesh position={[s * 0.7, 0.68, -2.06]} material={flat('#ff2a2a')}><boxGeometry args={[0.32, 0.12, 0.03]} /></mesh>
          <Glow position={[s * 0.7, 0.68, -2.25]} size={0.9} color="#ff3030" opacity={0.35 * lights + 0.8 * blink} fall={6} />
          <Glow position={[s * 0.95, 0.66, 2.0]} size={0.8} color="#ffa020" opacity={blink * hazard} fall={6} />
        </group>
      ))}
    </group>
  );
};

// ---------------- rua, prédios, postes ----------------
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const tx = new THREE.CanvasTexture(c);
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(rep[0], rep[1]);
  tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return tx;
}

export const Street: React.FC<{ len?: number; night?: number }> = ({ len = 400, night = 0 }) => {
  const road = useMemo(() => new THREE.MeshStandardMaterial({
    roughness: 0.9, map: canvasTex(256, 256, (g) => {
      g.fillStyle = '#3b3f47'; g.fillRect(0, 0, 256, 256);
      const r = rng(4); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? 0 : 255},${r() < 0.5 ? 0 : 255},255,${r() * 0.05})`; g.fillRect(r() * 256, r() * 256, 2, 2); }
      g.fillStyle = '#f2d24b'; g.fillRect(122, 0, 5, 140); g.fillRect(131, 0, 5, 140);
      g.fillStyle = '#e8e8e8'; g.fillRect(8, 0, 6, 256); g.fillRect(242, 0, 6, 256);
    }, [1, len / 14]),
  }), [len]);
  const walk = useMemo(() => new THREE.MeshStandardMaterial({
    roughness: 0.85, map: canvasTex(128, 128, (g) => { g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#8f887c'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); }, [3, len / 2]),
  }), [len]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -len / 2 + 40]} material={road}><planeGeometry args={[12, len]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 9, 0.12, -len / 2 + 40]} material={walk}><boxGeometry args={[6, 0.24, len]} /></mesh>
          <mesh position={[s * 6.05, 0.12, -len / 2 + 40]} material={std('#9a948a')}><boxGeometry args={[0.2, 0.26, len]} /></mesh>
        </group>
      ))}
      <Buildings len={len} night={night} />
      {Array.from({ length: Math.floor(len / 24) }, (_, i) => (
        <group key={i} position={[(i % 2 ? 1 : -1) * 6.6, 0, 30 - i * 24]}>
          <mesh position={[0, 2.8, 0]} material={std('#3a414c', 0.5, 0.5)}><cylinderGeometry args={[0.08, 0.1, 5.6, 8]} /></mesh>
          <mesh position={[(i % 2 ? -1 : 1) * 0.5, 5.55, 0]} material={std('#3a414c', 0.5, 0.5)}><boxGeometry args={[1.1, 0.12, 0.25]} /></mesh>
          <Glow position={[(i % 2 ? -1 : 1) * 0.9, 5.4, 0]} size={2.2} color="#ffd890" opacity={0.15 + 0.6 * night} fall={5} />
        </group>
      ))}
    </group>
  );
};

const BCOL = ['#e9d8c4', '#c8d6e5', '#f2c6a0', '#a7c4bc', '#d6c1e8', '#f0e0a8', '#9fb3c8', '#e2b4a6'];
const Buildings: React.FC<{ len: number; night: number }> = ({ len, night }) => {
  const list = useMemo(() => {
    const r = rng(12); const out: { x: number; z: number; w: number; h: number; d: number; c: string; tex: THREE.Texture }[] = [];
    const win = (c: string, lit: number) => canvasTex(64, 64, (g) => {
      g.fillStyle = c; g.fillRect(0, 0, 64, 64);
      g.fillStyle = lit > 0.5 ? '#ffe7a8' : '#5d7899'; g.fillRect(12, 10, 40, 34);
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(12, 10, 40, 6);
    });
    for (const s of [-1, 1]) {
      let z = 40;
      while (z > -len + 40) {
        const w = 8 + r() * 6, h = 8 + r() * 26, d = 8 + r() * 4, c = BCOL[Math.floor(r() * BCOL.length)];
        const tex = win(c, r()); tex.repeat.set(Math.round(d / 2.4), Math.round(h / 3));
        out.push({ x: s * (12 + w / 2), z: z - d / 2, w, h, d, c, tex });
        z -= d + 0.6;
      }
    }
    return out.map((b) => ({ ...b, mat: new THREE.MeshStandardMaterial({ map: b.tex, roughness: 0.8 }) }));
  }, [len]);
  return (
    <>
      {list.map((b, i) => (
        <group key={i}>
          <mesh position={[b.x, b.h / 2, b.z]} material={b.mat}><boxGeometry args={[b.w, b.h, b.d]} /></mesh>
          <mesh position={[b.x, b.h + 0.2, b.z]} material={std('#6b6f78')}><boxGeometry args={[b.w + 0.3, 0.4, b.d + 0.3]} /></mesh>
        </group>
      ))}
      {night > 0 && list.map((b, i) => (i % 3 === 0 ? <Glow key={'g' + i} position={[b.x - Math.sign(b.x) * (b.w / 2 + 0.2), b.h * 0.5, b.z]} size={b.h * 0.8} color="#ffcf80" opacity={0.08 * night} fall={3} /> : null))}
    </>
  );
};

// ---------------- natureza ----------------
export const Tree: React.FC<{ position?: V3; scale?: number; burnt?: number; color?: string }> = ({ position = [0, 0, 0], scale = 1, burnt = 0, color = '#2f9e44' }) => {
  const leaf = std(burnt > 0.5 ? '#2a221d' : color, 0.85), trunk = std(burnt > 0.5 ? '#1a1412' : '#6b4226', 0.9);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.7, 0]} material={trunk}><cylinderGeometry args={[0.16, 0.22, 1.4, 8]} /></mesh>
      <mesh position={[0, 2.0, 0]} material={leaf}><coneGeometry args={[1.1, 1.9, 9]} /></mesh>
      <mesh position={[0, 2.9, 0]} material={leaf}><coneGeometry args={[0.8, 1.5, 9]} /></mesh>
      <mesh position={[0, 3.6, 0]} material={leaf}><coneGeometry args={[0.5, 1.1, 9]} /></mesh>
    </group>
  );
};
export const forest = (n = 70, seed = 9, w = 40, d = 60): { p: V3; s: number }[] => {
  const r = rng(seed);
  return Array.from({ length: n }, () => ({ p: [(r() - 0.5) * w, 0, -r() * d] as V3, s: 0.8 + r() * 0.8 }));
};

/** pássaro simples (asas batendo) voando ao longo de +X */
export const Bird: React.FC<{ position: V3; t: number; ph?: number; rotY?: number; wobble?: number }> = ({ position, t, ph = 0, rotY = 0, wobble = 0 }) => {
  const f = Math.sin(t * 11 + ph * 7) * (0.7 + wobble * 0.3);
  const m = std('#2d3440', 0.7), b = std('#f4a62a', 0.6);
  return (
    <group position={position} rotation={[Math.sin(t * 5 + ph) * wobble * 0.5, rotY, Math.sin(t * 3 + ph) * wobble * 0.6]}>
      <mesh rotation={[0, 0, Math.PI / 2]} material={m}><capsuleGeometry args={[0.1, 0.35, 4, 8]} /></mesh>
      <mesh position={[0.32, 0.02, 0]} rotation={[0, 0, -Math.PI / 2]} material={b}><coneGeometry args={[0.04, 0.12, 6]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s} rotation={[s * f, 0, 0]}>
          <mesh position={[-0.04, 0, s * 0.42]} rotation={[0, s * 0.35, 0]} material={m}><boxGeometry args={[0.26, 0.02, 0.8]} /></mesh>
        </group>
      ))}
    </group>
  );
};

// ---------------- cozinha: fogão ----------------
export const Stove: React.FC<{ position?: V3 }> = ({ position = [0, 0, 0] }) => {
  const white = std('#eef0f2', 0.35, 0.1), black = std('#1b1d22', 0.4, 0.3), steel = std('#9aa3ad', 0.3, 0.8);
  const burners: V3[] = [[-0.5, 0, -0.35], [0.5, 0, -0.35], [-0.5, 0, 0.35], [0.5, 0, 0.35]];
  return (
    <group position={position}>
      <mesh position={[0, -0.9, 0]} material={white}><boxGeometry args={[2.2, 1.8, 1.6]} /></mesh>
      <mesh position={[0, 0.02, 0]} material={black}><boxGeometry args={[2.2, 0.06, 1.6]} /></mesh>
      <mesh position={[0, -0.95, 0.81]} material={black}><boxGeometry args={[1.6, 0.9, 0.02]} /></mesh>
      {[-0.7, -0.25, 0.25, 0.7].map((x) => <mesh key={x} position={[x, -0.2, 0.83]} rotation={[Math.PI / 2, 0, 0]} material={steel}><cylinderGeometry args={[0.08, 0.08, 0.08, 12]} /></mesh>)}
      {burners.map((b, i) => (
        <group key={i} position={[b[0], 0.08, b[2]]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={steel}><torusGeometry args={[0.16, 0.035, 8, 24]} /></mesh>
          {[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, 0.06, 0]} rotation={[0, (k * Math.PI) / 4, 0]} material={black}><boxGeometry args={[0.62, 0.04, 0.04]} /></mesh>)}
        </group>
      ))}
    </group>
  );
};
export const STOVE_BURNERS: V3[] = [[-0.5, 0.1, -0.35], [0.5, 0.1, -0.35], [-0.5, 0.1, 0.35], [0.5, 0.1, 0.35]];

// ---------------- motor: cilindro e pistão (corte) ----------------
export const EngineCut: React.FC<{ t: number; rpm: number; spark: number; position?: V3 }> = ({ t, rpm, spark, position = [0, 0, 0] }) => {
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9fd3ff', transparent: true, opacity: 0.18, roughness: 0.1, metalness: 0.2, depthWrite: false }), []);
  const steel = std('#aab3bf', 0.3, 0.85), dark = std('#3b4350', 0.5, 0.6);
  const y = Math.sin(rpm) * 0.9;
  const rodA = Math.asin(Math.cos(rpm) * 0.45);
  return (
    <group position={position}>
      <mesh position={[0, 1.2, 0]} material={glass}><cylinderGeometry args={[1, 1, 3.4, 32, 1, true]} /></mesh>
      <mesh position={[0, 2.95, 0]} material={dark}><cylinderGeometry args={[1.08, 1.08, 0.12, 32]} /></mesh>
      <mesh position={[0, 3.15, 0]} material={steel}><cylinderGeometry args={[0.09, 0.09, 0.4, 10]} /></mesh>
      <Glow position={[0, 2.8, 0]} size={2.6 * spark} color="#9fd8ff" opacity={spark} fall={6} />
      <Glow position={[0, 2.2, 0]} size={3.2 * spark} color="#ff9a3a" opacity={spark * 0.8} fall={4} />
      <group position={[0, y, 0]}>
        <mesh material={steel}><cylinderGeometry args={[0.96, 0.96, 0.9, 32]} /></mesh>
        {[0.25, 0.35].map((h) => <mesh key={h} position={[0, h, 0]} material={dark}><torusGeometry args={[0.965, 0.02, 6, 32]} /></mesh>)}
        <mesh position={[0, -1.1, 0]} rotation={[0, 0, rodA]} material={dark}><boxGeometry args={[0.22, 2.0, 0.22]} /></mesh>
      </group>
      <mesh position={[0, -2.1, 0]} rotation={[Math.PI / 2, 0, 0]} material={dark}><cylinderGeometry args={[0.9, 0.9, 0.4, 24]} /></mesh>
    </group>
  );
};

// ---------------- cabine do avião ----------------
export const Cockpit: React.FC<{ t: number; alarm: number; looks: Look[]; tension?: number }> = ({ t, alarm, looks: lk, tension = 0 }) => {
  const panel = std('#262b33', 0.6, 0.3), frame = std('#3a404a', 0.5, 0.4), seat = std('#4a3a30', 0.8);
  const blink = alarm > 0 && Math.sin(t * 10) > 0 ? 1 : 0;
  const screens: [number, number, string][] = [[-1.6, 0, '#1b6dff'], [-0.8, 0, '#14c08a'], [0.8, 0, '#14c08a'], [1.6, 0, '#1b6dff'], [0, 0.1, '#ffb020']];
  return (
    <group>
      {/* painel */}
      <mesh position={[0, 0.9, -1.6]} rotation={[-0.35, 0, 0]} material={panel}><boxGeometry args={[4.6, 0.9, 0.6]} /></mesh>
      {screens.map(([x, y, c], i) => (
        <mesh key={i} position={[x, 1.02 + y, -1.28]} rotation={[-0.35, 0, 0]} material={flat(alarm > 0.3 && i === 4 ? (blink ? '#ff2a2a' : '#5a0d0d') : c)}><planeGeometry args={[0.6, 0.38]} /></mesh>
      ))}
      <Glow position={[0, 1.4, -1.2]} size={3.5} color="#ff2a2a" opacity={0.45 * blink * alarm} fall={4} />
      {/* janelas (moldura) */}
      {[-2.3, -0.75, 0.75, 2.3].map((x, i) => <mesh key={i} position={[x, 2.1, -2.0]} rotation={[0, 0, (i < 2 ? -1 : 1) * 0.08]} material={frame}><boxGeometry args={[0.16, 1.9, 0.16]} /></mesh>)}
      <mesh position={[0, 3.05, -1.9]} material={frame}><boxGeometry args={[4.9, 0.18, 0.4]} /></mesh>
      <mesh position={[0, 3.4, -0.5]} rotation={[0.5, 0, 0]} material={panel}><boxGeometry args={[4.9, 0.1, 2.6]} /></mesh>
      {/* pilotos de costas */}
      {[-0.72, 0.72].map((x, i) => (
        <group key={i} position={[x, 0, 0.6]}>
          <mesh position={[0, 0.65, 0.35]} material={seat}><boxGeometry args={[0.62, 1.0, 0.2]} /></mesh>
          <Person look={lk[i]} position={[0, 0.1, -0.05]} rotY={Math.PI} pose={{ throat: 0, arms: 0, turn: Math.sin(t * (1.5 + i) + i) * 0.4 * tension, slump: -0.1 }} />
          <mesh position={[0, 1.8, -0.05]} rotation={[0, 0, Math.PI / 2]} material={std('#15181d')}><torusGeometry args={[0.19, 0.025, 6, 16, Math.PI]} /></mesh>
          <mesh position={[0, 1.9, -0.05]} material={std('#1f2633', 0.5)}><cylinderGeometry args={[0.17, 0.19, 0.08, 14]} /></mesh>
          {/* manche */}
          <mesh position={[0, 0.85, -0.75]} rotation={[0.3 + Math.sin(t * 2 + i) * 0.15 * tension, 0, 0]} material={std('#15181d')}><boxGeometry args={[0.5, 0.08, 0.08]} /></mesh>
        </group>
      ))}
    </group>
  );
};

// ---------------- mar visto de cima (ondas) ----------------
export const Sea: React.FC<{ t: number; size?: number; color?: string; y?: number }> = ({ t, size = 300, color = '#1677c9', y = 0 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color(color) } },
    vertexShader: `uniform float uT; varying float vH; varying vec3 vW;
      void main(){ vec3 p = position;
        float h = sin(p.x*0.18+uT*1.3)*0.5 + sin(p.y*0.23-uT*1.1)*0.45 + sin((p.x+p.y)*0.5+uT*2.1)*0.18;
        p.z += h; vH = h; vec4 w = modelMatrix*vec4(p,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uC; varying float vH; varying vec3 vW;
      void main(){ vec3 c = uC*(0.75+0.35*vH) + vec3(0.9,0.97,1.0)*smoothstep(0.7,1.0,vH)*0.6;
        float f = smoothstep(40.0, 160.0, length(vW.xz - cameraPosition.xz));
        gl_FragColor = vec4(mix(c, vec3(0.62,0.82,0.95), f*0.8), 1.0); }`,
  }), [color]);
  mat.uniforms.uT.value = t;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} material={mat}>
      <planeGeometry args={[size, size, 160, 160]} />
    </mesh>
  );
};

// ---------------- cronômetro ----------------
export const Stopwatch: React.FC<{ secs: number; t: number; position?: V3; scale?: number; alarm?: number }> = ({ secs, t, position = [0, 0, 0], scale = 1, alarm = 0 }) => {
  const shake = alarm * Math.sin(t * 60) * 0.06;
  const ang = -(secs / 5) * Math.PI * 2;
  return (
    <group position={position} scale={scale} rotation={[0, 0, shake]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={std('#f4f6f8', 0.4)}><cylinderGeometry args={[2, 2, 0.4, 48]} /></mesh>
      <mesh material={std('#ff4757', 0.4, 0.2)}><torusGeometry args={[2.05, 0.22, 16, 64]} /></mesh>
      <mesh position={[0, 2.5, 0]} material={std('#ff4757', 0.4, 0.2)}><cylinderGeometry args={[0.3, 0.3, 0.5, 16]} /></mesh>
      <mesh position={[0, 2.85, 0]} material={std('#d0d4da', 0.3, 0.8)}><boxGeometry args={[0.9, 0.25, 0.35]} /></mesh>
      {Array.from({ length: 5 }, (_, i) => (
        <mesh key={i} position={[Math.sin((i / 5) * Math.PI * 2) * 1.65, Math.cos((i / 5) * Math.PI * 2) * 1.65, 0.22]} rotation={[0, 0, -(i / 5) * Math.PI * 2]} material={std('#2b2f38')}><boxGeometry args={[0.12, 0.4, 0.04]} /></mesh>
      ))}
      <group position={[0, 0, 0.25]} rotation={[0, 0, ang]}>
        <mesh position={[0, 0.75, 0]} material={std('#ff4757', 0.4)}><boxGeometry args={[0.1, 1.5, 0.05]} /></mesh>
      </group>
      <mesh position={[0, 0, 0.27]} rotation={[Math.PI / 2, 0, 0]} material={std('#2b2f38')}><cylinderGeometry args={[0.14, 0.14, 0.06, 16]} /></mesh>
    </group>
  );
};
