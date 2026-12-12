import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(SCRIPT_DIR, '..');
const DIST_MCP_SERVER = path.join(REPO_ROOT, 'dist-mcp', 'mcp-server.mjs');
const PLUGIN_SRC = path.join(REPO_ROOT, 'plugin');
const ICON_SRC = path.join(REPO_ROOT, 'public', 'icon.svg');

const TARGET_DIR = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'tians-world-studio');

if (!fs.existsSync(DIST_MCP_SERVER)) {
  console.error('Missing dist-mcp/mcp-server.mjs. Run "npm run build:mcp" first.');
  process.exit(1);
}

fs.mkdirSync(path.join(TARGET_DIR, 'assets'), { recursive: true });
fs.mkdirSync(path.join(TARGET_DIR, 'skills', 'tians-world-studio'), { recursive: true });

fs.copyFileSync(path.join(PLUGIN_SRC, 'plugin.json'), path.join(TARGET_DIR, 'plugin.json'));
fs.copyFileSync(
  path.join(PLUGIN_SRC, 'skills', 'tians-world-studio', 'SKILL.md'),
  path.join(TARGET_DIR, 'skills', 'tians-world-studio', 'SKILL.md'),
);
if (fs.existsSync(ICON_SRC)) {
  fs.copyFileSync(ICON_SRC, path.join(TARGET_DIR, 'assets', 'logo.svg'));
}

const mcpConfig = {
  mcpServers: {
    'tians-world-studio': {
      command: 'node',
      args: [DIST_MCP_SERVER],
    },
  },
};

fs.writeFileSync(
  path.join(TARGET_DIR, 'mcp_config.json'),
  `${JSON.stringify(mcpConfig, null, 2)}\n`,
  'utf-8',
);

const normalizedMcpPath = DIST_MCP_SERVER.replace(/\\/g, '/');
console.log(`Installed/updated Antigravity plugin at: ${TARGET_DIR}`);
console.log('\n--- For Claude Code (~/.claude.json or .mcp.json) ---');
console.log(JSON.stringify(mcpConfig, null, 2));
console.log('\n--- For Codex CLI (~/.codex/config.toml) ---');
console.log(`[mcp_servers.tians-world-studio]\ncommand = "node"\nargs = ["${normalizedMcpPath}"]`);
console.log('\n--- For Cursor (~/.cursor/mcp.json) ---');
console.log(JSON.stringify(mcpConfig, null, 2));
