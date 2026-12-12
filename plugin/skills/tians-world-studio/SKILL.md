---
name: tians-world-studio
description: Open or inspect Tian's World Studio pixel office, and route project work dynamically across studio departments using your workspace's own skills and tians-world.config.json. Works across Antigravity, Codex CLI, Claude Code, Cursor, and custom agents.
---

# Tian's World Studio — Universal Department Execution

Use the `tians-world-studio` MCP tools (`open_studio`, `get_studio_state`, `report_agent_status`) to display and sync live multi-agent work across any codebase.

## Dynamic Skill & Pack Discovery
Before dispatching work, discover the current project's own skills and conventions instead of assuming fixed workflows:
1. Check `tians-world.config.json` in the workspace root (if present) for `customSkills` and `defaultProject`.
2. Scan `.agents/skills/*/SKILL.md`, `.gemini/skills/*/SKILL.md`, and `.claude/skills/*/SKILL.md` in the active workspace.
3. Map discovered skills and project scripts (`package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`) to the 6 studio departments:

| Studio Department | Room | Typical Responsibilities |
| :--- | :--- | :--- |
| **Leadership** | Leadership Suite | Architecture specs, OpenSpec/design docs, task decomposition, release readiness |
| **Product & BA** | Planning & Research | Codebase search, dependency mapping, API contract parity, docs lookup |
| **UI/UX & Design** | App Builders | Component design, responsive layouts, accessibility, clear user-facing copy |
| **Engineering** | Senior Builders | Backend APIs, database models, frontend state, integrations, background jobs |
| **Systems & Security** | Systems & Security | Auth/RBAC boundaries, backward-compatible migrations, secret scans, CI/CD |
| **QA & Testing** | Quality Checks / Live App Testing | Typecheck, lint, unit/integration tests, browser & viewport verification |

## Reporting Live Status & Company Mission Handoffs
- Any MCP-capable agent (Antigravity, Codex, Claude Code, Cursor, or custom script) can call `report_agent_status` (or `POST http://localhost:4173/api/heartbeat`) with `{ id, name, source, project, tool, summary, needsApproval }` so all teammates appear live in the same studio.
- Check `get_missions` for client requests submitted through the Studio Chat Box, and use `handoff_department_task` (`intake` -> `planning` -> `awaiting-approval` -> `building` -> `qa` -> `done`) to keep Product & BA, Engineering, Security, and QA synchronized.
