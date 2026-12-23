import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createApp } from '../src/main';
import { AuthService } from '../src/auth/auth.service';
import { RecommendationEventsService } from '../src/recommendations/recommendation-events.service';
import { loadCatalogSnapshot } from '../src/recommendations/catalog-snapshot';
import { buildContentModel } from '../src/recommendations/content-model';
import { activateModel, saveModel } from '../src/recommendations/model-artifacts';

// These are explicit test fixtures, never shopper or production evidence.
const db = new PrismaClient();
let app: INestApplication, base: string, directory: string, accountCookie: string;
let seed: { id: string; slug: string }, boughtId: string, beautyPeerId: string;
const unavailable = new Set<string>();
const vendors: string[] = [];
const origin = process.env.WEB_URL ?? 'http://localhost:3000';
const headers = { 'Content-Type': 'application/json', Origin: origin };
async function response(path: string, body?: unknown, extra: Record<string, string> = {}) {
  return fetch(`${base}${path}`, { method: body === undefined ? 'GET' : 'POST', headers: { ...headers, ...extra }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
}
async function data(path: string, body?: unknown, extra?: Record<string, string>) {
  const result = await response(path, body, extra);
  const json = await result.json();
  if (!result.ok) throw new Error(`${result.status}: ${JSON.stringify(json)}`);
  return json.data;
}
beforeAll(async () => {
  if (process.env.NODE_ENV !== 'test' || process.env.SHOPNEST_DISPOSABLE_DB !== 'true' || !/\/shopnest_recommendations_test_[a-zA-Z0-9_]+(?:\?|$)/.test(process.env.DATABASE_URL ?? '')) throw new Error('A dedicated disposable recommendations database is required');
  process.env.CATALOG_WORKER_ENABLED = 'false'; process.env.CATALOG_SCHEDULE_ENABLED = 'false';
  directory = await mkdtemp(join(tmpdir(), 'shopnest-recommendations-'));
  process.env.RECOMMENDATIONS_MODEL_DIR = directory;
  process.env.RECOMMENDATIONS_MODE = 'tfidf';
  const suffix = randomUUID();
  const department = await db.category.create({ data: { name: `Appliances ${suffix}`, slug: `appliances-${suffix}` } });
  const category = await db.category.create({ data: { name: `Fans ${suffix}`, slug: `fans-${suffix}`, parentId: department.id } });
  const hiddenCategory = await db.category.create({ data: { name: `Hidden fans ${suffix}`, slug: `hidden-${suffix}`, parentId: department.id } });
  const beauty = await db.category.create({ data: { name: `Beauty ${suffix}`, slug: `beauty-${suffix}` } });
  const skin = await db.category.create({ data: { name: `Skin care ${suffix}`, slug: `skin-${suffix}`, parentId: beauty.id } });
  for (let index = 0; index < 3; index++) {
    const vendor = await db.vendor.create({ data: { name: `Fixture seller ${index}`, slug: `seller-${index}-${suffix}`, contactEmail: 'fixture@example.invalid', status: 'APPROVED', deliveryAreas: { create: { postalCode: index === 1 ? '54321' : '12345', feeCents: 0 } } } });
    vendors.push(vendor.id);
  }
  const makeProduct = async (name: string, options: { categoryId?: string; stock?: number; vendorId?: string; status?: 'ACTIVE' | 'DRAFT' } = {}) => db.product.create({ data: {
    name, slug: `${randomUUID()}-${suffix}`, description: name, categoryId: options.categoryId ?? category.id, publishStatus: 'PUBLISHED',
    offers: { create: { vendorId: options.vendorId ?? vendors[0], vendorSku: randomUUID(), priceCents: 1000, stockQuantity: options.stock ?? 20, status: options.status ?? 'ACTIVE' } },
  }, include: { offers: true } });
  seed = await makeProduct('Quiet desk cooling fan source');
  for (let index = 0; index < 9; index++) await makeProduct(`Quiet desk cooling fan model${index}`, { vendorId: vendors[index % 3] });
  const retired = await makeProduct('Quiet desk cooling fan archived'); unavailable.add(retired.id);
  const noStock = await makeProduct('Quiet desk cooling fan no stock', { stock: 0 }); unavailable.add(noStock.id);
  const draftOffer = await makeProduct('Quiet desk cooling fan inactive offer', { status: 'DRAFT' }); unavailable.add(draftOffer.id);
  const suspended = await db.vendor.create({ data: { name: 'Suspended fixture', slug: `suspended-${suffix}`, contactEmail: 'fixture@example.invalid', status: 'SUSPENDED' } });
  const banned = await makeProduct('Quiet desk cooling fan suspended seller', { vendorId: suspended.id }); unavailable.add(banned.id);
  const hidden = await makeProduct('Quiet desk cooling fan hidden ancestor', { categoryId: hiddenCategory.id }); unavailable.add(hidden.id);
  const duplicate = await makeProduct('Quiet desk cooling fan source'); unavailable.add(duplicate.id);
  const bought = await makeProduct('Gentle face moisturizing cream source', { categoryId: skin.id }); boughtId = bought.id; unavailable.add(bought.id);
  const beautyPeer = await makeProduct('Gentle face moisturizing cream alternative', { categoryId: skin.id }); beautyPeerId = beautyPeer.id; unavailable.add(beautyPeer.id);
  const user = await db.user.create({ data: { email: `${suffix}@example.invalid`, passwordHash: 'test fixture only', emailVerifiedAt: new Date(), cart: { create: {} } } });
  const orderId = randomUUID(), vendorOrderId = randomUUID();
  await db.$transaction(async tx => {
    await tx.order.create({ data: { id: orderId, userId: user.id, status: 'DELIVERED', totalCents: 1000, idempotencyKey: randomUUID(), checkoutDetails: { paymentStatus: 'PAID' } } });
    await tx.vendorOrder.create({ data: { id: vendorOrderId, orderId, vendorId: vendors[0], status: 'DELIVERED', subtotalCents: 1000 } });
    await tx.orderItem.create({ data: { orderId, vendorOrderId, vendorOfferId: bought.offers[0].id, quantity: 1, unitPriceCents: 1000, productName: bought.name, productSlug: bought.slug, vendorName: 'Fixture seller 0' } });
  });
  const otherUser = await db.user.create({ data: { email: `other-${suffix}@example.invalid`, passwordHash: 'test fixture only', emailVerifiedAt: new Date() } });
  const otherOrderId = randomUUID(), otherVendorOrderId = randomUUID();
  const seedOffer = await db.vendorOffer.findFirstOrThrow({ where: { productId: seed.id } });
  await db.$transaction(async tx => {
    await tx.order.create({ data: { id: otherOrderId, userId: otherUser.id, status: 'DELIVERED', totalCents: 1000, idempotencyKey: randomUUID(), checkoutDetails: { paymentStatus: 'PAID' } } });
    await tx.vendorOrder.create({ data: { id: otherVendorOrderId, orderId: otherOrderId, vendorId: vendors[0], status: 'DELIVERED', subtotalCents: 1000 } });
    await tx.orderItem.create({ data: { orderId: otherOrderId, vendorOrderId: otherVendorOrderId, vendorOfferId: seedOffer.id, quantity: 1, unitPriceCents: 1000, productName: 'Fan fixture', productSlug: seed.slug, vendorName: 'Fixture seller 0' } });
  });
  const model = buildContentModel(await loadCatalogSnapshot(db));
  await saveModel(directory, model); await activateModel(directory, model.version);
  // Change eligibility after training: serving must not trust a saved model.
  await db.product.update({ where: { id: retired.id }, data: { publishStatus: 'ARCHIVED' } });
  await db.category.update({ where: { id: hiddenCategory.id }, data: { isActive: false } });
  app = await createApp(); await app.listen(0);
  const address = app.getHttpServer().address(); base = `http://127.0.0.1:${address.port}`;
  const auth = app.get(AuthService), session = await auth.createVerifiedSignupSession(user.id, {});
  accountCookie = `access_token=${auth.signAccessToken({ sub: user.id, email: user.email, role: user.role, familyId: session.familyId })}`;
}, 30000);
afterAll(async () => { await app?.close(); await db.$disconnect(); if (directory) await rm(directory, { recursive: true, force: true }); });

it('never leaks stale, hidden, suspended, out-of-stock, duplicate or cross-department candidates', async () => {
  const result = await data(`/products/${seed.slug}/recommendations?limit=12`);
  expect(result.meta.strategy).toBe('tfidf');
  expect(result.related.length).toBeGreaterThanOrEqual(6);
  expect(result.related.every((item: any) => !unavailable.has(item.id) && item.id !== seed.id && item.stockQuantity > 0)).toBe(true);
  expect(new Set(result.related.map((item: any) => item.id)).size).toBe(result.related.length);
  const restricted = await data(`/products/${seed.slug}/recommendations?limit=12&postalCode=12345`);
  expect(restricted.related.every((item: any) => item.vendorId !== vendors[1])).toBe(true);
  expect((await data(`/products/${seed.slug}/recommendations?maxPriceCents=999`)).related).toEqual([]);
  expect((await response(`/products/${seed.slug}/recommendations?minPriceCents=1200&maxPriceCents=1000`)).status).toBe(400);
});
it('uses only the signed-in buyer’s purchases and honors privacy and input boundaries', async () => {
  const personal = await data('/recommendations/discover', { limit: 6, enabled: true }, { Cookie: accountCookie });
  expect(personal.meta).toMatchObject({ personalized: true, signals: { purchases: 1, cart: 0, views: 0, clicks: 0, searches: 0 } });
  expect(personal.items.map((item: any) => item.id)).toEqual([beautyPeerId]);
  const paused = await data('/recommendations/discover', { enabled: false }, { Cookie: accountCookie });
  expect(paused.meta.personalized).toBe(false);
  const privateRequest = await data('/recommendations/discover', { enabled: true, viewedProductIds: [seed.id] }, { Cookie: accountCookie, DNT: '1' });
  expect(privateRequest.meta.personalized).toBe(false);
  expect((await response('/recommendations/discover', { enabled: true, userId: randomUUID() })).status).toBe(400);
  expect((await response('/recommendations/discover', { viewedProductIds: Array.from({ length: 13 }, () => randomUUID()) })).status).toBe(400);
  expect((await response('/admin/recommendations')).status).toBe(401);
  const purchasedLine = await db.orderItem.findFirstOrThrow({ where: { vendorOffer: { productId: boughtId } }, include: { order: true } });
  await db.returnRequest.create({ data: { orderItemId: purchasedLine.id, userId: purchasedLine.order.userId!, reason: 'DEFECTIVE', status: 'REFUNDED' } });
  const afterRefund = await data('/recommendations/discover', { enabled: true }, { Cookie: accountCookie });
  expect(afterRefund.meta.personalized).toBe(false);
  expect((await loadCatalogSnapshot(db)).find(document => document.id === boughtId)?.soldUnits).toBe(0);
});
it('records real exposure once, attributes only a successful add and actual cash checkout, and excludes cancellation', async () => {
  const cartResponse = await response('/cart');
  const cookie = cartResponse.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
  const recs = await data(`/products/${seed.slug}/recommendations?limit=12&postalCode=12345`);
  const product = recs.related[0], token = recs.tracking.token;
  for (let index = 0; index < 2; index++) expect(await data('/recommendations/events', { token, productId: product.id, type: 'impression' })).toEqual({ accepted: true });
  expect(await db.recommendationInteraction.count({ where: { requestId: recs.tracking.requestId, productId: product.id } })).toBe(1);
  expect(await data('/recommendations/events', { token, productId: randomUUID(), type: 'click' })).toEqual({ accepted: false });
  const put = await fetch(`${base}/cart/items`, { method: 'PUT', headers: { ...headers, Cookie: cookie }, body: JSON.stringify({ vendorOfferId: product.offerId, quantity: 1, recommendationToken: token }) });
  expect(put.status).toBe(200);
  const exposure = await db.recommendationInteraction.findUniqueOrThrow({ where: { requestId_productId: { requestId: recs.tracking.requestId, productId: product.id } } });
  expect(exposure.addedAt).not.toBeNull();
  const body = { idempotencyKey: randomUUID(), paymentMethod: 'CASH', expectedTotalCents: product.priceCents, contact: { name: 'Fixture shopper', email: 'fixture@example.invalid', phone: '+12025550123', address: '1 Fixture Street' }, fulfillment: { postalCode: '12345', selections: [{ vendorId: product.vendorId, method: 'DELIVERY' }] } };
  const order = await data('/guest/orders/checkout', body, { Cookie: cookie });
  const attributed = await db.recommendationInteraction.findUniqueOrThrow({ where: { id: exposure.id } });
  expect(attributed.orderItemId).not.toBeNull();
  await data('/guest/orders/checkout', body, { Cookie: cookie });
  expect(await db.recommendationInteraction.count({ where: { orderItemId: attributed.orderItemId } })).toBe(1);
  const events = app.get(RecommendationEventsService);
  expect((await events.metrics()).find(row => row.modelVersion === recs.meta.modelVersion)?.attributedPurchases).toBe(1);
  await db.vendorOrder.updateMany({ where: { orderId: order.id }, data: { status: 'CANCELLED' } });
  expect((await events.metrics()).find(row => row.modelVersion === recs.meta.modelVersion)?.attributedPurchases).toBe(0);
  expect((await loadCatalogSnapshot(db)).find(document => document.id === product.id)?.soldUnits).toBe(0);
  expect((await data(`/products/${product.slug}`)).signals.soldCount).toBe(0);
  await db.order.update({ where: { id: order.id }, data: { status: 'CANCELLED' } });
  expect((await events.metrics()).find(row => row.modelVersion === recs.meta.modelVersion)?.attributedPurchases).toBe(0);
  const summary = await data('/recommendations/cart', { productIds: [seed.id, product.id], enabled: false });
  expect(summary.items.every((item: any) => item.id !== seed.id && item.id !== product.id)).toBe(true);
});
