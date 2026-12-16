// Pós-processamento (bloom + tone mapping + vinheta + grão) com o EffectComposer do three.js.
// Renderiza no useFrame com prioridade 1, o que substitui a renderização padrão do R3F.
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const FinishShader = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uVig: { value: 0.75 }, uGrain: { value: 0.045 }, uFade: { value: 1 }, uAberr: { value: 0.0015 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uVig, uGrain, uFade, uAberr; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + uTime * 37.0) * 43758.5453); }
    void main(){
      vec2 d = vUv - 0.5;
      vec2 o = d * uAberr * 2.0;
      vec3 c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b);
      float v = smoothstep(0.85, 0.2, length(d * vec2(1.0, 0.72)));
      c *= mix(1.0, v, uVig);
      c += (h(vUv * 1000.0) - 0.5) * uGrain;
      gl_FragColor = vec4(c * uFade, 1.0);
    }`,
};

export type PostProps = { t: number; bloom?: number; threshold?: number; radius?: number; exposure?: number; fade?: number; aberr?: number };

export const Post: React.FC<PostProps> = ({ t, bloom = 0.8, threshold = 0.75, radius = 0.55, exposure = 1, fade = 1, aberr = 0.0015 }) => {
  const { gl, scene, camera, size } = useThree();
  const { composer, bloomPass, finish } = useMemo(() => {
    const composer = new EffectComposer(gl);
    composer.addPass(new RenderPass(scene, camera));
    const bloomPass = new UnrealBloomPass(new THREE.Vector2(size.width, size.height), bloom, radius, threshold);
    composer.addPass(bloomPass);
    composer.addPass(new OutputPass());
    const finish = new ShaderPass(FinishShader);
    composer.addPass(finish);
    return { composer, bloomPass, finish };
  }, [gl, scene, camera]);
  useEffect(() => { composer.setSize(size.width, size.height); composer.setPixelRatio(1); }, [composer, size]);
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = exposure;
  bloomPass.strength = bloom; bloomPass.threshold = threshold; bloomPass.radius = radius;
  finish.uniforms.uTime.value = t; finish.uniforms.uFade.value = fade; finish.uniforms.uAberr.value = aberr;
  useFrame(() => { composer.render(); }, 1);
  return null;
};
