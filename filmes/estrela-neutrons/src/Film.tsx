import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import '@fontsource/anton/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/jetbrains-mono/500.css';
import { Scenes, shotAt, BOOM } from './three/Scenes';
import { Post } from './three/Post';
import { Overlay } from './ui/Overlay';
import { FPS, B, E, W, VO_END, TAIL, clamp01 } from './timeline';

// 3D renderizado em meia resolução (bem mais rápido) e ampliado; textos ficam nítidos.
const DPR = 0.5;

export const Film: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / FPS;
  const [handle] = useState(() => delayRender('fontes'));
  useEffect(() => { document.fonts.ready.then(() => continueRender(handle)); }, [handle]);

  // clarões nos momentos de impacto
  const flashes = [W('precisar', 'explosão'), E('desaba'), BOOM(), B('resultado'), B('pulsar')];
  const flash = Math.max(0, ...flashes.map((f) => (t >= f ? Math.exp(-(t - f) * 6) : 0))) * 0.55;
  const fadeIn = clamp01(t / 0.6);
  const fadeOut = clamp01((VO_END + TAIL - t) / 1.2);
  const shot = shotAt(t);
  // planos com a estrela gigante (superfície clara) pedem menos bloom
  const isStar = ['star-intro', 'star-orbit', 'star-ingred', 'star-timelapse', 'gravity', 'star-cut', 'far', 'cook', 'iron', 'collapse'].includes(shot.id);
  const bloom = isStar ? 0.4 : 0.55;

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <ThreeCanvas width={width} height={height} dpr={DPR} gl={{ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }}>
        <Scenes t={t} />
        <Post t={t} bloom={bloom} threshold={isStar ? 0.86 : 0.8} radius={isStar ? 0.4 : 0.55} fade={fadeIn * fadeOut} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: '#fff', opacity: flash, mixBlendMode: 'screen' }} />
      <Overlay t={t} />
    </AbsoluteFill>
  );
};
