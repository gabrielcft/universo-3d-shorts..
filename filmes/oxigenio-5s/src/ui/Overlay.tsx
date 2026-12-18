// Camada de informações na tela (HTML por cima do 3D): relógio dos 5 segundos, composição do ar,
// barômetro, listas, contadores, cartões e legendas faladas.
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { LINES, B, E, W, VO_END, TAIL, clamp01, ease, phase, window as win, lerp } from '../timeline';
import { GONE, BACK, STORY, O2 } from '../three/Scenes';

const C = {
  cyan: '#4fe3ff', blue: '#4f8cff', orange: '#ff7a2f', gold: '#ffc24b', red: '#ff4a4a', green: '#5be38a', white: '#ffffff', dim: 'rgba(255,255,255,.66)',
  glass: 'rgba(6,10,26,.72)', line: 'rgba(255,255,255,.16)',
};
const MONO = "'JetBrains Mono', monospace";
const HEAD = "'Anton', 'Inter', sans-serif";
const BODY = "'Inter', sans-serif";
const fmt = (n: number, d = 0) => n.toFixed(d).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const O2t: React.FC = () => <span>O<span style={{ fontSize: '0.62em', verticalAlign: '-0.18em' }}>2</span></span>;

const Enter: React.FC<{ t: number; a: number; b: number; dy?: number; style?: React.CSSProperties; children: React.ReactNode }> = ({ t, a, b, dy = 40, style, children }) => {
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.5));
  return <div style={{ position: 'absolute', opacity: o, transform: `translateY(${(1 - k) * dy}px)`, ...style }}>{children}</div>;
};
const Panel: React.FC<{ title: React.ReactNode; accent?: string; children: React.ReactNode }> = ({ title, accent = C.cyan, children }) => (
  <div style={{ background: C.glass, border: `2px solid ${C.line}`, borderLeft: `8px solid ${accent}`, borderRadius: 22, padding: '22px 30px' }}>
    <div style={{ fontFamily: MONO, fontSize: 28, letterSpacing: 4, color: accent, marginBottom: 12 }}>{title}</div>
    {children}
  </div>
);
const Row: React.FC<{ k: React.ReactNode; v: React.ReactNode; c?: string; o?: number; first?: boolean; strike?: number }> = ({ k, v, c = C.white, o = 1, first, strike = 0 }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 30, fontFamily: BODY, fontSize: 34, padding: '7px 0', borderTop: first ? 'none' : `1px solid ${C.line}`, opacity: o, transform: `translateX(${(1 - o) * 30}px)`, position: 'relative' }}>
    <span style={{ color: C.dim }}>{k}</span><span style={{ color: c, fontWeight: 800, textAlign: 'right' }}>{v}</span>
    {strike > 0 && <div style={{ position: 'absolute', left: 0, top: '50%', height: 4, width: `${strike * 100}%`, background: C.red, boxShadow: `0 0 10px ${C.red}` }} />}
  </div>
);
const Tag: React.FC<{ children: React.ReactNode; color?: string; size?: number; solid?: boolean }> = ({ children, color = C.white, size = 30, solid }) => (
  <div style={{ fontFamily: MONO, fontSize: size, letterSpacing: 3, color: solid ? '#fff' : color, background: solid ? color : C.glass, border: `2px solid ${color}88`, borderRadius: 12, padding: '8px 16px', whiteSpace: 'nowrap' }}>{children}</div>
);
const Center: React.FC<{ t: number; a: number; b: number; top: number; children: React.ReactNode }> = ({ t, a, b, top, children }) => (
  <Enter t={t} a={a} b={b} style={{ top, left: 0, right: 0, display: 'flex', justifyContent: 'center' }}>{children}</Enter>
);
const at = (t: number, s: number) => clamp01((t - s) / 0.25);

// ---------- capítulos ----------
const CHAPTERS: [string, string, () => number][] = [
  ['01', 'O COMEÇO DO CAOS', () => B('imagine')],
  ['02', 'AS PESSOAS', () => B('ninguem')],
  ['03', 'AS CHAMAS', () => B('chamas')],
  ['04', 'OS AVIÕES', () => B('ceu')],
  ['05', 'OS OCEANOS', () => B('oceanos')],
  ['06', 'O OXIGÊNIO VOLTA', () => B('retorna')],
];
const Chapter: React.FC<{ t: number }> = ({ t }) => {
  let i = -1;
  CHAPTERS.forEach((c, k) => { if (t >= c[2]() - 0.1) i = k; });
  if (i < 0 || t > B('final') - 0.1) return null;
  const [num, name, s] = CHAPTERS[i];
  const k = ease.outExpo(clamp01((t - s()) / 0.6));
  return (
    <div style={{ position: 'absolute', top: 150, left: 70, display: 'flex', alignItems: 'center', gap: 22, opacity: k }}>
      <div style={{ fontFamily: MONO, fontSize: 30, color: C.cyan, border: `2px solid ${C.cyan}`, borderRadius: 10, padding: '4px 12px' }}>{num}</div>
      <div style={{ height: 2, width: 50 * k, background: C.cyan }} />
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 5, color: C.white, clipPath: `inset(0 ${100 - k * 100}% 0 0)` }}>{name}</div>
    </div>
  );
};
const Progress: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: 'absolute', top: 0, left: 0, height: 8, width: `${(t / (VO_END + TAIL)) * 100}%`, background: `linear-gradient(90deg, ${C.blue}, ${C.cyan})` }} />
);

/** relógio dos 5 segundos (tempo "da história", não do vídeo) */
const Clock: React.FC<{ t: number }> = ({ t }) => {
  const a = GONE() - 0.2, b = B('magica') - 0.1;
  const o = win(t, a, b, 0.3, 0.4);
  if (o <= 0) return null;
  const s = STORY(t), done = t > BACK() - 0.05;
  const col = done ? C.green : C.red;
  return (
    <div style={{ position: 'absolute', top: 205, right: 60, opacity: o, textAlign: 'right' }}>
      <div style={{ fontFamily: MONO, fontSize: 24, letterSpacing: 3, color: col }}>{done ? 'OXIGÊNIO DE VOLTA' : 'SEM OXIGÊNIO'}</div>
      <div style={{ fontFamily: HEAD, fontSize: 76, color: C.white, lineHeight: 1 }}>{fmt(s, 1)}<span style={{ fontSize: 40, color: C.dim }}> / 5 s</span></div>
      <div style={{ width: 300, height: 10, borderRadius: 5, background: 'rgba(255,255,255,.14)', marginTop: 6, marginLeft: 'auto' }}>
        <div style={{ width: `${(s / 5) * 100}%`, height: 10, borderRadius: 5, background: col, boxShadow: `0 0 12px ${col}` }} />
      </div>
    </div>
  );
};

// ---------- abertura ----------
const Title: React.FC<{ t: number }> = ({ t }) => {
  const a = 0.15, b = E('titulo') + 0.4;
  const o = win(t, a, b, 0.25, 0.35);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.6));
  const five = ease.outBack(clamp01((t - W('titulo', 'cinco') + 0.1) / 0.4));
  return (
    <div style={{ position: 'absolute', top: 280, left: 40, right: 40, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 10, color: C.cyan, marginBottom: 14 }}>E SE...</div>
      <div style={{ fontFamily: HEAD, fontSize: 112, lineHeight: 1.03, color: C.white, transform: `scale(${0.75 + 0.25 * k})`, textShadow: '0 0 40px rgba(0,0,0,.8)' }}>
        TODO O <span style={{ color: C.cyan }}>OXIGÊNIO</span><br />DA TERRA<br />DESAPARECESSE
      </div>
      <div style={{ display: 'inline-block', marginTop: 20, fontFamily: HEAD, fontSize: 96, color: '#fff', background: C.red, borderRadius: 18, padding: '6px 34px', transform: `scale(${five})` }}>POR 5 SEGUNDOS?</div>
    </div>
  );
};

/** composição do ar (o O₂ zera quando some) */
const AirMix: React.FC<{ t: number }> = ({ t }) => {
  const a = W('imagine', 'todo') + 0.1, b = B('respirando') - 0.1;
  const o2 = O2(t) * 21;
  return (
    <Enter t={t} a={a} b={b} style={{ top: 330, left: 60, right: 60 }}>
      <Panel title="DO QUE O AR É FEITO" accent={C.cyan}>
        {[['nitrogênio (N₂)', 78, C.blue], ['oxigênio (O₂)', o2, C.red], ['argônio e outros', 1, '#c79bff']].map(([k, v, c], i) => (
          <div key={i} style={{ marginTop: i ? 14 : 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: BODY, fontSize: 32 }}>
              <span style={{ color: C.dim }}>{k}</span>
              <span style={{ color: c as string, fontWeight: 800 }}>{fmt(v as number, 0)}%</span>
            </div>
            <div style={{ height: 14, borderRadius: 7, background: 'rgba(255,255,255,.1)', marginTop: 6 }}>
              <div style={{ width: `${((v as number) / 78) * 100}%`, height: 14, borderRadius: 7, background: c as string }} />
            </div>
          </div>
        ))}
      </Panel>
    </Enter>
  );
};

const Reserve: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={B('reserva') - 0.05} b={B('pressao') - 0.1} style={{ top: 330, left: 60, right: 60 }}>
    <Panel title={<>RESERVA DE <O2t /> NO CORPO</>} accent={C.red}>
      <Row first k="no sangue" v="hemoglobina" c={C.red} o={at(t, W('reserva', 'sangue') - 0.1)} />
      <Row k="nos músculos" v="mioglobina" c={C.orange} o={at(t, W('reserva', 'tecidos') - 0.1)} />
      <Row k="dá para" v="alguns minutos" c={C.green} o={at(t, W('reserva', 'tecidos') + 0.4)} />
    </Panel>
  </Enter>
);

const Barometer: React.FC<{ t: number }> = ({ t }) => {
  const a = B('pressao') - 0.05, b = B('ouvidos') - 0.1;
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  const drop = phase(t, W('pressao', 'cairia') - 0.2, W('pressao', 'drasticamente') + 0.8);
  const p = lerp(1013, 800, drop);
  const ang = lerp(-60, 60, (1013 - p) / 260);
  return (
    <div style={{ position: 'absolute', top: 330, left: 60, right: 60, opacity: o }}>
      <Panel title="PRESSÃO ATMOSFÉRICA" accent={drop > 0.5 ? C.red : C.cyan}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
          <svg width={200} height={130} viewBox="-100 -100 200 130">
            <path d="M -86 0 A 86 86 0 0 1 86 0" fill="none" stroke="rgba(255,255,255,.2)" strokeWidth={14} />
            <path d="M 50 -70 A 86 86 0 0 1 86 0" fill="none" stroke={C.red} strokeWidth={14} />
            <line x1={0} y1={0} x2={0} y2={-78} stroke="#fff" strokeWidth={6} strokeLinecap="round" transform={`rotate(${ang})`} />
            <circle r={10} fill="#fff" />
          </svg>
          <div>
            <div style={{ fontFamily: HEAD, fontSize: 96, color: C.white, lineHeight: 1 }}>{fmt(p)}</div>
            <div style={{ fontFamily: MONO, fontSize: 28, color: C.dim }}>hPa · {drop > 0.05 ? `−${fmt(drop * 21)}%` : 'nível do mar'}</div>
          </div>
        </div>
        <div style={{ fontFamily: BODY, fontSize: 30, color: C.gold, marginTop: 10, opacity: at(t, W('pressao', 'aproximadamente') - 0.2) }}>≈ subir de repente a ~2.000 m de altitude</div>
      </Panel>
    </div>
  );
};

/** contador de pessoas no planeta */
const People: React.FC<{ t: number }> = ({ t }) => {
  const a = B('suficientes') - 0.05, b = B('ninguem') - 0.1;
  const o = win(t, a, b, 0.25, 0.3);
  if (o <= 0) return null;
  const n = lerp(0, 8, phase(t, a + 0.3, a + 1.6, ease.out));
  const k = ease.outBack(clamp01((t - a) / 0.5));
  return (
    <div style={{ position: 'absolute', top: 300, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 6, color: C.dim }}>HUMANIDADE</div>
      <div style={{ fontFamily: HEAD, fontSize: 160, lineHeight: 1.05, color: C.white, transform: `scale(${0.7 + 0.3 * k})`, textShadow: '0 0 40px rgba(0,0,0,.8)' }}>{fmt(n, 1)} <span style={{ fontSize: 90 }}>BILHÕES</span></div>
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 5, color: C.white }}>DE PESSOAS</div>
    </div>
  );
};
/** "?!" quando a pessoa percebe que o ar não tem oxigênio */
const Huh: React.FC<{ t: number }> = ({ t }) => {
  const a = W('respirando', 'perceber') - 0.05, b = B('suficientes') - 0.1;
  const o = win(t, a, b, 0.1, 0.25);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.35));
  return (
    <div style={{ position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ display: 'inline-block', fontFamily: HEAD, fontSize: 200, color: C.red, transform: `scale(${k}) rotate(${Math.sin(t * 20) * 4}deg)`, textShadow: '0 8px 0 rgba(0,0,0,.35)' }}>?!</div>
      <div style={{ marginTop: 10, opacity: at(t, W('respirando', 'não') - 0.1) }}><Tag color={C.red} size={40} solid>AR SEM <O2t /></Tag></div>
    </div>
  );
};

// ---------- chamas ----------
const FIRE: [string, string][] = [['fogões', 'Fogões'], ['velas', 'velas'], ['incêndios florestais', 'incêndios'], ['explosões de combustão', 'explosões']];
const FireList: React.FC<{ t: number }> = ({ t }) => {
  const a = B('fogoes') - 0.05, b = B('milhoes') - 0.1;
  const out = phase(t, W('fogo', 'conseguiria') - 0.3, E('fogo'));
  return (
    <Enter t={t} a={a} b={b} style={{ top: 330, left: 60, right: 60 }}>
      <Panel title={<>TUDO ISSO PRECISA DE <O2t /></>} accent={C.orange}>
        {FIRE.map(([k, w], i) => <Row key={i} first={!i} k={k} v={out > 0.5 ? 'APAGA' : 'queima'} c={out > 0.5 ? C.dim : C.orange} o={at(t, W('fogoes', w) - 0.1)} strike={clamp01(out * 1.5 - i * 0.15)} />)}
        <div style={{ fontFamily: MONO, fontSize: 26, color: C.dim, marginTop: 10, opacity: at(t, W('fogoes', 'oxidante') - 0.3) }}>combustível + <O2t /> → fogo</div>
      </Panel>
    </Enter>
  );
};
const BigCount: React.FC<{ t: number; a: number; b: number; top?: string; mid: React.ReactNode; sub: string; color?: string }> = ({ t, a, b, top = '', mid, sub, color = C.white }) => {
  const o = win(t, a, b, 0.25, 0.3);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.5));
  return (
    <div style={{ position: 'absolute', top: 330, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      {top && <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 6, color: C.dim }}>{top}</div>}
      <div style={{ fontFamily: HEAD, fontSize: 150, lineHeight: 1.05, color, transform: `scale(${0.7 + 0.3 * k})`, textShadow: '0 0 40px rgba(0,0,0,.8)' }}>{mid}</div>
      <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 5, color: C.white }}>{sub}</div>
    </div>
  );
};
const Engine: React.FC<{ t: number }> = ({ t }) => {
  const a = W('motores', 'porque') - 0.1, b = B('ceu') - 0.1;
  const fail = at(t, W('motores', 'falhar') - 0.1);
  return (
    <Enter t={t} a={a} b={b} style={{ top: 330, left: 60, right: 60 }}>
      <Panel title="MOTOR A COMBUSTÃO" accent={fail > 0.5 ? C.red : C.gold}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontFamily: HEAD, fontSize: 60 }}>
          <span style={{ color: C.gold }}>GASOLINA</span><span style={{ color: C.dim }}>+</span>
          <span style={{ color: C.red, textDecoration: fail > 0.5 ? 'line-through' : 'none' }}><O2t /></span>
          <span style={{ color: C.dim }}>=</span>
          <span style={{ color: fail > 0.5 ? C.red : C.green }}>{fail > 0.5 ? 'FALHA' : 'MOVIMENTO'}</span>
        </div>
      </Panel>
    </Enter>
  );
};

// ---------- aviões ----------
const PlaneCard: React.FC<{ t: number }> = ({ t }) => {
  const a = B('potencia') - 0.05, b = B('oceanos') - 0.1;
  return (
    <Enter t={t} a={a} b={b} style={{ top: 330, left: 60, right: 60 }}>
      <Panel title="CABINE · ALERTA" accent={C.red}>
        <Row first k="motores" v={t > W('potencia', 'perderiam') ? 'SEM POTÊNCIA' : 'normal'} c={t > W('potencia', 'perderiam') ? C.red : C.green} />
        <Row k="velocidade" v="ainda alta" c={C.gold} o={at(t, W('pilotos', 'velocidade') - 0.1)} />
        <Row k="sustentação" v="planando" c={C.cyan} o={at(t, W('pilotos', 'sustentação') - 0.1)} />
        <Row k="pilotos" v="no controle" c={C.green} o={at(t, W('pilotos', 'pilotos') - 0.1)} />
      </Panel>
    </Enter>
  );
};

// ---------- oceanos ----------
const Ocean: React.FC<{ t: number }> = ({ t }) => {
  const a = W('peixes', 'dissolvido') - 0.2, b = B('processos') - 0.1;
  const gone = at(t, W('sofreriam', 'desaparecesse') - 0.1);
  return (
    <Enter t={t} a={a} b={b} style={{ top: 330, left: 60, right: 60 }}>
      <Panel title={<><O2t /> DISSOLVIDO NA ÁGUA</>} accent={gone > 0.5 ? C.red : C.cyan}>
        <div style={{ fontFamily: BODY, fontSize: 34, color: C.white }}>Os peixes "respiram" pelas brânquias o <O2t /> que está misturado na água.</div>
        <div style={{ marginTop: 14, opacity: gone }}><Tag color={C.red} size={28} solid>SEM OXIGÊNIO → SOFRIMENTO IMEDIATO</Tag></div>
      </Panel>
    </Enter>
  );
};
const Processes: React.FC<{ t: number }> = ({ t }) => {
  const a = B('processos') - 0.05, b = B('retorna') - 0.1;
  const items = ['respiração celular', 'combustão', 'oxidação', 'metabolismo'];
  return (
    <Enter t={t} a={a} b={b} style={{ top: 330, left: 60, right: 60 }}>
      <Panel title="PROCESSOS INTERROMPIDOS" accent={C.gold}>
        {items.map((k, i) => <Row key={i} first={!i} k={k} v="pausado" c={C.gold} o={at(t, a + 0.5 + i * 0.6)} />)}
      </Panel>
    </Enter>
  );
};

// ---------- volta ----------
const Back: React.FC<{ t: number }> = ({ t }) => {
  const a = BACK() - 0.1, b = B('normal') - 0.1;
  const o = win(t, a, b, 0.2, 0.3);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.5));
  return (
    <div style={{ position: 'absolute', top: 360, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: HEAD, fontSize: 150, color: C.green, transform: `scale(${0.6 + 0.4 * k})`, textShadow: '0 0 40px rgba(91,227,138,.5)' }}><O2t /> VOLTOU</div>
    </div>
  );
};
const Restore: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={B('normal') - 0.05} b={B('magica') - 0.1} style={{ top: 330, left: 60, right: 60 }}>
    <Panel title="VOLTANDO AO NORMAL" accent={C.green}>
      <Row first k="respiração" v="✓ normal" c={C.green} o={at(t, W('normal', 'respirar') - 0.1)} />
      <Row k="motores" v="✓ funcionam" c={C.green} o={at(t, W('normal', 'motores') - 0.1)} />
      <Row k="chamas" v="podem reacender" c={C.orange} o={at(t, W('normal', 'chamas') - 0.1)} />
    </Panel>
  </Enter>
);
const After: React.FC<{ t: number }> = ({ t }) => (
  <Enter t={t} a={B('magica') - 0.05} b={B('detalhe') - 0.1} style={{ top: 330, left: 60, right: 60 }}>
    <Panel title="O QUE FICA DEPOIS" accent={C.red}>
      <Row first k="acidentes" v="durante a pane" c={C.red} o={at(t, W('acidentes', 'acidentes') - 0.1)} />
      <Row k="incêndios" v="apagados" c={C.orange} o={at(t, W('acidentes', 'incêndios') - 0.1)} />
      <Row k="transportes" v="falhas" c={C.gold} o={at(t, W('acidentes', 'transporte') - 0.1)} />
    </Panel>
  </Enter>
);
const Detail: React.FC<{ t: number }> = ({ t }) => {
  const a = W('detalhe', 'cinco') - 0.15, b = B('final') - 0.1;
  const o = win(t, a, b, 0.3, 0.3);
  if (o <= 0) return null;
  const k = ease.outBack(clamp01((t - a) / 0.5));
  return (
    <div style={{ position: 'absolute', top: 320, left: 0, right: 0, textAlign: 'center', opacity: o }}>
      <div style={{ fontFamily: HEAD, fontSize: 210, color: C.white, lineHeight: 1, transform: `scale(${0.6 + 0.4 * k})` }}>5 s</div>
      <div style={{ fontFamily: MONO, fontSize: 32, letterSpacing: 4, color: C.gold, opacity: at(t, W('detalhe', 'suficientes') - 0.2) }}>PARA PARAR O MUNDO MODERNO</div>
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
      <div style={{ fontFamily: HEAD, fontSize: 104, lineHeight: 1.05, color: C.white, transform: `scale(${0.75 + 0.25 * k})` }}>
        O MUNDO INTEIRO<br /><span style={{ color: C.cyan }}>SEM OXIGÊNIO</span><br />AO MESMO TEMPO?
      </div>
      <div style={{ fontFamily: MONO, fontSize: 30, letterSpacing: 5, color: C.gold, marginTop: 40, opacity: sub }}>SIGA PARA MAIS CURIOSIDADES</div>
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
  let cur = -1;
  c.words.forEach((w, i) => { if (t >= w.s - 0.03) cur = i; });
  return (
    <div style={{ position: 'absolute', top: 1400, left: 60, right: 60, transform: `translateY(-50%) scale(${0.92 + 0.08 * ease.outBack(pin)})`, opacity: pin, textAlign: 'center',
      fontFamily: HEAD, fontSize: 86, lineHeight: 1.15, textTransform: 'uppercase', letterSpacing: 1 }}>
      {c.words.map((w, i) => (
        <span key={i} style={{ display: 'inline-block', margin: '0 6px', padding: '2px 14px 0', borderRadius: 14,
          background: i === cur ? C.blue : 'transparent', color: C.white,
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
    <Clock t={t} />
    <Title t={t} />
    <AirMix t={t} />
    <People t={t} />
    <Center t={t} a={W('suficientes', 'destruir') - 0.1} b={B('ninguem') - 0.1} top={640}><Tag color={C.red} size={40} solid>5 SEGUNDOS BASTAM?</Tag></Center>
    <Huh t={t} />
    <Center t={t} a={W('ouvidos', 'desconforto') - 0.1} b={W('ouvidos', 'animais') - 0.3} top={1180}><Tag color={C.red} size={40} solid>PRESSÃO NOS OUVIDOS</Tag></Center>
    <Center t={t} a={W('ouvidos', 'animais') - 0.15} b={B('comeco') - 0.1} top={1180}><Tag color={C.orange} size={40} solid>ANIMAIS TAMBÉM</Tag></Center>
    <Center t={t} a={B('comeco') - 0.05} b={B('chamas') - 0.1} top={420}><div style={{ fontFamily: HEAD, fontSize: 120, color: C.white, textShadow: '0 0 40px rgba(0,0,0,.9)' }}>APENAS O <span style={{ color: C.red }}>COMEÇO</span></div></Center>
    <Center t={t} a={W('motores', 'falhar') - 0.1} b={W('motores', 'porque') - 0.15} top={1180}><Tag color={C.red} size={44} solid>MOTORES FALHANDO</Tag></Center>
    <Center t={t} a={W('cairiam', 'não') - 0.1} b={B('pilotos') - 0.1} top={1180}><Tag color={C.green} size={44} solid>NÃO CAEM NA HORA</Tag></Center>
    <Center t={t} a={W('pilotos', 'sustentação') - 0.1} b={W('pilotos', 'pilotos') - 0.4} top={1180}><Tag color={C.green} size={40}>↑ SUSTENTAÇÃO DAS ASAS</Tag></Center>
    <Center t={t} a={W('ninguem', 'ninguém') - 0.1} b={B('reserva') - 0.1} top={360}><Tag color={C.green} size={36} solid>NINGUÉM MORRE NA HORA</Tag></Center>
    <Reserve t={t} />
    <Barometer t={t} />
    <FireList t={t} />
    <BigCount t={t} a={W('milhoes', 'milhões') - 0.15} b={B('motores') - 0.1} top="CHAMAS APAGADAS" mid="MILHÕES" sub="EM POUCOS INSTANTES" color={C.orange} />
    <Engine t={t} />
    <BigCount t={t} a={W('avioes', 'milhares') - 0.15} b={B('potencia') - 0.1} top="NO AR AGORA" mid="MILHARES" sub="DE AVIÕES VOANDO" color={C.cyan} />
    <PlaneCard t={t} />
    <Ocean t={t} />
    <Processes t={t} />
    <Back t={t} />
    <Restore t={t} />
    <After t={t} />
    <Detail t={t} />
    <EndCard t={t} />
    {t < VO_END + 0.5 && <Captions t={t} />}
  </AbsoluteFill>
);
