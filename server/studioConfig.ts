import fs from 'node:fs';
import path from 'node:path';
import type { StudioSkillEntry } from '../src/types/agent.ts';

export interface TiansWorldConfig {
  studioName?: string;
  defaultProject?: string;
  stack?: string[];
  commands?: {
    typecheck?: string;
    lint?: string;
    test?: string;
    build?: string;
  };
  approvalRules?: {
    requirePlanApproval?: boolean;
    requireQaGateBeforeDone?: boolean;
  };
  customSkills?: Array<{
    name: string;
    description: string;
  }>;
}

function parseSkillFrontmatter(content: string, fallbackName: string): { name: string; description: string } {
  const fmMatch = content.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) {
    return { name: fallbackName, description: 'Workspace skill' };
  }
  const block = fmMatch[1];
  const nameMatch = block.match(/^name:\s*['"]?(.+?)['"]?\s*$/m);
  const descMatch = block.match(/^description:\s*['"]?(.+?)['"]?\s*$/m);
  return {
    name: nameMatch?.[1]?.trim() || fallbackName,
    description: descMatch?.[1]?.trim().slice(0, 140) || 'Workspace skill',
  };
}

export function loadStudioConfig(workspaceDir = process.cwd()): TiansWorldConfig {
  const explicitPath = process.env.TIANS_WORLD_CONFIG;
  const candidate = explicitPath || path.join(workspaceDir, 'tians-world.config.json');
  if (!fs.existsSync(candidate)) {
    return {};
  }
  try {
    const raw = fs.readFileSync(candidate, 'utf-8');
    const parsed = JSON.parse(raw) as TiansWorldConfig;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function discoverWorkspaceSkills(workspaceDir = process.cwd()): StudioSkillEntry[] {
  const root = process.env.TIANS_WORLD_WORKSPACE || workspaceDir;
  const skillRoots = [
    path.join(root, '.agents', 'skills'),
    path.join(root, '.gemini', 'skills'),
    path.join(root, '.claude', 'skills'),
  ];

  const seen = new Set<string>();
  const discovered: StudioSkillEntry[] = [];

  for (const dir of skillRoots) {
    if (!fs.existsSync(dir)) continue;
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const skillFile = path.join(dir, entry.name, 'SKILL.md');
      if (!fs.existsSync(skillFile)) continue;
      try {
        const content = fs.readFileSync(skillFile, 'utf-8').slice(0, 2048);
        const parsed = parseSkillFrontmatter(content, entry.name);
        if (!seen.has(parsed.name)) {
          seen.add(parsed.name);
          discovered.push({
            name: parsed.name,
            description: parsed.description,
            source: 'workspace',
          });
        }
      } catch {
        // Ignore unreadable skill files
      }
    }
  }

  const config = loadStudioConfig(root);
  if (Array.isArray(config.customSkills)) {
    for (const custom of config.customSkills) {
      if (custom?.name && !seen.has(custom.name)) {
        seen.add(custom.name);
        discovered.push({
          name: String(custom.name).slice(0, 64),
          description: String(custom.description ?? 'Custom studio skill').slice(0, 140),
          source: 'config',
        });
      }
    }
  }

  return discovered.slice(0, 40);
}
