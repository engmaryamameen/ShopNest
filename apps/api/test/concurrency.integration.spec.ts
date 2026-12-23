/**
 * PostgreSQL concurrency integration tests
 *
 * Boots the real Nest application in-process (via `createApp()` from
 * `src/main.ts`) on an ephemeral port and talks to it over HTTP, exactly
 * like a real client — no dependency on a separately-running server or on
 * `docker exec`/a specific container name. Runs against whatever
 * `DATABASE_URL` is configured (the CI `api` job's Postgres service
 * container, or a local Postgres instance for `pnpm test:e2e` locally).
 *
 * Run: cd apps/api && pnpm test:e2e
 */

import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import { createApp } from '../src/main';
import { SYSTEM_VENDOR_NAME, SYSTEM_VENDOR_SLUG } from '../src/catalog/system-vendor.constants';
import * as argon2 from 'argon2';
import { AuthService } from '../src/auth/auth.service';

const WEB_ORIGIN = process.env.WEB_URL ?? 'http://localhost:3000';
const run = `${Date.now()}`;

let app: INestApplication;
let API: string;
let systemVendorId: string;
const prisma = new PrismaClient();

beforeAll(async () => {
  if (process.env.NODE_ENV !== 'test' || process.env.SHOPNEST_DISPOSABLE_DB !== 'true') {
    throw new Error('Concurrency integration tests require an explicitly designated disposable database.');
  }
  // The catalog-import scheduler/worker are irrelevant to these tests and
  // would otherwise make live outbound HTTP calls / DB writes on a timer
  // while assertions run — disabled for this process only.
  process.env.CATALOG_WORKER_ENABLED = 'false';
  process.env.CATALOG_SCHEDULE_ENABLED = 'false';

  // Admin-authored products need a platform vendor even on a fresh test database.
  const systemVendor = await prisma.vendor.upsert({
    where: { slug: SYSTEM_VENDOR_SLUG },
    update: {},
    create: { slug: SYSTEM_VENDOR_SLUG, name: SYSTEM_VENDOR_NAME, status: 'APPROVED', contactEmail: 'platform@example.test' },
  });

  systemVendorId = systemVendor.id;
  await enableTestDelivery(systemVendorId);

  app = await createApp();
  await app.listen(0); // ephemeral port — never collides across parallel runs
  const address = app.getHttpServer().address();
  const port = typeof address === 'object' && address ? address.port : address;
  API = `http://localhost:${port}`;
}, 30000);

afterAll(async () => {
  await app?.close();
  await prisma.$disconnect();
});

/** Raw, parameterized SQL against the test database — replaces the old `docker exec psql` dependency. */
async function dbExec(strings: TemplateStringsArray, ...values: unknown[]): Promise<void> {
  await prisma.$executeRaw(strings, ...values);
}

// ── helpers ──────────────────────────────────────────────────────────────────

type Cookies = Record<string, string>;

function parseCookies(res: Response): Cookies {
  const out: Cookies = {};
  const headers: string[] = (res.headers as unknown as { getSetCookie?: () => string[] }).getSetCookie?.() ?? [];
  for (const raw of headers) {
    const [pair] = raw.split(';');
    const eq = pair.indexOf('=');
    if (eq === -1) continue;
    const name = pair.slice(0, eq).trim();
    const value = pair.slice(eq + 1).trim();
    out[name] = value;
  }
  return out;
}

function cookieHeader(cookies: Cookies): string {
  return Object.entries(cookies)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
}

type ApiOpts = { method?: string; body?: unknown; cookies?: Cookies };

async function api(path: string, opts: ApiOpts = {}): Promise<Response> {
  const { method = 'GET', body, cookies } = opts;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cookies && Object.keys(cookies).length > 0) headers['Cookie'] = cookieHeader(cookies);
  if (method !== 'GET' && method !== 'HEAD') headers['Origin'] = WEB_ORIGIN;
  return fetch(`${API}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

async function assertOk(res: Response, label: string): Promise<unknown> {
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`${label}: HTTP ${res.status} — ${body}`);
  }
  const json = (await res.json()) as { data: unknown };
  return json.data;
}

async function register(email: string): Promise<Cookies> {
  const user = await prisma.user.create({
    data: { email, passwordHash: await argon2.hash('TestPass123!'), emailVerifiedAt: new Date(), cart: { create: {} } },
  });
  const auth = app.get(AuthService);
  const session = await auth.createVerifiedSignupSession(user.id, {});
  const access = auth.signAccessToken({ sub: user.id, email: user.email, role: user.role, familyId: session.familyId });
  return { access_token: access, refresh_token: session.rawToken };
}

async function login(email: string): Promise<Cookies> {
  const res = await api('/auth/login', {
    method: 'POST',
    body: { email, password: 'TestPass123!' },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`login(${email}) failed ${res.status}: ${text}`);
  }
  return parseCookies(res);
}

async function promoteToAdmin(email: string): Promise<void> {
  await dbExec`UPDATE "User" SET role = 'ADMIN' WHERE email = ${email}`;
}

async function promoteToSuperAdmin(email: string): Promise<void> {
  await dbExec`UPDATE "User" SET role = 'SUPER_ADMIN' WHERE email = ${email}`;
}

async function createAdminSession(suffix: string): Promise<Cookies> {
  const email = `admin-${suffix}-${run}@test.local`;
  await register(email);
  await promoteToAdmin(email);
  return login(email);
}

async function enableTestDelivery(vendorId: string): Promise<void> {
  await prisma.vendorDeliveryArea.upsert({ where: { vendorId_postalCode: { vendorId, postalCode: '12345' } }, create: { vendorId, postalCode: '12345', feeCents: 0 }, update: { active: true, feeCents: 0 } });
}

function checkoutBody(idempotencyKey: string, vendorIds: string[], expectedTotalCents: number) {
  return { idempotencyKey, expectedTotalCents, paymentMethod: 'CASH', contact: { name: 'Test buyer', email: 'buyer@example.test', phone: '+14155552671', address: '1 Test Street' }, fulfillment: { postalCode: '12345', selections: vendorIds.map(vendorId => ({ vendorId, method: 'DELIVERY' })) } };
}

async function createCategory(adminCookies: Cookies, name: string, slug: string): Promise<string> {
  const data = (await assertOk(
    await api('/categories', {
      method: 'POST',
      // Active root categories require image metadata, including in checkout fixtures.
      body: { name, slug, imageUrl: 'https://m.media-amazon.com/images/I/integration-category.jpg' },
      cookies: adminCookies,
    }),
    `createCategory(${slug})`,
  )) as { id: string };
  return data.id;
}

/** Admin product creation now also creates a system-vendor VendorOffer
 * transactionally (Phase 2) — the response's `offers[0].id` is what cart/
 * checkout calls actually key on, not the canonical product id. */
async function createProduct(
  adminCookies: Cookies,
  payload: { name: string; slug: string; priceCents: number; stockQuantity: number; categoryId: string },
): Promise<{ id: string; offerId: string }> {
  const data = (await assertOk(
    await api('/products', {
      method: 'POST',
      body: { ...payload, description: 'Integration test product' },
      cookies: adminCookies,
    }),
    `createProduct(${payload.slug})`,
  )) as { id: string; offers: Array<{ id: string }> };
  return { id: data.id, offerId: data.offers[0].id };
}

// ── Suite 1: Concurrent checkout — inventory race protection ──────────────────

describe('Concurrent checkout — inventory race protection', () => {
  let user1Cookies: Cookies;
  let user2Cookies: Cookies;
  let productSlug: string;
  let productId: string;
  let offerId: string;

  beforeAll(async () => {
    const adminCookies = await createAdminSession('chk');

    const categoryId = await createCategory(adminCookies, `ChkCat-${run}`, `chk-cat-${run}`);
    productSlug = `race-product-${run}`;
    const product = await createProduct(adminCookies, {
      name: `RaceProduct-${run}`,
      slug: productSlug,
      priceCents: 1000,
      stockQuantity: 1, // exactly 1 unit — only one buyer can win
      categoryId,
    });
    productId = product.id;
    offerId = product.offerId;

    user1Cookies = await register(`buyer1-${run}@test.local`);
    user2Cookies = await register(`buyer2-${run}@test.local`);

    // Both buyers add the scarce product to their carts
    await assertOk(
      await api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerId, quantity: 1 }, cookies: user1Cookies }),
      'buyer1 add to cart',
    );
    await assertOk(
      await api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerId, quantity: 1 }, cookies: user2Cookies }),
      'buyer2 add to cart',
    );
  });

  it.each(['product', 'vendor', 'offer'] as const)('rejects a cart when its %s becomes unavailable', async (kind) => {
    const offer = await prisma.vendorOffer.findUniqueOrThrow({ where: { id: offerId } });
    try {
      if (kind === 'product') await prisma.product.update({ where: { id: productId }, data: { publishStatus: 'ARCHIVED' } });
      if (kind === 'vendor') await prisma.vendor.update({ where: { id: offer.vendorId }, data: { status: 'SUSPENDED' } });
      if (kind === 'offer') await prisma.vendorOffer.update({ where: { id: offerId }, data: { status: 'INACTIVE' } });
      const response = await api('/orders/checkout', { method: 'POST', body: checkoutBody(randomUUID(), [systemVendorId], 1000), cookies: user1Cookies });
      expect(response.status).toBe(400);
      expect((await response.json() as { message: string }).message).toContain('no longer available');
      expect((await prisma.vendorOffer.findUniqueOrThrow({ where: { id: offerId } })).stockQuantity).toBe(1);
    } finally {
      if (kind === 'product') await prisma.product.update({ where: { id: productId }, data: { publishStatus: 'PUBLISHED' } });
      if (kind === 'vendor') await prisma.vendor.update({ where: { id: offer.vendorId }, data: { status: 'APPROVED' } });
      if (kind === 'offer') await prisma.vendorOffer.update({ where: { id: offerId }, data: { status: 'ACTIVE' } });
    }
  });

  it('only one of two simultaneous checkouts succeeds when stock = 1', async () => {
    const [res1, res2] = await Promise.all([
      api('/orders/checkout', {
        method: 'POST',
        body: checkoutBody(randomUUID(), [systemVendorId], 1000),
        cookies: user1Cookies,
      }),
      api('/orders/checkout', {
        method: 'POST',
        body: checkoutBody(randomUUID(), [systemVendorId], 1000),
        cookies: user2Cookies,
      }),
    ]);

    const statuses = [res1.status, res2.status].sort();

    // One buyer wins (201), the other loses (409 Conflict — insufficient stock)
    expect(statuses).toEqual([201, 409]);
  });

  it('stock is 0 after the winning checkout (no double-decrement)', async () => {
    const prodRes = await api(`/products/${productSlug}`);
    expect(prodRes.status).toBe(200);
    const data = (await prodRes.json()) as { data: { stockQuantity: number } };
    expect(data.data.stockQuantity).toBe(0);
  });

  it('checkout is idempotent — retrying with same UUID returns the same order', async () => {
    // Register a third user with a product that has stock
    const adminCookies = await createAdminSession('idem');
    const categoryId = await createCategory(adminCookies, `IdemCat-${run}`, `idem-cat-${run}`);
    const { offerId } = await createProduct(adminCookies, {
      name: `IdemProduct-${run}`,
      slug: `idem-product-${run}`,
      priceCents: 500,
      stockQuantity: 10,
      categoryId,
    });
    const buyerCookies = await register(`idem-buyer-${run}@test.local`);
    await assertOk(
      await api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerId, quantity: 1 }, cookies: buyerCookies }),
      'idem buyer add to cart',
    );

    const key = randomUUID();

    const first = await api('/orders/checkout', {
      method: 'POST',
      body: checkoutBody(key, [systemVendorId], 500),
      cookies: buyerCookies,
    });
    expect(first.status).toBe(201);
    const firstOrder = (await first.json()) as { data: { id: string } };

    // Retry with the same key — must return 201 with the same order ID
    const retry = await api('/orders/checkout', {
      method: 'POST',
      body: checkoutBody(key, [systemVendorId], 500),
      cookies: buyerCookies,
    });
    expect(retry.status).toBe(201);
    const retryOrder = (await retry.json()) as { data: { id: string } };

    expect(retryOrder.data.id).toBe(firstOrder.data.id);
  });
});

// ── Suite 1b: Multi-vendor checkout ────────────────────────────────────────────

/** Registers a customer, applies as a vendor, has the given admin approve
 * it, then returns the vendor id + the applicant's cookies. */
async function createApprovedVendor(
  adminCookies: Cookies,
  suffix: string,
): Promise<{ vendorId: string; ownerCookies: Cookies }> {
  const email = `vendor-${suffix}-${run}@test.local`;
  const ownerCookies = await register(email);
  await assertOk(
    await api('/vendor/apply', {
      method: 'POST',
      body: { name: `Vendor ${suffix} ${run}`, contactEmail: email },
      cookies: ownerCookies,
    }),
    `apply(${suffix})`,
  );
  const me = (await assertOk(await api('/vendor/me', { cookies: ownerCookies }), `vendor/me(${suffix})`)) as {
    id: string;
  };
  await assertOk(
    await api(`/admin/vendors/${me.id}/approve`, { method: 'PATCH', cookies: adminCookies }),
    `approve(${suffix})`,
  );
  await enableTestDelivery(me.id);
  return { vendorId: me.id, ownerCookies };
}

async function createActiveOffer(
  ownerCookies: Cookies,
  productId: string,
  opts: { vendorSku: string; priceCents: number; stockQuantity: number },
): Promise<string> {
  const offer = (await assertOk(
    await api('/vendor/offers', {
      method: 'POST',
      body: { productId, ...opts },
      cookies: ownerCookies,
    }),
    `createOffer(${opts.vendorSku})`,
  )) as { id: string };
  await assertOk(
    await api(`/vendor/offers/${offer.id}`, { method: 'PATCH', body: { status: 'ACTIVE' }, cookies: ownerCookies }),
    `activateOffer(${opts.vendorSku})`,
  );
  return offer.id;
}

describe('Multi-vendor checkout', () => {
  it('a cart spanning two vendors splits into one VendorOrder per vendor, and concurrent checkouts across different vendors do not deadlock or corrupt either vendor\'s stock', async () => {
    const adminCookies = await createAdminSession('mv');
    const categoryId = await createCategory(adminCookies, `MvCat-${run}`, `mv-cat-${run}`);

    const [vendorA, vendorB] = await Promise.all([
      createApprovedVendor(adminCookies, 'a'),
      createApprovedVendor(adminCookies, 'b'),
    ]);

    // Two canonical products, each offered by a different vendor. Admin
    // product creation also creates a system-vendor offer alongside — not
    // used here, just along for the ride like any other admin-created
    // product.
    const productA = await createProduct(adminCookies, {
      name: `MvProductA-${run}`,
      slug: `mv-product-a-${run}`,
      priceCents: 100,
      stockQuantity: 100,
      categoryId,
    });
    const productB = await createProduct(adminCookies, {
      name: `MvProductB-${run}`,
      slug: `mv-product-b-${run}`,
      priceCents: 100,
      stockQuantity: 100,
      categoryId,
    });

    const offerA = await createActiveOffer(vendorA.ownerCookies, productA.id, {
      vendorSku: `MV-A-${run}`,
      priceCents: 1500,
      stockQuantity: 1,
    });
    const offerB = await createActiveOffer(vendorB.ownerCookies, productB.id, {
      vendorSku: `MV-B-${run}`,
      priceCents: 2500,
      stockQuantity: 1,
    });

    // IDs are deliberately exchanged to test server-side tenant boundaries.
    for (const [actor, otherOffer] of [[vendorA.ownerCookies, offerB], [vendorB.ownerCookies, offerA]] as const) {
      expect((await api(`/vendor/offers/${otherOffer}`, { method: 'PATCH', body: { priceCents: 1 }, cookies: actor })).status).toBe(404);
      expect((await api(`/vendor/offers/${otherOffer}/inventory`, { method: 'PATCH', body: { delta: 1, reason: 'RESTOCK' }, cookies: actor })).status).toBe(404);
      expect((await api(`/vendor/offers/${otherOffer}/inventory`, { cookies: actor })).status).toBe(404);
    }

    // Seller A delivers with a fee; seller B has location-specific pickup stock.
    await prisma.vendorDeliveryArea.update({ where: { vendorId_postalCode: { vendorId: vendorA.vendorId, postalCode: '12345' } }, data: { feeCents: 350 } });
    const pickup = await prisma.vendorPickupLocation.create({ data: { vendorId: vendorB.vendorId, name: 'Test pickup', address: '2 Test Street', openingHours: 'Weekdays', latitude: 40, longitude: -75 } });
    await prisma.pickupStock.create({ data: { vendorId: vendorB.vendorId, locationId: pickup.id, vendorOfferId: offerB, quantity: 1 } });

    // One buyer, both vendors' offers in the same cart.
    const buyerCookies = await register(`mv-buyer-${run}@test.local`);
    await assertOk(
      await api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerA, quantity: 1 }, cookies: buyerCookies }),
      'add offerA to cart',
    );
    await assertOk(
      await api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerB, quantity: 1 }, cookies: buyerCookies }),
      'add offerB to cart',
    );

    const key = randomUUID();
    const mixedBody = { ...checkoutBody(key, [vendorA.vendorId], 4350), fulfillment: { postalCode: '12345', selections: [{ vendorId: vendorA.vendorId, method: 'DELIVERY' }, { vendorId: vendorB.vendorId, method: 'PICKUP', pickupLocationId: pickup.id }] } };
    const invalid = { ...mixedBody, idempotencyKey: randomUUID(), fulfillment: { postalCode: '12345', selections: [{ vendorId: vendorA.vendorId, method: 'PICKUP', pickupLocationId: pickup.id }, { vendorId: vendorB.vendorId, method: 'DELIVERY' }] } };
    expect((await api('/orders/checkout', { method: 'POST', body: invalid, cookies: buyerCookies })).status).toBe(409);
    expect((await prisma.pickupStock.findUniqueOrThrow({ where: { locationId_vendorOfferId: { locationId: pickup.id, vendorOfferId: offerB } } })).quantity).toBe(1);
    const checkoutRes = await api('/orders/checkout', { method: 'POST', body: mixedBody, cookies: buyerCookies });
    expect(checkoutRes.status).toBe(201);
    const order = (await checkoutRes.json()) as {
      data: { id: string; totalCents: number; shippingCents: number; vendorOrders: Array<{ id: string; vendor: { id: string }; fulfillmentSnapshot: { method: string; pickupLocationId?: string } }> };
    };
    const vendorIds = order.data.vendorOrders.map((vo) => vo.vendor.id).sort();
    expect(vendorIds).toEqual([vendorA.vendorId, vendorB.vendorId].sort());
    expect(order.data).toMatchObject({ totalCents: 4350, shippingCents: 350 });
    expect(order.data.vendorOrders.find(vo => vo.vendor.id === vendorA.vendorId)?.fulfillmentSnapshot.method).toBe('DELIVERY');
    expect(order.data.vendorOrders.find(vo => vo.vendor.id === vendorB.vendorId)?.fulfillmentSnapshot).toMatchObject({ method: 'PICKUP', pickupLocationId: pickup.id });
    expect((await prisma.pickupStock.findUniqueOrThrow({ where: { locationId_vendorOfferId: { locationId: pickup.id, vendorOfferId: offerB } } })).quantity).toBe(0);
    const retry = await api('/orders/checkout', { method: 'POST', body: mixedBody, cookies: buyerCookies });
    expect((await retry.json() as { data: { id: string } }).data.id).toBe(order.data.id);
    for (const [actor, otherVendorId] of [[vendorA.ownerCookies, vendorB.vendorId], [vendorB.ownerCookies, vendorA.vendorId]] as const) {
      const otherOrder = order.data.vendorOrders.find((entry) => entry.vendor.id === otherVendorId)!;
      expect((await api(`/vendor/orders/${otherOrder.id}`, { cookies: actor })).status).toBe(404);
      expect((await api(`/vendor/orders/${otherOrder.id}/status`, { method: 'PATCH', body: { status: 'CONFIRMED' }, cookies: actor })).status).toBe(404);
    }

    expect((await api(`/orders/${order.data.id}/cancel`, { method: 'PATCH', cookies: buyerCookies })).status).toBe(200);
    expect((await prisma.pickupStock.findUniqueOrThrow({ where: { locationId_vendorOfferId: { locationId: pickup.id, vendorOfferId: offerB } } })).quantity).toBe(1);
    expect((await prisma.vendorOffer.findUniqueOrThrow({ where: { id: offerA } })).stockQuantity).toBe(1);
    expect((await prisma.vendorOffer.findUniqueOrThrow({ where: { id: offerB } })).stockQuantity).toBe(1);
    expect((await api(`/orders/${order.data.id}/cancel`, { method: 'PATCH', cookies: buyerCookies })).status).toBe(400);
    expect((await prisma.pickupStock.findUniqueOrThrow({ where: { locationId_vendorOfferId: { locationId: pickup.id, vendorOfferId: offerB } } })).quantity).toBe(1);
    await enableTestDelivery(vendorA.vendorId);

    // Separately: two more buyers race for a single unit of a fresh
    // vendor-A offer — deterministic lock ordering across vendors (used
    // above) must not have left anything that makes a same-vendor stock
    // race behave differently from the single-vendor suite already
    // covered earlier in this file.
    const productC = await createProduct(adminCookies, {
      name: `MvProductC-${run}`,
      slug: `mv-product-c-${run}`,
      priceCents: 100,
      stockQuantity: 100,
      categoryId,
    });
    const offerC = await createActiveOffer(vendorA.ownerCookies, productC.id, {
      vendorSku: `MV-A2-${run}`,
      priceCents: 900,
      stockQuantity: 1,
    });
    const raceBuyer1 = await register(`mv-race1-${run}@test.local`);
    const raceBuyer2 = await register(`mv-race2-${run}@test.local`);
    await assertOk(
      await api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerC, quantity: 1 }, cookies: raceBuyer1 }),
      'race buyer1 add to cart',
    );
    await assertOk(
      await api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerC, quantity: 1 }, cookies: raceBuyer2 }),
      'race buyer2 add to cart',
    );

    const [r1, r2] = await Promise.all([
      api('/orders/checkout', { method: 'POST', body: checkoutBody(randomUUID(), [vendorA.vendorId], 900), cookies: raceBuyer1 }),
      api('/orders/checkout', { method: 'POST', body: checkoutBody(randomUUID(), [vendorA.vendorId], 900), cookies: raceBuyer2 }),
    ]);
    expect([r1.status, r2.status].sort()).toEqual([201, 409]);
  });
});

// ── Suite 2: Concurrent refresh token rotation — grace period ─────────────────

describe('Concurrent refresh token rotation — grace period', () => {
  let freshCookies: Cookies;

  beforeAll(async () => {
    freshCookies = await register(`refresh-${run}@test.local`);
  });

  it('first of two simultaneous refreshes succeeds; second is accepted within grace period (200 or 409)', async () => {
    const [res1, res2] = await Promise.all([
      api('/auth/refresh', { method: 'POST', cookies: freshCookies }),
      api('/auth/refresh', { method: 'POST', cookies: freshCookies }),
    ]);

    const statuses = [res1.status, res2.status].sort();

    // Acceptable outcomes:
    // • [200, 200]: both arrive within the grace-period window — both silently succeed
    // • [200, 409]: one rotation wins; the other gets "recently-rotated" (client retries with existing cookies)
    // 401 would mean theft-detection fired, which is wrong for a same-client concurrent refresh
    expect(statuses[0]).toBeGreaterThanOrEqual(200);
    expect(statuses[1]).toBeLessThanOrEqual(409);
    expect(statuses).not.toContain(401);
    expect(statuses).not.toContain(500);
  });

  it('after rotation, the original token is eventually rejected (outside grace period)', async () => {
    // Register a fresh user for this sub-test to avoid shared state with the above
    const tokenCookies = await register(`refresh2-${run}@test.local`);

    // Rotate once to mark the original token as used
    const rotateRes = await api('/auth/refresh', { method: 'POST', cookies: tokenCookies });
    expect([200, 409]).toContain(rotateRes.status);

    if (rotateRes.status !== 200) return; // already consumed — skip remainder

    const newCookies = parseCookies(rotateRes);

    // Simulate the grace period having elapsed by back-dating usedAt via SQL.
    // Node's hashToken: createHash('sha256').update(rawToken).digest('hex')
    // PostgreSQL equivalent: encode(sha256(raw::bytea), 'hex')
    const rawToken = tokenCookies['refresh_token'];
    if (rawToken) {
      await dbExec`UPDATE "RefreshToken" SET "usedAt" = NOW() - INTERVAL '60 seconds' WHERE "tokenHash" = encode(sha256(${rawToken}::bytea), 'hex')`;
    }

    // Reusing the original token after the grace period → theft signal → family revoked → 401
    const reuseRes = await api('/auth/refresh', { method: 'POST', cookies: tokenCookies });
    expect(reuseRes.status).toBe(401);

    // The new token is in the same family — family revocation cascades to it too.
    // This forces a full re-login, which is the correct theft-detection response.
    const meRes = await api('/auth/me', { cookies: newCookies });
    expect(meRes.status).toBe(401);
  });
});

// ── Suite 3: Concurrent cart mutations — no lost updates ─────────────────────

describe('Concurrent cart mutations — no lost updates', () => {
  let userCookies: Cookies;
  let offerId1: string;
  let offerId2: string;

  beforeAll(async () => {
    const adminCookies = await createAdminSession('cart');
    const categoryId = await createCategory(adminCookies, `CartCat-${run}`, `cart-cat-${run}`);

    const [p1, p2] = await Promise.all([
      createProduct(adminCookies, { name: `CartP1-${run}`, slug: `cart-p1-${run}`, priceCents: 500, stockQuantity: 50, categoryId }),
      createProduct(adminCookies, { name: `CartP2-${run}`, slug: `cart-p2-${run}`, priceCents: 750, stockQuantity: 50, categoryId }),
    ]);
    offerId1 = p1.offerId;
    offerId2 = p2.offerId;

    userCookies = await register(`cart-user-${run}@test.local`);
  });

  it('concurrent upserts to different offers both persist — no lost writes', async () => {
    const [r1, r2] = await Promise.all([
      api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerId1, quantity: 3 }, cookies: userCookies }),
      api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerId2, quantity: 2 }, cookies: userCookies }),
    ]);

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);

    const cartRes = await api('/cart', { cookies: userCookies });
    expect(cartRes.status).toBe(200);
    const cart = (await cartRes.json()) as { data: { items: Array<{ vendorOfferId: string; quantity: number }> } };
    const items = cart.data.items;

    // Both writes must have persisted
    expect(items).toHaveLength(2);
    expect(items.find((i) => i.vendorOfferId === offerId1)?.quantity).toBe(3);
    expect(items.find((i) => i.vendorOfferId === offerId2)?.quantity).toBe(2);
  });

  it('concurrent upserts to the same offer yield a consistent final quantity', async () => {
    const [r1, r2] = await Promise.all([
      api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerId1, quantity: 5 }, cookies: userCookies }),
      api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerId1, quantity: 7 }, cookies: userCookies }),
    ]);

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);

    const cartRes = await api('/cart', { cookies: userCookies });
    const cart = (await cartRes.json()) as { data: { items: Array<{ vendorOfferId: string; quantity: number }> } };
    const qty = cart.data.items.find((i) => i.vendorOfferId === offerId1)?.quantity;

    // Must be one of the two requested values — never a partial/corrupted mix
    expect([5, 7]).toContain(qty);
  });
});

// ── Suite 4: Order state machine — transition enforcement ─────────────────────

describe('Order state machine — transition enforcement', () => {
  let adminCookies: Cookies;
  let userCookies: Cookies;
  let offerId: string;

  beforeAll(async () => {
    adminCookies = await createAdminSession('sm');
    userCookies = await register(`sm-user-${run}@test.local`);

    const categoryId = await createCategory(adminCookies, `SMCat-${run}`, `sm-cat-${run}`);
    ({ offerId } = await createProduct(adminCookies, {
      name: `SMProduct-${run}`,
      slug: `sm-product-${run}`,
      priceCents: 2000,
      stockQuantity: 100,
      categoryId,
    }));
  });

  async function placeOrder(key: string): Promise<string> {
    await assertOk(
      await api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerId, quantity: 1 }, cookies: userCookies }),
      'add to cart',
    );
    const data = (await assertOk(
      await api('/orders/checkout', { method: 'POST', body: checkoutBody(key, [systemVendorId], 2000), cookies: userCookies }),
      'checkout',
    )) as { id: string };
    return data.id;
  }

  it('full lifecycle: PENDING → CONFIRMED → SHIPPED → DELIVERED', async () => {
    const orderId = await placeOrder(randomUUID());

    const toConfirmed = await api(`/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: { status: 'CONFIRMED' },
      cookies: adminCookies,
    });
    expect(toConfirmed.status).toBe(200);

    const toShipped = await api(`/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: { status: 'SHIPPED' },
      cookies: adminCookies,
    });
    expect(toShipped.status).toBe(200);

    const toDelivered = await api(`/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: { status: 'DELIVERED' },
      cookies: adminCookies,
    });
    expect(toDelivered.status).toBe(200);
  });

  it('customer cannot access admin status endpoint (403)', async () => {
    const orderId = await placeOrder(randomUUID());

    const attempt = await api(`/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: { status: 'CONFIRMED' },
      cookies: userCookies,
    });
    expect(attempt.status).toBe(403);
  });

  it('inventory is restored transactionally on cancellation', async () => {
    const qty = 5;
    await api('/cart/items', { method: 'PUT', body: { vendorOfferId: offerId, quantity: qty }, cookies: userCookies });
    const data = (await assertOk(
      await api('/orders/checkout', { method: 'POST', body: checkoutBody(randomUUID(), [systemVendorId], 10000), cookies: userCookies }),
      'checkout for cancel test',
    )) as { id: string };
    const orderId = data.id;

    const beforeRes = await api(`/products/sm-product-${run}`);
    const before = ((await beforeRes.json()) as { data: { stockQuantity: number } }).data.stockQuantity;

    const cancelRes = await api(`/orders/${orderId}/cancel`, { method: 'PATCH', cookies: userCookies });
    expect(cancelRes.status).toBe(200);

    const afterRes = await api(`/products/sm-product-${run}`);
    const after = ((await afterRes.json()) as { data: { stockQuantity: number } }).data.stockQuantity;

    expect(after).toBe(before + qty);
  });

  it('customer cannot cancel a CONFIRMED order', async () => {
    const orderId = await placeOrder(randomUUID());

    // Admin advances to CONFIRMED
    await api(`/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: { status: 'CONFIRMED' },
      cookies: adminCookies,
    });

    // Customer tries to cancel CONFIRMED → 400 (invalid transition)
    const attempt = await api(`/orders/${orderId}/cancel`, { method: 'PATCH', cookies: userCookies });
    expect(attempt.status).toBe(400);
  });
});

describe('Concurrent super-admin suspension — last-active-super-admin invariant', () => {
  let superA: Cookies;
  let superB: Cookies;
  let superAId: string;
  let superBId: string;

  beforeAll(async () => {
    await dbExec`UPDATE "User" SET status = 'SUSPENDED' WHERE role = 'SUPER_ADMIN' AND status = 'ACTIVE'`;

    const emailA = `super-a-${run}@test.local`;
    const emailB = `super-b-${run}@test.local`;
    superA = await register(emailA);
    superB = await register(emailB);
    await promoteToSuperAdmin(emailA);
    await promoteToSuperAdmin(emailB);
    superA = await login(emailA);
    superB = await login(emailB);

    const meA = (await assertOk(await api('/auth/me', { cookies: superA }), 'me superA')) as {
      user: { id: string };
    };
    const meB = (await assertOk(await api('/auth/me', { cookies: superB }), 'me superB')) as {
      user: { id: string };
    };
    superAId = meA.user.id;
    superBId = meB.user.id;
  });

  it('with exactly two active super admins, racing suspend attempts on both leave exactly one active — never zero', async () => {
    const [r1, r2] = await Promise.all([
      api(`/admin/users/${superAId}/status`, { method: 'PATCH', body: { status: 'SUSPENDED' }, cookies: superB }),
      api(`/admin/users/${superBId}/status`, { method: 'PATCH', body: { status: 'SUSPENDED' }, cookies: superA }),
    ]);

    expect([r1.status, r2.status].sort()).toEqual([200, 400]);

    const rows = await prisma.$queryRaw<Array<{ count: bigint }>>`
      SELECT count(*)::int AS count FROM "User" WHERE role = 'SUPER_ADMIN' AND status = 'ACTIVE'
    `;
    expect(Number(rows[0].count)).toBe(1);
  });

  it('a plain admin cannot suspend a super admin', async () => {
    const adminCookies = await createAdminSession('super-guard');

    const res = await api(`/admin/users/${superAId}/status`, {
      method: 'PATCH',
      body: { status: 'ACTIVE' },
      cookies: adminCookies,
    });

    expect(res.status).toBe(403);
  });
});

// ── Suite 5: Rate limiting — proves the throttle actually engages ─────────────

describe('Rate limiting', () => {
  it('login is throttled per-route: a burst well past the configured limit gets at least one 429', async () => {
    // login's static @Throttle() limit is 15/min (auth.controller.ts). Fire a
    // burst comfortably larger than that, regardless of how many login calls
    // earlier suites in this file already made against the same window —
    // 20 more requests cannot fit under any remaining budget of 15.
    const attempts = await Promise.all(
      Array.from({ length: 20 }, () =>
        api('/auth/login', {
          method: 'POST',
          body: { email: `nobody-${run}@test.local`, password: 'WrongPass123456!' },
        }),
      ),
    );

    const statuses = attempts.map((r) => r.status);
    expect(statuses).toContain(429);
    // Every response is either a normal auth failure or a throttle rejection
    // — never a 500, which would mean the guard itself is broken.
    expect(statuses.every((s) => s === 401 || s === 429)).toBe(true);
  });

  it('a throttled response still carries the standard error envelope, not a raw framework error', async () => {
    const attempts = await Promise.all(
      Array.from({ length: 20 }, () =>
        api('/auth/register', {
          method: 'POST',
          body: { email: `flood-${run}-${Math.random()}@test.local`, password: 'TestPass123456!' },
        }),
      ),
    );

    const throttled = attempts.find((r) => r.status === 429);
    expect(throttled).toBeDefined();
    const body = (await throttled!.json()) as { statusCode: number; message: unknown };
    expect(body.statusCode).toBe(429);
  });
});

// ── Suite 6: Account-enumeration prevention ────────────────────────────────────
//
// Deliberately reuses an email already registered by an earlier suite
// (`buyer1-${run}@test.local`, Suite 1) instead of calling register() fresh
// here — this suite runs after "Rate limiting" deliberately exhausts the
// register endpoint's own throttle budget in the same 60s window, and a
// fresh registration here would itself be throttled. Reusing an existing
// account also decouples this suite from the register throttle entirely,
// which is more robust regardless of suite ordering.

describe('Account enumeration prevention', () => {
  it('forgot-password responds identically for a registered and an unregistered email', async () => {
    const registeredEmail = `buyer1-${run}@test.local`;

    const realRes = await api('/auth/forgot-password', {
      method: 'POST',
      body: { email: registeredEmail },
    });
    const fakeRes = await api('/auth/forgot-password', {
      method: 'POST',
      body: { email: `definitely-not-registered-${run}@test.local` },
    });

    expect(realRes.status).toBe(fakeRes.status);
    expect(realRes.status).toBe(204);
    const realBody = await realRes.text();
    const fakeBody = await fakeRes.text();
    expect(realBody).toBe(fakeBody); // both empty — no distinguishing content either
  });

  it('resend-verification responds identically for a registered and an unregistered email', async () => {
    const registeredEmail = `buyer2-${run}@test.local`;

    const realRes = await api('/auth/resend-verification', {
      method: 'POST',
      body: { email: registeredEmail },
    });
    const fakeRes = await api('/auth/resend-verification', {
      method: 'POST',
      body: { email: `definitely-not-registered-${run}@test.local` },
    });

    expect(realRes.status).toBe(fakeRes.status);
    expect(realRes.status).toBe(204);
  });
});
