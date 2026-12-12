import { useState, type FormEvent } from 'react';
import { Check, Copy, Send, ThumbsDown, ThumbsUp } from 'lucide-react';
import type { MissionStage, OfficeChatMessage, StudioMission } from '../types/agent';

interface OfficeChatPanelProps {
  messages: OfficeChatMessage[];
  missions?: StudioMission[];
  activeProject?: string;
  onCreateMission?: (prompt: string, project?: string) => Promise<void>;
  onRespondApproval?: (missionId: string, decision: 'approve' | 'request-changes') => Promise<void>;
}

const KIND_BADGE: Record<OfficeChatMessage['kind'], string> = {
  approval: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  done: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  error: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  tool: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  info: 'bg-slate-700/40 text-slate-300 border-slate-600/40',
};

const STAGE_LABELS: Record<MissionStage, string> = {
  intake: 'Received',
  planning: 'Planning (BA)',
  'awaiting-approval': 'Needs Your OK',
  building: 'Building',
  qa: 'Security & QA',
  done: 'Delivered',
  'changes-requested': 'Changes Requested',
};

const PIPELINE_STEPS: Array<{ key: MissionStage[]; label: string }> = [
  { key: ['intake', 'planning', 'changes-requested'], label: 'BA' },
  { key: ['awaiting-approval'], label: 'OK' },
  { key: ['building'], label: 'Build' },
  { key: ['qa'], label: 'QA' },
  { key: ['done'], label: 'Done' },
];

function formatMessageSender(name: string): string {
  if (name.startsWith('AGY-')) return 'Antigravity';
  return name;
}

export function OfficeChatPanel({
  messages,
  missions = [],
  activeProject,
  onCreateMission,
  onRespondApproval,
}: OfficeChatPanelProps) {
  const [prompt, setPrompt] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedMissionId, setCopiedMissionId] = useState<string | null>(null);

  const latestMission = missions[0] ?? null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed || !onCreateMission || submitting) return;
    setSubmitting(true);
    try {
      await onCreateMission(trimmed, activeProject !== 'ALL' ? activeProject : undefined);
      setPrompt('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyDispatch = async (mission: StudioMission) => {
    const text = `Check Tian's World mission "${mission.title}" (id: ${mission.id}) using get_missions, execute it across the matching departments in sync, and record handoffs via handoff_department_task.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMissionId(mission.id);
      setTimeout(() => setCopiedMissionId((c) => (c === mission.id ? null : c)), 1600);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  const activeStepIdx = latestMission
    ? PIPELINE_STEPS.findIndex((s) => s.key.includes(latestMission.stage))
    : -1;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-800 bg-slate-900/70">
      <div className="border-b border-slate-800 px-3.5 py-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
          Client Request &amp; Team Activity
        </h2>
        <p className="text-[11px] text-slate-400">
          Tell the studio what to build, and watch departments sync
        </p>

        {onCreateMission ? (
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-2 flex gap-1.5">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Build a login page with email verification..."
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!prompt.trim() || submitting}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send</span>
            </button>
          </form>
        ) : null}
      </div>

      {latestMission ? (
        <div className="border-b border-slate-800 bg-slate-950/50 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-slate-100">{latestMission.title}</span>
            <span className="shrink-0 rounded-md border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
              {STAGE_LABELS[latestMission.stage]}
            </span>
          </div>

          <div className="mt-2 grid grid-cols-5 gap-1">
            {PIPELINE_STEPS.map((step, idx) => {
              const reached = activeStepIdx >= idx;
              return (
                <div
                  key={step.label}
                  className={`rounded px-1 py-0.5 text-center text-[10px] font-semibold ${
                    reached
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800/80 text-slate-500'
                  }`}
                >
                  {step.label}
                </div>
              );
            })}
          </div>

          {latestMission.handoffs.length > 0 ? (
            <div className="mt-2 rounded-lg border border-slate-800 bg-slate-900/70 px-2 py-1.5 text-[11px]">
              <span className="font-semibold text-amber-300">
                {latestMission.handoffs[latestMission.handoffs.length - 1].fromDepartment} →{' '}
                {latestMission.handoffs[latestMission.handoffs.length - 1].toDepartment}:
              </span>{' '}
              <span className="text-slate-300">
                {latestMission.handoffs[latestMission.handoffs.length - 1].note}
              </span>
            </div>
          ) : null}

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {latestMission.stage === 'awaiting-approval' && onRespondApproval ? (
              <>
                <button
                  type="button"
                  onClick={() => void onRespondApproval(latestMission.id, 'approve')}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-emerald-500"
                >
                  <ThumbsUp className="h-3 w-3" />
                  Approve &amp; Build
                </button>
                <button
                  type="button"
                  onClick={() => void onRespondApproval(latestMission.id, 'request-changes')}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
                >
                  <ThumbsDown className="h-3 w-3" />
                  Request Changes
                </button>
              </>
            ) : null}

            <button
              type="button"
              onClick={() => void handleCopyDispatch(latestMission)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-medium text-slate-300 hover:border-sky-400/60 hover:text-white"
            >
              {copiedMissionId === latestMission.id ? (
                <Check className="h-3 w-3 text-emerald-400" />
              ) : (
                <Copy className="h-3 w-3 text-slate-400" />
              )}
              <span>
                {copiedMissionId === latestMission.id
                  ? 'Copied AI Dispatch Prompt!'
                  : 'Copy AI Dispatch Prompt'}
              </span>
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex-1 space-y-2 overflow-y-auto p-3" style={{ maxHeight: 300 }}>
        {messages.length === 0 ? (
          <p className="text-xs text-slate-500">No recent updates yet.</p>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-xl border px-3 py-2 text-xs ${KIND_BADGE[msg.kind]}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">{formatMessageSender(msg.agentName)}</span>
                <span className="text-[10px] opacity-75">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <div className="text-[10px] opacity-80">
                {msg.role} · {msg.source === 'demo' ? 'Studio Team' : 'Live'}
              </div>
              <p className="mt-1 break-words text-[11px] text-slate-100">{msg.text}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
