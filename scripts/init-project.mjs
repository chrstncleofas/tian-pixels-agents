import fs from 'node:fs';
import path from 'node:path';

export function initProjectFiles(targetDir = process.cwd()) {
  const projectName = path.basename(targetDir) || 'my-app';
  const configPath = path.join(targetDir, 'tians-world.config.json');
  const workflowDir = path.join(targetDir, '.tians-world');
  const workflowPath = path.join(workflowDir, 'COMPANY_WORKFLOW.md');

  let createdConfig = false;
  let createdWorkflow = false;

  if (!fs.existsSync(configPath)) {
    const config = {
      studioName: `${projectName} Studio`,
      defaultProject: projectName,
      stack: [],
      commands: {
        typecheck: 'npm run typecheck',
        lint: 'npm run lint',
        test: 'npm test',
        build: 'npm run build',
      },
      approvalRules: {
        requirePlanApproval: true,
        requireQaGateBeforeDone: true,
      },
      customSkills: [
        {
          name: 'quality-gate',
          description: 'Run typecheck, lint, and tests before finishing any task',
        },
      ],
    };
    fs.writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf-8');
    createdConfig = true;
  }

  fs.mkdirSync(workflowDir, { recursive: true });
  if (!fs.existsSync(workflowPath)) {
    const workflowDoc = `# Tian's World Studio — Synced Tech Company Workflow

Whenever the user describes a feature, bug, or client need in chat:
1. Call \`create_mission\` (via \`tians-world-studio\` MCP) so the Studio tracks the request.
2. **Product & BA:** Inspect the codebase first, check edge cases, and call \`handoff_department_task\` (\`stage: "awaiting-approval"\`).
3. **Engineering & UI/UX:** After approval, implement cleanly (\`stage: "building"\`) and update \`report_agent_status\`.
4. **Security & QA:** Run typecheck, lint, and tests (\`stage: "qa"\`), then close with \`stage: "done"\` and a plain-English summary.
`;
    fs.writeFileSync(workflowPath, workflowDoc, 'utf-8');
    createdWorkflow = true;
  }

  return { createdConfig, createdWorkflow, projectName };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]).endsWith('init-project.mjs');
if (isMain) {
  const res = initProjectFiles(process.cwd());
  console.log(`Initialized Tian's World Studio files for "${res.projectName}":`);
  console.log(`- tians-world.config.json: ${res.createdConfig ? 'created' : 'already exists (kept)'}`);
  console.log(`- .tians-world/COMPANY_WORKFLOW.md: ${res.createdWorkflow ? 'created' : 'already exists (kept)'}`);
  console.log('\nTip: Reference .tians-world/COMPANY_WORKFLOW.md in your AGENTS.md, CLAUDE.md, or .cursorrules!');
}
