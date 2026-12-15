import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

function keySelect(page: Page) {
  return page.getByRole('combobox', { name: 'Answer key', exact: true });
}

// WCAG 2.2 AA plus axe best practice, not just axe's defaults.
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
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
  await expect(page.getByRole('heading', { name: "Enter each student's answers" })).toBeFocused();
  await expect(page).toHaveTitle('Enter answers: Cluas');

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

  await expect(page.getByRole('heading', { name: 'Results' })).toBeFocused();
  await expect(page.getByText('2 students marked')).toBeVisible();
  const grid = page.getByTestId('results-grid');
  await expect(grid.getByRole('row', { name: /S1/ })).toContainText('8');

  const q2 = page.getByRole('row', { name: /^2\. Cén lá/ });
  await expect(q2).toContainText('0 of 2');
  await expect(q2).toContainText('Re-teach');

  const accept = page.getByRole('button', { name: /^Accept De Sathairn for S1/ });
  await accept.click();
  await expect(accept).toHaveAttribute('aria-pressed', 'true');
  const announcement = page.getByRole('status').filter({ hasText: /^Accepted\./ });
  await expect(announcement).toHaveText('Accepted. S1 now has 10 out of 10.');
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
  await expect(
    page.getByRole('link', { name: 'Line 1: marks must be a whole number of 1 or more' })
  ).toBeVisible();
  await expect(page.locator('.cluas-error-summary')).toBeFocused();

  await page
    .getByRole('textbox', { name: 'Questions', exact: true })
    .fill('Q1 | 2 | madra; an madra\nQ2 | 3 | cat');
  await page.getByRole('button', { name: 'Save answer key' }).click();
  await expect(keySelect(page).locator('option:checked')).toHaveText(
    'Week 3 test (2 questions, 5 marks)'
  );
});

test('a teacher pastes answers from a spreadsheet', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await expect(keySelect(page)).toContainText('Sample: Cluastuiscint practice test');
  await page.getByLabel('Number of students').fill('1');
  await page.getByRole('button', { name: 'Start entering answers' }).click();

  const rows = 'AB\tsan ospidéal\tSatharn\trothar\t8\nCD\tsa scoil\t\t\t';
  await page.evaluate((text) => navigator.clipboard.writeText(text), rows);
  await page.getByLabel('Student 1 label').click();
  await page.keyboard.press('ControlOrMeta+V');

  await expect(page.getByLabel('Student 2 label')).toHaveValue('CD');
  await expect(page.getByLabel('AB, 2. Cén lá a bheidh an cluiche ar siúl?')).toHaveValue(
    'Satharn'
  );
  await expect(page.getByRole('status')).toHaveText('Pasted 2 rows.');
});

test('a teacher imports answers from a CSV file', async ({ page }) => {
  await page.goto('/');
  await expect(keySelect(page)).toContainText('Sample: Cluastuiscint practice test');
  await page.getByRole('button', { name: 'Start entering answers' }).click();

  await page.getByLabel('Import answers from a CSV file (optional)').setInputFiles({
    name: 'forms-export.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      'Student,Q1,Q2,Q3,Q4\nAB,san ospidéal,"Dé Sathairn",rothar,8 a chlog\nCD,sa scoil,,,\n'
    ),
  });

  await expect(page.getByLabel('Student 1 label')).toHaveValue('AB');
  await expect(page.getByLabel('Student 3 label')).toHaveCount(0);
  await page.getByRole('button', { name: 'Mark answers' }).click();
  await expect(page.getByText('2 students marked')).toBeVisible();
});

test('the service works at 320 pixels wide and marks Irish text as Irish', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await expect(keySelect(page)).toContainText('Sample: Cluastuiscint practice test');

  const sidewaysScroll = () =>
    page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(await sidewaysScroll()).toBeLessThanOrEqual(0);
  await expect(
    page.locator('ol [lang="ga"]', { hasText: 'Cén áit a bhfuil Seán ag obair?' })
  ).toHaveCount(1);
  await expectNoAxeViolations(page);

  await page.getByRole('button', { name: 'Start entering answers' }).click();
  await page.getByLabel('S1, 1. Cén áit a bhfuil Seán ag obair?').fill('ospideal');
  await page.getByRole('button', { name: 'Mark answers' }).click();
  await expect(page.getByRole('heading', { name: 'Results' })).toBeFocused();
  expect(await sidewaysScroll()).toBeLessThanOrEqual(0);
  await expectNoAxeViolations(page);
});
