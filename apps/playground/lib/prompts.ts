export type SuggestionKind = 'bars' | 'line' | 'donut' | 'numbers' | 'rail' | 'compare' | 'steps' | 'map' | 'quiz' | 'choices' | 'hero' | 'calculator' | 'tradeoff' | 'table' | 'schedule' | 'tree';

export interface Suggestion {
  id: string;
  kind: SuggestionKind;
  label: string;
  prompt: string;
}

/**
 * Shown on the empty state, ordered by first-time wow: phones show the first four, larger screens the first
 * nine, one per component; the rest are one more example per component. In Demo mode each plays a scripted answer.
 */
export const SUGGESTIONS: Suggestion[] = [
  { id: 'calculator', kind: 'calculator', label: 'Savings at 65', prompt: 'I’m 28 and can save €400 a month. What will I have at 65?' },
  { id: 'zurich', kind: 'choices', label: 'Weekend in Zürich', prompt: 'Plan me a weekend in Zürich' },
  { id: 'ev', kind: 'line', label: 'EV adoption', prompt: 'How has the global EV market share grown since 2015?' },
  { id: 'tree', kind: 'tree', label: 'Yellow monstera leaves', prompt: 'My monstera’s leaves are turning yellow. Why?' },
  { id: 'tradeoff', kind: 'tradeoff', label: 'Zürich, Berlin or Lisbon', prompt: 'Zürich, Berlin or Lisbon: where should a software engineer move?' },
  { id: 'context', kind: 'bars', label: 'LLM context windows', prompt: 'How fast did LLM context windows grow?' },
  { id: 'voyager', kind: 'hero', label: 'Voyager 1', prompt: 'How far away is Voyager 1 right now?' },
  { id: 'which-first', kind: 'quiz', label: 'Which came first?', prompt: 'Quiz me: which came first?' },
  { id: 'schedule', kind: 'schedule', label: 'Interview prep week', prompt: 'Plan my week to prepare for a system-design interview' },
  { id: 'magellan', kind: 'map', label: 'Around the world, 1519', prompt: 'Draw the first voyage around the world' },
  { id: 'deepmind', kind: 'rail', label: 'AlphaGo to Nobel', prompt: 'From AlphaGo to a Nobel Prize: the milestones' },
  { id: 'table', kind: 'table', label: 'Busiest airports', prompt: 'The world’s 10 busiest airports' },
  { id: 'planets', kind: 'compare', label: 'Moon, Mars or Venus', prompt: 'Moon, Mars or Venus: where could we live?' },
  { id: 'lhc', kind: 'numbers', label: 'The LHC in numbers', prompt: 'The Large Hadron Collider in numbers' },
  { id: 'rubik', kind: 'steps', label: 'Solve a Rubik’s Cube', prompt: 'Teach me to solve a Rubik’s Cube' },
  { id: 'map', kind: 'map', label: 'A day in Rome', prompt: 'Plan a day of sightseeing in Rome' },
  { id: 'choices', kind: 'choices', label: 'Surprise me', prompt: 'What can you show me?' },
];
