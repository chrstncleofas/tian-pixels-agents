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
