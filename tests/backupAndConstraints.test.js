import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildBackupPayload, validateBackupPayload } from '../src/utils/backupHelpers.js';

describe('backupHelpers & strict no-delete invariants', () => {
  it('builds and validates a complete backup payload', () => {
    const payload = buildBackupPayload({
      schedules: [{ id: 's1', schedule_date: '2026-12-17', review_completed: false }],
      tasks: [
        {
          id: 't1',
          schedule_id: 's1',
          title: 'Write tests',
          description: 'Cover helpers',
          status: 'COMPLETED',
          position: 0,
        },
      ],
      settings: [{ id: 'st1', setting_key: 'theme', setting_value: { mode: 'dark' } }],
    });

    const validation = validateBackupPayload(payload);
    expect(validation.valid).toBe(true);
    expect(validation.errors).toEqual([]);
    expect(validation.normalized.schedules).toHaveLength(1);
    expect(validation.normalized.tasks).toHaveLength(1);
    expect(validation.normalized.settings).toHaveLength(1);
  });

  it('rejects invalid statuses, duplicate schedule dates, and blank task titles', () => {
    const bad = {
      data: {
        schedules: [
          { id: 's1', schedule_date: '2026-12-17' },
          { id: 's2', schedule_date: '2026-12-17' },
        ],
        tasks: [
          { schedule_id: 's1', title: '   ', status: 'PENDING' },
          { schedule_id: 's1', title: 'Valid name', status: 'DELETED' },
        ],
      },
    };

    const result = validateBackupPayload(bad);
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('verifies no task deletion code exists in application source files', () => {
    const srcRoot = path.resolve(process.cwd(), 'src');
    const files = [];

    function walk(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith('.js') || entry.name.endsWith('.jsx')) files.push(full);
      }
    }

    walk(srcRoot);
    expect(files.length).toBeGreaterThan(10);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(/\.delete\s*\(/);
      expect(content).not.toMatch(/\bdeleteTask\b/);
      expect(content).not.toMatch(/localStorage/);
      expect(content).not.toMatch(/sessionStorage/);
      expect(content).not.toMatch(/indexedDB/);
    }
  });
});
