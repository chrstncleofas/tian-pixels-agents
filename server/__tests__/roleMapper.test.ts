import { describe, expect, it } from 'vitest';
import { inferRoleFromContext } from '../roleMapper.ts';

describe('inferRoleFromContext', () => {
  it('routes plan-first / CTO prompts to Town Hall', () => {
    const res = inferRoleFromContext('Chief Architect', 'sanfabian-plan-first', 'proposal.md');
    expect(res.role).toBe('CTO');
    expect(res.zone).toBe('town-hall');
    expect(res.department).toBe('Executive & Architecture');
  });

  it('routes apply_edits to Senior Software Engineer at The Forge', () => {
    const res = inferRoleFromContext('backend-worker', 'apply_edits', 'prisma schema');
    expect(res.role).toBe('Senior Software Engineer');
    expect(res.zone).toBe('forge');
  });

  it('routes UI edits to Junior Software Engineer at Dev Desks', () => {
    const res = inferRoleFromContext('ui-worker', 'edit_file', 'tailwind css');
    expect(res.role).toBe('Junior Software Engineer');
    expect(res.zone).toBe('dev-desks');
  });

  it('routes browser QA to Watchtower', () => {
    const res = inferRoleFromContext('browser', 'browser', 'localhost:3000');
    expect(res.role).toBe('QA / Verifier');
    expect(res.zone).toBe('watchtower');
  });

  it('routes graphify/route.py research to BA / Systems Analyst at Mage Tower', () => {
    const res = inferRoleFromContext('researcher', 'read_file', 'graphify query');
    expect(res.role).toBe('BA / Systems Analyst');
    expect(res.zone).toBe('mage-tower');
  });

  it('routes git/prisma/deploy to IT / DevOps at Server Room', () => {
    const res = inferRoleFromContext('ops', 'run_command', 'prisma migration');
    expect(res.role).toBe('IT / DevOps');
    expect(res.zone).toBe('server-room');
  });
});
