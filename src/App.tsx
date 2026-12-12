import { useEffect, useRef, useState } from 'react';
import {
  App as McpExtApp,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import type { WorldAgent, WorldSnapshot } from './types/agent';
import {
  WorldCanvas,
  type AgentWardrobeOverride,
  type CustomProp,
  type OfficeTheme,
} from './components/WorldCanvas';
import { OfficeChatPanel } from './components/OfficeChatPanel';
import { AgentInspector } from './components/AgentInspector';
import { DepartmentRoster } from './components/DepartmentRoster';
import { SafetyCoachBar } from './components/SafetyCoachBar';

function playSoftChime(kind: 'approval' | 'done'): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = kind === 'approval' ? 660 : 880;
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // Ignore browser autoplay restrictions
  }
}

export default function App() {
  const [snapshot, setSnapshot] = useState<WorldSnapshot | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<string>('ALL');
  const [connected, setConnected] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [showSwarmLinks, setShowSwarmLinks] = useState(true);
  const [editLayout, setEditLayout] = useState(false);
  const [vibeMode, setVibeMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('tians-world-vibe-mode');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [placeKind, setPlaceKind] = useState<CustomProp['kind']>('plant');
  const [theme, setTheme] = useState<OfficeTheme>(() => {
    try {
      const saved = localStorage.getItem('tians-world-theme');
      if (saved === 'cozy-wood' || saved === 'modern-studio' || saved === 'night-cyber') {
        return saved;
      }
    } catch {
      // Ignore storage errors
    }
    return 'cozy-wood';
  });
  const [customProps, setCustomProps] = useState<CustomProp[]>(() => {
    try {
      const saved = localStorage.getItem('tians-world-props');
      return saved ? (JSON.parse(saved) as CustomProp[]) : [];
    } catch {
      return [];
    }
  });
  const [wardrobe, setWardrobe] = useState<Record<string, AgentWardrobeOverride>>(() => {
    try {
      const saved = localStorage.getItem('tians-world-wardrobe');
      return saved ? (JSON.parse(saved) as Record<string, AgentWardrobeOverride>) : {};
    } catch {
      return {};
    }
  });
  const lastChatIdRef = useRef<string | null>(null);
  const buildIdRef = useRef<string | null>(null);
  const mcpAppRef = useRef<McpExtApp | null>(null);
  const isMcpHost = typeof window !== 'undefined' && window.parent !== window;

  const handleUpdateWardrobe = (agentId: string, patch: AgentWardrobeOverride) => {
    setWardrobe((prev) => {
      const next = { ...prev, [agentId]: patch };
      try {
        localStorage.setItem('tians-world-wardrobe', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleThemeChange = (next: OfficeTheme) => {
    setTheme(next);
    try {
      localStorage.setItem('tians-world-theme', next);
    } catch {
      // Ignore storage errors
    }
  };

  const handleAddProp = (prop: CustomProp) => {
    setCustomProps((prev) => {
      const next = [...prev, prop];
      try {
        localStorage.setItem('tians-world-props', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleResetProps = () => {
    setCustomProps([]);
    try {
      localStorage.removeItem('tians-world-props');
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    let active = true;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const applySnapshot = (data: WorldSnapshot) => {
      if (!isMcpHost && data.buildId) {
        if (buildIdRef.current && buildIdRef.current !== data.buildId) {
          window.location.reload();
          return;
        }
        buildIdRef.current = data.buildId;
      }
      setSnapshot(data);
      const newest = data.chat[0];
      if (newest && newest.id !== lastChatIdRef.current) {
        lastChatIdRef.current = newest.id;
        if (soundEnabled && (newest.kind === 'approval' || newest.kind === 'done')) {
          playSoftChime(newest.kind);
        }
      }
    };

    if (isMcpHost) {
      const mcpApp = new McpExtApp({ name: "Tian's World Studio", version: '1.0.0' }, {});
      mcpAppRef.current = mcpApp;

      mcpApp.ontoolresult = (result) => {
        if (!active) return;
        const data = result.structuredContent as WorldSnapshot | undefined;
        if (data && Array.isArray(data.agents)) {
          applySnapshot(data);
        }
      };

      mcpApp.onhostcontextchanged = (ctx) => {
        if (ctx.theme) applyDocumentTheme(ctx.theme);
        if (ctx.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
      };

      const fetchViaMcp = async () => {
        try {
          const res = await mcpApp.callServerTool({ name: 'get_studio_state', arguments: {} });
          if (!active) return;
          const data = res.structuredContent as WorldSnapshot | undefined;
          if (data && Array.isArray(data.agents)) {
            applySnapshot(data);
          }
        } catch {
          // Ignore transient host bridge errors
        }
      };

      mcpApp
        .connect()
        .then(() => {
          if (!active) return;
          setConnected(true);
          const ctx = mcpApp.getHostContext();
          if (ctx?.theme) applyDocumentTheme(ctx.theme);
          if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
          void fetchViaMcp();
          pollTimer = setInterval(() => {
            void fetchViaMcp();
          }, 2000);
        })
        .catch(() => {
          if (active) setConnected(false);
        });

      return () => {
        active = false;
        mcpAppRef.current = null;
        if (pollTimer) clearInterval(pollTimer);
      };
    }

    const connect = () => {
      if (!active) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws`;
      ws = new WebSocket(wsUrl);

      ws.onopen = () => {
        if (active) setConnected(true);
      };
      ws.onclose = () => {
        if (!active) return;
        setConnected(false);
        reconnectTimer = setTimeout(connect, 1500);
      };
      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const parsed = JSON.parse(event.data) as { type: string; data: WorldSnapshot };
          if (parsed.type === 'snapshot') {
            applySnapshot(parsed.data);
          }
        } catch {
          // Ignore malformed socket frames
        }
      };
    };

    connect();

    fetch('/api/state')
      .then((res) => res.json())
      .then((data: WorldSnapshot) => {
        if (active) applySnapshot(data);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [isMcpHost, soundEnabled]);

  const allAgents = snapshot?.agents ?? [];
  const projects = snapshot?.projects ?? [];
  const activeProjectFilter =
    selectedProject !== 'ALL' && projects.includes(selectedProject) ? selectedProject : 'ALL';
  const agents =
    activeProjectFilter === 'ALL'
      ? allAgents
      : allAgents.filter((a) => a.project === activeProjectFilter);
  const selectedAgent: WorldAgent | null =
    agents.find((a) => a.id === selectedAgentId) ?? agents[0] ?? null;

  const toggleDemoMode = async () => {
    const next = !(snapshot?.demoMode ?? false);
    if (isMcpHost && mcpAppRef.current) {
      const res = await mcpAppRef.current.callServerTool({
        name: 'set_demo_mode',
        arguments: { enabled: next },
      });
      const data = res.structuredContent as WorldSnapshot | undefined;
      if (data && Array.isArray(data.agents)) {
        setSnapshot(data);
      }
      return;
    }
    const res = await fetch('/api/demo-mode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: next }),
    });
    if (res.ok) {
      const stateRes = await fetch('/api/state');
      if (stateRes.ok) {
        setSnapshot((await stateRes.json()) as WorldSnapshot);
      }
    }
  };

  const handleCreateMission = async (promptText: string, project?: string) => {
    if (isMcpHost && mcpAppRef.current) {
      const res = await mcpAppRef.current.callServerTool({
        name: 'create_mission',
        arguments: { prompt: promptText, project },
      });
      const data = res.structuredContent as WorldSnapshot | undefined;
      if (data && Array.isArray(data.agents)) {
        setSnapshot(data);
      }
      return;
    }
    const res = await fetch('/api/missions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: promptText, project }),
    });
    if (res.ok) {
      const stateRes = await fetch('/api/state');
      if (stateRes.ok) {
        setSnapshot((await stateRes.json()) as WorldSnapshot);
      }
    }
  };

  const handleRespondApproval = async (
    missionId: string,
    decision: 'approve' | 'request-changes',
  ) => {
    if (isMcpHost && mcpAppRef.current) {
      const res = await mcpAppRef.current.callServerTool({
        name: 'approve_mission',
        arguments: { missionId, decision },
      });
      const data = res.structuredContent as WorldSnapshot | undefined;
      if (data && Array.isArray(data.agents)) {
        setSnapshot(data);
      }
      return;
    }
    const res = await fetch(`/api/missions/${encodeURIComponent(missionId)}/approval`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    if (res.ok) {
      const stateRes = await fetch('/api/state');
      if (stateRes.ok) {
        setSnapshot((await stateRes.json()) as WorldSnapshot);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/70 px-4 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-emerald-400">
              Tian&apos;s World Studio
            </h1>
            <p className="text-xs text-slate-400">
              Digital IT Office · Leadership, Engineering, Product &amp; BA, IT Ops &amp; QA
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
                connected
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  connected ? 'bg-emerald-400' : 'bg-rose-400'
                }`}
              />
              {connected ? 'Office Live' : 'Reconnecting...'}
            </span>

            <select
              aria-label="Project Filter"
              value={activeProjectFilter}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200"
            >
              <option value="ALL">All Projects ({allAgents.length})</option>
              {projects.map((proj) => (
                <option key={proj} value={proj}>
                  Project: {proj}
                </option>
              ))}
            </select>

            <select
              aria-label="Office Theme"
              value={theme}
              onChange={(e) => handleThemeChange(e.target.value as OfficeTheme)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200"
            >
              <option value="cozy-wood">Theme: Cozy Wood</option>
              <option value="modern-studio">Theme: Modern Studio</option>
              <option value="night-cyber">Theme: Night Cyber</option>
            </select>

            <button
              type="button"
              onClick={() => setShowSwarmLinks((v) => !v)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                showSwarmLinks
                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              Team Sync: {showSwarmLinks ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => setEditLayout((v) => !v)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                editLayout
                  ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              {editLayout ? 'Save Layout' : 'Customize Office'}
            </button>

            <button
              type="button"
              onClick={() => {
                setVibeMode((prev) => {
                  const next = !prev;
                  try {
                    localStorage.setItem('tians-world-vibe-mode', String(next));
                  } catch {
                    // Ignore storage errors
                  }
                  return next;
                });
              }}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                vibeMode
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
              title="Plain-English mode for non-technical builders"
            >
              Vibe Mode: {vibeMode ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={() => setSoundEnabled((v) => !v)}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-200"
            >
              Audio: {soundEnabled ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={toggleDemoMode}
              className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-emerald-500/60 hover:text-emerald-300"
            >
              {snapshot?.demoMode ? 'Full Team: ON' : 'Live Only'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-7xl flex-col gap-3 p-4">
        <SafetyCoachBar pulse={snapshot?.safetyPulse} vibeMode={vibeMode} />

        <DepartmentRoster
          agents={agents}
          selectedAgentId={selectedAgent?.id ?? null}
          onSelectAgent={(a) => setSelectedAgentId(a.id)}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-950/20 px-3 py-1.5 text-xs text-emerald-200">
          <span>
            <strong>Walk Mode:</strong> Move <strong>Tian</strong> with <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px]">WASD</kbd> / <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px]">Arrows</kbd>, and press <kbd className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px]">E</kbd> near a teammate or coffee machine.
          </span>
          <span className="text-[11px] text-emerald-300/80">
            Synced live with your active coding sessions
          </span>
        </div>

        {editLayout ? (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-500/40 bg-sky-950/30 px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-sky-300">
                Layout Editor: Click anywhere on the office map to place:
              </span>
              {(['plant', 'coffee-table', 'whiteboard'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setPlaceKind(kind)}
                  className={`rounded border px-2 py-0.5 font-mono text-[11px] ${
                    placeKind === kind
                      ? 'border-sky-400 bg-sky-500/25 text-white'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  {kind}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleResetProps}
              className="rounded border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              Reset Props ({customProps.length})
            </button>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <section className="lg:col-span-8">
            <WorldCanvas
              agents={agents}
              selectedAgentId={selectedAgent?.id ?? null}
              onSelectAgent={(a) => setSelectedAgentId(a.id)}
              wardrobe={wardrobe}
              theme={theme}
              editLayout={editLayout}
              placeKind={placeKind}
              customProps={customProps}
              onAddProp={handleAddProp}
              showSwarmLinks={showSwarmLinks}
            />
          </section>

          <aside className="flex flex-col gap-4 lg:col-span-4">
            <AgentInspector
              agent={selectedAgent}
              vibeMode={vibeMode}
              wardrobeOverride={selectedAgent ? wardrobe[selectedAgent.id] : undefined}
              onUpdateWardrobe={handleUpdateWardrobe}
            />
            <OfficeChatPanel
              messages={snapshot?.chat ?? []}
              missions={snapshot?.missions ?? []}
              activeProject={activeProjectFilter}
              onCreateMission={handleCreateMission}
              onRespondApproval={handleRespondApproval}
            />
          </aside>
        </div>
      </main>
    </div>
  );
}
