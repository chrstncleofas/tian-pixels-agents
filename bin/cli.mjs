#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const CLI_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(CLI_DIR, '..');
const cmd = process.argv[2] || 'start';

if (cmd === 'help' || cmd === '--help' || cmd === '-h') {
  console.log(`Tian's World Studio CLI

Usage:
  tians-world-studio start   Start the standalone web studio (http://localhost:4173)
  tians-world-studio setup   Install/update Antigravity plugin & print Codex/Claude/Cursor configs
  tians-world-studio init    Create tians-world.config.json & .tians-world/COMPANY_WORKFLOW.md in current repo
  tians-world-studio mcp     Start the stdio MCP server
`);
  process.exit(0);
}

if (cmd === 'setup') {
  await import(pathToFileURL(path.join(REPO_ROOT, 'scripts', 'setup-plugin.mjs')).href);
} else if (cmd === 'init') {
  await import(pathToFileURL(path.join(REPO_ROOT, 'scripts', 'init-project.mjs')).href);
} else if (cmd === 'mcp') {
  const mcpEntry = path.join(REPO_ROOT, 'dist-mcp', 'mcp-server.mjs');
  if (!fs.existsSync(mcpEntry)) {
    console.error('Missing dist-mcp/mcp-server.mjs. Run "npm run build:mcp" first.');
    process.exit(1);
  }
  await import(pathToFileURL(mcpEntry).href);
} else {
  const serverEntry = path.join(REPO_ROOT, 'dist', 'server.mjs');
  if (!fs.existsSync(serverEntry)) {
    console.error('Missing dist/server.mjs. Run "npm run build" first.');
    process.exit(1);
  }
  if (!process.argv.includes('--prod')) {
    process.argv.push('--prod');
  }
  await import(pathToFileURL(serverEntry).href);
}
