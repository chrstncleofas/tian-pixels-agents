import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  addMissionHandoff,
  createMission,
  deleteMission,
  listMissions,
  respondToMissionApproval,
} from '../missionStore.ts';

describe('missionStore', () => {
  it('creates missions with triage/acceptanceCriteria, records artifacts, enforces Hard QA Gate, and deletes cleanly', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tians-world-missions-'));
    const filePath = path.join(tmpDir, 'missions.json');
    try {
      const created = createMission(
        {
          prompt: 'Build invoice PDF export',
          project: 'billing-app',
          triage: { category: 'feature', priority: 'P1', effort: 'M' },
          acceptanceCriteria: ['Given an invoice, when exported, then valid PDF downloads'],
        },
        filePath,
      );
      expect(created.stage).toBe('intake');
      expect(created.project).toBe('billing-app');
      expect(created.triage?.priority).toBe('P1');
      expect(created.acceptanceCriteria).toHaveLength(1);
      expect(created.qaVerified).toBe(false);

      const planned = addMissionHandoff(
        created.id,
        {
          fromDepartment: 'Product & BA',
          toDepartment: 'Client',
          note: 'Scoped PDF layout & API endpoint. Ready for approval.',
          stage: 'awaiting-approval',
          artifacts: [
            {
              title: 'Client Brief & AC',
              summary: 'Defined PDF layout and Given/When/Then criteria',
            },
          ],
        },
        filePath,
      );
      expect(planned?.stage).toBe('awaiting-approval');
      expect(planned?.artifacts).toHaveLength(1);

      const approved = respondToMissionApproval(created.id, 'approve', undefined, filePath);
      expect(approved?.approvalStatus).toBe('approved');
      expect(approved?.stage).toBe('building');

      // Hard QA Gate: cannot jump to done without qaVerified: true
      expect(() =>
        addMissionHandoff(
          created.id,
          {
            fromDepartment: 'Engineering',
            toDepartment: 'Client',
            note: 'Skipping QA',
            stage: 'done',
          },
          filePath,
        ),
      ).toThrow(/Hard QA Gate/i);

      const qaDone = addMissionHandoff(
        created.id,
        {
          fromDepartment: 'QA & Testing',
          toDepartment: 'Client',
          note: 'All tests passed!',
          stage: 'done',
          qaVerified: true,
          releaseSummary: 'Added PDF export endpoint and verified with unit + browser tests.',
          artifacts: [
            {
              title: 'QA Verification Report',
              summary: 'typecheck, lint, and vitest passed (14/14)',
              pathOrUrl: 'server/__tests__/missionStore.test.ts',
            },
          ],
          deliverables: ['GET /api/invoices/:id/pdf'],
        },
        filePath,
      );
      expect(qaDone?.stage).toBe('done');
      expect(qaDone?.qaVerified).toBe(true);
      expect(qaDone?.artifacts).toHaveLength(2);
      expect(qaDone?.releaseSummary).toContain('PDF export');
      expect(qaDone?.deliverables).toContain('GET /api/invoices/:id/pdf');

      expect(listMissions(filePath)).toHaveLength(1);
      expect(deleteMission(created.id, filePath)).toBe(true);
      expect(listMissions(filePath)).toHaveLength(0);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
