import type { OfficeChatMessage } from '../types/agent';

interface OfficeChatPanelProps {
  messages: OfficeChatMessage[];
}

const KIND_BADGE: Record<OfficeChatMessage['kind'], string> = {
  approval: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  done: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  error: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  tool: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  info: 'bg-slate-700/40 text-slate-300 border-slate-600/40',
};

function formatMessageSender(name: string): string {
  if (name.startsWith('AGY-')) return "Tian's Assistant";
  if (name.startsWith('Claude-')) return 'Studio Partner';
  return name;
}

export function OfficeChatPanel({ messages }: OfficeChatPanelProps) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-800 bg-slate-900/70">
      <div className="border-b border-slate-800 px-3.5 py-2.5">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-200">
          Team Activity
        </h2>
        <p className="text-[11px] text-slate-400">Live updates from everyone in the studio</p>
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3" style={{ maxHeight: 360 }}>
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
