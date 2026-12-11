import { useEffect, useRef, useState } from 'react';
import type { ITRole, WorldAgent, WorldZone } from '../types/agent';

export type OfficeTheme = 'cozy-wood' | 'modern-studio' | 'night-cyber';

export interface CustomProp {
  id: string;
  kind: 'plant' | 'coffee-table' | 'whiteboard';
  x: number;
  y: number;
}

export interface AgentWardrobeOverride {
  shirt?: string;
  hair?: string;
  glasses?: boolean;
  headset?: boolean;
}

interface RoomDef {
  id: WorldZone;
  title: string;
  x: number;
  y: number;
  w: number;
  h: number;
  floorA: string;
  floorB: string;
  rugColor: string;
  wallColor: string;
  doorX: number;
  doorY: number;
  seats: Array<{ x: number; y: number }>;
}

const CANVAS_W = 880;
const CANVAS_H = 560;
const TILE = 16;
const ENTRANCE = { x: 440, y: 540 };

const ROOMS: RoomDef[] = [
  {
    id: 'town-hall',
    title: 'Leadership Suite',
    x: 16,
    y: 16,
    w: 272,
    h: 172,
    floorA: '#d4b483',
    floorB: '#c8a675',
    rugColor: '#9f3a38',
    wallColor: '#5c4d42',
    doorX: 152,
    doorY: 188,
    seats: [
      { x: 76, y: 98 },
      { x: 152, y: 98 },
      { x: 228, y: 98 },
      { x: 114, y: 148 },
    ],
  },
  {
    id: 'mage-tower',
    title: 'Planning & Research',
    x: 304,
    y: 16,
    w: 272,
    h: 172,
    floorA: '#ccb38d',
    floorB: '#bfa47c',
    rugColor: '#5b3e78',
    wallColor: '#5c4d42',
    doorX: 440,
    doorY: 188,
    seats: [
      { x: 364, y: 98 },
      { x: 440, y: 98 },
      { x: 516, y: 98 },
      { x: 440, y: 148 },
    ],
  },
  {
    id: 'server-room',
    title: 'Systems & Security',
    x: 592,
    y: 16,
    w: 272,
    h: 172,
    floorA: '#b8c4cc',
    floorB: '#aab7c0',
    rugColor: '#2c5364',
    wallColor: '#475569',
    doorX: 728,
    doorY: 188,
    seats: [
      { x: 652, y: 102 },
      { x: 728, y: 102 },
      { x: 804, y: 102 },
      { x: 728, y: 148 },
    ],
  },
  {
    id: 'forge',
    title: 'Senior Builders',
    x: 16,
    y: 204,
    w: 272,
    h: 172,
    floorA: '#d4b483',
    floorB: '#c8a675',
    rugColor: '#2f5d8a',
    wallColor: '#5c4d42',
    doorX: 152,
    doorY: 204,
    seats: [
      { x: 76, y: 286 },
      { x: 152, y: 286 },
      { x: 228, y: 286 },
      { x: 152, y: 338 },
    ],
  },
  {
    id: 'dev-desks',
    title: 'App Builders',
    x: 304,
    y: 204,
    w: 272,
    h: 172,
    floorA: '#d4b483',
    floorB: '#c8a675',
    rugColor: '#2e6f73',
    wallColor: '#5c4d42',
    doorX: 440,
    doorY: 204,
    seats: [
      { x: 364, y: 286 },
      { x: 440, y: 286 },
      { x: 516, y: 286 },
      { x: 440, y: 338 },
    ],
  },
  {
    id: 'proving-grounds',
    title: 'Quality Checks',
    x: 592,
    y: 204,
    w: 272,
    h: 172,
    floorA: '#c6d1b8',
    floorB: '#b9c5aa',
    rugColor: '#2d6a4f',
    wallColor: '#4d5c48',
    doorX: 728,
    doorY: 204,
    seats: [
      { x: 652, y: 286 },
      { x: 728, y: 286 },
      { x: 804, y: 286 },
      { x: 728, y: 338 },
    ],
  },
  {
    id: 'watchtower',
    title: 'Live App Testing',
    x: 16,
    y: 392,
    w: 408,
    h: 152,
    floorA: '#c8d4ba',
    floorB: '#bcc9ad',
    rugColor: '#3a6b35',
    wallColor: '#4d5c48',
    doorX: 392,
    doorY: 468,
    seats: [
      { x: 96, y: 472 },
      { x: 208, y: 472 },
      { x: 320, y: 472 },
      { x: 208, y: 506 },
    ],
  },
  {
    id: 'coffee-lounge',
    title: 'Coffee & Breakroom',
    x: 456,
    y: 392,
    w: 408,
    h: 152,
    floorA: '#dec7a4',
    floorB: '#d1b994',
    rugColor: '#8c4a32',
    wallColor: '#6b5142',
    doorX: 456,
    doorY: 468,
    seats: [
      { x: 540, y: 482 },
      { x: 625, y: 492 },
      { x: 710, y: 482 },
      { x: 790, y: 492 },
    ],
  },
];

interface RoleAppearance {
  shirt: string;
  hair: string;
  skin: string;
  pants: string;
  glasses?: boolean;
  headset?: boolean;
  crown?: boolean;
}

export const DEFAULT_ROLE_LOOKS: Record<ITRole, RoleAppearance> = {
  CTO: { shirt: '#b45309', hair: '#334155', skin: '#f5cfa0', pants: '#1e293b', glasses: true, crown: true },
  'Engineering Manager': { shirt: '#c2410c', hair: '#451a03', skin: '#f1c27d', pants: '#1e293b', glasses: true },
  'Senior Software Engineer': { shirt: '#1d4ed8', hair: '#1e1b4b', skin: '#f5cfa0', pants: '#0f172a', glasses: true },
  'Junior Software Engineer': { shirt: '#0284c7', hair: '#78350f', skin: '#ffdbac', pants: '#1e293b' },
  'IT / DevOps': { shirt: '#0e7490', hair: '#0f172a', skin: '#e0ac69', pants: '#111827', headset: true },
  'BA / Systems Analyst': { shirt: '#7e22ce', hair: '#581c87', skin: '#ffdbac', pants: '#1e293b', glasses: true },
  'QA / Verifier': { shirt: '#047857', hair: '#3f2e21', skin: '#f1c27d', pants: '#0f172a', headset: true },
};

interface SimSprite {
  id: string;
  x: number;
  y: number;
  waypoints: Array<{ x: number; y: number }>;
  lastZone: WorldZone;
  walkPhase: number;
  blinkSeed: number;
  wanderOffsetX: number;
  wanderOffsetY: number;
  nextWanderAt: number;
}

interface PlayerState {
  x: number;
  y: number;
  walkPhase: number;
  bubble: string | null;
  bubbleUntil: number;
}

interface WorldCanvasProps {
  agents: WorldAgent[];
  selectedAgentId: string | null;
  onSelectAgent: (agent: WorldAgent) => void;
  wardrobe?: Record<string, AgentWardrobeOverride>;
  theme?: OfficeTheme;
  editLayout?: boolean;
  placeKind?: CustomProp['kind'];
  customProps?: CustomProp[];
  onAddProp?: (prop: CustomProp) => void;
  showSwarmLinks?: boolean;
}

function drawRoom(ctx: CanvasRenderingContext2D, room: RoomDef, tick: number) {
  // Checkered cozy pixel floor
  for (let gx = room.x; gx < room.x + room.w; gx += TILE) {
    for (let gy = room.y + 22; gy < room.y + room.h; gy += TILE) {
      const even = ((gx / TILE + gy / TILE) | 0) % 2 === 0;
      ctx.fillStyle = even ? room.floorA : room.floorB;
      ctx.fillRect(gx, gy, Math.min(TILE, room.x + room.w - gx), Math.min(TILE, room.y + room.h - gy));
    }
  }

  // Rug with pixel trim
  const rx = room.x + 20;
  const ry = room.y + 42;
  const rw = room.w - 40;
  const rh = room.h - 56;
  ctx.fillStyle = room.rugColor;
  ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(rx + 3, ry + 3, rw - 6, rh - 6);

  // Top pixel wall + wooden signboard
  ctx.fillStyle = room.wallColor;
  ctx.fillRect(room.x, room.y, room.w, 24);
  ctx.fillStyle = '#2d241e';
  ctx.fillRect(room.x, room.y + 22, room.w, 3);
  ctx.strokeStyle = '#1e1915';
  ctx.lineWidth = 2;
  ctx.strokeRect(room.x, room.y, room.w, room.h);

  // Doorway gap highlight
  ctx.fillStyle = '#e2c799';
  ctx.fillRect(room.doorX - 12, room.doorY - 2, 24, 5);

  // Room label plaque
  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(room.title, room.x + 8, room.y + 15);

  // Cozy room props
  if (room.id === 'server-room') {
    for (let i = 0; i < 3; i++) {
      const sx = room.x + 18 + i * 24;
      const sy = room.y + 28;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(sx, sy, 18, 28);
      ctx.fillStyle = (Math.floor(tick / 14) + i) % 2 === 0 ? '#22d3ee' : '#4ade80';
      ctx.fillRect(sx + 3, sy + 5, 4, 2);
      ctx.fillStyle = (Math.floor(tick / 9) + i) % 3 === 0 ? '#f43f5e' : '#38bdf8';
      ctx.fillRect(sx + 9, sy + 5, 4, 2);
    }
  } else if (room.id === 'mage-tower') {
    ctx.fillStyle = '#6b4226';
    ctx.fillRect(room.x + 18, room.y + 26, 72, 16);
    const books = ['#ef4444', '#3b82f6', '#eab308', '#a855f7', '#10b981'];
    for (let b = 0; b < 11; b++) {
      ctx.fillStyle = books[b % books.length];
      ctx.fillRect(room.x + 21 + b * 6, room.y + 28, 4, 11);
    }
  } else if (room.id === 'coffee-lounge') {
    const cx = room.x + 26;
    const cy = room.y + 34;
    ctx.fillStyle = '#475569';
    ctx.fillRect(cx, cy, 24, 26);
    ctx.fillStyle = '#78350f';
    ctx.fillRect(cx + 6, cy + 12, 12, 8);
    const steamY = cy - 4 - ((Math.floor(tick / 12) % 4) * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(cx + 8, steamY, 2, 3);
    ctx.fillRect(cx + 14, steamY - 2, 2, 3);
    // Sofa
    ctx.fillStyle = '#7c2d12';
    ctx.fillRect(room.x + 314, room.y + 38, 72, 22);
    ctx.fillStyle = '#b45309';
    ctx.fillRect(room.x + 318, room.y + 42, 64, 14);
  } else if (room.id === 'town-hall') {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(room.x + 188, room.y + 28, 66, 20);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(room.x + 194, room.y + 33, 28, 3);
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(room.x + 194, room.y + 39, 42, 3);
  }

  // Potted pixel plant
  const px = room.x + room.w - 22;
  const py = room.y + room.h - 22;
  ctx.fillStyle = '#9a3412';
  ctx.fillRect(px, py + 7, 10, 8);
  ctx.fillStyle = '#15803d';
  ctx.fillRect(px - 2, py + 1, 14, 7);
  ctx.fillStyle = '#4ade80';
  ctx.fillRect(px + 2, py - 2, 6, 4);
}

function drawDeskAndChair(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  active: boolean,
  activity: WorldAgent['activity'],
  tick: number,
) {
  // Swivel chair behind sprite
  ctx.fillStyle = '#334155';
  ctx.fillRect(x - 7, y + 6, 14, 10);
  // Desk shadow
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(x - 20, y - 10, 40, 14);
  // Warm oak desk
  ctx.fillStyle = '#7c4a25';
  ctx.fillRect(x - 20, y - 16, 40, 13);
  ctx.fillStyle = '#a46b3b';
  ctx.fillRect(x - 19, y - 15, 38, 5);
  // Pixel monitor
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - 10, y - 27, 20, 13);
  ctx.fillStyle = active
    ? activity === 'testing'
      ? '#10b981'
      : activity === 'researching'
        ? '#c084fc'
        : '#38bdf8'
    : '#334155';
  ctx.fillRect(x - 8, y - 25, 16, 9);
  if (active) {
    ctx.fillStyle = '#ffffff';
    const w = 4 + ((Math.floor(tick / 10) + x) % 9);
    ctx.fillRect(x - 6, y - 23, w, 2);
    ctx.fillRect(x - 6, y - 19, 10, 2);
  }
  // Mug
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x + 12, y - 14, 4, 4);
}

function drawPixelAgent(
  ctx: CanvasRenderingContext2D,
  sim: SimSprite,
  agent: WorldAgent,
  isSelected: boolean,
  tick: number,
  override?: AgentWardrobeOverride,
) {
  const baseLook = DEFAULT_ROLE_LOOKS[agent.role];
  const look: RoleAppearance = {
    ...baseLook,
    shirt: override?.shirt ?? baseLook.shirt,
    hair: override?.hair ?? baseLook.hair,
    glasses: override?.glasses ?? baseLook.glasses,
    headset: override?.headset ?? baseLook.headset,
  };

  const x = Math.round(sim.x);
  const y = Math.round(sim.y);
  const isWalking = sim.waypoints.length > 0;
  const isWorking = agent.activity !== 'idle' && !isWalking;
  const bounce = isWalking
    ? Math.round(Math.sin(sim.walkPhase * 0.4) * 2)
    : isWorking
      ? Math.round(Math.sin(tick * 0.25 + sim.blinkSeed) * 1)
      : 0;

  if (isSelected) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 15, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(x - 8, y + 11, 16, 4);

  const py = y + bounce;
  const legStep = isWalking ? (Math.floor(sim.walkPhase / 6) % 2 === 0 ? 2 : -2) : 0;
  ctx.fillStyle = look.pants;
  ctx.fillRect(x - 5, py + 5, 4, 7 + (legStep > 0 ? 1 : 0));
  ctx.fillRect(x + 1, py + 5, 4, 7 + (legStep < 0 ? 1 : 0));

  // Shirt
  ctx.fillStyle = look.shirt;
  ctx.fillRect(x - 7, py - 5, 14, 11);

  // Arms
  const armOffset = isWorking ? (Math.floor(tick / 6 + sim.blinkSeed) % 2 === 0 ? -2 : 0) : 0;
  ctx.fillStyle = look.skin;
  ctx.fillRect(x - 10, py - 3 + armOffset, 3, 7);
  ctx.fillRect(x + 7, py - 3 - armOffset, 3, 7);

  // Cute pixel head
  ctx.fillStyle = look.skin;
  ctx.fillRect(x - 7, py - 18, 14, 13);

  // Hair
  ctx.fillStyle = look.hair;
  ctx.fillRect(x - 8, py - 21, 16, 5);
  ctx.fillRect(x - 8, py - 18, 2, 7);
  ctx.fillRect(x + 6, py - 18, 2, 7);

  if (look.crown) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(x - 4, py - 24, 8, 3);
    ctx.fillRect(x - 2, py - 26, 4, 2);
  }

  if (look.headset) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x - 9, py - 16, 2, 6);
    ctx.fillRect(x + 7, py - 16, 2, 6);
  }

  // Blinking eyes + rosy cheeks
  const isBlinking = (tick + sim.blinkSeed) % 140 < 6;
  ctx.fillStyle = '#0f172a';
  if (isBlinking) {
    ctx.fillRect(x - 4, py - 12, 3, 1);
    ctx.fillRect(x + 1, py - 12, 3, 1);
  } else {
    ctx.fillRect(x - 4, py - 13, 2, 3);
    ctx.fillRect(x + 2, py - 13, 2, 3);
    ctx.fillStyle = '#fb7185';
    ctx.fillRect(x - 6, py - 10, 2, 1);
    ctx.fillRect(x + 4, py - 10, 2, 1);
  }

  if (look.glasses) {
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 5.5, py - 14.5, 5, 4);
    ctx.strokeRect(x + 0.5, py - 14.5, 5, 4);
  }

  // Name tag
  ctx.font = 'bold 9px ui-monospace, SFMono-Regular, Menlo, monospace';
  const label = agent.name.slice(0, 14);
  const textW = ctx.measureText(label).width;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(x - textW / 2 - 4, y + 16, textW + 8, 12);
  ctx.fillStyle = isSelected ? '#fde047' : '#f8fafc';
  ctx.fillText(label, x - textW / 2, y + 25);

  // Pixel Agents style speech bubble
  if (agent.needsApproval) {
    const bob = Math.round(Math.sin(tick * 0.2) * 2);
    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(x - 11, py - 42 + bob, 22, 14);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x - 11, py - 42 + bob, 22, 14);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10px ui-monospace, monospace';
    ctx.fillText('?!', x - 6, py - 31 + bob);
  } else if (isWorking || isSelected) {
    const bubbleText = (agent.currentTool ?? agent.activity).slice(0, 14);
    const bw = ctx.measureText(bubbleText).width + 8;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - bw / 2, py - 38, bw, 12);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.strokeRect(x - bw / 2, py - 38, bw, 12);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 8px ui-monospace, monospace';
    ctx.fillText(bubbleText, x - bw / 2 + 4, py - 29);
  }
}

export function WorldCanvas({
  agents,
  selectedAgentId,
  onSelectAgent,
  wardrobe = {},
  theme = 'cozy-wood',
  editLayout = false,
  placeKind = 'plant',
  customProps = [],
  onAddProp,
  showSwarmLinks = true,
}: WorldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simsRef = useRef<Map<string, SimSprite>>(new Map());
  const agentsRef = useRef<WorldAgent[]>(agents);
  const selectedRef = useRef<string | null>(selectedAgentId);
  const wardrobeRef = useRef<Record<string, AgentWardrobeOverride>>(wardrobe);
  const themeRef = useRef<OfficeTheme>(theme);
  const customPropsRef = useRef<CustomProp[]>(customProps);
  const showSwarmLinksRef = useRef<boolean>(showSwarmLinks);
  const playerRef = useRef<PlayerState>({
    x: 440,
    y: 465,
    walkPhase: 0,
    bubble: 'WASD to walk · E to interact',
    bubbleUntil: Date.now() + 5000,
  });
  const keysRef = useRef<Set<string>>(new Set());
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  agentsRef.current = agents;
  selectedRef.current = selectedAgentId;
  wardrobeRef.current = wardrobe;
  themeRef.current = theme;
  customPropsRef.current = customProps;
  showSwarmLinksRef.current = showSwarmLinks;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        e.preventDefault();
        keysRef.current.add(k);
      } else if (k === 'e') {
        const p = playerRef.current;
        // Check coffee machine in Coffee Lounge (x~494, y~440)
        if (Math.hypot(p.x - 494, p.y - 440) < 55) {
          p.bubble = 'Sipping Barako Coffee!';
          p.bubbleUntil = Date.now() + 2600;
          return;
        }
        // Check nearest AI agent
        let nearest: WorldAgent | null = null;
        let bestDist = 55;
        for (const agent of agentsRef.current) {
          const sim = simsRef.current.get(agent.id);
          if (!sim) continue;
          const d = Math.hypot(p.x - sim.x, p.y - sim.y);
          if (d < bestDist) {
            bestDist = d;
            nearest = agent;
          }
        }
        if (nearest) {
          onSelectAgent(nearest);
          p.bubble = `Checked in with ${nearest.name.slice(0, 10)}!`;
          p.bubbleUntil = Date.now() + 2400;
        } else {
          p.bubble = 'Walking the floor...';
          p.bubbleUntil = Date.now() + 1600;
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onSelectAgent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick++;
      const currentAgents = agentsRef.current;
      const sims = simsRef.current;

      const liveIds = new Set(currentAgents.map((a) => a.id));
      for (const id of sims.keys()) {
        if (!liveIds.has(id)) sims.delete(id);
      }

      const roomCount = new Map<WorldZone, number>();
      for (const agent of currentAgents) {
        const room = ROOMS.find((r) => r.id === agent.zone) ?? ROOMS[ROOMS.length - 1];
        const idx = roomCount.get(room.id) ?? 0;
        roomCount.set(room.id, idx + 1);
        const seat = room.seats[idx % room.seats.length];

        let sim = sims.get(agent.id);
        if (!sim) {
          // Spawn at office entrance and walk through doorway to seat!
          sim = {
            id: agent.id,
            x: ENTRANCE.x,
            y: ENTRANCE.y,
            waypoints: [
              { x: room.doorX, y: 196 },
              { x: room.doorX, y: room.doorY },
              { x: seat.x, y: seat.y },
            ],
            lastZone: room.id,
            walkPhase: 0,
            blinkSeed: Math.floor(Math.random() * 120),
            wanderOffsetX: 0,
            wanderOffsetY: 0,
            nextWanderAt: tick + 90 + Math.floor(Math.random() * 140),
          };
          sims.set(agent.id, sim);
        } else if (sim.lastZone !== room.id) {
          const prevRoom = ROOMS.find((r) => r.id === sim?.lastZone);
          sim.waypoints = [
            ...(prevRoom ? [{ x: prevRoom.doorX, y: prevRoom.doorY }] : []),
            { x: room.doorX, y: 196 },
            { x: room.doorX, y: room.doorY },
            { x: seat.x, y: seat.y },
          ];
          sim.lastZone = room.id;
        }

        if (agent.activity === 'idle' && sim.waypoints.length === 0 && tick >= sim.nextWanderAt) {
          sim.wanderOffsetX = Math.round((Math.random() - 0.5) * 30);
          sim.wanderOffsetY = Math.round((Math.random() - 0.5) * 14);
          sim.nextWanderAt = tick + 120 + Math.floor(Math.random() * 160);
        } else if (agent.activity !== 'idle') {
          sim.wanderOffsetX = 0;
          sim.wanderOffsetY = 0;
        }

        const nextTarget =
          sim.waypoints[0] ?? {
            x: seat.x + sim.wanderOffsetX,
            y: seat.y + sim.wanderOffsetY,
          };
        const dx = nextTarget.x - sim.x;
        const dy = nextTarget.y - sim.y;
        const dist = Math.hypot(dx, dy);

        if (dist > 2) {
          const speed = Math.min(2.4, dist);
          sim.x += (dx / dist) * speed;
          sim.y += (dy / dist) * speed;
          sim.walkPhase += 1;
        } else if (sim.waypoints.length > 0) {
          sim.waypoints.shift();
        }
      }

      // Hallway floor by theme
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle =
        themeRef.current === 'night-cyber'
          ? '#0b1120'
          : themeRef.current === 'modern-studio'
            ? '#1e293b'
            : '#332b24';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Draw rooms & desks
      for (const room of ROOMS) {
        const themedRoom =
          themeRef.current === 'night-cyber'
            ? { ...room, floorA: '#131c31', floorB: '#0f172a', wallColor: '#1e293b' }
            : themeRef.current === 'modern-studio'
              ? { ...room, floorA: '#cbd5e1', floorB: '#bec9d8', wallColor: '#334155' }
              : room;
        drawRoom(ctx, themedRoom, tick);
        const roomAgents = currentAgents.filter((a) => a.zone === room.id);
        room.seats.forEach((seat, sIdx) => {
          if (room.id !== 'coffee-lounge') {
            const occupant = roomAgents[sIdx];
            const active = Boolean(occupant && occupant.activity !== 'idle');
            drawDeskAndChair(ctx, seat.x, seat.y, active, occupant?.activity ?? 'idle', tick);
          }
        });
      }

      // Draw user-placed custom props from Layout Editor
      for (const prop of customPropsRef.current) {
        if (prop.kind === 'plant') {
          ctx.fillStyle = '#9a3412';
          ctx.fillRect(prop.x - 5, prop.y, 10, 8);
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(prop.x - 7, prop.y - 6, 14, 7);
        } else if (prop.kind === 'coffee-table') {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(prop.x - 14, prop.y - 6, 28, 14);
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(prop.x - 4, prop.y - 3, 5, 5);
        } else {
          ctx.fillStyle = '#f8fafc';
          ctx.fillRect(prop.x - 16, prop.y - 10, 32, 16);
          ctx.fillStyle = '#3b82f6';
          ctx.fillRect(prop.x - 12, prop.y - 5, 16, 3);
        }
      }

      // Draw dashed swarm orchestration lines from Coordinator / CTO to working engineers
      if (showSwarmLinksRef.current) {
        const leader = currentAgents.find(
          (a) => a.role === 'Engineering Manager' || a.role === 'CTO',
        );
        const leaderSim = leader ? sims.get(leader.id) : null;
        if (leader && leaderSim) {
          ctx.save();
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.lineDashOffset = -(tick * 0.25);
          for (const agent of currentAgents) {
            if (agent.id === leader.id || agent.activity === 'idle') continue;
            const targetSim = sims.get(agent.id);
            if (!targetSim) continue;
            ctx.beginPath();
            ctx.moveTo(leaderSim.x, leaderSim.y);
            ctx.lineTo(targetSim.x, targetSim.y);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // Draw agents sorted by Y
      const sorted = [...currentAgents].sort((a, b) => {
        return (sims.get(a.id)?.y ?? 0) - (sims.get(b.id)?.y ?? 0);
      });

      for (const agent of sorted) {
        const sim = sims.get(agent.id);
        if (!sim) continue;
        drawPixelAgent(
          ctx,
          sim,
          agent,
          agent.id === selectedRef.current || agent.id === hoveredId,
          tick,
          wardrobeRef.current[agent.id],
        );
      }

      // Update & draw playable CEO Tian character
      const keys = keysRef.current;
      const player = playerRef.current;
      let vx = 0;
      let vy = 0;
      if (keys.has('a') || keys.has('arrowleft')) vx -= 2.6;
      if (keys.has('d') || keys.has('arrowright')) vx += 2.6;
      if (keys.has('w') || keys.has('arrowup')) vy -= 2.6;
      if (keys.has('s') || keys.has('arrowdown')) vy += 2.6;
      if (vx !== 0 || vy !== 0) {
        player.x = Math.max(24, Math.min(CANVAS_W - 24, player.x + vx));
        player.y = Math.max(36, Math.min(CANVAS_H - 22, player.y + vy));
        player.walkPhase += 1;
      }

      const px = Math.round(player.x);
      const py = Math.round(player.y);
      const pWalking = vx !== 0 || vy !== 0;
      const pBounce = pWalking ? Math.round(Math.sin(player.walkPhase * 0.4) * 2) : 0;

      // Player shadow & emerald/gold ring
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(px, py + 14, 15, 6, 0, 0, Math.PI * 2);
      ctx.stroke();

      const pby = py + pBounce;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px - 5, pby + 5, 4, 7);
      ctx.fillRect(px + 1, pby + 5, 4, 7);
      ctx.fillStyle = '#10b981';
      ctx.fillRect(px - 7, pby - 5, 14, 11);
      ctx.fillStyle = '#ffdbac';
      ctx.fillRect(px - 10, pby - 3, 3, 7);
      ctx.fillRect(px + 7, pby - 3, 3, 7);
      ctx.fillRect(px - 7, pby - 18, 14, 13);
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(px - 8, pby - 21, 16, 5);
      // Gold CEO crown
      ctx.fillStyle = '#facc15';
      ctx.fillRect(px - 5, pby - 25, 10, 4);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(px - 4, pby - 13, 2, 3);
      ctx.fillRect(px + 2, pby - 13, 2, 3);

      // Player name pill
      ctx.font = 'bold 9px ui-monospace, monospace';
      ctx.fillStyle = 'rgba(16, 185, 129, 0.92)';
      ctx.fillRect(px - 24, py + 16, 48, 12);
      ctx.fillStyle = '#022c22';
      ctx.fillText('YOU (TIAN)', px - 22, py + 25);

      if (player.bubble && Date.now() < player.bubbleUntil) {
        const bw = ctx.measureText(player.bubble).width + 10;
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(px - bw / 2, pby - 40, bw, 13);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 1;
        ctx.strokeRect(px - bw / 2, pby - 40, bw, 13);
        ctx.fillStyle = '#451a03';
        ctx.fillText(player.bubble, px - bw / 2 + 5, pby - 31);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [hoveredId]);

  const findAgentAt = (clientX: number, clientY: number): WorldAgent | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_W / rect.width;
    const scaleY = CANVAS_H / rect.height;
    const cx = (clientX - rect.left) * scaleX;
    const cy = (clientY - rect.top) * scaleY;

    for (const agent of agentsRef.current) {
      const sim = simsRef.current.get(agent.id);
      if (!sim) continue;
      if (Math.abs(cx - sim.x) <= 22 && Math.abs(cy - sim.y) <= 28) {
        return agent;
      }
    }
    return null;
  };

  return (
    <div className="relative w-full overflow-x-auto rounded-xl border border-amber-900/50 bg-[#231d18] p-2 shadow-inner">
      <canvas
        ref={canvasRef}
        width={CANVAS_W}
        height={CANVAS_H}
        onClick={(e) => {
          if (editLayout && onAddProp) {
            const canvas = canvasRef.current;
            if (!canvas) return;
            const rect = canvas.getBoundingClientRect();
            const px = Math.round(((e.clientX - rect.left) * CANVAS_W) / rect.width);
            const py = Math.round(((e.clientY - rect.top) * CANVAS_H) / rect.height);
            onAddProp({ id: `prop-${Date.now()}`, kind: placeKind, x: px, y: py });
            return;
          }
          const hit = findAgentAt(e.clientX, e.clientY);
          if (hit) onSelectAgent(hit);
        }}
        onMouseMove={(e) => {
          const hit = findAgentAt(e.clientX, e.clientY);
          setHoveredId(hit?.id ?? null);
        }}
        onMouseLeave={() => setHoveredId(null)}
        className={`mx-auto block w-full max-w-[880px] rounded-lg ${
          editLayout ? 'cursor-crosshair' : hoveredId ? 'cursor-pointer' : 'cursor-default'
        }`}
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
}
