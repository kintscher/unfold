import { chart } from './chart';
import { choices } from './choices';
import { compare } from './compare';
import { hero } from './hero';
import { map } from './map';
import { quiz } from './quiz';
import { statGrid } from './stat-grid';
import { steps } from './steps';
import { timeline } from './timeline';
import { calculator } from './calculator';
import { tradeoff } from './tradeoff';
import { table } from './table';
import { schedule } from './schedule';
import { decisionTree } from './decision-tree';

export { CHART_TYPES, chart } from './chart';
export { statGrid } from './stat-grid';
export { timeline } from './timeline';
export { compare } from './compare';
export { steps } from './steps';
export { map } from './map';
export { quiz } from './quiz';
export { choices } from './choices';
export { hero } from './hero';
export { calculator } from './calculator';
export { tradeoff } from './tradeoff';
export { table } from './table';
export { schedule } from './schedule';
export { decisionTree } from './decision-tree';

export const builtinComponents = [
  chart,
  statGrid,
  timeline,
  compare,
  steps,
  map,
  quiz,
  choices,
  hero,
  calculator,
  tradeoff,
  table,
  schedule,
  decisionTree,
] as const;
