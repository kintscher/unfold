import type { UnfoldComponent } from '../types';
import { Chart } from './chart/chart';
import { Choices } from './choices/choices';
import { Compare } from './compare/compare';
import { Hero } from './hero/hero';
import { MapView } from './map/map';
import { Quiz } from './quiz/quiz';
import { StatGrid } from './stat-grid/stat-grid';
import { Steps } from './steps/steps';
import { Timeline } from './timeline/timeline';
import { Calculator } from './calculator/calculator';
import { Tradeoff } from './tradeoff/tradeoff';
import { DataTable } from './table/table';
import { Schedule } from './schedule/schedule';
import { DecisionTree } from './decision-tree/decision-tree';

export { Calculator, Chart, Choices, Compare, DataTable, DecisionTree, Hero, MapView, Quiz, Schedule, StatGrid, Steps, Timeline, Tradeoff };

/** Renderers for `@unfold-ui/core`'s built-in components, keyed by component name. */
export const builtinRenderers: Record<string, UnfoldComponent> = {
  chart: Chart,
  stat_grid: StatGrid,
  timeline: Timeline,
  compare: Compare,
  steps: Steps,
  map: MapView,
  quiz: Quiz,
  choices: Choices,
  hero: Hero,
  calculator: Calculator,
  tradeoff: Tradeoff,
  table: DataTable,
  schedule: Schedule,
  decision_tree: DecisionTree,
};
