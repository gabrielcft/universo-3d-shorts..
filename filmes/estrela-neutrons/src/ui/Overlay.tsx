// Camada de informações na tela (HTML por cima do 3D): ficha da receita, ingredientes, passos,
// cronômetro do "forno", legendas das camadas, contadores, comparações e legendas faladas.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { LINES, B, E, W, VO_END, TAIL, clamp01, ease, phase, window as win, lerp } from '../timeline';
import { LAYERS } from '../three/Star';

const C = {
  cyan: '#4fe3ff', orange: '#ff7a2f', gold: '#ffc24b', red: '#ff4f6d', green: '#5be38a', white: '#ffffff', dim: 'rgba(255,255,255,.66)',
  glass: 'rgba(6,10,26,.66)', line: 'rgba(255,255,255,.16)', cream: '#fff3dc',
};
const MONO = "'JetBrains Mono', monospace";
const HEAD = "'Anton', 'Inter', sans-serif";
const BODY = "'Inter', sans-serif";
const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Entra deslizando e com fade; sai com fade. */
const Enter: React.FC<{ t: number; a: number; b: number; dy?: number; dx?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ t, a, b, dy = 40, dx = 0, style, children }) => {
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.5));
  return <div style={{ position: 'absolute', opacity: o, transform: `translate(${(1 - k) * dx}px, ${(1 - k) * dy}px)`, ...style }}>{children}</div>;
};

const Card: React.FC<{ title: string; rows: [string, string, string?, number?][]; accent?: string; t?: number }> = ({ title, rows, accent = C.cyan, t = 1e9 }) => (
  <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderLeft: `8px solid ${accent}`, borderRadius: 22, padding: '24px 32px', minWidth: 640 }}>
    <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: 4, color: accent, marginBottom: 12 }}>{title}</div>
    {rows.map(([k, v, c, at], i) => {
      const o = at === undefined ? 1 : clamp01((t - at) / 0.25);
      return (
        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 36, fontFamily: BODY, fontSize: 34, padding: '7px 0', borderTop: i ? `1px solid ${C.line}` : 'none', opacity: o, transform: `translateX(${(1 - o) * 30}px)` }}>
          <span style={{ color: C.dim }}>{k}</span>
          <span style={{ color: c || C.white, fontWeight: 800, textAlign: 'right' }}>{v}</span>
        </div>
      );
    })}
  </div>
);

const Tag: React.FC<{ text: string; color?: string; size?: number }> = ({ text, color = C.white, size = 30 }) => (
  <div style={{ fontFamily: MONO, fontSize: size, letterSpacing: 3, color, background: C.glass, border: `2px solid ${color}55`, borderRadius: 12, padding: '8px 16px', whiteSpace: 'nowrap' }}>{text}</div>
);

// ---------- capítulos ----------
const CHAPTERS: [string, string, () => number][] = [
  ['01', 'A RECEITA', () => 0],
  ['02', 'INGREDIENTES', () => B('ingred')],
  ['03', 'PASSO 1 · COZIMENTO', () => B('cozinhar')],
  ['04', 'PASSO 2 · O COLAPSO', () => B('importante')],
  ['05', 'PASSO 3 · COMPACTAÇÃO', () => B('estabiliza')],
  ['06', 'PRATO PRONTO', () => B('pronta')],
];
const Chapter: React.FC<{ t: number }> = ({ t }) => {
  let i = 0;
  CHAPTERS.forEach((c, k) => { if (t >= c[2]() - 0.1) i = k; });
  const [num, name, at] = CHAPTERS[i];
  if (i === 0 && t < 0.2) return null;
  const k = ease.outExpo(clamp01((t - at()) / 0.6));
  return (
    <div style={{ position: 'absolute', top: 150, left: 70, display: 'flex', alignItems: 'center', gap: 22, opacity: k }}>
      <div style={{ fontFamily: MONO, fontSize: 30, color: C.orange, border: `2px solid ${C.orange}`, borderRadius: 10, padding: '4px 12px' }}>{num}</div>
      <div style={{ height: 2, width: 60 * k, background: C.orange }} />
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 6, color: C.white, clipPath: `inset(0 ${100 - k * 100}% 0 0)` }}>{name}</div>
    </div>
  );
};

const Progress: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: 'absolute', top: 0, left: 0, height: 8, width: `${(t / (VO_END + TAIL)) * 100}%`, background: `linear-gradient(90deg, ${C.orange}, ${C.gold})` }} />
);

// ---------- título da receita ----------
const Title: React.FC<{ t: number }> = ({ t }) => {
  const a = W('intro', 'como') - 0.1, b = B('precisar') + 2.2;
  const o = win(t, a, b, 0.25, 0.35);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.6));
  const g = t - a < 0.35 ? Math.sin(t * 90) * 10 : 0;
  return (
    <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 10, color: C.gold, marginBottom: 10 }}>RECEITA CÓSMICA</div>
      <div style={{ fontFamily: HEAD, fontSize: 138, lineHeight: 1, color: C.white, transform: `scale(${0.7 + 0.3 * k}) translateX(${g}px)`, textShadow: `${-g * 0.6}px 0 ${C.red}, ${g * 0.6}px 0 ${C.cyan}, 0 0 50px rgba(120,190,255,.5)` }}>
        ESTRELA DE<br /><span style={{ color: C.cyan }}>NÊUTRONS</span>
      </div>
    </div>
  );
};

const RecipeSheet: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={B('avental') - 0.05} b={B('ingred') - 0.1} style={{ top: 300, left: 60, right: 60 }}>
    <Card title="FICHA DA RECEITA" accent={C.gold} t={t} rows={[
      ['rendimento', '1 estrela de nêutrons', C.cyan, B('avental')],
      ['tempo de preparo', 'milhões de anos', C.white, B('avental') + 0.35],
      ['forno', 'o núcleo da estrela', C.white, B('avental') + 0.7],
      ['dificuldade', 'nível cósmico', C.orange, B('avental') + 1.05],
    ]} />
  </Enter>
);

// ---------- ingredientes ----------
const INGS: [string, string, string][] = [
  ['ing1', '1 estrela gigante', '≥ 8 massas do Sol'],
  ['ing2', 'cozimento nuclear', 'milhões de anos'],
  ['ing3', 'gravidade', 'quantidade absurda'],
  ['ing4', 'ferro', '1 pitada, no núcleo'],
];
const Ingredients: React.FC<{ t: number }> = ({ t }) => {
  const a = B('ingred') - 0.05, b = B('atencao') - 0.1;
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  return (
    <div style={{ position: 'absolute', top: 290, left: 60, right: 60, opacity: o }}>
      <div style={{ background: 'rgba(255,243,220,.93)', borderRadius: 26, padding: '26px 34px', boxShadow: '0 20px 60px rgba(0,0,0,.5)', transform: `rotate(-1.2deg) translateY(${(1 - ease.outBack(clamp01((t - a) / 0.5))) * 40}px)` }}>
        <div style={{ fontFamily: HEAD, fontSize: 56, color: '#2a1a10', letterSpacing: 2, borderBottom: '3px dashed #c9a27a', paddingBottom: 8, marginBottom: 8 }}>INGREDIENTES</div>
        {INGS.map(([id, name, qty], i) => {
          const show = clamp01((t - B(id) + 0.1) / 0.3);
          const done = t > E(id) - 0.2;
          const cur = t >= B(id) - 0.1 && !done;
          const tick = clamp01((t - (E(id) - 0.2)) / 0.25);
          return (
            <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '10px 6px', opacity: 0.25 + 0.75 * show, background: cur ? 'rgba(255,122,47,.18)' : 'transparent', borderRadius: 12 }}>
              <div style={{ width: 44, height: 44, borderRadius: 10, border: `4px solid ${done ? C.orange : '#8a6a50'}`, background: done ? C.orange : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                {done && <div style={{ width: 22 * tick, height: 12, borderLeft: '5px solid #fff', borderBottom: '5px solid #fff', transform: 'rotate(-45deg) translate(2px,-3px)' }} />}
              </div>
              <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 36, color: '#2a1a10', flex: 1 }}>{name}</div>
              <div style={{ fontFamily: MONO, fontSize: 27, color: '#9a5a2a' }}>{qty}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const Warning: React.FC<{ t: number }> = ({ t }) => {
  const a = B('atencao') - 0.05, b = B('cozinhar') - 0.1;
  const o = win(t, a, b, 0.15, 0.3);
  if (o <= 0) return null;
  const s = 1.6 - 0.6 * ease.outExpo(clamp01((t - a) / 0.35));
  const z = clamp01((t - W('atencao', 'você') + 0.1) / 0.3);
  return (
    <div style={{ position: 'absolute', top: 340, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 40, opacity: o }}>
      <div style={{ transform: `rotate(-6deg) scale(${s})`, border: `10px solid ${C.red}`, borderRadius: 24, padding: '14px 36px', fontFamily: HEAD, fontSize: 104, color: C.red, letterSpacing: 3, background: 'rgba(20,0,6,.55)', textAlign: 'center', lineHeight: 1.05 }}>
        NÃO TENTE<br />EM CASA
      </div>
      <div style={{ opacity: z, transform: `translateY(${(1 - z) * 30}px)` }}>
        <Card title="ESTOQUE DA SUA COZINHA" accent={C.red} rows={[['estrelas gigantes', '0', C.red], ['fogão capaz de fundir átomos', 'não', C.red]]} />
      </div>
    </div>
  );
};

// ---------- banners dos passos ----------
const STEPS: [() => number, string, string, string][] = [
  [() => B('cozinhar'), 'PASSO 1', 'COZINHAR A ESTRELA', C.gold],
  [() => B('importante'), 'PASSO 2', 'O GRANDE COLAPSO', C.red],
  [() => B('estabiliza'), 'PASSO 3', 'COMPACTAR', C.cyan],
  [() => B('pronta'), 'PRATO', 'PRONTO!', C.green],
];
const StepBanner: React.FC<{ t: number }> = ({ t }) => (
  <>
    {STEPS.map(([at, big, sub, col], i) => {
      const a = at() - 0.05, b = a + 2.0;
      const o = win(t, a, b, 0.12, 0.35);
      if (o <= 0) return null;
      const k = ease.outExpo(clamp01((t - a) / 0.45));
      return (
        <div key={i} style={{ position: 'absolute', top: 330, left: 0, right: 0, textAlign: 'center', opacity: o }}>
          <div style={{ display: 'inline-block', background: col, color: '#140a04', fontFamily: HEAD, fontSize: 132, padding: '6px 44px 0', borderRadius: 20, transform: `scale(${1.4 - 0.4 * k}) rotate(${(1 - k) * -4}deg)`, boxShadow: '0 12px 0 rgba(0,0,0,.35)' }}>{big}</div>
          <div style={{ fontFamily: MONO, fontSize: 40, letterSpacing: 10, color: C.white, marginTop: 26, clipPath: `inset(0 ${100 - k * 100}% 0 0)`, textShadow: '0 2px 10px #000' }}>{sub}</div>
        </div>
      );
    })}
  </>
);

// ---------- cronômetro do forno ----------
const Oven: React.FC<{ t: number }> = ({ t }) => {
  const a = B('cozinhar') + 2.0, b = B('neutrons') - 0.1;
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  const collapse = t >= B('importante') - 0.1;
  let value: string, unit: string, col = C.gold;
  if (!collapse) {
    const y = lerp(0, 10, ease.out(clamp01((t - B('fusao')) / (E('perde') - B('fusao')))));
    value = y < 0.05 ? '0' : y.toFixed(1).replace('.', ',');
    unit = 'MILHÕES DE ANOS';
  } else {
    const s = lerp(0, 0.25, clamp01((t - W('gravidade', 'agir')) / (E('desaba') - W('gravidade', 'agir'))));
    value = s.toFixed(2).replace('.', ',');
    unit = 'SEGUNDOS · COLAPSO';
    col = C.red;
  }
  const blink = collapse ? 0.75 + 0.25 * Math.sin(t * 20) : 1;
  const banner = 1 - win(t, B('importante') - 0.15, B('importante') + 2.05, 0.15, 0.3);
  return (
    <div style={{ position: 'absolute', top: 220, right: 60, opacity: o * banner, textAlign: 'right' }}>
      <div style={{ background: C.glass, border: `2px solid ${col}88`, borderRadius: 18, padding: '14px 24px' }}>
        <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 4, color: C.dim }}>TEMPO NO FORNO</div>
        <div style={{ fontFamily: HEAD, fontSize: 84, color: col, lineHeight: 1.05, opacity: blink }}>{value}</div>
        <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 3, color: col }}>{unit}</div>
      </div>
    </div>
  );
};

// ---------- camadas da "cebola" ----------
const layerAt = (i: number) => {
  if (i === 0) return B('cozinhar') + 2.0;
  if (i === 6) return W('problema', 'ferro') - 0.1;
  return lerp(B('fusao') + 0.4, E('fusao') - 0.3, (i - 1) / 6) + 0.15;
};
const Layers: React.FC<{ t: number }> = ({ t }) => {
  const a = B('cozinhar') + 2.0, b = E('ferro') + 0.2;
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  return (
    <div style={{ position: 'absolute', top: 470, left: 50, opacity: o, background: C.glass, borderRadius: 18, padding: '16px 20px', border: `2px solid ${C.line}` }}>
      <div style={{ fontFamily: MONO, fontSize: 22, letterSpacing: 3, color: C.dim, marginBottom: 6 }}>CAMADAS</div>
      {LAYERS.map((l, i) => {
        const k = clamp01((t - layerAt(i)) / 0.3);
        const iron = i === 6;
        return (
          <div key={l.el} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '3px 0', opacity: 0.15 + 0.85 * k, transform: `translateX(${(1 - k) * -20}px)` }}>
            <div style={{ width: 22, height: 22, borderRadius: 6, background: l.color, boxShadow: iron && k > 0 ? `0 0 ${10 + 8 * Math.sin(t * 9)}px ${C.red}` : 'none' }} />
            <div style={{ fontFamily: HEAD, fontSize: 34, color: C.white, width: 50 }}>{l.el}</div>
            <div style={{ fontFamily: BODY, fontSize: 24, color: iron ? '#ffb3bf' : C.dim }}>{l.name}</div>
          </div>
        );
      })}
      <div style={{ fontFamily: BODY, fontSize: 18, color: 'rgba(255,255,255,.4)', marginTop: 6 }}>fora de escala</div>
    </div>
  );
};

const Energy: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={B('ferro') - 0.05} b={B('perde') - 0.1} style={{ top: 1000, left: 60, right: 60 }}>
    <Card title="A FUSÃO LIBERA ENERGIA?" accent={C.red} t={t} rows={[
      ['hidrogênio → silício', 'SIM', C.green, B('ferro') + 0.2],
      ['ferro', 'NÃO', C.red, W('ferro', 'ferro') - 0.1],
    ]} />
  </Enter>
);

const CoreGauge: React.FC<{ t: number }> = ({ t }) => {
  const a = B('perde') - 0.05, b = B('importante') - 0.1;
  const o = win(t, a, b, 0.3, 0.2);
  if (o <= 0) return null;
  const k = ease.inOut(clamp01((t - a) / (E('perde') - a + 0.2)));
  const full = k > 0.97;
  return (
    <div style={{ position: 'absolute', top: 1000, left: 60, right: 60, opacity: o, background: C.glass, borderRadius: 22, padding: '22px 30px', border: `2px solid ${full ? C.red : C.line}` }}>
      <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 4, color: C.dim }}>MASSA DO NÚCLEO DE FERRO</div>
      <div style={{ position: 'relative', height: 44, borderRadius: 22, background: 'rgba(255,255,255,.1)', marginTop: 16, overflow: 'hidden' }}>
        <div style={{ width: `${k * 100}%`, height: '100%', background: `linear-gradient(90deg, ${C.gold}, ${C.red})` }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: BODY, fontSize: 28, marginTop: 10 }}>
        <span style={{ color: C.dim }}>0</span>
        <span style={{ color: full ? C.red : C.white, fontWeight: 800, opacity: full ? 0.6 + 0.4 * Math.sin(t * 16) : 1 }}>LIMITE ≈ 1,4 massa do Sol</span>
      </div>
    </div>
  );
};

const Collapse: React.FC<{ t: number }> = ({ t }) => {
  const a = W('gravidade', 'agir') - 0.05, b = B('neutrons') - 0.1;
  const o = win(t, a, b, 0.1, 0.25);
  if (o <= 0) return null;
  const g = Math.sin(t * 70) * 8 * (1 - clamp01((t - a) / 0.6));
  const s = clamp01((t - B('desaba') - 0.3) / 0.3);
  return (
    <div style={{ position: 'absolute', top: 960, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ display: 'inline-block', background: 'rgba(10,0,4,.72)', borderRadius: 26, padding: '6px 40px 0', fontFamily: HEAD, fontSize: 150, color: C.red, letterSpacing: 6, transform: `translateX(${g}px)`, textShadow: `${-g}px 0 ${C.cyan}, 0 0 40px rgba(255,79,109,.6)` }}>COLAPSO!</div><br />
      <div style={{ display: 'inline-block', opacity: s, marginTop: 6 }}>
        <Tag text="QUEDA A ATÉ ~70.000 KM/S" color={C.gold} size={32} />
      </div>
    </div>
  );
};

const Equation: React.FC<{ t: number }> = ({ t }) => {
  const a = W('neutrons', 'prótons') - 0.15, b = B('supernova') - 0.1;
  const o = win(t, a, b, 0.3, 0.25);
  if (o <= 0) return null;
  const parts: [string, string, string, number][] = [
    ['p⁺', 'próton', '#ff4f5e', W('neutrons', 'prótons') - 0.1],
    ['e⁻', 'elétron', '#4fb2ff', W('neutrons', 'elétrons') - 0.1],
    ['n', 'nêutron', '#c3ccd8', W('neutrons', 'nêutrons') - 0.15],
    ['ν', 'neutrino', '#9fffd8', W('neutrons', 'nêutrons') + 0.2],
  ];
  const ops = ['+', '→', '+'];
  return (
    <div style={{ position: 'absolute', top: 330, left: 40, right: 40, opacity: o, display: 'flex', justifyContent: 'center', alignItems: 'flex-start', gap: 14, background: C.glass, borderRadius: 26, padding: '22px 10px', border: `2px solid ${C.line}` }}>
      {parts.map(([sym, name, col, at], i) => {
        const k = ease.outBack(clamp01((t - at) / 0.4));
        return (
          <React.Fragment key={i}>
            {i > 0 && <div style={{ fontFamily: HEAD, fontSize: 80, color: C.dim, opacity: clamp01((t - at) / 0.3), marginTop: 6 }}>{ops[i - 1]}</div>}
            <div style={{ textAlign: 'center', opacity: clamp01((t - at) / 0.25), transform: `scale(${0.6 + 0.4 * k})` }}>
              <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 96, color: col, lineHeight: 1.05, textShadow: `0 0 24px ${col}88` }}>{sym}</div>
              <div style={{ fontFamily: MONO, fontSize: 24, color: C.dim }}>{name}</div>
            </div>
          </React.Fragment>
        );
      })}
    </div>
  );
};

const Supernova: React.FC<{ t: number }> = ({ t }) => {
  const a = W('supernova', 'supernova') - 0.1, b = B('pronto') + 0.2;
  const o = win(t, a, b, 0.1, 0.3);
  const a2 = B('supernova') + 0.6;
  return (
    <>
      <Enter t={t} a={a2} b={W('supernova', 'explosão') - 0.2} style={{ top: 330, left: 60, right: 60 }}>
        <Card title="CAMADAS EXTERNAS" accent={C.orange} rows={[['destino', 'lançadas no espaço', C.orange], ['velocidade', 'milhares de km/s', C.gold]]} />
      </Enter>
      {o > 0 && (
        <div style={{ position: 'absolute', top: 320, left: 0, right: 0, textAlign: 'center', opacity: o }}>
          <div style={{ fontFamily: HEAD, fontSize: 150, color: C.white, letterSpacing: 6 + 20 * (1 - ease.outExpo(clamp01((t - a) / 0.8))), textShadow: '0 0 50px rgba(255,190,120,.9), 0 0 120px rgba(255,120,60,.6)' }}>SUPERNOVA</div>
          <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 4, color: C.gold }}>PODE BRILHAR MAIS QUE UMA GALÁXIA</div>
        </div>
      )}
    </>
  );
};

const AlmostDone: React.FC<{ t: number }> = ({ t }) => {
  const a = B('pronto') + 0.3, b = B('estabiliza') - 0.1;
  const o = win(t, a, b, 0.25, 0.2);
  if (o <= 0) return null;
  const k = ease.out(clamp01((t - a) / 1.4)) * 0.9;
  return (
    <div style={{ position: 'absolute', top: 1000, left: 120, right: 120, opacity: o, textAlign: 'center' }}>
      <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: 6, color: C.white, marginBottom: 12 }}>RECEITA · {Math.round(k * 100)}%</div>
      <div style={{ height: 22, borderRadius: 11, background: 'rgba(255,255,255,.12)', overflow: 'hidden' }}>
        <div style={{ width: `${k * 100}%`, height: '100%', background: `linear-gradient(90deg, ${C.orange}, ${C.gold})` }} />
      </div>
    </div>
  );
};

const Result: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={W('resultado', 'estrela') - 0.1} b={B('acucar') - 0.1} style={{ top: 330, left: 60, right: 60 }}>
    <Card title="RESULTADO" accent={C.cyan} t={t} rows={[
      ['feita de', 'quase só nêutrons', C.cyan, W('resultado', 'estrela')],
      ['massa', '~1,4 a 2 sóis', C.white, W('resultado', 'estrela') + 0.35],
      ['diâmetro', '~20 km', C.gold, W('resultado', 'estrela') + 0.7],
    ]} />
  </Enter>
);

const BigCounter: React.FC<{ t: number; a: number; b: number; count: [number, number, number]; unit: string; note?: string; top?: number; prefix?: string }> = ({ t, a, b, count, unit, note, top = 300, prefix }) => {
  const [from, to, dur] = count;
  const v = lerp(from, to, ease.outExpo(clamp01((t - a) / dur)));
  return (
    <Enter t={t} a={a} b={b} style={{ top, left: 0, right: 0, textAlign: 'center' }}>
      {prefix && <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 6, color: C.dim }}>{prefix}</div>}
      <div style={{ fontFamily: HEAD, fontSize: 140, color: C.white, letterSpacing: 2, textShadow: '0 0 40px rgba(120,190,255,.55), 0 6px 0 rgba(0,0,0,.5)' }}>{fmt(v)}</div>
      <div style={{ fontFamily: MONO, fontSize: 40, letterSpacing: 8, color: C.gold }}>{unit}</div>
      {note && <div style={{ fontFamily: BODY, fontSize: 30, color: C.dim, marginTop: 10 }}>{note}</div>}
    </Enter>
  );
};

const SizeCompare: React.FC<{ t: number }> = ({ t }) => {
  const a = W('km', 'quilômetros') - 0.1, b = B('pronta') - 0.1;
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  const k = ease.out(clamp01((t - a) / 0.8));
  const m = clamp01((t - W('km', 'massa') + 0.1) / 0.3);
  return (
    <div style={{ position: 'absolute', top: 300, left: 60, right: 60, opacity: o }}>
      <div style={{ background: C.glass, borderRadius: 22, padding: '22px 30px', border: `2px solid ${C.line}` }}>
        <div style={{ fontFamily: MONO, fontSize: 26, letterSpacing: 4, color: C.dim, marginBottom: 14 }}>DIÂMETRO</div>
        <div style={{ fontFamily: BODY, fontSize: 30, color: C.white, fontWeight: 800 }}>Sol · 1.392.000 km</div>
        <div style={{ height: 30, width: `${k * 100}%`, borderRadius: 15, background: `linear-gradient(90deg, ${C.gold}, ${C.orange})`, margin: '8px 0 18px' }} />
        <div style={{ fontFamily: BODY, fontSize: 30, color: C.white, fontWeight: 800 }}>Estrela de nêutrons · ~20 km</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 8 }}>
          <div style={{ height: 30, width: 4, borderRadius: 2, background: C.cyan, boxShadow: `0 0 16px ${C.cyan}` }} />
          <div style={{ fontFamily: MONO, fontSize: 24, color: C.cyan }}>← quase invisível nesta escala</div>
        </div>
      </div>
      <div style={{ marginTop: 18, display: 'inline-block', opacity: m, transform: `translateY(${(1 - m) * 20}px)` }}>
        <Tag text="MAS COM MAIS MASSA QUE O SOL" color={C.gold} size={30} />
      </div>
    </div>
  );
};

const Plate: React.FC<{ t: number }> = ({ t }) => {
  const a = B('resumo') - 0.1, b = B('pulsar') - 0.1;
  return (
    <Enter t={t} a={a} b={b} style={{ top: 300, left: 60, right: 60 }}>
      <Card title="PRATO PRONTO · ESTRELA DE NÊUTRONS" accent={C.green} t={t} rows={[
        ['tamanho', 'pequeno (~20 km)', C.cyan, W('resumo', 'pequena') - 0.1],
        ['densidade', 'absurda', C.orange, W('resumo', 'absurda') - 0.1],
        ['gravidade', 'bilhões × a da Terra', C.gold, W('resumo', 'gravidade') - 0.1],
      ]} />
    </Enter>
  );
};

const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const a = W('apetite', 'bom') - 0.1;
  const o = clamp01((t - a) / 0.4) * clamp01((VO_END + TAIL - t) / 0.6);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.6));
  const sub = clamp01((t - VO_END - 0.2) / 0.5);
  return (
    <div style={{ position: 'absolute', top: 290, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: HEAD, fontSize: 150, color: C.white, transform: `scale(${0.7 + 0.3 * k})`, textShadow: '0 0 40px rgba(255,180,90,.6)' }}>BOM <span style={{ color: C.orange }}>APETITE!</span></div>
      {/* um prato (grande o suficiente?) com a estrela de nêutrons no meio */}
      <div style={{ margin: '30px auto 0', width: 380, height: 130, borderRadius: '50%', background: 'radial-gradient(ellipse at center, #f4f1ea 0 44%, #d9d3c6 46% 60%, #f7f4ee 62% 100%)', boxShadow: '0 20px 40px rgba(0,0,0,.6)', position: 'relative', transform: `scale(${k})` }}>
        <div style={{ position: 'absolute', left: '50%', top: '42%', width: 26, height: 26, marginLeft: -13, marginTop: -13, borderRadius: 13, background: '#e8f4ff', boxShadow: '0 0 24px 8px rgba(120,190,255,.9)' }} />
      </div>
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 5, color: C.gold, marginTop: 40, opacity: sub }}>SIGA PARA MAIS RECEITAS CÓSMICAS</div>
    </div>
  );
};

// ---------- legendas faladas ----------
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
  const c = CHUNKS.find((k) => t >= k.start && t < k.end);
  if (!c) return null;
  const pin = clamp01((t - c.start) / 0.12);
  let cur = -1;
  c.words.forEach((w, i) => { if (t >= w.s - 0.03) cur = i; });
  return (
    <div style={{ position: 'absolute', top: 1400, left: 60, right: 60, transform: `translateY(-50%) scale(${0.92 + 0.08 * ease.outBack(pin)})`, opacity: pin, textAlign: 'center',
      fontFamily: HEAD, fontSize: 86, lineHeight: 1.15, textTransform: 'uppercase', letterSpacing: 1 }}>
      {c.words.map((w, i) => (
        <span key={i} style={{ display: 'inline-block', margin: '0 6px', padding: '2px 14px 0', borderRadius: 14,
          background: i === cur ? C.orange : 'transparent', color: C.white,
          textShadow: i === cur ? '0 2px 0 rgba(0,0,0,.25)' : '0 4px 0 rgba(0,0,0,.6), 0 0 20px rgba(0,0,0,.8)',
          boxShadow: i === cur ? '0 6px 0 rgba(0,0,0,.3)' : 'none' }}>{w.w}</span>
      ))}
    </div>
  );
};

export const Overlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    <Progress t={t} />
    <Chapter t={t} />
    {/* 01 */}
    <Title t={t} />
    <Enter t={t} a={W('precisar', 'ofuscar') - 0.1} b={B('avental') - 0.1} style={{ top: 1040, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
      <Tag text="1 SUPERNOVA ≈ BILHÕES DE SÓIS" color={C.gold} size={32} />
    </Enter>
    <RecipeSheet t={t} />
    {/* 02 */}
    <Ingredients t={t} />
    <Warning t={t} />
    {/* 03 */}
    <Layers t={t} />
    <Enter t={t} a={W('fusao', 'leves') - 0.1} b={B('problema') - 0.1} style={{ top: 1010, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>
      <Tag text="LEVES → PESADOS · FUSÃO NUCLEAR" color={C.gold} size={32} />
    </Enter>
    <Energy t={t} />
    <CoreGauge t={t} />
    {/* 04 */}
    <Collapse t={t} />
    <Equation t={t} />
    <Supernova t={t} />
    <AlmostDone t={t} />
    {/* 05 */}
    <Result t={t} />
    <BigCounter t={t} a={W('acucar', 'aproximadamente') - 0.1} b={B('tamanho') - 0.1} count={[0, 1_000_000_000, 1.6]} unit="TONELADAS" prefix="1 CUBO DE AÇÚCAR ≈" note="de matéria da estrela de nêutrons" />
    <SizeCompare t={t} />
    {/* 06 */}
    <Plate t={t} />
    <BigCounter t={t} a={W('pulsar', 'centenas') - 0.1} b={B('saber') - 0.1} count={[0, 716, 1.4]} unit="VOLTAS POR SEGUNDO" prefix="RECORDE CONHECIDO" note="o pulsar mais rápido já medido" />
    <StepBanner t={t} />
    <Oven t={t} />
    <EndCard t={t} />
    {t < VO_END + 0.5 && <Captions t={t} />}
  </AbsoluteFill>
);
