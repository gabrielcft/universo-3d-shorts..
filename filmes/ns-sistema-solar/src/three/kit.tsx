// Peças 3D reutilizáveis: câmera, partículas (estrelas/galáxias), brilhos, cascas e feixes.
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useThree } from '@react-three/fiber';

export type V3 = [number, number, number];

/** Define a câmera do quadro atual. */
export const Cam: React.FC<{ pos: V3; target: V3; fov?: number; roll?: number; near?: number; far?: number }> = ({ pos, target, fov = 50, roll = 0, near = 0.1, far = 50000 }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.position.set(...pos);
  camera.up.set(Math.sin(roll), Math.cos(roll), 0);
  camera.lookAt(...target);
  camera.fov = fov; camera.near = near; camera.far = far;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return null;
};

export type ParticleData = {
  position: Float32Array; color: Float32Array; size: Float32Array;
  born?: Float32Array; kind?: Float32Array; angle?: Float32Array; ell?: Float32Array; phase?: Float32Array;
};

const pVertex = /* glsl */ `
  attribute vec3 aColor; attribute float aSize, aBorn, aKind, aAngle, aEll, aPhase;
  uniform float uTime, uScale, uMaxPx, uTwinkle;
  varying vec3 vColor; varying float vKind, vAngle, vEll, vA;
  void main(){
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float pop = smoothstep(aBorn, aBorn + 0.35, uTime);
    float boost = 1.0 + 1.6 * exp(-max(0.0, uTime - aBorn) * 5.0) * step(aBorn, uTime) * step(0.001, aBorn);
    float tw = 1.0 + uTwinkle * 0.35 * sin(uTime * (2.0 + aPhase * 3.0) + aPhase * 50.0);
    gl_PointSize = clamp(aSize * uScale / max(0.001, -mv.z) * pop * boost, 0.0, uMaxPx);
    vColor = aColor * tw * boost; vKind = aKind; vAngle = aAngle; vEll = aEll; vA = pop;
  }`;
const pFragment = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor; varying float vKind, vAngle, vEll, vA;
  void main(){
    vec2 p = gl_PointCoord - 0.5;
    float c = cos(vAngle), s = sin(vAngle);
    p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    p.y /= max(0.08, vEll);
    float d2 = dot(p, p) * 4.0;
    float a;
    if (vKind > 0.5) a = exp(-d2 * 5.0) + 0.35 * exp(-d2 * 1.6);   // galáxia: núcleo + halo
    else a = exp(-d2 * 9.0) + 0.12 * exp(-d2 * 2.2);               // estrela
    if (a < 0.004) discard;
    gl_FragColor = vec4(vColor * a * uOpacity * vA, 1.0);
  }`;

/** Nuvem de pontos com tamanho em unidades do mundo (galáxias, estrelas, poeira). */
export const Particles: React.FC<{ data: ParticleData; t: number; opacity?: number; twinkle?: number; position?: V3; rotation?: V3; scale?: number; maxPx?: number; dynamic?: boolean }> = ({ data, t, opacity = 1, twinkle = 0, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, maxPx = 900, dynamic = false }) => {
  const { size, camera } = useThree();
  const { geo, mat } = useMemo(() => {
    const n = data.position.length / 3;
    const geo = new THREE.BufferGeometry();
    const z = (k = 0) => new Float32Array(n).fill(k);
    geo.setAttribute('position', new THREE.BufferAttribute(data.position, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(data.color, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(data.size, 1));
    geo.setAttribute('aBorn', new THREE.BufferAttribute(data.born || z(0), 1));
    geo.setAttribute('aKind', new THREE.BufferAttribute(data.kind || z(0), 1));
    geo.setAttribute('aAngle', new THREE.BufferAttribute(data.angle || z(0), 1));
    geo.setAttribute('aEll', new THREE.BufferAttribute(data.ell || z(1), 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(data.phase || z(0), 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uScale: { value: 1 }, uOpacity: { value: 1 }, uMaxPx: { value: 900 }, uTwinkle: { value: 0 } },
      vertexShader: pVertex, fragmentShader: pFragment,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    return { geo, mat };
  }, [data]);
  useEffect(() => () => { geo.dispose(); mat.dispose(); }, [geo, mat]);
  if (dynamic) for (const k of ['position', 'aColor', 'aSize']) (geo.getAttribute(k) as THREE.BufferAttribute).needsUpdate = true;
  const cam = camera as THREE.PerspectiveCamera;
  mat.uniforms.uTime.value = t;
  mat.uniforms.uScale.value = (size.height / 2 / Math.tan((cam.fov * Math.PI) / 360)) * scale;
  mat.uniforms.uOpacity.value = opacity;
  mat.uniforms.uMaxPx.value = maxPx;
  mat.uniforms.uTwinkle.value = twinkle;
  return <points geometry={geo} material={mat} position={position} rotation={rotation} scale={scale} frustumCulled={false} />;
};

const glowFrag = /* glsl */ `
  uniform vec3 uColor; uniform float uOpacity, uFall; varying vec2 vUv;
  void main(){
    float d = length(vUv - 0.5) * 2.0;
    float a = exp(-d * d * uFall) * smoothstep(1.0, 0.7, d);
    gl_FragColor = vec4(uColor * a * uOpacity, 1.0);
  }`;

/** Brilho radial sempre de frente para a câmera. */
export const Glow: React.FC<{ position?: V3; size: number; color: string; opacity?: number; fall?: number; stretch?: [number, number] }> = ({ position = [0, 0, 0], size, color, opacity = 1, fall = 4, stretch = [1, 1] }) => {
  const camera = useThree((s) => s.camera);
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 1 }, uFall: { value: 4 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: glowFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);
  mat.uniforms.uColor.value.set(color);
  mat.uniforms.uOpacity.value = opacity;
  mat.uniforms.uFall.value = fall;
  return (
    <mesh position={position} quaternion={camera.quaternion.clone()} scale={[size * stretch[0], size * stretch[1], 1]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

/** Casca com brilho de borda (bolhas de gás, horizonte de eventos estilizado). */
export const Shell: React.FC<{ position?: V3; radius: number; color: string; opacity?: number; power?: number; scale?: V3 }> = ({ position = [0, 0, 0], radius, color, opacity = 1, power = 2.5, scale = [1, 1, 1] }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 1 }, uPow: { value: 2.5 } },
    vertexShader: `varying vec3 vN, vV; void main(){ vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity, uPow; varying vec3 vN, vV;
      void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow); gl_FragColor = vec4(uColor * f * uOpacity, 1.0); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);
  mat.uniforms.uColor.value.set(color);
  mat.uniforms.uOpacity.value = opacity;
  mat.uniforms.uPow.value = power;
  return (
    <mesh position={position} scale={[radius * scale[0], radius * scale[1], radius * scale[2]]} frustumCulled={false}>
      <sphereGeometry args={[1, 48, 24]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
};

/** Feixe (jato) ao longo de +Y e -Y, com núcleo brilhante e pulsos subindo. */
export const Jet: React.FC<{ t: number; length: number; width: number; color?: string; opacity?: number; position?: V3; rotation?: V3 }> = ({ t, length, width, color = '#8fc7ff', opacity = 1, position = [0, 0, 0], rotation = [0, 0, 0] }) => {
  const mat = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uOpacity: { value: 1 }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN, vV; void main(){ vUv = uv; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity, uTime; varying vec2 vUv; varying vec3 vN, vV;
      void main(){
        float along = vUv.y;
        float core = pow(abs(dot(normalize(vN), normalize(vV))), 2.2);
        float pulse = 0.65 + 0.35 * sin(along * 40.0 - uTime * 14.0);
        float fade = smoothstep(0.0, 0.08, along) * pow(1.0 - along, 1.2);
        gl_FragColor = vec4(uColor * core * pulse * fade * uOpacity * 1.6, 1.0);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  }), []);
  mat.uniforms.uColor.value.set(color);
  mat.uniforms.uOpacity.value = opacity;
  mat.uniforms.uTime.value = t;
  const geo = useMemo(() => {
    const g = new THREE.CylinderGeometry(width * 1.6, width * 0.25, length, 32, 1, true);
    g.translate(0, length / 2, 0);
    return g;
  }, [length, width]);
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={geo} material={mat} frustumCulled={false} />
      <mesh geometry={geo} material={mat} rotation={[Math.PI, 0, 0]} frustumCulled={false} />
    </group>
  );
};
