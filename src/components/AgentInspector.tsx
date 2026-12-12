import type { AgentActivity, AgentSource, WorldAgent, WorldZone } from '../types/agent';
import { DEFAULT_ROLE_LOOKS, type AgentWardrobeOverride } from './WorldCanvas';

interface AgentInspectorProps {
  agent: WorldAgent | null;
  vibeMode?: boolean;
  wardrobeOverride?: AgentWardrobeOverride;
  onUpdateWardrobe?: (agentId: string, patch: AgentWardrobeOverride) => void;
}

const SHIRT_PALETTE = ['#b45309', '#1d4ed8', '#0284c7', '#047857', '#7e22ce', '#be123c'];
const HAIR_PALETTE = ['#1e1b4b', '#334155', '#451a03', '#78350f', '#581c87', '#0f172a'];

const ROOM_LABELS: Record<WorldZone, string> = {
  'town-hall': 'Leadership Suite',
  'mage-tower': 'Planning & Research',
  'server-room': 'Systems & Security',
  forge: 'Senior Builders',
  'dev-desks': 'App Builders',
  'proving-grounds': 'Quality Checks',
  watchtower: 'Live App Testing',
  'coffee-lounge': 'Coffee & Breakroom',
};

const ACTIVITY_LABELS: Record<AgentActivity, string> = {
  planning: 'Planning next steps',
  'waiting-approval': 'Waiting for your go-signal',
  coding: 'Building features',
  researching: 'Reviewing requirements',
  ops: 'Checking security & setup',
  testing: 'Running quality checks',
  browsing: 'Testing live pages',
  idle: 'Taking a coffee break',
};

const SOURCE_LABELS: Record<AgentSource, string> = {
  antigravity: 'Antigravity',
  codex: 'Codex CLI',
  claude: 'Claude Code',
  cursor: 'Cursor',
  gemini: 'Gemini CLI',
  custom: 'Custom Agent',
  demo: 'Studio Team',
};

function formatDisplayName(agent: WorldAgent): string {
  if (agent.name.startsWith('AGY-')) return `Antigravity (${agent.name.slice(4)})`;
  return agent.name;
}

function formatFocusLabel(tool: string | null, vibeMode: boolean): string {
  if (!tool) return 'On break';
  if (!vibeMode) return tool;
  const lower = tool.toLowerCase();
  if (lower.includes('edit') || lower.includes('write')) return 'Updating your app files';
  if (lower.includes('test') || lower.includes('vitest') || lower.includes('jest')) {
    return 'Checking for bugs & crashes';
  }
  if (lower.includes('typecheck') || lower.includes('lint')) return 'Checking code health';
  if (lower.includes('browser') || lower.includes('playwright')) return 'Testing live screens';
  if (lower.includes('search') || lower.includes('read')) return 'Reading project files';
  if (lower.includes('ask')) return 'Waiting for your decision';
  return tool;
}

export function AgentInspector({
  agent,
  vibeMode = true,
  wardrobeOverride,
  onUpdateWardrobe,
}: AgentInspectorProps) {
  if (!agent) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs text-slate-400">
        Click any teammate in the office to see what they are working on or customize their look.
      </div>
    );
  }

  const baseLook = DEFAULT_ROLE_LOOKS[agent.role];
  const currentShirt = wardrobeOverride?.shirt ?? baseLook.shirt;
  const currentHair = wardrobeOverride?.hair ?? baseLook.hair;
  const hasGlasses = wardrobeOverride?.glasses ?? Boolean(baseLook.glasses);
  const hasHeadset = wardrobeOverride?.headset ?? Boolean(baseLook.headset);

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3.5 text-xs">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <div>
          <div className="text-sm font-bold text-slate-100">{formatDisplayName(agent)}</div>
          <div className="text-[11px] text-emerald-400">
            {agent.role} · {agent.department}
          </div>
        </div>
        <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
          {SOURCE_LABELS[agent.source]}
        </span>
      </div>

      <dl className="mt-2.5 space-y-1.5">
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Project:</dt>
          <dd className="truncate font-mono text-[11px] text-amber-300">{agent.project}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Room:</dt>
          <dd className="text-slate-200">{ROOM_LABELS[agent.zone]}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Status:</dt>
          <dd className="text-slate-200">{ACTIVITY_LABELS[agent.activity]}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-slate-400">Focus:</dt>
          <dd className="text-sky-300">{formatFocusLabel(agent.currentTool, vibeMode)}</dd>
        </div>
      </dl>

      {agent.needsApproval ? (
        <div className="mt-2.5 rounded-xl border border-amber-500/45 bg-amber-950/30 p-2.5 text-[11px] text-amber-200">
          <div className="font-semibold text-amber-300">Needs Your Go-Signal</div>
          <p className="mt-0.5 text-amber-100/90">
            This teammate paused to ask for your confirmation before making changes. Check your AI chat window to reply.
          </p>
        </div>
      ) : null}

      <div className="mt-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5">
        <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
          Current Update
        </div>
        <p className="mt-0.5 text-[11px] font-medium text-slate-200">{agent.statusBubble}</p>
        <p className="mt-1 break-words text-[11px] text-slate-400">{agent.lastSummary}</p>
      </div>

      {onUpdateWardrobe ? (
        <div className="mt-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-300">
            Style &amp; Outfit
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-slate-400">Shirt:</span>
            {SHIRT_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Shirt ${c}`}
                onClick={() => onUpdateWardrobe(agent.id, { ...wardrobeOverride, shirt: c })}
                className={`h-4 w-4 rounded-sm border ${
                  currentShirt === c ? 'border-white ring-1 ring-amber-400' : 'border-slate-700'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] text-slate-400">Hair:</span>
            {HAIR_PALETTE.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Hair ${c}`}
                onClick={() => onUpdateWardrobe(agent.id, { ...wardrobeOverride, hair: c })}
                className={`h-4 w-4 rounded-sm border ${
                  currentHair === c ? 'border-white ring-1 ring-amber-400' : 'border-slate-700'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => onUpdateWardrobe(agent.id, { ...wardrobeOverride, glasses: !hasGlasses })}
              className={`rounded border px-2 py-0.5 text-[10px] ${
                hasGlasses
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 text-slate-400'
              }`}
            >
              Glasses {hasGlasses ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => onUpdateWardrobe(agent.id, { ...wardrobeOverride, headset: !hasHeadset })}
              className={`rounded border px-2 py-0.5 text-[10px] ${
                hasHeadset
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-slate-700 text-slate-400'
              }`}
            >
              Headset {hasHeadset ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
