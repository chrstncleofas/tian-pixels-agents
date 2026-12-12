import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildSnapshot,
  removeHeartbeatAgent,
  upsertHeartbeatAgent,
} from '../studioState.ts';
import { detectProjectFromText } from '../watchers/utils.ts';
import { discoverWorkspaceSkills } from '../studioConfig.ts';

describe('detectProjectFromText', () => {
  it('extracts repository name from Windows and POSIX workspace paths', () => {
    expect(detectProjectFromText('Editing C:\\Users\\Dev\\Projects\\billing-api\\src\\index.ts')).toBe(
      'billing-api',
    );
    expect(detectProjectFromText('Running tests in /home/alex/repos/web-portal/package.json')).toBe(
      'web-portal',
    );
  });

  it('returns fallback when no project path is present', () => {
    expect(detectProjectFromText('No path here', 'default-workspace')).toBe('default-workspace');
  });
});

describe('universal heartbeat agents', () => {
  it('registers, updates, and removes custom/codex/claude agents in buildSnapshot()', () => {
    const agent = upsertHeartbeatAgent({
      id: 'test-codex-1',
      name: 'Codex Worker',
      source: 'codex',
      project: 'open-studio',
      tool: 'vitest',
      summary: 'Running unit tests in open-studio',
    });

    expect(agent.source).toBe('codex');
    expect(agent.project).toBe('open-studio');

    const snap = buildSnapshot();
    const found = snap.agents.find((a) => a.id === 'test-codex-1');
    expect(found).toBeDefined();
    expect(snap.projects).toContain('open-studio');

    expect(removeHeartbeatAgent('test-codex-1')).toBe(true);
  });
});

describe('discoverWorkspaceSkills', () => {
  it('discovers skills from .agents/skills and tians-world.config.json', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tians-world-skills-'));
    try {
      const skillDir = path.join(tmpDir, '.agents', 'skills', 'custom-deploy');
      fs.mkdirSync(skillDir, { recursive: true });
      fs.writeFileSync(
        path.join(skillDir, 'SKILL.md'),
        '---\nname: custom-deploy\ndescription: Deploy app safely\n---\n',
        'utf-8',
      );
      fs.writeFileSync(
        path.join(tmpDir, 'tians-world.config.json'),
        JSON.stringify({
          customSkills: [{ name: 'team-qa', description: 'Team QA gate' }],
        }),
        'utf-8',
      );

      const skills = discoverWorkspaceSkills(tmpDir);
      expect(skills.some((s) => s.name === 'custom-deploy' && s.source === 'workspace')).toBe(true);
      expect(skills.some((s) => s.name === 'team-qa' && s.source === 'config')).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
