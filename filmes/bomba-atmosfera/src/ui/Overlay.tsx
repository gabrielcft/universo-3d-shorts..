// Camada de informações na tela (HTML por cima do 3D): título, contagem regressiva, termômetro,
// composição do ar, contador da reação em cadeia, área atingida, listas, carimbos, barras de energia,
// cartão do teste Trinity, efeito de rebobinar, filme antigo e legendas faladas.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { LINES, B, E, W, VO_END, TAIL, clamp01, ease, phase, window as win, lerp } from '../timeline';
import { DET, TRINITY, SPREAD, shotAt, shotStart, SEPIA } from '../plan';

const C = {
  cyan: '#4fe3ff', blue: '#4f8cff', orange: '#ff7a2f', gold: '#ffc24b', red: '#ff3b3b', green: '#5be38a', white: '#ffffff', dim: 'rgba(255,255,255,.7)',
  glass: 'rgba(10,8,16,.74)', line: 'rgba(255,255,255,.16)', sepia: '#e9d9b0',
};
const MONO = "'JetBrains Mono', monospace";
const HEAD = "'Anton', 'Inter', sans-serif";
const BODY = "'Inter', sans-serif";
const fmt = (n: number, d = 0) => n.toFixed(d).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const Sub: React.FC<{ c: string }> = ({ c }) => <span style={{ fontSize: '0.62em', verticalAlign: '-0.18em' }}>{c}</span>;
const at = (t: number, s: number) => clamp01((t - s) / 0.25);

const Enter: React.FC<{ t: number; a: number; b: number; dy?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ t, a, b, dy = 40, style, children }) => {
  const o = win(t, a, b, 0.25, 0.25);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.5));
  return <div style={{ position: 'absolute', opacity: o, transform: `translateY(${(1 - k) * dy}px)`, ...style }}>{children}</div>;
};
const Panel: React.FC<{ title: React.ReactNode; accent?: string; children: React.ReactNode }> = ({ title, accent = C.orange, children }) => (
  <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderLeft: `8px solid ${accent}`, borderRadius: 22, padding: '22px 30px' }}>
    <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: 4, color: accent, marginBottom: 12 }}>{title}</div>
    {children}
  </div>
);
const Tag: React.FC<{ children: React.ReactNode; color?: string; size?: number; solid?: boolean }> = ({ children, color = C.white, size = 30, solid }) => (
  <div style={{ fontFamily: MONO, fontSize: size, letterSpacing: 3, color: solid ? '#fff' : color, background: solid ? color : C.glass, border: `2px solid ${color}88`, borderRadius: 12, padding: '8px 18px', whiteSpace: 'nowrap' }}>{children}</div>
);
const Center: React.FC<{ t: number; a: number; b: number; top: number; children: React.ReactNode }> = ({ t, a, b, top, children }) => (
  <Enter t={t} a={a} b={b} style={{ top, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>{children}</Enter>
);
/** texto grande com "soco" de escala */
const Big: React.FC<{ t: number; a: number; b: number; top: number; size?: number; color?: string; children: React.ReactNode; shake?: boolean }> = ({ t, a, b, top, size = 120, color = C.white, children, shake }) => {
  const o = win(t, a, b, 0.12, 0.25);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.4));
  const j = shake ? Math.sin(t * 60) * 5 * Math.exp(-(t - a) * 3) : 0;
  return (
    <div style={{ position: 'absolute', top, left: 30, right: 30, textAlign: 'center', opacity: o, transform: `translateX(${j}px) scale(${0.6 + 0.4 * k})` }}>
      <div style={{ fontFamily: HEAD, fontSize: size, lineHeight: 1.05, color, textShadow: '0 6px 0 rgba(0,0,0,.35), 0 0 40px rgba(0,0,0,.85)' }}>{children}</div>
    </div>
  );
};

// ---------- capítulos ----------
const CHAPTERS: [string, string, () => number][] = [
  ['01', 'O INÍCIO DO PESADELO', () => B('imagine')],
  ['02', 'A REAÇÃO COMEÇA', () => B('calor')],
  ['03', 'O MUNDO PERCEBE', () => B('instrumentos')],
  ['04', 'UMA CATÁSTROFE GLOBAL', () => B('descontrolada')],
  ['05', 'A REVELAÇÃO', () => B('interessante')],
  ['06', 'O QUE A CIÊNCIA DESCOBRIU', () => B('calculos')],
];
const Chapter: React.FC<{ t: number }> = ({ t }) => {
  let i = -1;
  CHAPTERS.forEach((c, k) => { if (t >= c[2]() - 0.1) i = k; });
  if (i < 0 || t > B('final') - 0.1) return null;
  const [num, name, s] = CHAPTERS[i];
  const k = ease.outExpo(clamp01((t - s()) / 0.6));
  const col = i >= 4 ? C.gold : C.orange;
  return (
    <div style={{ position: 'absolute', top: 150, left: 70, display: 'flex', alignItems: 'center', gap: 22, opacity: k }}>
      <div style={{ fontFamily: MONO, fontSize: 30, color: col, border: `2px solid ${col}`, borderRadius: 10, padding: '4px 12px' }}>{num}</div>
      <div style={{ height: 2, width: 50 * k, background: col }} />
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 5, color: C.white, clipPath: `inset(0 ${100 - k * 100}% 0 0)`, textShadow: '0 0 12px rgba(0,0,0,.9)' }}>{name}</div>
    </div>
  );
};
const Progress: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: 'absolute', top: 0, left: 0, height: 8, width: `${(t / (VO_END + TAIL)) * 100}%`, background: `linear-gradient(90deg, ${C.gold}, ${C.red})` }} />
);

// ---------- abertura ----------
const Title: React.FC<{ t: number }> = ({ t }) => {
  const a = 0.15, b = E('titulo') + 0.4;
  const o = win(t, a, b, 0.25, 0.35);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.6));
  const fire = ease.outBack(clamp01((t - W('titulo', 'fogo') + 0.1) / 0.4));
  return (
    <div style={{ position: 'absolute', top: 250, left: 40, right: 40, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 10, color: C.gold, marginBottom: 14 }}>E SE...</div>
      <div style={{ fontFamily: HEAD, fontSize: 104, lineHeight: 1.04, color: C.white, transform: `scale(${0.75 + 0.25 * k})`, textShadow: '0 0 40px rgba(0,0,0,.8)' }}>
        UMA BOMBA<br /><span style={{ color: C.gold }}>NUCLEAR</span> COLOCASSE
      </div>
      <div style={{ display: 'inline-block', marginTop: 18, fontFamily: HEAD, fontSize: 100, color: '#fff', background: C.red, borderRadius: 18, padding: '6px 34px', transform: `scale(${fire}) rotate(-2deg)` }}>FOGO NA ATMOSFERA?</div>
    </div>
  );
};
/** contagem regressiva antes da detonação */
const Countdown: React.FC<{ t: number }> = ({ t }) => {
  const a = B('imagine') - 0.05, b = DET() + 0.05;
  const o = win(t, a, b, 0.2, 0.05);
  if (o <= 0) return null;
  const left = Math.max(0, DET() - t);
  const n = Math.ceil(left * 1.2);
  const frac = (left * 1.2) % 1;
  return (
    <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 6, color: C.red }}>● TESTE NUCLEAR</div>
      <div style={{ fontFamily: HEAD, fontSize: 200, color: C.white, lineHeight: 1.05, transform: `scale(${1 + 0.15 * frac})`, textShadow: '0 0 40px rgba(0,0,0,.8)' }}>{n > 0 ? `T−${n}` : '0'}</div>
    </div>
  );
};
/** temperatura subindo */
const Thermo: React.FC<{ t: number }> = ({ t }) => {
  const a = W('energia', 'aquecendo') - 0.05, b = B('cientistas') - 0.1;
  const o = win(t, a, b, 0.25, 0.25);
  if (o <= 0) return null;
  const k = phase(t, a + 0.2, b - 0.4, ease.out);
  const T = Math.pow(10, lerp(1.4, 7, k));
  const col = k > 0.6 ? C.red : k > 0.3 ? C.orange : C.gold;
  return (
    <div style={{ position: 'absolute', top: 300, left: 60, right: 60, opacity: o }}>
      <Panel title="TEMPERATURA DO AR" accent={col}>
        <div style={{ fontFamily: HEAD, fontSize: 104, color: C.white, lineHeight: 1 }}>{fmt(T)} <span style={{ fontSize: 60, color: col }}>°C</span></div>
        <div style={{ height: 16, borderRadius: 8, background: 'rgba(255,255,255,.12)', marginTop: 14 }}>
          <div style={{ width: `${k * 100}%`, height: 16, borderRadius: 8, background: `linear-gradient(90deg, ${C.gold}, ${C.red})`, boxShadow: `0 0 16px ${col}` }} />
        </div>
        <div style={{ fontFamily: MONO, fontSize: 26, color: C.dim, marginTop: 10, opacity: at(t, b - 1.2) }}>MILHÕES DE GRAUS NO CENTRO DA EXPLOSÃO</div>
      </Panel>
    </div>
  );
};
/** composição do ar */
const AirMix: React.FC<{ t: number }> = ({ t }) => {
  const a = W('calor', 'elementos') - 0.05, b = W('calor', 'nitrogênio') - 0.2;
  return (
    <Enter t={t} a={a} b={b + 0.1} style={{ top: 300, left: 60, right: 60 }}>
      <Panel title="DO QUE O AR É FEITO" accent={C.blue}>
        {([['nitrogênio (N₂)', 78, C.blue], ['oxigênio (O₂)', 21, C.red], ['argônio e outros', 1, '#c79bff']] as [string, number, string][]).map(([k, v, c], i) => {
          const g = phase(t, a + 0.15 + i * 0.25, a + 0.8 + i * 0.25, ease.out);
          return (
            <div key={i} style={{ marginTop: i ? 14 : 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: BODY, fontSize: 34 }}>
                <span style={{ color: C.dim }}>{k}</span><span style={{ color: c, fontWeight: 800 }}>{fmt(v * g)}%</span>
              </div>
              <div style={{ height: 14, borderRadius: 7, background: 'rgba(255,255,255,.1)', marginTop: 6 }}>
                <div style={{ width: `${(v / 78) * g * 100}%`, height: 14, borderRadius: 7, background: c }} />
              </div>
            </div>
          );
        })}
      </Panel>
    </Enter>
  );
};
/** contador da reação em cadeia (dobra a cada geração) */
const ChainCount: React.FC<{ t: number; a: number; b: number; title: string; fizzle?: boolean }> = ({ t, a, b, title, fizzle }) => {
  const o = win(t, a, b, 0.25, 0.25);
  if (o <= 0) return null;
  const g = Math.max(0, (t - a - 0.3) * 2.6);
  const n = fizzle ? Math.round(lerp(1, 7, 1 - Math.exp(-g * 0.4))) : Math.min(1e15, Math.pow(2, Math.floor(g)));
  const big = n >= 1e6;
  const txt = big ? `${fmt(n / 1e6, 0)} MILHÕES` : fmt(n);
  return (
    <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 6, color: fizzle ? C.cyan : C.orange }}>{title}</div>
      <div style={{ fontFamily: HEAD, fontSize: big ? 120 : 170, lineHeight: 1.05, color: C.white, textShadow: '0 0 40px rgba(0,0,0,.8)' }}>{txt}</div>
      {!fizzle && <div style={{ fontFamily: MONO, fontSize: 30, color: C.gold }}>×2 · ×2 · ×2 ...</div>}
    </div>
  );
};
/** barra de energia que transborda */
const EnergyMeter: React.FC<{ t: number }> = ({ t }) => {
  const a = B('fonte') - 0.05, b = B('ceu') - 0.1;
  const o = win(t, a, b, 0.25, 0.25);
  if (o <= 0) return null;
  const k = phase(t, a + 0.3, W('fonte', 'energia') + 0.2, ease.in);
  const over = k > 0.98;
  return (
    <div style={{ position: 'absolute', top: 300, left: 60, right: 60, opacity: o }}>
      <Panel title="ENERGIA DA ATMOSFERA" accent={over ? C.red : C.orange}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ flex: 1, height: 44, borderRadius: 12, background: 'rgba(255,255,255,.1)', border: `2px solid ${over ? C.red : C.line}`, overflow: 'hidden' }}>
            <div style={{ width: `${Math.min(100, k * 100)}%`, height: '100%', background: over && Math.sin(t * 20) > 0 ? C.red : `linear-gradient(90deg, ${C.gold}, ${C.orange})` }} />
          </div>
          <div style={{ fontFamily: HEAD, fontSize: 70, color: over ? C.red : C.white, minWidth: 170, textAlign: 'right' }}>{over ? 'MÁX' : `${fmt(k * 100)}%`}</div>
        </div>
      </Panel>
    </div>
  );
};
/** área atingida (fração da superfície da esfera coberta pelo fogo) */
const Area: React.FC<{ t: number; a: number; b: number }> = ({ t, a, b }) => {
  const o = win(t, a, b, 0.25, 0.25);
  if (o <= 0) return null;
  const p = ((1 - Math.cos(SPREAD(t))) / 2) * 100;
  return (
    <div style={{ position: 'absolute', top: 290, right: 60, opacity: o, textAlign: 'right' }}>
      <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 4, color: C.red }}>● ATMOSFERA ATINGIDA</div>
      <div style={{ fontFamily: HEAD, fontSize: 110, color: C.white, lineHeight: 1 }}>{fmt(p)}%</div>
      <div style={{ width: 340, height: 12, borderRadius: 6, background: 'rgba(255,255,255,.14)', marginLeft: 'auto', marginTop: 6 }}>
        <div style={{ width: `${p}%`, height: 12, borderRadius: 6, background: C.red, boxShadow: `0 0 14px ${C.red}` }} />
      </div>
    </div>
  );
};
/** nenhum refúgio: montanhas, oceanos, abrigos riscados */
const NoRefuge: React.FC<{ t: number }> = ({ t }) => {
  const a = W('abrigos', 'montanhas') - 0.15, b = B('perigo') - 0.1;
  const items: [string, number][] = [['MONTANHAS', W('abrigos', 'montanhas')], ['OCEANOS', W('abrigos', 'oceanos')], ['ABRIGOS', W('abrigos', 'abrigos')]];
  return (
    <Enter t={t} a={a} b={b} style={{ top: 300, left: 60, right: 60 }}>
      <Panel title="LUGAR SEGURO?" accent={C.red}>
        {items.map(([k, s], i) => {
          const o = at(t, s - 0.1), x = phase(t, s + 0.35, s + 0.6, ease.out);
          return (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontFamily: BODY, fontSize: 40, padding: '8px 0', borderTop: i ? `1px solid ${C.line}` : 'none', opacity: o, position: 'relative' }}>
              <span style={{ color: C.white, fontWeight: 800 }}>{k}</span>
              <span style={{ color: C.red, fontWeight: 800, transform: `scale(${x})` }}>✕</span>
              <div style={{ position: 'absolute', left: 0, top: '52%', height: 5, width: `${x * 70}%`, background: C.red, boxShadow: `0 0 10px ${C.red}` }} />
            </div>
          );
        })}
      </Panel>
    </Enter>
  );
};
/** vida no planeta: barra que se esvazia */
const Life: React.FC<{ t: number }> = ({ t }) => {
  const a = B('vida') - 0.05, b = B('onde') - 0.1;
  const o = win(t, a, b, 0.25, 0.25);
  if (o <= 0) return null;
  const v = 1 - phase(t, a + 0.9, b - 0.3, ease.inOut);
  return (
    <div style={{ position: 'absolute', top: 300, left: 60, right: 60, opacity: o }}>
      <Panel title="VIDA NA TERRA" accent={v > 0.5 ? C.green : C.red}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          <div style={{ flex: 1, height: 40, borderRadius: 12, background: 'rgba(255,255,255,.1)', overflow: 'hidden' }}>
            <div style={{ width: `${v * 100}%`, height: '100%', background: v > 0.5 ? C.green : C.red }} />
          </div>
          <div style={{ fontFamily: HEAD, fontSize: 70, color: C.white, minWidth: 180, textAlign: 'right' }}>{fmt(v * 100)}%</div>
        </div>
      </Panel>
    </div>
  );
};
/** VHS rebobinando */
const Rewind: React.FC<{ t: number }> = ({ t }) => {
  const a = B('interessante') - 0.1, b = B('inventada') - 0.1;
  const o = win(t, a, b, 0.05, 0.1);
  if (o <= 0) return null;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      {Array.from({ length: 5 }, (_, i) => {
        const y = ((t * 900 + i * 420) % 2100) - 100;
        return <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: y, height: 18 + (i % 3) * 10, background: 'rgba(255,255,255,.12)', filter: 'blur(2px)' }} />;
      })}
      <div style={{ position: 'absolute', top: 190, right: 70, fontFamily: MONO, fontSize: 56, color: C.white, textShadow: '0 0 10px #000' }}>◀◀ REBOBINANDO</div>
    </AbsoluteFill>
  );
};
/** filme antigo: grão, riscos e vinheta (planos em sépia) */
const OldFilm: React.FC<{ t: number }> = ({ t }) => {
  const s = shotAt(t);
  if (!SEPIA.includes(s.id)) return null;
  const f = Math.floor(t * 24);
  const lines = [0, 1].map((k) => ((f * 97 + k * 431) % 1080));
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(20,10,0,.65) 100%)' }} />
      {lines.map((x, k) => (f + k) % 3 ? <div key={k} style={{ position: 'absolute', top: 0, bottom: 0, left: x, width: 2, background: 'rgba(255,240,200,.25)' }} /> : null)}
      {Array.from({ length: 10 }, (_, i) => {
        const r = ((f * 131 + i * 977) % 1000) / 1000, q = ((f * 71 + i * 313) % 1000) / 1000;
        return <div key={i} style={{ position: 'absolute', left: r * 1080, top: q * 1920, width: 3 + (i % 3) * 3, height: 3 + (i % 2) * 4, borderRadius: 4, background: 'rgba(30,20,10,.5)' }} />;
      })}
    </AbsoluteFill>
  );
};
/** carimbo "HISTÓRIA REAL" */
const Stamp: React.FC<{ t: number; a: number; b: number; top: number; text: string; color?: string }> = ({ t, a, b, top, text, color = C.red }) => {
  const o = win(t, a, b, 0.05, 0.25);
  if (o <= 0) return null;
  const k = clamp01((t - a) / 0.15);
  return (
    <div style={{ position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o }}>
      <div style={{ fontFamily: HEAD, fontSize: 120, color, border: `10px solid ${color}`, borderRadius: 18, padding: '0 40px', transform: `rotate(-8deg) scale(${lerp(2.2, 1, ease.out(k))})`, background: 'rgba(0,0,0,.15)' }}>{text}</div>
    </div>
  );
};
/** cartão do Projeto Manhattan (máquina de escrever) */
const Manhattan: React.FC<{ t: number }> = ({ t }) => {
  const a = B('manhattan') - 0.05, b = W('manhattan', 'possibilidade') - 0.15;
  const o = win(t, a, b, 0.2, 0.25);
  if (o <= 0) return null;
  const s1 = 'PROJETO MANHATTAN', s2 = 'LOS ALAMOS · 1942–1945';
  const n1 = Math.floor(s1.length * phase(t, a + 0.1, a + 1.0, (x) => clamp01(x)));
  const n2 = Math.floor(s2.length * phase(t, a + 1.0, a + 1.8, (x) => clamp01(x)));
  return (
    <div style={{ position: 'absolute', top: 300, left: 60, right: 60, opacity: o, textAlign: 'center' }}>
      <div style={{ display: 'inline-block', background: 'rgba(30,22,12,.8)', border: `2px solid ${C.sepia}66`, borderRadius: 10, padding: '18px 34px' }}>
        <div style={{ fontFamily: MONO, fontSize: 66, fontWeight: 500, color: C.sepia, letterSpacing: 2 }}>{s1.slice(0, n1)}<span style={{ opacity: Math.sin(t * 12) > 0 ? 1 : 0 }}>▌</span></div>
        <div style={{ fontFamily: MONO, fontSize: 34, color: C.sepia, opacity: 0.85, marginTop: 6 }}>{s2.slice(0, n2)}</div>
      </div>
    </div>
  );
};
/** barras: energia gerada × energia perdida */
const Balance: React.FC<{ t: number }> = ({ t }) => {
  const a = B('cadeia') - 0.05, b = B('descartada') - 0.1;
  const o = win(t, a, b, 0.25, 0.25);
  if (o <= 0) return null;
  const g = phase(t, a + 0.4, a + 1.6, ease.out), p = phase(t, a + 1.0, a + 2.6, ease.out);
  const res = at(t, W('cadeia', 'reação') - 0.1);
  const bar = (label: string, v: number, c: string) => (
    <div style={{ marginTop: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: BODY, fontSize: 32 }}><span style={{ color: C.dim }}>{label}</span></div>
      <div style={{ height: 30, borderRadius: 10, background: 'rgba(255,255,255,.1)', marginTop: 6 }}>
        <div style={{ width: `${v * 100}%`, height: 30, borderRadius: 10, background: c, boxShadow: `0 0 12px ${c}` }} />
      </div>
    </div>
  );
  return (
    <div style={{ position: 'absolute', top: 290, left: 60, right: 60, opacity: o }}>
      <Panel title="O BALANÇO DE ENERGIA" accent={C.cyan}>
        {bar('energia gerada pelas reações', 0.18 * g, C.orange)}
        {bar('energia perdida (calor e luz escapando)', 0.95 * p, C.cyan)}
        <div style={{ fontFamily: HEAD, fontSize: 56, color: C.green, marginTop: 14, opacity: res, transform: `scale(${0.8 + 0.2 * ease.outBack(res)})` }}>→ A REAÇÃO SE APAGA</div>
      </Panel>
    </div>
  );
};
/** cartão do teste Trinity */
const Trinity: React.FC<{ t: number }> = ({ t }) => {
  const a = B('assustador') - 0.05, b = TRINITY() + 1.2;
  const o = win(t, a, b, 0.25, 0.3);
  if (o <= 0) return null;
  return (
    <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 6, color: C.sepia }}>TESTE TRINITY</div>
      <div style={{ fontFamily: HEAD, fontSize: 110, color: C.white, lineHeight: 1.05 }}>16 · JUL · 1945</div>
      <div style={{ fontFamily: MONO, fontSize: 40, color: C.gold }}>05:29 · NOVO MÉXICO, EUA</div>
    </div>
  );
};
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const a = B('final') - 0.05;
  const o = clamp01((t - a) / 0.4) * clamp01((VO_END + TAIL - t) / 0.6);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.6));
  const sub = clamp01((t - VO_END - 0.2) / 0.5);
  return (
    <div style={{ position: 'absolute', top: 300, left: 40, right: 40, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: HEAD, fontSize: 96, lineHeight: 1.05, color: C.white, transform: `scale(${0.75 + 0.25 * k})` }}>
        ELES CHECARAM<br />SE A BOMBA<br /><span style={{ color: C.gold }}>ACABARIA COM O MUNDO</span>
      </div>
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 5, color: C.gold, marginTop: 40, opacity: sub }}>SIGA PARA MAIS CURIOSIDADES</div>
    </div>
  );
};

// ---------- notificações no celular ----------
const Notifs: React.FC<{ t: number }> = ({ t }) => {
  const a = W('noticias', 'espalhar') - 0.1, b = B('pessoas') - 0.1;
  const o = win(t, a, b, 0.15, 0.2);
  if (o <= 0) return null;
  const msgs = ['● URGENTE: brilho estranho no céu', 'Cientistas investigam a atmosfera', 'Governos convocam reunião de emergência'];
  return (
    <div style={{ position: 'absolute', top: 290, left: 60, right: 60, opacity: o }}>
      {msgs.map((m, i) => {
        const s = a + 0.15 + i * 0.4, k = ease.outBack(clamp01((t - s) / 0.35));
        if (t < s) return null;
        return (
          <div key={i} style={{ background: 'rgba(245,245,250,.95)', borderRadius: 24, padding: '18px 26px', marginBottom: 16, transform: `translateY(${(1 - k) * -40}px) scale(${0.9 + 0.1 * k})`, boxShadow: '0 10px 30px rgba(0,0,0,.4)' }}>
            <div style={{ fontFamily: BODY, fontSize: 24, color: '#666', fontWeight: 700 }}>NOTÍCIAS · agora</div>
            <div style={{ fontFamily: BODY, fontSize: 36, color: '#111', fontWeight: 800 }}>{m}</div>
          </div>
        );
      })}
    </div>
  );
};

// ---------- legendas ----------
type Chunk = { words: { w: string; s: number; e: number }[]; start: number; end: number };
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = [];
  LINES.forEach((line, li) => {
    const groups: typeof line.words[] = [];
    let cur: typeof line.words = [], len = 0;
    for (const w of line.words) {
      if (cur.length && (cur.length >= 4 || len + w.w.length > 20)) { groups.push(cur); cur = []; len = 0; }
      cur.push(w); len += w.w.length + 1;
      if (/[.,!?:;]$/.test(w.w)) { groups.push(cur); cur = []; len = 0; }
    }
    if (cur.length) groups.push(cur);
    groups.forEach((g, gi) => {
      const next = groups[gi + 1]?.[0].s ?? LINES[li + 1]?.start ?? VO_END + 1;
      out.push({ words: g, start: g[0].s - 0.05, end: gi < groups.length - 1 ? next - 0.02 : Math.min(next - 0.02, line.end + 0.4) });
    });
  });
  return out;
})();
const Captions: React.FC<{ t: number }> = ({ t }) => {
  if (t < E('titulo') + 0.3) return null;
  const c = CHUNKS.find((k) => t >= k.start && t < k.end);
  if (!c) return null;
  const pin = clamp01((t - c.start) / 0.12);
  const sep = SEPIA.includes(shotAt(t).id);
  let cur = -1;
  c.words.forEach((w, i) => { if (t >= w.s - 0.03) cur = i; });
  return (
    <div style={{ position: 'absolute', top: 1400, left: 60, right: 60, transform: `translateY(-50%) scale(${0.92 + 0.08 * ease.outBack(pin)})`, opacity: pin, textAlign: 'center',
      fontFamily: HEAD, fontSize: 86, lineHeight: 1.15, textTransform: 'uppercase', letterSpacing: 1 }}>
      {c.words.map((w, i) => (
        <span key={i} style={{ display: 'inline-block', margin: '0 6px', padding: '2px 14px 0', borderRadius: 14,
          background: i === cur ? (sep ? '#b8862e' : C.orange) : 'transparent', color: C.white,
          textShadow: i === cur ? '0 2px 0 rgba(0,0,0,.25)' : '0 4px 0 rgba(0,0,0,.6), 0 0 20px rgba(0,0,0,.8)',
          boxShadow: i === cur ? '0 6px 0 rgba(0,0,0,.3)' : 'none' }}>{w.w}</span>
      ))}
    </div>
  );
};

export const Overlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    <OldFilm t={t} />
    <Rewind t={t} />
    <Progress t={t} />
    <Chapter t={t} />
    <Title t={t} />
    <Countdown t={t} />
    <Big t={t} a={DET() - 0.02} b={B('diferente') - 0.1} top={360} size={150} color={C.gold} shake>BOOM</Big>
    <Center t={t} a={W('diferente', 'diferente') - 0.1} b={B('energia') - 0.1} top={1180}><Tag color={C.red} size={42} solid>ALGO DIFERENTE...</Tag></Center>
    <Thermo t={t} />
    <Center t={t} a={W('cientistas', 'reação') - 0.1} b={B('parar') - 0.1} top={330}><Tag color={C.red} size={42} solid>⚠ REAÇÃO NA ATMOSFERA</Tag></Center>
    <Big t={t} a={B('parar') - 0.05} b={B('calor') - 0.1} top={330} size={118}>E SE O FOGO<br /><span style={{ color: C.red }}>NÃO PARAR?</span></Big>
    <Center t={t} a={B('calor') - 0.05} b={W('calor', 'reações') - 0.15} top={330}><Tag color={C.orange} size={44} solid>CALOR EXTREMO</Tag></Center>
    <Center t={t} a={W('calor', 'reações') - 0.05} b={W('calor', 'elementos') - 0.15} top={330}><Tag color={C.gold} size={44}>FUSÃO NUCLEAR: N + N</Tag></Center>
    <AirMix t={t} />
    <Big t={t} a={W('calor', 'nitrogênio') - 0.1} b={B('medo') - 0.1} top={320} size={190} color={C.blue}>N<Sub c="₂" /></Big>
    <Center t={t} a={W('calor', 'nitrogênio') + 0.2} b={B('medo') - 0.1} top={560}><Tag color={C.blue} size={40}>NITROGÊNIO · 78% DO AR</Tag></Center>
    <Center t={t} a={B('medo') - 0.05} b={W('medo', 'reações') - 0.15} top={330}><Tag color={C.red} size={44} solid>O MAIOR MEDO</Tag></Center>
    <ChainCount t={t} a={W('medo', 'reações') - 0.05} b={B('fonte') - 0.1} title="REAÇÕES EM CADEIA" />
    <EnergyMeter t={t} />
    <Center t={t} a={B('ceu') - 0.05} b={B('instrumentos') - 0.1} top={330}><Tag color={C.red} size={44} solid>O CÉU VIRA AMEAÇA</Tag></Center>
    <Center t={t} a={W('instrumentos', 'instrumentos') - 0.05} b={W('instrumentos', 'entender') - 0.15} top={330}><Tag color={C.red} size={42} solid>⚠ LEITURAS FORA DO NORMAL</Tag></Center>
    <Notifs t={t} />
    <Center t={t} a={W('pessoas', 'olham') - 0.1} b={W('pessoas', 'governos') - 0.15} top={330}><Tag color={C.orange} size={42} solid>TODOS OLHAM PARA O CÉU</Tag></Center>
    <Center t={t} a={W('pessoas', 'governos') - 0.05} b={W('pessoas', 'impedir') - 0.15} top={330}><Tag color={C.red} size={42} solid>REUNIÃO DE EMERGÊNCIA</Tag></Center>
    <Area t={t} a={W('pessoas', 'impedir') - 0.05} b={W('abrigos', 'montanhas') - 0.2} />
    <NoRefuge t={t} />
    <Big t={t} a={W('perigo', 'perigo') - 0.1} b={B('descontrolada') - 0.1} top={330} size={124} color={C.red} shake>PLANETA<br />EM PERIGO</Big>
    <Big t={t} a={W('descontrolada', 'descontrolada') - 0.1} b={B('superficie') - 0.1} top={330} size={110} color={C.white} shake>REAÇÃO<br /><span style={{ color: C.red }}>DESCONTROLADA</span></Big>
    <Center t={t} a={B('superficie') - 0.05} b={B('vida') - 0.1} top={330}><Tag color={C.orange} size={42} solid>SUPERFÍCIE TRANSFORMADA</Tag></Center>
    <Life t={t} />
    <Center t={t} a={B('onde') - 0.05} b={W('onde', 'ameaça') - 0.15} top={330}><Tag color={C.red} size={44} solid>NENHUM LUGAR SEGURO</Tag></Center>
    <Center t={t} a={W('onde', 'ameaça') - 0.05} b={B('unica') - 0.1} top={330}><Tag color={C.red} size={44}>O PLANETA INTEIRO</Tag></Center>
    <Big t={t} a={W('unica', 'única') - 0.1} b={B('interessante') - 0.1} top={330} size={150} color={C.gold}>1 EXPLOSÃO</Big>
    <Big t={t} a={B('interessante') + 0.1} b={B('inventada') - 0.1} top={700} size={130} color={C.gold}>MAS...</Big>
    <Stamp t={t} a={W('inventada', 'inventada') - 0.05} b={B('manhattan') - 0.1} top={360} text="HISTÓRIA REAL" color={C.red} />
    <Manhattan t={t} />
    <Center t={t} a={W('manhattan', 'incendiar') - 0.1} b={B('nitrogenio') - 0.1} top={330}><Tag color="#b8862e" size={44} solid>INCENDIAR A ATMOSFERA?</Tag></Center>
    <Center t={t} a={W('nitrogenio', 'autossustentáveis') - 0.1} b={B('calculos') - 0.1} top={330}><Tag color="#b8862e" size={44} solid>↻ AUTOSSUSTENTÁVEL?</Tag></Center>
    <Big t={t} a={W('calculos', 'não') - 0.1} b={B('cadeia') - 0.1} top={330} size={120} color={C.green}>✕ NÃO<br />ACONTECERIA</Big>
    <ChainCount t={t} a={B('cadeia') + 0.1} b={B('cadeia') + 0.12} title="" fizzle />
    <Balance t={t} />
    <Center t={t} a={B('descartada') + 0.1} b={B('assustador') - 0.1} top={330}><Tag color="#b8862e" size={40} solid>RELATÓRIO LA-602 · 1946</Tag></Center>
    <Trinity t={t} />
    <Big t={t} a={W('assustador', 'destruir') - 0.1} b={B('final') - 0.1} top={330} size={110}>DESTRUIR<br /><span style={{ color: C.gold }}>O MUNDO?</span></Big>
    <EndCard t={t} />
    {t < VO_END + 0.5 && <Captions t={t} />}
  </AbsoluteFill>
);
void shotStart;
