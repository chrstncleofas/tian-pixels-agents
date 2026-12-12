import fs from 'node:fs';
import path from 'node:path';
import type { OfficeChatMessage, WorldAgent } from '../../src/types/agent.ts';
import { formatToolBubble, inferRoleFromContext } from '../roleMapper.ts';
import {
  ACTIVE_WINDOW_MS,
  IDLE_THRESHOLD_MS,
  extractProjectFromCwd,
  readTailLines,
  sanitizeSummary,
} from './utils.ts';

interface ClaudeLogLine {
  type?: string;
  timestamp?: string;
  cwd?: string;
  message?: {
    role?: string;
    content?: Array<{
      type?: string;
      name?: string;
      text?: string;
    }>;
  };
}

function cleanClaudeProjectName(rawDirName: string): string {
  // Claude project dirs look like "C--Users-Dev-Projects-my-app" or "-Users-dev-my-app"
  const parts = rawDirName.split(/[-_]{1,2}/).filter(Boolean);
  return parts[parts.length - 1] || rawDirName;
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

      const lines = readTailLines(filePath, 48 * 1024);
      let lastTool: string | null = null;
      let lastText = '';
      let projectName = cleanClaudeProjectName(projDir.name);

      for (const line of lines.slice(-20)) {
        try {
          const parsed = JSON.parse(line) as ClaudeLogLine;
          if (parsed.cwd) {
            projectName = extractProjectFromCwd(parsed.cwd, projectName);
          }
          const contents = parsed.message?.content;
          if (Array.isArray(contents)) {
            for (const block of contents) {
              if (block.type === 'tool_use' && block.name) {
                lastTool = block.name;
              }
              if (block.type === 'text' && block.text) {
                lastText = sanitizeSummary(block.text.slice(0, 200));
              }
            }
          }
        } catch {
          // Ignore partial line writes
        }
      }

      const isIdle = now - mtimeMs > IDLE_THRESHOLD_MS;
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
        lastSummary: lastText || `Session in ${projectName}`,
        project: projectName,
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
