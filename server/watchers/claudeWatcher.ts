import fs from 'node:fs';
import path from 'node:path';
import type { OfficeChatMessage, WorldAgent } from '../../src/types/agent.ts';
import { formatToolBubble, inferRoleFromContext } from '../roleMapper.ts';

interface ClaudeLogLine {
  type?: string;
  timestamp?: string;
  message?: {
    role?: string;
    content?: Array<{
      type?: string;
      name?: string;
      text?: string;
    }>;
  };
}

const ACTIVE_WINDOW_MS = 10 * 60 * 1000;

function readTail(filePath: string, maxBytes = 48 * 1024): string[] {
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

export function scanClaudeSessions(claudeProjectsDir: string): {
  agents: WorldAgent[];
  chat: OfficeChatMessage[];
} {
  const agents: WorldAgent[] = [];
  const chat: OfficeChatMessage[] = [];

  if (!fs.existsSync(claudeProjectsDir)) {
    return { agents, chat };
  }

  let projectDirs: fs.Dirent[] = [];
  try {
    projectDirs = fs.readdirSync(claudeProjectsDir, { withFileTypes: true });
  } catch {
    return { agents, chat };
  }

  const now = Date.now();

  for (const projDir of projectDirs) {
    if (!projDir.isDirectory()) continue;
    const fullProjPath = path.join(claudeProjectsDir, projDir.name);

    let files: fs.Dirent[] = [];
    try {
      files = fs.readdirSync(fullProjPath, { withFileTypes: true });
    } catch {
      continue;
    }

    for (const file of files) {
      if (!file.isFile() || !file.name.endsWith('.jsonl')) continue;
      const filePath = path.join(fullProjPath, file.name);
      let mtimeMs = 0;
      try {
        mtimeMs = fs.statSync(filePath).mtimeMs;
      } catch {
        continue;
      }
      if (now - mtimeMs > ACTIVE_WINDOW_MS) continue;

      const lines = readTail(filePath);
      let lastTool: string | null = null;
      let lastText = '';

      for (const line of lines.slice(-20)) {
        try {
          const parsed = JSON.parse(line) as ClaudeLogLine;
          const contents = parsed.message?.content;
          if (Array.isArray(contents)) {
            for (const block of contents) {
              if (block.type === 'tool_use' && block.name) {
                lastTool = block.name;
              }
              if (block.type === 'text' && block.text) {
                lastText = block.text.slice(0, 200);
              }
            }
          }
        } catch {
          // Ignore partial line writes
        }
      }

      const isIdle = now - mtimeMs > 45_000;
      const mapped = inferRoleFromContext(file.name, lastTool, lastText);
      const shortId = file.name.replace('.jsonl', '').slice(0, 6);
      const agent: WorldAgent = {
        id: `claude-${shortId}`,
        name: `Claude-${shortId}`,
        source: 'claude',
        role: mapped.role,
        department: mapped.department,
        zone: isIdle ? 'coffee-lounge' : mapped.zone,
        activity: isIdle ? 'idle' : mapped.activity,
        currentTool: isIdle ? null : lastTool,
        statusBubble: isIdle ? 'Resting at Coffee Lounge' : formatToolBubble(lastTool),
        lastSummary: lastText || `Session in ${projDir.name}`,
        project: projDir.name,
        updatedAt: mtimeMs,
        needsApproval: false,
      };

      agents.push(agent);
      chat.push({
        id: `chat-claude-${shortId}-${Math.floor(mtimeMs / 1000)}`,
        agentId: agent.id,
        agentName: agent.name,
        role: agent.role,
        source: 'claude',
        text: agent.statusBubble,
        kind: lastTool ? 'tool' : 'info',
        timestamp: mtimeMs,
      });
    }
  }

  return { agents, chat };
}
