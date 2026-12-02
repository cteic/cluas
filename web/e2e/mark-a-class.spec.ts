import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const keySelect = (page: Page) => page.getByRole('combobox', { name: 'Answer key', exact: true });

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
}

test('a teacher marks a class and accepts a fada near miss', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mark aural papers');
  await expect(keySelect(page)).toContainText('Sample: Cluastuiscint practice test');
  await expectNoAxeViolations(page);

  if (process.env.SCREENSHOTS) {
    await page.screenshot({ path: '../docs/screenshots/answer-key.png', fullPage: true });
  }
  await page.getByLabel('Number of students').fill('2');
  await page.getByRole('button', { name: 'Start entering answers' }).click();

  await page.getByLabel('S1, 1. Cén áit a bhfuil Seán ag obair?').fill('san ospidéal');
  await page.getByLabel('S1, 2. Cén lá a bheidh an cluiche ar siúl?').fill('De Sathairn');
  await page.getByLabel('S1, 3. Cad a cheannaigh Máire?').fill('rothar');
  await page.getByLabel('S1, 4. Cén t-am a fhágfaidh an bus?').fill('8 a chlog');
  await page.getByLabel('S2, 1. Cén áit a bhfuil Seán ag obair?').fill('sa scoil');
  await expectNoAxeViolations(page);
  if (process.env.SCREENSHOTS) {
    await page.screenshot({ path: '../docs/screenshots/enter-answers.png', fullPage: true });
  }

  await page.getByRole('button', { name: 'Mark answers' }).click();

  await expect(page.getByRole('heading', { name: 'Results' })).toBeVisible();
  await expect(page.getByText('2 students marked')).toBeVisible();
  const grid = page.getByTestId('results-grid');
  await expect(grid.getByRole('row', { name: /S1/ })).toContainText('8');

  const q2 = page.getByRole('row', { name: /^2\. Cén lá/ });
  await expect(q2).toContainText('0 of 2');
  await expect(q2).toContainText('Re-teach');

  await page.getByRole('button', { name: 'Accept' }).click();
  await expect(grid.getByRole('row', { name: /S1/ })).toContainText('10');
  await expect(q2).toContainText('1 of 2');
  await expect(q2).toContainText('OK');
  await expectNoAxeViolations(page);
  if (process.env.SCREENSHOTS) {
    await page.screenshot({ path: '../docs/screenshots/results.png', fullPage: true });
  }

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV' }).click();
  expect((await download).suggestedFilename()).toBe('cluas-results.csv');
});

test('a teacher adds a new answer key and sees mistakes reported by line', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Title', exact: true }).fill('Week 3 test');
  await page.getByRole('textbox', { name: 'Questions', exact: true }).fill('Q1 | two | madra');
  await page.getByRole('button', { name: 'Save answer key' }).click();
  await expect(page.getByText('Line 1: marks must be a whole number of 1 or more')).toBeVisible();

  await page.getByRole('textbox', { name: 'Questions', exact: true }).fill('Q1 | 2 | madra; an madra\nQ2 | 3 | cat');
  await page.getByRole('button', { name: 'Save answer key' }).click();
  await expect(keySelect(page).locator('option:checked')).toHaveText('Week 3 test (2 questions, 5 marks)');
});
