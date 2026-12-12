import { useState } from 'react';
import { Check, Copy, ThumbsDown, ThumbsUp } from 'lucide-react';
import type { MissionStage, OfficeChatMessage, StudioMission } from '../types/agent';

interface OfficeChatPanelProps {
  messages: OfficeChatMessage[];
  missions?: StudioMission[];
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
  onRespondApproval,
}: OfficeChatPanelProps) {
  const [copiedMissionId, setCopiedMissionId] = useState<string | null>(null);
  const latestMission = missions[0] ?? null;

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
          Team Activity
        </h2>
        <p className="text-[11px] text-slate-400">
          Live updates &amp; department handoffs from your AI chat
        </p>
      </div>

      {latestMission ? (
        <div className="border-b border-slate-800 bg-slate-950/50 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-semibold text-slate-100">{latestMission.title}</span>
            <div className="flex shrink-0 items-center gap-1">
              {latestMission.triage ? (
                <span className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-amber-300">
                  {latestMission.triage.priority} · {latestMission.triage.effort}
                </span>
              ) : null}
              {latestMission.qaVerified ? (
                <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                  QA OK
                </span>
              ) : null}
              <span className="rounded-md border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-300">
                {STAGE_LABELS[latestMission.stage]}
              </span>
            </div>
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

          {latestMission.acceptanceCriteria.length > 0 ? (
            <div className="mt-2 rounded-lg border border-slate-800/80 bg-slate-900/50 px-2 py-1.5 text-[10px]">
              <div className="font-semibold uppercase tracking-wide text-slate-400">
                Acceptance Criteria
              </div>
              <ul className="mt-1 list-disc space-y-0.5 pl-3.5 text-slate-300">
                {latestMission.acceptanceCriteria.slice(0, 3).map((ac, idx) => (
                  <li key={idx}>{ac}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {latestMission.artifacts.length > 0 ? (
            <div className="mt-2 rounded-lg border border-slate-800/80 bg-slate-900/50 px-2 py-1.5 text-[10px]">
              <div className="font-semibold uppercase tracking-wide text-sky-300">
                Department Deliverables ({latestMission.artifacts.length})
              </div>
              <div className="mt-1 space-y-1">
                {latestMission.artifacts.slice(-3).map((art) => (
                  <div key={art.id} className="flex items-start justify-between gap-2 text-slate-300">
                    <span className="truncate">
                      <strong className="text-slate-200">{art.department}:</strong> {art.title}
                    </span>
                    {art.pathOrUrl ? (
                      <span className="shrink-0 font-mono text-[9px] text-slate-400">
                        {art.pathOrUrl}
                      </span>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {latestMission.releaseSummary ? (
            <div className="mt-2 rounded-lg border border-emerald-500/35 bg-emerald-950/25 px-2 py-1.5 text-[11px] text-emerald-200">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-emerald-300">
                Release Summary
              </div>
              <p className="mt-0.5 text-emerald-100/90">{latestMission.releaseSummary}</p>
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
                  ? 'Copied!'
                  : 'Copy Mission Context'}
              </span>
            </button>
          </div>
        </div>
      ) : null}

      <div className="flex-1 space-y-2 overflow-y-auto p-3" style={{ maxHeight: 340 }}>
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
