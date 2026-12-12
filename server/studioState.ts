import os from 'node:os';
import path from 'node:path';
import type {
  AgentActivity,
  AgentSource,
  OfficeChatMessage,
  WorldAgent,
  WorldSnapshot,
} from '../src/types/agent.ts';
import { formatToolBubble, inferRoleFromContext } from './roleMapper.ts';
import { listMissions } from './missionStore.ts';
import { discoverWorkspaceSkills } from './studioConfig.ts';
import { computeSafetyPulse } from './studioHealth.ts';
import { scanAntigravitySessions } from './watchers/antigravityWatcher.ts';
import { scanClaudeSessions } from './watchers/claudeWatcher.ts';
import { scanCodexSessions } from './watchers/codexWatcher.ts';
import { scanCursorSessions } from './watchers/cursorWatcher.ts';
import { ACTIVE_WINDOW_MS, IDLE_THRESHOLD_MS, sanitizeSummary } from './watchers/utils.ts';

const BUILD_ID = String(Date.now());
const HOME_DIR = os.homedir();
const ANTIGRAVITY_BRAIN_DIR = path.join(HOME_DIR, '.gemini', 'antigravity', 'brain');
const CLAUDE_PROJECTS_DIR = path.join(HOME_DIR, '.claude', 'projects');
const CODEX_SESSIONS_DIR = path.join(HOME_DIR, '.codex', 'sessions');
const CURSOR_PROJECTS_DIR = path.join(HOME_DIR, '.cursor', 'projects');

let demoMode = false;

export interface HeartbeatPayload {
  id: string;
  name: string;
  source?: AgentSource;
  project?: string;
  tool?: string | null;
  summary?: string;
  statusBubble?: string;
  needsApproval?: boolean;
  activity?: AgentActivity;
}

const heartbeatStore = new Map<string, { agent: WorldAgent; chat: OfficeChatMessage }>();

export function getDemoMode(): boolean {
  return demoMode;
}

export function setDemoMode(enabled: boolean): void {
  demoMode = enabled;
}

export function upsertHeartbeatAgent(payload: HeartbeatPayload): WorldAgent {
  const now = Date.now();
  const safeId = String(payload.id).trim().slice(0, 80);
  const safeName = String(payload.name).trim().slice(0, 40) || safeId;
  const source: AgentSource = payload.source ?? 'custom';
  const project = String(payload.project ?? 'default-workspace').trim().slice(0, 64) || 'default-workspace';
  const tool = payload.tool ? String(payload.tool).slice(0, 48) : null;
  const summary = sanitizeSummary(String(payload.summary ?? `Active in ${project}`));
  const needsApproval = Boolean(payload.needsApproval);

  const mapped = inferRoleFromContext(safeName, tool, summary);
  const activity: AgentActivity = needsApproval
    ? 'waiting-approval'
    : payload.activity ?? mapped.activity;
  const zone = needsApproval ? 'town-hall' : mapped.zone;
  const statusBubble =
    payload.statusBubble?.trim().slice(0, 96) ||
    (needsApproval ? 'Needs your approval!' : formatToolBubble(tool, summary));

  const agent: WorldAgent = {
    id: safeId,
    name: safeName,
    source,
    role: mapped.role,
    department: mapped.department,
    zone,
    activity,
    currentTool: tool,
    statusBubble,
    lastSummary: summary,
    project,
    updatedAt: now,
    needsApproval,
  };

  const chat: OfficeChatMessage = {
    id: `chat-hb-${safeId}-${Math.floor(now / 1000)}`,
    agentId: safeId,
    agentName: safeName,
    role: mapped.role,
    source,
    text: statusBubble,
    kind: needsApproval ? 'approval' : tool ? 'tool' : 'info',
    timestamp: now,
  };

  heartbeatStore.set(safeId, { agent, chat });
  return agent;
}

export function removeHeartbeatAgent(id: string): boolean {
  return heartbeatStore.delete(id);
}

function getActiveHeartbeats(now: number): { agents: WorldAgent[]; chat: OfficeChatMessage[] } {
  const agents: WorldAgent[] = [];
  const chat: OfficeChatMessage[] = [];

  for (const [id, entry] of heartbeatStore.entries()) {
    const age = now - entry.agent.updatedAt;
    if (age > ACTIVE_WINDOW_MS) {
      heartbeatStore.delete(id);
      continue;
    }
    const isIdle = age > IDLE_THRESHOLD_MS && !entry.agent.needsApproval;
    agents.push(
      isIdle
        ? {
            ...entry.agent,
            zone: 'coffee-lounge',
            activity: 'idle',
            currentTool: null,
            statusBubble: 'Waiting for next task',
          }
        : entry.agent,
    );
    chat.push(entry.chat);
  }

  return { agents, chat };
}

function buildDemoSquad(): { agents: WorldAgent[]; chat: OfficeChatMessage[] } {
  const now = Date.now();
  const demoProject = 'my-app-workspace';

  const agents: WorldAgent[] = [
    // 1. Leadership Suite (4)
    {
      id: 'demo-ceo',
      name: 'Product Lead',
      source: 'demo',
      role: 'CTO',
      department: 'Executive & Architecture',
      zone: 'town-hall',
      activity: 'waiting-approval',
      currentTool: 'Project Roadmap',
      statusBubble: 'Spec ready for your go-signal!',
      lastSummary: 'Reviewing feature scope, priorities, and acceptance criteria',
      project: demoProject,
      updatedAt: now,
      needsApproval: true,
    },
    {
      id: 'demo-cto',
      name: 'System Architect',
      source: 'demo',
      role: 'CTO',
      department: 'Executive & Architecture',
      zone: 'town-hall',
      activity: 'planning',
      currentTool: 'Architecture',
      statusBubble: 'Mapping APIs & data boundaries',
      lastSummary: 'Designing service contracts, schemas, and auth flows',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-manager',
      name: 'Engineering Manager',
      source: 'demo',
      role: 'Engineering Manager',
      department: 'Executive & Architecture',
      zone: 'town-hall',
      activity: 'planning',
      currentTool: 'Team Sync',
      statusBubble: 'Coordinating all departments',
      lastSummary: 'Dispatching parallel tasks across Design, Dev, Security & QA',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-gatekeeper',
      name: 'Release Gatekeeper',
      source: 'demo',
      role: 'Engineering Manager',
      department: 'Executive & Architecture',
      zone: 'town-hall',
      activity: 'planning',
      currentTool: 'Release Checklist',
      statusBubble: 'Checking merge readiness',
      lastSummary: 'Verifying typecheck, test suite, and rollback safety',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },

    // 2. Senior Builders (4)
    {
      id: 'demo-senior-be',
      name: 'Backend Developer',
      source: 'demo',
      role: 'Senior Software Engineer',
      department: 'Engineering',
      zone: 'forge',
      activity: 'coding',
      currentTool: 'Server & Database',
      statusBubble: 'Building reliable server APIs',
      lastSummary: 'Implementing transactions, validation, and data persistence',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-senior-fe',
      name: 'Frontend Developer',
      source: 'demo',
      role: 'Senior Software Engineer',
      department: 'Engineering',
      zone: 'forge',
      activity: 'coding',
      currentTool: 'Web App',
      statusBubble: 'Connecting client state & views',
      lastSummary: 'Building responsive React components and typed API hooks',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-senior-api',
      name: 'API & Integrations Dev',
      source: 'demo',
      role: 'Senior Software Engineer',
      department: 'Engineering',
      zone: 'forge',
      activity: 'coding',
      currentTool: 'Integrations',
      statusBubble: 'Syncing webhooks & retries',
      lastSummary: 'Hardening idempotency keys and external webhook handlers',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-senior-data',
      name: 'Data & Jobs Dev',
      source: 'demo',
      role: 'Senior Software Engineer',
      department: 'Engineering',
      zone: 'forge',
      activity: 'coding',
      currentTool: 'Background Jobs',
      statusBubble: 'Optimizing async workers',
      lastSummary: 'Tuning queue workers, exports, and scheduled tasks',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },

    // 3. App Builders (4)
    {
      id: 'demo-uiux',
      name: 'UI/UX Designer',
      source: 'demo',
      role: 'Junior Software Engineer',
      department: 'Engineering',
      zone: 'dev-desks',
      activity: 'coding',
      currentTool: 'UI/UX Design',
      statusBubble: 'Crafting clean screen layouts',
      lastSummary: 'Refining spacing, accessible contrast, and empty states',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-mobile',
      name: 'Mobile Layout Dev',
      source: 'demo',
      role: 'Junior Software Engineer',
      department: 'Engineering',
      zone: 'dev-desks',
      activity: 'coding',
      currentTool: 'Responsive UI',
      statusBubble: 'Polishing mobile & tablet views',
      lastSummary: 'Testing 320px to 1440px breakpoints with zero overflow',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-design-sys',
      name: 'Design System Dev',
      source: 'demo',
      role: 'Junior Software Engineer',
      department: 'Engineering',
      zone: 'dev-desks',
      activity: 'coding',
      currentTool: 'Component Library',
      statusBubble: 'Aligning reusable components',
      lastSummary: 'Standardizing tokens, icons, and interactive states',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-docs-copy',
      name: 'DX & Docs Writer',
      source: 'demo',
      role: 'Junior Software Engineer',
      department: 'Engineering',
      zone: 'dev-desks',
      activity: 'coding',
      currentTool: 'Developer Docs',
      statusBubble: 'Writing clear user & API docs',
      lastSummary: 'Updating README guides, error messages, and onboarding notes',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },

    // 4. Planning & Research (4)
    {
      id: 'demo-researcher',
      name: 'Codebase Researcher',
      source: 'demo',
      role: 'BA / Systems Analyst',
      department: 'Research & BA',
      zone: 'mage-tower',
      activity: 'researching',
      currentTool: 'Codebase Map',
      statusBubble: 'Tracing dependencies & callers',
      lastSummary: 'Mapping affected modules before edits begin',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-ba',
      name: 'Product Analyst',
      source: 'demo',
      role: 'BA / Systems Analyst',
      department: 'Research & BA',
      zone: 'mage-tower',
      activity: 'researching',
      currentTool: 'Requirements',
      statusBubble: 'Validating edge cases',
      lastSummary: 'Checking user flows, permissions, and state transitions',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-parity',
      name: 'Contract Parity Analyst',
      source: 'demo',
      role: 'BA / Systems Analyst',
      department: 'Research & BA',
      zone: 'mage-tower',
      activity: 'researching',
      currentTool: 'API Parity',
      statusBubble: 'Verifying client-server types',
      lastSummary: 'Comparing request/response payloads across frontend and backend',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-docs',
      name: 'Docs Researcher',
      source: 'demo',
      role: 'BA / Systems Analyst',
      department: 'Research & BA',
      zone: 'mage-tower',
      activity: 'researching',
      currentTool: 'SDK & Docs Lookup',
      statusBubble: 'Checking latest library APIs',
      lastSummary: 'Verifying framework docs and best practices',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },

    // 5. Systems & Security (4)
    {
      id: 'demo-sec',
      name: 'System Security',
      source: 'demo',
      role: 'IT / DevOps',
      department: 'IT & Infrastructure',
      zone: 'server-room',
      activity: 'ops',
      currentTool: 'Auth & RBAC',
      statusBubble: 'Hardening API boundaries',
      lastSummary: 'Enforcing server-side auth, RBAC, and input validation',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-db',
      name: 'Database & Migrations',
      source: 'demo',
      role: 'IT / DevOps',
      department: 'IT & Infrastructure',
      zone: 'server-room',
      activity: 'ops',
      currentTool: 'Schema & Migrations',
      statusBubble: 'Checking migration safety',
      lastSummary: 'Ensuring backward-compatible expand-first DB migrations',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-devops',
      name: 'DevOps & CI/CD',
      source: 'demo',
      role: 'IT / DevOps',
      department: 'IT & Infrastructure',
      zone: 'server-room',
      activity: 'ops',
      currentTool: 'Build & Pipelines',
      statusBubble: 'Monitoring build health',
      lastSummary: 'Keeping containers, env config, and CI checks green',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-secrets',
      name: 'Secrets & Compliance',
      source: 'demo',
      role: 'IT / DevOps',
      department: 'IT & Infrastructure',
      zone: 'server-room',
      activity: 'ops',
      currentTool: 'Secret Scan',
      statusBubble: 'Scanning for leaked keys',
      lastSummary: 'Verifying zero hardcoded credentials or unsafe logs',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },

    // 6. Quality Checks (4)
    {
      id: 'demo-qa-tester',
      name: 'QA Tester',
      source: 'demo',
      role: 'QA / Verifier',
      department: 'QA & Verification',
      zone: 'proving-grounds',
      activity: 'testing',
      currentTool: 'Automated Tests',
      statusBubble: 'Running unit & integration tests',
      lastSummary: 'Executing test suites and verifying edge cases',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-qa-lint',
      name: 'Code Quality Guard',
      source: 'demo',
      role: 'QA / Verifier',
      department: 'QA & Verification',
      zone: 'proving-grounds',
      activity: 'testing',
      currentTool: 'Typecheck & Lint',
      statusBubble: 'Checking types & lint rules',
      lastSummary: 'Running strict TypeScript and ESLint verification',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-qa-sec',
      name: 'Security QA Tester',
      source: 'demo',
      role: 'QA / Verifier',
      department: 'QA & Verification',
      zone: 'proving-grounds',
      activity: 'testing',
      currentTool: 'AuthZ Tests',
      statusBubble: 'Testing 401/403 boundaries',
      lastSummary: 'Verifying unauthorized requests fail closed with clean errors',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-qa-perf',
      name: 'Performance Auditor',
      source: 'demo',
      role: 'QA / Verifier',
      department: 'QA & Verification',
      zone: 'proving-grounds',
      activity: 'testing',
      currentTool: 'Bundle & Perf',
      statusBubble: 'Checking bundle & query speed',
      lastSummary: 'Auditing render performance and N+1 queries',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },

    // 7. Live App Testing (4)
    {
      id: 'demo-qa-desktop',
      name: 'Desktop QA Scout',
      source: 'demo',
      role: 'QA / Verifier',
      department: 'QA & Verification',
      zone: 'watchtower',
      activity: 'browsing',
      currentTool: 'Desktop Browser QA',
      statusBubble: 'Checking live desktop UI',
      lastSummary: 'Inspecting rendered flows and console errors on desktop',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-qa-mobile',
      name: 'Mobile QA Scout',
      source: 'demo',
      role: 'QA / Verifier',
      department: 'QA & Verification',
      zone: 'watchtower',
      activity: 'browsing',
      currentTool: 'Mobile Viewport QA',
      statusBubble: 'Checking phone & tablet views',
      lastSummary: 'Testing touch targets and responsive layouts',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-qa-a11y',
      name: 'Accessibility Scout',
      source: 'demo',
      role: 'QA / Verifier',
      department: 'QA & Verification',
      zone: 'watchtower',
      activity: 'browsing',
      currentTool: 'A11y Audit',
      statusBubble: 'Checking keyboard & ARIA labels',
      lastSummary: 'Ensuring focus order, labels, and contrast pass checks',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
    {
      id: 'demo-qa-flow',
      name: 'User Flow Scout',
      source: 'demo',
      role: 'QA / Verifier',
      department: 'QA & Verification',
      zone: 'watchtower',
      activity: 'browsing',
      currentTool: 'End-to-End Flow',
      statusBubble: 'Testing critical user journeys',
      lastSummary: 'Walking through signup, core workflows, and error recovery',
      project: demoProject,
      updatedAt: now,
      needsApproval: false,
    },
  ];

  const chat: OfficeChatMessage[] = [
    {
      id: 'demo-chat-1',
      agentId: 'demo-ceo',
      agentName: 'Product Lead',
      role: 'CTO',
      source: 'demo',
      text: 'All 7 studio teams are synced with your workspace skills and standing by.',
      kind: 'approval',
      timestamp: now - 40_000,
    },
    {
      id: 'demo-chat-2',
      agentId: 'demo-uiux',
      agentName: 'UI/UX Designer',
      role: 'Junior Software Engineer',
      source: 'demo',
      text: 'Refined responsive layouts and accessible labels across components.',
      kind: 'tool',
      timestamp: now - 25_000,
    },
    {
      id: 'demo-chat-3',
      agentId: 'demo-qa-tester',
      agentName: 'QA Tester',
      role: 'QA / Verifier',
      source: 'demo',
      text: 'All automated quality, security, and layout checks passed!',
      kind: 'done',
      timestamp: now - 10_000,
    },
  ];

  return { agents, chat };
}

export function buildSnapshot(): WorldSnapshot {
  const now = Date.now();
  const agy = scanAntigravitySessions(ANTIGRAVITY_BRAIN_DIR);
  const claude = scanClaudeSessions(CLAUDE_PROJECTS_DIR);
  const codex = scanCodexSessions(CODEX_SESSIONS_DIR);
  const cursor = scanCursorSessions(CURSOR_PROJECTS_DIR);
  const heartbeats = getActiveHeartbeats(now);

  const liveAgents = [
    ...agy.agents,
    ...claude.agents,
    ...codex.agents,
    ...cursor.agents,
    ...heartbeats.agents,
  ];
  const liveChat = [
    ...agy.chat,
    ...claude.chat,
    ...codex.chat,
    ...cursor.chat,
    ...heartbeats.chat,
  ];

  const useDemo = demoMode || liveAgents.length === 0;
  const demo = useDemo ? buildDemoSquad() : { agents: [], chat: [] };

  const agents = [...liveAgents, ...(demoMode ? demo.agents : liveAgents.length === 0 ? demo.agents : [])];
  const chat = [...liveChat, ...(demoMode ? demo.chat : liveAgents.length === 0 ? demo.chat : [])]
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 40);

  const projects = Array.from(new Set(agents.map((a) => a.project).filter(Boolean))).sort();
  const discoveredSkills = discoverWorkspaceSkills();
  const safetyPulse = computeSafetyPulse(agents);
  const missions = listMissions();

  return {
    agents,
    chat,
    demoMode: useDemo,
    serverTime: now,
    buildId: BUILD_ID,
    projects,
    discoveredSkills,
    safetyPulse,
    missions,
    watchedPaths: {
      antigravity: ANTIGRAVITY_BRAIN_DIR,
      claude: CLAUDE_PROJECTS_DIR,
      codex: CODEX_SESSIONS_DIR,
      cursor: CURSOR_PROJECTS_DIR,
    },
  };
}
