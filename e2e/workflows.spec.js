import { expect, test } from '@playwright/test';

const unique = Date.now().toString(36);
const user = { name: 'E2E Tester', email: `e2e-${unique}@example.com`, password: 'Password123!' };

const tab = (page, name) => page.getByRole('navigation', { name: 'Project sections' }).getByRole('link', { name });

async function register(page) {
  await page.goto('/register');
  await page.getByLabel('Full name').fill(user.name);
  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
}

test.describe.configure({ mode: 'serial' });

test('unauthenticated users are redirected to sign in', async ({ page }) => {
  await page.goto('/projects/123');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('sign in shows server errors and form validation', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText('Enter a valid email address')).toBeVisible();
  await page.getByLabel('Email').fill('nobody@example.com');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText('Invalid email or password');
});

test('full QA workflow: project → test case → failed run → bug → retest → verify', async ({ page }) => {
  await register(page);
  await expect(page.getByText('No projects yet')).toBeVisible();

  // Create project, including a validation error on the key.
  await page.getByRole('button', { name: 'New project' }).click();
  await page.getByLabel('Project name').fill('Checkout QA');
  await page.getByLabel('Key').fill('1X');
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByText('Key must be 2–6 letters/digits and start with a letter')).toBeVisible();
  await page.getByLabel('Key').fill('chk');
  await expect(page.getByLabel('Key')).toHaveValue('CHK');
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByText('Project CHK created')).toBeVisible();
  await expect(page.getByText('No test cases yet.')).toBeVisible();

  // Create a test case; required-field validation first.
  await tab(page, 'Test cases').click();
  await page.getByRole('link', { name: 'New test case' }).click();
  await page.getByRole('button', { name: 'Create test case' }).click();
  await expect(page.getByText('Title is required')).toBeVisible();
  await expect(page.getByText('Expected result is required')).toBeVisible();
  await page.getByLabel('Test scenario').fill('Apply a discount code at checkout');
  await page.getByLabel('Functional area').fill('Checkout');
  await page.getByLabel('Priority').selectOption('High');
  await page.getByLabel('Test steps').fill('1. Add item\n2. Enter SAVE10\n3. Apply');
  await page.getByLabel('Expected result').fill('Total is reduced by 10%');
  await page.getByRole('button', { name: 'Create test case' }).click();
  await expect(page.getByRole('heading', { name: /TC-001\s+Apply a discount code/ })).toBeVisible();

  // Record a failing run — actual result is mandatory.
  await page.getByRole('button', { name: 'Fail', exact: true }).click();
  await page.getByRole('button', { name: 'Save Fail result' }).click();
  await expect(page.getByText('Describe the actual result when a run fails or is blocked')).toBeVisible();
  await page.getByLabel('Actual result').fill('Total unchanged; no error shown');
  await page.getByRole('button', { name: 'Save Fail result' }).click();
  await expect(page.getByText('TC-001 marked Fail')).toBeVisible();
  await expect(page.locator('.details').getByText('Fail', { exact: true })).toBeVisible();

  // Log a bug from the failed test — prefilled and linked.
  await page.getByRole('link', { name: 'Log bug' }).click();
  await expect(page.getByLabel('Title')).toHaveValue('Apply a discount code at checkout — fails');
  await expect(page.getByLabel('Actual result')).toHaveValue('Total unchanged; no error shown');
  await expect(page.getByRole('checkbox', { name: /TC-001/ })).toBeChecked();
  await page.getByLabel('Severity').selectOption('High');
  await page.getByLabel('Priority').selectOption('P1');
  await page.getByRole('button', { name: 'Log bug' }).click();
  await expect(page.getByRole('heading', { name: /BUG-001/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /TC-001 Apply a discount code/ })).toBeVisible();

  // Business rule: cannot verify without retest notes.
  await page.getByLabel('Change status').selectOption('Verified');
  await expect(page.getByText('Retest notes are required to mark a bug as Verified')).toBeVisible();
  await page.getByLabel('Change status').selectOption('Fixed');
  await expect(page.getByText('BUG-001 → Fixed')).toBeVisible();

  // Retest the test case: Pass, run history shows both runs.
  await page.getByRole('link', { name: /TC-001 Apply a discount code/ }).click();
  await page.getByRole('button', { name: 'Pass', exact: true }).click();
  await page.getByLabel('Notes').fill('Retest on build 1.0.1');
  await page.getByRole('button', { name: 'Save Pass result' }).click();
  await expect(page.getByText('TC-001 marked Pass')).toBeVisible();
  await expect(page.locator('.timeline li')).toHaveCount(2);

  // Verify the bug with retest notes via the edit form.
  await page.getByRole('link', { name: /BUG-001/ }).click();
  await page.getByRole('link', { name: 'Edit' }).click();
  // Wait for the edit form: getByLabel('Status') would otherwise also match the
  // detail page's "Change status" dropdown while navigation is in flight.
  await expect(page.getByRole('heading', { name: 'Edit bug' })).toBeVisible();
  await page.getByLabel('Status', { exact: true }).selectOption('Verified');
  await page.getByLabel('Retest & regression notes').fill('Re-ran TC-001 on 1.0.1: Pass. Regression: TC-001 only.');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('BUG-001 updated')).toBeVisible();
  await expect(page.locator('.details').getByText('Verified', { exact: true })).toBeVisible();

  // Dashboard reflects everything.
  await tab(page, 'Dashboard').click();
  const stat = (label) => page.locator('.stat').filter({ hasText: label }).locator('.stat-value');
  await expect(stat('Test cases')).toHaveText('1');
  await expect(stat('Pass rate')).toHaveText('100%');
  await expect(stat('Open bugs')).toHaveText('0');
  await expect(page.getByRole('row', { name: /Checkout/ })).toContainText('1');

  // CSV export downloads a file.
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Bugs CSV' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('chk-bugs.csv');

  // Session survives reload; sign out protects routes again.
  await page.reload();
  await expect(page.getByText('Checkout QA')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test('seeded demo project: filters, search and coverage matrix', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('demo@testdeck.dev');
  await page.getByLabel('Password').fill('Password123!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: /Code0 QA Assessment/ }).click();

  await expect(page.locator('.stat').filter({ hasText: 'Test cases' }).locator('.stat-value')).toHaveText('47');
  await expect(page.getByRole('row', { name: /Error Handling/ })).toBeVisible();

  await tab(page, 'Test cases').click();
  await page.getByLabel('Filter by status').selectOption('Fail');
  await expect(page.getByText('12 test cases')).toBeVisible();
  await page.getByLabel('Search test cases').fill('Express');
  await expect(page.getByText('1 test case', { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/status=Fail.*q=Express|q=Express.*status=Fail/);
  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByText('47 test cases')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next' })).toBeVisible();

  await tab(page, 'Bugs').click();
  await page.getByLabel('Filter by type').selectOption('Defect');
  await expect(page.getByText('7 items')).toBeVisible();
  await page.getByLabel('Filter by severity').selectOption('Critical');
  await expect(page.getByRole('link', { name: /Functions assigned to variables/ })).toBeVisible();
});

test('unknown pages and missing records show friendly states', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('demo@testdeck.dev');
  await page.getByLabel('Password').fill('Password123!');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  await page.goto('/does-not-exist');
  await expect(page.getByText('Page not found')).toBeVisible();
  await page.goto('/projects/507f1f77bcf86cd799439011');
  await expect(page.getByText('Project not found')).toBeVisible();
});
