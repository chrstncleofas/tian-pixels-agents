import { useState } from 'react';
import { ChevronDown, ChevronUp, Users } from 'lucide-react';
import type { AgentActivity, AgentSource, ITDepartment, WorldAgent } from '../types/agent';

interface DepartmentRosterProps {
  agents: WorldAgent[];
  selectedAgentId: string | null;
  onSelectAgent: (agent: WorldAgent) => void;
}

const DEPARTMENTS: Array<{ id: ITDepartment; label: string; activeStyle: string }> = [
  {
    id: 'Executive & Architecture',
    label: 'Leadership',
    activeStyle: 'border-amber-400/60 bg-amber-500/15 text-amber-200',
  },
  {
    id: 'Engineering',
    label: 'Engineering',
    activeStyle: 'border-blue-400/60 bg-blue-500/15 text-blue-200',
  },
  {
    id: 'Research & BA',
    label: 'Product & BA',
    activeStyle: 'border-purple-400/60 bg-purple-500/15 text-purple-200',
  },
  {
    id: 'IT & Infrastructure',
    label: 'IT & Ops',
    activeStyle: 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200',
  },
  {
    id: 'QA & Verification',
    label: 'QA & Testing',
    activeStyle: 'border-emerald-400/60 bg-emerald-500/15 text-emerald-200',
  },
];

const ACTIVITY_LABELS: Record<AgentActivity, string> = {
  planning: 'Planning',
  'waiting-approval': 'Needs your OK',
  coding: 'Building',
  researching: 'Researching',
  ops: 'Ops & Security',
  testing: 'Testing',
  browsing: 'Live QA',
  idle: 'On break',
};

const SOURCE_BADGES: Record<AgentSource, string> = {
  antigravity: 'AGY',
  codex: 'CODEX',
  claude: 'CLAUDE',
  cursor: 'CURSOR',
  gemini: 'GEMINI',
  custom: 'CUSTOM',
  demo: 'TEAM',
};

function formatHumanName(agent: WorldAgent): string {
  if (agent.name.startsWith('AGY-')) {
    return `Antigravity (${agent.name.slice(4)})`;
  }
  return agent.name;
}

export function DepartmentRoster({
  agents,
  selectedAgentId,
  onSelectAgent,
}: DepartmentRosterProps) {
  const [expanded, setExpanded] = useState(false);
  const [activeDept, setActiveDept] = useState<ITDepartment | 'ALL'>('ALL');

  const visibleAgents =
    activeDept === 'ALL' ? agents : agents.filter((a) => a.department === activeDept);

  const handleSelectDept = (dept: ITDepartment | 'ALL') => {
    if (dept === activeDept && expanded) {
      setExpanded(false);
      return;
    }
    setActiveDept(dept);
    setExpanded(true);
  };

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/75 px-3 py-2.5 shadow-sm backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSelectDept('ALL')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              activeDept === 'ALL' && expanded
                ? 'border-slate-500 bg-slate-800 text-white'
                : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700'
            }`}
          >
            <span>All Teams</span>
            <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
              {agents.length}
            </span>
          </button>

          {DEPARTMENTS.map((dept) => {
            const count = agents.filter((a) => a.department === dept.id).length;
            const isActive = activeDept === dept.id && expanded;
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => handleSelectDept(dept.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                  isActive
                    ? dept.activeStyle
                    : 'border-slate-800 bg-slate-950/60 text-slate-300 hover:border-slate-700 hover:text-white'
                }`}
              >
                <span>{dept.label}</span>
                <span className="rounded-md bg-slate-800/90 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200">
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-300 sm:inline-flex">
            <Users className="h-3.5 w-3.5" />
            <span>{agents.length} teammates synced</span>
          </span>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
          >
            <span>{expanded ? 'Hide Roster' : 'View Roster'}</span>
            {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {expanded && visibleAgents.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-slate-800/80 pt-2.5">
          {visibleAgents.map((agent) => {
            const selected = agent.id === selectedAgentId;
            return (
              <button
                key={agent.id}
                type="button"
                onClick={() => onSelectAgent(agent)}
                className={`inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-xs transition ${
                  selected
                    ? 'border-amber-400/80 bg-amber-500/15 text-amber-100 shadow-sm'
                    : 'border-slate-800 bg-slate-950/70 text-slate-200 hover:border-slate-600'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    agent.needsApproval
                      ? 'animate-ping bg-amber-400'
                      : agent.activity === 'idle'
                        ? 'bg-slate-500'
                        : 'bg-emerald-400'
                  }`}
                />
                <span className="font-medium">{formatHumanName(agent)}</span>
                <span className="rounded bg-slate-900/90 px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-sky-300">
                  {SOURCE_BADGES[agent.source]}
                </span>
                <span className="rounded-md bg-slate-800/80 px-1.5 py-0.5 text-[10px] text-slate-400">
                  {ACTIVITY_LABELS[agent.activity]}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
