import { expect, test } from '@playwright/test';
import { attachConsoleErrorGuard, setupSmallFixtureWorkspace } from './helpers';

test.describe('Schedule Plan Management & Comparison E2E (E2E-21..26)', () => {
  test('E2E-21..26: Create, Duplicate (independent), Switch, Undo/Redo, Reload & Compare Plans', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await setupSmallFixtureWorkspace(page);

    // Select SUBJ_A:1:- in Plan 1
    await page.getByTestId('select-group-SUBJ_A:1:-').check();
    await expect(page.getByTestId('stat-credits')).toContainText('3');

    // E2E-24: Undo & Redo
    await page.getByTestId('undo-btn').click();
    await expect(page.getByTestId('stat-credits')).toContainText('0');
    await page.getByTestId('redo-btn').click();
    await expect(page.getByTestId('stat-credits')).toContainText('3');

    // Wait for Auto Save flush
    await page.waitForTimeout(250);

    // E2E-22: Duplicate Plan -> modifies copy independently
    await page.getByTestId('quick-duplicate-plan-btn').click();
    await expect(page.getByTestId('select-group-SUBJ_A:1:-')).toBeChecked();
    await page.getByTestId('select-group-SUBJ_B:2:-').check();
    await expect(page.getByTestId('stat-credits')).toContainText('6');
    await page.waitForTimeout(250);

    // E2E-21: Create a new empty Plan
    await page.getByTestId('quick-create-plan-btn').click();
    await expect(page.getByTestId('stat-credits')).toContainText('0');

    // E2E-23: Switch back to Plan 1 -> still has only 3 credits (independent)
    const selector = page.getByTestId('plan-selector');
    const firstOptionVal = await selector.locator('option').first().getAttribute('value');
    await selector.selectOption(firstOptionVal!);
    await expect(page.getByTestId('stat-credits')).toContainText('3');

    // E2E-25: Reload page -> restores active Plan 1 & selection
    await page.reload();
    await expect(page.getByTestId('stat-credits')).toContainText('3');

    // E2E-26: Compare Plans
    await page.getByRole('link', { name: 'So sánh' }).click();
    await expect(page.getByTestId('plan-comparison-table')).toBeVisible();
    await expect(page.getByTestId('plan-comparison-table')).toContainText('Điểm xếp hạng');
    expect(errors).toEqual([]);
  });
});
