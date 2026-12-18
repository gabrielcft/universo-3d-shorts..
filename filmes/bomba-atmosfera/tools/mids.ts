// imprime o meio de cada plano (para conferir quadros soltos)
import { SHOTS } from '../src/plan';
import { VO_END } from '../src/timeline';
const s = SHOTS();
console.log(s.map(([id, t], i) => `${id}:${(((s[i + 1]?.[1] ?? VO_END + 3) + t) / 2).toFixed(2)}`).join(' '));
