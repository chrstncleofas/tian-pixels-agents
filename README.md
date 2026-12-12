<p align="center">
  <img src="public/icon.svg" alt="Tian's World Studio Icon" width="72" height="72" />
</p>

# Tian's World Studio (Tian's World Agent)

Created by **Christian Cleofas (Tian)**.

An interactive pixel-art digital IT studio, playable office simulator, and **universal multi-agent command center** for **Antigravity, Codex CLI, Claude Code, Cursor, Gemini CLI, and custom AI agents**. Watch your Leadership, Planning & Research, UI/UX, Engineering, Systems & Security, and QA teams collaborate in real time across any project—either as an **MCP App** or as a **standalone local web studio**.

## Preview

### Studio Command Center & Collapsible Department Bar
![Tian's World Studio Overview](docs/images/studio-overview.png)

### Live Inspector, Style Customizer & Activity Feed
![Tian's World Studio Inspector and Activity](docs/images/studio-inspector.jpg)

---

## Table of Contents

1. [Overview & Supported AI Tools](#overview--supported-ai-tools)
2. [Key Features](#key-features)
3. [Quick Start (Windows, macOS, Linux)](#quick-start-windows-macos-linux)
4. [Connect Any AI Tool (Antigravity, Codex, Claude, Cursor, Custom)](#connect-any-ai-tool-antigravity-codex-claude-cursor-custom)
5. [Customizing & Sharing Skills (`tians-world.config.json`)](#customizing--sharing-skills-tians-worldconfigjson)
6. [Controls & Daily Usage](#controls--daily-usage)
7. [API & MCP Reference](#api--mcp-reference)
8. [Scripts & Verification](#scripts--verification)
9. [Troubleshooting](#troubleshooting)

---

## Overview & Supported AI Tools

When multiple AI agents or subagents run across repositories, terminal logs alone make it hard to see who is planning, who is waiting for your approval, which project they are editing, and who is running tests.

**Tian's World Studio** turns live agent activity into a visual, game-like office across **Windows, macOS, and Linux**:

| Source | How It Connects |
| :--- | :--- |
| **Antigravity** | Auto-watches `~/.gemini/antigravity/brain` + native MCP App (`ui://tians-world/studio.html`) |
| **Codex CLI** | Auto-watches `~/.codex/sessions` + MCP `report_agent_status` tool |
| **Claude Code** | Auto-watches `~/.claude/projects` + MCP `report_agent_status` tool |
| **Cursor** | Auto-watches `~/.cursor/projects/*/agent-transcripts` + MCP `report_agent_status` tool |
| **Custom Agents / CI / Scripts** | HTTP `POST /api/heartbeat` or MCP `report_agent_status` |

---

## Key Features

- **Multi-Project Auto-Detection & Filter:** Automatically detects which repository/workspace each agent is working in and lets you filter the office by project (`All Projects` or per-repo).
- **Universal Source Badges:** Instantly see whether a teammate is running on `AGY`, `CODEX`, `CLAUDE`, `CURSOR`, `GEMINI`, or `CUSTOM`.
- **Workspace Skill Auto-Discovery & Custom Config:** Automatically reads `.agents/skills/`, `.gemini/skills/`, `.claude/skills/`, and optional `tians-world.config.json` in any repository—no hardcoded personal skills.
- **Playable Office Character (`Tian`):** Walk freely through rooms and hallways using `WASD` or Arrow keys, and press `E` near any teammate or the coffee machine to inspect live status.
- **5 Departments, 7 Work Rooms + Breakroom:** Leadership Suite, Planning & Research, Senior Builders, App Builders, Systems & Security, Quality Checks, Live App Testing, and Coffee & Breakroom.
- **Office Themes & Layout Customization:** Switch between `Cozy Wood`, `Modern Studio`, and `Night Cyber` themes, place custom props (`plant`, `coffee-table`, `whiteboard`), toggle `Team Sync` handoff lines, and customize teammate outfits.
- **Auto-Reconnect & Audio Chimes:** WebSocket client reconnects automatically and plays optional Web Audio chimes when a teammate needs approval or finishes a task.

---

## Quick Start (Windows, macOS, Linux)

### Prerequisites

- **Node.js 20+** and **npm**

### 1. Clone, Install, and Build

Works identically on **Windows (PowerShell/CMD)**, **macOS**, and **Linux**:

```bash
git clone https://github.com/your-org/tians-world-agent.git
cd tians-world-agent
npm install
npm run build
npm run build:mcp
```

### 2. Run the Cross-Platform Plugin & MCP Setup

```bash
npm run setup:plugin
```

This single command:
1. Installs/updates the **Antigravity** plugin at `~/.gemini/config/plugins/tians-world-studio/` using your machine's actual local path (no hardcoded paths).
2. Prints ready-to-paste MCP config snippets for **Claude Code**, **Codex CLI**, and **Cursor**.

### 3. Start Standalone Web Studio (Optional, All OS)

If you want to open the studio in any browser (`http://localhost:4173`) or install it as a desktop PWA:

```bash
npm run start
```

For local development with hot-reload (`Vite` on `4173`, `Express + WS` on `4174`):

```bash
npm run dev
```

#### Optional: Always-On Background Service on Windows

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\install-builtin-service.ps1
```

#### Optional: Always-On Background Service on macOS / Linux

Use `pm2`, `tmux`, or a `systemd` user service pointing to `npm run start` inside your cloned directory:

```bash
# Example with pm2 (macOS / Linux / Windows)
pm2 start npm --name "tians-world-studio" -- run start
pm2 save
```

---

## Connect Any AI Tool (Antigravity, Codex, Claude, Cursor, Custom)

After running `npm run build:mcp` and `npm run setup:plugin`:

### Antigravity
Restart Antigravity once. **Tian's World Studio** appears under **Customizations -> Plugins -> Installed**, in the **Left Sidebar**, and in the **Side Pane (`+`)** menu.

### Codex CLI (`~/.codex/config.toml`)
Add the snippet printed by `npm run setup:plugin`:

```toml
[mcp_servers.tians-world-studio]
command = "node"
args = ["/absolute/path/to/tians-world-agent/dist-mcp/mcp-server.mjs"]
```

### Claude Code (`~/.claude.json` or project `.mcp.json`)

```json
{
  "mcpServers": {
    "tians-world-studio": {
      "command": "node",
      "args": ["/absolute/path/to/tians-world-agent/dist-mcp/mcp-server.mjs"]
    }
  }
}
```

### Cursor (`~/.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "tians-world-studio": {
      "command": "node",
      "args": ["/absolute/path/to/tians-world-agent/dist-mcp/mcp-server.mjs"]
    }
  }
}
```

### Custom Agents, Scripts, or CI/CD (`POST /api/heartbeat`)
Any script or custom agent can appear live in the studio with a single HTTP POST:

```bash
curl -X POST http://localhost:4173/api/heartbeat \
  -H "Content-Type: application/json" \
  -d '{
    "id": "ci-worker-1",
    "name": "Release Bot",
    "source": "custom",
    "project": "my-api",
    "tool": "vitest",
    "summary": "Running integration tests",
    "needsApproval": false
  }'
```

---

## Customizing & Sharing Skills (`tians-world.config.json`)

Every project can define and share its own custom skills without modifying `tians-world-agent`:

1. Copy [tians-world.config.example.json](tians-world.config.example.json) to `tians-world.config.json` in your repository root:

```json
{
  "studioName": "My Team Studio",
  "defaultProject": "my-app",
  "customSkills": [
    {
      "name": "api-contract-check",
      "description": "Verify OpenAPI/DTO parity between backend and frontend clients"
    },
    {
      "name": "release-checklist",
      "description": "Run typecheck, lint, unit tests, and migration safety checks before merge"
    }
  ]
}
```

2. Commit `tians-world.config.json` and your `.agents/skills/` (or `.gemini/skills/` / `.claude/skills/`) folder to your repo so teammates automatically get the same studio skill routing when they clone your project.

---

## Controls & Daily Usage

- **Move `Tian`:** `W A S D` or Arrow keys
- **Interact (`E`):** Stand near any teammate or the coffee machine and press `E`
- **Project Filter:** Filter teammates by repository (`All Projects` or specific project)
- **Team Sync (`ON/OFF`):** Toggle dashed collaboration lines across rooms
- **Customize Office:** Place plants, coffee tables, or whiteboards directly on the office map (saved in `localStorage`)
- **Full Team (`ON/OFF`):** Toggle between showing all 28 studio specialists + live sessions or live sessions only

---

## API & MCP Reference

### HTTP & WebSocket Endpoints (Standalone Mode)

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Health check returning `{ ok, name, port }` |
| `/api/state` | `GET` | Current `WorldSnapshot` (`agents`, `chat`, `projects`, `discoveredSkills`, `demoMode`, `serverTime`, `buildId`) |
| `/api/demo-mode` | `POST` | Toggle Full Team mode with JSON body `{ "enabled": true \| false }` |
| `/api/heartbeat` | `POST` | Register/update any custom or external agent `{ id, name, source?, project?, tool?, summary?, needsApproval? }` |
| `/api/heartbeat/:id` | `DELETE` | Remove a heartbeat agent from the studio |
| `/ws` | `WS` | Live WebSocket stream pushing snapshots every 2 seconds |

### MCP Tools & Resources (Plugin Mode)

| Name | Kind | Description |
| :--- | :--- | :--- |
| `ui://tians-world/studio.html` | Resource | Single-file HTML/JS/CSS MCP App bundle (`text/html;profile=mcp-app`) |
| `open_studio` | Tool | Opens the studio UI in Antigravity's `aux_pane` and `global` sidebar |
| `get_studio_state` | Tool | Returns current `WorldSnapshot` in `structuredContent` |
| `set_demo_mode` | Tool | Toggles Full Team mode (`{ enabled: boolean }`) from the MCP App UI |
| `report_agent_status` | Tool | Reports live status from any MCP-capable agent (`antigravity`, `codex`, `claude`, `cursor`, `gemini`, `custom`) |

### Environment Variables

- `TIANS_WORLD_PORT` — Override server port (defaults to `4173` in `--prod` / `NODE_ENV=production`, or `4174` in dev).
- `TIANS_WORLD_WORKSPACE` — Override workspace root scanned for `.agents/skills` and `tians-world.config.json`.
- `TIANS_WORLD_CONFIG` — Explicit path to a custom `tians-world.config.json`.

---

## Scripts & Verification

```bash
npm run typecheck     # Run strict TypeScript typecheck (tsc --noEmit)
npm test              # Run Vitest unit tests
npm run build         # Build standalone production frontend (dist/)
npm run build:mcp     # Build single-file MCP App UI + bundled mcp-server.mjs (dist-mcp/)
npm run setup:plugin  # Install/update Antigravity plugin + print Codex/Claude/Cursor configs
npm run start         # Start production single-port server on port 4173
npm run dev           # Start concurrent dev server (4174) + Vite (4173)
```

---

## Troubleshooting

- **Studio shows "Waiting for live sessions" instead of my agent:** Ensure your tool's session directory exists (`~/.gemini/antigravity/brain`, `~/.claude/projects`, `~/.codex/sessions`, or `~/.cursor/projects`) or send a heartbeat via `POST /api/heartbeat` or MCP `report_agent_status`.
- **Antigravity plugin not showing after `npm run setup:plugin`:** Restart Antigravity once after running `npm run build:mcp && npm run setup:plugin`.
- **Port `4173` already in use:** Set `TIANS_WORLD_PORT=4180 npm run start` (or `$env:TIANS_WORLD_PORT=4180; npm run start` in PowerShell).
