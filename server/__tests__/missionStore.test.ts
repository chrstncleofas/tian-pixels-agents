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
  it('creates missions, records department handoffs, handles approval, and deletes cleanly', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tians-world-missions-'));
    const filePath = path.join(tmpDir, 'missions.json');
    try {
      const created = createMission(
        { prompt: 'Build invoice PDF export', project: 'billing-app' },
        filePath,
      );
      expect(created.stage).toBe('intake');
      expect(created.project).toBe('billing-app');
      expect(created.handoffs).toHaveLength(1);

      const planned = addMissionHandoff(
        created.id,
        {
          fromDepartment: 'Product & BA',
          toDepartment: 'Client',
          note: 'Scoped PDF layout & API endpoint. Ready for approval.',
          stage: 'awaiting-approval',
        },
        filePath,
      );
      expect(planned?.stage).toBe('awaiting-approval');
      expect(planned?.handoffs).toHaveLength(2);

      const approved = respondToMissionApproval(created.id, 'approve', undefined, filePath);
      expect(approved?.approvalStatus).toBe('approved');
      expect(approved?.stage).toBe('building');

      const qaDone = addMissionHandoff(
        created.id,
        {
          fromDepartment: 'QA & Testing',
          toDepartment: 'Client',
          note: 'All tests passed!',
          stage: 'done',
          deliverables: ['GET /api/invoices/:id/pdf'],
        },
        filePath,
      );
      expect(qaDone?.stage).toBe('done');
      expect(qaDone?.deliverables).toContain('GET /api/invoices/:id/pdf');

      expect(listMissions(filePath)).toHaveLength(1);
      expect(deleteMission(created.id, filePath)).toBe(true);
      expect(listMissions(filePath)).toHaveLength(0);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
