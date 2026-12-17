// Camada de informações na tela (HTML por cima do 3D): alertas, painel do telescópio, plantão de
// notícias, redes sociais, cartões de dados, medidores e legendas faladas.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { LINES, B, E, W, VO_END, TAIL, clamp01, ease, phase, window as win, lerp } from '../timeline';
import { DESTROY } from '../three/Scenes';

const C = {
  cyan: '#4fe3ff', orange: '#ff7a2f', gold: '#ffc24b', red: '#ff3b4f', green: '#5be38a', white: '#ffffff', dim: 'rgba(255,255,255,.66)',
  glass: 'rgba(6,10,26,.7)', line: 'rgba(255,255,255,.16)',
};
const MONO = "'JetBrains Mono', monospace";
const HEAD = "'Anton', 'Inter', sans-serif";
const BODY = "'Inter', sans-serif";
const fmt = (n: number, d = 0) => n.toFixed(d).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Entra deslizando e com fade; sai com fade. */
const Enter: React.FC<{ t: number; a: number; b: number; dy?: number; dx?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ t, a, b, dy = 40, dx = 0, style, children }) => {
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.5));
  return <div style={{ position: 'absolute', opacity: o, transform: `translate(${(1 - k) * dx}px, ${(1 - k) * dy}px)`, ...style }}>{children}</div>;
};

const Card: React.FC<{ title: string; rows: [string, string, string?, number?][]; accent?: string; t?: number }> = ({ title, rows, accent = C.cyan, t = 1e9 }) => (
  <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderLeft: `8px solid ${accent}`, borderRadius: 22, padding: '24px 32px' }}>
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

const Tag: React.FC<{ text: string; color?: string; size?: number; solid?: boolean }> = ({ text, color = C.white, size = 30, solid }) => (
  <div style={{ fontFamily: MONO, fontSize: size, letterSpacing: 3, color: solid ? '#fff' : color, background: solid ? color : C.glass, border: `2px solid ${color}88`, borderRadius: 12, padding: '8px 16px', whiteSpace: 'nowrap' }}>{text}</div>
);

const Center: React.FC<{ t: number; a: number; b: number; top: number; children: React.ReactNode; dy?: number }> = ({ t, a, b, top, children, dy }) => (
  <Enter t={t} a={a} b={b} dy={dy} style={{ top, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>{children}</Enter>
);

const Dot: React.FC<{ t: number; color?: string }> = ({ t, color = C.red }) => (
  <div style={{ width: 22, height: 22, borderRadius: 11, background: color, opacity: 0.4 + 0.6 * (Math.sin(t * 8) > 0 ? 1 : 0), boxShadow: `0 0 18px ${color}` }} />
);

// ---------- capítulos ----------
const CHAPTERS: [string, string, () => number][] = [
  ['01', 'ALGO SE APROXIMA', () => B('manha')],
  ['02', 'A DESCOBERTA', () => B('telescopios')],
  ['03', 'O MUNDO PERCEBE', () => B('redes')],
  ['04', 'A APROXIMAÇÃO', () => B('serios')],
  ['05', 'O MOMENTO MAIS PERIGOSO', () => B('mare')],
  ['06', 'O PIOR CENÁRIO', () => B('pior2')],
];
const Chapter: React.FC<{ t: number }> = ({ t }) => {
  let i = -1;
  CHAPTERS.forEach((c, k) => { if (t >= c[2]() - 0.1) i = k; });
  if (i < 0 || t > B('final') - 0.1) return null;
  const [num, name, at] = CHAPTERS[i];
  const k = ease.outExpo(clamp01((t - at()) / 0.6));
  return (
    <div style={{ position: 'absolute', top: 150, left: 70, display: 'flex', alignItems: 'center', gap: 22, opacity: k }}>
      <div style={{ fontFamily: MONO, fontSize: 30, color: C.red, border: `2px solid ${C.red}`, borderRadius: 10, padding: '4px 12px' }}>{num}</div>
      <div style={{ height: 2, width: 60 * k, background: C.red }} />
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 6, color: C.white, clipPath: `inset(0 ${100 - k * 100}% 0 0)` }}>{name}</div>
    </div>
  );
};

const Progress: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: 'absolute', top: 0, left: 0, height: 8, width: `${(t / (VO_END + TAIL)) * 100}%`, background: `linear-gradient(90deg, ${C.red}, ${C.orange})` }} />
);

// ---------- abertura ----------
const Title: React.FC<{ t: number }> = ({ t }) => {
  const a = 0.15, b = E('titulo') + 0.5;
  const o = win(t, a, b, 0.25, 0.35);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.6));
  const n = clamp01((t - W('titulo', 'nêutrons') + 0.1) / 0.4);
  const g = Math.abs(t - W('titulo', 'nêutrons')) < 0.25 ? Math.sin(t * 90) * 12 : 0;
  return (
    <div style={{ position: 'absolute', top: 290, left: 40, right: 40, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 10, color: C.red, marginBottom: 14 }}>E SE...</div>
      <div style={{ fontFamily: HEAD, fontSize: 118, lineHeight: 1.02, color: C.white, transform: `scale(${0.75 + 0.25 * k})`, textShadow: '0 0 40px rgba(0,0,0,.8)' }}>
        UMA <span style={{ color: C.cyan, opacity: 0.3 + 0.7 * n, display: 'inline-block', transform: `translateX(${g}px)`, textShadow: `${-g * 0.6}px 0 ${C.red}, ${g * 0.6}px 0 ${C.cyan}` }}>ESTRELA DE NÊUTRONS</span><br />
        ENTRASSE NO<br /><span style={{ color: C.gold }}>SISTEMA SOLAR?</span>
      </div>
    </div>
  );
};

const Morning: React.FC<{ t: number }> = ({ t }) => {
  const a = B('manha') - 0.05, b = B('comum') - 0.1;
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  const alert = clamp01((t - W('manha', 'descobrir') + 0.1) / 0.25);
  const mins = 12 + Math.floor((t - a) * 0.6);
  return (
    <div style={{ position: 'absolute', top: 300, left: 60, right: 60, opacity: o }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}>
        <div style={{ fontFamily: HEAD, fontSize: 150, color: C.white, lineHeight: 1 }}>07:{String(mins).padStart(2, '0')}</div>
        <div style={{ fontFamily: MONO, fontSize: 30, color: C.dim, letterSpacing: 4 }}>UMA MANHÃ<br />COMUM</div>
      </div>
      <div style={{ marginTop: 30, opacity: alert, transform: `scale(${0.9 + 0.1 * ease.outBack(alert)})`, transformOrigin: 'left' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 18, background: 'rgba(255,59,79,.92)', borderRadius: 16, padding: '16px 26px', boxShadow: '0 0 40px rgba(255,59,79,.5)' }}>
          <Dot t={t} color="#fff" />
          <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 36, color: '#fff' }}>ALERTA: UMA ESTRELA SE APROXIMA</div>
        </div>
      </div>
    </div>
  );
};

const NSCard: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={B('ns') - 0.05} b={B('pior') - 0.1} style={{ top: 300, left: 60, right: 60 }}>
    <Card title="ESTRELA DE NÊUTRONS" accent={C.cyan} t={t} rows={[
      ['massa', 'maior que a do Sol', C.gold, W('ns', 'massa') - 0.1],
      ['diâmetro', '≈ 20 km', C.cyan, W('ns', 'quilômetros') - 0.3],
      ['comparação', 'o Sol tem 1.392.000 km', C.white, W('ns', 'quilômetros') + 0.3],
    ]} />
  </Enter>
);

// ---------- descoberta ----------
const Telescope: React.FC<{ t: number }> = ({ t }) => {
  const a = B('telescopios') - 0.05, b = B('noticia') - 0.1;
  const o = win(t, a, b, 0.25, 0.3);
  if (o <= 0) return null;
  const known = clamp01((t - W('conclusao', 'nêutrons') + 0.15) / 0.3);
  const unknown = t > B('ninguem') - 0.1 && known < 1;
  const scramble = (s: string) => s.split('').map((c, i) => (c === ' ' ? ' ' : '?#%&*0123456789'[(Math.floor(t * 20) + i * 7) % 15])).join('');
  const massOn = t > W('conclusao', 'massa') - 0.1, trajOn = t > W('conclusao', 'trajetória') - 0.1;
  return (
    <div style={{ position: 'absolute', top: 290, left: 60, right: 60, opacity: o }}>
      <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderRadius: 22, padding: '22px 30px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontFamily: MONO, fontSize: 28, color: C.red, letterSpacing: 4 }}>
          <Dot t={t} /> TELESCÓPIO · VARREDURA PROFUNDA
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 40, color: C.white, marginTop: 12 }}>OBJETO DESCONHECIDO DETECTADO</div>
        <div style={{ fontFamily: MONO, fontSize: 27, color: C.dim, marginTop: 6 }}>região: além de Netuno · distância: {fmt(lerp(95, 92, clamp01((t - a) / 20)), 1)} UA</div>
        <div style={{ display: 'flex', gap: 16, marginTop: 16, fontFamily: MONO, fontSize: 28 }}>
          <div style={{ flex: 1, color: massOn ? C.gold : C.dim }}>massa: {massOn ? '≈ 1,4 Sol' : unknown ? scramble('0,0 Sol') : '—'}</div>
          <div style={{ flex: 1, color: trajOn ? C.gold : C.dim }}>rota: {trajOn ? 'interior do Sistema Solar' : unknown ? scramble('—————') : '—'}</div>
        </div>
        <div style={{ marginTop: 18, fontFamily: HEAD, fontSize: 64, letterSpacing: 2, color: known > 0 ? C.cyan : C.red, transform: `scale(${known > 0 ? 1 + 0.3 * (1 - ease.outExpo(known)) : 1})`, transformOrigin: 'left' }}>
          {known > 0 ? 'ESTRELA DE NÊUTRONS' : unknown ? `CLASSIFICAÇÃO: ${'???'.slice(0, 1 + (Math.floor(t * 3) % 3))}` : 'ANALISANDO...'}
        </div>
      </div>
    </div>
  );
};

const News: React.FC<{ t: number; a: number; b: number; head: string; ticker: string; live?: boolean }> = ({ t, a, b, head, ticker, live }) => {
  const o = win(t, a, b, 0.2, 0.3);
  if (o <= 0) return null;
  const k = ease.outExpo(clamp01((t - a) / 0.5));
  return (
    <div style={{ position: 'absolute', top: 1060, left: 0, right: 0, opacity: o }}>
      <div style={{ display: 'flex', marginLeft: 50, transform: `translateX(${(1 - k) * -700}px)` }}>
        <div style={{ background: C.red, fontFamily: HEAD, fontSize: 44, color: '#fff', padding: '6px 22px', display: 'flex', alignItems: 'center', gap: 12 }}>{live && <Dot t={t} color="#fff" />}{live ? 'AO VIVO' : 'URGENTE'}</div>
        <div style={{ background: '#fff', fontFamily: BODY, fontWeight: 800, fontSize: 34, color: '#111', padding: '14px 22px', maxWidth: 760 }}>{head}</div>
      </div>
      <div style={{ marginTop: 6, height: 54, background: 'rgba(10,14,30,.9)', overflow: 'hidden', borderTop: `3px solid ${C.red}` }}>
        <div style={{ whiteSpace: 'nowrap', fontFamily: MONO, fontSize: 30, color: C.white, lineHeight: '54px', transform: `translateX(${1080 - (t - a) * 260}px)` }}>{ticker}</div>
      </div>
    </div>
  );
};

const Emergency: React.FC<{ t: number }> = ({ t }) => {
  const a = B('governos') - 0.05, b = B('redes') - 0.1;
  const calc = clamp01((t - W('governos', 'calcular') + 0.2) / 2.5);
  return (
    <Enter t={t} a={a} b={b} style={{ top: 300, left: 60, right: 60 }}>
      <Card title="REUNIÃO DE EMERGÊNCIA" accent={C.red} t={t} rows={[
        ['governos', 'sessão extraordinária', C.white, a + 0.2],
        ['observatórios', 'monitoramento 24h', C.white, a + 0.6],
      ]} />
      <div style={{ marginTop: 18, background: C.glass, border: `2px solid ${C.line}`, borderRadius: 18, padding: '18px 26px', opacity: clamp01((t - W('governos', 'astrônomos') + 0.1) / 0.3) }}>
        <div style={{ fontFamily: MONO, fontSize: 27, color: C.cyan, letterSpacing: 3 }}>CALCULANDO A TRAJETÓRIA... {Math.round(calc * 100)}%</div>
        <div style={{ marginTop: 12, height: 14, borderRadius: 7, background: 'rgba(255,255,255,.12)' }}>
          <div style={{ height: 14, borderRadius: 7, width: `${calc * 100}%`, background: `linear-gradient(90deg, ${C.cyan}, ${C.red})` }} />
        </div>
      </div>
    </Enter>
  );
};

// ---------- redes sociais ----------
const POSTS: [string, string, string, string][] = [
  ['@astro_news', 'Telescópios confirmam: estrela de nêutrons a caminho do Sistema Solar', '#4f9dff', 'redes'],
  ['@ciencia_agora', 'O que é uma estrela de nêutrons? Entenda em 1 minuto', '#5be38a', 'redes'],
  ['@verdade_oculta', 'ISSO É MENTIRA! Não acreditem em tudo o que veem!!', '#ff3b4f', 'mentira'],
  ['@familia_prevenida', 'Comprando enlatados e água. Melhor prevenir...', '#ffc24b', 'mentira'],
];
const Feed: React.FC<{ t: number }> = ({ t }) => {
  const a = B('redes') - 0.05, b = B('perturba') - 0.1;
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  const times = [W('redes', 'vídeos'), W('redes', 'notícias'), W('mentira', 'mentira') - 0.4, W('mentira', 'estocar') - 0.4];
  const views = 2.1 + (t - a) * 1.9;
  return (
    <div style={{ position: 'absolute', top: 260, left: 60, right: 60, opacity: o }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <Tag text="#ESTRELADENÊUTRONS · EM ALTA" color={C.cyan} size={28} />
        <div style={{ fontFamily: MONO, fontSize: 28, color: C.gold }}>{fmt(views, 1)} mi views</div>
      </div>
      {POSTS.map(([user, text, color], i) => {
        const k = clamp01((t - times[i] + 0.1) / 0.35);
        if (k <= 0) return null;
        const fake = i === 2;
        return (
          <div key={i} style={{ display: 'flex', gap: 18, alignItems: 'flex-start', background: 'rgba(250,250,255,.94)', borderRadius: 20, padding: '16px 22px', marginBottom: 12, opacity: k, transform: `translateY(${(1 - ease.outBack(k)) * 50}px) rotate(${fake ? -1.5 : 0}deg)`, border: fake ? `4px solid ${C.red}` : 'none' }}>
            <div style={{ width: 58, height: 58, borderRadius: 29, background: color, flex: 'none' }} />
            <div>
              <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 26, color: '#555' }}>{user}</div>
              <div style={{ fontFamily: BODY, fontWeight: 700, fontSize: 31, color: '#111', lineHeight: 1.2 }}>{text}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

// ---------- aproximação ----------
const Influence: React.FC<{ t: number }> = ({ t }) => {
  const a = B('influencia') - 0.05, b = B('serios') - 0.1;
  const v = phase(t, a, E('influencia'));
  const col = v < 0.5 ? C.gold : C.red;
  return (
    <Enter t={t} a={a} b={b} style={{ top: 300, left: 60, right: 60 }}>
      <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderRadius: 22, padding: '22px 30px' }}>
        <div style={{ fontFamily: MONO, fontSize: 28, color: col, letterSpacing: 4 }}>INFLUÊNCIA GRAVITACIONAL</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          {Array.from({ length: 16 }, (_, i) => (
            <div key={i} style={{ flex: 1, height: 44, borderRadius: 6, background: i / 16 < v ? (i < 6 ? C.gold : i < 11 ? C.orange : C.red) : 'rgba(255,255,255,.1)' }} />
          ))}
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 34, color: C.white, marginTop: 12 }}>{v < 0.5 ? 'aumentando...' : 'PREOCUPANTE'}</div>
      </div>
    </Enter>
  );
};

const Orbits: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={B('orbitas') - 0.05} b={B('tempo') - 0.1} style={{ top: 300, left: 60, right: 60 }}>
    <Card title="ÓRBITAS AFETADAS" accent={C.red} t={t} rows={[
      ['Netuno', 'desviando', C.red, W('orbitas', 'órbitas') - 0.1],
      ['Urano', 'desviando', C.red, W('orbitas', 'órbitas') + 0.3],
      ['Saturno', 'instável', C.orange, W('orbitas', 'sofrer') - 0.1],
      ['Terra', 'em observação', C.gold, W('orbitas', 'alterações') - 0.1],
    ]} />
  </Enter>
);

const Tracking: React.FC<{ t: number }> = ({ t }) => {
  const a = B('tempo') - 0.05, b = B('ceu') - 0.1;
  const d = lerp(9.8, 3.1, phase(t, a, b, (x) => x));
  return (
    <Enter t={t} a={a} b={b} style={{ top: 300, left: 60, right: 60 }}>
      <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderRadius: 22, padding: '22px 30px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: MONO, fontSize: 28, color: C.red, letterSpacing: 4 }}><Dot t={t} /> RASTREAMENTO EM TEMPO REAL</div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 16, marginTop: 10 }}>
          <div style={{ fontFamily: HEAD, fontSize: 120, color: C.white, lineHeight: 1 }}>{fmt(d, 2)}</div>
          <div style={{ fontFamily: MONO, fontSize: 30, color: C.dim }}>UA da Terra</div>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 24, color: C.dim }}>1 UA = distância Terra–Sol</div>
      </div>
      <div style={{ marginTop: 16, display: 'inline-block', opacity: clamp01((t - W('tempo', 'governos') + 0.1) / 0.3) }}>
        <Tag text="GOVERNOS: “MANTENHAM A CALMA”" color={C.gold} size={30} />
      </div>
    </Enter>
  );
};

// ---------- céu ----------
const Skyline: React.FC<{ t: number }> = ({ t }) => {
  const a = B('ceu') - 0.1, b = B('mare') - 0.1;
  const o = win(t, a, b, 0.2, 0.2) * (1 - phase(t, W('problema', 'pequena') - 0.3, W('problema', 'pequena') + 0.5));
  if (o <= 0) return null;
  const bld = [[0, 230], [90, 320], [170, 180], [240, 400], [330, 260], [420, 340], [500, 200], [560, 450], [660, 290], [740, 220], [820, 380], [910, 250], [990, 330]];
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity: o }}>
      <defs><linearGradient id="hz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0b1a40" stopOpacity="0" /><stop offset="1" stopColor="#1a2c5a" stopOpacity="0.9" /></linearGradient></defs>
      <rect x={0} y={1350} width={1080} height={570} fill="url(#hz)" />
      {bld.map(([x, h], i) => <rect key={i} x={x} y={1920 - h} width={92} height={h} fill="#03050c" />)}
      {bld.map(([x, h], i) => Array.from({ length: 10 }, (_, k) => {
        const lit = ((i * 7 + k * 13) % 5) < 2;
        return lit ? <rect key={`${i}-${k}`} x={x + 14 + (k % 3) * 24} y={1920 - h + 22 + Math.floor(k / 3) * 34} width={10} height={14} fill="#ffcf7a" opacity={0.7} /> : null;
      }))}
      {/* pessoas olhando para cima */}
      {[180, 260, 300, 620, 700, 880].map((x, i) => (
        <g key={i} transform={`translate(${x}, ${1920 - 60})`} fill="#000">
          <circle cx={0} cy={-120} r={22} />
          <rect x={-26} y={-96} width={52} height={110} rx={20} />
        </g>
      ))}
    </svg>
  );
};

const Reticle: React.FC<{ t: number }> = ({ t }) => {
  const a = W('problema', 'pequena') - 0.3, b = B('mare') - 0.1;
  const o = win(t, a, b, 0.3, 0.2);
  if (o <= 0) return null;
  const k = ease.outExpo(clamp01((t - a) / 0.8));
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o }}>
      <div style={{ position: 'absolute', left: 540 - 220, top: 760 - 220, width: 440, height: 440, borderRadius: '50%', border: `3px solid ${C.cyan}aa`, transform: `scale(${2 - k})` }} />
      <div style={{ position: 'absolute', left: 540 - 300, top: 759, width: 600, height: 2, background: `${C.cyan}66` }} />
      <div style={{ position: 'absolute', left: 539, top: 760 - 300, width: 2, height: 600, background: `${C.cyan}66` }} />
      <div style={{ position: 'absolute', top: 1060, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: clamp01((t - W('problema', 'difícil') + 0.1) / 0.3) }}>
        <Tag text="QUASE INVISÍVEL A OLHO NU" color={C.cyan} size={32} />
      </div>
    </div>
  );
};

// ---------- perigo ----------
const Tides: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={W('mare', 'forças') - 0.1} b={B('radiacao') - 0.1} style={{ top: 300, left: 60, right: 60 }}>
    <Card title="FORÇAS DE MARÉ" accent={C.red} t={t} rows={[
      ['o planeta', 'se deforma', C.orange, W('mare', 'deformações') - 0.1],
      ['terremotos', 'extremos', C.red, W('mare', 'terremotos') - 0.1],
      ['oceanos', 'fora do lugar', C.cyan, W('mare', 'oceanos') - 0.1],
    ]} />
  </Enter>
);

const Radiation: React.FC<{ t: number }> = ({ t }) => {
  const a = W('radiacao', 'radiação') - 0.15, b = B('tv') - 0.1;
  const o = win(t, a, b, 0.2, 0.3);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.5));
  const blink = Math.sin(t * 10) > 0 ? 1 : 0.6;
  return (
    <div style={{ position: 'absolute', top: 320, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ display: 'inline-block', transform: `scale(${k})`, border: `6px solid ${C.gold}`, borderRadius: 24, padding: '18px 40px', background: 'rgba(30,20,0,.7)', boxShadow: `0 0 50px ${C.gold}66` }}>
        <div style={{ fontFamily: HEAD, fontSize: 110, color: C.gold, lineHeight: 1, opacity: blink }}>RADIAÇÃO</div>
        <div style={{ fontFamily: MONO, fontSize: 30, color: C.white, letterSpacing: 4, marginTop: 8 }}>AMEAÇA À VIDA</div>
      </div>
    </div>
  );
};

const Quote: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={W('tv', 'cientistas') - 0.1} b={B('calculos') - 0.1} style={{ top: 330, left: 70, right: 70 }}>
    <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 58, lineHeight: 1.15, color: C.white, textShadow: '0 4px 20px rgba(0,0,0,.9)' }}>
      “Ninguém sabe exatamente o que vai acontecer.”
    </div>
    <div style={{ fontFamily: MONO, fontSize: 28, color: C.dim, marginTop: 14 }}>— cientistas, em rede nacional</div>
  </Enter>
);

const Calcs: React.FC<{ t: number }> = ({ t }) => {
  const a = B('calculos') - 0.05, b = B('pior2') - 0.1;
  const dig = (seed: number, n: number) => Array.from({ length: n }, (_, i) => String((Math.floor(t * 18) * (7 + seed) + i * 13 + seed * 5) % 10)).join('');
  return (
    <Enter t={t} a={a} b={b} style={{ top: 300, left: 60, right: 60 }}>
      <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderRadius: 22, padding: '22px 30px', fontFamily: MONO }}>
        <div style={{ fontSize: 28, color: C.cyan, letterSpacing: 4, marginBottom: 12 }}>ÚLTIMOS CÁLCULOS</div>
        {[['distância mínima', `${dig(1, 1)},${dig(2, 2)} UA`], ['velocidade', `${dig(3, 3)} km/s`], ['risco para a Terra', 'CALCULANDO...']].map(([k, v], i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 32, padding: '8px 0', borderTop: i ? `1px solid ${C.line}` : 'none' }}>
            <span style={{ color: C.dim }}>{k}</span><span style={{ color: i === 2 ? C.red : C.white }}>{v}</span>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 16, display: 'inline-block', opacity: clamp01((t - W('calculos', 'milhões') + 0.1) / 0.3) }}>
        <Tag text={`${fmt(lerp(120, 980, phase(t, a, b, (x) => x)))} MILHÕES ASSISTINDO`} color={C.gold} size={30} />
      </div>
    </Enter>
  );
};

// ---------- pior cenário ----------
const OrbitAlert: React.FC<{ t: number }> = ({ t }) => (
  <Center t={t} a={W('destruir', 'órbita') - 0.1} b={DESTROY()} top={320}>
    <Tag text="ÓRBITA DA TERRA ALTERADA" color={C.red} size={36} solid />
  </Center>
);

const SignalLost: React.FC<{ t: number }> = ({ t }) => {
  const a = DESTROY() + 0.35, b = B('absurda') - 0.1;
  const o = win(t, a, b, 0.1, 0.3);
  if (o <= 0) return null;
  const g = Math.sin(t * 70) * 8 * (Math.sin(t * 3) > 0.6 ? 1 : 0.2);
  return (
    <div style={{ position: 'absolute', top: 340, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: HEAD, fontSize: 120, color: C.white, transform: `translateX(${g}px)`, textShadow: `${-g}px 0 ${C.red}, ${g}px 0 ${C.cyan}` }}>SINAL PERDIDO</div>
    </div>
  );
};

const SizeMass: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={W('absurda', 'apenas') - 0.1} b={B('ameaca') - 0.1} style={{ top: 300, left: 60, right: 60 }}>
    <Card title="PEQUENA, MAS..." accent={C.cyan} t={t} rows={[
      ['tamanho', '≈ uma cidade grande', C.cyan, W('absurda', 'apenas') - 0.1],
      ['massa', 'maior que a do Sol', C.gold, W('absurda', 'massa') - 0.1],
      ['1 colher de chá', '≈ bilhões de toneladas', C.red, W('absurda', 'absurda') + 0.2],
    ]} />
  </Enter>
);

const Moral: React.FC<{ t: number }> = ({ t }) => {
  const a = W('ameaca', 'ameaça') - 0.15, b = B('final') - 0.1;
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.6));
  return (
    <div style={{ position: 'absolute', top: 330, left: 60, right: 60, textAlign: 'center', opacity: o, transform: `scale(${0.85 + 0.15 * k})` }}>
      <div style={{ fontFamily: HEAD, fontSize: 96, lineHeight: 1.05, color: C.white, textShadow: '0 0 30px rgba(0,0,0,.9)' }}>
        UMA AMEAÇA NÃO PRECISA SER <span style={{ color: C.red }}>GIGANTE</span>
      </div>
    </div>
  );
};

const EndCard: React.FC<{ t: number }> = ({ t }) => {
  const a = W('final', 'existem') - 0.1;
  const o = clamp01((t - a) / 0.4) * clamp01((VO_END + TAIL - t) / 0.6);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.6));
  const sub = clamp01((t - VO_END - 0.2) / 0.5);
  return (
    <div style={{ position: 'absolute', top: 300, left: 40, right: 40, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: HEAD, fontSize: 108, lineHeight: 1.05, color: C.white, transform: `scale(${0.75 + 0.25 * k})`, textShadow: '0 0 40px rgba(120,180,255,.4)' }}>
        QUANTOS <span style={{ color: C.cyan }}>AINDA NÃO</span><br />DESCOBRIMOS?
      </div>
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 5, color: C.gold, marginTop: 40, opacity: sub }}>SIGA PARA MAIS MISTÉRIOS DO UNIVERSO</div>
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
  if (t < E('titulo') + 0.3) return null; // o título já está na tela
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
          background: i === cur ? C.red : 'transparent', color: C.white,
          textShadow: i === cur ? '0 2px 0 rgba(0,0,0,.25)' : '0 4px 0 rgba(0,0,0,.6), 0 0 20px rgba(0,0,0,.8)',
          boxShadow: i === cur ? '0 6px 0 rgba(0,0,0,.3)' : 'none' }}>{w.w}</span>
      ))}
    </div>
  );
};

export const Overlay: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: 'none' }}>
    <Skyline t={t} />
    <Progress t={t} />
    <Chapter t={t} />
    {/* 01 */}
    <Title t={t} />
    <Morning t={t} />
    <NSCard t={t} />
    <Center t={t} a={W('pior', 'vindo') - 0.15} b={B('telescopios') - 0.1} top={330}>
      <Tag text="EM ROTA PARA O SISTEMA SOLAR" color={C.red} size={36} solid />
    </Center>
    {/* 02 */}
    <Telescope t={t} />
    <News t={t} a={B('noticia') - 0.05} b={B('redes') - 0.1} head="ESTRELA DE NÊUTRONS SE APROXIMA DO SISTEMA SOLAR" ticker="GOVERNOS CONVOCAM REUNIÕES DE EMERGÊNCIA  ·  ASTRÔNOMOS CALCULAM A TRAJETÓRIA  ·  OBJETO TEM MAIS MASSA QUE O SOL  ·  " />
    <Emergency t={t} />
    {/* 03 */}
    <Feed t={t} />
    <Center t={t} a={W('perturba', 'perturbando') - 0.15} b={B('influencia') - 0.1} top={330}>
      <Tag text="OBJETOS DISTANTES SAINDO DE ÓRBITA" color={C.orange} size={34} />
    </Center>
    <Influence t={t} />
    {/* 04 */}
    <Center t={t} a={B('serios') - 0.05} b={B('orbitas') - 0.1} top={330}>
      <Tag text="EFEITOS CADA VEZ MAIS SÉRIOS" color={C.red} size={36} solid />
    </Center>
    <Orbits t={t} />
    <Tracking t={t} />
    <Reticle t={t} />
    {/* 05 */}
    <Tides t={t} />
    <Radiation t={t} />
    <News t={t} a={B('tv') - 0.05} b={B('calculos') - 0.1} live head="CIENTISTAS NÃO SABEM O QUE VAI ACONTECER COM O PLANETA" ticker="ESTRELA DE NÊUTRONS CADA VEZ MAIS PERTO  ·  FORÇAS DE MARÉ JÁ SÃO SENTIDAS  ·  POPULAÇÃO ACOMPANHA OS CÁLCULOS  ·  " />
    <Quote t={t} />
    <Calcs t={t} />
    {/* 06 */}
    <OrbitAlert t={t} />
    <SignalLost t={t} />
    <SizeMass t={t} />
    <Moral t={t} />
    <EndCard t={t} />
    {t < VO_END + 0.5 && <Captions t={t} />}
  </AbsoluteFill>
);
