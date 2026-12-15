// Camada de informações na tela (HTML por cima do 3D): capítulos, dados, gráficos e legendas.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { LINES, B, E, W, VO_END, TAIL, clamp01, ease, phase, window as win, lerp } from '../timeline';

const C = {
  cyan: '#4fe3ff', orange: '#ff7a2f', gold: '#ffc24b', red: '#ff4f6d', white: '#ffffff', dim: 'rgba(255,255,255,.62)',
  glass: 'rgba(6,10,26,.62)', line: 'rgba(255,255,255,.16)',
};
const MONO = "'JetBrains Mono', monospace";
const HEAD = "'Anton', 'Inter', sans-serif";
const BODY = "'Inter', sans-serif";

const fmt = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Entra deslizando e com fade; sai com fade. */
const Enter: React.FC<{ t: number; a: number; b: number; dy?: number; dx?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ t, a, b, dy = 40, dx = 0, style, children }) => {
  const o = win(t, a, b, 0.35, 0.35);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.5));
  return <div style={{ position: 'absolute', opacity: o, transform: `translate(${(1 - k) * dx}px, ${(1 - k) * dy}px)`, ...style }}>{children}</div>;
};

const Card: React.FC<{ title: string; rows: [string, string, string?][]; accent?: string }> = ({ title, rows, accent = C.cyan }) => (
  <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderLeft: `8px solid ${accent}`, borderRadius: 22, padding: '26px 34px', minWidth: 640 }}>
    <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: 4, color: accent, marginBottom: 14 }}>{title}</div>
    {rows.map(([k, v, c], i) => (
      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 40, fontFamily: BODY, fontSize: 34, padding: '6px 0', borderTop: i ? `1px solid ${C.line}` : 'none' }}>
        <span style={{ color: C.dim }}>{k}</span>
        <span style={{ color: c || C.white, fontWeight: 800 }}>{v}</span>
      </div>
    ))}
  </div>
);

// ---------- capítulos ----------
const CHAPTERS: [string, string, () => number][] = [
  ['01', 'O MONSTRO', () => 0],
  ['02', 'ONDE ELE ESTÁ', () => B('onde')],
  ['03', 'O TAMANHO', () => B('massa')],
  ['04', 'FÁBRICA DE ESTRELAS', () => B('curioso')],
  ['05', 'O PODER', () => B('jatos')],
  ['06', 'O MISTÉRIO', () => B('detalhe')],
];
const Chapter: React.FC<{ t: number }> = ({ t }) => {
  let i = 0;
  CHAPTERS.forEach((c, k) => { if (t >= c[2]() - 0.1) i = k; });
  const [num, name, at] = CHAPTERS[i];
  const t0 = at();
  if (i === 0 && t < 0.2) return null;
  const k = ease.outExpo(clamp01((t - t0) / 0.6));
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

// ---------- contador gigante ----------
const BigCounter: React.FC<{ t: number; a: number; b: number; count: [number, number, number]; unit: string; note?: string; top?: number }> = ({ t, a, b, count, unit, note, top = 330 }) => {
  const [from, to, dur] = count;
  const v = lerp(from, to, ease.outExpo(clamp01((t - a) / dur)));
  return (
    <Enter t={t} a={a} b={b} style={{ top, left: 0, right: 0, textAlign: 'center' }}>
      <div style={{ fontFamily: HEAD, fontSize: 150, color: C.white, letterSpacing: 2, textShadow: '0 0 40px rgba(255,140,60,.55), 0 6px 0 rgba(0,0,0,.5)' }}>{fmt(v)}</div>
      <div style={{ fontFamily: MONO, fontSize: 40, letterSpacing: 8, color: C.gold }}>{unit}</div>
      {note && <div style={{ fontFamily: BODY, fontSize: 30, color: C.dim, marginTop: 10 }}>{note}</div>}
    </Enter>
  );
};

// ---------- título ----------
const Title: React.FC<{ t: number }> = ({ t }) => {
  const a = W('nome', 'phoenix') - 0.05, b = B('onde') - 0.1;
  const o = win(t, a, b, 0.12, 0.3);
  if (o <= 0) return null;
  const k = ease.outExpo(clamp01((t - a) / 0.9));
  const glitch = t - a < 0.35 ? Math.sin((t - a) * 120) * 10 * (1 - (t - a) / 0.35) : 0;
  return (
    <div style={{ position: 'absolute', top: 560, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 10, color: C.orange, marginBottom: 6 }}>BURACO NEGRO ULTRAMASSIVO</div>
      <div style={{ position: 'relative', fontFamily: HEAD, fontSize: 230, lineHeight: 1, color: C.white, letterSpacing: 18 * (1 - k) + 6, transform: `scale(${1.25 - 0.25 * k})` }}>
        <span style={{ position: 'absolute', left: 0, right: 0, color: C.cyan, opacity: 0.7, transform: `translateX(${glitch}px)`, mixBlendMode: 'screen' }}>PHOENIX A</span>
        <span style={{ position: 'absolute', left: 0, right: 0, color: C.red, opacity: 0.7, transform: `translateX(${-glitch}px)`, mixBlendMode: 'screen' }}>PHOENIX A</span>
        <span style={{ position: 'relative', textShadow: '0 0 60px rgba(255,150,60,.6)' }}>PHOENIX A</span>
      </div>
    </div>
  );
};

// ---------- linha do tempo da luz ----------
const LightTimeline: React.FC<{ t: number }> = ({ t }) => {
  const a = B('luz') - 0.1, b = B('massa') - 0.15;
  const o = win(t, a, b);
  if (o <= 0) return null;
  const p = ease.inOut(clamp01((t - a - 0.3) / (E('luz') - a - 0.2)));
  // escala: -6 bi .. 0 (hoje)
  const X = (gy: number) => 60 + ((gy + 6) / 6) * 820;
  const marks: [number, string, string, string][] = [
    [-5.8, 'A LUZ PARTE', 'de Phoenix A', C.cyan],
    [-4.6, 'NASCE O SOL', '', C.gold],
    [-4.5, 'NASCE A TERRA', '', '#7cff8a'],
    [0, 'HOJE', 'a luz chega', C.white],
  ];
  const photon = X(-5.8) + (X(0) - X(-5.8)) * p;
  return (
    <div style={{ position: 'absolute', top: 360, left: 50, right: 50, opacity: o, background: C.glass, border: `2px solid ${C.line}`, borderRadius: 26, padding: '34px 30px 40px', height: 470 }}>
      <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: 4, color: C.cyan }}>LINHA DO TEMPO · BILHÕES DE ANOS</div>
      <div style={{ position: 'absolute', left: X(-6), width: X(0) - X(-6), top: 250, height: 4, background: 'rgba(255,255,255,.25)' }} />
      <div style={{ position: 'absolute', left: X(-5.8), width: photon - X(-5.8), top: 249, height: 6, background: `linear-gradient(90deg, rgba(79,227,255,0), ${C.cyan})` }} />
      <div style={{ position: 'absolute', left: photon - 14, top: 238, width: 28, height: 28, borderRadius: 14, background: C.cyan, boxShadow: `0 0 30px ${C.cyan}, 0 0 60px ${C.cyan}` }} />
      {marks.map(([gy, lab, sub, col], i) => {
        const show = clamp01((photon - X(gy) + 40) / 40);
        const up = i % 2 === 0;
        return (
          <div key={i} style={{ position: 'absolute', left: X(gy), top: up ? 110 : 280, transform: 'translateX(-50%)', textAlign: 'center', opacity: i === 0 ? 1 : show }}>
            {!up && <div style={{ width: 3, height: 26, background: col, margin: '0 auto 8px' }} />}
            <div style={{ fontFamily: HEAD, fontSize: 40, color: col, whiteSpace: 'nowrap' }}>{gy === 0 ? '0' : `${gy.toString().replace('.', ',')}`}</div>
            <div style={{ fontFamily: MONO, fontSize: 22, color: C.white, whiteSpace: 'nowrap' }}>{lab}</div>
            {sub && <div style={{ fontFamily: BODY, fontSize: 22, color: C.dim, whiteSpace: 'nowrap' }}>{sub}</div>}
            {up && <div style={{ width: 3, height: 26, background: col, margin: '8px auto 0' }} />}
          </div>
        );
      })}
    </div>
  );
};

// ---------- comparação de massas ----------
const Compare: React.FC<{ t: number }> = ({ t }) => {
  const a = B('sgr') - 0.1, b = B('curioso') - 0.15;
  if (win(t, a, b) <= 0) return null;
  const big = W('vezes', 'dezenas') - 0.1;
  return (
    <>
      <Enter t={t} a={a + 0.2} b={b} dx={-60} dy={0} style={{ top: 300, left: 60 }}>
        <Card title="SAGITTARIUS A*" accent={C.gold} rows={[['onde', 'centro da Via Láctea'], ['massa', '~4 milhões ☉', C.gold]]} />
      </Enter>
      <Enter t={t} a={W('sgr', 'possui') + 0.6} b={b} dx={60} dy={0} style={{ top: 560, right: 60 }}>
        <Card title="PHOENIX A" accent={C.orange} rows={[['massa (extrema)', 'até 100 bilhões ☉', C.orange], ['horizonte (raio)', '~2.000 UA'], ['comparação', '~65× órbita de Netuno']]} />
      </Enter>
      <Enter t={t} a={big} b={b} dy={60} style={{ top: 920, left: 0, right: 0, textAlign: 'center' }}>
        <div style={{ fontFamily: HEAD, fontSize: 190, color: C.white, lineHeight: 1, textShadow: '0 0 50px rgba(255,122,47,.7)' }}>
          ≈ {fmt(lerp(1, 25000, ease.outExpo(clamp01((t - big) / 1.6))))}×
        </div>
        <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 6, color: C.gold }}>MAIS MASSIVO (ESTIMATIVA EXTREMA)</div>
      </Enter>
    </>
  );
};

// ---------- formação de estrelas ----------
const StarFactory: React.FC<{ t: number }> = ({ t }) => {
  const a = B('quinhentas') - 0.1, b = B('jatos') - 0.15;
  if (win(t, a, b) <= 0) return null;
  const bars = W('rapido', 'centenas') - 0.3;
  const k = ease.out(clamp01((t - bars) / 1.2));
  return (
    <>
      <BigCounter t={t} a={a} b={B('rapido') + 0.2} count={[0, 500, 1.8]} unit="ESTRELAS COMO O SOL / ANO" note="na galáxia central do aglomerado" />
      <Enter t={t} a={B('rapido') + 0.1} b={b} style={{ top: 330, left: 60, right: 60 }}>
        <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderRadius: 26, padding: '30px 36px' }}>
          <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: 4, color: C.cyan, marginBottom: 22 }}>NOVAS ESTRELAS POR ANO (MASSAS SOLARES)</div>
          {[['VIA LÁCTEA', 2, '~2', C.gold], ['GALÁXIA CENTRAL DE PHOENIX', 500, '~500', C.cyan]].map(([lab, v, txt, col], i) => (
            <div key={i} style={{ marginBottom: 22 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: BODY, fontSize: 32, color: C.white, fontWeight: 700 }}>
                <span>{lab as string}</span><span style={{ color: col as string }}>{txt as string}</span>
              </div>
              <div style={{ height: 34, borderRadius: 17, background: 'rgba(255,255,255,.1)', marginTop: 10, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.max(0.8, ((v as number) / 500) * 100 * k)}%`, background: col as string, borderRadius: 17, boxShadow: `0 0 24px ${col}` }} />
              </div>
            </div>
          ))}
          <div style={{ fontFamily: HEAD, fontSize: 64, color: C.white, textAlign: 'center', marginTop: 6, opacity: k }}>CENTENAS DE VEZES MAIS RÁPIDO</div>
        </div>
      </Enter>
    </>
  );
};

// ---------- rótulos do "poder" ----------
const Tag: React.FC<{ t: number; a: number; b: number; text: string; color: string; top: number; left?: number; right?: number }> = ({ t, a, b, text, color, top, left, right }) => (
  <Enter t={t} a={a} b={b} dy={20} style={{ top, left, right }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
      <div style={{ width: 22, height: 22, borderRadius: 11, background: color, boxShadow: `0 0 18px ${color}` }} />
      <div style={{ fontFamily: MONO, fontSize: 34, letterSpacing: 3, color: C.white, background: C.glass, border: `2px solid ${color}`, borderRadius: 12, padding: '8px 18px' }}>{text}</div>
    </div>
  </Enter>
);
const Power: React.FC<{ t: number }> = ({ t }) => {
  const end = B('detalhe') - 0.15;
  return (
    <>
      <Tag t={t} a={W('jatos', 'jatos') + 0.1} b={W('jatos', 'aquecendo') - 0.15} text="JATOS DE ENERGIA" color={C.cyan} top={420} left={70} />
      <Tag t={t} a={W('jatos', 'aquecendo') + 0.4} b={B('resfria') - 0.1} text="BOLHAS DE GÁS QUENTE" color="#8fc7ff" top={400} right={90} />
      <Tag t={t} a={W('jatos', 'dificultando') + 0.1} b={B('resfria') - 0.1} text="MENOS ESTRELAS NASCENDO" color={C.dim} top={980} left={70} />
      <Tag t={t} a={W('resfria', 'resfriamento') - 0.2} b={end} text="GÁS ESFRIANDO" color={C.red} top={420} left={70} />
      <Tag t={t} a={W('ativa', 'nascimento') - 0.3} b={end} text="NOVAS ESTRELAS" color="#7fb6ff" top={1010} right={90} />
    </>
  );
};

// ---------- mistério ----------
const Mystery: React.FC<{ t: number }> = ({ t }) => {
  const a = B('detalhe') - 0.1;
  const qEnd = B('extrema') - 0.1;
  const rA = B('extrema') - 0.1, rB = B('fascinante') - 0.15;
  const k = ease.out(clamp01((t - rA - 0.2) / 1.0));
  const L = (log: number) => 40 + ((log - 8) / 3) * 800; // 10^8 .. 10^11
  const smallK = ease.out(clamp01((t - B('menores') - 0.1) / 0.9));
  return (
    <>
      <Enter t={t} a={a} b={qEnd} dy={0} style={{ top: 360, left: 0, right: 0, textAlign: 'center' }}>
        <div style={{ fontFamily: HEAD, fontSize: 420, lineHeight: 1, color: C.white, opacity: 0.92, textShadow: '0 0 80px rgba(79,227,255,.6)' }}>?</div>
        <div style={{ fontFamily: MONO, fontSize: 40, letterSpacing: 6, color: C.cyan }}>MASSA REAL: DESCONHECIDA</div>
      </Enter>
      <Enter t={t} a={rA} b={rB} style={{ top: 360, left: 50, right: 50 }}>
        <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderRadius: 26, padding: '34px 30px', height: 560, position: 'relative' }}>
          <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: 4, color: C.cyan }}>ESTIMATIVAS DE MASSA (☉)</div>
          <div style={{ position: 'absolute', left: L(8), width: L(11) - L(8), top: 230, height: 6, background: 'rgba(255,255,255,.25)' }} />
          {[8, 9, 10, 11].map((e) => (
            <div key={e} style={{ position: 'absolute', left: L(e), top: 250, transform: 'translateX(-50%)', textAlign: 'center', fontFamily: MONO, fontSize: 24, color: C.dim }}>
              <div style={{ width: 2, height: 18, background: C.dim, margin: '0 auto 6px' }} />
              {e === 8 ? '100 mi' : e === 9 ? '1 bi' : e === 10 ? '10 bi' : '100 bi'}
            </div>
          ))}
          {/* estimativa extrema */}
          <div style={{ position: 'absolute', left: L(11), top: 120, transform: `translateX(-50%) scale(${0.6 + 0.4 * k})`, opacity: k, textAlign: 'center' }}>
            <div style={{ fontFamily: HEAD, fontSize: 46, color: C.orange }}>100 BI</div>
            <div style={{ width: 30, height: 30, borderRadius: 15, background: C.orange, margin: '14px auto 0', boxShadow: `0 0 30px ${C.orange}` }} />
          </div>
          <div style={{ position: 'absolute', right: 30, top: 330, textAlign: 'right', opacity: k }}>
            <div style={{ fontFamily: BODY, fontSize: 30, color: C.white, fontWeight: 800 }}>estimativa extrema</div>
            <div style={{ fontFamily: BODY, fontSize: 26, color: C.dim }}>baseada em modelos teóricos</div>
          </div>
          <div style={{ position: 'absolute', left: 40, top: 420, transform: `rotate(-6deg) scale(${1.4 - 0.4 * ease.outBack(clamp01((t - W('extrema', 'medição')) / 0.4))})`, opacity: clamp01((t - W('extrema', 'medição')) / 0.2),
            border: `5px solid ${C.red}`, borderRadius: 12, padding: '6px 18px', fontFamily: HEAD, fontSize: 44, color: C.red, letterSpacing: 2 }}>
            NÃO É MEDIÇÃO DIRETA
          </div>
          {/* outras estimativas: bem menores */}
          <div style={{ position: 'absolute', left: L(9.2), width: (L(10.6) - L(9.2)) * smallK, top: 214, height: 38, borderRadius: 19, background: 'rgba(79,227,255,.25)', border: `2px solid ${C.cyan}`, opacity: smallK }} />
          <div style={{ position: 'absolute', left: L(9.2), top: 140, fontFamily: BODY, fontSize: 30, fontWeight: 800, color: C.cyan, opacity: smallK }}>outras estimativas: bem menores</div>
        </div>
      </Enter>
    </>
  );
};

// ---------- final ----------
const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const a = W('final', 'quantos') - 0.1, b = VO_END + TAIL + 1;
  return (
    <Enter t={t} a={a} b={b} dy={50} style={{ top: 480, left: 60, right: 60, textAlign: 'center' }}>
      <div style={{ fontFamily: HEAD, fontSize: 112, lineHeight: 1.05, color: C.white, textShadow: '0 0 50px rgba(122,77,255,.8)' }}>
        QUANTOS AINDA ESTÃO <span style={{ color: C.orange }}>ESCONDIDOS?</span>
      </div>
      <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 5, color: C.dim, marginTop: 30, opacity: clamp01((t - VO_END - 0.3) / 0.6) }}>SIGA PARA MAIS MISTÉRIOS DO UNIVERSO</div>
    </Enter>
  );
};

// ---------- legendas (palavra falada em caixa laranja) ----------
const CHUNKS = (() => {
  const out: { words: { w: string; s: number }[]; start: number; end: number }[] = [];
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
    <div style={{ position: 'absolute', top: 1330, left: 60, right: 60, transform: `translateY(-50%) scale(${0.92 + 0.08 * ease.outBack(pin)})`, opacity: pin, textAlign: 'center',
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
    <BigCounter t={t} a={W('imagine', 'cem') - 0.2} b={B('monstro') + 1.2} count={[0, 100_000_000_000, 2.2]} unit="MASSAS SOLARES" note="estimativa mais extrema" />
    <Enter t={t} a={B('monstro') + 1.0} b={W('nome', 'phoenix') - 0.15} style={{ top: 330, left: 60, right: 60 }}>
      <Card title="ARQUIVO CÓSMICO" accent={C.orange} rows={[['tipo', 'buraco negro ultramassivo'], ['massa (extrema)', 'até 100 bilhões ☉', C.orange], ['status', 'estimativa, não medição', C.gold]]} />
    </Enter>
    <Title t={t} />
    {/* 02 */}
    <Enter t={t} a={W('onde', 'aglomerado') + 0.3} b={B('luz') - 0.15} style={{ top: 330, left: 60, right: 60 }}>
      <Card title="AGLOMERADO DE PHOENIX" accent={C.cyan} rows={[['catálogo', 'SPT-CL J2344-4243'], ['constelação', 'Fênix'], ['distância', '~5,8 bilhões de anos-luz', C.cyan], ['Phoenix A', 'no centro do aglomerado', C.orange]]} />
    </Enter>
    <Enter t={t} a={B('onde') + 0.4} b={W('onde', 'aglomerado') - 0.15} style={{ top: 620, left: 520 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ width: 26, height: 26, borderRadius: 13, border: `4px solid ${C.gold}`, boxShadow: `0 0 20px ${C.gold}` }} />
        <div style={{ fontFamily: MONO, fontSize: 30, color: C.white, background: C.glass, borderRadius: 10, padding: '6px 14px' }}>VIA LÁCTEA · VOCÊ ESTÁ AQUI</div>
      </div>
    </Enter>
    <LightTimeline t={t} />
    {/* 03 */}
    <BigCounter t={t} a={W('cem', 'cem') - 0.2} b={B('sgr') - 0.15} count={[0, 100, 1.4]} unit="BILHÕES DE SÓIS" note="na estimativa mais extrema" top={300} />
    <Compare t={t} />
    {/* 04 */}
    <Enter t={t} a={W('formacao', 'formação') - 0.2} b={B('quinhentas') - 0.15} style={{ top: 330, left: 60 }}>
      <Card title="BERÇÁRIO DE ESTRELAS" accent="#7fb6ff" rows={[['onde', 'galáxia central'], ['ritmo', 'extraordinário', '#7fb6ff']]} />
    </Enter>
    <StarFactory t={t} />
    {/* 05 */}
    <Power t={t} />
    {/* 06 */}
    <Mystery t={t} />
    <EndCard t={t} />
    <Captions t={t} />
  </AbsoluteFill>
);
