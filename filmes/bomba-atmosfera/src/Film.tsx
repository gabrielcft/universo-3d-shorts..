import React, { useEffect, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import '@fontsource/anton/400.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/jetbrains-mono/500.css';
import { Scenes, shotAt, HITS, DAY, SEPIA, SPACE, MONTAGE_STEP } from './three/Scenes';
import { Post } from './three/Post';
import { Overlay } from './ui/Overlay';
import { FPS, VO_END, TAIL, clamp01 } from './timeline';

// 3D renderizado em meia resolução (bem mais rápido) e ampliado; textos ficam nítidos.
const DPR = 0.5;

export const Film: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / FPS;
  const [handle] = useState(() => delayRender('fontes'));
  useEffect(() => { document.fonts.ready.then(() => continueRender(handle)); }, [handle]);

  // clarões nos momentos de impacto
  const flash = Math.max(0, ...HITS().map((f) => (t >= f ? Math.exp(-(t - f) * 6) : 0))) * 0.55;
  const fadeIn = clamp01(t / 0.4);
  const fadeOut = clamp01((VO_END + TAIL - t) / 1.2);
  const shot = shotAt(t);
  // transição em cada corte: entra com zoom + desfoque rápido + clarão leve
  const sinceCut = shot.id === 'montage' ? Math.min(shot.local, shot.local % MONTAGE_STEP) : shot.local;
  const tr = Math.exp(-sinceCut * 9);
  const zoom = 1 + 0.12 * tr;
  const blur = 7 * tr;
  const cutFlash = 0.22 * Math.exp(-sinceCut * 14);
  const day = DAY.includes(shot.id);
  const isStar = SPACE.includes(shot.id);
  const sepia = SEPIA.includes(shot.id);
  const bloom = day ? 0.3 : isStar ? 0.45 : 0.55;
  // flashback (1942–1946): sépia + leve tremulação de projetor
  const flick = sepia ? 0.94 + 0.06 * Math.sin(t * 37) * Math.sin(t * 13) : 1;
  const filters = [blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : '', sepia ? `sepia(0.9) contrast(1.12) brightness(${flick.toFixed(3)}) saturate(0.85)` : ''].filter(Boolean).join(' ');

  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, filter: filters || undefined }}>
      <ThreeCanvas width={width} height={height} dpr={DPR} gl={{ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true }}>
        <Scenes t={t} />
        <Post t={t} bloom={bloom} threshold={day ? 0.95 : isStar ? 0.86 : 0.8} radius={isStar ? 0.4 : 0.55} fade={fadeIn * fadeOut} />
      </ThreeCanvas>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: '#fff', opacity: Math.min(0.8, flash + cutFlash), mixBlendMode: 'screen' }} />
      <Overlay t={t} />
    </AbsoluteFill>
  );
};
