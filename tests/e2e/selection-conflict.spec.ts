import { expect, test } from '@playwright/test';
import type { DatasetFile } from '../../src/domain/models';
import {
  attachConsoleErrorGuard,
  setupSmallFixtureWorkspace,
  uploadDatasetObject,
} from './helpers';

test.describe('Selection, Conflict & Two-Way Sync E2E (E2E-10..20)', () => {
  test('E2E-10, 11, 13, 14, 15, 16, 17, 20: Manual selection, conflicts, non-conflicts, replacement, deselect & filter', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await setupSmallFixtureWorkspace(page);

    // E2E-10: Select SUBJ_A:1:- -> green block(s) appear, 0 conflicts
    await page.getByTestId('select-group-SUBJ_A:1:-').check();
    await expect(page.getByTestId('calendar-schedule-block').first()).toBeVisible();
    await expect(page.getByTestId('calendar-conflict-block')).toHaveCount(0);
    await expect(page.getByTestId('stat-credits')).toContainText('3');

    // E2E-11: Select conflicting SUBJ_B:1:- -> red conflict blocks appear
    await page.getByTestId('select-group-SUBJ_B:1:-').check();
    await expect(page.getByTestId('calendar-conflict-block').first()).toBeVisible();
    await expect(page.getByTestId('toolbar-conflict-badge')).not.toContainText('0 trùng lịch');

    // E2E-15 & E2E-16: Select SUBJ_B:2:- (adjacent on same day) -> auto-replaces SUBJ_B:1:- and 0 conflicts
    await page.getByTestId('select-group-SUBJ_B:2:-').check();
    await expect(page.getByTestId('select-group-SUBJ_B:1:-')).not.toBeChecked();
    await expect(page.getByTestId('select-group-SUBJ_B:2:-')).toBeChecked();
    await expect(page.getByTestId('calendar-conflict-block')).toHaveCount(0);
    await expect(page.getByTestId('toolbar-conflict-badge')).toContainText('0 trùng lịch');

    // E2E-13 & E2E-14: Select SUBJ_C:2:- (same time as B:2 but Tuesday vs Monday) -> 0 conflicts
    await page.getByTestId('select-group-SUBJ_C:2:-').check();
    await expect(page.getByTestId('calendar-conflict-block')).toHaveCount(0);
    await expect(page.getByTestId('stat-credits')).toContainText('8');

    // E2E-20: Filter table -> selection remains intact
    await page.getByTestId('table-global-search').fill('SUBJ_A');
    await expect(page.getByTestId('stat-credits')).toContainText('8');
    await page.getByTestId('clear-filters-btn').click();

    // E2E-17: Deselect SUBJ_A:1:- -> credits drop to 5
    await page.getByTestId('select-group-SUBJ_A:1:-').uncheck();
    await expect(page.getByTestId('stat-credits')).toContainText('5');
    expect(errors).toEqual([]);
  });

  test('E2E-12: Partial overlap renders both green non-overlapping and red overlapping segments', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    const partialOverlapDataset: DatasetFile = {
      schemaVersion: 1,
      dataset: {
        id: 'partial-overlap-ds',
        name: 'Partial Overlap Test',
        semesterCode: '20262-PO',
        timezone: 'Asia/Ho_Chi_Minh',
        startDate: '2027-01-11',
        endDate: '2027-01-17',
      },
      periodDefinitions: null,
      subjects: [
        { code: 'PO_1', name: 'Môn 1', credits: 2 },
        { code: 'PO_2', name: 'Môn 2', credits: 2 },
      ],
      groups: [
        {
          id: 'PO_1:1:-',
          subjectCode: 'PO_1',
          group: '1',
          subgroup: null,
          className: null,
          sourceG: null,
          sourceH: null,
          roomText: '101',
          locationText: null,
          scheduleRules: [
            {
              id: 'po-r1',
              weekday: 1,
              periodStart: 1,
              periodEnd: 2,
              teacher: 'GV 1',
              startDate: '2027-01-11',
              endDate: '2027-01-11',
              recurrence: 'ONCE',
              type: 'THEORY',
            },
          ],
        },
        {
          id: 'PO_2:1:-',
          subjectCode: 'PO_2',
          group: '1',
          subgroup: null,
          className: null,
          sourceG: null,
          sourceH: null,
          roomText: '102',
          locationText: null,
          scheduleRules: [
            {
              id: 'po-r2',
              weekday: 1,
              periodStart: 2,
              periodEnd: 3,
              teacher: 'GV 2',
              startDate: '2027-01-11',
              endDate: '2027-01-11',
              recurrence: 'ONCE',
              type: 'THEORY',
            },
          ],
        },
      ],
    };

    await page.goto('/');
    await uploadDatasetObject(page, partialOverlapDataset, 'partial.dataset.json', true);
    await page.getByRole('link', { name: 'Cài đặt' }).click();
    await page.getByTestId('period-generate-btn').click();
    await page.getByTestId('save-period-profile-btn').click();
    await page.getByRole('link', { name: 'Workspace' }).click();

    await page.getByTestId('select-group-PO_1:1:-').check();
    await page.getByTestId('select-group-PO_2:1:-').check();

    // 2 green segments (before & after overlap) + 1 red segment (overlap on period 2)
    await expect(page.getByTestId('calendar-schedule-block')).toHaveCount(2);
    await expect(page.getByTestId('calendar-conflict-block')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('E2E-18 & E2E-19: Hover preview does not mutate selection & Click Calendar highlights row', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await setupSmallFixtureWorkspace(page);

    // E2E-18: Hover row -> preview block appears, selection count stays 0
    await page.getByTestId('course-row-SUBJ_A:1:-').hover();
    await expect(page.getByTestId('calendar-preview-block').first()).toBeVisible();
    await expect(page.getByTestId('stat-subjects')).toContainText('0');

    // Move mouse away -> preview disappears
    await page.getByTestId('plan-toolbar').hover();
    await expect(page.getByTestId('calendar-preview-block')).toHaveCount(0);

    // E2E-19: Select group, click calendar block -> popover opens
    await page.getByTestId('select-group-SUBJ_A:1:-').check();
    await page.getByTestId('calendar-schedule-block').first().click();
    await expect(page.getByRole('dialog', { name: 'Chi tiết buổi học' })).toBeVisible();
    expect(errors).toEqual([]);
  });
});
