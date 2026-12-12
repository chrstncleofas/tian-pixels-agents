import { execFileSync } from 'node:child_process';
import type { AppSafetyPulse, WorldAgent } from '../src/types/agent.ts';

interface CachedGitPulse {
  checkedAt: number;
  workspace: string;
  lastCommitMinutesAgo: number | null;
  dirtyFilesCount: number;
  secretsSafe: boolean;
}

let cachedGit: CachedGitPulse | null = null;
const GIT_CACHE_TTL_MS = 5000;

function runGit(args: string[], cwd: string): string | null {
  try {
    return execFileSync('git', args, {
      cwd,
      timeout: 1500,
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return null;
  }
}

export function getGitHealth(workspaceDir = process.cwd()): {
  lastCommitMinutesAgo: number | null;
  dirtyFilesCount: number;
  secretsSafe: boolean;
} {
  const now = Date.now();
  if (cachedGit && cachedGit.workspace === workspaceDir && now - cachedGit.checkedAt < GIT_CACHE_TTL_MS) {
    return {
      lastCommitMinutesAgo: cachedGit.lastCommitMinutesAgo,
      dirtyFilesCount: cachedGit.dirtyFilesCount,
      secretsSafe: cachedGit.secretsSafe,
    };
  }

  const commitTsRaw = runGit(['log', '-1', '--format=%ct'], workspaceDir);
  const lastCommitMinutesAgo =
    commitTsRaw && /^\d+$/.test(commitTsRaw)
      ? Math.max(0, Math.round((now / 1000 - Number(commitTsRaw)) / 60))
      : null;

  const statusRaw = runGit(['status', '--porcelain'], workspaceDir);
  const dirtyFilesCount = statusRaw ? statusRaw.split(/\r?\n/).filter(Boolean).length : 0;

  const trackedFilesRaw = runGit(['ls-files', '.env', '.env.local', '.env.production'], workspaceDir);
  const secretsSafe = !trackedFilesRaw || trackedFilesRaw.length === 0;

  cachedGit = {
    checkedAt: now,
    workspace: workspaceDir,
    lastCommitMinutesAgo,
    dirtyFilesCount,
    secretsSafe,
  };

  return { lastCommitMinutesAgo, dirtyFilesCount, secretsSafe };
}

export function computeSafetyPulse(
  agents: WorldAgent[],
  workspaceDir = process.env.TIANS_WORLD_WORKSPACE || process.cwd(),
): AppSafetyPulse {
  const git = getGitHealth(workspaceDir);

  const hasRecentTests = agents.some(
    (a) =>
      a.activity === 'testing' ||
      /test|vitest|jest|typecheck|lint/i.test(`${a.currentTool ?? ''} ${a.statusBubble}`),
  );

  const hasRecentMobileQa = agents.some(
    (a) =>
      a.activity === 'browsing' ||
      /mobile|viewport|browser|responsive/i.test(`${a.currentTool ?? ''} ${a.statusBubble}`),
  );

  let overallLevel: AppSafetyPulse['overallLevel'] = 'green';
  if (!git.secretsSafe || git.dirtyFilesCount > 20) {
    overallLevel = 'red';
  } else if (!hasRecentTests || git.dirtyFilesCount > 5 || (git.lastCommitMinutesAgo ?? 0) > 60) {
    overallLevel = 'yellow';
  }

  return {
    overallLevel,
    hasRecentTests,
    hasRecentMobileQa,
    secretsSafe: git.secretsSafe,
    lastCommitMinutesAgo: git.lastCommitMinutesAgo,
    dirtyFilesCount: git.dirtyFilesCount,
  };
}
