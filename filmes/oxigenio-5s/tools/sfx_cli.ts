// Imprime o roteiro de efeitos (src/sfx.ts) e os marcos das seções musicais em JSON.
import { cues } from '../src/sfx';
import { B, VO_END, TAIL } from '../src/timeline';
import { GONE, BACK } from '../src/plan';

const marks: [string, number][] = [
  ['intro', 0], ['pessoas', GONE()], ['chamas', B('chamas') - 0.1], ['avioes', B('ceu') - 0.1],
  ['oceanos', B('oceanos') - 0.1], ['intro', B('retorna') - 0.1], ['volta', BACK()],
];
console.log(JSON.stringify({ cues: cues(), music: marks, total: VO_END + TAIL }));
