import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { buildSnapshot, setDemoMode, upsertHeartbeatAgent } from './studioState.ts';

const APP_URI = 'ui://tians-world/studio.html';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const SINGLEFILE_HTML = path.resolve(HERE, 'index.html');
const FALLBACK_HTML = path.resolve(HERE, '..', 'dist-mcp', 'index.html');

function loadStudioHtml(): string {
  const target = fs.existsSync(SINGLEFILE_HTML) ? SINGLEFILE_HTML : FALLBACK_HTML;
  if (fs.existsSync(target)) {
    return fs.readFileSync(target, 'utf-8');
  }
  return '<!doctype html><html><body style="background:#020617;color:#e2e8f0;font-family:sans-serif;padding:24px"><h2>Tian\'s World Studio</h2><p>Run <code>npm run build:mcp</code> to generate the bundled studio UI.</p></body></html>';
}

const server = new McpServer({
  name: 'tians-world-studio',
  version: '1.0.0',
});

server.registerResource(
  'tians_world_studio_ui',
  APP_URI,
  {
    title: "Tian's World Studio",
    description: "Interactive pixel office dashboard for Tian's World Studio",
    mimeType: 'text/html;profile=mcp-app',
    _meta: {
      ui: {
        prefersBorder: false,
      },
    },
  },
  async () => ({
    contents: [
      {
        uri: APP_URI,
        mimeType: 'text/html;profile=mcp-app',
        text: loadStudioHtml(),
      },
    ],
  }),
);

server.registerTool(
  'open_studio',
  {
    title: "Tian's World Studio",
    description: "Open Tian's World Studio pixel office inside Antigravity to watch your active team and live project updates.",
    _meta: {
      ui: {
        resourceUri: APP_URI,
      },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: "Tian's World", hideFloatingComposer: false },
          { type: 'global', title: "Tian's World" },
        ],
      },
    },
  },
  async () => {
    const snap = buildSnapshot();
    return {
      content: [
        {
          type: 'text',
          text: `Tian's World Studio is open (${snap.agents.length} teammates synced).`,
        },
      ],
      structuredContent: snap as unknown as Record<string, unknown>,
    };
  },
);

server.registerTool(
  'get_studio_state',
  {
    title: 'Get Studio State',
    description: "Read the current teammate positions, rooms, and activity feed in Tian's World Studio.",
    _meta: {
      ui: {
        visibility: ['app', 'model'],
      },
    },
  },
  async () => {
    const snap = buildSnapshot();
    return {
      content: [
        {
          type: 'text',
          text: `${snap.agents.length} teammates active across Leadership, Engineering, Product & BA, IT & Ops, and QA.`,
        },
      ],
      structuredContent: snap as unknown as Record<string, unknown>,
    };
  },
);

server.registerTool(
  'set_demo_mode',
  {
    title: 'Toggle Full Studio Team',
    description: "Toggle the full 28-person studio roster ON or OFF inside Tian's World Studio.",
    inputSchema: {
      enabled: z.boolean(),
    },
    _meta: {
      ui: {
        visibility: ['app'],
      },
    },
  },
  async ({ enabled }) => {
    setDemoMode(Boolean(enabled));
    const snap = buildSnapshot();
    return {
      content: [
        {
          type: 'text',
          text: `Full studio team is now ${snap.demoMode ? 'ON' : 'OFF'}.`,
        },
      ],
      structuredContent: snap as unknown as Record<string, unknown>,
    };
  },
);

server.registerTool(
  'report_agent_status',
  {
    title: 'Report Agent Status',
    description:
      'Report live status from any AI agent (Antigravity, Codex, Claude, Cursor, or custom script) into Tian\'s World Studio.',
    inputSchema: {
      id: z.string().min(1),
      name: z.string().min(1),
      source: z.enum(['antigravity', 'codex', 'claude', 'cursor', 'gemini', 'custom']).optional(),
      project: z.string().optional(),
      tool: z.string().optional(),
      summary: z.string().optional(),
      statusBubble: z.string().optional(),
      needsApproval: z.boolean().optional(),
    },
    _meta: {
      ui: {
        visibility: ['app', 'model'],
      },
    },
  },
  async (args) => {
    const agent = upsertHeartbeatAgent(args);
    const snap = buildSnapshot();
    return {
      content: [
        {
          type: 'text',
          text: `Updated ${agent.name} (${agent.source}) in ${agent.project}: ${agent.statusBubble}`,
        },
      ],
      structuredContent: snap as unknown as Record<string, unknown>,
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
