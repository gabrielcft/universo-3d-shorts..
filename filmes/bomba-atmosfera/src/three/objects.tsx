// Objetos 3D do filme: estrela de nêutrons, partículas subatômicas, cubo de açúcar,
// grade do espaço-tempo, luzes de cidade e a explosão da supernova.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';
import { rng } from '../timeline';
import type { ParticleData, V3 } from './kit';
import { Jet, Glow } from './kit';

const hexRGB = (h: string) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(Math.max(1e-6, r()))) * Math.cos(2 * Math.PI * r());

// ---------- esfera com sombreado simples (sem luzes na cena) ----------
const ballFrag = /* glsl */ `
  uniform vec3 uColor, uRim; uniform float uOpacity, uTime, uNoise, uEmit, uHot;
  varying vec3 vN, vV, vP;
  float hash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise3(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  void main(){
    vec3 n = normalize(vN), v = normalize(vV);
    float mu = max(0.0, dot(n, v));
    float l = max(0.0, dot(n, normalize(vec3(-0.5, 0.7, 0.6))));
    float nz = 1.0;
    if (uNoise > 0.0) nz = 1.0 + uNoise * (noise3(vP * 6.0 + uTime * 0.6) + 0.5 * noise3(vP * 14.0 - uTime) - 0.75);
    vec3 c = uColor * (0.25 + 0.55 * l + 0.35 * pow(mu, 0.6)) * nz + uRim * pow(1.0 - mu, 2.5);
    c += uColor * uEmit;
    float pole = pow(abs(normalize(vP).y), 18.0);
    c += vec3(0.85, 0.95, 1.0) * pole * 2.5 * uHot;
    gl_FragColor = vec4(c * uOpacity, 1.0);
  }`;

export const Ball: React.FC<{ position?: V3; radius: number; color: string; rim?: string; opacity?: number; t?: number; noise?: number; emit?: number; hot?: number }> = ({ position = [0, 0, 0], radius, color, rim = '#ffffff', opacity = 1, t = 0, noise = 0, emit = 0, hot = 0 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uRim: { value: new THREE.Color() }, uOpacity: { value: 1 }, uTime: { value: 0 }, uNoise: { value: 0 }, uEmit: { value: 0 }, uHot: { value: 0 } },
    vertexShader: `varying vec3 vN, vV, vP; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: ballFrag,
  }), []);
  const U = mat.uniforms;
  U.uColor.value.set(color); U.uRim.value.set(rim); U.uOpacity.value = opacity; U.uTime.value = t; U.uNoise.value = noise; U.uEmit.value = emit; U.uHot.value = hot;
  if (opacity <= 0.001 || radius <= 0) return null;
  return (
    <mesh position={position} scale={radius} frustumCulled={false}>
      <sphereGeometry args={[1, 48, 32]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

// ---------- estrela de nêutrons ----------
/** linhas do campo magnético de um dipolo: r = L·sen²θ */
function dipoleLines(n = 10, seed = 4) {
  const r = rng(seed);
  const lines: THREE.Vector3[][] = [];
  for (let i = 0; i < n; i++) {
    const L = 1.8 + r() * 3.2, phi = (i / n) * Math.PI * 2 + r() * 0.2;
    const th0 = Math.asin(Math.min(1, Math.sqrt(1.05 / L)));
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 60; k++) {
      const th = th0 + (Math.PI - 2 * th0) * (k / 60);
      const rr = L * Math.sin(th) ** 2;
      pts.push(new THREE.Vector3(rr * Math.sin(th) * Math.cos(phi), rr * Math.cos(th), rr * Math.sin(th) * Math.sin(phi)));
    }
    lines.push(pts);
  }
  return lines;
}

export const NeutronStar: React.FC<{ t: number; position?: V3; radius?: number; spin?: number; tilt?: number; field?: number; beams?: number; glow?: number; opacity?: number }> = ({ t, position = [0, 0, 0], radius = 1, spin = 0, tilt = 0.45, field = 0, beams = 0, glow = 1, opacity = 1 }) => {
  const geos = useMemo(() => dipoleLines().map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.012, 5, false)), []);
  const lineMat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform float uOpacity, uTime; varying vec2 vUv;
      void main(){ float f = 0.55 + 0.45 * sin(vUv.x * 30.0 - uTime * 6.0); float e = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        gl_FragColor = vec4(vec3(0.45, 0.75, 1.0) * f * e * uOpacity, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);
  lineMat.uniforms.uOpacity.value = field * opacity; lineMat.uniforms.uTime.value = t;
  return (
    <group position={position} scale={radius}>
      <Glow size={10} color="#6fa8ff" opacity={0.45 * glow * opacity} fall={6} />
      <Glow size={3.4} color="#dff0ff" opacity={0.6 * glow * opacity} fall={7} />
      <group rotation={[0, spin, 0]}>
        <group rotation={[0, 0, tilt]}>
          <Ball radius={1} color="#9cc8ff" rim="#e8f6ff" t={t} noise={0.9} emit={0.25} opacity={opacity} hot={1} />
          {field > 0.01 && geos.map((g, i) => <mesh key={i} geometry={g} material={lineMat} frustumCulled={false} />)}
          {beams > 0.01 && <Jet t={t} length={22} width={0.5} color="#9fd0ff" opacity={beams * opacity} />}
        </group>
      </group>
    </group>
  );
};

// ---------- cubo de açúcar ----------
export const SugarCube: React.FC<{ t: number; position?: V3; size?: number; rot?: V3; opacity?: number; heat?: number }> = ({ t, position = [0, 0, 0], size = 1, rot = [0, 0, 0], opacity = 1, heat = 0 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 1 }, uHeat: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `varying vec3 vN, vV, vP; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uOpacity, uHeat, uTime; varying vec3 vN, vV, vP;
      float h(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      void main(){
        vec3 n = normalize(vN), v = normalize(vV);
        float l = 0.12 + 0.88 * max(0.0, dot(n, normalize(vec3(-0.4, 0.8, 0.5))));
        vec3 g = floor(vP * 90.0); float grain = h(g);
        float sparkle = step(0.985, h(g + floor(uTime * 3.0))) * 1.5;
        vec3 edge = abs(vP) * 2.0; float e = smoothstep(0.9, 1.0, max(max(min(edge.x, edge.y), min(edge.y, edge.z)), min(edge.x, edge.z)));
        vec3 c = vec3(0.56, 0.55, 0.54) * l * (0.7 + 0.4 * grain) + sparkle * 0.5 + e * 0.12;
        c = mix(c, vec3(0.6, 0.8, 1.0) * (1.2 + 0.4 * sin(uTime * 8.0)), uHeat * 0.6);
        gl_FragColor = vec4(c * uOpacity, 1.0);
      }`,
  }), []);
  mat.uniforms.uOpacity.value = opacity; mat.uniforms.uHeat.value = heat; mat.uniforms.uTime.value = t;
  return (
    <mesh position={position} rotation={rot} scale={size} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

// ---------- grade do espaço-tempo afundada pela massa ----------
export const Grid: React.FC<{ depth: number; size?: number; y?: number; opacity?: number; color?: string; soft?: number }> = ({ depth, size = 80, y = -12, opacity = 1, color = '#4fe3ff', soft = 6 }) => {
  const N = 48;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = N + 1;
    const pos = new Float32Array(2 * n * N * 2 * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const arr = pos.array as Float32Array;
  const f = (x: number, z: number) => y - depth / Math.sqrt(1 + (x * x + z * z) / (soft * soft));
  let k = 0;
  const step = size / N;
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j < N; j++) {
      const a = -size / 2 + i * step, b0 = -size / 2 + j * step, b1 = b0 + step;
      arr.set([a, f(a, b0), b0, a, f(a, b1), b1], k); k += 6;
      arr.set([b0, f(b0, a), a, b1, f(b1, a), a], k); k += 6;
    }
  }
  pos.needsUpdate = true;
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 1 }, uSize: { value: 80 } },
    vertexShader: `varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity, uSize; varying vec3 vP;
      void main(){ float e = 1.0 - smoothstep(uSize * 0.25, uSize * 0.5, length(vP.xz)); gl_FragColor = vec4(uColor * e * uOpacity, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);
  mat.uniforms.uColor.value.set(color); mat.uniforms.uOpacity.value = opacity; mat.uniforms.uSize.value = size;
  return <lineSegments geometry={geo} material={mat} frustumCulled={false} />;
};

// ---------- luzes de uma cidade vista de cima (para comparar com ~20 km) ----------
export function cityLights(n = 26000, seed = 8, radius = 14): ParticleData {
  const r = rng(seed);
  const position = new Float32Array(n * 3), color = new Float32Array(n * 3), size = new Float32Array(n), phase = new Float32Array(n);
  const warm = hexRGB('#ffc266'), white = hexRGB('#fff1d6'), orange = hexRGB('#ff9a3d');
  // avenidas radiais + quarteirões em grade, mais densos no centro
  for (let i = 0; i < n; i++) {
    let x, z;
    const k = r();
    if (k < 0.3) { // avenidas
      const a = Math.floor(r() * 9) * (Math.PI / 9) * 2 + 0.2;
      const d = Math.pow(r(), 0.7) * radius * 1.15;
      x = Math.cos(a) * d + gauss(r) * 0.05; z = Math.sin(a) * d + gauss(r) * 0.05;
    } else { // grade
      const d = radius * Math.pow(r(), 0.65), a = r() * Math.PI * 2;
      x = Math.round((Math.cos(a) * d) / 0.35) * 0.35 + (r() - 0.5) * 0.35 * (r() < 0.5 ? 1 : 0);
      z = Math.round((Math.sin(a) * d) / 0.35) * 0.35 + (r() - 0.5) * 0.35 * (r() < 0.5 ? 0 : 1);
    }
    position.set([x, 0, z], i * 3);
    const c = k < 0.3 ? orange : r() < 0.6 ? warm : white;
    const dd = Math.sqrt(x * x + z * z) / radius;
    const b = (0.35 + r() * 0.65) * (1.2 - 0.7 * dd);
    color.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    size[i] = 0.05 + r() * 0.06;
    phase[i] = r();
  }
  return { position, color, size, phase };
}

// ---------- supernova: fragmentos e gás lançados para fora (posições por quadro) ----------
export function makeEjecta(n = 14000, seed = 31) {
  const r = rng(seed);
  const dir = new Float32Array(n * 3), speed = new Float32Array(n), col = new Float32Array(n * 3), size = new Float32Array(n);
  const cols = ['#ffd27a', '#ff7a3d', '#ff4f6d', '#7fb6ff', '#e6f0ff', '#ffb0e0'].map(hexRGB);
  for (let i = 0; i < n; i++) {
    // direções agrupadas em "plumas" (aparência irregular, como restos reais)
    const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const lump = 0.75 + 0.5 * Math.pow(Math.abs(Math.sin(a * 3 + u * 4) * Math.cos(a * 5 - u * 2)), 0.5);
    dir.set([s * Math.cos(a), u, s * Math.sin(a)], i * 3);
    speed[i] = (0.55 + 0.45 * Math.pow(r(), 0.4)) * lump;
    const c = cols[Math.floor(r() * cols.length)];
    col.set(c, i * 3);
    size[i] = 0.08 + Math.pow(r(), 3) * 0.5;
  }
  const data: ParticleData = { position: new Float32Array(n * 3), color: new Float32Array(n * 3), size: new Float32Array(n), phase: new Float32Array(n).map(() => r()) };
  return { n, dir, speed, col, size, data };
}

/** atualiza as posições da explosão para o instante local u (s desde a explosão) */
export function ejectaAt(e: ReturnType<typeof makeEjecta>, u: number, R0 = 8, vmax = 26) {
  const { n, dir, speed, col, size, data } = e;
  const k = Math.max(0, u);
  for (let i = 0; i < n; i++) {
    const d = R0 * 0.4 + vmax * speed[i] * (1 - Math.exp(-k * 0.9)) * 1.8 + speed[i] * k * 1.2;
    data.position[i * 3] = dir[i * 3] * d; data.position[i * 3 + 1] = dir[i * 3 + 1] * d; data.position[i * 3 + 2] = dir[i * 3 + 2] * d;
    const fade = Math.exp(-k * 0.07) * (0.6 + 1.6 * Math.exp(-k * 1.5));
    data.color[i * 3] = col[i * 3] * fade; data.color[i * 3 + 1] = col[i * 3 + 1] * fade; data.color[i * 3 + 2] = col[i * 3 + 2] * fade;
    data.size[i] = size[i] * (1 + k * 0.15);
  }
  return data;
}

/** anel de choque (toro aditivo) */
export const ShockRing: React.FC<{ radius: number; opacity: number; rotation?: V3; color?: string }> = ({ radius, opacity, rotation = [Math.PI / 2.4, 0, 0.3], color = '#9fd0ff' }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  mat.color.set(color); mat.opacity = opacity;
  if (opacity <= 0.001) return null;
  return (
    <mesh rotation={rotation} scale={radius} frustumCulled={false}>
      <torusGeometry args={[1, 0.035, 8, 128]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

export const useCamPos = () => useThree((s) => s.camera.position);
