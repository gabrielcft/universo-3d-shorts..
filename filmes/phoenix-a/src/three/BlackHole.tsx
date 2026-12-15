// Buraco negro com lente gravitacional por traçado de raios (métrica de Schwarzschild).
// Unidades: raio de Schwarzschild = 1. Disco de acreção entre 2,6 e 14.
// O raio de luz é integrado passo a passo com a aceleração  a = -1,5·h²·r/|r|⁵,
// que reproduz a sombra, o anel de fótons e a imagem do disco "por cima" do horizonte.
import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const fragment = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform vec2 uRes;
  uniform float uTime, uTanHalf, uDisk, uJets, uExposure, uSky, uTilt, uSpin;
  uniform vec3 uCamPos, uRight, uUp, uFwd;

  float hash13(vec3 p){ p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float noise3(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y), f.z);
  }

  // céu de fundo (é ele que aparece distorcido pela lente)
  vec3 sky(vec3 d){
    vec3 col = vec3(0.0);
    for (int k = 0; k < 2; k++) {
      float sc = k == 0 ? 70.0 : 180.0;
      vec3 p = d * sc; vec3 c = floor(p); float h = hash13(c);
      if (h > 0.982) {
        vec3 sp = c + 0.5 + (vec3(hash13(c + 1.7), hash13(c + 2.3), hash13(c + 3.1)) - 0.5) * 0.6;
        float b = smoothstep(0.32, 0.0, length(p - sp)) * (h - 0.982) / 0.018;
        vec3 tint = mix(vec3(1.0, 0.82, 0.66), vec3(0.68, 0.8, 1.0), hash13(c + 5.0));
        col += tint * b * (k == 0 ? 2.2 : 1.1);
      }
    }
    float n = noise3(d * 2.6 + 7.0) * 0.6 + noise3(d * 6.0 + 2.0) * 0.4;
    float band = exp(-pow(d.y * 2.6 + 0.35 * sin(d.x * 2.0 + d.z), 2.0));
    col += (vec3(0.22, 0.09, 0.32) * n * n * 1.1 + vec3(0.08, 0.13, 0.3) * band * n * 1.3) * uSky;
    return col;
  }

  vec3 diskEmission(vec3 hit, vec3 vel, out float op){
    float r = length(hit.xz);
    float x = (r - 2.6) / (14.0 - 2.6);
    if (x < 0.0 || x > 1.0) { op = 0.0; return vec3(0.0); }
    float ang = atan(hit.z, hit.x);
    float a2 = ang + uTime * uSpin / pow(r, 1.5);
    float n = noise3(vec3(cos(a2) * r * 0.9, sin(a2) * r * 0.9, r * 1.6)) * 0.6
            + noise3(vec3(cos(a2) * r * 2.6, sin(a2) * r * 2.6, r * 4.0)) * 0.4;
    float temp = pow(1.0 - x, 1.7);
    vec3 c = mix(vec3(1.0, 0.28, 0.06), vec3(1.0, 0.72, 0.38), smoothstep(0.08, 0.55, temp));
    c = mix(c, vec3(0.9, 0.94, 1.0), smoothstep(0.62, 1.0, temp));
    vec3 v = vec3(-sin(ang), 0.0, cos(ang)) * sqrt(0.5 / r);
    float dop = clamp(1.0 + 1.6 * dot(v, -vel), 0.35, 1.9);
    op = clamp(0.95 * smoothstep(0.0, 0.05, x) * smoothstep(1.0, 0.5, x) * (0.5 + 0.7 * n), 0.0, 1.0);
    return c * (0.12 + 1.5 * temp) * (0.45 + 0.9 * n) * pow(dop, 2.4);
  }

  void main(){
    vec2 uv = vUv * 2.0 - 1.0; uv.x *= uRes.x / uRes.y;
    vec3 dir = normalize(uFwd + (uRight * uv.x + uUp * uv.y) * uTanHalf);
    float ct = cos(uTilt), st = sin(uTilt);
    vec3 pos = vec3(uCamPos.x, ct * uCamPos.y - st * uCamPos.z, st * uCamPos.y + ct * uCamPos.z);
    vec3 vel = vec3(dir.x, ct * dir.y - st * dir.z, st * dir.y + ct * dir.z);
    vec3 hc = cross(pos, vel); float h2 = dot(hc, hc);
    vec3 col = vec3(0.0); float trans = 1.0;
    for (int i = 0; i < 150; i++) {
      float r = length(pos);
      float dt = clamp(0.085 * r, 0.03, 3.0);
      vec3 acc = -1.5 * h2 * pos / pow(r, 5.0);
      vec3 npos = pos + vel * dt;
      if (uJets > 0.0) {
        float rho = length(npos.xz), along = abs(npos.y);
        float w = 0.32 + along * 0.07;
        float j = exp(-rho * rho / (w * w)) * exp(-along * 0.035) * smoothstep(1.2, 3.5, along);
        float flick = 0.65 + 0.35 * noise3(vec3(rho * 2.0, along * 0.6 - uTime * 7.0, 0.0));
        col += trans * vec3(0.5, 0.7, 1.0) * j * dt * 0.42 * uJets * flick;
      }
      if (pos.y * npos.y < 0.0 && uDisk > 0.0) {
        vec3 hit = mix(pos, npos, pos.y / (pos.y - npos.y));
        float op; vec3 dc = diskEmission(hit, vel, op);
        col += trans * dc * op * uDisk; trans *= 1.0 - op * min(1.0, uDisk);
      }
      pos = npos; vel = normalize(vel + acc * dt);
      if (dot(pos, pos) < 1.0) { trans = 0.0; break; }
      if (r > 90.0 && dot(pos, vel) > 0.0) break;
      if (trans < 0.01) break;
    }
    col += trans * sky(vel);
    gl_FragColor = vec4(col * uExposure, 1.0);
  }
`;

export type BHProps = {
  t: number;
  cam: [number, number, number];
  target?: [number, number, number];
  fov?: number;
  disk?: number;
  jets?: number;
  exposure?: number;
  sky?: number;
  tilt?: number;
  roll?: number;
  spin?: number;
};

export const BlackHole: React.FC<BHProps> = ({ t, cam, target = [0, 0, 0], fov = 50, disk = 1, jets = 0, exposure = 1, sky = 1, tilt = 0, roll = 0, spin = 2.5 }) => {
  const size = useThree((s) => s.size);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uRes: { value: new THREE.Vector2(1080, 1920) }, uTime: { value: 0 }, uTanHalf: { value: 0.46 },
      uDisk: { value: 1 }, uJets: { value: 0 }, uExposure: { value: 1 }, uSky: { value: 1 }, uTilt: { value: 0 }, uSpin: { value: 2.5 },
      uCamPos: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3() },
    },
    vertexShader: vertex, fragmentShader: fragment, depthWrite: false, depthTest: false,
  }), []);
  const cp = new THREE.Vector3(...cam);
  const f = new THREE.Vector3(...target).sub(cp).normalize();
  let r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize();
  let u = new THREE.Vector3().crossVectors(r, f);
  if (roll) { const q = new THREE.Quaternion().setFromAxisAngle(f, roll); r.applyQuaternion(q); u.applyQuaternion(q); }
  const U = mat.uniforms;
  U.uRes.value.set(size.width, size.height);
  U.uTime.value = t; U.uTanHalf.value = Math.tan((fov * Math.PI) / 360);
  U.uDisk.value = disk; U.uJets.value = jets; U.uExposure.value = exposure; U.uSky.value = sky; U.uTilt.value = tilt; U.uSpin.value = spin;
  U.uCamPos.value.copy(cp); U.uRight.value.copy(r); U.uUp.value.copy(u); U.uFwd.value.copy(f);
  return (
    <mesh frustumCulled={false} renderOrder={-10}>
      <planeGeometry args={[2, 2]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};
