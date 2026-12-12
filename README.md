<p align="center">
  <img src="public/icon.svg" alt="Tian's World Studio Icon" width="72" height="72" />
</p>

# Tian's World Studio (Tian's World Agent)

Created by **Christian Cleofas (Tian)** — built for developers worldwide.

An interactive pixel-art digital IT studio, playable office simulator, and **universal multi-agent command center** for **Antigravity, Codex CLI, Claude Code, Claude Desktop, Cursor, Windsurf, VS Code Copilot, Cline / Roo Code, Gemini CLI, OpenCode, and custom AI agents**.

Watch your Leadership, Planning & Research, UI/UX, Engineering, Systems & Security, and QA teams collaborate in real time across any project—either inside your AI IDE/CLI as an **MCP Server / MCP App** or as a **standalone cross-platform web studio** (`http://localhost:4173`).

## Preview

### Studio Command Center & Collapsible Department Bar
![Tian's World Studio Overview](docs/images/studio-overview.png)

### Live Inspector, Style Customizer & Activity Feed
![Tian's World Studio Inspector and Activity](docs/images/studio-inspector.jpg)

---

## Table of Contents

1. [Why This Exists & Supported AI Tools](#why-this-exists--supported-ai-tools)
2. [Key Features](#key-features)
3. [Quick Start (Windows, macOS, Linux)](#quick-start-windows-macos-linux)
4. [Add to Any AI Coding Tool (MCP & Plugin Guides)](#add-to-any-ai-coding-tool-mcp--plugin-guides)
   - [Antigravity (Plugin + MCP App)](#1-antigravity-plugin--mcp-app)
   - [Codex CLI](#2-codex-cli)
   - [Claude Code](#3-claude-code)
   - [Claude Desktop](#4-claude-desktop)
   - [Cursor](#5-cursor)
   - [Windsurf](#6-windsurf)
   - [VS Code (GitHub Copilot MCP)](#7-vs-code-github-copilot-mcp)
   - [Cline / Roo Code](#8-cline--roo-code)
   - [Gemini CLI](#9-gemini-cli)
   - [OpenCode / Any Other MCP Client](#10-opencode--any-other-mcp-client)
   - [Non-MCP Agents, Scripts & CI/CD (HTTP Heartbeat)](#11-non-mcp-agents-scripts--cicd-http-heartbeat)
5. [Customizing & Sharing Skills (`tians-world.config.json`)](#customizing--sharing-skills-tians-worldconfigjson)
6. [Controls & Daily Usage](#controls--daily-usage)
7. [API & MCP Reference](#api--mcp-reference)
8. [Scripts & Verification](#scripts--verification)
9. [Troubleshooting](#troubleshooting)

---

## Why This Exists & Supported AI Tools

When multiple AI agents or subagents run across repositories, terminal logs alone make it hard to see who is planning, who is waiting for your approval, which project they are editing, and who is running tests.

**Tian's World Studio** turns live agent activity into a visual, game-like office across **Windows, macOS, and Linux**—with **zero hardcoded personal skills or user paths**:

| AI Coding Tool | Automatic Log Watcher | MCP / Plugin Integration |
| :--- | :--- | :--- |
| **Antigravity** | `~/.gemini/antigravity/brain` | Native Plugin + MCP App (`ui://tians-world/studio.html`) |
| **Codex CLI** | `~/.codex/sessions` | `report_agent_status` + `get_studio_state` via `~/.codex/config.toml` |
| **Claude Code** | `~/.claude/projects` | `report_agent_status` + `get_studio_state` via `claude mcp add` / `.mcp.json` |
| **Claude Desktop** | — (use MCP tool) | `claude_desktop_config.json` |
| **Cursor** | `~/.cursor/projects/*/agent-transcripts` | `~/.cursor/mcp.json` or `.cursor/mcp.json` |
| **Windsurf** | — (use MCP tool) | `~/.codeium/windsurf/mcp_config.json` |
| **VS Code (Copilot)** | — (use MCP tool) | `.vscode/mcp.json` or User `mcp.json` |
| **Cline / Roo Code** | — (use MCP tool) | `cline_mcp_settings.json` |
| **Gemini CLI** | — (use MCP tool) | `~/.gemini/settings.json` |
| **Custom / CI / Scripts** | — | `POST http://localhost:4173/api/heartbeat` |

---

## Key Features

- **Multi-Project Auto-Detection & Filter:** Automatically detects which repository/workspace each agent is working in and lets you filter the office by project (`All Projects` or per-repo).
- **Vibe Mode & Safety Coach (Beginner-Friendly):** Translates technical tool names into plain English (`Vibe Mode: ON`), shows a **Traffic Light App Health Meter** (`Bugs Check`, `Mobile QA`, `Secrets`, `Saved Checkpoint`), and offers **1-Click Copy Next Prompts** (*"What to Ask Next?"*) so even non-experienced builders stay safe.
- **Universal Source Badges:** Instantly see whether a teammate is running on `AGY`, `CODEX`, `CLAUDE`, `CURSOR`, `GEMINI`, or `CUSTOM`.
- **Workspace Skill Auto-Discovery & Custom Config:** Automatically reads `.agents/skills/`, `.gemini/skills/`, `.claude/skills/`, and optional `tians-world.config.json` in any repository—every developer and team can customize and share their own skills.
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

This generates:
- `dist/` — Standalone web studio & PWA
- `dist-mcp/mcp-server.mjs` — Single-file stdio MCP server + bundled MCP App UI (`dist-mcp/index.html`)

### 2. Run the Cross-Platform Plugin & MCP Setup

```bash
npm run setup:plugin
```

This command automatically:
1. Installs/updates the **Antigravity** plugin at `~/.gemini/config/plugins/tians-world-studio/` using your machine's actual local path.
2. Prints the exact absolute path to `dist-mcp/mcp-server.mjs` and ready-to-paste configs for **Claude Code**, **Codex CLI**, and **Cursor**.

### 3. Start Standalone Web Studio (Optional, All OS)

If you want to open the studio in any browser (`http://localhost:4173`) or install it as a desktop PWA:

```bash
npm run start
# or via the built-in CLI bin:
npx tians-world-studio start
```

For local development with hot-reload (`Vite` on `4173`, `Express + WS` on `4174`):

```bash
npm run dev
```

#### Always-On Background Service (Optional)

- **Windows (Task Scheduler):**
  ```powershell
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\install-builtin-service.ps1
  ```
- **macOS / Linux (`pm2`):**
  ```bash
  pm2 start npm --name "tians-world-studio" -- run start
  pm2 save
  ```

---

## Add to Any AI Coding Tool (MCP & Plugin Guides)

Replace `/ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs` below with the path on your machine (printed when you run `npm run setup:plugin`).
On Windows JSON files, escape backslashes (`C:\\Users\\you\\...`) or use forward slashes (`C:/Users/you/...`).

### 1. Antigravity (Plugin + MCP App)

Run `npm run build:mcp && npm run setup:plugin` and restart Antigravity once.
**Tian's World Studio** appears under **Customizations -> Plugins -> Installed**, in the **Left Sidebar**, and in the **Side Pane (`+`)** menu.

Manual config location (if needed):
- **Windows:** `%USERPROFILE%\.gemini\config\plugins\tians-world-studio\mcp_config.json`
- **macOS / Linux:** `~/.gemini/config/plugins/tians-world-studio/mcp_config.json`

### 2. Codex CLI

Add to `~/.codex/config.toml` (`%USERPROFILE%\.codex\config.toml` on Windows):

```toml
[mcp_servers.tians-world-studio]
command = "node"
args = ["/ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs"]
```

Or via CLI:
```bash
codex mcp add tians-world-studio -- node /ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs
```

### 3. Claude Code

Add via the `claude` CLI:

```bash
claude mcp add tians-world-studio -- node /ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs
```

Or add to your user `~/.claude.json` or project-level `.mcp.json`:

```json
{
  "mcpServers": {
    "tians-world-studio": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs"]
    }
  }
}
```

### 4. Claude Desktop

Edit `claude_desktop_config.json`:
- **Windows:** `%APPDATA%\Claude\claude_desktop_config.json`
- **macOS:** `~/Library/Application Support/Claude/claude_desktop_config.json`
- **Linux:** `~/.config/Claude/claude_desktop_config.json`

```json
{
  "mcpServers": {
    "tians-world-studio": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs"]
    }
  }
}
```

### 5. Cursor

Add to your global Cursor MCP config (`~/.cursor/mcp.json` or `%USERPROFILE%\.cursor\mcp.json`) or per-project `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "tians-world-studio": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs"]
    }
  }
}
```

Then enable it under **Cursor Settings -> MCP**.

### 6. Windsurf

Add to `~/.codeium/windsurf/mcp_config.json` (`%USERPROFILE%\.codeium\windsurf\mcp_config.json` on Windows):

```json
{
  "mcpServers": {
    "tians-world-studio": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs"]
    }
  }
}
```

### 7. VS Code (GitHub Copilot MCP)

Add `.vscode/mcp.json` in your workspace (or your user `mcp.json` via **Command Palette -> MCP: Open User Configuration**):

```json
{
  "servers": {
    "tians-world-studio": {
      "type": "stdio",
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs"]
    }
  }
}
```

### 8. Cline / Roo Code

In VS Code, open **Cline / Roo Code -> MCP Servers -> Configure MCP Servers** (`cline_mcp_settings.json`) and add:

```json
{
  "mcpServers": {
    "tians-world-studio": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs"]
    }
  }
}
```

### 9. Gemini CLI

Add to `~/.gemini/settings.json` (`%USERPROFILE%\.gemini\settings.json` on Windows):

```json
{
  "mcpServers": {
    "tians-world-studio": {
      "command": "node",
      "args": ["/ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs"]
    }
  }
}
```

### 10. OpenCode / Any Other MCP Client

Any MCP-compatible client (OpenCode, Zed, Continue, custom LangGraph/ADK agent) can connect over **stdio** using:
- **Command:** `node`
- **Args:** `["/ABSOLUTE/PATH/TO/tians-world-agent/dist-mcp/mcp-server.mjs"]`

Once connected, agents can call `report_agent_status` to show their live status in the studio, or `get_studio_state` to inspect active teammates.

### 11. Non-MCP Agents, Scripts & CI/CD (HTTP Heartbeat)

If your tool or script does not use MCP, start the standalone server (`npm run start`) and send an HTTP POST to `/api/heartbeat`:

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

This platform is built so **any developer or team can customize and share their own skills**—not tied to any single project:

1. **Auto-Discovery:** Tian's World Studio automatically scans `.agents/skills/*/SKILL.md`, `.gemini/skills/*/SKILL.md`, and `.claude/skills/*/SKILL.md` in your active workspace.
2. **Shareable Team Config:** Copy [tians-world.config.example.json](tians-world.config.example.json) to `tians-world.config.json` in your repository root:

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

3. **Share with Your Team or Community:** Commit `tians-world.config.json` and your `.agents/skills/` (or `.claude/skills/`) folder to GitHub. Anyone who clones your repo immediately gets your custom studio skills and department routing.

4. **One-Command Repo Init:** Inside any project directory, run:
```bash
npx tians-world-studio init
```
This creates `tians-world.config.json` and `.tians-world/COMPANY_WORKFLOW.md` so any AI chat box (Antigravity, Claude Code, Codex, Cursor) knows how to run synced department handoffs.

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
| `/api/missions` | `GET` / `POST` | List or submit client requests into the company department pipeline |
| `/api/missions/:id/handoff` | `POST` | Record a department-to-department handoff and advance mission stage |
| `/api/missions/:id/approval` | `POST` | Approve or request changes (`{ decision: "approve" \| "request-changes" }`) |
| `/ws` | `WS` | Live WebSocket stream pushing snapshots every 2 seconds |

### MCP Tools & Resources (Plugin Mode)

| Name | Kind | Description |
| :--- | :--- | :--- |
| `ui://tians-world/studio.html` | Resource | Single-file HTML/JS/CSS MCP App bundle (`text/html;profile=mcp-app`) |
| `open_studio` | Tool | Opens the studio UI in Antigravity's `aux_pane` and `global` sidebar |
| `get_studio_state` | Tool | Returns current `WorldSnapshot` in `structuredContent` |
| `set_demo_mode` | Tool | Toggles Full Team mode (`{ enabled: boolean }`) from the MCP App UI |
| `report_agent_status` | Tool | Reports live status from any MCP-capable agent (`antigravity`, `codex`, `claude`, `cursor`, `gemini`, `custom`) |
| `create_mission` | Tool | Submit a client need/request into the company pipeline |
| `get_missions` | Tool | List active client missions and department handoffs |
| `handoff_department_task` | Tool | Post a department handoff note and advance mission stage |
| `approve_mission` | Tool | Approve or request changes on an active mission |
| `company_workflow` | Prompt | Ready-to-use MCP prompt to run a client request through all departments in sync |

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

- **Studio shows "Waiting for live sessions" instead of my agent:** Ensure your tool's session directory exists (`~/.gemini/antigravity/brain`, `~/.claude/projects`, `~/.codex/sessions`, or `~/.cursor/projects`) or have your agent call the MCP `report_agent_status` tool / `POST /api/heartbeat`.
- **Antigravity plugin not showing after `npm run setup:plugin`:** Restart Antigravity once after running `npm run build:mcp && npm run setup:plugin`.
- **MCP server fails to start in Claude/Cursor/VS Code:** Make sure you ran `npm run build:mcp` first so `dist-mcp/mcp-server.mjs` exists, and verify `node -v` is Node 20+.
- **Port `4173` already in use:** Set `TIANS_WORLD_PORT=4180 npm run start` (or `$env:TIANS_WORLD_PORT=4180; npm run start` in PowerShell).
