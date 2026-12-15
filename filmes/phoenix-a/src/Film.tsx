import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import '@fontsource/anton/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/jetbrains-mono/500.css';
import { Scenes, shotAt } from './three/Scenes';
import { Post } from './three/Post';
import { Overlay } from './ui/Overlay';
import { FPS, B, W, VO_END, TAIL, clamp01 } from './timeline';

// 3D renderizado em meia resolução (bem mais rápido) e ampliado; textos ficam nítidos.
const DPR = 0.5;

export const Film: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / FPS;
  const [handle] = useState(() => delayRender('fontes'));
  useEffect(() => { document.fonts.ready.then(() => continueRender(handle)); }, [handle]);

  // clarões nos momentos de impacto
  const flashes = [W('nome', 'phoenix'), W('onde', 'aglomerado'), B('sgr'), B('jatos'), B('detalhe'), B('final')];
  const flash = Math.max(0, ...flashes.map((f) => (t >= f ? Math.exp(-(t - f) * 6) : 0))) * 0.55;
  const fadeIn = clamp01(t / 0.6);
  const fadeOut = clamp01((VO_END + TAIL - t) / 1.2);
  const shot = shotAt(t);
  const isBH = shot.id.startsWith('bh');
  const bloom = isBH ? 0.38 : 0.9;

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <ThreeCanvas width={width} height={height} dpr={DPR} gl={{ antialias: false, powerPreference: 'high-performance' }}>
        <Scenes t={t} />
        <Post t={t} bloom={bloom} threshold={isBH ? 0.88 : 0.8} radius={isBH ? 0.35 : 0.5} fade={fadeIn * fadeOut} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: '#fff', opacity: flash, mixBlendMode: 'screen' }} />
      <Overlay t={t} />
    </AbsoluteFill>
  );
};
