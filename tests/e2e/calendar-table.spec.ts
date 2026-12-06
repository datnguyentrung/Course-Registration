import { expect, test } from '@playwright/test';
import {
  attachConsoleErrorGuard,
  configurePeriodProfileViaUI,
  importRealPtitDataset,
} from './helpers';

test.describe('Calendar & Course Table E2E (E2E-06..09)', () => {
  test('E2E-06 & E2E-07: Calendar structure & switching all 3 Layout Modes', async ({ page }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto('/');
    await importRealPtitDataset(page);
    await configurePeriodProfileViaUI(page);

    // E2E-06: Week grids and hours
    await expect(page.getByTestId('week-grid-1')).toBeVisible();
    await expect(page.getByTestId('grid-layout-DOUBLE_ROW')).toBeVisible();
    expect(await page.locator('[data-testid^="grid-row-"]').count()).toBe(2);

    // E2E-07: Switch SINGLE_ROW, AUTO_WRAP, DOUBLE_ROW
    await page.getByTestId('grid-mode-SINGLE_ROW').click();
    await expect(page.getByTestId('grid-layout-SINGLE_ROW')).toBeVisible();
    expect(await page.locator('[data-testid^="grid-row-"]').count()).toBe(1);

    await page.getByTestId('grid-mode-AUTO_WRAP').click();
    await expect(page.getByTestId('grid-layout-AUTO_WRAP')).toBeVisible();

    await page.reload();
    await expect(page.getByTestId('grid-layout-AUTO_WRAP')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('E2E-08 & E2E-09: Vietnamese accent-insensitive search, subject filter & Flat/Hierarchical toggle', async ({
    page,
  }) => {
    const errors = attachConsoleErrorGuard(page);
    await page.goto('/');
    await importRealPtitDataset(page);
    await configurePeriodProfileViaUI(page);

    // Select a group first
    await page.getByTestId('select-group-INT1416:1:-').check();
    await expect(page.getByTestId('stat-subjects')).toContainText('1');

    // E2E-08: Search without Vietnamese accents ("dam bao chat luong")
    await page.getByTestId('table-global-search').fill('dam bao chat luong');
    await expect(page.getByTestId('course-row-INT1416:1:-')).toBeVisible();
    await expect(page.getByTestId('course-row-SKD1108:1:-')).toHaveCount(0);

    await page.getByTestId('clear-filters-btn').click();
    await expect(page.getByTestId('course-row-SKD1108:1:-')).toBeVisible();

    // E2E-09: Switch to HIERARCHICAL without losing selection
    await page.getByTestId('table-mode-HIERARCHICAL').click();
    await expect(page.getByTestId('hierarchical-subject-INT1416')).toBeVisible();
    await expect(page.getByTestId('select-group-INT1416:1:-')).toBeChecked();

    // Switch back to FLAT
    await page.getByTestId('table-mode-FLAT').click();
    await expect(page.getByTestId('select-group-INT1416:1:-')).toBeChecked();

    // Column-level multi-select filter on subjectCode
    await page.getByTestId('column-filter-btn-subjectCode').click();
    await expect(page.getByTestId('column-filter-popover-subjectCode')).toBeVisible();
    await page.getByTestId('column-filter-opt-subjectCode-SKD1108').click();
    await expect(page.getByTestId('course-row-SKD1108:1:-')).toBeVisible();
    await expect(page.getByTestId('course-row-INT1416:1:-')).toHaveCount(0);
    // Selection preserved during column filter (BR-08)
    await expect(page.getByTestId('stat-subjects')).toContainText('1');

    // Clear all filters restores all rows
    await page.getByTestId('clear-filters-btn').click();
    await expect(page.getByTestId('course-row-INT1416:1:-')).toBeVisible();

    // Verify select column is the last column by default
    const lastHeaderColId = await page.locator('table thead th').last().getAttribute('data-col-id');
    expect(lastHeaderColId).toBe('select');

    // Reorder column via ColumnVisibilityMenu (move subjectName left before subjectCode)
    await page.getByTestId('column-visibility-btn').click();
    await expect(page.getByTestId('column-visibility-menu')).toBeVisible();
    await page.getByTestId('col-move-left-subjectName').click();
    const firstHeaderColId = await page.locator('table thead th').first().getAttribute('data-col-id');
    expect(firstHeaderColId).toBe('subjectName');
    await page.getByTestId('column-visibility-btn').click();

    // Open Selection Summary Modal and verify selected course & credits
    await page.getByTestId('open-summary-modal-btn').click();
    await expect(page.getByTestId('selection-summary-modal')).toBeVisible();
    await expect(page.getByTestId('summary-subject-count')).toContainText('1');
    await expect(page.getByTestId('summary-credits')).toContainText('3');
    await expect(page.getByTestId('summary-row-INT1416:1:-')).toBeVisible();

    // Export SVG image
    const downloadPromise = page.waitForEvent('download');
    await page.getByTestId('export-summary-image-btn').click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.svg$/);

    // Copy PNG image to clipboard (RAM) without downloading
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.getByTestId('copy-summary-image-btn').click();
    await expect(page.getByText('Đã copy ảnh PNG vào clipboard (RAM).')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
