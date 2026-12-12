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

export function scanCursorSessions(cursorProjectsDir: string): {
  agents: WorldAgent[];
  chat: OfficeChatMessage[];
} {
  const agents: WorldAgent[] = [];
  const chat: OfficeChatMessage[] = [];

  if (!fs.existsSync(cursorProjectsDir)) {
    return { agents, chat };
  }

  let projectDirs: fs.Dirent[] = [];
  try {
    projectDirs = fs.readdirSync(cursorProjectsDir, { withFileTypes: true });
  } catch {
    return { agents, chat };
  }

  const now = Date.now();

  for (const projDir of projectDirs) {
    if (!projDir.isDirectory()) continue;
    const transcriptsDir = path.join(cursorProjectsDir, projDir.name, 'agent-transcripts');
    if (!fs.existsSync(transcriptsDir)) continue;

    let files: fs.Dirent[] = [];
    try {
      files = fs.readdirSync(transcriptsDir, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const file of files) {
      if (!file.isFile() || (!file.name.endsWith('.jsonl') && !file.name.endsWith('.txt'))) {
        continue;
      }
      const filePath = path.join(transcriptsDir, file.name);
      let mtimeMs = 0;
      try {
        mtimeMs = fs.statSync(filePath).mtimeMs;
      } catch {
        continue;
      }
      if (now - mtimeMs > ACTIVE_WINDOW_MS) continue;

      const lines = readTailLines(filePath, 32 * 1024);
      const rawTail = lines.slice(-15).join(' ');
      const projectName = detectProjectFromText(
        rawTail,
        projDir.name.split(/[-_]/).filter(Boolean).pop() || 'default-workspace',
      );
      const lastText = sanitizeSummary(lines.slice(-3).join(' '));
      const shortId = file.name.replace(/\.(jsonl|txt)$/, '').slice(0, 6);
      const isIdle = now - mtimeMs > IDLE_THRESHOLD_MS;
      const mapped = inferRoleFromContext(`cursor-${shortId}`, null, lastText);

      const agent: WorldAgent = {
        id: `cursor-${shortId}`,
        name: `Cursor-${shortId}`,
        source: 'cursor',
        role: mapped.role,
        department: mapped.department,
        zone: isIdle ? 'coffee-lounge' : mapped.zone,
        activity: isIdle ? 'idle' : mapped.activity,
        currentTool: null,
        statusBubble: isIdle ? 'Waiting for next task' : formatToolBubble(null, lastText),
        lastSummary: lastText || `Cursor session in ${projectName}`,
        project: projectName,
        updatedAt: mtimeMs,
        needsApproval: false,
      };

      agents.push(agent);
      chat.push({
        id: `chat-cursor-${shortId}-${Math.floor(mtimeMs / 1000)}`,
        agentId: agent.id,
        agentName: agent.name,
        role: agent.role,
        source: 'cursor',
        text: agent.statusBubble,
        kind: 'info',
        timestamp: mtimeMs,
      });
    }
  }

  return { agents, chat };
}
