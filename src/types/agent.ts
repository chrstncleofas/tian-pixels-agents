export type AgentSource =
  | 'antigravity'
  | 'codex'
  | 'claude'
  | 'cursor'
  | 'gemini'
  | 'custom'
  | 'demo';

export type ITRole =
  | 'CTO'
  | 'Engineering Manager'
  | 'Senior Software Engineer'
  | 'Junior Software Engineer'
  | 'IT / DevOps'
  | 'BA / Systems Analyst'
  | 'QA / Verifier';

export type ITDepartment =
  | 'Executive & Architecture'
  | 'Engineering'
  | 'IT & Infrastructure'
  | 'Research & BA'
  | 'QA & Verification';

export type WorldZone =
  | 'town-hall'
  | 'forge'
  | 'dev-desks'
  | 'mage-tower'
  | 'server-room'
  | 'proving-grounds'
  | 'watchtower'
  | 'coffee-lounge';

export type AgentActivity =
  | 'planning'
  | 'coding'
  | 'researching'
  | 'testing'
  | 'browsing'
  | 'ops'
  | 'waiting-approval'
  | 'idle';

export interface WorldAgent {
  id: string;
  name: string;
  source: AgentSource;
  role: ITRole;
  department: ITDepartment;
  zone: WorldZone;
  activity: AgentActivity;
  currentTool: string | null;
  statusBubble: string;
  lastSummary: string;
  project: string;
  updatedAt: number;
  needsApproval: boolean;
}

export interface OfficeChatMessage {
  id: string;
  agentId: string;
  agentName: string;
  role: ITRole;
  source: AgentSource;
  text: string;
  kind: 'info' | 'tool' | 'approval' | 'done' | 'error';
  timestamp: number;
}

export interface StudioSkillEntry {
  name: string;
  description: string;
  source: 'workspace' | 'config';
}

export interface AppSafetyPulse {
  overallLevel: 'green' | 'yellow' | 'red';
  hasRecentTests: boolean;
  hasRecentMobileQa: boolean;
  secretsSafe: boolean;
  lastCommitMinutesAgo: number | null;
  dirtyFilesCount: number;
}

export type MissionStage =
  | 'intake'
  | 'planning'
  | 'awaiting-approval'
  | 'building'
  | 'qa'
  | 'done'
  | 'changes-requested';

export interface MissionHandoff {
  id: string;
  fromDepartment: string;
  toDepartment: string;
  note: string;
  timestamp: number;
}

export interface MissionTriage {
  category: 'feature' | 'bug' | 'ux' | 'ops';
  priority: 'P0' | 'P1' | 'P2';
  effort: 'S' | 'M' | 'L';
}

export interface MissionArtifact {
  id: string;
  department: string;
  title: string;
  summary: string;
  pathOrUrl?: string;
  timestamp: number;
}

export interface StudioMission {
  id: string;
  title: string;
  clientPrompt: string;
  project: string;
  stage: MissionStage;
  approvalStatus: 'pending' | 'approved' | 'changes-requested';
  triage?: MissionTriage;
  acceptanceCriteria: string[];
  artifacts: MissionArtifact[];
  qaVerified: boolean;
  releaseSummary?: string;
  handoffs: MissionHandoff[];
  deliverables: string[];
  createdAt: number;
  updatedAt: number;
}

export interface WorldSnapshot {
  agents: WorldAgent[];
  chat: OfficeChatMessage[];
  demoMode: boolean;
  serverTime: number;
  buildId?: string;
  projects: string[];
  discoveredSkills: StudioSkillEntry[];
  safetyPulse: AppSafetyPulse;
  missions: StudioMission[];
  watchedPaths: {
    antigravity: string;
    claude: string;
    codex: string;
    cursor: string;
  };
}
