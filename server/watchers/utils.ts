import fs from 'node:fs';
import path from 'node:path';

export const ACTIVE_WINDOW_MS = 10 * 60 * 1000;
export const IDLE_THRESHOLD_MS = 45_000;

export function readTailLines(filePath: string, maxBytes = 64 * 1024): string[] {
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size === 0) return [];
    const start = Math.max(0, stat.size - maxBytes);
    const fd = fs.openSync(filePath, 'r');
    try {
      const buf = Buffer.alloc(stat.size - start);
      fs.readSync(fd, buf, 0, buf.length, start);
      return buf.toString('utf-8').split(/\r?\n/).filter(Boolean);
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return [];
  }
}

const IGNORED_PATH_SEGMENTS = new Set([
  '.gemini',
  '.claude',
  '.codex',
  '.cursor',
  'antigravity',
  'brain',
  'projects',
  'Projects',
  'repos',
  'workspace',
  'workspaces',
  'src',
  'server',
  'app',
  'dist',
  'node_modules',
  'Users',
  'home',
]);

/**
 * Infer a clean repository/project name from raw path strings in session logs
 * before paths are sanitized out of summaries.
 */
export function detectProjectFromText(rawText: string, fallback = 'default-workspace'): string {
  if (!rawText) return fallback;

  // Match common project root patterns on Windows and POSIX
  const patterns = [
    /(?:Projects|repos|workspaces?|code|dev|src)[\\/]([A-Za-z0-9._-]{2,64})/i,
    /[A-Za-z]:\\Users\\[^\\]+\\(?:Desktop|Documents|Projects|repos)\\(?:Projects\\)?([A-Za-z0-9._-]{2,64})/i,
    /\/(?:Users|home)\/[^/]+\/(?:Desktop|Documents|Projects|repos|code|dev)\/(?:Projects\/)?([A-Za-z0-9._-]{2,64})/i,
  ];

  for (const regex of patterns) {
    const match = rawText.match(regex);
    if (match?.[1] && !IGNORED_PATH_SEGMENTS.has(match[1])) {
      return match[1];
    }
  }

  return fallback;
}

export function extractProjectFromCwd(cwdPath: string | undefined, fallback = 'default-workspace'): string {
  if (!cwdPath || typeof cwdPath !== 'string') return fallback;
  const trimmed = cwdPath.trim();
  if (!trimmed) return fallback;
  const base = path.basename(trimmed);
  return base && !IGNORED_PATH_SEGMENTS.has(base) ? base : fallback;
}

export function sanitizeSummary(raw: string): string {
  const cleaned = raw
    .replace(/Created At:\s*\S+/gi, '')
    .replace(/Completed At:\s*\S+/gi, '')
    .replace(/[A-Za-z]:\\[^\s)]+/g, 'project files')
    .replace(/\/(?:Users|home)\/[^\s)]+/g, 'project files')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned ? cleaned.slice(0, 140) : 'Working on active project tasks';
}
