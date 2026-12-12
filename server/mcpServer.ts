import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { buildSnapshot, setDemoMode, upsertHeartbeatAgent } from './studioState.ts';
import {
  addMissionHandoff,
  createMission,
  listMissions,
  respondToMissionApproval,
} from './missionStore.ts';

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

server.registerTool(
  'create_mission',
  {
    title: 'Create Client Mission',
    description:
      'Submit a client need or feature request into the Tian\'s World company pipeline so departments can triage, scope, approve, build, and QA it in sync.',
    inputSchema: {
      prompt: z.string().min(1),
      project: z.string().optional(),
      title: z.string().optional(),
      triage: z
        .object({
          category: z.enum(['feature', 'bug', 'ux', 'ops']),
          priority: z.enum(['P0', 'P1', 'P2']),
          effort: z.enum(['S', 'M', 'L']),
        })
        .optional(),
      acceptanceCriteria: z.array(z.string()).optional(),
    },
    _meta: {
      ui: {
        visibility: ['app', 'model'],
      },
    },
  },
  async ({ prompt, project, title, triage, acceptanceCriteria }) => {
    const mission = createMission({ prompt, project, title, triage, acceptanceCriteria });
    const snap = buildSnapshot();
    return {
      content: [
        {
          type: 'text',
          text: `Mission created (${mission.id}): "${mission.title}" -> routed to Product & BA.`,
        },
      ],
      structuredContent: snap as unknown as Record<string, unknown>,
    };
  },
);

server.registerTool(
  'get_missions',
  {
    title: 'Get Company Missions',
    description:
      'List active and pending client missions and department handoffs in Tian\'s World Studio.',
    _meta: {
      ui: {
        visibility: ['app', 'model'],
      },
    },
  },
  async () => {
    const missions = listMissions();
    return {
      content: [
        {
          type: 'text',
          text: `${missions.length} mission(s) on the company board.`,
        },
      ],
      structuredContent: { missions } as unknown as Record<string, unknown>,
    };
  },
);

server.registerTool(
  'handoff_department_task',
  {
    title: 'Handoff Department Task',
    description:
      'Post a department-to-department handoff with tangible artifacts[] and advance a mission stage (intake -> planning -> awaiting-approval -> building -> qa -> done). Moving from qa to awaiting-approval or done requires qaVerified: true.',
    inputSchema: {
      missionId: z.string().min(1),
      fromDepartment: z.string().min(1),
      toDepartment: z.string().min(1),
      note: z.string().min(1),
      stage: z
        .enum([
          'intake',
          'planning',
          'awaiting-approval',
          'building',
          'qa',
          'done',
          'changes-requested',
        ])
        .optional(),
      triage: z
        .object({
          category: z.enum(['feature', 'bug', 'ux', 'ops']),
          priority: z.enum(['P0', 'P1', 'P2']),
          effort: z.enum(['S', 'M', 'L']),
        })
        .optional(),
      acceptanceCriteria: z.array(z.string()).optional(),
      artifacts: z
        .array(
          z.object({
            department: z.string().optional(),
            title: z.string().min(1),
            summary: z.string().min(1),
            pathOrUrl: z.string().optional(),
          }),
        )
        .optional(),
      deliverables: z.array(z.string()).optional(),
      qaVerified: z.boolean().optional(),
      releaseSummary: z.string().optional(),
    },
    _meta: {
      ui: {
        visibility: ['app', 'model'],
      },
    },
  },
  async ({
    missionId,
    fromDepartment,
    toDepartment,
    note,
    stage,
    triage,
    acceptanceCriteria,
    artifacts,
    deliverables,
    qaVerified,
    releaseSummary,
  }) => {
    try {
      const mission = addMissionHandoff(missionId, {
        fromDepartment,
        toDepartment,
        note,
        stage,
        triage,
        acceptanceCriteria,
        artifacts,
        deliverables,
        qaVerified,
        releaseSummary,
      });
      const snap = buildSnapshot();
      return {
        content: [
          {
            type: 'text',
            text: mission
              ? `Handoff recorded (${fromDepartment} -> ${toDepartment}) on ${mission.id} [${mission.stage}].`
              : `Mission ${missionId} not found.`,
          },
        ],
        structuredContent: snap as unknown as Record<string, unknown>,
      };
    } catch (err) {
      return {
        isError: true,
        content: [
          {
            type: 'text',
            text: err instanceof Error ? err.message : 'Handoff rejected by Hard QA Gate.',
          },
        ],
      };
    }
  },
);

server.registerTool(
  'approve_mission',
  {
    title: 'Approve or Request Changes on Mission',
    description: 'Client/user approval decision for an active mission.',
    inputSchema: {
      missionId: z.string().min(1),
      decision: z.enum(['approve', 'request-changes']),
      feedback: z.string().optional(),
    },
    _meta: {
      ui: {
        visibility: ['app', 'model'],
      },
    },
  },
  async ({ missionId, decision, feedback }) => {
    const mission = respondToMissionApproval(missionId, decision, feedback);
    const snap = buildSnapshot();
    return {
      content: [
        {
          type: 'text',
          text: mission
            ? `Mission ${mission.id} is now ${mission.stage}.`
            : `Mission ${missionId} not found.`,
        },
      ],
      structuredContent: snap as unknown as Record<string, unknown>,
    };
  },
);

server.registerPrompt(
  'company_workflow',
  {
    title: "Tian's World Company Workflow",
    description:
      'Turn any client request into a synced multi-department execution (Product & BA -> Approval -> Engineering -> Security & QA) tracked live in Tian\'s World Studio.',
    argsSchema: {
      client_request: z.string().optional(),
    },
  },
  ({ client_request }) => ({
    messages: [
      {
        role: 'user',
        content: {
          type: 'text',
          text: [
            `Operate as a coordinated tech company synced with Tian's World Studio:`,
            `1. Call create_mission with the client request${client_request ? `: "${client_request}"` : ''}.`,
            `2. Product & BA: Inspect the codebase, identify affected modules/skills, and record a handoff (stage: "planning" -> "awaiting-approval"). Ask 1 clear question if anything is ambiguous.`,
            `3. Wait for user approval, then dispatch UI/UX & Engineering (stage: "building") and report live progress via report_agent_status.`,
            `4. Security & QA: Run typecheck, lint, tests, and live UI checks (stage: "qa").`,
            `5. Mark the mission "done" via handoff_department_task with deliverables and summarize in plain English.`,
          ].join('\n'),
        },
      },
    ],
  }),
);

const transport = new StdioServerTransport();
await server.connect(transport);
