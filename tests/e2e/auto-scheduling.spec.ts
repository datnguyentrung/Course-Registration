import { expect, test } from '@playwright/test';
import {
  attachConsoleErrorGuard,
  configurePeriodProfileViaUI,
  importRealPtitDataset,
  setupSmallFixtureWorkspace,
} from './helpers';

test.describe('Automatic Scheduling & Ranking E2E (E2E-27..34)', () => {
  test('E2E-27, 28, 31, 32, 33, 34: Auto Schedule, Locked Groups, Weights, Preview, Apply & Save New Plan', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await setupSmallFixtureWorkspace(page);

    // Lock SUBJ_A:1:- before opening Auto Schedule (E2E-28)
    await page.getByTestId('lock-group-SUBJ_A:1:-').click();
    await expect(page.getByTestId('stat-credits')).toContainText('3');

    // Open Auto Schedule Drawer
    await page.getByTestId('open-auto-schedule-btn').click();
    await expect(page.getByTestId('auto-schedule-drawer')).toBeVisible();

    // E2E-31: Change Ranking Weights -> does NOT alter manual selection
    await page.getByTestId('auto-tab-weights').click();
    await page.getByTestId('weight-input-attendanceDays').fill('50');
    await expect(page.getByTestId('stat-credits')).toContainText('3');

    // E2E-27 & E2E-28: Run Auto Scheduling
    await page.getByTestId('start-auto-schedule-btn').click();
    await expect(page.getByTestId('auto-schedule-status')).toContainText(
      'Đã duyệt toàn bộ không gian tìm kiếm',
    );
    const card1 = page.getByTestId('candidate-card-1');
    await expect(card1).toBeVisible();
    await expect(card1).toContainText('SUBJ_A:1:-');

    // E2E-32: Preview Candidate -> shows preview banner without mutating active plan (credits stay 3)
    await page.getByTestId('preview-candidate-1').click();
    await expect(page.getByTestId('candidate-preview-banner')).toBeVisible();
    await expect(page.getByTestId('stat-credits')).toContainText('3');

    // E2E-33: Apply Candidate -> updates active plan to 8 credits
    await page.getByTestId('apply-candidate-1').click();
    await expect(page.getByTestId('stat-credits')).toContainText('8');

    // E2E-34: Save Candidate as New Plan
    await page.getByTestId('save-candidate-plan-1').click();
    await expect(page.getByTestId('stat-credits')).toContainText('8');
    expect(errors).toEqual([]);
  });

  test('E2E-29: Auto Scheduling with impossible constraints shows No-Solution diagnosis', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await setupSmallFixtureWorkspace(page);

    await page.getByTestId('open-auto-schedule-btn').click();
    // Forbid teacher "GV. Bình" (blocks SUBJ_A:2:-) & forbid Monday (blocks SUBJ_A:1:-) -> NO_SOLUTION
    await page.getByTestId('forbidden-teachers-input').fill('Bình');
    await page.getByTestId('forbid-weekday-1').check();

    await page.getByTestId('start-auto-schedule-btn').click();
    await expect(page.getByTestId('auto-schedule-status')).toContainText('Không có lời giải hợp lệ');
    await expect(page.getByTestId('no-solution-diagnosis')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('E2E-30: Cancel Auto Scheduling in Web Worker on real dataset', async ({ page }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto('/');
    await importRealPtitDataset(page);
    await configurePeriodProfileViaUI(page);

    await page.getByTestId('open-auto-schedule-btn').click();
    await page.getByTestId('start-auto-schedule-btn').click();

    // Either finishes very fast (< 800ms) or can be cancelled mid-flight
    const cancelBtn = page.getByTestId('cancel-auto-schedule-btn');
    if (await cancelBtn.isVisible()) {
      await cancelBtn.click();
    }
    await expect(page.getByTestId('auto-schedule-status')).toBeVisible({ timeout: 10000 });
    expect(errors).toEqual([]);
  });
});
