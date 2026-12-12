import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { MissionStage, StudioMission } from '../src/types/agent.ts';

function resolveMissionsFile(overridePath?: string): string {
  return (
    overridePath ||
    process.env.TIANS_WORLD_MISSIONS_FILE ||
    path.join(os.homedir(), '.tians-world', 'missions.json')
  );
}

function readMissionsFile(filePath: string): StudioMission[] {
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as StudioMission[]) : [];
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
  input: { prompt: string; project?: string; title?: string },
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
    handoffs: [
      {
        id: `handoff-${now.toString(36)}`,
        fromDepartment: 'Client',
        toDepartment: 'Product & BA',
        note: 'New client request received. Ready for scoping and department sync.',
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

export function addMissionHandoff(
  id: string,
  input: {
    fromDepartment: string;
    toDepartment: string;
    note: string;
    stage?: MissionStage;
    deliverables?: string[];
  },
  filePath?: string,
): StudioMission | null {
  const target = resolveMissionsFile(filePath);
  const missions = readMissionsFile(target);
  const idx = missions.findIndex((m) => m.id === id);
  if (idx === -1) return null;

  const now = Date.now();
  const current = missions[idx];
  const updated: StudioMission = {
    ...current,
    stage: input.stage ?? current.stage,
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
      ? 'Client approved the plan. Engineering & Design can start building!'
      : 'Client requested changes before continuing.');

  const updated: StudioMission = {
    ...current,
    approvalStatus: isApproved ? 'approved' : 'changes-requested',
    stage: isApproved ? 'building' : 'changes-requested',
    handoffs: [
      ...current.handoffs,
      {
        id: `handoff-${now.toString(36)}-approval`,
        fromDepartment: 'Client',
        toDepartment: isApproved ? 'Engineering' : 'Product & BA',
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
