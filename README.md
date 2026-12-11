<p align="center">
  <img src="public/icon.svg" alt="Tian's World Studio Icon" width="72" height="72" />
</p>

# Tian's World Studio (Tian's World Agent)

Created by **Christian Cleofas (Tian)**.

An interactive pixel-art digital IT studio, playable office simulator, and live multi-agent command center for **Antigravity** and **Claude Code**. Watch your Leadership, Planning & Research, UI/UX & Graphic Design, Backend/Frontend Engineering, Systems & Security, and QA teams collaborate in real time—either inside Antigravity as an installed **Plugin / MCP App** or as an always-on local web studio.

## Preview

### Studio Command Center & Collapsible Department Bar
![Tian's World Studio Overview](docs/images/studio-overview.png)

### Live Inspector, Style Customizer & Activity Feed
![Tian's World Studio Inspector and Activity](docs/images/studio-inspector.jpg)

---

## Table of Contents

1. [Overview & Why It Exists](#overview--why-it-exists)
2. [Key Features](#key-features)
3. [Connected Departments & Real Project Skills](#connected-departments--real-project-skills)
4. [Installation & Setup](#installation--setup)
5. [Controls & Daily Usage](#controls--daily-usage)
6. [Architecture & Data Flow](#architecture--data-flow)
7. [API & MCP Reference](#api--mcp-reference)
8. [Scripts & Verification](#scripts--verification)
9. [Project Structure](#project-structure)
10. [Troubleshooting](#troubleshooting)

---

## Overview & Why It Exists

When multiple AI agents, subagents, or `swarm` workers run across a codebase, terminal logs alone make it hard to see who is planning, who is waiting for your approval, who is editing backend vs. frontend code, and who is running tests.

**Tian's World Studio** turns live Antigravity (`~/.gemini/antigravity/brain`) and Claude Code (`~/.claude/projects`) session activity into a visual, game-like office where every specialist sits in their real department room, displays plain-English status updates, and syncs across two modes:

- **Antigravity Plugin + MCP App (`tians-world-studio`):** Renders directly inside Antigravity's Left Sidebar and Side Pane (`+` menu) over `ui://tians-world/studio.html` with zero external network calls.
- **Standalone Always-On Web Studio (`http://localhost:4173`):** Single-process Express + WebSocket production server that runs silently via Windows Task Scheduler and can be installed as a desktop PWA.

---

## Key Features

- **Playable Office Character (`Tian`):** Walk freely through rooms and hallways using `WASD` or Arrow keys, and press `E` near any teammate or the coffee machine to inspect live status.
- **5 Departments, 7 Work Rooms + Breakroom (4 Specialists per Room):** 28 structured specialist seats plus any live Antigravity or Claude Code sessions.
- **Collapsible Department Filter Bar:** Collapsed by default to keep the pixel map front-and-center; click `All Teams`, `Leadership`, `Engineering`, `Product & BA`, `IT & Ops`, or `QA & Testing` to filter and expand specific teams.
- **Plain-English, Non-IT Friendly Updates:** Sanitizes raw file paths, timestamps, and internal tool flags into clear human-readable status labels (`Building features`, `Checking security & setup`, `Running quality checks`, `Taking a coffee break`).
- **Office Themes & Layout Customization:** Switch between `Cozy Wood`, `Modern Studio`, and `Night Cyber` themes, place custom props (`plant`, `coffee-table`, `whiteboard`), toggle `Team Sync` handoff lines, and customize teammate outfits (`Style & Outfit` — shirt, hair, glasses, headset).
- **Auto-Reconnect & Auto-Reload:** WebSocket client reconnects automatically every `1.5s` if interrupted and reloads the page seamlessly when a new server `buildId` is deployed.
- **Audio Chimes:** Optional soft Web Audio notification chimes when a teammate needs approval or finishes a task.

---

## Connected Departments & Real Project Skills

| Studio Room | Department | Specialists (4 per Room) | Connected Workflows & Skills |
| :--- | :--- | :--- | :--- |
| **Leadership Suite** | Leadership | CEO / Product Lead, CTO / Architect, Engineering Manager, Release Gatekeeper | Plan-first reviews, OpenSpec scoping, `swarm` orchestration, release readiness, MR authoring |
| **Planning & Research** | Product & BA | Planning Researcher, Business Process BA, Permit Parity BA, Docs Researcher | Project memory (`sanfabian-brain`), Graphify impact lookup, domain & parity audits, docs lookup |
| **Senior Builders** | Engineering | Backend Developer, Frontend Developer, Payments & OR Dev, PDF & Workflow Dev | Server APIs, `Prisma.Decimal` math, React Query state, printable permit templates |
| **App Builders** | Engineering | UI/UX Designer, Graphic Designer, Mobile Layout Dev, Compliance & Copy | Design system components, visual/icon assets, `320px-1280px` mobile layouts, plain-language copy |
| **Systems & Security** | IT & Ops | System Security, Database & Backup, Compliance & Audit, Media & File Ops | Auth/RBAC boundaries, backward-compatible SQL migrations, secret scanning, S3 uploads |
| **Quality Checks** | QA & Testing | QA Tester, Code Quality Guard, Security QA Tester, Fee & OR Auditor | Automated Jest suites, TypeScript/ESLint gates, 401/403 & error masking checks, 2dp rounding audits |
| **Live App Testing** | QA & Testing | Desktop QA Scout, Mobile QA Scout, Print & PDF Scout, User Flow Scout | Live desktop/mobile browser QA, PDF/print tab checks, end-to-end approval flows |
| **Coffee & Breakroom** | All | Idle teammates | Active sessions idle for more than 45 seconds |

---

## Installation & Setup

### Prerequisites

- **Node.js** 20+ and **npm**
- **Windows PowerShell** (only required for the optional Windows Task Scheduler auto-start service)

### 1. Clone & Install Dependencies

```powershell
git clone <your-repo-url> tians-world-agent
cd tians-world-agent
npm install
```

### 2. Option A: Antigravity Plugin + MCP App (Recommended)

Build the production UI, single-file MCP HTML (`dist-mcp/index.html`), and bundled stdio MCP server (`dist-mcp/mcp-server.mjs`):

```powershell
npm run build
npm run build:mcp
```

Create or verify the Antigravity plugin directory at `%USERPROFILE%\.gemini\config\plugins\tians-world-studio\`:

```text
tians-world-studio/
├── plugin.json
├── mcp_config.json
├── assets/
│   └── logo.svg
└── skills/
    └── tians-world-studio/
        └── SKILL.md
```

Point `mcp_config.json` to your local `dist-mcp\mcp-server.mjs`:

```json
{
  "mcpServers": {
    "tians-world-studio": {
      "command": "node",
      "args": [
        "C:\\Users\\Christian\\Desktop\\Projects\\tians-world-agent\\dist-mcp\\mcp-server.mjs"
      ]
    }
  }
}
```

Restart Antigravity once after installing the plugin so **Tian's World Studio** appears under **Customizations -> Plugins -> Installed**, in the **Left Sidebar**, and in the **Side Pane (`+`)** menu.

### 3. Option B: Always-On Windows Background Service (Standalone Web + PWA)

Build the production web bundle and register the silent Windows Task Scheduler task (`TiansWorldAgent` at user logon):

```powershell
npm run build
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\install-builtin-service.ps1
```

Open `http://localhost:4173` (or run `.\start-tians-world.ps1`). You can also install it as a standalone desktop window using your browser's **Install app** button.

### 4. Option C: Local Development Mode

```powershell
npm run dev
```

- **Vite Dev UI:** `http://localhost:4173`
- **Express + WebSocket Server:** `http://localhost:4174`

---

## Controls & Daily Usage

- **Move `Tian`:** `W A S D` or Arrow keys
- **Interact (`E`):** Stand near any teammate or the coffee machine and press `E`
- **Team Sync (`ON/OFF`):** Toggle dashed collaboration lines across rooms
- **Customize Office:** Place plants, coffee tables, or whiteboards directly on the office map (saved in `localStorage`)
- **Full Team (`ON/OFF`):** Toggle between showing all 28 studio specialists + live sessions or live sessions only
- **View Roster / Department Pills:** Expand or filter teammates by department without covering the office canvas

---

## Architecture & Data Flow

1. **Session Watchers (`server/watchers/`):**
   - `antigravityWatcher.ts` scans `~/.gemini/antigravity/brain/<id>/.system_generated/logs/transcript.jsonl` for sessions active within the last 10 minutes, extracts tool/approval state, and sanitizes summaries.
   - `claudeWatcher.ts` scans `~/.claude/projects/` for active Claude Code sessions.
2. **Role & Room Mapper (`server/roleMapper.ts`):** Maps tool names and context hints to `ITRole`, `ITDepartment`, `WorldZone`, and `AgentActivity`.
3. **Shared Studio State (`server/studioState.ts`):** Combines live watched agents with the 28-specialist studio roster (`buildSnapshot()`), exposing `getDemoMode()` and `setDemoMode()`.
4. **Dual Runtime Transports:**
   - **Standalone (`server/index.ts`):** Express + WebSocket (`ws`) server broadcasting snapshots every 2 seconds and serving `dist/` in production (`--prod`).
   - **MCP App (`server/mcpServer.ts`):** `@modelcontextprotocol/sdk` stdio server exposing `ui://tians-world/studio.html` (`vite-plugin-singlefile` bundle) and MCP tools over `postMessage` (`@modelcontextprotocol/ext-apps`).

---

## API & MCP Reference

### HTTP & WebSocket Endpoints (Standalone Mode)

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Health check returning `{ ok, name, port }` |
| `/api/state` | `GET` | Current `WorldSnapshot` (`agents`, `chat`, `demoMode`, `serverTime`, `buildId`) |
| `/api/demo-mode` | `POST` | Toggle Full Team mode with JSON body `{ "enabled": true \| false }` |
| `/ws` | `WS` | Live WebSocket stream pushing snapshots every 2 seconds |

### MCP Tools & Resources (Plugin Mode)

| Name | Kind | Description |
| :--- | :--- | :--- |
| `ui://tians-world/studio.html` | Resource | Single-file HTML/JS/CSS MCP App bundle (`text/html;profile=mcp-app`) |
| `open_studio` | Tool | Opens the studio UI in Antigravity's `aux_pane` and `global` sidebar |
| `get_studio_state` | Tool | Returns current `WorldSnapshot` in `structuredContent` |
| `set_demo_mode` | Tool | Toggles Full Team mode (`{ enabled: boolean }`) from the MCP App UI |

### Environment Variables

- `TIANS_WORLD_PORT` — Override server port (defaults to `4173` in `--prod` / `NODE_ENV=production`, or `4174` in dev).

---

## Scripts & Verification

```powershell
npm run typecheck   # Run strict TypeScript typecheck (tsc --noEmit)
npm test            # Run Vitest unit tests (server/__tests__/roleMapper.test.ts)
npm run build       # Build standalone production frontend (dist/)
npm run build:mcp   # Build single-file MCP App UI + bundled mcp-server.mjs (dist-mcp/)
npm run start       # Start production single-port server on port 4173
npm run dev         # Start concurrent dev server (4174) + Vite (4173)
```

---

## Project Structure

```text
tians-world-agent/
├── server/
│   ├── studioState.ts                 # Shared snapshot state & 28-specialist roster
│   ├── index.ts                       # Express + WebSocket server (serves dist/ in prod)
│   ├── mcpServer.ts                   # MCP stdio server (ui://tians-world/studio.html)
│   ├── roleMapper.ts                  # Tool & context -> department/room mapper
│   ├── watchers/
│   │   ├── antigravityWatcher.ts      # Reads ~/.gemini/antigravity/brain transcripts
│   │   └── claudeWatcher.ts           # Reads ~/.claude/projects transcripts
│   └── __tests__/roleMapper.test.ts   # Unit tests for role/zone inference
├── src/
│   ├── App.tsx                        # Main studio shell (MCP App + WebSocket bridge)
│   ├── main.tsx                       # React entry point
│   ├── index.css                      # Tailwind & base styles
│   ├── types/agent.ts                 # Shared TypeScript interfaces
│   └── components/
│       ├── WorldCanvas.tsx            # Interactive pixel office canvas & player movement
│       ├── DepartmentRoster.tsx       # Collapsible department filter & teammate pills
│       ├── AgentInspector.tsx         # Teammate details & Style & Outfit customizer
│       └── OfficeChatPanel.tsx        # Live Team Activity feed
├── scripts/
│   ├── ensure-running.ps1             # Idempotent port 4173 launcher
│   ├── launch-hidden.vbs              # Hidden launcher for Windows startup
│   └── install-builtin-service.ps1    # Registers Windows Task Scheduler job
├── public/
│   ├── manifest.json                  # PWA web app manifest
│   └── icon.svg                       # Pixel studio icon
├── docs/
│   └── images/                        # README screenshots (studio-overview.png, studio-inspector.jpg)
├── .gitignore                         # Excludes node_modules, dist, dist-mcp, .env, logs
├── package.json
├── tsconfig.json
├── vite.config.ts                     # Web dev/prod Vite config
└── vite.mcp.config.ts                 # Single-file MCP App Vite config
```

---

## Troubleshooting

- **Plugin not visible in Antigravity yet:** After running `npm run build` and `npm run build:mcp`, restart Antigravity once so it scans `%USERPROFILE%\.gemini\config\plugins\tians-world-studio\`.
- **Port `4173` not responding in standalone mode:** Run `Start-ScheduledTask -TaskName "TiansWorldAgent"` in PowerShell, or run `.\scripts\ensure-running.ps1`.
- **No live teammates showing:** Toggle **Full Team: ON** in the top bar, or start an active conversation in Antigravity / Claude Code (sessions idle >45s move to `Coffee & Breakroom`; sessions inactive >10m are hidden).

---

## Author

Made with care by **Christian Cleofas (Tian)**.
