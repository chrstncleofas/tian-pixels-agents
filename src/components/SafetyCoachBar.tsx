import { useState } from 'react';
import { Check, Copy, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import type { AppSafetyPulse } from '../types/agent';

interface SafetyCoachBarProps {
  pulse?: AppSafetyPulse;
  vibeMode: boolean;
}

const PROMPT_SUGGESTIONS = [
  {
    id: 'bugs',
    label: 'Check for bugs',
    prompt: 'Run typecheck, lint, and tests on my app and fix any errors you find.',
  },
  {
    id: 'mobile',
    label: 'Check mobile layout',
    prompt: 'Check if my app looks clean and works smoothly on mobile phone screen sizes (320px-430px).',
  },
  {
    id: 'security',
    label: 'Safety & secrets check',
    prompt: 'Check my project for any hardcoded API keys, passwords, or missing auth checks.',
  },
  {
    id: 'checkpoint',
    label: 'Save checkpoint',
    prompt: 'Review my current changes and save a clean local git commit checkpoint.',
  },
];

export function SafetyCoachBar({ pulse, vibeMode }: SafetyCoachBarProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showPrompts, setShowPrompts] = useState(false);

  if (!pulse) return null;

  const levelStyles = {
    green: {
      border: 'border-emerald-500/35 bg-emerald-950/25',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      label: vibeMode ? 'App Health: Looking Good' : 'Safety: Green',
      Icon: ShieldCheck,
    },
    yellow: {
      border: 'border-amber-500/35 bg-amber-950/20',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
      label: vibeMode ? 'App Health: Quick Check Needed' : 'Safety: Check Recommended',
      Icon: ShieldAlert,
    },
    red: {
      border: 'border-rose-500/45 bg-rose-950/25',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
      label: vibeMode ? 'App Health: Action Needed' : 'Safety: Action Required',
      Icon: ShieldAlert,
    },
  }[pulse.overallLevel];

  const StatusIcon = levelStyles.Icon;

  const handleCopyPrompt = async (id: string, prompt: string) => {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
    } catch {
      // Ignore clipboard permission errors in restricted iframes
    }
  };

  const checkpointLabel =
    pulse.lastCommitMinutesAgo === null
      ? 'No git save yet'
      : pulse.lastCommitMinutesAgo < 2
        ? 'Saved just now'
        : `Saved ${pulse.lastCommitMinutesAgo}m ago`;

  return (
    <section className={`rounded-2xl border px-3 py-2 text-xs ${levelStyles.border}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${levelStyles.badge}`}
          >
            <StatusIcon className="h-3.5 w-3.5" />
            {levelStyles.label}
          </span>

          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] ${
              pulse.hasRecentTests
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700 bg-slate-900/70 text-slate-300'
            }`}
          >
            Bugs Check: {pulse.hasRecentTests ? 'Tested' : 'Not tested yet'}
          </span>

          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] ${
              pulse.hasRecentMobileQa
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-slate-700 bg-slate-900/70 text-slate-300'
            }`}
          >
            Mobile QA: {pulse.hasRecentMobileQa ? 'Checked' : 'Pending'}
          </span>

          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] ${
              pulse.secretsSafe
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
            }`}
          >
            Secrets: {pulse.secretsSafe ? 'Safe' : '.env tracked!'}
          </span>

          <span
            className={`rounded-md border px-2 py-0.5 text-[11px] ${
              pulse.dirtyFilesCount > 10
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                : 'border-slate-700 bg-slate-900/70 text-slate-300'
            }`}
          >
            {checkpointLabel}
            {pulse.dirtyFilesCount > 0 ? ` · ${pulse.dirtyFilesCount} unsaved files` : ''}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setShowPrompts((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/20"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>{showPrompts ? 'Hide Next Prompts' : 'What to Ask Next?'}</span>
        </button>
      </div>

      {showPrompts ? (
        <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2">
          <span className="text-[11px] text-slate-400">1-Click Copy Prompt:</span>
          {PROMPT_SUGGESTIONS.map((item) => {
            const copied = copiedId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => void handleCopyPrompt(item.id, item.prompt)}
                title={item.prompt}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-sky-400/60 hover:text-white"
              >
                {copied ? (
                  <Check className="h-3 w-3 text-emerald-400" />
                ) : (
                  <Copy className="h-3 w-3 text-slate-400" />
                )}
                <span>{copied ? 'Copied!' : item.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
