import { compare, hero } from '@unfold-ui/core';
import { defineScenario, type Scenario } from '../define';

export const compareHeroScenarios: Scenario[] = [
  defineScenario(hero, {
    id: 'voyager',
    match: /voyager/i,
    intro: 'Voyager 1 is farther from Earth than anything people have ever built.',
    input: {
      subject: 'Voyager 1',
      label: 'Distance from Earth',
      unit: 'billion km',
      decimals: 1,
      value: 25.9,
      context: 'On 18 November 2026 it became the first spacecraft one light-day from Earth: its radio signals now take 24 hours to reach us.',
      comparison: { label: 'Neptune from the Sun', value: 4.5 },
      facts: [
        { label: 'Launched', value: '5 Sep 1977' },
        { label: 'Signal time, one way', value: '24 hours' },
        { label: 'Voyager 2 gets there', value: '2035' },
      ],
      source: 'NASA, 2026',
    },
    outro: 'Voyager 2 launched first but travels slower, so it won’t reach one light-day until about 2035, if it is still running by then.',
  }),
  defineScenario(compare, {
    id: 'planets',
    match: /moon.*mars.*venus|where could we live/i,
    intro: 'None of the three is easy to live on, but each one fails in a very different way.',
    input: {
      title: 'Moon vs Mars vs Venus',
      subtitle: 'Where could people live?',
      options: [
        { name: 'Moon', tagline: 'Three days away' },
        { name: 'Mars', tagline: 'The best compromise' },
        { name: 'Venus', tagline: 'Earth’s hellish twin' },
      ],
      criteria: [
        { label: 'Gravity', values: ['0.17 g', '0.38 g', '0.90 g'], best: 2 },
        { label: 'Length of a day', values: ['29.5 Earth days', '24.7 hours', '117 Earth days'], best: 1 },
        { label: 'Air pressure', values: ['Almost none', '0.6% of Earth’s', '92× Earth’s'] },
        { label: 'Surface temperature', values: ['−133 to 121 °C', 'About −63 °C', 'About 464 °C'], best: 1 },
        { label: 'Water', values: ['Ice in polar craters', 'Polar and buried ice', 'Almost none'], best: 1 },
        { label: 'Trip from Earth', values: ['About 3 days', 'About 7 months', 'About 5 months'], best: 0 },
      ],
      recommendation: {
        option: 'Mars',
        reason: 'A day almost as long as ours and plenty of water ice make it the most livable, even if the Moon is far closer for a first base.',
      },
      source: 'NASA planetary fact sheets',
    },
    outro:
      'Venus has one surprise: about 50 km above its surface, conditions are the most Earth-like anywhere in the solar system, which is why NASA once studied crewed airships there.',
  }),
  defineScenario(compare, {
    id: 'compare',
    match: /compare.*\b(python|go|rust)\b/i,
    intro: 'All three are solid backend choices; they mostly trade speed of development against speed and safety at runtime.',
    input: {
      title: 'Python vs Go vs Rust',
      subtitle: 'For a new backend service',
      options: [
        { name: 'Python', tagline: 'Fastest to write' },
        { name: 'Go', tagline: 'Simple and fast' },
        { name: 'Rust', tagline: 'Fastest and safest' },
      ],
      criteria: [
        { label: 'Learning curve', values: ['Gentle', 'Gentle', 'Steep'], best: 0 },
        { label: 'Raw performance', values: ['Modest', 'High', 'Highest'], best: 2 },
        { label: 'Concurrency', values: ['Async, GIL limits', 'Goroutines, built in', 'Async, very capable'], best: 1 },
        { label: 'Web and API ecosystem', values: ['Huge', 'Mature', 'Growing'], best: 0 },
        { label: 'Hiring pool', values: ['Very large', 'Large', 'Small'], best: 0 },
        { label: 'Build and deploy', values: ['Interpreter + deps', 'Single static binary', 'Single binary, slow builds'], best: 1 },
        { label: 'Memory safety', values: ['Garbage collected', 'Garbage collected', 'Compile-time checked'], best: 2 },
      ],
      recommendation: {
        option: 'Go',
        reason: 'It is easy to learn, fast enough for almost any service, and ships as one small binary that is trivial to deploy.',
      },
      source: 'General industry consensus; benchmarks vary by workload',
    },
    outro: 'Pick Python if the service is mostly glue around ML or data work, and Rust if every millisecond or byte of memory counts.',
  }),
  defineScenario(hero, {
    id: 'hero',
    match: /burj|tallest building/i,
    intro: 'The Burj Khalifa in Dubai is the tallest building ever built.',
    input: {
      subject: 'Burj Khalifa',
      label: 'Height',
      unit: 'm',
      value: 828,
      context: 'It has been the tallest building in the world since it opened in 2010.',
      comparison: { label: 'Eiffel Tower', value: 330 },
      facts: [
        { label: 'Floors', value: '163' },
        { label: 'Opened', value: '2010' },
        { label: 'Location', value: 'Dubai' },
      ],
      source: 'Council on Tall Buildings and Urban Habitat',
    },
    outro: 'Its title could fall if Jeddah Tower in Saudi Arabia is finished as planned, at about 1,000 m.',
  }),
];
