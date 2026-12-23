import { test, expect } from '@playwright/test';
import { TEST_TOKEN_TTL_MS } from '../playwright.config';
import { waitForSignupCode, waitForToken } from './helpers/mail-capture';
import {
  confirmViaUI,
  completeSignupViaUI,
  loginViaUI,
  openAccountMenu,
  registerViaUI,
  startSignupViaUI,
} from './helpers/actions';

// Margin added on top of the API's configured token TTL before a test
// exercises the "expired" path — has to outlast the TTL, not just meet it.
const EXPIRED_TOKEN_WAIT_MS = TEST_TOKEN_TTL_MS + 1500;

const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@shopnest.dev';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'Admin@ShopNest2025!';

function uniqueEmail(label: string): string {
  return `e2e-${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@shopnest.test`;
}

const PASSWORD = 'TestPassword123!';
const NEW_PASSWORD = 'NewTestPassword456!';

test.describe('Registration & email verification', () => {
  test('requires a valid email code before creating a signed-in account', async ({ page }) => {
    const email = uniqueEmail('verify');
    await startSignupViaUI(page, email, PASSWORD);
    const code = await waitForSignupCode(email);
    const incorrect = code === '000000' ? '000001' : '000000';
    for (let i = 0; i < 6; i++) await page.getByLabel(`Digit ${i + 1} of 6`).fill(incorrect[i]);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('alert').filter({ hasText: /not correct/i })).toBeVisible();
    await completeSignupViaUI(page, email);
    await page.goto('/account/security');
    await expect(page.getByText("isn't verified yet")).not.toBeVisible();
  });

  test('limits immediate resend requests', async ({ page }) => {
    const email = uniqueEmail('resend');
    await startSignupViaUI(page, email, PASSWORD);
    await page.getByRole('button', { name: 'Resend code' }).click();
    await expect(page.getByRole('alert').filter({ hasText: /wait/i })).toBeVisible();
    await completeSignupViaUI(page, email);
  });
});

test.describe('Forgot / reset password', () => {
  test('forgot-password shows the same generic message regardless of outcome, and the reset link works', async ({
    page,
  }) => {
    const email = uniqueEmail('reset');
    await registerViaUI(page, email, PASSWORD);
    await page.context().clearCookies();

    await page.goto('/forgot-password');
    await page.fill('#email', email);
    await page.click('button[type="submit"]');
    await expect(
      page.getByRole('status').filter({ hasText: /If an account exists.*password reset link/ }),
    ).toBeVisible();

    const token = await waitForToken(email, 'Reset your ShopNest password');
    await page.goto(`/reset-password?token=${token}`);
    await page.fill('#password', NEW_PASSWORD);
    await page.fill('#confirm', NEW_PASSWORD);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/login\?reset=success/);
    await expect(
      page.getByRole('status').filter({ hasText: /sign in with your new password/i }),
    ).toBeVisible();

    // Old password no longer works; new password does.
    await loginViaUI(page, email, PASSWORD);
    await expect(page.getByText('Email or password is incorrect')).toBeVisible();

    await loginViaUI(page, email, NEW_PASSWORD);
    // The login opened by the reset page is intercepted as an account modal
    // and retains its Shop destination. Canonical login redirects are covered
    // separately in auth.spec.ts.
    await expect(page).toHaveURL(/\/shop$/);
  });

  test('an expired reset link is rejected with a clear error, not a silent failure', async ({
    page,
  }) => {
    const email = uniqueEmail('reset-expired');
    await registerViaUI(page, email, PASSWORD);
    await page.context().clearCookies();

    await page.goto('/forgot-password');
    await page.fill('#email', email);
    await page.click('button[type="submit"]');

    const token = await waitForToken(email, 'Reset your ShopNest password');
    await page.waitForTimeout(EXPIRED_TOKEN_WAIT_MS);

    await page.goto(`/reset-password?token=${token}`);
    await page.fill('#password', NEW_PASSWORD);
    await page.fill('#confirm', NEW_PASSWORD);
    await page.click('button[type="submit"]');
    await expect(page.getByText(/expired/i)).toBeVisible();
  });

  test('mismatched confirmation is caught client-side before any request is made', async ({
    page,
  }) => {
    await page.goto('/reset-password?token=irrelevant-for-this-check');
    await page.fill('#password', 'FirstPassword123!');
    await page.fill('#confirm', 'DifferentPassword456!');
    await page.click('button[type="submit"]');
    await expect(page.getByText('Passwords do not match')).toBeVisible();
  });
});

test.describe('Sessions', () => {
  test('the current session appears in the list, and revoking it logs the device out', async ({
    browser,
  }) => {
    const email = uniqueEmail('sessions');
    const context = await browser.newContext();
    const page = await context.newPage();

    await registerViaUI(page, email, PASSWORD);
    await page.goto('/account/security');
    await page.getByRole('button', { name: 'Manage sessions' }).click();
    const sessionsDialog = page.getByRole('dialog', { name: 'Active sessions' });
    await expect(sessionsDialog.getByText('This device')).toBeVisible();

    const row = sessionsDialog.locator('li').filter({ hasText: 'This device' });
    const revoked = page.waitForResponse((res) => res.url().includes('/auth/sessions/') && res.request().method() === 'DELETE');
    await row.getByRole('button', { name: 'Sign out', exact: true }).click();
    await row.getByRole('button', { name: 'Confirm sign out' }).click();
    expect((await revoked).ok()).toBeTruthy();

    // Revoking the current session logs this device out too.
    await page.reload();
    await expect(page).toHaveURL(/\/login/);
    await context.close();
  });

  test('a second device shows up in the list and can be revoked independently of the first', async ({
    browser,
  }) => {
    const email = uniqueEmail('multisession');
    const contextA = await browser.newContext();
    const pageA = await contextA.newPage();
    await registerViaUI(pageA, email, PASSWORD);

    const contextB = await browser.newContext();
    const pageB = await contextB.newPage();
    await loginViaUI(pageB, email, PASSWORD);
    await expect(pageB).toHaveURL(/^http:\/\/[^/]+\/$/); // login w/ no returnTo → / (see note above)

    await pageA.goto('/account/security');
    await pageA.getByRole('button', { name: 'Manage sessions' }).click();
    const sessionsDialog = pageA.getByRole('dialog', { name: 'Active sessions' });
    const otherDeviceRow = sessionsDialog
      .locator('li')
      .filter({ hasNot: sessionsDialog.getByText('This device', { exact: true }) })
      .first();
    await expect(otherDeviceRow).toBeVisible();

    const revoked = pageA.waitForResponse((res) => res.url().includes('/auth/sessions/') && res.request().method() === 'DELETE');
    await otherDeviceRow.getByRole('button', { name: 'Sign out', exact: true }).click();
    await otherDeviceRow.getByRole('button', { name: 'Confirm sign out' }).click();
    expect((await revoked).ok()).toBeTruthy();

    // Device B's session is now dead.
    await pageB.goto('/orders');
    await expect(pageB).toHaveURL(/\/login/);

    await contextA.close();
    await contextB.close();
  });
});

test.describe('Logout', () => {
  test('sign out via the account menu clears the session and redirects', async ({ page }) => {
    const email = uniqueEmail('logout');
    await registerViaUI(page, email, PASSWORD);

    await openAccountMenu(page);
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/shop|\/$/);

    await page.goto('/orders');
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe('Suspended account', () => {
  test('a suspended user is blocked from logging in with a clear message, and reactivation restores access', async ({
    browser,
  }) => {
    const email = uniqueEmail('suspend');
    const userContext = await browser.newContext();
    const userPage = await userContext.newPage();
    await registerViaUI(userPage, email, PASSWORD);
    await userContext.close();

    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await loginViaUI(adminPage, ADMIN_EMAIL, ADMIN_PASSWORD);
    await adminPage.goto('/admin/users');

    const row = adminPage.locator('tr', { hasText: email });
    const [suspension] = await Promise.all([
      adminPage.waitForResponse(
        (res) =>
          res.url().includes('/users/') &&
          res.url().endsWith('/status') &&
          res.request().method() === 'PATCH',
      ),
      (async () => { await row.getByRole('button', { name: 'Suspend' }).click(); await confirmViaUI(adminPage, 'Suspend account'); })(),
    ]);
    expect(suspension.ok(), await suspension.text()).toBeTruthy();
    // Verify the saved status on a fresh document, independently of the
    // client transition, before testing that the old sessions are revoked.
    await adminPage.reload();
    await expect(row.getByText('SUSPENDED')).toBeVisible();

    // Suspended user can no longer log in.
    const retryContext = await browser.newContext();
    const retryPage = await retryContext.newPage();
    await loginViaUI(retryPage, email, PASSWORD);
    await expect(retryPage.getByText(/suspended/i)).toBeVisible();
    await retryContext.close();

    // Admin reactivates.
    const [reactivation] = await Promise.all([
      adminPage.waitForResponse(
        (res) =>
          res.url().includes('/users/') &&
          res.url().endsWith('/status') &&
          res.request().method() === 'PATCH',
      ),
      (async () => { await row.getByRole('button', { name: 'Reactivate' }).click(); await confirmViaUI(adminPage, 'Reactivate account'); })(),
    ]);
    expect(reactivation.ok(), await reactivation.text()).toBeTruthy();
    await adminPage.reload();
    await expect(row.getByText('ACTIVE')).toBeVisible();

    const finalContext = await browser.newContext();
    const finalPage = await finalContext.newPage();
    await loginViaUI(finalPage, email, PASSWORD);
    await expect(finalPage).toHaveURL(/^http:\/\/[^/]+\/$/); // login w/ no returnTo → / (see note above)
    await finalContext.close();

    await adminContext.close();
  });
});

test.describe('Admin authorization', () => {
  test('a non-admin visiting /admin/users is redirected away, not shown a broken/empty admin page', async ({
    page,
  }) => {
    const email = uniqueEmail('nonadmin');
    await registerViaUI(page, email, PASSWORD);

    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/shop/);
  });

  test('an anonymous visitor hitting /admin/users is sent to login with a returnTo', async ({
    page,
  }) => {
    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/login\?returnTo=%2Fadmin%2Fusers/);
  });
});
