// Objetos deste filme: moléculas do ar (N₂ e O₂), chamas, rodovia à noite, voos ao redor da Terra,
// avião sobre as nuvens, fundo do mar com peixes e bolhas, e glóbulos vermelhos num vaso sanguíneo.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { rng } from '../timeline';
import type { ParticleData, V3 } from './kit';
import { Glow } from './kit';
import { Ball } from './objects';

const hexRGB = (h: string) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(Math.max(1e-6, r()))) * Math.cos(2 * Math.PI * r());
const empty = (n: number): ParticleData => ({ position: new Float32Array(n * 3), color: new Float32Array(n * 3), size: new Float32Array(n), phase: new Float32Array(n) });

// ---------------- ar: moléculas ----------------
/** cada molécula = 2 átomos; tipo 0 = N₂ (azul), 1 = O₂ (vermelho), 2 = argônio (1 átomo, lilás) */
export type Air = { n: number; c: Float32Array; v: Float32Array; ax: Float32Array; kind: Uint8Array; pop: Float32Array; n2: ParticleData; o2: ParticleData };
export function makeAir(n = 1400, box = 30, seed = 3): Air {
  const R = rng(seed);
  const c = new Float32Array(n * 3), v = new Float32Array(n * 3), ax = new Float32Array(n * 3), kind = new Uint8Array(n), pop = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    c.set([(R() - 0.5) * box, (R() - 0.5) * box, (R() - 0.5) * box], i * 3);
    v.set([gauss(R) * 0.6, gauss(R) * 0.6, gauss(R) * 0.6], i * 3);
    const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    ax.set([s * Math.cos(a), u, s * Math.sin(a)], i * 3);
    const k = R();
    kind[i] = k < 0.78 ? 0 : k < 0.99 ? 1 : 2;
    pop[i] = R();
  }
  return { n, c, v, ax, kind, pop, n2: empty(n * 2), o2: empty(n * 2) };
}
/** o2: 1 = oxigênio presente, 0 = sumiu (cada molécula some num instante levemente diferente) */
export function airAt(a: Air, t: number, o2: number, box = 30) {
  const { n, c, v, ax, kind, pop, n2, o2: ox } = a;
  const N = hexRGB('#4f8cff'), O = hexRGB('#ff4a4a'), Ar = hexRGB('#c79bff');
  for (let i = 0; i < n; i++) {
    let x = c[i * 3] + v[i * 3] * t, y = c[i * 3 + 1] + v[i * 3 + 1] * t, z = c[i * 3 + 2] + v[i * 3 + 2] * t;
    const h = box / 2;
    x = ((((x + h) % box) + box) % box) - h; y = ((((y + h) % box) + box) % box) - h; z = ((((z + h) % box) + box) % box) - h;
    const ang = t * (1 + pop[i] * 2);
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const dx = (ax[i * 3] * ca - ax[i * 3 + 2] * sa) * 0.32, dy = ax[i * 3 + 1] * 0.32, dz = (ax[i * 3] * sa + ax[i * 3 + 2] * ca) * 0.32;
    const isO = kind[i] === 1;
    const tgt = isO ? ox : n2;
    // presença individual (some/volta em cascata)
    const k = isO ? Math.min(1, Math.max(0, (o2 - pop[i] * 0.5) * 2)) : 1;
    const col = isO ? O : kind[i] === 2 ? Ar : N;
    for (let j = 0; j < 2; j++) {
      const s = j ? 1 : -1, q = (i * 2 + j) * 3;
      if (kind[i] === 2 && j) { tgt.size[i * 2 + j] = 0; continue; }
      tgt.position[q] = x + dx * s; tgt.position[q + 1] = y + dy * s; tgt.position[q + 2] = z + dz * s;
      const b = k * (1 + 1.5 * Math.max(0, 1 - Math.abs(k - 0.5) * 2) * (isO ? 1 : 0));
      tgt.color[q] = col[0] * b; tgt.color[q + 1] = col[1] * b; tgt.color[q + 2] = col[2] * b;
      tgt.size[i * 2 + j] = (kind[i] === 2 ? 0.4 : 0.3) * (isO ? 0.3 + 0.7 * k : 1);
    }
    // quem não é O₂ não aparece na nuvem do O₂ e vice-versa
    const other = isO ? n2 : ox;
    other.size[i * 2] = 0; other.size[i * 2 + 1] = 0;
  }
  return { n2, o2: ox };
}

// ---------------- chamas ----------------
export type Flames = { centers: V3[]; per: number; ph: Float32Array; jit: Float32Array; data: ParticleData; scale: number[]; gas?: boolean };
export function makeFlames(centers: V3[], per = 90, seed = 5, scale: number[] = [], gas = false): Flames {
  const R = rng(seed);
  const n = centers.length * per;
  const ph = new Float32Array(n), jit = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { ph[i] = R(); jit.set([gauss(R), gauss(R)], i * 2); }
  return { centers, per, ph, jit, data: empty(n), scale: centers.map((_, i) => scale[i] ?? 1), gas };
}
const FC = ['#fff6d8', '#ffd36b', '#ff9a2a', '#ff5a1a', '#a01a08'].map(hexRGB);
const GC = ['#e8f4ff', '#7fc0ff', '#2f6dff', '#3a2fd0', '#1a0a60'].map(hexRGB);
const fcol = (u: number, P = FC) => { const x = Math.min(0.999, u) * (P.length - 1), i = Math.floor(x), f = x - i; return P[i].map((c, k) => c + (P[i + 1][k] - c) * f); };
/** strength(i) = força da chama i (0 apagada .. 1 acesa); smoke(i) = fumaça depois de apagar */
export function flamesAt(f: Flames, t: number, strength: (i: number) => number, smoke: (i: number) => number = () => 0, h = 1) {
  const { centers, per, ph, jit, data, scale } = f;
  for (let c = 0; c < centers.length; c++) {
    const s = strength(c), sm = smoke(c), sc = scale[c] * h;
    const [cx, cy, cz] = centers[c];
    for (let k = 0; k < per; k++) {
      const i = c * per + k;
      const u = (ph[i] + t * (1.6 + ph[i] * 0.8)) % 1;
      const q = i * 3;
      if (s > 0.02) {
        const hh = u * 1.4 * sc * (0.4 + 0.6 * s);
        const w = (1 - u) * 0.22 * sc * (0.6 + 0.4 * s);
        data.position[q] = cx + jit[i * 2] * w + Math.sin(t * 7 + ph[i] * 9) * 0.03 * sc * u;
        data.position[q + 1] = cy + hh;
        data.position[q + 2] = cz + jit[i * 2 + 1] * w;
        const col = fcol(u, f.gas ? GC : FC);
        const b = s * (1 - u) * 0.55;
        data.color[q] = col[0] * b; data.color[q + 1] = col[1] * b; data.color[q + 2] = col[2] * b;
        data.size[i] = sc * (0.16 * (1 - u * 0.7)) * (0.5 + 0.5 * s);
      } else if (sm > 0.01) {
        // fumaça subindo e se espalhando
        data.position[q] = cx + jit[i * 2] * 0.15 * sc * (1 + u * 3) + Math.sin(u * 6 + ph[i] * 10) * 0.2 * sc * u;
        data.position[q + 1] = cy + u * 3.2 * sc;
        data.position[q + 2] = cz + jit[i * 2 + 1] * 0.15 * sc * (1 + u * 3);
        const b = sm * (1 - u) * u * 0.12;
        data.color[q] = b; data.color[q + 1] = b; data.color[q + 2] = b * 1.05;
        data.size[i] = sc * (0.18 + u * 0.45);
      } else data.size[i] = 0;
    }
  }
  return data;
}

/** vela simples (corpo + pavio) */
export const Candle: React.FC<{ position?: V3; h?: number; r?: number }> = ({ position = [0, 0, 0], h = 2.2, r = 0.35 }) => (
  <group position={position}>
    <Ball position={[0, -h / 2, 0]} radius={r} color="#f2e6d0" rim="#fff4e0" />
    <mesh position={[0, -h / 2, 0]}><cylinderGeometry args={[r, r, h, 32]} /><meshStandardMaterial color="#efe4cf" roughness={0.6} /></mesh>
    <mesh position={[0, 0.08, 0]}><cylinderGeometry args={[0.02, 0.02, 0.18, 8]} /><meshBasicMaterial color="#222" /></mesh>
  </group>
);

// ---------------- rodovia à noite ----------------
export type Road = { n: number; lane: Float32Array; z0: Float32Array; dir: Int8Array; data: ParticleData };
export function makeRoad(n = 420, len = 400, seed = 9): Road {
  const R = rng(seed);
  const lane = new Float32Array(n), z0 = new Float32Array(n), dir = new Int8Array(n);
  for (let i = 0; i < n; i++) { dir[i] = R() < 0.5 ? 1 : -1; lane[i] = (dir[i] > 0 ? 1 : -1) * (1.6 + Math.floor(R() * 3) * 3.4); z0[i] = R() * len; }
  return { n, lane, z0, dir, data: empty(n * 2) };
}
/** dist = quanto os carros andaram (integral da velocidade); lit = faróis (0..1) */
export function roadAt(r: Road, dist: number, lit: number, len = 400) {
  const { n, lane, z0, dir, data } = r;
  const W = hexRGB('#fff2d8'), Rd = hexRGB('#ff2a1a');
  for (let i = 0; i < n; i++) {
    const z = ((((z0[i] + dir[i] * dist * (0.9 + (i % 7) * 0.03)) % len) + len) % len) - len * 0.85;
    const col = dir[i] > 0 ? Rd : W; // indo embora: lanternas; vindo: faróis
    for (let j = 0; j < 2; j++) {
      const q = (i * 2 + j) * 3;
      data.position[q] = lane[i] + (j ? 0.7 : -0.7); data.position[q + 1] = 0.5; data.position[q + 2] = z;
      const b = (dir[i] > 0 ? 1.2 : 1.6) * lit;
      data.color[q] = col[0] * b; data.color[q + 1] = col[1] * b; data.color[q + 2] = col[2] * b;
      data.size[i * 2 + j] = 0.5;
    }
  }
  return data;
}

// ---------------- voos ao redor da Terra ----------------
export type Flights = { n: number; a: Float32Array; b: Float32Array; ph: Float32Array; sp: Float32Array; data: ParticleData };
export function makeFlights(n = 2600, seed = 13): Flights {
  const R = rng(seed);
  const a = new Float32Array(n * 3), b = new Float32Array(n * 3), ph = new Float32Array(n), sp = new Float32Array(n);
  const pt = () => { // mais voos no hemisfério norte (rotas reais se concentram lá)
    const lat = (R() < 0.75 ? 0.15 + R() * 0.75 : -0.6 + R() * 0.75) * Math.PI / 2, lon = R() * Math.PI * 2;
    return [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
  };
  for (let i = 0; i < n; i++) {
    const p = pt(); let q = pt();
    // rotas de até ~1/4 de volta
    q = q.map((v, k) => p[k] + (v - p[k]) * 0.45);
    a.set(p, i * 3); b.set(q, i * 3); ph[i] = R(); sp[i] = 0.02 + R() * 0.03;
  }
  return { n, a, b, ph, sp, data: empty(n) };
}
/** red: 0 = normal (branco/ciano), 1 = em pane (vermelho) */
export function flightsAt(f: Flights, t: number, R = 1, red = 0) {
  const { n, a, b, ph, sp, data } = f;
  const ok = hexRGB('#bff4ff'), bad = hexRGB('#ff3b4f');
  for (let i = 0; i < n; i++) {
    const u = (ph[i] + t * sp[i]) % 1;
    let x = a[i * 3] + (b[i * 3] - a[i * 3]) * u, y = a[i * 3 + 1] + (b[i * 3 + 1] - a[i * 3 + 1]) * u, z = a[i * 3 + 2] + (b[i * 3 + 2] - a[i * 3 + 2]) * u;
    const l = Math.sqrt(x * x + y * y + z * z), alt = 1.03 + Math.sin(u * Math.PI) * 0.04;
    x /= l; y /= l; z /= l;
    data.position.set([x * R * alt, y * R * alt, z * R * alt], i * 3);
    const k = Math.min(1, Math.max(0, red * 1.4 - ph[i] * 0.4));
    data.color.set([ok[0] + (bad[0] - ok[0]) * k, ok[1] + (bad[1] - ok[1]) * k, ok[2] + (bad[2] - ok[2]) * k], i * 3);
    data.size[i] = R * 0.0055;
  }
  return data;
}

// ---------------- avião ----------------
export const Plane: React.FC<{ t: number; position?: V3; rotation?: V3; engines?: number; scale?: number }> = ({ t, position = [0, 0, 0], rotation = [0, 0, 0], engines = 1, scale = 1 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e9eef5', roughness: 0.35, metalness: 0.3 }), []);
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a6a80', roughness: 0.5, metalness: 0.4 }), []);
  const tail = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8343f', roughness: 0.4 }), []);
  const flick = 0.85 + 0.15 * Math.sin(t * 40);
  return (
    <group position={position} rotation={rotation} scale={scale}>
      {/* fuselagem ao longo de -Z (nariz para frente) */}
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mat}><capsuleGeometry args={[0.55, 7, 8, 24]} /></mesh>
      {/* asas */}
      <mesh position={[0, -0.15, 0.2]} rotation={[0, 0, 0]} material={mat}><boxGeometry args={[11, 0.12, 1.6]} /></mesh>
      {/* estabilizadores */}
      <mesh position={[0, 0.1, 3.6]} material={mat}><boxGeometry args={[3.6, 0.08, 0.8]} /></mesh>
      <mesh position={[0, 1.0, 3.7]} material={tail}><boxGeometry args={[0.1, 1.8, 1.0]} /></mesh>
      {/* motores */}
      {[-2.6, 2.6].map((x) => (
        <group key={x} position={[x, -0.6, -0.2]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={dark}><cylinderGeometry args={[0.38, 0.32, 1.6, 20]} /></mesh>
          <Glow position={[0, 0, 0.95]} size={1.2 * engines * flick} color="#7fd0ff" opacity={0.9 * engines} fall={6} />
          <Glow position={[0, 0, 1.8]} size={2.4 * engines} color="#ff9a4a" opacity={0.25 * engines} fall={5} stretch={[0.5, 1]} />
        </group>
      ))}
      {/* luzes de navegação */}
      <Glow position={[-5.5, -0.15, 0.2]} size={0.6} color="#ff3030" opacity={Math.sin(t * 6) > 0 ? 1 : 0.2} fall={7} />
      <Glow position={[5.5, -0.15, 0.2]} size={0.6} color="#30ff60" opacity={Math.sin(t * 6) > 0 ? 1 : 0.2} fall={7} />
    </group>
  );
};

/** campo de nuvens (sprites grandes e suaves) */
export function clouds(n = 900, w = 400, seed = 21): ParticleData {
  const R = rng(seed);
  const d = empty(n);
  for (let i = 0; i < n; i++) {
    d.position.set([(R() - 0.5) * w, gauss(R) * 1.5, (R() - 0.5) * w * 1.5], i * 3);
    const b = 0.05 + R() * 0.07;
    d.color.set([b, b * 1.02, b * 1.08], i * 3);
    d.size[i] = 8 + R() * 14; d.phase[i] = R();
  }
  return d;
}

// ---------------- fundo do mar ----------------
export type School = { n: number; p: Float32Array; ph: Float32Array };
export function makeSchool(n = 70, seed = 31): School {
  const R = rng(seed);
  const p = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { p.set([gauss(R) * 7, gauss(R) * 3, gauss(R) * 7], i * 3); ph[i] = R(); }
  return { n, p, ph };
}
export const Fish: React.FC<{ s: School; t: number; vigor?: number; center?: V3 }> = ({ s, t, vigor = 1, center = [0, 0, 0] }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#9fc4d8', roughness: 0.3, metalness: 0.6 }), []);
  const fin = useMemo(() => new THREE.MeshStandardMaterial({ color: '#6f94b0', roughness: 0.4, metalness: 0.4, side: THREE.DoubleSide }), []);
  return (
    <group position={center}>
      {Array.from({ length: s.n }, (_, i) => {
        const ph = s.ph[i];
        const ang = t * 0.25 * (0.3 + 0.7 * vigor) + ph * 0.6;
        const rr = 9 + s.p[i * 3] * 0.4;
        const x = Math.cos(ang) * rr + s.p[i * 3] * 0.3, z = Math.sin(ang) * rr + s.p[i * 3 + 2] * 0.3;
        const y = s.p[i * 3 + 1] - (1 - vigor) * 2.5 * ph;
        const wig = Math.sin(t * (10 * vigor + 1) + ph * 20) * 0.35 * (0.3 + 0.7 * vigor);
        return (
          <group key={i} position={[x, y, z]} rotation={[0, -ang + wig * 0.3, (1 - vigor) * 0.8 * ph]}>
            <mesh scale={[0.25, 0.42, 1.1]} material={mat}><sphereGeometry args={[0.6, 16, 10]} /></mesh>
            <mesh position={[0, 0, 0.75]} rotation={[0, wig, 0]} material={fin}><coneGeometry args={[0.32, 0.5, 4]} /></mesh>
          </group>
        );
      })}
    </group>
  );
};
export type Bubbles = { n: number; p: Float32Array; ph: Float32Array; data: ParticleData };
export function makeBubbles(n = 1500, seed = 41): Bubbles {
  const R = rng(seed);
  const p = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { p.set([(R() - 0.5) * 50, 0, (R() - 0.5) * 50], i * 3); ph[i] = R(); }
  return { n, p, ph, data: empty(n) };
}
/** o2 = quantidade de oxigênio dissolvido (as bolhinhas/partículas brilhantes) */
export function bubblesAt(b: Bubbles, t: number, o2: number) {
  const { n, p, ph, data } = b;
  const c = hexRGB('#bfefff');
  for (let i = 0; i < n; i++) {
    const u = (ph[i] + t * 0.05) % 1;
    data.position.set([p[i * 3] + Math.sin(t + ph[i] * 20) * 0.4, -14 + u * 30, p[i * 3 + 2]], i * 3);
    const k = Math.min(1, Math.max(0, (o2 - ph[i] * 0.5) * 2));
    data.color.set([c[0] * k * 0.8, c[1] * k * 0.8, c[2] * k * 0.8], i * 3);
    data.size[i] = 0.12 + (i % 5) * 0.03;
  }
  return data;
}

// ---------------- sangue ----------------
export type Blood = { n: number; p: Float32Array; ph: Float32Array; dots: ParticleData };
export function makeBlood(n = 90, seed = 51): Blood {
  const R = rng(seed);
  const p = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { const r = Math.sqrt(R()) * 3.2, a = R() * Math.PI * 2; p.set([Math.cos(a) * r, Math.sin(a) * r, R() * 80], i * 3); ph[i] = R(); }
  return { n, p, ph, dots: empty(n * 4) };
}
export const BloodCells: React.FC<{ b: Blood; t: number; o2?: number }> = ({ b, t, o2 = 1 }) => {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c81e2a', roughness: 0.45, emissive: '#3a0005' }), []);
  return (
    <group>
      {Array.from({ length: b.n }, (_, i) => {
        const z = ((b.p[i * 3 + 2] + t * 6) % 80) - 70;
        return (
          <mesh key={i} position={[b.p[i * 3], b.p[i * 3 + 1], z]} rotation={[b.ph[i] * 6 + t * 0.5, b.ph[i] * 3, 0]} material={mat}>
            <torusGeometry args={[0.55, 0.32, 12, 28]} />
          </mesh>
        );
      })}
    </group>
  );
};
/** parede do vaso (anéis de pontos) */
export function vessel(n = 7000, r = 4.6, len = 90, seed = 61): ParticleData {
  const R = rng(seed);
  const d = empty(n);
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2, rr = r + gauss(R) * 0.2;
    d.position.set([Math.cos(a) * rr, Math.sin(a) * rr, -len + R() * len + 10], i * 3);
    const b = 0.15 + R() * 0.25;
    d.color.set([b * 1.6, b * 0.25, b * 0.3], i * 3);
    d.size[i] = 0.35 + R() * 0.4; d.phase[i] = R();
  }
  return d;
}
/** pontinhos de O₂ presos às células (a "reserva") */
export function o2Dots(b: Blood, t: number, k: number) {
  const { n, p, ph, dots } = b;
  const c = hexRGB('#ff6a5a');
  for (let i = 0; i < n; i++) {
    const z = ((p[i * 3 + 2] + t * 6) % 80) - 70;
    for (let j = 0; j < 4; j++) {
      const a = ph[i] * 10 + j * 1.57 + t * 2;
      const q = (i * 4 + j) * 3;
      dots.position[q] = p[i * 3] + Math.cos(a) * 0.9; dots.position[q + 1] = p[i * 3 + 1] + Math.sin(a) * 0.9; dots.position[q + 2] = z;
      dots.color[q] = c[0] * k; dots.color[q + 1] = c[1] * k; dots.color[q + 2] = c[2] * k;
      dots.size[i * 4 + j] = 0.3;
    }
  }
  return dots;
}

/** grade de pontos-chama espalhados pelo planeta (fogões, velas, fábricas, incêndios) */
export function flameSpots(n = 3000, seed = 71): { dir: Float32Array; ph: Float32Array; data: ParticleData } {
  const R = rng(seed);
  const dir = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const lat = (R() * 1.3 - 0.45) * Math.PI / 2, lon = R() * Math.PI * 2;
    dir.set([Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)], i * 3); ph[i] = R();
  }
  return { dir, ph, data: empty(n) };
}
export function spotsAt(s: ReturnType<typeof flameSpots>, t: number, lit: number, R = 1) {
  const { dir, ph, data } = s;
  const c = hexRGB('#ff8a2a');
  for (let i = 0; i < ph.length; i++) {
    data.position.set([dir[i * 3] * R * 1.005, dir[i * 3 + 1] * R * 1.005, dir[i * 3 + 2] * R * 1.005], i * 3);
    const k = Math.min(1, Math.max(0, (lit - ph[i] * 0.6) * 2.5)) * (0.75 + 0.25 * Math.sin(t * 9 + ph[i] * 40));
    data.color.set([c[0] * k * 1.4, c[1] * k * 1.4, c[2] * k * 1.4], i * 3);
    data.size[i] = R * 0.008 * (0.6 + ph[i]);
  }
  return data;
}
