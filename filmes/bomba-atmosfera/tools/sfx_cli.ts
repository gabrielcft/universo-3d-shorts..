// Imprime o roteiro de efeitos (src/sfx.ts) e os marcos das seções musicais em JSON.
import { cues } from '../src/sfx';
import { B, VO_END, TAIL } from '../src/timeline';
import { DET } from '../src/plan';

const marks: [string, number][] = [
  ['inicio', 0], ['reacao', DET()], ['mundo', B('instrumentos') - 0.1],
  ['catastrofe', B('descontrolada') - 0.1], ['revelacao', B('interessante') - 0.1], ['ciencia', B('calculos') - 0.1],
];
console.log(JSON.stringify({ cues: cues(), music: marks, total: VO_END + TAIL }));
