// Geradores determinísticos (sempre iguais) dos objetos do filme.
import { rng } from '../timeline';
import type { ParticleData } from './kit';

const hexRGB = (h: string) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(Math.max(1e-6, r()))) * Math.cos(2 * Math.PI * r());

/** Via Láctea: espiral barrada com 4 braços, bojo amarelado, braços azulados e nebulosas rosadas. */
export function milkyWay(n = 60000, seed = 3): ParticleData {
  const r = rng(seed);
  const position = new Float32Array(n * 3), color = new Float32Array(n * 3), size = new Float32Array(n), phase = new Float32Array(n);
  const bulge = hexRGB('#ffd9a0'), arm = hexRGB('#a9c4ff'), pink = hexRGB('#ff7aa8'), dust = hexRGB('#ffe9d2');
  for (let i = 0; i < n; i++) {
    let x, y, z, c, s;
    const k = r();
    if (k < 0.22) { // bojo
      const rr = Math.abs(gauss(r)) * 3.2;
      const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1);
      x = rr * Math.sin(b) * Math.cos(a) * 1.6; z = rr * Math.sin(b) * Math.sin(a); y = rr * Math.cos(b) * 0.55;
      c = bulge; s = 0.18 + r() * 0.2;
    } else { // braços (espiral logarítmica)
      const armI = Math.floor(r() * 4);
      const rr = 3 + Math.pow(r(), 0.8) * 26;
      const a = armI * (Math.PI / 2) + Math.log(rr / 3) * 2.3 + gauss(r) * (0.28 + 2.2 / rr);
      x = Math.cos(a) * rr; z = Math.sin(a) * rr; y = gauss(r) * 0.35;
      const hii = r() < 0.035;
      c = hii ? pink : (r() < 0.3 ? dust : arm);
      s = hii ? 0.5 + r() * 0.5 : 0.14 + r() * 0.22;
    }
    position.set([x, y, z], i * 3);
    const b = 0.35 + r() * 0.65;
    color.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    size[i] = s; phase[i] = r();
  }
  return { position, color, size, phase };
}

/** Campo de estrelas em volta (fundo próximo). */
export function starShell(n = 6000, radius = 400, seed = 9): ParticleData {
  const r = rng(seed);
  const position = new Float32Array(n * 3), color = new Float32Array(n * 3), size = new Float32Array(n), phase = new Float32Array(n);
  const tints = ['#ffffff', '#cfe0ff', '#ffe2c0', '#ffd0a8', '#bcd2ff'].map(hexRGB);
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const rr = radius * (0.6 + r() * 0.4);
    position.set([s * Math.cos(a) * rr, u * rr, s * Math.sin(a) * rr], i * 3);
    const c = tints[Math.floor(r() * tints.length)], b = 0.3 + Math.pow(r(), 3) * 1.4;
    color.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    size[i] = (0.6 + Math.pow(r(), 6) * 3) * (radius / 400);
    phase[i] = r();
  }
  return { position, color, size, phase };
}

/** Aglomerado de galáxias: centenas de elípticas e algumas espirais, mais concentradas no centro. */
export function cluster(n = 420, seed = 5, radius = 120): ParticleData {
  const r = rng(seed);
  const position = new Float32Array(n * 3), color = new Float32Array(n * 3), size = new Float32Array(n);
  const kind = new Float32Array(n).fill(1), angle = new Float32Array(n), ell = new Float32Array(n), phase = new Float32Array(n);
  const ellCols = ['#ffd9a8', '#ffe6c4', '#ffcf9a', '#fff0dc'].map(hexRGB);
  const spCols = ['#bcd0ff', '#d8e2ff', '#ffd6e6'].map(hexRGB);
  for (let i = 0; i < n; i++) {
    // perfil concentrado (tipo NFW)
    const rr = radius * Math.pow(r(), 1.8);
    const u = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    position.set([s * Math.cos(a) * rr, u * rr * 0.8, s * Math.sin(a) * rr], i * 3);
    const spiral = r() < 0.18;
    const c = spiral ? spCols[Math.floor(r() * 3)] : ellCols[Math.floor(r() * 4)];
    const b = 0.45 + r() * 0.8;
    color.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    size[i] = (spiral ? 2.6 : 1.4) + Math.pow(r(), 4) * 6;
    angle[i] = r() * Math.PI;
    ell[i] = spiral ? 0.25 + r() * 0.3 : 0.5 + r() * 0.5;
    phase[i] = r();
  }
  return { position, color, size, kind, angle, ell, phase };
}

/** Galáxias de fundo bem distantes (campo profundo). */
export function deepField(n = 1500, seed = 12, radius = 900): ParticleData {
  const d = cluster(n, seed, radius);
  for (let i = 0; i < n; i++) {
    d.size[i] *= 0.9;
    d.position[i * 3 + 2] -= radius * 0.6;
  }
  return d;
}

/** Regiões azuis de formação estelar em volta do núcleo, acendendo entre t0 e t1. */
export function starKnots(n = 900, t0 = 0, t1 = 5, seed = 21, radius = 14): ParticleData {
  const r = rng(seed);
  const position = new Float32Array(n * 3), color = new Float32Array(n * 3), size = new Float32Array(n), born = new Float32Array(n), phase = new Float32Array(n);
  const blue = hexRGB('#7fb6ff'), white = hexRGB('#e6f0ff'), pink = hexRGB('#ff6f9c');
  for (let i = 0; i < n; i++) {
    // concentradas em "filamentos" espiralados
    const f = Math.floor(r() * 7);
    const along = Math.pow(r(), 0.7);
    const a = f * 0.9 + along * 2.6 + gauss(r) * 0.12;
    const rr = 2 + along * radius;
    position.set([Math.cos(a) * rr + gauss(r) * 0.6, gauss(r) * 0.9, Math.sin(a) * rr + gauss(r) * 0.6], i * 3);
    const c = r() < 0.15 ? pink : r() < 0.5 ? white : blue;
    const b = 0.8 + r() * 1.4;
    color.set([c[0] * b, c[1] * b, c[2] * b], i * 3);
    size[i] = 0.18 + Math.pow(r(), 3) * 0.7;
    born[i] = t0 + (t1 - t0) * Math.pow(r(), 0.9);
    phase[i] = r();
  }
  return { position, color, size, born, phase };
}

/** Filamentos de gás frio caindo em direção ao centro (posições calculadas por quadro). */
export function filamentCurves(n = 9, seed = 33) {
  const r = rng(seed);
  return Array.from({ length: n }, () => {
    const a = r() * Math.PI * 2, tilt = (r() - 0.5) * 1.6, len = 18 + r() * 16, curl = (r() - 0.5) * 1.4;
    return (u: number): [number, number, number] => { // u: 0 = longe, 1 = centro
      const rr = len * (1 - u) + 1.5;
      const aa = a + curl * u;
      return [Math.cos(aa) * rr, Math.sin(tilt) * rr * 0.8 + Math.sin(u * 6 + a) * 0.6, Math.sin(aa) * rr];
    };
  });
}

export function filamentParticles(curves: ReturnType<typeof filamentCurves>, t: number, per = 70, speed = 0.05, seed = 44): ParticleData {
  const r = rng(seed);
  const n = curves.length * per;
  const position = new Float32Array(n * 3), color = new Float32Array(n * 3), size = new Float32Array(n);
  const red = hexRGB('#ff4f6d'), warm = hexRGB('#ff9a6b');
  let i = 0;
  for (const c of curves) {
    for (let k = 0; k < per; k++, i++) {
      const off = r();
      const u = (off + t * speed) % 1;
      const p = c(u);
      position.set([p[0] + (r() - 0.5) * 0.5, p[1] + (r() - 0.5) * 0.5, p[2] + (r() - 0.5) * 0.5], i * 3);
      const col = r() < 0.7 ? red : warm, b = (0.5 + r()) * (0.4 + 0.6 * Math.sin(u * Math.PI));
      color.set([col[0] * b, col[1] * b, col[2] * b], i * 3);
      size[i] = 0.35 + r() * 0.5;
    }
  }
  return { position, color, size };
}
