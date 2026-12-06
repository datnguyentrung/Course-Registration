import path from 'node:path';
import { expect, type Page } from '@playwright/test';
import { SMALL_SCHEDULE_FIXTURE } from '../fixtures/smallScheduleFixture';

export function attachConsoleErrorGuard(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(`PAGEERROR: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`CONSOLE_ERROR: ${msg.text()}`);
    }
  });
  return errors;
}

export async function uploadDatasetObject(
  page: Page,
  obj: unknown,
  fileName = 'test.dataset.json',
  confirm = true,
) {
  await page.getByTestId('header-import-btn').click();
  await page.getByTestId('dataset-file-input').setInputFiles({
    name: fileName,
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(obj), 'utf8'),
  });
  await expect(page.getByTestId('import-preview')).toBeVisible();
  if (confirm) {
    await page.getByTestId('confirm-import-btn').click();
    await expect(page.getByTestId('import-preview')).toBeHidden();
  }
}

export async function importRealPtitDataset(page: Page) {
  await page.getByTestId('header-import-btn').click();
  await page
    .getByTestId('dataset-file-input')
    .setInputFiles(path.resolve('references/ptit-20262.dataset.json'));
  await expect(page.getByTestId('import-preview')).toBeVisible();
  await page.getByTestId('confirm-import-btn').click();
  await expect(page.getByTestId('import-preview')).toBeHidden();
}

export async function configurePeriodProfileViaUI(page: Page) {
  await page.getByRole('link', { name: 'Cài đặt' }).click();
  await expect(page.getByTestId('period-generate-btn')).toBeVisible();
  await page.getByTestId('period-generate-btn').click();
  await page.getByTestId('save-period-profile-btn').click();
  await page.getByRole('link', { name: 'Workspace' }).click();
  await expect(page.getByTestId('semester-schedule-grid')).toBeVisible();
}

export async function setupSmallFixtureWorkspace(page: Page) {
  await page.goto('/');
  await uploadDatasetObject(page, SMALL_SCHEDULE_FIXTURE, 'small.dataset.json', true);
  await configurePeriodProfileViaUI(page);
  await expect(page.getByTestId('incomplete-period-banner')).toHaveCount(0);
}
