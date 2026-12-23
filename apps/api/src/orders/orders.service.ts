import {
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import { Prisma, OrderStatus, Role } from '@prisma/client';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CartService, type CartOwner } from '../cart/cart.service';
import { PromotionsService } from '../promotions/promotions.service';
import { PAYMENT_PROVIDER, type PaymentProvider } from '../payment/payment.types';
import { CheckoutDto } from './dto/checkout.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { assertValidTransition } from './order-state-machine';
import { PriceInput } from '../pricing/price-calculator';
import { reserveFulfillment } from './checkout-fulfillment';
import { RecommendationEventsService } from '../recommendations/recommendation-events.service';

interface LockedOffer extends Omit<PriceInput, 'quantity'> {
  id: string;
  priceCents: number;
  stockQuantity: number;
  vendorId: string;
  productId: string;
  productName: string;
  productSlug: string;
  vendorName: string;
}

const ORDER_INCLUDE = {
  items: { include: { returnRequest: { select: { id: true, status: true } } } },
  statusHistory: { orderBy: { createdAt: 'asc' as const } },
  vendorOrders: { include: { vendor: { select: { id: true, name: true, slug: true } } } },
} satisfies Prisma.OrderInclude;

const CUSTOMER_ORDER_INCLUDE = {
  ...ORDER_INCLUDE,
  vendorOrders: { include: { vendor: { select: { id: true, name: true, slug: true, status: true } } } },
  items: { include: {
    returnRequest: { select: { id: true, status: true } },
    vendorOffer: { select: { product: { select: { media: { orderBy: { position: 'asc' as const }, take: 1, select: { url: true } } } } } },
  } },
} satisfies Prisma.OrderInclude;

function customerOrderImages<T extends { items: { vendorOffer: { product: { media: { url: string }[] } } | null }[]; vendorOrders: { vendor: { status: string } }[] }>(order: T) {
  return { ...order, items: order.items.map(({ vendorOffer, ...item }) => ({ ...item, imageUrl: vendorOffer?.product.media[0]?.url ?? null })), vendorOrders: order.vendorOrders.map(({ vendor, ...group }) => { const { status, ...details } = vendor; return { ...group, vendor: { ...details, verified: status === 'APPROVED' } }; }) };
}

/** Simple ordinal for the linear part of the state machine — CANCELLED is
 * handled separately since it isn't "behind" DELIVERED, it's terminal. */
const STATUS_RANK: Record<Exclude<OrderStatus, 'CANCELLED'>, number> = {
  PENDING: 0,
  CONFIRMED: 1,
  READY_FOR_PICKUP: 2,
  SHIPPED: 2,
  DELIVERED: 3,
};

/** `Order.status` is a denormalized aggregate over its VendorOrders — an
 * order isn't "SHIPPED" until every vendor represented in it has shipped
 * their part. Rule: CANCELLED only if every VendorOrder is CANCELLED
 * (a partially-cancelled order is not itself cancelled); otherwise the
 * *least*-progressed status among the still-active VendorOrders. Recomputed
 * transactionally every time any VendorOrder transitions — see
 * DECISIONS.md for the invariant and why (multi-vendor fulfilment is
 * inherently uneven; this project keeps the aggregation rule deliberately
 * simple rather than modeling partial-shipment order states).
 */
export function aggregateOrderStatus(vendorOrderStatuses: OrderStatus[]): OrderStatus {
  if (vendorOrderStatuses.length === 0) return OrderStatus.PENDING;
  if (vendorOrderStatuses.every((s) => s === OrderStatus.CANCELLED)) return OrderStatus.CANCELLED;

  const active = vendorOrderStatuses.filter((s) => s !== OrderStatus.CANCELLED);
  // Mixed pickup and shipment progress cannot truthfully be called either.
  if (!active.some(s => s === OrderStatus.PENDING || s === OrderStatus.CONFIRMED) && active.includes(OrderStatus.READY_FOR_PICKUP) && active.includes(OrderStatus.SHIPPED)) return OrderStatus.CONFIRMED;
  return active.reduce((min, s) => (STATUS_RANK[s] < STATUS_RANK[min] ? s : min), active[0]);
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cartService: CartService,
    private readonly promotions: PromotionsService,
    @Inject(PAYMENT_PROVIDER) private readonly payment: PaymentProvider,
    @Optional() private readonly recommendationEvents?: RecommendationEventsService,
  ) {}

  async checkout(owner: CartOwner, dto: CheckoutDto, guestDetails?: { email: string; snapshot: Prisma.InputJsonValue }, trackRecommendations = true) {
    const userId = typeof owner === 'string' ? owner : null;
    if (!userId && !guestDetails) throw new BadRequestException('Guest checkout details are required');
    if (dto.fulfillment && (!dto.contact || (dto.fulfillment.selections.some(s => s.method === 'DELIVERY') && !dto.contact.address?.trim())))
      throw new BadRequestException('Contact details and a delivery address are required');
    const where: Prisma.OrderWhereUniqueInput = userId
      ? { Order_userId_idempotencyKey_key: { userId, idempotencyKey: dto.idempotencyKey } }
      : { Order_guestTokenHash_idempotencyKey_key: { guestTokenHash: (owner as { guestTokenHash: string }).guestTokenHash, idempotencyKey: dto.idempotencyKey } };
    const existingOrder = await this.prisma.order.findUnique({
      where,
      include: ORDER_INCLUDE,
    });
    if (existingOrder) {
      if (trackRecommendations) await this.recommendationEvents?.attributeOrder(owner, existingOrder.id);
      return existingOrder;
    }

    try {
      const result = await this.prisma.$transaction(
        async (tx) => {
          const cart = await this.cartService.lockCart(tx, owner);

          const doubleCheck = await tx.order.findUnique({
            where,
            include: ORDER_INCLUDE,
          });
          if (doubleCheck) return doubleCheck;

          const cartItems = await tx.cartItem.findMany({ where: { cartId: cart.id } });
          const validItems = cartItems.filter((i) => i.vendorOfferId).sort((a, b) => a.vendorOfferId!.localeCompare(b.vendorOfferId!));
          if (validItems.length === 0) throw new BadRequestException('Cart is empty');

          const offerIds = validItems.map((i) => i.vendorOfferId!);

          // Deterministic lock order (ORDER BY id) across every implicated
          // VendorOffer — identical discipline to the pre-Phase-2 Product
          // lock, just against the table that now owns price/stock.
          // Lock the seller and product too so eligibility cannot change
          // between validation and order creation.
          const lockedOffers = await tx.$queryRaw<LockedOffer[]>(
            Prisma.sql`
              SELECT o.*, p."brandId", p."categoryId", p."productType",
                     CASE WHEN t.id IS NOT NULL THEN json_build_object('name', t.name, 'rateBps', t."rateBps", 'isActive', t."isActive") END AS "taxClass",
                     CASE WHEN o."variantId" IS NULL THEN p.name ELSE p.name || ' (' || COALESCE((SELECT string_agg(a.name || ': ' || va.value, ', ' ORDER BY a.name) FROM "VariantAttributeValue" va JOIN "AttributeDefinition" a ON a.id = va."attributeDefinitionId" WHERE va."variantId" = o."variantId"), 'variant') || ')' END AS "productName",
                     p.slug AS "productSlug", v.name AS "vendorName"
              FROM   "VendorOffer" o
              JOIN   "Product" p ON p.id = o."productId"
              JOIN   "Vendor" v ON v.id = o."vendorId"
              LEFT JOIN "TaxClass" t ON t.id = o."taxClassId"
              WHERE  o.id IN (${Prisma.join(offerIds.map((id) => Prisma.sql`${id}::uuid`))})
                AND  o.status = 'ACTIVE'
                AND  p."publishStatus" = 'PUBLISHED'
                AND  v.status = 'APPROVED'
              ORDER  BY o.id
              FOR    UPDATE OF o, p, v
            `,
          );

          const offerMap = new Map(lockedOffers.map((o) => [o.id, o]));
          for (const item of validItems) {
            const offer = offerMap.get(item.vendorOfferId!);
            if (!offer)
              throw new BadRequestException(
                'An item in your cart is no longer available. Remove it and try again.',
              );
            if (offer.stockQuantity < item.quantity) {
              throw new ConflictException(`Insufficient stock for ${offer.productName}`);
            }
          }

          // One VendorOrder per distinct vendor represented in the cart —
          // id generated up front (same trick as the Order id below) so
          // promotion validation can reference it before the row exists.
          const byVendor = new Map<
            string,
            { vendorOrderId: string; items: typeof validItems; subtotalCents: number }
          >();
          for (const item of validItems) {
            const offer = offerMap.get(item.vendorOfferId!)!;
            const entry = byVendor.get(offer.vendorId) ?? {
              vendorOrderId: randomUUID(),
              items: [],
              subtotalCents: 0,
            };
            entry.items.push(item);
            entry.subtotalCents += offer.priceCents * item.quantity;
            byVendor.set(offer.vendorId, entry);
          }

          const fulfillment = dto.fulfillment ? await reserveFulfillment(tx, dto.fulfillment, byVendor) : null;
          const shippingCents = fulfillment ? [...fulfillment.values()].reduce((sum, entry) => sum + entry.feeCents, 0) : 0;

          if (cart.appliedPromotionId && !userId) throw new BadRequestException('Discount codes are not available for guest checkout yet');
          const coupon = cart.appliedPromotionId
            ? await this.promotions.lockPromotion(tx, cart.appliedPromotionId)
            : null;
          const quote = await this.promotions.quote(
            validItems.map((item) => {
              return { ...offerMap.get(item.vendorOfferId!)!, quantity: item.quantity };
            }),
            coupon,
            tx,
          );
          const lineMap = new Map(quote.lines.map((line) => [line.id, line]));
          const discountCents = quote.automaticDiscountCents + quote.couponDiscountCents;
          let redemption: { promotionId: string; vendorOrderId?: string } | null = null;
          if (cart.appliedPromotionId) {
            if (!userId) throw new BadRequestException('Discount codes are not available for guest checkout yet');
            const result = await this.promotions.validateAndReserve(
              tx,
              cart.appliedPromotionId,
              {
                userId,
                platformSubtotalCents: quote.subtotalCents,
                eligibleSubtotalCents: quote.couponEligibleSubtotalCents,
                vendorOrders: Array.from(byVendor, ([vendorId, v]) => ({
                  vendorId,
                  vendorOrderId: v.vendorOrderId,
                  subtotalCents: v.subtotalCents,
                })),
              },
              coupon ?? undefined,
            );
            if (result.discountCents !== quote.couponDiscountCents)
              throw new ConflictException('Promotion changed during checkout. Try again.');
            redemption = { promotionId: result.promotion.id, vendorOrderId: result.vendorOrderId };
          }
          const totalCents = quote.totalCents + shippingCents;
          if (dto.expectedTotalCents !== undefined && dto.expectedTotalCents !== totalCents)
            throw new ConflictException('Your order total changed. Review your cart and delivery options before trying again.');
          const orderId = randomUUID();
          const ownerKey = typeof owner === 'string' ? `user:${owner}` : `guest:${owner.guestTokenHash}`;
          const operationKey = `checkout:${createHash('sha256').update(JSON.stringify([ownerKey, dto.idempotencyKey])).digest('hex')}`;
          // Bind a retry to the complete server-validated order, not just its total.
          // Exclude generated order/vendor-order IDs, which change after rollback.
          const requestFingerprint = createHash('sha256').update(JSON.stringify({
            items: validItems.map(item => {
              const offer = offerMap.get(item.vendorOfferId!)!;
              return { offerId: offer.id, vendorId: offer.vendorId, quantity: item.quantity, productName: offer.productName, productSlug: offer.productSlug, vendorName: offer.vendorName, price: lineMap.get(offer.id) };
            }).sort((a, b) => a.offerId.localeCompare(b.offerId)),
            fulfillment: fulfillment ? [...fulfillment.entries()].sort(([a], [b]) => a.localeCompare(b)) : null,
            contact: dto.contact ? { name: dto.contact.name, email: dto.contact.email, phone: dto.contact.phone, address: dto.contact.address ?? null } : null,
            promotionId: cart.appliedPromotionId ?? null,
            quote,
            shippingCents,
            paymentMethod: dto.paymentMethod ?? 'STRIPE',
          })).digest('hex');
          const chargeResult = dto.paymentMethod === 'CASH'
            ? null
            : await this.payment.charge({
                operationKey,
                requestFingerprint,
                orderId,
                amountCents: totalCents,
                currency: 'USD',
              });

          const order = await tx.order.create({
            data: {
              id: orderId,
              userId,
              guestTokenHash: typeof owner === 'string' ? null : owner.guestTokenHash,
              checkoutEmail: guestDetails?.email ?? dto.contact?.email,
              checkoutDetails: JSON.parse(JSON.stringify({
                ...((guestDetails?.snapshot ?? dto.contact ?? {}) as Prisma.JsonObject),
                paymentMethod: dto.paymentMethod ?? 'STRIPE',
                paymentStatus: dto.paymentMethod === 'CASH' ? 'PAY_ON_FULFILLMENT' : 'PENDING',
              })),
              totalCents,
              subtotalCents: quote.subtotalCents,
              taxCents: quote.taxCents,
              shippingCents,
              pricingSnapshot: JSON.parse(JSON.stringify({ ...quote, shippingCents, totalCents })),
              discountCents,
              currency: 'USD',
              idempotencyKey: dto.idempotencyKey,
              paymentRef: chargeResult?.providerRef ?? null,
            },
          });

          for (const [vendorId, { vendorOrderId, items }] of byVendor) {
            const vendorSubtotalCents = items.reduce((sum, item) => {
              const line = lineMap.get(item.vendorOfferId!)!;
              return sum + line.unitPriceCents * line.quantity;
            }, 0);
            const vendorDiscountCents = items.reduce((sum, item) => {
              const line = lineMap.get(item.vendorOfferId!)!;
              return sum + line.automaticDiscountCents + line.couponDiscountCents;
            }, 0);

            await tx.vendorOrder.create({
              data: {
                id: vendorOrderId,
                orderId: order.id,
                vendorId,
                subtotalCents: vendorSubtotalCents,
                discountCents: vendorDiscountCents,
                fulfillmentSnapshot: fulfillment?.get(vendorId) ?? Prisma.JsonNull,
                deliveryFeeCents: fulfillment?.get(vendorId)?.feeCents ?? 0,
              },
            });

            for (const item of items) {
              const offer = offerMap.get(item.vendorOfferId!)!;

              await tx.orderItem.create({
                data: {
                  orderId: order.id,
                  vendorOrderId,
                  vendorOfferId: offer.id,
                  quantity: item.quantity,
                  unitPriceCents: lineMap.get(offer.id)!.unitPriceCents,
                  regularUnitPriceCents: lineMap.get(offer.id)!.regularUnitPriceCents,
                  discountCents:
                    lineMap.get(offer.id)!.directDiscountCents +
                    lineMap.get(offer.id)!.automaticDiscountCents +
                    lineMap.get(offer.id)!.couponDiscountCents,
                  taxCents: lineMap.get(offer.id)!.taxCents,
                  totalCents: lineMap.get(offer.id)!.totalCents,
                  pricingSnapshot: JSON.parse(JSON.stringify(lineMap.get(offer.id))),
                  productName: offer.productName,
                  productSlug: offer.productSlug,
                  vendorName: offer.vendorName,
                },
              });

              const affected = await tx.$executeRaw`
                UPDATE "VendorOffer"
                SET    "stockQuantity" = "stockQuantity" - ${item.quantity}
                WHERE  id = ${offer.id}::uuid
                  AND  "stockQuantity" >= ${item.quantity}
              `;
              if (affected === 0) {
                throw new ConflictException(
                  `Race condition: stock changed for ${offer.productName}`,
                );
              }

              await tx.inventoryAdjustment.create({
                data: {
                  vendorOfferId: offer.id,
                  delta: -item.quantity,
                  reason: 'SALE',
                  reference: order.id,
                },
              });
            }
          }

          if (redemption) {
            if (!userId) throw new BadRequestException('Guest promotion redemption is unavailable');
            await tx.promotionRedemption.create({
              data: {
                promotionId: redemption.promotionId,
                orderId: order.id,
                userId,
                vendorOrderId: redemption.vendorOrderId,
                amountCents: quote.couponDiscountCents,
              },
            });
          }

          await tx.cartItem.deleteMany({ where: { id: { in: validItems.map((i) => i.id) } } });
          await tx.cart.update({ where: { id: cart.id }, data: { appliedPromotionId: null } });

          const createdOrder = await tx.order.findUniqueOrThrow({ where: { id: order.id }, include: ORDER_INCLUDE });
          return chargeResult?.redirectUrl ? { ...createdOrder, checkoutUrl: chargeResult.redirectUrl } : createdOrder;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
      );
      if (trackRecommendations) await this.recommendationEvents?.attributeOrder(owner, result.id);
      return result;
    } catch (err) {
      const prismaErr = err as Prisma.PrismaClientKnownRequestError | undefined;
      if (prismaErr?.code === 'P2034') {
        throw new ConflictException('Transaction conflict — retry with the same idempotency key');
      }
      throw err;
    }
  }

  async listMyOrders(userId: string) {
    // An email entered at checkout is not proof of ownership. Only an
    // authenticated account with a verified email may claim matching orders.
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerifiedAt: true } });
    if (user?.emailVerifiedAt) {
      await this.prisma.order.updateMany({
        where: { userId: null, guestTokenHash: { not: null }, checkoutEmail: { equals: user.email, mode: 'insensitive' } },
        data: { userId },
      });
    }
    const orders = await this.prisma.order.findMany({
      where: { userId },
      include: {
        ...ORDER_INCLUDE,
        items: { include: {
          returnRequest: { select: { id: true, status: true } },
          vendorOffer: { select: { product: { select: { media: { orderBy: { position: 'asc' }, take: 1, select: { url: true } } } } } },
        } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map(order => ({
      ...order,
      items: order.items.map(({ vendorOffer, ...item }) => ({
        ...item,
        imageUrl: vendorOffer?.product.media[0]?.url ?? null,
      })),
    }));
  }

  /** A guest order can only be fetched with the high-entropy browser token.
   * Return the same 404 for a missing or mismatched token and never return its digest. */
  async getGuestOrder(orderId: string, tokenHash: string | undefined) {
    if (!tokenHash) throw new NotFoundException('Order not found');
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, guestTokenHash: tokenHash },
      include: CUSTOMER_ORDER_INCLUDE,
    });
    if (!order) throw new NotFoundException('Order not found');
    const { guestTokenHash: _guestTokenHash, idempotencyKey: _idempotencyKey, ...safeOrder } = order;
    return customerOrderImages(safeOrder);
  }

  async getMyOrder(userId: string, orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: CUSTOMER_ORDER_INCLUDE,
    });
    if (!order || order.userId !== userId) throw new NotFoundException('Order not found');
    return customerOrderImages(order);
  }

  async cancelMyOrder(userId: string, orderId: string) {
    return this.transitionStatus(orderId, OrderStatus.CANCELLED, userId, Role.CUSTOMER);
  }

  async adminListOrders(status?: OrderStatus) {
    return this.prisma.order.findMany({
      where: status ? { status } : undefined,
      include: { ...ORDER_INCLUDE, user: { select: { id: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async adminGetOrder(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { ...ORDER_INCLUDE, user: { select: { id: true, email: true } } },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async adminUpdateOrderStatus(orderId: string, dto: UpdateOrderStatusDto, adminId: string) {
    return this.transitionStatus(orderId, dto.status, adminId, Role.ADMIN);
  }

  /**
   * Applies `toStatus` to every VendorOrder under this Order — used by
   * customer/admin actions that apply to "the order" as a whole,
   * all-or-nothing. Per-vendor-only transitions (one seller ships while
   * another hasn't) are the vendor app's job (VendorOrdersService),
   * operating on a single VendorOrder instead of looping every one under
   * the order.
   */
  private async transitionStatus(
    orderId: string,
    toStatus: OrderStatus,
    actorId: string,
    role: Role,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const orderRows = await tx.$queryRaw<Array<{ id: string; userId: string; totalCents: number; currency: string; paymentRef: string | null; checkoutDetails: { paymentMethod?: string; paymentStatus?: string } | null }>>`
        SELECT id, "userId", "totalCents", currency, "paymentRef", "checkoutDetails" FROM "Order" WHERE id = ${orderId}::uuid FOR UPDATE
      `;
      if (orderRows.length === 0) throw new NotFoundException('Order not found');
      const order = orderRows[0];

      if (toStatus !== OrderStatus.CANCELLED && order.checkoutDetails?.paymentMethod === 'STRIPE' && order.checkoutDetails?.paymentStatus !== 'PAID') {
        throw new ConflictException('Card payment is still pending');
      }

      if (role === Role.CUSTOMER && order.userId !== actorId) {
        throw new ForbiddenException('Not your order');
      }

      const vendorOrders = await tx.vendorOrder.findMany({
        where: { orderId },
        select: { id: true, status: true, fulfillmentSnapshot: true },
      });
      if (vendorOrders.length === 0) throw new NotFoundException('Order has no vendor fulfilments');

      for (const vo of vendorOrders) {
        const snapshot = vo.fulfillmentSnapshot as { method?: string } | null;
        if (snapshot?.method === 'PICKUP' && toStatus === OrderStatus.SHIPPED)
          throw new BadRequestException('Pickup orders cannot be marked shipped');
        assertValidTransition(vo.status, toStatus, role);
      }

      // Checkout captures the full amount before fulfilment begins. A whole-order
      // cancellation must refund that charge as well as restore inventory.
      // Only the mock provider is configured; real providers will need durable,
      // idempotent refund orchestration before they can be enabled.
      if (toStatus === OrderStatus.CANCELLED && order.paymentRef) {
        await this.payment.refund({
          operationKey: `cancel:${orderId}`,
          orderId,
          amountCents: order.totalCents,
          currency: order.currency,
          chargeRef: order.paymentRef,
        });
      }

      for (const vo of vendorOrders) {
        await tx.vendorOrder.update({ where: { id: vo.id }, data: { status: toStatus } });

        await tx.orderStatusHistory.create({
          data: {
            orderId,
            vendorOrderId: vo.id,
            changedById: actorId,
            fromStatus: vo.status,
            toStatus,
          },
        });

        // Restore inventory on cancellation — inside the same transaction,
        // exactly once, with a matching InventoryAdjustment per item.
        if (toStatus === OrderStatus.CANCELLED) {
          const items = await tx.orderItem.findMany({ where: { vendorOrderId: vo.id } });
          for (const item of items.sort((a, b) => (a.vendorOfferId ?? '').localeCompare(b.vendorOfferId ?? ''))) {
            if (!item.vendorOfferId) continue;
            const snapshot = vo.fulfillmentSnapshot as { method?: string; pickupLocationId?: string } | null;
            await tx.vendorOffer.update({
              where: { id: item.vendorOfferId },
              data: { stockQuantity: { increment: item.quantity } },
            });
            if (snapshot?.method === 'PICKUP' && snapshot.pickupLocationId) {
              const restored = await tx.pickupStock.updateMany({ where: { locationId: snapshot.pickupLocationId, vendorOfferId: item.vendorOfferId }, data: { quantity: { increment: item.quantity } } });
              if (!restored.count) throw new ConflictException('Pickup stock record is missing; cancellation needs support');
            }
            await tx.inventoryAdjustment.create({
              data: {
                vendorOfferId: item.vendorOfferId,
                delta: item.quantity,
                reason: 'RETURN',
                reference: orderId,
              },
            });
          }
        }
      }

      return this.recomputeOrderStatus(tx, orderId);
    });
  }

  /** Recomputes Order.status from its VendorOrders. Public — also called
   * by VendorOrdersService. Must run inside the caller's transaction. */
  async recomputeOrderStatus(tx: Prisma.TransactionClient, orderId: string) {
    const vendorOrders = await tx.vendorOrder.findMany({
      where: { orderId },
      select: { status: true },
    });
    const nextStatus = aggregateOrderStatus(vendorOrders.map((vo) => vo.status));

    return tx.order.update({
      where: { id: orderId },
      data: { status: nextStatus },
      include: ORDER_INCLUDE,
    });
  }
}
