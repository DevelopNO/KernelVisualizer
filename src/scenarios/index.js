/**
 * Scenario Registry
 *
 * Central registry for all available learning scenarios.
 * Scenarios are ordered by difficulty and build on each other.
 */

import helloWorld from './01-hello-world';
import mallocFree from './02-malloc-free';
import fork from './03-fork';
import contextSwitch from './04-context-switch';

// All available scenarios
export const scenarios = [
  helloWorld,
  mallocFree,
  fork,
  contextSwitch,
];

// Get scenario by ID
export function getScenario(id) {
  return scenarios.find(s => s.id === id);
}

// Get scenarios by difficulty
export function getScenariosByDifficulty(difficulty) {
  return scenarios.filter(s => s.difficulty === difficulty);
}

// Get scenario metadata (without full event data)
export function getScenarioList() {
  return scenarios.map(({ id, name, description, difficulty, concepts }) => ({
    id,
    name,
    description,
    difficulty,
    concepts,
  }));
}

export default scenarios;


