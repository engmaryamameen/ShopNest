import type { INestApplication } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import { createApp } from '../src/main';
import { AuthService } from '../src/auth/auth.service';
import { ReturnsService } from '../src/returns/returns.service';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../src/payment/payment.types';

const prisma = new PrismaClient();
let app: INestApplication;
let base: string;
let offerId: string;
let vendorId: string;
let accountCookie: string;
let accountEmail: string;
const origin = process.env.WEB_URL ?? 'http://localhost:3000';

beforeAll(async () => {
  if (process.env.NODE_ENV !== 'test' || process.env.SHOPNEST_DISPOSABLE_DB !== 'true') throw new Error('Disposable test database required');
  process.env.CATALOG_WORKER_ENABLED = 'false';
  process.env.CATALOG_SCHEDULE_ENABLED = 'false';
  const suffix = randomUUID();
  const category = await prisma.category.create({ data: { name: `Guest ${suffix}`, slug: `guest-${suffix}` } });
  const product = await prisma.product.create({ data: { name: 'Guest cart item', slug: `guest-item-${suffix}`, description: 'Test', categoryId: category.id } });
  const vendor = await prisma.vendor.create({ data: { name: 'Test vendor', slug: `guest-vendor-${suffix}`, contactEmail: 'test@example.invalid', status: 'APPROVED' } });
  vendorId = vendor.id;
  const offer = await prisma.vendorOffer.create({ data: { vendorId: vendor.id, productId: product.id, vendorSku: `guest-${suffix}`, priceCents: 1000, stockQuantity: 10, status: 'ACTIVE' } });
  offerId = offer.id;
  const user = await prisma.user.create({ data: { email: `guest-merge-${suffix}@example.invalid`, passwordHash: 'unused', emailVerifiedAt: new Date(), cart: { create: {} } } });
  accountEmail = user.email;
  app = await createApp();
  await app.listen(0);
  const address = app.getHttpServer().address();
  base = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : address}`;
  const auth = app.get(AuthService);
  const session = await auth.createVerifiedSignupSession(user.id, {});
  accountCookie = `access_token=${auth.signAccessToken({ sub: user.id, email: user.email, role: user.role, familyId: session.familyId })}`;
}, 30000);
afterAll(async () => { await app?.close(); await prisma.$disconnect(); });

it('keeps test-provider outcomes across an order transaction rollback and reuses them', async () => {
  const provider = app.get<PaymentProvider>(PAYMENT_PROVIDER);
  const key = `checkout:test-${randomUUID()}`;
  const request = { operationKey: key, orderId: randomUUID(), amountCents: 1000, currency: 'USD', requestFingerprint: 'original-order' };
  let firstRef = '';
  await expect(prisma.$transaction(async () => {
    firstRef = (await provider.charge(request)).providerRef;
    throw new Error('simulated order rollback');
  })).rejects.toThrow('simulated order rollback');
  const retried = await provider.charge({ ...request, orderId: randomUUID() });
  expect(retried.providerRef).toBe(firstRef);
  expect(await prisma.testPaymentOperation.count({ where: { operationKey: key } })).toBe(1);
  await expect(provider.charge({ ...request, amountCents: 1001 })).rejects.toThrow('reconciliation');
  await expect(provider.charge({ ...request, requestFingerprint: 'changed-order' })).rejects.toThrow('reconciliation');
});

it('rejects a same-total changed cart after a provider success and order rollback', async () => {
  const suffix = randomUUID();
  const originalOffer = await prisma.vendorOffer.findUniqueOrThrow({ where: { id: offerId }, include: { product: true } });
  const otherProduct = await prisma.product.create({ data: { name: 'Other product', slug: `other-${suffix}`, description: 'Test', categoryId: originalOffer.product.categoryId } });
  const otherOffer = await prisma.vendorOffer.create({ data: { vendorId, productId: otherProduct.id, vendorSku: `other-${suffix}`, priceCents: 1000, stockQuantity: 10, status: 'ACTIVE' } });
  const user = await prisma.user.create({ data: { email: `retry-${suffix}@example.invalid`, passwordHash: 'unused', emailVerifiedAt: new Date(), cart: { create: {} } } });
  const auth = app.get(AuthService);
  const session = await auth.createVerifiedSignupSession(user.id, {});
  const cookie = `access_token=${auth.signAccessToken({ sub: user.id, email: user.email, role: user.role, familyId: session.familyId })}`;
  const headers = { 'Content-Type': 'application/json', Origin: origin, Cookie: cookie };
  await prisma.vendorDeliveryArea.upsert({ where: { vendorId_postalCode: { vendorId, postalCode: '12345' } }, create: { vendorId, postalCode: '12345', feeCents: 350 }, update: { feeCents: 350, active: true } });
  expect((await fetch(`${base}/cart/items`, { method: 'PUT', headers, body: JSON.stringify({ vendorOfferId: offerId, quantity: 1 }) })).status).toBe(200);
  const body = { idempotencyKey: randomUUID(), expectedTotalCents: 1350, contact: { name: 'Test', email: user.email, phone: '5550100', address: '1 Test Street' }, fulfillment: { postalCode: '12345', selections: [{ vendorId, method: 'DELIVERY' }] } };
  const provider = app.get<PaymentProvider>(PAYMENT_PROVIDER);
  const originalCharge = provider.charge.bind(provider);
  const spy = jest.spyOn(provider, 'charge').mockImplementationOnce(async params => { await originalCharge(params); throw new Error('simulated failure after charge'); });
  try {
    expect((await fetch(`${base}/orders/checkout`, { method: 'POST', headers, body: JSON.stringify(body) })).status).toBe(500);
  } finally { spy.mockRestore(); }
  expect(await prisma.order.count({ where: { idempotencyKey: body.idempotencyKey } })).toBe(0);
  expect((await fetch(`${base}/cart/items/${offerId}`, { method: 'DELETE', headers })).status).toBe(204);
  expect((await fetch(`${base}/cart/items`, { method: 'PUT', headers, body: JSON.stringify({ vendorOfferId: otherOffer.id, quantity: 1 }) })).status).toBe(200);
  const retry = await fetch(`${base}/orders/checkout`, { method: 'POST', headers, body: JSON.stringify(body) });
  expect(retry.status).toBe(409);
  expect(await prisma.order.count({ where: { idempotencyKey: body.idempotencyKey } })).toBe(0);
  expect((await prisma.vendorOffer.findUniqueOrThrow({ where: { id: otherOffer.id } })).stockQuantity).toBe(10);
  expect((await fetch(`${base}/cart/items/${otherOffer.id}`, { method: 'DELETE', headers })).status).toBe(204);
  expect((await fetch(`${base}/cart/items`, { method: 'PUT', headers, body: JSON.stringify({ vendorOfferId: offerId, quantity: 1 }) })).status).toBe(200);
  const recovered = await fetch(`${base}/orders/checkout`, { method: 'POST', headers, body: JSON.stringify(body) });
  expect(recovered.status).toBe(201);
  expect(await prisma.order.count({ where: { idempotencyKey: body.idempotencyKey } })).toBe(1);
  expect(await prisma.testPaymentOperation.count({ where: { requestFingerprint: { not: null }, amountCents: 1350, kind: 'CHARGE' } })).toBe(1);
});

it('serializes concurrent vendor and admin refund decisions without double restocking', async () => {
  const customer = await prisma.user.findUniqueOrThrow({ where: { email: accountEmail } });
  const order = await prisma.order.create({ data: { userId: customer.id, idempotencyKey: randomUUID(), totalCents: 1000, paymentRef: 'mock_charge_test', status: 'DELIVERED' } });
  const vendorOrder = await prisma.vendorOrder.create({ data: { orderId: order.id, vendorId, status: 'DELIVERED', subtotalCents: 1000 } });
  const item = await prisma.orderItem.create({ data: { orderId: order.id, vendorOrderId: vendorOrder.id, vendorOfferId: offerId, quantity: 1, unitPriceCents: 1000, productName: 'Item', productSlug: 'item', vendorName: 'Test vendor' } });
  const request = await prisma.returnRequest.create({ data: { orderItemId: item.id, userId: customer.id, reason: 'DEFECTIVE' } });
  const stockBefore = (await prisma.vendorOffer.findUniqueOrThrow({ where: { id: offerId } })).stockQuantity;
  const payments = app.get<PaymentProvider>(PAYMENT_PROVIDER);
  const refund = jest.spyOn(payments, 'refund');
  const service = app.get(ReturnsService);
  const outcomes = await Promise.allSettled([service.adminApprove(customer.id, request.id, {}), service.vendorApprove(vendorId, request.id, customer.id, {})]);
  expect(outcomes.filter(outcome => outcome.status === 'fulfilled')).toHaveLength(1);
  expect(outcomes.filter(outcome => outcome.status === 'rejected')).toHaveLength(1);
  expect(refund).toHaveBeenCalledTimes(1);
  expect((await prisma.vendorOffer.findUniqueOrThrow({ where: { id: offerId } })).stockQuantity).toBe(stockBefore + 1);
  expect(await prisma.inventoryAdjustment.count({ where: { reference: request.id } })).toBe(1);
  refund.mockRestore();
});

it('requires reviewed details for account checkout and places a complete delivery order', async () => {
  const key = randomUUID();
  const headers = { 'Content-Type': 'application/json', Origin: origin, Cookie: accountCookie };
  const incomplete = await fetch(`${base}/orders/checkout`, { method: 'POST', headers, body: JSON.stringify({ idempotencyKey: key }) });
  expect(incomplete.status).toBe(400);
  expect(await prisma.order.count({ where: { idempotencyKey: key } })).toBe(0);
  await prisma.vendorDeliveryArea.upsert({ where: { vendorId_postalCode: { vendorId, postalCode: '12345' } }, create: { vendorId, postalCode: '12345', feeCents: 350 }, update: { feeCents: 350, active: true } });
  const put = await fetch(`${base}/cart/items`, { method: 'PUT', headers, body: JSON.stringify({ vendorOfferId: offerId, quantity: 1 }) });
  expect(put.status).toBe(200);
  const body = { idempotencyKey: key, expectedTotalCents: 1350, contact: { name: 'Account shopper', email: accountEmail, phone: '5550100', address: '1 Test Street' }, fulfillment: { postalCode: '12345', selections: [{ vendorId, method: 'DELIVERY' }] } };
  const submit = () => fetch(`${base}/orders/checkout`, { method: 'POST', headers, body: JSON.stringify(body) });
  const first = await submit();
  expect(first.status).toBe(201);
  const order = (await first.json()).data;
  expect(order).toMatchObject({ totalCents: 1350, shippingCents: 350 });
  expect((await (await submit()).json()).data.id).toBe(order.id);
  expect(await prisma.order.count({ where: { idempotencyKey: key } })).toBe(1);
});

it('creates a real guest delivery order, retries without duplicates, restricts access and associates after verification', async () => {
  const stockBefore = (await prisma.vendorOffer.findUniqueOrThrow({ where: { id: offerId } })).stockQuantity;
  await prisma.vendorDeliveryArea.upsert({ where: { vendorId_postalCode: { vendorId, postalCode: '12345' } }, create: { vendorId, postalCode: '12345', feeCents: 350 }, update: { feeCents: 350, active: true } });
  const initial = await fetch(`${base}/cart`);
  const guestCookie = initial.headers.getSetCookie().find(value => value.startsWith('shopnest_guest_cart='))!.split(';')[0];
  const put = await fetch(`${base}/cart/items`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: guestCookie }, body: JSON.stringify({ vendorOfferId: offerId, quantity: 1 }) });
  expect(put.status).toBe(200);
  const body = { idempotencyKey: randomUUID(), expectedTotalCents: 1350, contact: { name: 'Guest shopper', email: accountEmail, phone: '5550100', address: '1 Test Street' }, fulfillment: { postalCode: '12345', selections: [{ vendorId, method: 'DELIVERY' }] } };
  const submit = () => fetch(`${base}/guest/orders/checkout`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: guestCookie }, body: JSON.stringify(body) });
  const first = await submit();
  expect(first.status).toBe(201);
  const order = (await first.json()).data;
  expect(order).toMatchObject({ totalCents: 1350, shippingCents: 350, checkoutEmail: accountEmail });
  expect(order.guestTokenHash).toBeUndefined();
  const repeated = await submit();
  expect(repeated.status).toBe(201);
  expect((await repeated.json()).data.id).toBe(order.id);
  expect(await prisma.order.count({ where: { idempotencyKey: body.idempotencyKey } })).toBe(1);
  expect((await prisma.vendorOffer.findUniqueOrThrow({ where: { id: offerId } })).stockQuantity).toBe(stockBefore - 1);
  expect((await fetch(`${base}/guest/orders/${order.id}`)).status).toBe(404);
  expect((await fetch(`${base}/guest/orders/${order.id}`, { headers: { Cookie: guestCookie } })).status).toBe(200);
  const claimed = await fetch(`${base}/orders`, { headers: { Cookie: accountCookie } });
  expect(((await claimed.json()).data as Array<{ id: string }>).filter(item => item.id === order.id)).toHaveLength(1);
  const mergedCart = await fetch(`${base}/cart`, { headers: { Cookie: `${guestCookie}; ${accountCookie}` } });
  expect(mergedCart.headers.getSetCookie().some(cookie => cookie.startsWith('shopnest_guest_cart=') && cookie.includes('Expires=Thu, 01 Jan 1970'))).toBe(false);
  expect((await fetch(`${base}/guest/orders/${order.id}`, { headers: { Cookie: guestCookie } })).status).toBe(200);
  const stored = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
  expect(stored.userId).not.toBeNull();
  expect(stored.checkoutDetails).toEqual(body.contact);
});

it('isolates guest carts, survives refresh, and merges duplicate offers without adding quantities', async () => {
  const initial = await fetch(`${base}/cart`);
  expect(initial.status).toBe(200);
  const guestCookie = initial.headers.getSetCookie().find(value => value.startsWith('shopnest_guest_cart='))!.split(';')[0];
  const guestId = (await initial.json()).data.id;
  const put = (cookie: string, quantity: number) => fetch(`${base}/cart/items`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Origin: origin, Cookie: cookie }, body: JSON.stringify({ vendorOfferId: offerId, quantity }) });
  expect((await put(guestCookie, 2)).status).toBe(200);
  const refreshed = await fetch(`${base}/cart`, { headers: { Cookie: guestCookie } });
  expect((await refreshed.json()).data.items[0].quantity).toBe(2);
  const other = await fetch(`${base}/cart`);
  expect((await other.json()).data.id).not.toBe(guestId);
  expect((await put(accountCookie, 3)).status).toBe(200);
  const merged = await fetch(`${base}/cart`, { headers: { Cookie: `${guestCookie}; ${accountCookie}` } });
  expect(merged.status).toBe(200);
  const mergedData = (await merged.json()).data;
  expect(mergedData.items).toHaveLength(1);
  expect(mergedData.items[0].quantity).toBe(3);
  expect(await prisma.cart.findUnique({ where: { id: guestId } })).toBeNull();
  const repeated = await fetch(`${base}/cart`, { headers: { Cookie: `${guestCookie}; ${accountCookie}` } });
  expect((await repeated.json()).data.items[0].quantity).toBe(3);
});


it('associates an eligible guest order only after verified account access', async () => {
  const id = randomUUID();
  await prisma.order.create({ data: { id, guestTokenHash: 'b'.repeat(64), checkoutEmail: accountEmail.toUpperCase(), checkoutDetails: { fullName: 'Guest purchaser' }, idempotencyKey: randomUUID(), totalCents: 1000 } });
  const guest = await fetch(`${base}/orders/${id}`);
  expect(guest.status).toBe(401);
  const first = await fetch(`${base}/orders`, { headers: { Cookie: accountCookie } });
  expect(first.status).toBe(200);
  const orders = (await first.json()).data as Array<{ id: string }>;
  expect(orders.filter(order => order.id === id)).toHaveLength(1);
  const stored = await prisma.order.findUniqueOrThrow({ where: { id } });
  expect(stored.userId).not.toBeNull();
  expect(stored.checkoutDetails).toEqual({ fullName: 'Guest purchaser' });
  const second = await fetch(`${base}/orders`, { headers: { Cookie: accountCookie } });
  expect(((await second.json()).data as Array<{ id: string }>).filter(order => order.id === id)).toHaveLength(1);
});


it('does not associate orders with an unverified account email', async () => {
  const suffix = randomUUID();
  const user = await prisma.user.create({ data: { email: `unverified-${suffix}@example.invalid`, passwordHash: 'unused', cart: { create: {} } } });
  const id = randomUUID();
  await prisma.order.create({ data: { id, guestTokenHash: 'c'.repeat(64), checkoutEmail: user.email, idempotencyKey: randomUUID(), totalCents: 1000 } });
  const auth = app.get(AuthService);
  const session = await auth.createVerifiedSignupSession(user.id, {});
  const token = auth.signAccessToken({ sub: user.id, email: user.email, role: user.role, familyId: session.familyId });
  const res = await fetch(`${base}/orders`, { headers: { Cookie: `access_token=${token}` } });
  expect(res.status).toBe(200);
  expect(((await res.json()).data as Array<{ id: string }>).some(order => order.id === id)).toBe(false);
  expect((await prisma.order.findUniqueOrThrow({ where: { id } })).userId).toBeNull();
});
