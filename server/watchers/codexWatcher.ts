import fs from 'node:fs';
import path from 'node:path';
import type { OfficeChatMessage, WorldAgent } from '../../src/types/agent.ts';
import { formatToolBubble, inferRoleFromContext } from '../roleMapper.ts';
import {
  ACTIVE_WINDOW_MS,
  IDLE_THRESHOLD_MS,
  detectProjectFromText,
  extractProjectFromCwd,
  readTailLines,
  sanitizeSummary,
} from './utils.ts';

interface CodexLogEntry {
  type?: string;
  cwd?: string;
  payload?: {
    cwd?: string;
    name?: string;
    type?: string;
    role?: string;
    message?: string;
    content?: Array<{ text?: string }>;
  };
  item?: {
    type?: string;
    name?: string;
    text?: string;
  };
  text?: string;
}

function collectRecentJsonlFiles(rootDir: string, maxDepth = 4): string[] {
  const results: string[] = [];
  const walk = (dir: string, depth: number) => {
    if (depth > maxDepth) return;
    let entries: fs.Dirent[] = [];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath, depth + 1);
      } else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
        results.push(fullPath);
      }
    }
  };
  walk(rootDir, 0);
  return results;
}

export function scanCodexSessions(codexSessionsDir: string): {
  agents: WorldAgent[];
  chat: OfficeChatMessage[];
} {
  const agents: WorldAgent[] = [];
  const chat: OfficeChatMessage[] = [];

  if (!fs.existsSync(codexSessionsDir)) {
    return { agents, chat };
  }

  const now = Date.now();
  const files = collectRecentJsonlFiles(codexSessionsDir);

  for (const filePath of files) {
    let mtimeMs = 0;
    try {
      mtimeMs = fs.statSync(filePath).mtimeMs;
    } catch {
      continue;
    }
    if (now - mtimeMs > ACTIVE_WINDOW_MS) continue;

    const lines = readTailLines(filePath, 48 * 1024);
    let lastTool: string | null = null;
    let lastText = '';
    let projectName = 'default-workspace';
    let needsApproval = false;

    for (const line of lines.slice(-25)) {
      try {
        const parsed = JSON.parse(line) as CodexLogEntry;
        const cwd = parsed.cwd || parsed.payload?.cwd;
        if (cwd) {
          projectName = extractProjectFromCwd(cwd, projectName);
        }

        const toolName = parsed.payload?.name || parsed.item?.name || null;
        if (toolName) {
          lastTool = toolName;
        }

        const rawText =
          parsed.text ||
          parsed.item?.text ||
          parsed.payload?.message ||
          parsed.payload?.content?.map((c) => c.text ?? '').join(' ') ||
          '';

        if (rawText.trim()) {
          const fromTxt = detectProjectFromText(rawText, '');
          if (fromTxt) projectName = fromTxt;
          lastText = sanitizeSummary(rawText);
          if (
            rawText.toLowerCase().includes('approval') ||
            rawText.toLowerCase().includes('confirm')
          ) {
            needsApproval = parsed.type === 'approval_request';
          }
        }
      } catch {
        // Ignore partial line writes
      }
    }

    const baseName = path.basename(filePath, '.jsonl');
    const shortId = baseName.slice(-6);
    const isIdle = now - mtimeMs > IDLE_THRESHOLD_MS;
    const mapped = inferRoleFromContext(`codex-${shortId}`, lastTool, lastText);

    const agent: WorldAgent = {
      id: `codex-${shortId}`,
      name: `Codex-${shortId}`,
      source: 'codex',
      role: mapped.role,
      department: mapped.department,
      zone: needsApproval ? 'town-hall' : isIdle ? 'coffee-lounge' : mapped.zone,
      activity: needsApproval ? 'waiting-approval' : isIdle ? 'idle' : mapped.activity,
      currentTool: isIdle ? null : lastTool,
      statusBubble: needsApproval
        ? 'Needs your approval!'
        : isIdle
          ? 'Waiting for next task'
          : formatToolBubble(lastTool),
      lastSummary: lastText || `Codex session in ${projectName}`,
      project: projectName,
      updatedAt: mtimeMs,
      needsApproval,
    };

    agents.push(agent);
    chat.push({
      id: `chat-codex-${shortId}-${Math.floor(mtimeMs / 1000)}`,
      agentId: agent.id,
      agentName: agent.name,
      role: agent.role,
      source: 'codex',
      text: agent.statusBubble,
      kind: needsApproval ? 'approval' : lastTool ? 'tool' : 'info',
      timestamp: mtimeMs,
    });
  }

  return { agents, chat };
}
