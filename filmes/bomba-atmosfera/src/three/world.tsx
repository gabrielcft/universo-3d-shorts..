// Objetos deste filme: Terra (com deformação de maré, rachaduras e luzes noturnas), Sol, planetas,
// órbitas, Cinturão de Kuiper, destroços da Terra e campo de "objetos desconhecidos".
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { rng } from '../timeline';
import type { ParticleData, V3 } from './kit';
import { Glow } from './kit';
import { Ball } from './objects';

const hexRGB = (h: string) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(Math.max(1e-6, r()))) * Math.cos(2 * Math.PI * r());

const NOISE = /* glsl */ `
  float hash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise3(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * noise3(p); p *= 2.03; a *= 0.5; } return s; }
`;

// ---------------- Terra ----------------
const earthVert = /* glsl */ `
  uniform vec3 uTideDir; uniform float uTide, uTime, uQuake;
  varying vec3 vP, vN, vW, vV;
  ${NOISE}
  void main(){
    vP = position;
    vec3 p = position;
    float d = dot(p, uTideDir);
    // maré: estica ao longo da direção da estrela e comprime nas laterais
    p += uTideDir * d * uTide * 0.55 - (p - uTideDir * d) * uTide * 0.18;
    p += normal * (noise3(position * 9.0 + uTime * 25.0) - 0.5) * uQuake * 0.025;
    vec4 w = modelMatrix * vec4(p, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(modelMatrix) * normal);
    vV = normalize(cameraPosition - w.xyz);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const earthFrag = /* glsl */ `
  uniform vec3 uSun; uniform float uTime, uSpin, uCrack, uLights, uDay, uOcean;
  varying vec3 vP, vN, vW, vV;
  ${NOISE}
  void main(){
    float c = cos(uSpin), s = sin(uSpin);
    vec3 q = vec3(c * vP.x + s * vP.z, vP.y, -s * vP.x + c * vP.z);
    float h = fbm(q * 2.1 + 3.0);
    float land = smoothstep(0.52, 0.56, h);
    float lat = abs(q.y);
    vec3 ocean = mix(vec3(0.02, 0.09, 0.24), vec3(0.04, 0.22, 0.42), smoothstep(0.35, 0.52, h));
    vec3 ground = mix(vec3(0.16, 0.30, 0.10), vec3(0.45, 0.36, 0.20), smoothstep(0.58, 0.75, h + 0.2 * noise3(q * 8.0)));
    ground = mix(ground, vec3(0.55, 0.47, 0.32), smoothstep(0.3, 0.05, lat) * 0.5);
    vec3 col = mix(ocean, ground, land);
    col = mix(col, vec3(0.92, 0.95, 1.0), smoothstep(0.8, 0.9, lat + 0.05 * noise3(q * 6.0)));
    // ondas de maré: oceanos se acumulam/agitam
    col += vec3(0.1, 0.3, 0.5) * (1.0 - land) * uOcean * (0.5 + 0.5 * sin(dot(q, vec3(14.0, 3.0, 9.0)) - uTime * 6.0));
    float cl = smoothstep(0.55, 0.8, fbm(q * 3.0 + vec3(uTime * 0.02, 0.0, 0.0) + 11.0));
    vec3 n = normalize(vN);
    float l = dot(n, normalize(uSun));
    float day = smoothstep(-0.15, 0.25, l);
    vec3 lit = (col * (0.15 + 0.95 * max(l, 0.0)) + vec3(1.0) * cl * 0.85 * max(l, 0.0)) * uDay;
    // luzes das cidades no lado noturno
    float city = land * step(0.8, noise3(q * 110.0)) * smoothstep(0.5, 0.75, noise3(q * 6.0 + 5.0)) * (1.0 - cl);
    vec3 night = vec3(1.0, 0.72, 0.35) * city * 1.5 * uLights;
    vec3 rgb = mix(night + col * 0.02, lit, day);
    // rachaduras incandescentes
    float r = abs(noise3(q * 5.0) - 0.5) + 0.5 * abs(noise3(q * 11.0) - 0.5);
    float crack = smoothstep(0.08, 0.0, r) * uCrack;
    rgb = mix(rgb, vec3(1.0, 0.35, 0.05) * 3.0, crack);
    rgb += vec3(0.9, 0.2, 0.02) * uCrack * 0.25;
    // atmosfera na borda
    float mu = max(0.0, dot(n, normalize(vV)));
    rgb += vec3(0.25, 0.55, 1.0) * pow(1.0 - mu, 3.0) * (0.25 + 0.9 * max(0.0, l + 0.3)) * uDay;
    gl_FragColor = vec4(rgb, 1.0);
  }`;

export type EarthProps = {
  t: number; position?: V3; radius?: number; sun?: V3; spin?: number; tideDir?: V3; tide?: number; quake?: number;
  crack?: number; lights?: number; day?: number; ocean?: number; atmo?: number; scale?: V3;
};
export const Earth: React.FC<EarthProps> = ({ t, position = [0, 0, 0], radius = 1, sun = [1, 0.3, 0.6], spin = 0, tideDir = [1, 0, 0], tide = 0, quake = 0, crack = 0, lights = 1, day = 1, ocean = 0, atmo = 1 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: new THREE.Vector3() }, uTideDir: { value: new THREE.Vector3(1, 0, 0) }, uTide: { value: 0 }, uTime: { value: 0 }, uQuake: { value: 0 },
      uSpin: { value: 0 }, uCrack: { value: 0 }, uLights: { value: 1 }, uDay: { value: 1 }, uOcean: { value: 0 },
    },
    vertexShader: earthVert, fragmentShader: earthFrag,
  }), []);
  const U = mat.uniforms;
  U.uSun.value.set(...sun).normalize(); U.uTideDir.value.set(...tideDir).normalize();
  U.uTide.value = tide; U.uTime.value = t; U.uQuake.value = quake; U.uSpin.value = spin; U.uCrack.value = crack;
  U.uLights.value = lights; U.uDay.value = day; U.uOcean.value = ocean;
  const td = new THREE.Vector3(...tideDir).normalize();
  return (
    <group position={position}>
      <mesh scale={radius} frustumCulled={false}>
        <sphereGeometry args={[1, 160, 96]} />
        <primitive object={mat} attach="material" />
      </mesh>
      {/* halo atmosférico */}
      <Glow size={radius * 2.6} color="#4f8fff" opacity={0.22 * atmo} fall={7} stretch={[1 + tide * 0.5 * Math.abs(td.x), 1 + tide * 0.5 * Math.abs(td.y)]} />
    </group>
  );
};

// ---------------- Sol ----------------
export const Sun: React.FC<{ t: number; position?: V3; radius?: number; glow?: number }> = ({ t, position = [0, 0, 0], radius = 1, glow = 1 }) => (
  <group position={position}>
    <Glow size={radius * 22} color="#ff9a3a" opacity={0.28 * glow} fall={4} />
    <Glow size={radius * 7} color="#ffd38a" opacity={0.7 * glow} fall={5} />
    <Ball radius={radius} color="#ffb347" rim="#fff1c0" t={t} noise={1.2} emit={1.3} />
  </group>
);

// ---------------- Sistema Solar (mapa estilizado) ----------------
export const PLANETS: { name: string; r: number; size: number; color: string; period: number; a0: number }[] = [
  { name: 'Mercúrio', r: 5, size: 0.28, color: '#b5a89a', period: 6, a0: 0.4 },
  { name: 'Vênus', r: 7.5, size: 0.45, color: '#e8c37e', period: 10, a0: 2.1 },
  { name: 'Terra', r: 10.5, size: 0.5, color: '#4f9dff', period: 14, a0: 4.0 },
  { name: 'Marte', r: 14, size: 0.36, color: '#e0613a', period: 20, a0: 5.4 },
  { name: 'Júpiter', r: 24, size: 1.4, color: '#d9b38c', period: 40, a0: 1.2 },
  { name: 'Saturno', r: 33, size: 1.15, color: '#e6cf8f', period: 55, a0: 3.3 },
  { name: 'Urano', r: 42, size: 0.8, color: '#8fe0e6', period: 75, a0: 5.9 },
  { name: 'Netuno', r: 50, size: 0.78, color: '#4f74ff', period: 95, a0: 0.9 },
];

/** órbita circular (ou deformada por "warp") como linha */
const OrbitLine: React.FC<{ r: number; color?: string; opacity?: number; warp?: number; warpAng?: number }> = ({ r, color = '#8fb6ff', opacity = 0.35, warp = 0, warpAng = 0 }) => {
  const { geo, mat } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(257 * 3), 3));
    const mat = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    return { geo, mat };
  }, []);
  const { line } = useMemo(() => ({ line: new THREE.Line(geo, mat) }), [geo, mat]);
  const a = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i <= 256; i++) {
    const th = (i / 256) * Math.PI * 2;
    const rr = r * (1 + warp * Math.pow(Math.max(0, Math.cos(th - warpAng)), 6));
    a.setXYZ(i, Math.cos(th) * rr, 0, Math.sin(th) * rr);
  }
  a.needsUpdate = true;
  mat.color.set(color); mat.opacity = opacity;
  return <primitive object={line} frustumCulled={false} />;
};

/** posição do planeta i no instante t (com perturbação opcional "pull" em direção a um ponto) */
export const planetPos = (i: number, t: number, pull: V3 | null = null, k = 0): V3 => {
  const p = PLANETS[i];
  const a = p.a0 + (t / p.period) * Math.PI * 2 * 0.15;
  let x = Math.cos(a) * p.r, z = Math.sin(a) * p.r;
  if (pull && k > 0) {
    const dx = pull[0] - x, dz = pull[2] - z, d = Math.sqrt(dx * dx + dz * dz) + 1e-3;
    const f = Math.min(d * 0.45, (k * 60) / (d * d));
    x += (dx / d) * f; z += (dz / d) * f;
  }
  return [x, 0, z];
};

export const SolarSystem: React.FC<{ t: number; opacity?: number; pull?: V3 | null; pullK?: number; warp?: number; warpAng?: number; highlight?: number; labels?: boolean }> = ({ t, opacity = 1, pull = null, pullK = 0, warp = 0, warpAng = 0, highlight = -1 }) => (
  <group>
    <Sun t={t} radius={1.6} />
    {PLANETS.map((p, i) => {
      const pos = planetPos(i, t, pull, pullK * (i >= 4 ? 1 : 0.6));
      const hot = i === highlight;
      return (
        <group key={p.name}>
          <OrbitLine r={p.r} opacity={(hot ? 0.75 : 0.28) * opacity} color={hot ? '#4fe3ff' : warp > 0.01 && i >= 3 ? '#ff7a5a' : '#8fb6ff'} warp={i >= 3 ? warp : warp * 0.3} warpAng={warpAng} />
          <Ball position={pos} radius={p.size} color={p.color} rim="#ffffff" opacity={opacity} />
          <Glow position={pos} size={p.size * (hot ? 9 : 5)} color={hot ? '#4fe3ff' : p.color} opacity={(hot ? 0.6 : 0.25) * opacity} fall={5} />
          {p.name === 'Saturno' && (
            <mesh position={pos} rotation={[Math.PI / 2 - 0.4, 0, 0.2]}><ringGeometry args={[p.size * 1.4, p.size * 2.2, 64]} /><meshBasicMaterial color="#d8c48c" transparent opacity={0.55 * opacity} side={THREE.DoubleSide} /></mesh>
          )}
        </group>
      );
    })}
  </group>
);

// ---------------- Cinturão de Kuiper / nuvem de objetos distantes ----------------
export type Belt = { n: number; r: Float32Array; a: Float32Array; y: Float32Array; data: ParticleData };
export function makeBelt(n = 9000, r0 = 58, r1 = 80, seed = 17): Belt {
  const R = rng(seed);
  const r = new Float32Array(n), a = new Float32Array(n), y = new Float32Array(n);
  const data: ParticleData = { position: new Float32Array(n * 3), color: new Float32Array(n * 3), size: new Float32Array(n), phase: new Float32Array(n) };
  const cols = ['#c9d6ff', '#e8dccb', '#b8c4d8', '#ffffff'].map(hexRGB);
  for (let i = 0; i < n; i++) {
    r[i] = r0 + (r1 - r0) * Math.pow(R(), 0.8); a[i] = R() * Math.PI * 2; y[i] = gauss(R) * 1.6;
    const c = cols[Math.floor(R() * cols.length)], b = 0.25 + R() * 0.5;
    data.color.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    data.size[i] = 0.12 + Math.pow(R(), 4) * 0.5; data.phase[i] = R();
  }
  return { n, r, a, y, data };
}
/** posições do cinturão, com os objetos perto de "ns" sendo puxados e espalhados (k = intensidade) */
export function beltAt(b: Belt, t: number, ns: V3 | null, k = 0) {
  const { n, r, a, y, data } = b;
  for (let i = 0; i < n; i++) {
    const ang = a[i] + t * 0.004 * (70 / r[i]);
    let x = Math.cos(ang) * r[i], z = Math.sin(ang) * r[i], yy = y[i];
    if (ns && k > 0) {
      const dx = ns[0] - x, dy = ns[1] - yy, dz = ns[2] - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.5;
      const f = Math.min(d * 0.85, (k * 260) / (d * d));
      // puxa em direção à estrela e gira em volta dela (espalhamento)
      x += (dx / d) * f - (dz / d) * f * 0.8; z += (dz / d) * f + (dx / d) * f * 0.8; yy += (dy / d) * f;
    }
    data.position[i * 3] = x; data.position[i * 3 + 1] = yy; data.position[i * 3 + 2] = z;
  }
  return data;
}

// ---------------- destroços da Terra ----------------
export type Debris = { n: number; p0: Float32Array; delay: Float32Array; spread: Float32Array; data: ParticleData };
export function makeDebris(n = 16000, seed = 23): Debris {
  const R = rng(seed);
  const p0 = new Float32Array(n * 3), delay = new Float32Array(n), spread = new Float32Array(n * 3);
  const data: ParticleData = { position: new Float32Array(n * 3), color: new Float32Array(n * 3), size: new Float32Array(n), phase: new Float32Array(n) };
  const cols = ['#1d4f8f', '#2f6db0', '#3f6b2a', '#7a6238', '#ff6a1a', '#ffb050', '#e8eef8'].map(hexRGB);
  for (let i = 0; i < n; i++) {
    const u = R() * 2 - 1, th = R() * Math.PI * 2, s = Math.sqrt(1 - u * u), rr = Math.pow(R(), 0.33);
    p0.set([s * Math.cos(th) * rr, u * rr, s * Math.sin(th) * rr], i * 3);
    delay[i] = R();
    spread.set([gauss(R), gauss(R), gauss(R)], i * 3);
    const c = cols[rr < 0.85 ? 4 + Math.floor(R() * 2) : Math.floor(R() * 7)], b = 0.6 + R() * 0.6;
    data.color.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    data.size[i] = 0.02 + Math.pow(R(), 3) * 0.06; data.phase[i] = R();
  }
  return { n, p0, delay, spread, data };
}
/** u: 0 = Terra inteira, 1 = destroços espalhados num rastro que gira em volta de "to" */
export function debrisAt(d: Debris, u: number, center: V3, to: V3, radius = 1) {
  const { n, p0, delay, spread, data } = d;
  const dir = new THREE.Vector3(to[0] - center[0], to[1] - center[1], to[2] - center[2]);
  const L = dir.length(); dir.normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
  for (let i = 0; i < n; i++) {
    const k = Math.max(0, Math.min(1, (u * 1.6 - delay[i] * 0.6)));
    const e = k * k * (3 - 2 * k);
    const px = p0[i * 3] * radius, py = p0[i * 3 + 1] * radius, pz = p0[i * 3 + 2] * radius;
    // avanço ao longo do rastro, curvando de lado (como um fluxo de maré)
    const along = e * L * (0.4 + 0.6 * delay[i]);
    const bend = Math.sin(e * Math.PI) * L * 0.25 * (delay[i] - 0.5);
    const sp = e * radius * 1.6;
    data.position[i * 3] = center[0] + px * (1 + e * 1.5) + dir.x * along + side.x * bend + spread[i * 3] * sp;
    data.position[i * 3 + 1] = center[1] + py * (1 + e * 0.6) + dir.y * along + side.y * bend + spread[i * 3 + 1] * sp * 0.4;
    data.position[i * 3 + 2] = center[2] + pz * (1 + e * 1.5) + dir.z * along + side.z * bend + spread[i * 3 + 2] * sp;
  }
  return data;
}

// ---------------- objetos desconhecidos à deriva (final) ----------------
export function rogues(n = 70, seed = 51, R0 = 120): { p: Float32Array; v: Float32Array } {
  const R = rng(seed);
  const p = new Float32Array(n * 3), v = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    p.set([(R() - 0.5) * R0 * 2, (R() - 0.5) * R0 * 1.6, -R() * R0 * 2], i * 3);
    v.set([(R() - 0.5) * 3, (R() - 0.5) * 2, 2 + R() * 4], i * 3);
  }
  return { p, v };
}
