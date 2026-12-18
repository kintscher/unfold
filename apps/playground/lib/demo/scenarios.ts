import type { Scenario } from './define';
import { calculatorTradeoffScenarios } from './scenarios/calculator-tradeoff';
import { compareHeroScenarios } from './scenarios/compare-hero';
import { coreScenarios } from './scenarios/core';
import { decisionTreeScenarios } from './scenarios/decision-tree';
import { mapScenarios } from './scenarios/map';
import { stepsChoicesQuizScenarios } from './scenarios/steps-choices-quiz';
import { tableScheduleScenarios } from './scenarios/table-schedule';

/** All scripted answers for Demo mode, first match wins. */
export const SCENARIOS: Scenario[] = [
  ...stepsChoicesQuizScenarios,
  ...calculatorTradeoffScenarios,
  ...tableScheduleScenarios,
  ...decisionTreeScenarios,
  ...compareHeroScenarios,
  ...mapScenarios,
  ...coreScenarios,
];

/** The public repository. TODO(owner): set once the repo is public. */
export const REPO_URL = 'https://github.com/kintscher/unfold';

/** Shown when a Demo-mode prompt matches no scenario. Public deployments (UNFOLD_DEMO_ONLY=1) point to the repo instead of `.env`. */
export const FALLBACK_TEXT =
  process.env.UNFOLD_DEMO_ONLY === '1'
    ? `This demo plays scripted answers, so it only knows the suggested prompts. Try one of them, or [run Unfold with your own API key](${REPO_URL}) to ask anything.`
    : 'This is **Demo mode**: it plays scripted answers so you can see Unfold without an API key. Try one of the suggested prompts, or add an API key to `apps/playground/.env` to ask anything.';

export function findScenario(text: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.match.test(text));
}
