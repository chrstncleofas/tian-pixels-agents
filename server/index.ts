import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import {
  buildSnapshot,
  getDemoMode,
  removeHeartbeatAgent,
  setDemoMode,
  upsertHeartbeatAgent,
  type HeartbeatPayload,
} from './studioState.ts';
import {
  addMissionHandoff,
  createMission,
  deleteMission,
  listMissions,
  respondToMissionApproval,
  type HandoffInput,
} from './missionStore.ts';
import type { MissionStage, MissionTriage } from '../src/types/agent.ts';

const IS_PROD = process.argv.includes('--prod') || process.env.NODE_ENV === 'production';
const PORT = Number(process.env.TIANS_WORLD_PORT ?? (IS_PROD ? 4173 : 4174));
const SERVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(SERVER_DIR, '..', 'dist');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, name: "Tian's World Agent", port: PORT });
});

app.get('/api/state', (_req, res) => {
  res.json(buildSnapshot());
});

app.post('/api/demo-mode', (req, res) => {
  const enabled = Boolean((req.body as { enabled?: unknown })?.enabled);
  setDemoMode(enabled);
  broadcastSnapshot();
  res.json({ ok: true, demoMode: getDemoMode() });
});

app.post('/api/heartbeat', (req, res) => {
  const body = (req.body ?? {}) as Partial<HeartbeatPayload>;
  if (!body.id || typeof body.id !== 'string' || !body.name || typeof body.name !== 'string') {
    res.status(400).json({ ok: false, error: 'Both "id" and "name" string fields are required.' });
    return;
  }
  const agent = upsertHeartbeatAgent(body as HeartbeatPayload);
  broadcastSnapshot();
  res.json({ ok: true, agent });
});

app.delete('/api/heartbeat/:id', (req, res) => {
  const removed = removeHeartbeatAgent(req.params.id);
  if (removed) broadcastSnapshot();
  res.json({ ok: true, removed });
});

app.get('/api/missions', (_req, res) => {
  res.json({ ok: true, missions: listMissions() });
});

app.post('/api/missions', (req, res) => {
  const body = (req.body ?? {}) as {
    prompt?: unknown;
    project?: unknown;
    title?: unknown;
    triage?: MissionTriage;
    acceptanceCriteria?: unknown;
  };
  if (!body.prompt || typeof body.prompt !== 'string' || !body.prompt.trim()) {
    res.status(400).json({ ok: false, error: 'A non-empty "prompt" string is required.' });
    return;
  }
  const mission = createMission({
    prompt: body.prompt,
    project: typeof body.project === 'string' ? body.project : undefined,
    title: typeof body.title === 'string' ? body.title : undefined,
    triage: body.triage,
    acceptanceCriteria: Array.isArray(body.acceptanceCriteria)
      ? body.acceptanceCriteria.filter((c): c is string => typeof c === 'string')
      : undefined,
  });
  broadcastSnapshot();
  res.json({ ok: true, mission });
});

app.post('/api/missions/:id/handoff', (req, res) => {
  const body = (req.body ?? {}) as Partial<HandoffInput>;
  if (
    typeof body.fromDepartment !== 'string' ||
    typeof body.toDepartment !== 'string' ||
    typeof body.note !== 'string'
  ) {
    res.status(400).json({
      ok: false,
      error: '"fromDepartment", "toDepartment", and "note" string fields are required.',
    });
    return;
  }
  try {
    const mission = addMissionHandoff(req.params.id, {
      fromDepartment: body.fromDepartment,
      toDepartment: body.toDepartment,
      note: body.note,
      stage: typeof body.stage === 'string' ? (body.stage as MissionStage) : undefined,
      triage: body.triage,
      acceptanceCriteria: Array.isArray(body.acceptanceCriteria)
        ? body.acceptanceCriteria.filter((c): c is string => typeof c === 'string')
        : undefined,
      artifacts: Array.isArray(body.artifacts) ? body.artifacts : undefined,
      deliverables: Array.isArray(body.deliverables)
        ? body.deliverables.filter((d): d is string => typeof d === 'string')
        : undefined,
      qaVerified: typeof body.qaVerified === 'boolean' ? body.qaVerified : undefined,
      releaseSummary: typeof body.releaseSummary === 'string' ? body.releaseSummary : undefined,
    });
    if (!mission) {
      res.status(404).json({ ok: false, error: 'Mission not found.' });
      return;
    }
    broadcastSnapshot();
    res.json({ ok: true, mission });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Handoff rejected.' });
  }
});

app.post('/api/missions/:id/approval', (req, res) => {
  const body = (req.body ?? {}) as { decision?: unknown; feedback?: unknown };
  if (body.decision !== 'approve' && body.decision !== 'request-changes') {
    res.status(400).json({ ok: false, error: 'decision must be "approve" or "request-changes".' });
    return;
  }
  const mission = respondToMissionApproval(
    req.params.id,
    body.decision,
    typeof body.feedback === 'string' ? body.feedback : undefined,
  );
  if (!mission) {
    res.status(404).json({ ok: false, error: 'Mission not found.' });
    return;
  }
  broadcastSnapshot();
  res.json({ ok: true, mission });
});

app.delete('/api/missions/:id', (req, res) => {
  const removed = deleteMission(req.params.id);
  if (removed) broadcastSnapshot();
  res.json({ ok: true, removed });
});

if (IS_PROD && fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) {
      next();
      return;
    }
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

function broadcastSnapshot(): void {
  const payload = JSON.stringify({ type: 'snapshot', data: buildSnapshot() });
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'snapshot', data: buildSnapshot() }));
});

setInterval(broadcastSnapshot, 2000);

server.listen(PORT, () => {
  console.log(`Tian's World Agent server listening on http://localhost:${PORT}`);
});
