import fs from 'node:fs';
import path from 'node:path';
import type { OfficeChatMessage, WorldAgent } from '../../src/types/agent.ts';
import { formatToolBubble, inferRoleFromContext } from '../roleMapper.ts';
import {
  ACTIVE_WINDOW_MS,
  IDLE_THRESHOLD_MS,
  detectProjectFromText,
  readTailLines,
  sanitizeSummary,
} from './utils.ts';

interface TranscriptEntry {
  timestamp?: string;
  role?: string;
  type?: string;
  toolName?: string;
  tool?: string;
  name?: string;
  toolSummary?: string;
  summary?: string;
  content?: unknown;
  text?: string;
  cwd?: string;
}

function extractText(entry: TranscriptEntry): string {
  if (typeof entry.text === 'string') return entry.text;
  if (typeof entry.summary === 'string') return entry.summary;
  if (typeof entry.content === 'string') return entry.content;
  if (Array.isArray(entry.content)) {
    return entry.content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && 'text' in part) {
          return String((part as { text?: unknown }).text ?? '');
        }
        return '';
      })
      .join(' ')
      .trim();
  }
  return '';
}

export function scanAntigravitySessions(brainDir: string): {
  agents: WorldAgent[];
  chat: OfficeChatMessage[];
} {
  const agents: WorldAgent[] = [];
  const chat: OfficeChatMessage[] = [];

  if (!fs.existsSync(brainDir)) {
    return { agents, chat };
  }

  let dirs: fs.Dirent[] = [];
  try {
    dirs = fs.readdirSync(brainDir, { withFileTypes: true });
  } catch {
    return { agents, chat };
  }

  const now = Date.now();

  for (const dirent of dirs) {
    if (!dirent.isDirectory()) continue;
    const convId = dirent.name;
    const logPath = path.join(brainDir, convId, '.system_generated', 'logs', 'transcript.jsonl');
    if (!fs.existsSync(logPath)) continue;

    let mtimeMs = 0;
    try {
      mtimeMs = fs.statSync(logPath).mtimeMs;
    } catch {
      continue;
    }

    if (now - mtimeMs > ACTIVE_WINDOW_MS) {
      continue;
    }

    const lines = readTailLines(logPath);
    let lastTool: string | null = null;
    let lastToolSummary = '';
    let lastText = '';
    let detectedProject = 'default-workspace';
    let needsApproval = false;
    let agentLabel = `AGY-${convId.slice(0, 6)}`;

    for (const line of lines.slice(-30)) {
      try {
        const parsed = JSON.parse(line) as TranscriptEntry;
        const tName = parsed.toolName || parsed.tool || parsed.name || null;
        if (tName) {
          lastTool = tName;
          lastToolSummary = parsed.toolSummary || '';
          needsApproval = tName === 'ask_question';
        }
        if (parsed.cwd) {
          const fromCwd = detectProjectFromText(parsed.cwd, '');
          if (fromCwd) detectedProject = fromCwd;
        }
        const txt = extractText(parsed);
        if (txt) {
          const fromTxt = detectProjectFromText(txt, '');
          if (fromTxt) detectedProject = fromTxt;

          lastText = sanitizeSummary(txt);
          if (
            txt.toLowerCase().includes('awaiting approval') ||
            txt.toLowerCase().includes('waiting for approval')
          ) {
            needsApproval = true;
          }
          const roleMatch = txt.match(/(?:Roster name|Swarm Role):\s*([A-Za-z0-9\s_-]+)/i);
          if (roleMatch && roleMatch[1]) {
            agentLabel = roleMatch[1].trim().slice(0, 24);
          }
        }
      } catch {
        // Ignore partial/non-JSON lines during live writes
      }
    }

    const isIdle = now - mtimeMs > IDLE_THRESHOLD_MS;
    const mapped = inferRoleFromContext(agentLabel, lastTool, lastText);
    const zone = needsApproval
      ? 'town-hall'
      : isIdle
        ? 'coffee-lounge'
        : mapped.zone;
    const activity = needsApproval
      ? 'waiting-approval'
      : isIdle
        ? 'idle'
        : mapped.activity;

    const agent: WorldAgent = {
      id: `agy-${convId}`,
      name: agentLabel,
      source: 'antigravity',
      role: mapped.role,
      department: mapped.department,
      zone,
      activity,
      currentTool: isIdle ? null : lastTool,
      statusBubble: needsApproval
        ? 'Needs your approval!'
        : isIdle
          ? 'Waiting for next task'
          : formatToolBubble(lastTool, lastToolSummary),
      lastSummary: lastText || 'Working on active project tasks',
      project: detectedProject,
      updatedAt: mtimeMs,
      needsApproval,
    };

    agents.push(agent);

    chat.push({
      id: `chat-agy-${convId}-${Math.floor(mtimeMs / 1000)}`,
      agentId: agent.id,
      agentName: agent.name,
      role: agent.role,
      source: 'antigravity',
      text: agent.statusBubble,
      kind: needsApproval ? 'approval' : lastTool ? 'tool' : 'info',
      timestamp: mtimeMs,
    });
  }

  return { agents, chat };
}
