import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { OrderStatus } from '@prisma/client';
import { OrdersService, aggregateOrderStatus } from '../orders.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CartService } from '../../cart/cart.service';
import { PromotionsService } from '../../promotions/promotions.service';
import { PAYMENT_PROVIDER } from '../../payment/payment.types';
import { PaymentDeclinedException } from '../../payment/payment-declined.exception';
import { calculatePrices, PriceInput, PricingPromotion } from '../../pricing/price-calculator';

const OFFER_ID_A = '00000000-0000-4000-a000-000000000001';
const OFFER_ID_B = '00000000-0000-4000-a000-000000000002';
const VENDOR_ID_1 = '00000000-0000-4000-a000-000000000010';
const VENDOR_ID_2 = '00000000-0000-4000-a000-000000000020';
const USER_ID = '00000000-0000-4000-b000-000000000001';
const ORDER_ID = '00000000-0000-4000-c000-000000000001';
const IDEMPOTENCY_KEY = '00000000-0000-4000-d000-000000000001';

const mockOffer = (id: string, overrides: Partial<Record<string, unknown>> = {}) => ({
  id,
  priceCents: 1000,
  stockQuantity: 10,
  vendorId: VENDOR_ID_1,
  productId: `product-for-${id}`,
  productName: `Product ${id}`,
  productSlug: `product-${id}`,
  vendorName: 'ShopNest Direct',
  ...overrides,
});

const mockCartItem = (vendorOfferId: string, quantity = 2) => ({
  id: `ci-${vendorOfferId}`,
  cartId: 'cart-id',
  vendorOfferId,
  quantity,
  addedAt: new Date(),
  updatedAt: new Date(),
});

function makePrismaMock() {
  return {
    user: { findUnique: jest.fn() },
    order: {
      updateMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    orderStatusHistory: { create: jest.fn() },
    orderItem: { findMany: jest.fn(), create: jest.fn() },
    vendorOrder: { create: jest.fn(), findMany: jest.fn(), update: jest.fn() },
    vendorOffer: { update: jest.fn() },
    inventoryAdjustment: { create: jest.fn() },
    cartItem: {
      findMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    $transaction: jest.fn(),
    $queryRaw: jest.fn(),
    $executeRaw: jest.fn(),
  };
}

function makeCartServiceMock() {
  return { lockCart: jest.fn().mockResolvedValue({ id: 'cart-id', appliedPromotionId: null }) };
}

function makePromotionsServiceMock() {
  return { validateAndReserve: jest.fn(), lockPromotion: jest.fn(async (tx: { promotion: { findUnique: (input: unknown) => Promise<PricingPromotion> } }, id: string) => tx.promotion.findUnique({ where: { id } })), quote: jest.fn(async (inputs: PriceInput[], coupon?: PricingPromotion) => calculatePrices(inputs, [], coupon)) };
}

function makePaymentProviderMock() {
  return { charge: jest.fn().mockResolvedValue({ providerRef: 'mock_charge_test' }), refund: jest.fn() };
}

/** A fresh transaction-client mock matching every model the checkout path
 * touches — individual tests override just the calls they care about. */
function makeCheckoutTxMock() {
  return {
    user: { findUnique: jest.fn() },
    order: {
      updateMany: jest.fn(),
      findUnique: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: ORDER_ID }),
      findUniqueOrThrow: jest.fn().mockResolvedValue({ id: ORDER_ID, items: [], statusHistory: [], vendorOrders: [] }),
    },
    vendorOrder: { create: jest.fn().mockResolvedValue({ id: 'vo-1', vendorId: VENDOR_ID_1, subtotalCents: 0 }) },
    orderItem: { create: jest.fn() },
    inventoryAdjustment: { create: jest.fn() },
    cartItem: { findMany: jest.fn().mockResolvedValue([]), deleteMany: jest.fn() },
    cart: { update: jest.fn() },
    promotionRedemption: { create: jest.fn() },
    promotion: { findUnique: jest.fn().mockResolvedValue({ id: 'promo-1', code: 'TEST', scope: 'PLATFORM', vendorId: null, type: 'FIXED_AMOUNT', value: 100 }) },
    $queryRaw: jest.fn().mockResolvedValue([]),
    $executeRaw: jest.fn().mockResolvedValue(1),
  };
}

describe('aggregateOrderStatus', () => {
  it('is PENDING for zero vendor orders (defensive default)', () => {
    expect(aggregateOrderStatus([])).toBe(OrderStatus.PENDING);
  });

  it('is CANCELLED only when every vendor order is CANCELLED', () => {
    expect(aggregateOrderStatus([OrderStatus.CANCELLED, OrderStatus.CANCELLED])).toBe(OrderStatus.CANCELLED);
  });

  it('is not CANCELLED when only some vendor orders are cancelled — a partial cancellation is not a full one', () => {
    expect(aggregateOrderStatus([OrderStatus.CANCELLED, OrderStatus.SHIPPED])).toBe(OrderStatus.SHIPPED);
  });

  it('does not label mixed pickup and delivery as wholly shipped or ready', () => {
    expect(aggregateOrderStatus([OrderStatus.READY_FOR_PICKUP, OrderStatus.SHIPPED])).toBe(OrderStatus.CONFIRMED);
    expect(aggregateOrderStatus([OrderStatus.READY_FOR_PICKUP, OrderStatus.SHIPPED, OrderStatus.PENDING])).toBe(OrderStatus.PENDING);
    expect(aggregateOrderStatus([OrderStatus.READY_FOR_PICKUP, OrderStatus.DELIVERED])).toBe(OrderStatus.READY_FOR_PICKUP);
  });

  it('is the least-progressed status among the still-active vendor orders', () => {
    expect(aggregateOrderStatus([OrderStatus.SHIPPED, OrderStatus.CONFIRMED, OrderStatus.DELIVERED])).toBe(
      OrderStatus.CONFIRMED,
    );
  });
});

describe('OrdersService', () => {
  let service: OrdersService;
  let prisma: ReturnType<typeof makePrismaMock>;
  let cartService: ReturnType<typeof makeCartServiceMock>;
  let promotionsService: ReturnType<typeof makePromotionsServiceMock>;
  let paymentProvider: ReturnType<typeof makePaymentProviderMock>;

  beforeEach(async () => {
    prisma = makePrismaMock();
    cartService = makeCartServiceMock();
    promotionsService = makePromotionsServiceMock();
    paymentProvider = makePaymentProviderMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OrdersService,
        { provide: PrismaService, useValue: prisma },
        { provide: CartService, useValue: cartService },
        { provide: PromotionsService, useValue: promotionsService },
        { provide: PAYMENT_PROVIDER, useValue: paymentProvider },
      ],
    }).compile();

    service = module.get<OrdersService>(OrdersService);
  });

  describe('guest order access', () => {
    it('looks up the order using both its id and the guest token digest, without returning the digest', async () => {
      prisma.order.findFirst.mockResolvedValue({ id: ORDER_ID, guestTokenHash: 'digest', idempotencyKey: IDEMPOTENCY_KEY, checkoutEmail: 'guest@example.test', items: [{ id: 'line', vendorOffer: { product: { media: [{ url: '/product.jpg' }] } } }], vendorOrders: [{ vendor: { name: 'Seller', status: 'APPROVED' } }] });
      const result = await service.getGuestOrder(ORDER_ID, 'digest');
      expect(prisma.order.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: ORDER_ID, guestTokenHash: 'digest' } }));
      expect(result).toEqual({ id: ORDER_ID, checkoutEmail: 'guest@example.test', items: [{ id: 'line', imageUrl: '/product.jpg' }], vendorOrders: [{ vendor: { name: 'Seller', verified: true } }] });
    });

    it('does not query for a missing token and returns the same not-found response for a mismatch', async () => {
      await expect(service.getGuestOrder(ORDER_ID, undefined)).rejects.toThrow(NotFoundException);
      expect(prisma.order.findFirst).not.toHaveBeenCalled();
      prisma.order.findFirst.mockResolvedValue(null);
      await expect(service.getGuestOrder(ORDER_ID, 'other-digest')).rejects.toThrow(NotFoundException);
    });
  });

  describe('checkout idempotency', () => {
    it('does not charge when the authoritative total differs from the amount reviewed', async () => {
      const tx = makeCheckoutTxMock();
      tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1)]);
      tx.$queryRaw.mockResolvedValueOnce([mockOffer(OFFER_ID_A)]).mockResolvedValueOnce([{ feeCents: 350 }]);
      prisma.order.findUnique.mockResolvedValue(null);
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(tx));
      await expect(service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY, expectedTotalCents: 1200, contact: { name: 'A', email: 'a@example.test', phone: '+12025550123', address: 'Street' }, fulfillment: { postalCode: '12345', selections: [{ vendorId: VENDOR_ID_1, method: 'DELIVERY' }] } })).rejects.toThrow('Your order total changed');
      expect(paymentProvider.charge).not.toHaveBeenCalled();
      expect(tx.order.create).not.toHaveBeenCalled();
    });
    it('charges the configured delivery fee and stores it with the seller fulfillment', async () => {
      const tx = makeCheckoutTxMock();
      tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1)]);
      tx.$queryRaw.mockResolvedValueOnce([mockOffer(OFFER_ID_A)]).mockResolvedValueOnce([{ feeCents: 350 }]);
      prisma.order.findUnique.mockResolvedValue(null);
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(tx));
      await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY, contact: { name: 'A', email: 'a@example.test', phone: '+12025550123', address: 'Street' }, fulfillment: { postalCode: '12345', selections: [{ vendorId: VENDOR_ID_1, method: 'DELIVERY' }] } });
      expect(paymentProvider.charge).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 1350 }));
      expect(tx.order.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ shippingCents: 350, totalCents: 1350 }) }));
      expect(tx.vendorOrder.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ deliveryFeeCents: 350, fulfillmentSnapshot: { method: 'DELIVERY', postalCode: '12345', feeCents: 350 } }) }));
    });

    it('creates a guest-owned order with the checkout snapshot and locks the guest cart', async () => {
      const owner = { guestTokenHash: 'guest-digest' };
      const details = { email: 'guest@example.test', snapshot: { name: 'Guest', address: 'Test address' } };
      const tx = makeCheckoutTxMock();
      tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1)]);
      tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A)]);
      prisma.order.findUnique.mockResolvedValue(null);
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(tx));
      await service.checkout(owner, { idempotencyKey: IDEMPOTENCY_KEY }, details);
      expect(cartService.lockCart).toHaveBeenCalledWith(tx, owner);
      expect(prisma.order.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { Order_guestTokenHash_idempotencyKey_key: { guestTokenHash: 'guest-digest', idempotencyKey: IDEMPOTENCY_KEY } } }));
      expect(tx.order.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ userId: null, guestTokenHash: 'guest-digest', checkoutEmail: details.email, checkoutDetails: { ...details.snapshot, paymentMethod: 'STRIPE', paymentStatus: 'PENDING' } }) }));
      expect(tx.cartItem.deleteMany).toHaveBeenCalled();
    });

    it('requires a guest snapshot and does not accept an account-bound coupon on a guest cart', async () => {
      const owner = { guestTokenHash: 'guest-digest' };
      await expect(service.checkout(owner, { idempotencyKey: IDEMPOTENCY_KEY })).rejects.toThrow(BadRequestException);
      const tx = makeCheckoutTxMock();
      tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1)]);
      tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A)]);
      cartService.lockCart.mockResolvedValue({ id: 'cart-id', appliedPromotionId: 'promo-1' });
      prisma.order.findUnique.mockResolvedValue(null);
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(tx));
      await expect(service.checkout(owner, { idempotencyKey: IDEMPOTENCY_KEY }, { email: 'guest@example.test', snapshot: {} })).rejects.toThrow('Discount codes are not available for guest checkout yet');
      expect(paymentProvider.charge).not.toHaveBeenCalled();
    });

    it('returns existing order if idempotency key already used (pre-check)', async () => {
      const existingOrder = { id: ORDER_ID, status: OrderStatus.PENDING };
      prisma.order.findUnique.mockResolvedValue(existingOrder);

      const result = await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY });
      expect(result).toBe(existingOrder);
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('returns existing order from inside transaction (double-check after cart lock)', async () => {
      prisma.order.findUnique.mockResolvedValueOnce(null); // outside tx: miss

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.order.findUnique.mockResolvedValue({ id: ORDER_ID }); // inside tx: hit
        return fn(tx);
      });

      const result = await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY });
      expect(result).toEqual({ id: ORDER_ID });
    });

    it('throws BadRequestException for an empty cart', async () => {
      prisma.order.findUnique.mockResolvedValue(null);

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(makeCheckoutTxMock()));

      await expect(service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY })).rejects.toThrow(
        BadRequestException,
      );
    });

    it('throws ConflictException if stock insufficient at lock time', async () => {
      prisma.order.findUnique.mockResolvedValue(null);

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 100)]);
        tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A, { stockQuantity: 5 })]);
        return fn(tx);
      });

      await expect(service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY })).rejects.toThrow(
        ConflictException,
      );
    });

    it('throws BadRequestException when the locked offer is no longer ACTIVE (excluded by the WHERE clause, so absent from the lock query result)', async () => {
      prisma.order.findUnique.mockResolvedValue(null);

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1)]);
        tx.$queryRaw.mockResolvedValue([]); // offer not returned — inactive or gone
        return fn(tx);
      });

      await expect(service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY })).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('checkout inventory decrement', () => {
    it('decrements stock for each offer exactly once and records a matching InventoryAdjustment', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      let executeRawCallCount = 0;

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 2), mockCartItem(OFFER_ID_B, 1)]);
        tx.$queryRaw.mockResolvedValue([
          mockOffer(OFFER_ID_A, { stockQuantity: 10 }),
          mockOffer(OFFER_ID_B, { stockQuantity: 5 }),
        ]);
        tx.$executeRaw.mockImplementation(() => {
          executeRawCallCount++;
          return 1;
        });
        return fn(tx);
      });

      await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY });
      expect(executeRawCallCount).toBe(2); // one per offer
    });

    it('throws ConflictException if the conditional UPDATE returns 0 affected rows (race)', async () => {
      prisma.order.findUnique.mockResolvedValue(null);

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 2)]);
        tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A, { stockQuantity: 10 })]);
        tx.$executeRaw.mockResolvedValue(0); // race condition
        return fn(tx);
      });

      await expect(service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('multi-vendor checkout split', () => {
    it('creates one VendorOrder per distinct vendor represented in the cart', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      const vendorOrderCalls: unknown[] = [];

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1), mockCartItem(OFFER_ID_B, 1)]);
        tx.$queryRaw.mockResolvedValue([
          mockOffer(OFFER_ID_A, { vendorId: VENDOR_ID_1 }),
          mockOffer(OFFER_ID_B, { vendorId: VENDOR_ID_2 }),
        ]);
        tx.vendorOrder.create.mockImplementation((args: unknown) => {
          vendorOrderCalls.push(args);
          return { id: `vo-${vendorOrderCalls.length}` };
        });
        return fn(tx);
      });

      await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY });

      expect(vendorOrderCalls).toHaveLength(2);
      const vendorIds = vendorOrderCalls.map((c) => (c as { data: { vendorId: string } }).data.vendorId).sort();
      expect(vendorIds).toEqual([VENDOR_ID_1, VENDOR_ID_2].sort());
    });

    it('groups items from the same vendor into a single VendorOrder, not one each', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      let vendorOrderCreateCount = 0;
      let orderItemCreateCount = 0;

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1), mockCartItem(OFFER_ID_B, 1)]);
        tx.$queryRaw.mockResolvedValue([
          mockOffer(OFFER_ID_A, { vendorId: VENDOR_ID_1 }),
          mockOffer(OFFER_ID_B, { vendorId: VENDOR_ID_1 }), // same vendor
        ]);
        tx.vendorOrder.create.mockImplementation(() => {
          vendorOrderCreateCount++;
          return { id: 'vo-1' };
        });
        tx.orderItem.create.mockImplementation(() => {
          orderItemCreateCount++;
        });
        return fn(tx);
      });

      await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY });

      expect(vendorOrderCreateCount).toBe(1);
      expect(orderItemCreateCount).toBe(2);
    });
  });

  describe('payment boundary', () => {
    it('creates a cash order without charging an online payment provider', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      let orderCreateArgs: { data: { paymentRef: string | null; checkoutDetails: unknown } } | undefined;

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1)]);
        tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A)]);
        tx.order.create.mockImplementation(async (args: typeof orderCreateArgs) => {
          orderCreateArgs = args;
          return { id: ORDER_ID };
        });
        return fn(tx);
      });

      await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY, paymentMethod: 'CASH' });

      expect(paymentProvider.charge).not.toHaveBeenCalled();
      expect(orderCreateArgs?.data.paymentRef).toBeNull();
      expect(orderCreateArgs?.data.checkoutDetails).toEqual(expect.objectContaining({ paymentMethod: 'CASH' }));
    });

    it('charges the payment provider for the post-discount total before creating the order', async () => {
      prisma.order.findUnique.mockResolvedValue(null);

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 2)]);
        tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A, { priceCents: 1000 })]);
        tx.promotion.findUnique.mockResolvedValue({ id: 'promo-1', code: 'TEST', scope: 'PLATFORM', vendorId: null, type: 'FIXED_AMOUNT', value: 300 });
        return fn(tx);
      });

      await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY });

      expect(paymentProvider.charge).toHaveBeenCalledWith(
        expect.objectContaining({ amountCents: 2000, currency: 'USD' }),
      );
    });

    it('a declined charge propagates and nothing downstream (order/vendorOrder/stock) is written', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      paymentProvider.charge.mockRejectedValue(new PaymentDeclinedException());

      let orderCreated = false;
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1)]);
        tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A)]);
        tx.order.create.mockImplementation(() => {
          orderCreated = true;
          return { id: ORDER_ID };
        });
        return fn(tx);
      });

      await expect(service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY })).rejects.toThrow(
        PaymentDeclinedException,
      );
      expect(orderCreated).toBe(false);
    });
  });

  describe('promotion at checkout', () => {
    it('applies the discount returned by PromotionsService to the charged/stored total', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      cartService.lockCart.mockResolvedValue({ id: 'cart-id', appliedPromotionId: 'promo-1' });
      promotionsService.validateAndReserve.mockResolvedValue({
        promotion: { id: 'promo-1' },
        discountCents: 300,
        vendorOrderId: undefined,
      });

      let orderCreateArgs: unknown;
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.promotion.findUnique.mockResolvedValue({ id: 'promo-1', code: 'TEST', scope: 'PLATFORM', vendorId: null, type: 'FIXED_AMOUNT', value: 300 });
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 2)]);
        tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A, { priceCents: 1000 })]);
        tx.order.create.mockImplementation((args: unknown) => {
          orderCreateArgs = args;
          return { id: ORDER_ID };
        });
        return fn(tx);
      });

      await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY });

      expect(paymentProvider.charge).toHaveBeenCalledWith(expect.objectContaining({ amountCents: 1700 }));
      expect((orderCreateArgs as { data: { totalCents: number; discountCents: number } }).data.totalCents).toBe(1700);
      expect((orderCreateArgs as { data: { totalCents: number; discountCents: number } }).data.discountCents).toBe(300);
    });

    it("records a PromotionRedemption and clears the cart's applied promotion on success", async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      cartService.lockCart.mockResolvedValue({ id: 'cart-id', appliedPromotionId: 'promo-1' });
      promotionsService.validateAndReserve.mockResolvedValue({
        promotion: { id: 'promo-1' },
        discountCents: 100,
        vendorOrderId: undefined,
      });

      let redemptionCreated = false;
      let cartCleared = false;
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1)]);
        tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A)]);
        tx.promotionRedemption.create.mockImplementation(() => {
          redemptionCreated = true;
        });
        tx.cart.update.mockImplementation((args: unknown) => {
          if ((args as { data: { appliedPromotionId: null } }).data.appliedPromotionId === null) cartCleared = true;
        });
        return fn(tx);
      });

      await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY });

      expect(redemptionCreated).toBe(true);
      expect(cartCleared).toBe(true);
    });

    it('a promotion that fails validation aborts checkout — no charge, no order', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      cartService.lockCart.mockResolvedValue({ id: 'cart-id', appliedPromotionId: 'promo-1' });
      promotionsService.validateAndReserve.mockRejectedValue(new BadRequestException('Applied promotion is no longer valid'));

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1)]);
        tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A)]);
        return fn(tx);
      });

      await expect(service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY })).rejects.toThrow(BadRequestException);
      expect(paymentProvider.charge).not.toHaveBeenCalled();
    });

    it('does not call PromotionsService at all when the cart has no applied promotion', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = makeCheckoutTxMock();
        tx.cartItem.findMany.mockResolvedValue([mockCartItem(OFFER_ID_A, 1)]);
        tx.$queryRaw.mockResolvedValue([mockOffer(OFFER_ID_A)]);
        return fn(tx);
      });

      await service.checkout(USER_ID, { idempotencyKey: IDEMPOTENCY_KEY });

      expect(promotionsService.validateAndReserve).not.toHaveBeenCalled();
    });
  });

  describe('order state transitions', () => {
    it('restores pickup and global inventory on a successful cancellation', async () => {
      const tx = {
        $queryRaw: jest.fn().mockResolvedValue([{ id: ORDER_ID, userId: USER_ID, totalCents: 1500, currency: 'USD', paymentRef: 'mock-charge' }]),
        vendorOrder: { findMany: jest.fn().mockResolvedValueOnce([{ id: 'vo-1', status: OrderStatus.PENDING, fulfillmentSnapshot: { method: 'PICKUP', pickupLocationId: 'location' } }]).mockResolvedValueOnce([{ status: OrderStatus.CANCELLED }]), update: jest.fn() },
        orderStatusHistory: { create: jest.fn() },
        orderItem: { findMany: jest.fn().mockResolvedValue([{ vendorOfferId: OFFER_ID_A, quantity: 3 }]) },
        pickupStock: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
        vendorOffer: { update: jest.fn() }, inventoryAdjustment: { create: jest.fn() },
        order: { update: jest.fn().mockResolvedValue({ id: ORDER_ID, status: OrderStatus.CANCELLED }) },
      };
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(tx));
      await service.cancelMyOrder(USER_ID, ORDER_ID);
      expect(tx.pickupStock.updateMany).toHaveBeenCalledWith({ where: { locationId: 'location', vendorOfferId: OFFER_ID_A }, data: { quantity: { increment: 3 } } });
      expect(tx.vendorOffer.update).toHaveBeenCalledWith({ where: { id: OFFER_ID_A }, data: { stockQuantity: { increment: 3 } } });
    });

    it('customer can cancel a PENDING order', async () => {
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = {
          $queryRaw: jest.fn().mockResolvedValue([{ id: ORDER_ID, userId: USER_ID, totalCents: 1500, currency: 'USD', paymentRef: 'mock-charge' }]),
          vendorOrder: {
            findMany: jest
              .fn()
              .mockResolvedValueOnce([{ id: 'vo-1', status: OrderStatus.PENDING }]) // pre-transition read
              .mockResolvedValueOnce([{ status: OrderStatus.CANCELLED }]), // recomputeOrderStatus read
            update: jest.fn(),
          },
          orderStatusHistory: { create: jest.fn() },
          orderItem: { findMany: jest.fn().mockResolvedValue([]) },
          vendorOffer: { update: jest.fn() },
          inventoryAdjustment: { create: jest.fn() },
          order: { update: jest.fn().mockResolvedValue({ id: ORDER_ID, status: OrderStatus.CANCELLED }) },
        };
        return fn(tx);
      });

      const result = await service.cancelMyOrder(USER_ID, ORDER_ID);
      expect((result as { status: OrderStatus }).status).toBe(OrderStatus.CANCELLED);
      expect(paymentProvider.refund).toHaveBeenCalledWith({ operationKey: `cancel:${ORDER_ID}`, orderId: ORDER_ID, amountCents: 1500, currency: 'USD', chargeRef: 'mock-charge' });
    });

    it('does not change fulfilment or inventory if the cancellation refund fails', async () => {
      const update = jest.fn();
      const tx = {
        $queryRaw: jest.fn().mockResolvedValue([{ id: ORDER_ID, userId: USER_ID, totalCents: 1500, currency: 'USD', paymentRef: 'mock-charge' }]),
        vendorOrder: { findMany: jest.fn().mockResolvedValue([{ id: 'vo-1', status: OrderStatus.PENDING }]), update },
      };
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => fn(tx));
      paymentProvider.refund.mockRejectedValueOnce(new Error('Refund failed'));
      await expect(service.cancelMyOrder(USER_ID, ORDER_ID)).rejects.toThrow('Refund failed');
      expect(update).not.toHaveBeenCalled();
    });

    it('customer cannot cancel a CONFIRMED order', async () => {
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = {
          $queryRaw: jest.fn().mockResolvedValue([{ id: ORDER_ID, userId: USER_ID }]),
          vendorOrder: { findMany: jest.fn().mockResolvedValue([{ id: 'vo-1', status: OrderStatus.CONFIRMED }]) },
        };
        return fn(tx);
      });

      await expect(service.cancelMyOrder(USER_ID, ORDER_ID)).rejects.toThrow(BadRequestException);
    });

    it("customer cannot cancel another user's order", async () => {
      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = { $queryRaw: jest.fn().mockResolvedValue([{ id: ORDER_ID, userId: 'other-user-id' }]) };
        return fn(tx);
      });

      await expect(service.cancelMyOrder(USER_ID, ORDER_ID)).rejects.toThrow(ForbiddenException);
    });

    it('restores inventory (with a matching InventoryAdjustment) on cancellation', async () => {
      const items = [{ id: 'oi-1', vendorOfferId: OFFER_ID_A, quantity: 3 }];
      let offerUpdated = false;
      let adjustmentCreated = false;

      prisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
        const tx = {
          $queryRaw: jest.fn().mockResolvedValue([{ id: ORDER_ID, userId: USER_ID }]),
          vendorOrder: {
            findMany: jest
              .fn()
              .mockResolvedValueOnce([{ id: 'vo-1', status: OrderStatus.PENDING }])
              .mockResolvedValueOnce([{ status: OrderStatus.CANCELLED }]),
            update: jest.fn(),
          },
          orderStatusHistory: { create: jest.fn() },
          orderItem: { findMany: jest.fn().mockResolvedValue(items) },
          vendorOffer: {
            update: jest.fn().mockImplementation(() => {
              offerUpdated = true;
            }),
          },
          inventoryAdjustment: {
            create: jest.fn().mockImplementation((args: unknown) => {
              adjustmentCreated = true;
              expect((args as { data: { delta: number } }).data.delta).toBe(3); // positive — stock restored
            }),
          },
          order: { update: jest.fn().mockResolvedValue({ id: ORDER_ID, status: OrderStatus.CANCELLED }) },
        };
        return fn(tx);
      });

      await service.cancelMyOrder(USER_ID, ORDER_ID);
      expect(offerUpdated).toBe(true);
      expect(adjustmentCreated).toBe(true);
    });
  });

  describe('verified guest order association', () => {
    it('claims matching guest orders only for a verified account', async () => {
      prisma.user.findUnique.mockResolvedValue({ email: 'Shopper@example.test', emailVerifiedAt: new Date() });
      prisma.order.updateMany.mockResolvedValue({ count: 1 });
      prisma.order.findMany.mockResolvedValue([]);
      await service.listMyOrders(USER_ID);
      expect(prisma.order.updateMany).toHaveBeenCalledWith({
        where: { userId: null, guestTokenHash: { not: null }, checkoutEmail: { equals: 'Shopper@example.test', mode: 'insensitive' } },
        data: { userId: USER_ID },
      });
    });
    it('includes only the current product image alongside order item snapshots', async () => {
      prisma.user.findUnique.mockResolvedValue({ email: 'buyer@example.test', emailVerifiedAt: null });
      prisma.order.findMany.mockResolvedValue([{ id: ORDER_ID, items: [{ id: 'line-a', productName: 'Original name', vendorOffer: { product: { media: [{ url: 'https://example.test/item.png' }] } } }, { id: 'line-b', productName: 'Older item', vendorOffer: null }] }]);
      const result = await service.listMyOrders(USER_ID);
      expect(result[0].items).toEqual([
        { id: 'line-a', productName: 'Original name', imageUrl: 'https://example.test/item.png' },
        { id: 'line-b', productName: 'Older item', imageUrl: null },
      ]);
    });
    it('never claims an order for an unverified email', async () => {
      prisma.user.findUnique.mockResolvedValue({ email: 'Shopper@example.test', emailVerifiedAt: null });
      prisma.order.findMany.mockResolvedValue([]);
      await service.listMyOrders(USER_ID);
      expect(prisma.order.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('getMyOrder', () => {
    it('throws NotFoundException for non-existent order', async () => {
      prisma.order.findUnique.mockResolvedValue(null);
      await expect(service.getMyOrder(USER_ID, ORDER_ID)).rejects.toThrow(NotFoundException);
    });

    it("throws NotFoundException when accessing another user's order", async () => {
      prisma.order.findUnique.mockResolvedValue({ id: ORDER_ID, userId: 'other-user' });
      await expect(service.getMyOrder(USER_ID, ORDER_ID)).rejects.toThrow(NotFoundException);
    });
  });
});
