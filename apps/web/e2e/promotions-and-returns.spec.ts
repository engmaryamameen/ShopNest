import { test, expect, request as apiRequestModule } from '@playwright/test';
import { registerViaAPI, registerViaUI, loginViaUI } from './helpers/actions';
import { createPromotionViaUI, deactivatePromotionViaUI } from './helpers/promotions';

// Promotions and returns, driven through real UI interaction for the
// pieces actually under test. Service-level correctness (discount math,
// redemption limits, ownership isolation, inventory/refund atomicity) is
// already covered by promotions.service.spec.ts / returns.service.spec.ts
// / orders.service.spec.ts and the multi-vendor concurrency integration
// test — this suite exists to catch rendering/click-through wiring bugs
// those can't.

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'admin@shopnest.dev';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'Admin@ShopNest2025!';
const PASSWORD = 'Str0ngPassw0rd!23';
const API_URL = process.env.API_URL ?? 'http://localhost:3001';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`;
}

function uniqueCode(prefix: string): string {
  return `${prefix}${Date.now()}`.toUpperCase().slice(0, 20);
}

test.describe('Promotions and returns', () => {
  test('cart promo code: applying shows a discount, removing clears it', async ({ page }) => {
    // Setup a platform promotion via the API — creating one is Admin UI's
    // own concern, covered in the promotions-management test below.
    const admin = await apiRequestModule.newContext({ baseURL: API_URL });
    const loginRes = await admin.post('/auth/login', {
      headers: { Origin: process.env.WEB_URL ?? 'http://localhost:3000' },
      data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
    });
    expect(
      loginRes.ok(),
      `Admin login failed (${loginRes.status()}): ${await loginRes.text()}`,
    ).toBeTruthy();

    const code = uniqueCode('E2ECART');
    const promoRes = await admin.post('/admin/promotions', {
      headers: { Origin: process.env.WEB_URL ?? 'http://localhost:3000' },
      data: {
        code,
        type: 'PERCENT',
        value: 10,
        startsAt: '2020-01-01T00:00:00.000Z',
        endsAt: '2099-01-01T00:00:00.000Z',
      },
    });
    expect(promoRes.ok()).toBeTruthy();
    await admin.dispose();

    const email = uniqueEmail('promo-cart-e2e');
    await registerViaUI(page, email, PASSWORD);

    const productsRes = await page.request.get(`${API_URL}/products?q=Headphones`);
    const product = (await productsRes.json()).data.items[0];
    const add = await page.request.put(`${API_URL}/cart/items`, {
      headers: { Origin: process.env.WEB_URL ?? 'http://localhost:3000' },
      data: { vendorOfferId: product.offerId, quantity: 1 },
    });
    expect(add.ok(), await add.text()).toBeTruthy();

    await page.goto('/checkout');
    await page.getByPlaceholder('Enter discount code').fill(code);
    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes('/cart/promotion') && res.request().method() === 'POST',
      ),
      page.getByRole('button', { name: 'Apply' }).click(),
    ]);

    await expect(page.getByText(code, { exact: false })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText('Subtotal')).toBeVisible();

    await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes('/cart/promotion') && res.request().method() === 'DELETE',
      ),
      page.getByRole('button', { name: 'Remove', exact: true }).click(),
    ]);
    await expect(page.getByPlaceholder('Enter discount code')).toBeVisible({ timeout: 10_000 });
  });

  test('a delivered order can be returned by the customer and approved by an admin through the UI', async ({
    page,
    browser,
  }) => {
    const buyerEmail = uniqueEmail('return-e2e');
    await registerViaUI(page, buyerEmail, PASSWORD);

    const productsRes = await page.request.get(`${API_URL}/products?q=Headphones`);
    const product = (await productsRes.json()).data.items[0];
    const add = await page.request.put(`${API_URL}/cart/items`, {
      headers: { Origin: process.env.WEB_URL ?? 'http://localhost:3000' },
      data: { vendorOfferId: product.offerId, quantity: 1 },
    });
    expect(add.ok(), await add.text()).toBeTruthy();
    const cartRes = await page.request.get(`${API_URL}/cart`);
    expect(cartRes.ok(), await cartRes.text()).toBeTruthy();
    const cart = (await cartRes.json()).data;
    const deliveryRes = await page.request.get(`${API_URL}/cart/fulfillment?postalCode=12345`);
    expect(deliveryRes.ok(), await deliveryRes.text()).toBeTruthy();
    const delivery = (await deliveryRes.json()).data;
    const checkoutRes = await page.request.post(`${API_URL}/orders/checkout`, {
      headers: { Origin: process.env.WEB_URL ?? 'http://localhost:3000' },
      data: {
        idempotencyKey: crypto.randomUUID(), paymentMethod: 'CASH',
        contact: { name: 'Return buyer', email: buyerEmail, phone: '+14155552671', address: '1 Test Street' },
        fulfillment: { postalCode: '12345', selections: delivery.map((group: { vendorId: string }) => ({ vendorId: group.vendorId, method: 'DELIVERY' })) },
        expectedTotalCents: cart.pricing.totalCents + delivery.reduce((total: number, group: { delivery: { feeCents: number } }) => total + group.delivery.feeCents, 0),
      },
    });
    expect(checkoutRes.ok(), await checkoutRes.text()).toBeTruthy();
    const orderId = (await checkoutRes.json()).data.id as string;
    await page.goto(`/orders/${orderId}`);

    // Advance to DELIVERED — order-status transitions are an admin
    // action, not something this test is exercising.
    const admin = await apiRequestModule.newContext({ baseURL: API_URL });
    const loginRes = await admin.post('/auth/login', {
      headers: { Origin: process.env.WEB_URL ?? 'http://localhost:3000' },
      data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
    });
    expect(
      loginRes.ok(),
      `Admin login failed (${loginRes.status()}): ${await loginRes.text()}`,
    ).toBeTruthy();
    for (const status of ['CONFIRMED', 'SHIPPED', 'DELIVERED']) {
      const res = await admin.patch(`/admin/orders/${orderId}/status`, {
        headers: { Origin: process.env.WEB_URL ?? 'http://localhost:3000' },
        data: { status },
      });
      expect(res.ok()).toBeTruthy();
    }
    await admin.dispose();

    // Real thing under test: request a return through the order page.
    await page.reload();
    await page.getByRole('button', { name: 'Request return' }).click();
    await page.getByRole('combobox').selectOption('DEFECTIVE');
    const [requested] = await Promise.all([
      page.waitForResponse(
        (res) => res.url().includes('/returns') && res.request().method() === 'POST',
      ),
      page.getByRole('button', { name: 'Submit request' }).click(),
    ]);
    expect(requested.ok(), await requested.text()).toBeTruthy();
    await page.reload();
    await expect(page.getByText('Return requested')).toBeVisible({ timeout: 10_000 });

    // Admin approves it, in its own browser context/session.
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await loginViaUI(adminPage, ADMIN_EMAIL, ADMIN_PASSWORD);
    await adminPage.goto('/admin/returns');
    const row = adminPage.getByRole('row', { name: new RegExp(buyerEmail) });
    await expect(row).toBeVisible({ timeout: 10_000 });
    const [approved] = await Promise.all([
      adminPage.waitForResponse(
        (res) => res.url().includes('/admin/returns/') && res.url().includes('/approve'),
      ),
      row.getByRole('button', { name: 'Approve' }).click(),
    ]);
    expect(approved.ok(), await approved.text()).toBeTruthy();
    await adminPage.reload();
    await expect(
      adminPage.getByRole('row', { name: new RegExp(buyerEmail) }).getByText('REFUNDED'),
    ).toBeVisible({
      timeout: 10_000,
    });
    await adminContext.close();
  });

  test('vendor and admin can each create and deactivate a promotion through their own dashboard', async ({
    page,
    browser,
  }) => {
    // Vendor side — apply, admin-approve (API setup), then the real UI
    // flow: create a promotion, see it listed, deactivate it.
    const vendorEmail = uniqueEmail('promo-vendor-e2e');
    const setupCtx = await apiRequestModule.newContext({ baseURL: API_URL });
    await registerViaAPI(setupCtx, vendorEmail, PASSWORD);
    const applyRes = await setupCtx.post('/vendor/apply', {
      headers: { Origin: process.env.WEB_URL ?? 'http://localhost:3000' },
      data: { name: `Promo Vendor ${Date.now()}`, contactEmail: vendorEmail },
    });
    expect(applyRes.ok(), await applyRes.text()).toBeTruthy();
    const vendorId = (await applyRes.json()).data.id;
    const vendorCookies = (await setupCtx.storageState()).cookies;
    await setupCtx.dispose();

    const admin = await apiRequestModule.newContext({ baseURL: API_URL });
    const loginRes = await admin.post('/auth/login', {
      headers: { Origin: process.env.WEB_URL ?? 'http://localhost:3000' },
      data: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
    });
    expect(loginRes.ok(), await loginRes.text()).toBeTruthy();
    const approval = await admin.patch(`/admin/vendors/${vendorId}/approve`, {
      headers: { Origin: process.env.WEB_URL ?? 'http://localhost:3000' },
    });
    expect(approval.ok(), await approval.text()).toBeTruthy();

    await page.context().addCookies(vendorCookies);
    await page.goto('/vendor/promotions');
    await expect(page.getByRole('heading', { name: 'Promotions' })).toBeVisible({
      timeout: 10_000,
    });

    const vendorCode = uniqueCode('VE2E');
    await createPromotionViaUI(page, 'vendor', vendorCode, '5');
    await deactivatePromotionViaUI(page, vendorCode);

    // Admin side — same flow, PLATFORM scope, its own session.
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await loginViaUI(adminPage, ADMIN_EMAIL, ADMIN_PASSWORD);
    await adminPage.goto('/admin/promotions');

    const adminCode = uniqueCode('AE2E');
    await createPromotionViaUI(adminPage, 'admin', adminCode, '15');
    await deactivatePromotionViaUI(adminPage, adminCode);

    await admin.dispose();
    await adminContext.close();
  });
});
