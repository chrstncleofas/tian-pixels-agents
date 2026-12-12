---
name: tians-world-studio
description: Universal Tech Company Auto-Orchestrator for Tian's World Studio. Works on ANY project/repo across Antigravity, Codex CLI, Claude Code, Cursor, and custom agents. Automatically turns client chat requests into synced Product & BA discovery, Architecture, Engineering, Security, and QA execution with tangible deliverables and Hard QA Gates.
---

# Tian's World Studio — Universal Tech Company Auto-Orchestrator

When the user brings a client problem, feature request, or bug in chat on **any repository**, operate as a coordinated tech company synced live with **Tian's World Studio** (`open_studio`, `get_studio_state`, `report_agent_status`, `create_mission`, `get_missions`, `handoff_department_task`, `approve_mission`).

## 1. Auto-Orchestration Protocol (Chat -> Synced Departments)
1. **Mission Intake:** Immediately call `create_mission` with `prompt`, detected `project`, `triage` (`category`: `feature|bug|ux|ops`, `priority`: `P0|P1|P2`, `effort`: `S|M|L`), and initial `acceptanceCriteria`.
2. **Spawn & Report Live Status:** When delegating to subagents or swarm workers, have each department update `report_agent_status` (`source`, `project`, `tool`, `summary`, `needsApproval`) so they appear live in their Studio room.
3. **Pass Tangible Artifacts (`artifacts[]`):** Every department handoff via `handoff_department_task` must attach concrete `artifacts` (`{ department, title, summary, pathOrUrl }`) rather than vague status text.
4. **Hard QA Gate:** Never mark a mission `done` (or move from `qa` to `awaiting-approval`) without `qaVerified: true` backed by real passing checks.

## 2. Built-in Universal Department Playbooks (Zero-Config Fallback)
First check `tians-world.config.json` (`stack`, `commands`, `customSkills`) and workspace skills (`.agents/skills/`, `.gemini/skills/`, `.claude/skills/`). If a repo has no custom skills, apply these universal playbooks:

| Department (Room) | Universal Playbook | Required Deliverable (`artifacts[]`) |
| :--- | :--- | :--- |
| **Product & BA** (`Planning & Research`) | Triage bug vs feature vs UX vs ops; write Given/When/Then `acceptanceCriteria` + Out-of-Scope; ask 2–3 clarifying questions if ambiguous (`stage: "awaiting-approval"`). | Client Brief & Acceptance Criteria |
| **Leadership & Architect** (`Leadership Suite`) | Inspect callers, schemas, and API boundaries; produce concise Technical Design & task breakdown. | Technical Design / Implementation Plan |
| **UI/UX & Design** (`App Builders`) | Define desktop + mobile (`320px–1280px`) states, loading/empty/error states, and plain-language copy. | UI/UX Layout & State Spec |
| **Engineering** (`Senior Builders`) | Implement minimal, well-typed code changes reusing existing helpers; add/update unit tests (`stage: "building"`). | Changed Files & Unit Tests |
| **Systems & Security** (`Systems & Security`) | Verify server-side auth/RBAC, input validation, backward-compatible DB migrations, and zero leaked secrets. | Security & Migration Sign-Off |
| **QA & Testing** (`Quality Checks` / `Live App Testing`) | Run `tians-world.config.json` `commands` (or repo `typecheck`, `lint`, `test`, `build`) + live browser/UI check (`stage: "qa"` -> `qaVerified: true`). | Verification Report (exact command results) |
| **Release Gatekeeper** (`Leadership Suite`) | Summarize what changed, why, test evidence, and follow-up items in plain English (`stage: "done"`, `releaseSummary`). | Client-Ready Release Summary |
