import { calculator, tradeoff } from '@unfold-ui/core';
import { defineScenario, textScenario, type Scenario } from '../define';

/**
 * Calculator and Tradeoff: the two "play with it" components. The send-back
 * replies come first, because the weights message mentions the cities too.
 */
export const calculatorTradeoffScenarios: Scenario[] = [
  textScenario({
    id: 'calculator-reply',
    match: /^I tried .+That gives/i,
    text: 'Good experiment. Two levers matter most here: time and return. Each year you start earlier adds a whole extra year of compounding at the end, which is why starting five years sooner beats saving a quarter more each month. A 6% yearly return is a common long-run assumption for a diversified stock portfolio, but real returns swing from year to year, and inflation and fees will shrink what the final balance buys. Want to see the same plan with 2% inflation taken out?',
  }),
  textScenario({
    id: 'tradeoff-reply',
    match: /^My weights:/i,
    text: 'With your weights, the city at the top of the ranking is your best fit on these criteria. If the top two are within half a point, treat it as a tie and let a visit decide: these scores are broad estimates, and a specific job offer and neighbourhood will matter more than city averages. Want me to compare actual offers or rents in the two leading cities?',
  }),
  defineScenario(calculator, {
    id: 'calculator',
    match: /save .*(a|per) month|what will i have at|savings at|compound interest/i,
    intro: 'Saving €400 a month from 28 at a 6% yearly return gets you to about €652,500 by 65. Only €177,600 of that is your own money; the rest is growth. Drag the sliders to try your own numbers.',
    input: {
      title: 'Savings at 65',
      subtitle: 'Investing every month until you turn 65',
      inputs: [
        { id: 'age', label: 'Age now', suffix: 'years', min: 18, max: 64, step: 1, value: 28 },
        { id: 'monthly', label: 'Monthly saving', prefix: '€', min: 50, max: 2000, step: 50, value: 400 },
        { id: 'rate', label: 'Yearly return', suffix: '%', min: 0, max: 12, step: 0.5, value: 6 },
      ],
      outputs: [
        {
          id: 'balance',
          label: 'Balance at 65',
          prefix: '€',
          decimals: 0,
          primary: true,
          formula: 'if(rate == 0, monthly * 12 * (65 - age), monthly * ((1 + rate / 1200) ^ (12 * (65 - age)) - 1) / (rate / 1200))',
        },
        { id: 'contributed', label: 'You put in', prefix: '€', decimals: 0, formula: 'monthly * 12 * (65 - age)' },
        { id: 'growth', label: 'Growth', prefix: '€', decimals: 0, formula: 'balance - contributed' },
      ],
      curve: { x: 'rate', y: ['balance', 'contributed'] },
      note: 'Monthly compounding at a constant return, before inflation, taxes and fees.',
      source: 'Future value of a monthly annuity',
    },
    outro: 'Time does the heavy lifting: starting at 23 instead of 28 gets you to about €908,000, more than saving €500 a month from 28 (about €815,700).',
  }),
  defineScenario(tradeoff, {
    id: 'tradeoff',
    match: /z(?:ü|u|ue)rich|berlin.*lisbon|lisbon.*berlin/i,
    intro: 'Each city wins on something different, so it comes down to what you weigh most. Here is how they score for a software engineer; drag the weights to make it yours.',
    input: {
      title: 'Zürich, Berlin or Lisbon?',
      subtitle: 'For a software engineer, scored 0–10 where 10 is best for you',
      options: [
        { name: 'Zürich', tagline: 'Top pay, top prices' },
        { name: 'Berlin', tagline: 'Startup capital' },
        { name: 'Lisbon', tagline: 'Sun and a growing scene' },
      ],
      criteria: [
        { label: 'Cost of living', weight: 4, scores: [2, 6, 7], note: 'Zürich rents are among Europe’s highest' },
        { label: 'Weather', weight: 2, scores: [4, 3, 9], note: 'Lisbon gets far more sun' },
        { label: 'Tech scene', weight: 4, scores: [7, 9, 6], note: 'Berlin leads on startups' },
        { label: 'English at work', weight: 3, scores: [7, 8, 7], note: 'Easy in tech in all three' },
        { label: 'Salary', weight: 5, scores: [10, 6, 3], note: 'Zürich pays roughly double Berlin' },
        { label: 'Taxes', weight: 3, scores: [8, 4, 4], note: 'Swiss income tax is much lower' },
      ],
      pick: {
        option: 'Zürich',
        reason: 'Pay and taxes outweigh the cost of living by a clear margin. If sun and lifestyle matter more to you, drag Weather up and Lisbon closes in.',
      },
      source: 'Broad estimates; check current offers and rents',
    },
    outro: 'Notice how the lead changed hands as each factor arrived: Lisbon leads on lifestyle, Berlin on the tech scene, and Zürich once salary and taxes count.',
  }),
];
