// Captures README screenshots. Run with: SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.js
import { expect, test } from '@playwright/test';

test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture documentation screenshots');
const out = (name) => `docs/screenshots/${name}.png`;

async function signIn(page) {
  await page.goto('/login');
  await page.getByLabel('Email').fill('demo@testdeck.dev');
  await page.getByLabel('Password').fill('Password123!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
}

test.use({ viewport: { width: 1360, height: 860 } });

test('capture screenshots', async ({ page, browser }) => {
  await page.goto('/login');
  await page.screenshot({ path: out('01-login') });

  await signIn(page);
  await page.screenshot({ path: out('02-projects') });

  await page.getByRole('link', { name: /Code0 QA Assessment/ }).click();
  await expect(page.getByText('Scenario coverage matrix')).toBeVisible();
  await page.screenshot({ path: out('03-dashboard'), fullPage: true });

  const tab = (name) => page.getByRole('navigation', { name: 'Project sections' }).getByRole('link', { name });
  await tab('Test cases').click();
  await page.getByLabel('Filter by status').selectOption('Fail');
  await expect(page.getByText('10 test cases')).toBeVisible();
  await page.screenshot({ path: out('04-test-cases-filtered') });

  await page.getByRole('link', { name: /Backend controller functions/ }).click();
  await expect(page.getByText('Run history')).toBeVisible();
  await page.getByRole('button', { name: 'Fail', exact: true }).click();
  await page.screenshot({ path: out('05-test-case-detail'), fullPage: true });

  await tab('Bugs').click();
  await expect(page.getByText('10 items')).toBeVisible();
  await page.screenshot({ path: out('06-bugs') });

  await page.getByRole('link', { name: /Functions assigned to variables/ }).click();
  await page.screenshot({ path: out('07-bug-detail'), fullPage: true });

  await page.getByRole('link', { name: 'Edit' }).click();
  await expect(page.getByRole('heading', { name: 'Edit bug' })).toBeVisible();
  await page.screenshot({ path: out('08-bug-form') });

  const dark = await browser.newContext({ colorScheme: 'dark', viewport: { width: 1360, height: 860 } });
  const darkPage = await dark.newPage();
  await signIn(darkPage);
  await darkPage.getByRole('link', { name: /Code0 QA Assessment/ }).click();
  await expect(darkPage.getByText('Scenario coverage matrix')).toBeVisible();
  await darkPage.screenshot({ path: out('09-dashboard-dark') });
  await dark.close();

  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const mobilePage = await mobile.newPage();
  await signIn(mobilePage);
  await mobilePage.getByRole('link', { name: /Code0 QA Assessment/ }).click();
  await expect(mobilePage.getByText('Scenario coverage matrix')).toBeVisible();
  await mobilePage.screenshot({ path: out('10-dashboard-mobile') });
  await mobile.close();
});
