import { describe, expect, it } from 'vitest';
import type { WorldAgent } from '../../src/types/agent.ts';
import { computeSafetyPulse } from '../studioHealth.ts';

function makeAgent(overrides: Partial<WorldAgent>): WorldAgent {
  return {
    id: 'agent-1',
    name: 'Builder',
    source: 'custom',
    role: 'Senior Software Engineer',
    department: 'Engineering',
    zone: 'forge',
    activity: 'coding',
    currentTool: 'apply_edits',
    statusBubble: 'Editing files',
    lastSummary: 'Working on app',
    project: 'demo-app',
    updatedAt: Date.now(),
    needsApproval: false,
    ...overrides,
  };
}

describe('computeSafetyPulse', () => {
  it('detects recent tests and mobile QA from active agents', () => {
    const pulse = computeSafetyPulse([
      makeAgent({ id: 'qa-1', activity: 'testing', currentTool: 'vitest' }),
      makeAgent({ id: 'qa-2', activity: 'browsing', currentTool: 'browser' }),
    ]);

    expect(pulse.hasRecentTests).toBe(true);
    expect(pulse.hasRecentMobileQa).toBe(true);
    expect(pulse.secretsSafe).toBe(true);
    expect(['green', 'yellow']).toContain(pulse.overallLevel);
  });

  it('recommends check when no tests have run', () => {
    const pulse = computeSafetyPulse([makeAgent({ id: 'dev-1', activity: 'coding' })]);
    expect(pulse.hasRecentTests).toBe(false);
    expect(['yellow', 'red']).toContain(pulse.overallLevel);
  });
});
