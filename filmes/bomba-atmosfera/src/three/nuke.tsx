// Peças 3D do filme da bomba: esferas instanciadas (nuvem de cogumelo, moléculas), cogumelo atômico,
// céu em chamas, atmosfera da Terra pegando fogo, deserto com torre, salas (controle, TV, governo),
// casas, montanhas, porta de abrigo, quadro-negro, relatório LA-602 e telas desenhadas em canvas.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Glow, V3, ParticleData } from './kit';
import { rng, clamp01, lerp } from '../timeline';
import { std, flat } from './life';

const hexRGB = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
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

// =====================================================================================
// Esferas instanciadas com luz simples + "calor" (incandescência). Usadas para fumaça e moléculas.
// =====================================================================================
const ballVert = /* glsl */ `
  attribute vec3 aCol; attribute float aHeat, aSeed;
  uniform float uLumpy, uTime;
  varying vec3 vN, vCol, vW; varying float vHeat;
  ${NOISE}
  void main(){
    vec3 p = position;
    float d = noise3(position * 2.3 + aSeed * 17.0 + uTime * 0.25) - 0.5;
    p += normal * d * uLumpy;
    mat4 m = modelMatrix * instanceMatrix;
    vec4 w = m * vec4(p, 1.0);
    vW = w.xyz;
    vN = normalize(mat3(m) * normal);
    vCol = aCol; vHeat = aHeat;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
const ballFrag = /* glsl */ `
  uniform vec3 uL, uLCol, uAmb, uGlowPos, uGlowCol, uFogCol; uniform float uGlowAmt, uFogNear, uFogFar, uHeatK;
  varying vec3 vN, vCol, vW; varying float vHeat;
  vec3 heatCol(float h){
    return h < 0.33 ? mix(vec3(0.45,0.04,0.0), vec3(1.0,0.32,0.02), h / 0.33)
         : h < 0.66 ? mix(vec3(1.0,0.32,0.02), vec3(1.0,0.72,0.18), (h - 0.33) / 0.33)
         : mix(vec3(1.0,0.72,0.18), vec3(1.0,0.97,0.88), (h - 0.66) / 0.34);
  }
  void main(){
    vec3 n = normalize(vN);
    float l = max(0.0, dot(n, normalize(uL))) * 0.85 + 0.15;
    vec3 c = vCol * (uAmb + uLCol * l);
    vec3 gd = uGlowPos - vW;
    float gl = (0.35 + 0.65 * max(0.0, dot(n, normalize(gd)))) * uGlowAmt / (1.0 + dot(gd, gd) * 0.002);
    c += vCol * uGlowCol * gl;
    float h = clamp(vHeat, 0.0, 1.0);
    c = mix(c, heatCol(h) * (1.0 + uHeatK * h), smoothstep(0.02, 0.45, h));
    float f = smoothstep(uFogNear, uFogFar, length(vW - cameraPosition));
    c = mix(c, uFogCol, f);
    gl_FragColor = vec4(c, 1.0);
  }`;

export type Balls = { n: number; pos: Float32Array; scale: Float32Array; col: Float32Array; heat: Float32Array; mesh: THREE.InstancedMesh; mat: THREE.ShaderMaterial; geo: THREE.BufferGeometry };
export function makeBalls(n: number, lumpy = 0.3, detail = 2): Balls {
  const geo = new THREE.IcosahedronGeometry(1, detail);
  const col = new Float32Array(n * 3).fill(0.6), heat = new Float32Array(n), seed = new Float32Array(n);
  const R = rng(n * 7 + 3);
  for (let i = 0; i < n; i++) seed[i] = R();
  geo.setAttribute('aCol', new THREE.InstancedBufferAttribute(col, 3));
  geo.setAttribute('aHeat', new THREE.InstancedBufferAttribute(heat, 1));
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uLumpy: { value: lumpy }, uTime: { value: 0 }, uL: { value: new THREE.Vector3(-0.5, 0.8, 0.4) }, uLCol: { value: new THREE.Color(1, 0.95, 0.9) },
      uAmb: { value: new THREE.Color(0.25, 0.25, 0.3) }, uGlowPos: { value: new THREE.Vector3() }, uGlowCol: { value: new THREE.Color(1, 0.5, 0.15) },
      uGlowAmt: { value: 0 }, uFogCol: { value: new THREE.Color(0, 0, 0) }, uFogNear: { value: 1e5 }, uFogFar: { value: 2e5 }, uHeatK: { value: 2.2 },
    },
    vertexShader: ballVert, fragmentShader: ballFrag,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, n);
  mesh.frustumCulled = false;
  return { n, pos: new Float32Array(n * 3), scale: new Float32Array(n), col, heat, mesh, mat, geo };
}
const M4 = new THREE.Matrix4();
export type BallLight = { dir?: V3; col?: string; amb?: string; glowPos?: V3; glowCol?: string; glow?: number; fog?: [string, number, number]; heatK?: number };
export const BallsView: React.FC<{ b: Balls; t: number; light?: BallLight }> = ({ b, t, light = {} }) => {
  for (let i = 0; i < b.n; i++) {
    const s = b.scale[i];
    M4.makeScale(s, s, s); M4.setPosition(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]);
    b.mesh.setMatrixAt(i, M4);
  }
  b.mesh.instanceMatrix.needsUpdate = true;
  (b.geo.getAttribute('aCol') as THREE.BufferAttribute).needsUpdate = true;
  (b.geo.getAttribute('aHeat') as THREE.BufferAttribute).needsUpdate = true;
  const U = b.mat.uniforms;
  U.uTime.value = t;
  U.uL.value.set(...(light.dir ?? [-0.5, 0.8, 0.4]));
  U.uLCol.value.set(light.col ?? '#fff2e6');
  U.uAmb.value.set(light.amb ?? '#40404c');
  U.uGlowPos.value.set(...(light.glowPos ?? [0, 0, 0]));
  U.uGlowCol.value.set(light.glowCol ?? '#ff8a30');
  U.uGlowAmt.value = light.glow ?? 0;
  U.uHeatK.value = light.heatK ?? 2.2;
  if (light.fog) { U.uFogCol.value.set(light.fog[0]); U.uFogNear.value = light.fog[1]; U.uFogFar.value = light.fog[2]; }
  else { U.uFogNear.value = 1e5; U.uFogFar.value = 2e5; }
  return <primitive object={b.mesh} />;
};
const setCol = (b: Balls, i: number, c: [number, number, number], k = 1) => { b.col[i * 3] = c[0] * k; b.col[i * 3 + 1] = c[1] * k; b.col[i * 3 + 2] = c[2] * k; };
const setPos = (b: Balls, i: number, x: number, y: number, z: number) => { b.pos[i * 3] = x; b.pos[i * 3 + 1] = y; b.pos[i * 3 + 2] = z; };

// =====================================================================================
// Cogumelo atômico: bola de fogo -> anel de vórtice (chapéu) + coluna + saia de poeira no chão.
// =====================================================================================
const SMOKE = ['#6e5c50', '#8a7462', '#a8927c', '#5a4c44', '#c0a888'].map(hexRGB);
const DUST = ['#c9a77c', '#b8956a', '#d8bc94', '#a88660'].map(hexRGB);
export type Mushroom = { nCap: number; nDome: number; nStem: number; nSkirt: number; n: number; a: Float32Array; b: Float32Array; c: Float32Array; d: Float32Array; dir: Float32Array; ci: Uint8Array };
export function makeMushroom(seed = 1): Mushroom {
  const R = rng(seed);
  const nCap = 300, nDome = 70, nStem = 140, nSkirt = 170, n = nCap + nDome + nStem + nSkirt;
  const a = new Float32Array(n), b = new Float32Array(n), c = new Float32Array(n), d = new Float32Array(n), dir = new Float32Array(n * 3), ci = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    a[i] = R(); b[i] = R(); c[i] = R(); d[i] = R();
    const u = R() * 2 - 1, th = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    dir.set([s * Math.cos(th), u, s * Math.sin(th)], i * 3);
    ci[i] = Math.floor(R() * 5);
  }
  return { nCap, nDome, nStem, nSkirt, n, a, b, c, d, dir, ci };
}
/** idade a (s, já acelerada) e escala S. Devolve o centro e o raio da bola de fogo (para luzes/brilhos). */
export function mushroomAt(m: Mushroom, B: Balls, age: number, S = 1, opts: { sepia?: number } = {}) {
  const A = Math.max(0, age);
  const g = (k: number) => 1 - Math.exp(-A * k);
  const H = S * (1.5 + 24 * g(0.4));
  const Rt = S * (1.2 + 8.5 * g(0.5)), rt = S * (1.4 + 3.6 * g(0.55));
  const fb = clamp01(1 - (A - 0.3) / 1.1);
  const Rf = S * (0.4 + 4.6 * g(4.5));
  const fc: V3 = [0, lerp(S * 1.0 + Rf * 0.6, H, 1 - fb), 0];
  const cool = Math.exp(-A * 0.3);
  let i = 0;
  // chapéu (anel que rola)
  for (let k = 0; k < m.nCap; k++, i++) {
    const th = m.a[i] * Math.PI * 2, kk = 0.35 + 0.65 * Math.sqrt(m.c[i]);
    const ph = m.b[i] * Math.PI * 2 + A * (0.7 + 0.5 * m.d[i]);
    const tx = (Rt + rt * Math.cos(ph) * kk) * Math.cos(th), tz = (Rt + rt * Math.cos(ph) * kk) * Math.sin(th);
    const ty = H + rt * Math.sin(ph) * 0.7 * kk;
    const rr = 0.3 + 0.7 * Math.cbrt(m.c[i]);
    const fx = fc[0] + m.dir[i * 3] * Rf * rr, fy = fc[1] + m.dir[i * 3 + 1] * Rf * rr, fz = fc[2] + m.dir[i * 3 + 2] * Rf * rr;
    setPos(B, i, lerp(tx, fx, fb), lerp(ty, fy, fb), lerp(tz, fz, fb));
    B.scale[i] = lerp(rt * (0.42 + 0.3 * m.d[i]), Rf * (0.32 + 0.25 * m.d[i]), fb);
    const under = Math.max(0, -Math.sin(ph)) * (1 - kk * 0.5);
    B.heat[i] = Math.min(1, fb * (0.75 + 0.25 * (1 - rr)) + (1 - fb) * cool * (0.35 + 0.55 * under + 0.2 * (1 - kk)));
    setCol(B, i, SMOKE[m.ci[i]]);
  }
  // cúpula (enche o topo do chapéu)
  for (let k = 0; k < m.nDome; k++, i++) {
    const th = m.a[i] * Math.PI * 2, r = Math.sqrt(m.b[i]) * Rt * 0.95;
    const y = H + rt * (0.45 + 0.35 * (1 - r / Math.max(1e-3, Rt))) + m.d[i] * rt * 0.2;
    setPos(B, i, r * Math.cos(th), lerp(y, fc[1], fb), r * Math.sin(th));
    B.scale[i] = rt * (0.5 + 0.25 * m.c[i]) * (1 - fb * 0.7);
    B.heat[i] = fb * 0.9 + (1 - fb) * cool * 0.25;
    setCol(B, i, SMOKE[m.ci[i]], 1.1);
  }
  // coluna
  for (let k = 0; k < m.nStem; k++, i++) {
    const u = m.a[i];
    const y = u * Math.max(0, H - rt * 0.4);
    const rs = S * (0.5 + 1.3 * u * u) * g(1.0) * (0.4 + 0.6 * Math.sqrt(m.c[i]));
    const th = m.b[i] * Math.PI * 2 + A * 1.2 * (1 - u * 0.6);
    setPos(B, i, rs * Math.cos(th), y, rs * Math.sin(th));
    B.scale[i] = S * (0.7 + 0.9 * u) * (0.6 + 0.5 * m.d[i]) * g(1.4) * (A > 0.35 ? 1 : 0);
    B.heat[i] = cool * (0.15 + 0.5 * u) * (1 - fb * 0.3);
    setCol(B, i, DUST[m.ci[i] % 4], 0.95);
  }
  // saia de poeira (onda de choque no chão)
  for (let k = 0; k < m.nSkirt; k++, i++) {
    const th = m.a[i] * Math.PI * 2, rb = S * (0.8 + 17 * g(0.5)) * (0.55 + 0.45 * Math.sqrt(m.b[i]));
    setPos(B, i, rb * Math.cos(th), S * (0.3 + 0.9 * m.c[i]) * (0.4 + 0.6 * g(0.8)), rb * Math.sin(th));
    B.scale[i] = S * (0.9 + 1.6 * m.d[i]) * g(1.2) * (A > 0.15 ? 1 : 0);
    B.heat[i] = 0;
    setCol(B, i, DUST[m.ci[i] % 4]);
  }
  if (opts.sepia) for (let j = 0; j < m.n; j++) B.heat[j] *= 1 - opts.sepia;
  return { fc, Rf, fb, H, Rt, cool };
}
/** brilhos e luz da explosão (vai junto com o cogumelo) */
export const BlastGlow: React.FC<{ at: ReturnType<typeof mushroomAt>; age: number; S: number; flash?: number }> = ({ at: m, age, S, flash = 1 }) => {
  const f = Math.exp(-Math.max(0, age) * 2.2);
  return (
    <>
      <Glow position={m.fc} size={m.Rf * 7 + S * 30 * f * flash} color="#ffd89a" opacity={0.9 * (m.fb * 0.7 + 0.3 * f) * flash} fall={4} />
      <Glow position={[0, m.H * 0.9, 0]} size={m.Rt * 4.5} color="#ff6a20" opacity={0.25 * m.cool} fall={4} />
      <pointLight position={[m.fc[0], m.fc[1], m.fc[2]]} intensity={(40 + 260 * m.fb) * m.cool * S * S} distance={S * 140} decay={1.6} color="#ffb060" />
    </>
  );
};

// =====================================================================================
// Moléculas de nitrogênio (N₂) e oxigênio (O₂), aquecimento, fusão e reação em cadeia.
// =====================================================================================
export type Lattice = { n: number; c: Float32Array; ax: Float32Array; ph: Float32Array; kind: Uint8Array; dist: Float32Array; rnd: Float32Array; sparks: ParticleData; sdir: Float32Array };
export function makeLattice(n = 160, box: V3 = [16, 26, 10], seed = 7, o2 = 0.21): Lattice {
  const R = rng(seed);
  const c = new Float32Array(n * 3), ax = new Float32Array(n * 3), ph = new Float32Array(n), kind = new Uint8Array(n), dist = new Float32Array(n), rnd = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p: V3 = [(R() - 0.5) * box[0], (R() - 0.5) * box[1], (R() - 0.5) * box[2]];
    if (i === 0) { p[0] = 0; p[1] = 0; p[2] = 0; }
    c.set(p, i * 3);
    const u = R() * 2 - 1, th = R() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    ax.set([s * Math.cos(th), u, s * Math.sin(th)], i * 3);
    ph[i] = R() * 10; kind[i] = i > 0 && R() < o2 ? 1 : 0; dist[i] = Math.hypot(...p); rnd[i] = R();
  }
  const ns = n * 10, sdir = new Float32Array(ns * 3);
  for (let i = 0; i < ns; i++) { const v = [gauss(R), gauss(R), gauss(R)]; const l = Math.hypot(...v) || 1; sdir.set(v.map((x) => x / l), i * 3); }
  const sparks: ParticleData = { position: new Float32Array(ns * 3), color: new Float32Array(ns * 3), size: new Float32Array(ns) };
  return { n, c, ax, ph, kind, dist, rnd, sparks, sdir };
}
const NCOL = hexRGB('#3f7dff'), OCOL = hexRGB('#ff4f4f');
/**
 * heat: agitação (0..1); trig(i) = instante em que a molécula i "funde" (ou null);
 * drift: deriva lenta. Preenche B (2 esferas por molécula) e as faíscas.
 */
export function latticeAt(L: Lattice, B: Balls, t: number, opts: { heat?: number; trig?: (i: number) => number | null; r?: number; show?: (i: number) => boolean }) {
  const { heat = 0, trig = () => null, r = 0.42, show = () => true } = opts;
  const sp = L.sparks;
  for (let i = 0; i < L.n; i++) {
    const vis = show(i);
    const j = Math.sin(t * (9 + 30 * heat) + L.ph[i]) * heat * 0.35, jj = Math.cos(t * (7 + 26 * heat) + L.ph[i] * 2) * heat * 0.35;
    const cx = L.c[i * 3] + j, cy = L.c[i * 3 + 1] + jj + Math.sin(t * 0.6 + L.ph[i]) * 0.25, cz = L.c[i * 3 + 2] + j * jj;
    const rot = t * (0.6 + heat * 4) + L.ph[i];
    const ax = [L.ax[i * 3] * Math.cos(rot) - L.ax[i * 3 + 2] * Math.sin(rot), L.ax[i * 3 + 1], L.ax[i * 3] * Math.sin(rot) + L.ax[i * 3 + 2] * Math.cos(rot)];
    const tr = trig(i);
    const age = tr == null ? -1 : t - tr;
    // separação dos átomos; ao fundir, os dois se juntam e viram um ponto brilhante
    const merge = age < 0 ? 0 : clamp01(age / 0.18);
    const sep = r * 1.15 * (1 + heat * 0.25 * Math.sin(t * 40 + L.ph[i])) * (1 - merge);
    const base = L.kind[i] ? OCOL : NCOL;
    const pop = age < 0 ? 1 : age < 0.18 ? 1 + age * 2 : Math.max(0, 1.36 - (age - 0.18) * 1.6);
    for (const s of [0, 1]) {
      const k = i * 2 + s, sg = s ? 1 : -1;
      setPos(B, k, cx + ax[0] * sep * sg, cy + ax[1] * sep * sg, cz + ax[2] * sep * sg);
      B.scale[k] = vis ? r * pop : 0;
      B.heat[k] = age < 0 ? heat * 0.3 : Math.min(0.85, 0.35 + 0.5 * Math.exp(-age * 1.5));
      setCol(B, k, base);
    }
    // faíscas
    for (let q = 0; q < 10; q++) {
      const si = i * 10 + q;
      const a = age < 0 || !vis ? -1 : age;
      if (a < 0 || a > 1.4) { sp.size[si] = 0; continue; }
      const d = (1 - Math.exp(-a * 3)) * (2.5 + 2.5 * ((q * 7 + i) % 5) / 5);
      sp.position.set([cx + L.sdir[si * 3] * d, cy + L.sdir[si * 3 + 1] * d, cz + L.sdir[si * 3 + 2] * d], si * 3);
      const e = Math.exp(-a * 2.5);
      sp.color.set([0.6 * e, 0.4 * e, 0.15 * e], si * 3);
      sp.size[si] = 0.35 * (0.5 + e);
    }
  }
  return sp;
}

// =====================================================================================
// Fogo na atmosfera da Terra (casca aditiva que se espalha a partir de um ponto)
// =====================================================================================
const fireVert = /* glsl */ `varying vec3 vP, vN, vV; void main(){ vP = position; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const fireFrag = /* glsl */ `
  uniform vec3 uO; uniform float uSpread, uTime, uInt, uRimK;
  varying vec3 vP, vN, vV;
  ${NOISE}
  void main(){
    vec3 n = normalize(vP);
    float ang = acos(clamp(dot(n, normalize(uO)), -1.0, 1.0));
    float nz = fbm(n * 3.5 + uTime * 0.12);
    float edge = uSpread + (nz - 0.5) * 0.6;
    float m = smoothstep(edge, edge - 0.3, ang);
    float front = exp(-pow((ang - edge) * 6.0, 2.0)) * step(0.01, uSpread);
    float fl = fbm(n * 7.0 + vec3(0.0, -uTime * 0.7, uTime * 0.25));
    vec3 col = mix(vec3(1.0, 0.22, 0.02), vec3(1.0, 0.72, 0.22), fl) * m * (0.5 + 1.0 * fl) + vec3(1.0, 0.8, 0.45) * front * 1.4;
    float mu = abs(dot(normalize(vN), normalize(vV)));
    float rim = pow(1.0 - mu, 2.0);
    gl_FragColor = vec4(col * uInt * (0.35 + uRimK * rim), 1.0);
  }`;
export const FireAtmo: React.FC<{ t: number; radius: number; origin: V3; spread: number; intensity?: number; position?: V3 }> = ({ t, radius, origin, spread, intensity = 1, position = [0, 0, 0] }) => {
  const mk = () => new THREE.ShaderMaterial({
    uniforms: { uO: { value: new THREE.Vector3() }, uSpread: { value: 0 }, uTime: { value: 0 }, uInt: { value: 1 }, uRimK: { value: 1.4 } },
    vertexShader: fireVert, fragmentShader: fireFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const [m1, m2] = useMemo(() => [mk(), mk()], []);
  for (const [m, k, rk] of [[m1, 0.42, 1.0], [m2, 0.22, 1.6]] as [THREE.ShaderMaterial, number, number][]) {
    m.uniforms.uO.value.set(...origin).normalize(); m.uniforms.uSpread.value = spread; m.uniforms.uTime.value = t; m.uniforms.uInt.value = intensity * k; m.uniforms.uRimK.value = rk;
  }
  if (spread <= 0.001 || intensity <= 0.001) return null;
  const cov = clamp01(spread / Math.PI);
  return (
    <group position={position}>
      <mesh scale={radius * 1.012} frustumCulled={false}><sphereGeometry args={[1, 96, 64]} /><primitive object={m1} attach="material" /></mesh>
      <mesh scale={radius * 1.07} frustumCulled={false}><sphereGeometry args={[1, 96, 64]} /><primitive object={m2} attach="material" /></mesh>
      <Glow size={radius * 2.9} color="#ff6a1a" opacity={0.3 * cov * intensity} fall={6} />
    </group>
  );
};

// =====================================================================================
// Céu (cúpula com gradiente, sol/clarão e fogo se espalhando pelo céu)
// =====================================================================================
const skyFrag = /* glsl */ `
  uniform vec3 uTop, uHor, uBot, uSunDir, uSunCol, uFireO; uniform float uFire, uTime, uFlash, uSun, uStars, uClouds;
  varying vec3 vD;
  ${NOISE}
  void main(){
    vec3 d = normalize(vD);
    float h = d.y;
    vec3 col = h > 0.0 ? mix(uHor, uTop, smoothstep(0.0, 0.55, h)) : mix(uHor, uBot, smoothstep(0.0, -0.15, h));
    float sd = max(0.0, dot(d, normalize(uSunDir)));
    col += uSunCol * (pow(sd, 6.0) * 0.5 + pow(sd, 120.0) * 2.0) * uSun;
    // nuvens em faixas
    vec2 q = d.xz / max(0.08, h + 0.12);
    float cl = smoothstep(0.5, 0.85, fbm(vec3(q * 1.3, uTime * 0.02)));
    col = mix(col, mix(uHor, vec3(1.0), 0.35) * (0.7 + 0.5 * sd), cl * uClouds * smoothstep(0.0, 0.1, h));
    // estrelas
    float st = step(0.996, hash13(floor(d * 420.0))) * smoothstep(0.05, 0.4, h) * uStars;
    col += vec3(st);
    // fogo se espalhando pelo céu
    if (uFire > 0.001) {
      float ang = acos(clamp(dot(d, normalize(uFireO)), -1.0, 1.0));
      float nz = fbm(vec3(q * 0.7, uTime * 0.15));
      float edge = uFire + (nz - 0.5) * 0.5;
      float m = smoothstep(edge, edge - 0.25, ang) * smoothstep(-0.05, 0.08, h);
      float fl = fbm(vec3(q * 2.2 + vec2(uTime * 0.25, -uTime * 0.4), uTime * 0.3));
      vec3 fc = mix(vec3(0.8, 0.12, 0.02), vec3(1.0, 0.7, 0.25), fl) * (0.45 + 0.75 * fl);
      col = mix(col, fc, m * 0.92);
      col += vec3(1.0, 0.7, 0.3) * exp(-pow((ang - edge) * 7.0, 2.0)) * smoothstep(-0.05, 0.08, h) * 0.5;
    }
    col += vec3(1.0, 0.97, 0.9) * uFlash;
    gl_FragColor = vec4(col, 1.0);
  }`;
export type SkyProps = { top?: string; hor?: string; bot?: string; sunDir?: V3; sunCol?: string; sun?: number; fire?: number; fireO?: V3; flash?: number; stars?: number; clouds?: number; t: number };
export const Sky: React.FC<SkyProps> = ({ t, top = '#3d7fd6', hor = '#bfe0ff', bot = '#6c5c4c', sunDir = [0.4, 0.3, -1], sunCol = '#ffd9a0', sun = 1, fire = 0, fireO = [0, 1, 0], flash = 0, stars = 0, clouds = 0.5 }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() },
      uFireO: { value: new THREE.Vector3() }, uFire: { value: 0 }, uTime: { value: 0 }, uFlash: { value: 0 }, uSun: { value: 1 }, uStars: { value: 0 }, uClouds: { value: 0.5 },
    },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: skyFrag, side: THREE.BackSide, depthWrite: false, fog: false,
  }), []);
  const U = mat.uniforms;
  U.uTop.value.set(top); U.uHor.value.set(hor); U.uBot.value.set(bot); U.uSunDir.value.set(...sunDir); U.uSunCol.value.set(sunCol);
  U.uFireO.value.set(...fireO); U.uFire.value = fire; U.uTime.value = t; U.uFlash.value = flash; U.uSun.value = sun; U.uStars.value = stars; U.uClouds.value = clouds;
  return <mesh scale={3000} frustumCulled={false} renderOrder={-10}><sphereGeometry args={[1, 48, 32]} /><primitive object={mat} attach="material" /></mesh>;
};

// =====================================================================================
// Texturas desenhadas em canvas
// =====================================================================================
export function useCanvas(w: number, h: number, rep: [number, number] = [1, 1]) {
  return useMemo(() => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d')!;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    if (rep[0] !== 1 || rep[1] !== 1) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rep[0], rep[1]); }
    return { c, g, tex };
  }, [w, h, rep[0], rep[1]]);
}
const staticTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(rep[0], rep[1]);
  return tex;
};

// ---------------- deserto ----------------
let _sand: THREE.Texture | null = null;
const sandTex = () => (_sand ??= staticTex(512, 512, (g) => {
  const R = rng(4);
  g.fillStyle = '#b89a72'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) { const v = 150 + R() * 60; g.fillStyle = `rgba(${v + 30},${v + 10},${v - 30},${0.25 + R() * 0.3})`; g.fillRect(R() * 512, R() * 512, 1 + R() * 3, 1 + R() * 2); }
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(90,80,60,${0.2 + R() * 0.3})`; g.beginPath(); g.arc(R() * 512, R() * 512, 1 + R() * 3, 0, 7); g.fill(); }
}, [60, 60]));
const MOUNT = (() => { const R = rng(12); return Array.from({ length: 26 }, (_, i) => ({ a: (i / 26) * Math.PI * 2 + R() * 0.2, d: 700 + R() * 500, h: 60 + R() * 140, w: 160 + R() * 220 })); })();
/** chão de areia, montanhas distantes e arbustos */
export const Desert: React.FC<{ tint?: string; mountains?: string }> = ({ tint = '#ffffff', mountains = '#5d5466' }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: sandTex(), roughness: 0.95 }), []);
  m.color.set(tint);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={m}><planeGeometry args={[4000, 4000]} /></mesh>
      {MOUNT.map((k, i) => (
        <mesh key={i} position={[Math.sin(k.a) * k.d, k.h / 2 - 2, -Math.cos(k.a) * k.d]} material={std(mountains, 0.95)}>
          <coneGeometry args={[k.w, k.h, 5]} />
        </mesh>
      ))}
      {Array.from({ length: 40 }, (_, i) => {
        const R = rng(i + 50);
        const x = (R() - 0.5) * 300, z = -R() * 300 + 60;
        return <mesh key={i} position={[x, 0.3, z]} scale={[1 + R(), 0.5 + R() * 0.4, 1 + R()]} material={std('#5f6a3a', 0.9)}><sphereGeometry args={[0.7, 8, 6]} /></mesh>;
      })}
    </group>
  );
};
/** torre de teste (treliça de aço) com a cabine da bomba no topo */
export const Tower: React.FC<{ position?: V3; h?: number; on?: number }> = ({ position = [0, 0, 0], h = 10, on = 1 }) => {
  const steel = std('#6d6f74', 0.5, 0.6);
  const w0 = 1.6, w1 = 0.7;
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const lvl = 6;
  return (
    <group position={position}>
      {legs.map(([sx, sz], i) => {
        const dx = (w1 - w0) * sx, dz = (w1 - w0) * sz;
        const len = Math.hypot(dx, h, dz);
        return <mesh key={i} position={[(w0 + w1) / 2 * sx, h / 2, (w0 + w1) / 2 * sz]} rotation={[Math.atan2(dz, h), 0, -Math.atan2(dx, h)]} material={steel}><boxGeometry args={[0.12, len, 0.12]} /></mesh>;
      })}
      {Array.from({ length: lvl }, (_, k) => {
        const y = ((k + 1) / (lvl + 1)) * h, w = lerp(w0, w1, y / h);
        return (
          <group key={k} position={[0, y, 0]}>
            {[0, 1, 2, 3].map((s) => <mesh key={s} position={[s === 0 ? w : s === 2 ? -w : 0, 0, s === 1 ? w : s === 3 ? -w : 0]} rotation={[0, s % 2 ? 0 : Math.PI / 2, 0]} material={steel}><boxGeometry args={[w * 2, 0.07, 0.07]} /></mesh>)}
          </group>
        );
      })}
      <mesh position={[0, h + 0.7, 0]} material={std('#8a7d6a', 0.8)}><boxGeometry args={[2.0, 1.4, 2.0]} /></mesh>
      <mesh position={[0, h + 1.5, 0]} material={std('#5a4f44', 0.8)}><boxGeometry args={[2.3, 0.15, 2.3]} /></mesh>
      <Glow position={[0, h + 2.0, 0]} size={1.2} color="#ff3030" opacity={0.8 * on * (0.5 + 0.5 * Math.sign(Math.sin(position[0] + 1)))} fall={6} />
    </group>
  );
};

// ---------------- montanhas com neve ----------------
export const Mountains: React.FC<{ seed?: number; n?: number; color?: string; snow?: string }> = ({ seed = 3, n = 9, color = '#5b5660', snow = '#f2f2f6' }) => {
  const R = rng(seed);
  const ms = Array.from({ length: n }, (_, i) => ({ x: (i - n / 2) * 55 + (R() - 0.5) * 30, z: -120 - R() * 160, h: 70 + R() * 90, w: 45 + R() * 40 }));
  return (
    <group>
      {ms.map((m, i) => (
        <group key={i} position={[m.x, 0, m.z]}>
          <mesh position={[0, m.h / 2, 0]} material={std(color, 0.95)}><coneGeometry args={[m.w, m.h, 6]} /></mesh>
          <mesh position={[0, m.h * 0.86, 0]} material={std(snow, 0.7)}><coneGeometry args={[m.w * 0.29, m.h * 0.29, 6]} /></mesh>
        </group>
      ))}
    </group>
  );
};

// ---------------- casas ----------------
const HOUSE = ['#f1e3c8', '#c9dbe8', '#e8c9c0', '#d9e6c8', '#f4f4f4', '#e6d3a8'];
export const House: React.FC<{ position?: V3; rotY?: number; color?: number; lit?: number; door?: number }> = ({ position = [0, 0, 0], rotY = 0, color = 0, lit = 1, door = 0 }) => (
  <group position={position} rotation={[0, rotY, 0]}>
    <mesh position={[0, 1.6, 0]} material={std(HOUSE[color % HOUSE.length], 0.85)}><boxGeometry args={[6, 3.2, 5]} /></mesh>
    <mesh position={[0, 4.15, 0]} rotation={[0, Math.PI / 4, 0]} scale={[1, 1, 1]} material={std('#8a3d30', 0.8)}><coneGeometry args={[4.9, 1.9, 4]} /></mesh>
    {/* porta (abre) */}
    <mesh position={[0, 1.05, 2.51]} material={flat('#ffd99a')}><planeGeometry args={[1.0, 2.1]} /></mesh>
    <group position={[-0.5, 1.05, 2.53]} rotation={[0, -door * 1.6, 0]}>
      <mesh position={[0.5, 0, 0]} material={std('#6a4126', 0.7)}><boxGeometry args={[1.0, 2.1, 0.06]} /></mesh>
    </group>
    {[-1.9, 1.9].map((x) => (
      <mesh key={x} position={[x, 1.8, 2.52]} material={flat(lit > 0.5 ? '#ffd88a' : '#33404c')}><planeGeometry args={[1.2, 1.0]} /></mesh>
    ))}
    <mesh position={[0, 0.03, 4.2]} rotation={[-Math.PI / 2, 0, 0]} material={std('#9a9a96', 0.9)}><planeGeometry args={[1.2, 3.4]} /></mesh>
  </group>
);

// ---------------- salas ----------------
/** sala simples: piso, paredes e teto (aberta na frente) */
export const Room: React.FC<{ w?: number; d?: number; h?: number; floor?: string; wall?: string; ceil?: boolean }> = ({ w = 14, d = 12, h = 4.2, floor = '#3a3f4a', wall = '#596273', ceil = true }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} material={std(floor, 0.8)}><planeGeometry args={[w, d]} /></mesh>
    <mesh position={[0, h / 2, -d / 2]} material={std(wall, 0.9)}><planeGeometry args={[w, h]} /></mesh>
    <mesh position={[-w / 2, h / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={std(wall, 0.9)}><planeGeometry args={[d, h]} /></mesh>
    <mesh position={[w / 2, h / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={std(wall, 0.9)}><planeGeometry args={[d, h]} /></mesh>
    {ceil && <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]} material={std('#2a2e36', 0.9)}><planeGeometry args={[w, d]} /></mesh>}
  </group>
);
/** tela com textura de canvas redesenhada a cada quadro */
export const Screen: React.FC<{ tex: THREE.Texture; position?: V3; rotation?: V3; size: [number, number]; frame?: string; glow?: string; glowK?: number }> = ({ tex, position = [0, 0, 0], rotation = [0, 0, 0], size, frame = '#1c1f26', glow = '#6fc3ff', glowK = 0.25 }) => {
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), [tex]);
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.04]} material={std(frame, 0.5, 0.3)}><boxGeometry args={[size[0] + 0.12, size[1] + 0.12, 0.06]} /></mesh>
      <mesh material={m}><planeGeometry args={size} /></mesh>
      <Glow position={[0, 0, 0.3]} size={Math.max(...size) * 1.8} color={glow} opacity={glowK} fall={5} />
    </group>
  );
};
/** monitor de instrumentos: kind 0 = oscilógrafo, 1 = barras, 2 = radar/medidor; alarm 0..1 deixa vermelho */
export function drawInstrument(g: CanvasRenderingContext2D, w: number, h: number, t: number, kind: number, alarm: number, sepia = false) {
  const ink = sepia ? '#e9d9b0' : alarm > 0.5 && Math.sin(t * 12) > -0.2 ? '#ff4a3a' : '#57ffa8';
  g.fillStyle = sepia ? '#2a2418' : '#04100c'; g.fillRect(0, 0, w, h);
  g.strokeStyle = sepia ? 'rgba(233,217,176,.18)' : 'rgba(87,255,168,.15)'; g.lineWidth = 1;
  for (let x = 0; x <= w; x += w / 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  for (let y = 0; y <= h; y += h / 6) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 4; g.shadowColor = ink; g.shadowBlur = 10;
  if (kind === 0) {
    g.beginPath();
    for (let x = 0; x <= w; x += 4) {
      const u = x / w;
      const amp = 0.18 + alarm * 0.3 * u;
      const y = h * 0.5 - Math.sin(u * 18 + t * 6) * h * amp * (0.6 + 0.4 * Math.sin(u * 5 - t * 2)) - alarm * u * u * h * 0.3;
      x ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  } else if (kind === 1) {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const v = clamp01(0.25 + 0.2 * Math.sin(t * 2 + i) + alarm * (0.35 + 0.2 * Math.sin(t * 9 + i * 2)));
      g.fillRect(i * (w / n) + 8, h - v * h * 0.9, w / n - 16, v * h * 0.9);
    }
  } else {
    const cx = w / 2, cy = h * 0.85, r = h * 0.7;
    g.beginPath(); g.arc(cx, cy, r, Math.PI, 0); g.stroke();
    for (let k = 0; k <= 10; k++) { const a = Math.PI + (k / 10) * Math.PI; g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.88, cy + Math.sin(a) * r * 0.88); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); }
    const v = clamp01(0.3 + alarm * 0.68 + 0.04 * Math.sin(t * 23));
    const a = Math.PI + v * Math.PI;
    g.lineWidth = 7; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9); g.stroke();
  }
  g.shadowBlur = 0;
}
/** console com 3 monitores (redesenha as telas pelo tempo t) */
export const Console: React.FC<{ t: number; position?: V3; rotY?: number; alarm?: number; seed?: number; sepia?: boolean }> = ({ t, position = [0, 0, 0], rotY = 0, alarm = 0, seed = 0, sepia = false }) => {
  const s = [useCanvas(256, 160), useCanvas(256, 160), useCanvas(256, 160)];
  s.forEach((k, i) => { drawInstrument(k.g, 256, 160, t + seed, (i + seed) % 3, alarm, sepia); k.tex.needsUpdate = true; });
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.5, 0]} material={std('#2c323c', 0.6, 0.2)}><boxGeometry args={[3.6, 1.0, 1.0]} /></mesh>
      <mesh position={[0, 1.03, 0.2]} rotation={[-0.35, 0, 0]} material={std('#3a414d', 0.5, 0.2)}><boxGeometry args={[3.5, 0.06, 0.6]} /></mesh>
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[-1.5 + (i % 7) * 0.5, 1.08, 0.12 + Math.floor(i / 7) * 0.22]} material={flat(['#ff4a4a', '#ffc24b', '#57ffa8'][(i + Math.floor(t * 3 + seed)) % 3])}><boxGeometry args={[0.08, 0.04, 0.08]} /></mesh>
      ))}
      {[-1.15, 0, 1.15].map((x, i) => <Screen key={i} tex={s[i].tex} position={[x, 1.6, -0.25]} rotation={[-0.1, 0, 0]} size={[1.05, 0.66]} glow={alarm > 0.5 ? '#ff5040' : '#57ffa8'} glowK={0.12} />)}
    </group>
  );
};

/** TV com noticiário (manchete, faixa URGENTE, letreiro correndo e imagem do céu) */
export function drawNews(g: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const sky = g.createLinearGradient(0, 0, 0, h * 0.75);
  sky.addColorStop(0, '#3a0d08'); sky.addColorStop(0.6, '#ff6a1a'); sky.addColorStop(1, '#ffc060');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#1a120e'; g.fillRect(0, h * 0.62, w, h);
  // cogumelo ao longe
  g.fillStyle = '#5a3a2a';
  g.fillRect(w * 0.62, h * 0.32, w * 0.04, h * 0.3);
  g.beginPath(); g.ellipse(w * 0.64, h * 0.3, w * 0.12, h * 0.09, 0, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,220,150,.5)'; g.beginPath(); g.ellipse(w * 0.64, h * 0.36, w * 0.09, h * 0.03, 0, 0, 7); g.fill();
  // faixa
  g.fillStyle = '#d4141c'; g.fillRect(0, h * 0.66, w * 0.34, h * 0.1);
  g.fillStyle = '#fff'; g.font = `bold ${h * 0.07}px Anton, Inter, sans-serif`; g.fillText('URGENTE', w * 0.03, h * 0.735);
  g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(0, h * 0.76, w, h * 0.13);
  g.fillStyle = '#111'; g.font = `bold ${h * 0.085}px Anton, Inter, sans-serif`; g.fillText('O CÉU ESTÁ PEGANDO FOGO?', w * 0.03, h * 0.855);
  g.fillStyle = '#0b1a3a'; g.fillRect(0, h * 0.89, w, h * 0.11);
  g.fillStyle = '#fff'; g.font = `${h * 0.055}px 'JetBrains Mono', monospace`;
  const msg = 'AO VIVO • CIENTISTAS INVESTIGAM REAÇÃO NA ATMOSFERA • GOVERNOS EM ALERTA • POPULAÇÃO OLHA PARA O CÉU • ';
  const off = (t * 160) % (msg.length * h * 0.033);
  g.fillText(msg + msg, w * 0.02 - off, h * 0.965);
  g.fillStyle = Math.sin(t * 6) > 0 ? '#ff2a2a' : '#7a0000'; g.beginPath(); g.arc(w * 0.94, h * 0.07, h * 0.025, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = `bold ${h * 0.045}px Inter, sans-serif`; g.fillText('AO VIVO', w * 0.8, h * 0.085);
}

/** quadro-negro: linhas de texto escritas aos poucos (k = 0..1 de cada linha) */
export function drawChalk(g: CanvasRenderingContext2D, w: number, h: number, lines: { s: string; k: number; size?: number; x?: number; y: number; col?: string }[], extra?: (g: CanvasRenderingContext2D) => void) {
  g.fillStyle = '#1f3a2c'; g.fillRect(0, 0, w, h);
  const R = rng(3);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.02 + R() * 0.04})`; g.fillRect(R() * w, R() * h, 20 + R() * 120, 2 + R() * 6); }
  g.textBaseline = 'middle';
  for (const L of lines) {
    const n = Math.floor(L.s.length * clamp01(L.k));
    if (!n) continue;
    g.font = `${L.size ?? 64}px 'JetBrains Mono', monospace`;
    g.fillStyle = L.col ?? 'rgba(245,245,235,.92)';
    g.shadowColor = 'rgba(255,255,255,.4)'; g.shadowBlur = 4;
    g.fillText(L.s.slice(0, n), L.x ?? 40, L.y);
    g.shadowBlur = 0;
  }
  extra?.(g);
}

/** página do relatório LA-602 (com carimbo opcional) */
export function drawReport(g: CanvasRenderingContext2D, w: number, h: number, stamp: number) {
  g.fillStyle = '#efe6cf'; g.fillRect(0, 0, w, h);
  const R = rng(8);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(120,90,40,${R() * 0.06})`; g.fillRect(R() * w, R() * h, 2 + R() * 10, 2 + R() * 10); }
  g.fillStyle = '#222'; g.textAlign = 'center';
  g.font = `bold ${w * 0.075}px 'JetBrains Mono', monospace`; g.fillText('LA-602', w / 2, h * 0.12);
  g.font = `bold ${w * 0.05}px 'JetBrains Mono', monospace`;
  g.fillText('IGNITION OF THE', w / 2, h * 0.23); g.fillText('ATMOSPHERE WITH', w / 2, h * 0.28); g.fillText('NUCLEAR BOMBS', w / 2, h * 0.33);
  g.font = `${w * 0.034}px 'JetBrains Mono', monospace`;
  g.fillText('E. J. Konopinski · C. Marvin · E. Teller', w / 2, h * 0.41);
  g.fillText('Los Alamos · 1946', w / 2, h * 0.45);
  g.textAlign = 'left';
  for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(40,40,40,.45)'; g.fillRect(w * 0.1, h * (0.53 + i * 0.026), w * (0.5 + R() * 0.3), h * 0.008); }
  if (stamp > 0) {
    const k = stamp < 1 ? 1 + (1 - stamp) * 1.2 : 1;
    g.save(); g.translate(w * 0.52, h * 0.7); g.rotate(-0.22); g.scale(k, k);
    g.globalAlpha = Math.min(1, stamp * 1.4) * 0.88;
    g.strokeStyle = '#c4161c'; g.lineWidth = w * 0.012; g.strokeRect(-w * 0.36, -h * 0.06, w * 0.72, h * 0.12);
    g.fillStyle = '#c4161c'; g.font = `bold ${w * 0.1}px Anton, Inter, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('DESCARTADO', 0, h * 0.004);
    g.restore(); g.globalAlpha = 1; g.textBaseline = 'alphabetic';
  }
}

// ---------------- porta de abrigo ----------------
export const BunkerDoor: React.FC<{ open: number; glow?: number }> = ({ open, glow = 1 }) => {
  const con = std('#7d7d78', 0.95), steel = std('#4e555c', 0.45, 0.7);
  return (
    <group>
      <mesh position={[0, 3, 0]} material={con}><boxGeometry args={[14, 8, 0.8]} /></mesh>
      {/* abertura iluminada de fora */}
      <mesh position={[0, 2.2, -0.45]} material={flat('#ff7a2a')}><circleGeometry args={[1.8, 40]} /></mesh>
      <Glow position={[0, 2.2, 0.2]} size={9 * open + 2} color="#ff7a2a" opacity={0.6 * glow * open} fall={4} />
      <group position={[-1.95, 2.2, 0.5]} rotation={[0, -open * 1.5, 0]}>
        <mesh position={[1.95, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={steel}><cylinderGeometry args={[1.95, 1.95, 0.5, 40]} /></mesh>
        <mesh position={[1.95, 0, 0.3]} rotation={[0, 0, 0]} material={std('#a33', 0.6, 0.3)}><torusGeometry args={[0.6, 0.07, 8, 24]} /></mesh>
        {[0, 1, 2].map((k) => <mesh key={k} position={[1.95, 0, 0.32]} rotation={[0, 0, (k * Math.PI) / 3]} material={std('#a33', 0.6, 0.3)}><boxGeometry args={[1.2, 0.08, 0.06]} /></mesh>)}
      </group>
      <mesh position={[0, -0.95, 4]} rotation={[-Math.PI / 2, 0, 0]} material={std('#4a4a46', 0.95)}><planeGeometry args={[14, 10]} /></mesh>
    </group>
  );
};

// ---------------- barracões de Los Alamos (sépia) ----------------
export const Barracks: React.FC<{ seed?: number }> = ({ seed = 2 }) => {
  const R = rng(seed);
  const b = Array.from({ length: 14 }, (_, i) => ({ x: (i % 5) * 16 - 32 + (R() - 0.5) * 4, z: -Math.floor(i / 5) * 20 - 10, r: R() < 0.5 ? 0 : Math.PI / 2, l: 10 + R() * 6 }));
  return (
    <group>
      {b.map((k, i) => (
        <group key={i} position={[k.x, 0, k.z]} rotation={[0, k.r, 0]}>
          <mesh position={[0, 1.6, 0]} material={std('#8c6f52', 0.9)}><boxGeometry args={[k.l, 3.2, 5]} /></mesh>
          <mesh position={[0, 3.6, 0]} rotation={[0, 0, Math.PI / 4]} scale={[1, 1, 1]} material={std('#5a4636', 0.9)}><boxGeometry args={[2.2, 2.2, 5.2]} /></mesh>
          {Array.from({ length: 4 }, (_, j) => <mesh key={j} position={[-k.l / 2 + 1.5 + j * (k.l - 3) / 3, 1.8, 2.51]} material={flat('#e8d9a8')}><planeGeometry args={[0.9, 0.9]} /></mesh>)}
        </group>
      ))}
      {/* caixa d'água */}
      <group position={[24, 0, -46]}>
        {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz], i) => <mesh key={i} position={[sx * 1.6, 4, sz * 1.6]} material={std('#5a4636')}><boxGeometry args={[0.25, 8, 0.25]} /></mesh>)}
        <mesh position={[0, 9.5, 0]} material={std('#7a6248', 0.9)}><cylinderGeometry args={[2.6, 2.6, 3.5, 20]} /></mesh>
        <mesh position={[0, 11.8, 0]} material={std('#5a4636', 0.9)}><coneGeometry args={[2.9, 1.3, 20]} /></mesh>
      </group>
    </group>
  );
};

/** chão queimado com rachaduras incandescentes */
let _crack: THREE.Texture | null = null;
const crackTex = () => (_crack ??= staticTex(512, 512, (g) => {
  const R = rng(17);
  g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#fff'; g.lineCap = 'round';
  for (let i = 0; i < 60; i++) {
    let x = R() * 512, y = R() * 512, a = R() * 7;
    g.lineWidth = 1 + R() * 3;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 12; k++) { a += (R() - 0.5) * 1.2; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); }
    g.stroke();
  }
}, [14, 14]));
export const Scorched: React.FC<{ glow: number; t: number }> = ({ glow, t }) => {
  const m = useMemo(() => new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), []);
  m.color.setRGB(1.6 * glow * (0.85 + 0.15 * Math.sin(t * 3)), 0.45 * glow, 0.08 * glow);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={std('#2a2522', 0.95)}><planeGeometry args={[2000, 2000]} /></mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]} material={m}><planeGeometry args={[2000, 2000]} /></mesh>
    </group>
  );
};

/** fumaça escura subindo (partículas; usar com Particles e opacidade baixa) */
export function makeSmoke(n = 700, seed = 5, w = 200) {
  const R = rng(seed);
  const p0 = new Float32Array(n * 3), ph = new Float32Array(n);
  for (let i = 0; i < n; i++) { p0.set([(R() - 0.5) * w, 0, -R() * w], i * 3); ph[i] = R(); }
  return { n, p0, ph, data: { position: new Float32Array(n * 3), color: new Float32Array(n * 3), size: new Float32Array(n) } as ParticleData };
}
export function smokeAt(s: ReturnType<typeof makeSmoke>, t: number, col: [number, number, number] = [0.9, 0.35, 0.1], k = 1) {
  for (let i = 0; i < s.n; i++) {
    const u = (s.ph[i] + t * 0.08) % 1;
    s.data.position.set([s.p0[i * 3] + Math.sin(u * 5 + i) * 4, u * 60, s.p0[i * 3 + 2]], i * 3);
    const b = Math.sin(u * Math.PI) * 0.07 * k;
    s.data.color.set([col[0] * b, col[1] * b, col[2] * b], i * 3);
    s.data.size[i] = 6 + u * 22;
  }
  return s.data;
}
