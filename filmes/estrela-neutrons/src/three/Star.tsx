// Estrela gigante por traçado de raios num quadro de tela cheia.
// - superfície com granulação animada, escurecimento de borda e coroa
// - corte em cunha (como uma fatia de bolo) mostrando as camadas de fusão: H, He, C, O, Ne, Si, Fe
// - núcleo de ferro que cresce, pisca em alerta e colapsa
// Escreve profundidade, então objetos 3D comuns (malhas, partículas) se misturam certo com a estrela.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';

/** raio externo de cada camada (fração do raio da estrela), de fora para dentro */
export const LAYERS: { el: string; name: string; r: number; color: string }[] = [
  { el: 'H', name: 'Hidrogênio', r: 1.0, color: '#ff8a3d' },
  { el: 'He', name: 'Hélio', r: 0.62, color: '#ffd23f' },
  { el: 'C', name: 'Carbono', r: 0.47, color: '#7ee06d' },
  { el: 'O', name: 'Oxigênio', r: 0.36, color: '#3fd6ff' },
  { el: 'Ne', name: 'Neônio', r: 0.27, color: '#5b7dff' },
  { el: 'Si', name: 'Silício', r: 0.19, color: '#c25bff' },
  { el: 'Fe', name: 'Ferro', r: 0.115, color: '#9aa3ad' },
];

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform mat4 uInvProj, uCamWorld, uViewProj;
  uniform vec3 uCamPos;
  uniform float uTime, uR, uCut, uCutAz, uOnion, uFe, uWarn, uCollapse, uSky, uBright, uCorona, uGran, uExposure;
  uniform vec3 uColA, uColB;
  uniform vec3 uLayerCol[7];
  uniform float uLayerR[7];

  float hash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise3(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a * noise3(p); p *= 2.07; a *= 0.5; } return s; }

  vec3 sky(vec3 d){
    vec3 col = vec3(0.0);
    for (int k = 0; k < 2; k++) {
      float sc = k == 0 ? 70.0 : 170.0;
      vec3 p = d * sc; vec3 c = floor(p); float h = hash13(c);
      if (h > 0.982) {
        vec3 sp = c + 0.5 + (vec3(hash13(c + 1.7), hash13(c + 2.3), hash13(c + 3.1)) - 0.5) * 0.6;
        float b = smoothstep(0.32, 0.0, length(p - sp)) * (h - 0.982) / 0.018;
        vec3 tint = mix(vec3(1.0, 0.82, 0.66), vec3(0.68, 0.8, 1.0), hash13(c + 5.0));
        col += tint * b * (k == 0 ? 2.0 : 1.0);
      }
    }
    float neb = fbm(d * 2.2 + 4.0);
    col += vec3(0.16, 0.06, 0.22) * smoothstep(0.45, 0.85, neb) * 0.6 + vec3(0.03, 0.06, 0.14) * neb * 0.5;
    return col * uSky;
  }

  // raio da fronteira i (com a "cebola" crescendo e o colapso puxando para dentro)
  float layerR(int i){
    float r = uLayerR[i];
    if (i == 0) return r;
    float grow = clamp(uOnion * 6.0 - float(i - 1), 0.0, 1.0); // camadas aparecem de fora para dentro
    r *= grow;
    if (i == 6) r = uLayerR[6] * uFe;                           // núcleo de ferro controlado à parte
    float k = uCollapse;
    return r * (1.0 - k * (i == 6 ? 1.0 : 0.55 * (1.0 - float(i) / 8.0)));
  }

  vec3 interior(vec3 p){
    float r = length(p) / uR;
    int idx = 0;
    for (int i = 1; i < 7; i++) if (r < layerR(i)) idx = i;
    vec3 c = uLayerCol[0];
    for (int i = 0; i < 7; i++) if (i == idx) c = uLayerCol[i];
    float heat = 0.55 + 0.75 * (1.0 - r);
    float tex = 0.75 + 0.5 * fbm(p / uR * 9.0 + vec3(0.0, uTime * 0.4, 0.0));
    vec3 col = c * heat * tex;
    // linhas finas nas fronteiras
    for (int i = 1; i < 7; i++) { float b = layerR(i); if (b > 0.001) col += vec3(1.0) * 0.6 * smoothstep(0.012, 0.0, abs(r - b)); }
    if (idx == 6) {
      float w = 0.5 + 0.5 * sin(uTime * 9.0);
      col = mix(col, vec3(1.0, 0.18, 0.12) * (1.4 + w), uWarn * (0.35 + 0.45 * w));
    }
    return col;
  }

  bool inWedge(vec3 p){
    if (uCut <= 0.001) return false;
    float a = atan(p.z, p.x);
    float d = abs(mod(a - uCutAz + 3.14159265, 6.2831853) - 3.14159265);
    return d < uCut * 0.7854;
  }

  void main(){
    vec2 ndc = vUv * 2.0 - 1.0;
    vec4 v = uInvProj * vec4(ndc, 1.0, 1.0);
    vec3 rd = normalize(mat3(uCamWorld) * normalize(v.xyz / v.w));
    vec3 ro = uCamPos;

    vec3 col = sky(rd);
    float depth = 1.0;

    float b = dot(ro, rd), c = dot(ro, ro) - uR * uR, h = b * b - c;
    // coroa (brilho em volta)
    float dmin = length(ro - rd * b);
    if (b < 0.0) {
      float x = max(0.0, dmin - uR) / uR;
      col += uColA * uCorona * (exp(-x * 7.0) * 0.9 + exp(-x * 1.6) * 0.25) * (h < 0.0 ? 1.0 : 0.0);
    }
    if (h > 0.0) {
      float sq = sqrt(h);
      float t0 = -b - sq;
      float best = 1e9; vec3 hit; int kind = -1;
      if (t0 > 0.0) {
        vec3 p0 = ro + rd * t0;
        if (!inWedge(p0)) { best = t0; kind = 0; }
      }
      if (uCut > 0.001) {
        for (int s = -1; s <= 1; s += 2) {
          float beta = uCutAz + float(s) * uCut * 0.7854;
          vec3 n = vec3(-sin(beta), 0.0, cos(beta));
          float dn = dot(rd, n);
          if (abs(dn) > 1e-5) {
            float tp = -dot(ro, n) / dn;
            vec3 pp = ro + rd * tp;
            if (tp > 0.0 && tp < best && dot(pp, pp) < uR * uR && dot(pp.xz, vec2(cos(beta), sin(beta))) > 0.0) { best = tp; kind = 1; }
          }
        }
      }
      if (kind >= 0) {
        hit = ro + rd * best;
        if (kind == 0) {
          vec3 n = hit / uR;
          float mu = max(0.0, dot(n, -rd));
          vec3 q = n * 3.2;
          float g = fbm(q * 2.4 + vec3(uTime * 0.12 * uGran, 0.0, uTime * 0.05 * uGran));
          float cells = fbm(q * 7.0 - vec3(0.0, uTime * 0.2 * uGran, 0.0));
          float spots = smoothstep(0.62, 0.72, fbm(q * 1.3 + 11.0));
          vec3 base = mix(uColB, uColA, smoothstep(0.25, 0.8, g * 0.7 + cells * 0.5));
          base *= 0.75 + 0.6 * cells;
          base *= 1.0 - spots * 0.55;
          col = base * (0.28 + 0.92 * pow(mu, 0.45)) * uBright;
          col += uColA * pow(1.0 - mu, 3.0) * 0.6 * uBright; // borda mais quente/brilhante (coroa baixa)
        } else {
          col = interior(hit) * uBright;
        }
        vec4 cp = uViewProj * vec4(hit, 1.0);
        depth = clamp(cp.z / cp.w * 0.5 + 0.5, 0.0, 1.0);
      }
    }
    gl_FragColor = vec4(col * uExposure, 1.0);
    gl_FragDepth = depth;
  }
`;

export type StarProps = {
  t: number; R?: number; cut?: number; cutAz?: number; onion?: number; fe?: number; warn?: number; collapse?: number;
  sky?: number; bright?: number; corona?: number; gran?: number; exposure?: number; colA?: string; colB?: string;
};

export const Star: React.FC<StarProps> = ({ t, R = 10, cut = 0, cutAz = 0.8, onion = 1, fe = 1, warn = 0, collapse = 0, sky = 0.25, bright = 0.8, corona = 0.6, gran = 1, exposure = 1, colA = '#ff9a4a', colB = '#d8400f' }) => {
  const camera = useThree((s) => s.camera);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uViewProj: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() },
      uTime: { value: 0 }, uR: { value: 10 }, uCut: { value: 0 }, uCutAz: { value: 0.8 }, uOnion: { value: 1 }, uFe: { value: 1 }, uWarn: { value: 0 }, uCollapse: { value: 0 },
      uSky: { value: 0.25 }, uBright: { value: 1.6 }, uCorona: { value: 1 }, uGran: { value: 1 }, uExposure: { value: 1 },
      uColA: { value: new THREE.Color() }, uColB: { value: new THREE.Color() },
      uLayerCol: { value: LAYERS.map((l) => new THREE.Color(l.color)) }, uLayerR: { value: LAYERS.map((l) => l.r) },
    },
    vertexShader: vertex, fragmentShader: fragment, depthWrite: true, depthTest: true,
  }), []);
  const U = mat.uniforms;
  camera.updateMatrixWorld();
  U.uInvProj.value.copy(camera.projectionMatrixInverse);
  U.uCamWorld.value.copy(camera.matrixWorld);
  U.uViewProj.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  U.uCamPos.value.setFromMatrixPosition(camera.matrixWorld);
  U.uTime.value = t; U.uR.value = R; U.uCut.value = cut; U.uCutAz.value = cutAz; U.uOnion.value = onion; U.uFe.value = fe;
  U.uWarn.value = warn; U.uCollapse.value = collapse; U.uSky.value = sky; U.uBright.value = bright; U.uCorona.value = corona;
  U.uGran.value = gran; U.uExposure.value = exposure;
  U.uColA.value.set(colA); U.uColB.value.set(colB);
  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

/** Só o céu (para cenas sem a estrela): mesma estrela com raio ~0 e sem coroa. */
export const Sky: React.FC<{ t: number; sky?: number }> = ({ t, sky = 0.25 }) => <Star t={t} R={0.0001} corona={0} sky={sky} />;
