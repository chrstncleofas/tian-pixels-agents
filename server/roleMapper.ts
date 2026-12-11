import type {
  AgentActivity,
  ITDepartment,
  ITRole,
  WorldZone,
} from '../src/types/agent.ts';

export interface RoleZoneMapping {
  role: ITRole;
  department: ITDepartment;
  zone: WorldZone;
  activity: AgentActivity;
}

export function inferRoleFromContext(
  nameOrRole: string,
  toolName: string | null,
  hintText: string,
): RoleZoneMapping {
  const combined = `${nameOrRole} ${toolName ?? ''} ${hintText}`.toLowerCase();

  // Browser QA / Live Verification -> Watchtower / QA
  if (
    combined.includes('browser') ||
    combined.includes('qa') ||
    combined.includes('playwright') ||
    combined.includes('chrome-devtools')
  ) {
    return {
      role: 'QA / Verifier',
      department: 'QA & Verification',
      zone: 'watchtower',
      activity: 'browsing',
    };
  }

  // Verifier / Jest / Typecheck / Lint -> Proving Grounds
  if (
    combined.includes('verifier') ||
    combined.includes('jest') ||
    combined.includes('vitest') ||
    combined.includes('typecheck') ||
    combined.includes('lint') ||
    combined.includes('unittest')
  ) {
    return {
      role: 'QA / Verifier',
      department: 'QA & Verification',
      zone: 'proving-grounds',
      activity: 'testing',
    };
  }

  // CTO / Architecture / Plan-First / Waiting approval -> Town Hall
  if (
    combined.includes('cto') ||
    combined.includes('architect') ||
    combined.includes('plan-first') ||
    combined.includes('ask_question') ||
    combined.includes('proposal.md') ||
    combined.includes('design.md')
  ) {
    return {
      role: 'CTO',
      department: 'Executive & Architecture',
      zone: 'town-hall',
      activity: 'planning',
    };
  }

  // Engineering Manager / Coordinator / Swarm dispatcher -> Town Hall
  if (
    combined.includes('coordinator') ||
    combined.includes('manager') ||
    combined.includes('swarm') ||
    combined.includes('invoke_subagent') ||
    combined.includes('update_steps')
  ) {
    return {
      role: 'Engineering Manager',
      department: 'Executive & Architecture',
      zone: 'town-hall',
      activity: 'planning',
    };
  }

  // Code Edits -> Senior vs Junior Software Engineer
  if (
    combined.includes('edit_file') ||
    combined.includes('apply_edits') ||
    combined.includes('write_file') ||
    combined.includes('omniroute_write_file')
  ) {
    const isJunior =
      combined.includes('junior') ||
      combined.includes('ui') ||
      combined.includes('css') ||
      combined.includes('copy') ||
      combined.includes('test');
    return isJunior
      ? {
          role: 'Junior Software Engineer',
          department: 'Engineering',
          zone: 'dev-desks',
          activity: 'coding',
        }
      : {
          role: 'Senior Software Engineer',
          department: 'Engineering',
          zone: 'forge',
          activity: 'coding',
        };
  }

  // IT / DevOps / Git / Prisma / Env / Graphify update -> Server Room
  if (
    combined.includes('devops') ||
    combined.includes('git ') ||
    combined.includes('prisma') ||
    combined.includes('migration') ||
    combined.includes('gitleaks') ||
    combined.includes('graphify update') ||
    combined.includes('pm2') ||
    combined.includes('deploy')
  ) {
    return {
      role: 'IT / DevOps',
      department: 'IT & Infrastructure',
      zone: 'server-room',
      activity: 'ops',
    };
  }

  // Research / BA / Systems Analyst -> Mage Tower
  if (
    combined.includes('research') ||
    combined.includes('route.py') ||
    combined.includes('graphify') ||
    combined.includes('read_file') ||
    combined.includes('batch_search') ||
    combined.includes('quick_outline') ||
    combined.includes('search_web') ||
    combined.includes('find-docs')
  ) {
    return {
      role: 'BA / Systems Analyst',
      department: 'Research & BA',
      zone: 'mage-tower',
      activity: 'researching',
    };
  }

  return {
    role: 'Senior Software Engineer',
    department: 'Engineering',
    zone: 'coffee-lounge',
    activity: 'idle',
  };
}

export function formatToolBubble(toolName: string | null, summary?: string): string {
  if (summary && summary.trim().length > 0) {
    return summary.trim().slice(0, 48);
  }
  if (!toolName) {
    return 'Taking a coffee break';
  }
  return `Running ${toolName}`;
}
