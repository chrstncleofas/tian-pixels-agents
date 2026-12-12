import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  MissionArtifact,
  MissionStage,
  MissionTriage,
  StudioMission,
} from '../src/types/agent.ts';

function resolveMissionsFile(overridePath?: string): string {
  return (
    overridePath ||
    process.env.TIANS_WORLD_MISSIONS_FILE ||
    path.join(os.homedir(), '.tians-world', 'missions.json')
  );
}

function normalizeMission(raw: StudioMission): StudioMission {
  return {
    ...raw,
    acceptanceCriteria: Array.isArray(raw.acceptanceCriteria) ? raw.acceptanceCriteria : [],
    artifacts: Array.isArray(raw.artifacts) ? raw.artifacts : [],
    qaVerified: Boolean(raw.qaVerified),
    handoffs: Array.isArray(raw.handoffs) ? raw.handoffs : [],
    deliverables: Array.isArray(raw.deliverables) ? raw.deliverables : [],
  };
}

function readMissionsFile(filePath: string): StudioMission[] {
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StudioMission[]).map(normalizeMission) : [];
  } catch {
    return [];
  }
}

function writeMissionsFile(filePath: string, missions: StudioMission[]): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(missions.slice(0, 20), null, 2), 'utf-8');
}

export function listMissions(filePath?: string): StudioMission[] {
  return readMissionsFile(resolveMissionsFile(filePath)).sort((a, b) => b.updatedAt - a.updatedAt);
}

export function createMission(
  input: {
    prompt: string;
    project?: string;
    title?: string;
    triage?: MissionTriage;
    acceptanceCriteria?: string[];
  },
  filePath?: string,
): StudioMission {
  const target = resolveMissionsFile(filePath);
  const existing = readMissionsFile(target);
  const now = Date.now();
  const cleanPrompt = input.prompt.trim().slice(0, 1000);
  const title =
    input.title?.trim().slice(0, 80) ||
    cleanPrompt.split(/\r?\n/)[0].slice(0, 64) ||
    'New Client Request';
  const project = input.project?.trim().slice(0, 64) || 'default-workspace';

  const mission: StudioMission = {
    id: `mission-${now.toString(36)}`,
    title,
    clientPrompt: cleanPrompt,
    project,
    stage: 'intake',
    approvalStatus: 'pending',
    triage: input.triage,
    acceptanceCriteria: Array.isArray(input.acceptanceCriteria)
      ? input.acceptanceCriteria.map((c) => c.trim()).filter(Boolean).slice(0, 12)
      : [],
    artifacts: [],
    qaVerified: false,
    handoffs: [
      {
        id: `handoff-${now.toString(36)}`,
        fromDepartment: 'Client',
        toDepartment: 'Product & BA',
        note: 'New client request received. Ready for discovery, triage, and scoping.',
        timestamp: now,
      },
    ],
    deliverables: [],
    createdAt: now,
    updatedAt: now,
  };

  writeMissionsFile(target, [mission, ...existing]);
  return mission;
}

export interface HandoffInput {
  fromDepartment: string;
  toDepartment: string;
  note: string;
  stage?: MissionStage;
  triage?: MissionTriage;
  acceptanceCriteria?: string[];
  artifacts?: Array<{
    department?: string;
    title: string;
    summary: string;
    pathOrUrl?: string;
  }>;
  deliverables?: string[];
  qaVerified?: boolean;
  releaseSummary?: string;
}

export function addMissionHandoff(
  id: string,
  input: HandoffInput,
  filePath?: string,
): StudioMission | null {
  const target = resolveMissionsFile(filePath);
  const missions = readMissionsFile(target);
  const idx = missions.findIndex((m) => m.id === id);
  if (idx === -1) return null;

  const now = Date.now();
  const current = missions[idx];
  const nextQaVerified =
    typeof input.qaVerified === 'boolean' ? input.qaVerified : current.qaVerified;
  const nextStage = input.stage ?? current.stage;

  // Hard QA Gate: cannot mark a mission 'done' (or move from 'qa' to 'awaiting-approval') without passing QA
  if (
    (nextStage === 'done' || (current.stage === 'qa' && nextStage === 'awaiting-approval')) &&
    !nextQaVerified
  ) {
    throw new Error(
      'Hard QA Gate: QA verification (qaVerified: true) is required before moving this mission to UAT approval or done.',
    );
  }

  const newArtifacts: MissionArtifact[] = Array.isArray(input.artifacts)
    ? input.artifacts
        .filter((a) => a && typeof a.title === 'string' && typeof a.summary === 'string')
        .map((a, i) => ({
          id: `art-${now.toString(36)}-${current.artifacts.length + i}`,
          department: (a.department || input.fromDepartment).trim().slice(0, 48),
          title: a.title.trim().slice(0, 80),
          summary: a.summary.trim().slice(0, 300),
          pathOrUrl: a.pathOrUrl?.trim().slice(0, 200),
          timestamp: now,
        }))
    : [];

  const updated: StudioMission = {
    ...current,
    stage: nextStage,
    triage: input.triage ?? current.triage,
    acceptanceCriteria: Array.isArray(input.acceptanceCriteria)
      ? input.acceptanceCriteria.map((c) => c.trim()).filter(Boolean).slice(0, 12)
      : current.acceptanceCriteria,
    artifacts: [...current.artifacts, ...newArtifacts].slice(-30),
    qaVerified: nextQaVerified,
    releaseSummary: input.releaseSummary?.trim().slice(0, 500) ?? current.releaseSummary,
    handoffs: [
      ...current.handoffs,
      {
        id: `handoff-${now.toString(36)}-${current.handoffs.length}`,
        fromDepartment: input.fromDepartment.trim().slice(0, 48),
        toDepartment: input.toDepartment.trim().slice(0, 48),
        note: input.note.trim().slice(0, 400),
        timestamp: now,
      },
    ].slice(-25),
    deliverables: Array.isArray(input.deliverables)
      ? Array.from(new Set([...current.deliverables, ...input.deliverables])).slice(0, 20)
      : current.deliverables,
    updatedAt: now,
  };

  missions[idx] = updated;
  writeMissionsFile(target, missions);
  return updated;
}

export function respondToMissionApproval(
  id: string,
  decision: 'approve' | 'request-changes',
  feedback?: string,
  filePath?: string,
): StudioMission | null {
  const target = resolveMissionsFile(filePath);
  const missions = readMissionsFile(target);
  const idx = missions.findIndex((m) => m.id === id);
  if (idx === -1) return null;

  const now = Date.now();
  const current = missions[idx];
  const isApproved = decision === 'approve';
  const note =
    feedback?.trim() ||
    (isApproved
      ? 'Client approved! Moving forward to execution.'
      : 'Client requested changes before continuing.');

  const nextStage: MissionStage = isApproved
    ? current.qaVerified
      ? 'done'
      : 'building'
    : 'changes-requested';

  const updated: StudioMission = {
    ...current,
    approvalStatus: isApproved ? 'approved' : 'changes-requested',
    stage: nextStage,
    handoffs: [
      ...current.handoffs,
      {
        id: `handoff-${now.toString(36)}-approval`,
        fromDepartment: 'Client',
        toDepartment: isApproved ? (current.qaVerified ? 'Release Gatekeeper' : 'Engineering') : 'Product & BA',
        note,
        timestamp: now,
      },
    ].slice(-25),
    updatedAt: now,
  };

  missions[idx] = updated;
  writeMissionsFile(target, missions);
  return updated;
}

export function deleteMission(id: string, filePath?: string): boolean {
  const target = resolveMissionsFile(filePath);
  const missions = readMissionsFile(target);
  const filtered = missions.filter((m) => m.id !== id);
  if (filtered.length === missions.length) return false;
  writeMissionsFile(target, filtered);
  return true;
}
