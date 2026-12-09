import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const isDeployed = Boolean(process.env.BASE_URL);

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
}

async function markOneStudent(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('combobox', { name: 'Answer key', exact: true })).toContainText(
    'Sample: Cluastuiscint practice test'
  );
  await page.getByLabel('Number of students').fill('1');
  await page.getByRole('button', { name: 'Start entering answers' }).click();
  await page.getByLabel('S1, 1. Cén áit a bhfuil Seán ag obair?').fill('ospideal');
  await page.getByRole('button', { name: 'Mark answers' }).click();
  await expect(page.getByRole('heading', { name: 'Results' })).toBeFocused();
}

test('an unknown address shows the page not found pattern', async ({ page }) => {
  const response = await page.goto('/no-such-page');
  if (isDeployed) {
    expect(response?.status()).toBe(404);
  }
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Page not found');
  await expect(page).toHaveTitle('Page not found: Cluas');
  await expect(page.getByRole('link', { name: 'Go to Cluas' })).toHaveAttribute('href', '/');
  await expectNoAxeViolations(page);
});

test('the footer sits at the bottom of a short page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/no-such-page');
  const footer = await page.locator('footer').boundingBox();
  expect(footer).not.toBeNull();
  expect(Math.round((footer?.y ?? 0) + (footer?.height ?? 0))).toBe(1000);
});

test('on a phone, result tables become labelled cards with nothing cut off', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await markOneStudent(page);

  const cell = page
    .getByRole('region', { name: 'Results by question' })
    .locator('td', { hasText: '1. Cén áit a bhfuil Seán ag obair?' });
  const style = await cell.evaluate((element) => ({
    label: getComputedStyle(element, '::before').content,
    clamp: getComputedStyle(element.querySelector('.gi-table-data-cell') ?? element)
      .webkitLineClamp,
  }));
  expect(style.label).toBe('"Question"');
  const clipped = await page.evaluate(
    () =>
      [...document.querySelectorAll('.cluas-stack-table tbody tr')].filter(
        (row) => row.scrollHeight > row.clientHeight + 1
      ).length
  );
  expect(clipped).toBe(0);
  expect(style.clamp).toBe('none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBe(
    0
  );
  await expectNoAxeViolations(page);
});

test.describe('motion', () => {
  test.use({ reducedMotion: 'no-preference' });

  test('content fades up as it arrives', async ({ page }) => {
    await page.goto('/');
    const animation = await page
      .locator('.cluas-intro')
      .evaluate((element) => getComputedStyle(element).animationName);
    expect(animation).toBe('cluas-fade-up');
  });
});

test('reduced motion turns the animations off', async ({ page }) => {
  await page.goto('/');
  const animation = await page
    .locator('.cluas-intro')
    .evaluate((element) => getComputedStyle(element).animationName);
  expect(animation).toBe('none');
});

test('the service unavailable page appears when the services do not start, and Try again recovers', async ({
  page,
}) => {
  test.skip(isDeployed, 'Stubs the API, so it runs against local servers only');
  test.setTimeout(60_000);
  await page.route('**/api/keys', (route) => route.fulfill({ status: 503, body: 'starting' }));
  await page.goto('/');
  await expect(
    page.locator('.cluas-loader', { hasText: 'Starting the marking service' })
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Sorry, the service is unavailable' })
  ).toBeFocused({ timeout: 30_000 });
  await expectNoAxeViolations(page);

  await page.unroute('**/api/keys');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mark aural papers');
});
