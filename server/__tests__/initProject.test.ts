import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

describe('init-project CLI', () => {
  it('creates tians-world.config.json and .tians-world/COMPANY_WORKFLOW.md idempotently', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tians-world-init-'));
    const scriptPath = path.resolve(process.cwd(), 'scripts', 'init-project.mjs');
    try {
      const out1 = execFileSync('node', [scriptPath], { cwd: tmpDir, encoding: 'utf-8' });
      expect(out1).toContain('tians-world.config.json: created');
      expect(out1).toContain('COMPANY_WORKFLOW.md: created');
      expect(fs.existsSync(path.join(tmpDir, 'tians-world.config.json'))).toBe(true);
      expect(fs.existsSync(path.join(tmpDir, '.tians-world', 'COMPANY_WORKFLOW.md'))).toBe(true);

      const out2 = execFileSync('node', [scriptPath], { cwd: tmpDir, encoding: 'utf-8' });
      expect(out2).toContain('already exists (kept)');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
