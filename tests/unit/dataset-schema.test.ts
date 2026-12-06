import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateDatasetFile } from '../../src/domain/schemas/dataset.schema';
import {
  INVALID_DUPLICATE_GROUP_ID,
  INVALID_IMPOSSIBLE_DATE,
  INVALID_SCHEMA_VERSION,
  INVALID_UNKNOWN_SUBJECT,
} from '../fixtures/invalidDatasets';
import { SMALL_SCHEDULE_FIXTURE } from '../fixtures/smallScheduleFixture';

describe('Dataset Schema & Validation', () => {
  it('validates the real references/ptit-20262.dataset.json without errors', () => {
    const raw = JSON.parse(
      fs.readFileSync(path.resolve('references/ptit-20262.dataset.json'), 'utf8'),
    );
    const result = validateDatasetFile(raw);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
    expect(result.summary?.subjectCount).toBe(6);
    expect(result.summary?.groupCount).toBe(41);
    expect(result.summary?.subgroupCount).toBe(12);
    expect(result.summary?.ruleCount).toBe(194);
    expect(result.summary?.hasPeriodDefinitions).toBe(false);
    expect(result.warnings.some((w) => w.code === 'MISSING_PERIOD_DEFINITIONS')).toBe(true);
  });

  it('validates SMALL_SCHEDULE_FIXTURE', () => {
    const result = validateDatasetFile(SMALL_SCHEDULE_FIXTURE);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('rejects invalid schemaVersion', () => {
    const result = validateDatasetFile(INVALID_SCHEMA_VERSION);
    expect(result.valid).toBe(false);
    expect(result.errors[0]?.field).toContain('schemaVersion');
  });

  it('rejects impossible calendar dates like 2027-02-30', () => {
    const result = validateDatasetFile(INVALID_IMPOSSIBLE_DATE);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.field.includes('startDate'))).toBe(true);
  });

  it('rejects unknown subjectCode references', () => {
    const result = validateDatasetFile(INVALID_UNKNOWN_SUBJECT);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === 'UNKNOWN_SUBJECT_CODE')).toBe(true);
  });

  it('rejects duplicate group IDs', () => {
    const result = validateDatasetFile(INVALID_DUPLICATE_GROUP_ID);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.code === 'DUPLICATE_GROUP_ID')).toBe(true);
  });
});
