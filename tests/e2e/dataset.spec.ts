import { expect, test } from '@playwright/test';
import { INVALID_IMPOSSIBLE_DATE } from '../fixtures/invalidDatasets';
import { SMALL_SCHEDULE_FIXTURE } from '../fixtures/smallScheduleFixture';
import {
  attachConsoleErrorGuard,
  configurePeriodProfileViaUI,
  importRealPtitDataset,
  uploadDatasetObject,
} from './helpers';

test.describe('Dataset & Period Profile E2E (E2E-01..05, E2E-35..36)', () => {
  test('E2E-01 & E2E-36: Import valid real dataset and detect incomplete Period Profile', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto('/');
    await importRealPtitDataset(page);

    await expect(page.getByTestId('header-active-dataset')).toContainText('20262');
    await expect(page.getByTestId('semester-schedule-grid')).toBeVisible();
    await expect(page.getByTestId('course-data-table')).toBeVisible();
    // E2E-36: Period Profile not yet configured -> incomplete banner shown
    await expect(page.getByTestId('incomplete-period-banner')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('E2E-02: Reject invalid dataset with explicit field/location error', async ({ page }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto('/');
    await uploadDatasetObject(page, INVALID_IMPOSSIBLE_DATE, 'invalid.dataset.json', false);

    await expect(page.getByTestId('import-errors')).toBeVisible();
    await expect(page.getByTestId('import-errors')).toContainText('startDate');
    await expect(page.getByTestId('confirm-import-btn')).toBeDisabled();
    expect(errors).toEqual([]);
  });

  test('E2E-03: Handle duplicate Dataset ID by cloning with new ID', async ({ page }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto('/');
    await uploadDatasetObject(page, SMALL_SCHEDULE_FIXTURE, 'small.dataset.json', true);

    await uploadDatasetObject(page, SMALL_SCHEDULE_FIXTURE, 'small-dup.dataset.json', false);
    await expect(page.getByTestId('duplicate-id-box')).toBeVisible();
    await page.getByTestId('clone-dataset-id-input').fill('mock-small-clone-e2e');
    await page.getByTestId('confirm-import-btn').click();
    await expect(page.getByTestId('import-preview')).toBeHidden();

    await page.getByRole('link', { name: 'Datasets' }).click();
    await expect(page.getByTestId('dataset-row-mock-small-fixture')).toBeVisible();
    await expect(page.getByTestId('dataset-row-mock-small-clone-e2e')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('E2E-04 & E2E-05: Configure Period Profile, reload, and restore Dataset & Profile', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto('/');
    await uploadDatasetObject(page, SMALL_SCHEDULE_FIXTURE, 'small.dataset.json', true);
    await configurePeriodProfileViaUI(page);
    await expect(page.getByTestId('incomplete-period-banner')).toHaveCount(0);

    await page.reload();
    await expect(page.getByTestId('header-active-dataset')).toContainText('Mock Small');
    await expect(page.getByTestId('incomplete-period-banner')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('E2E-35: Delete Dataset and dependent records cleanly', async ({ page }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto('/');
    await uploadDatasetObject(page, SMALL_SCHEDULE_FIXTURE, 'small.dataset.json', true);

    await page.getByRole('link', { name: 'Datasets' }).click();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByTestId('delete-dataset-mock-small-fixture').click();
    await expect(page.getByTestId('dataset-row-mock-small-fixture')).toHaveCount(0);

    await page.reload();
    await page.getByRole('link', { name: 'Workspace' }).click();
    await expect(page.getByTestId('empty-workspace-import-btn')).toBeVisible();
    expect(errors).toEqual([]);
  });
});
