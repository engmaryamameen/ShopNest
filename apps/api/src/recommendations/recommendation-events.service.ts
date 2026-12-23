import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RecommendationTicketService } from './recommendation-ticket.service';

@Injectable()
export class RecommendationEventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RecommendationEventsService.name);
  private timer?: ReturnType<typeof setInterval>;
  private pruning = false;
  constructor(private readonly prisma: PrismaService, private readonly tickets: RecommendationTicketService, private readonly config: ConfigService) {}
  onModuleInit() {
    if (this.config.get<string>('app.nodeEnv') === 'test') return;
    void this.prune().catch(() => this.logger.warn('Recommendation retention cleanup failed'));
    this.timer = setInterval(() => void this.prune().catch(() => this.logger.warn('Recommendation retention cleanup failed')), 60 * 60_000);
    this.timer.unref();
  }
  onModuleDestroy() { if (this.timer) clearInterval(this.timer); }

  async record(token: string, productId: string, type: 'impression' | 'click', cartId?: string) {
    const ticket = this.tickets.verify(token), item = ticket?.items.find(item => item.id === productId);
    if (!ticket || !item) return false;
    const now = new Date();
    const field = type === 'impression' ? { impressedAt: now } : { clickedAt: now };
    await this.prisma.recommendationInteraction.upsert({
      where: { requestId_productId: { requestId: ticket.requestId, productId } },
      create: { requestId: ticket.requestId, productId, seedProductId: ticket.seedProductId, modelVersion: ticket.modelVersion, placement: ticket.placement, rank: item.rank, reason: item.reason, servedAt: new Date(ticket.issuedAt), ...field, ...(cartId ? { cartId } : {}) },
      // Preserve first occurrence even after retries and StrictMode remounts.
      update: {},
    });
    await this.prisma.recommendationInteraction.updateMany({ where: { requestId: ticket.requestId, productId, ...(type === 'impression' ? { impressedAt: null } : { clickedAt: null }) }, data: field });
    return true;
  }

  /** Called only after a successful, quantity-increasing cart mutation. */
  async addedToCart(token: string, cartId: string, offerId: string) {
    try {
      const offer = await this.prisma.vendorOffer.findUnique({ where: { id: offerId }, select: { productId: true } });
      if (!offer) return;
      const ticket = this.tickets.verify(token);
      if (!ticket?.items.some(item => item.id === offer.productId)) return;
      await this.record(token, offer.productId, 'click', cartId);
      await this.prisma.recommendationInteraction.updateMany({ where: { requestId: ticket.requestId, productId: offer.productId, addedAt: null }, data: { addedAt: new Date(), cartId } });
    } catch { this.logger.warn('Recommendation cart measurement failed; cart update succeeded'); }
  }

  /** Last recommendation add per product, within 24h. Payment validity is checked at reporting time. */
  async attributeOrder(owner: string | { guestTokenHash: string }, orderId: string) {
    try {
      if (this.config.get<string>('app.recommendationMode') === 'off') return;
      const cart = await this.prisma.cart.findUnique({ where: typeof owner === 'string' ? { userId: owner } : owner, select: { id: true } });
      if (!cart) return;
      const items = await this.prisma.orderItem.findMany({ where: { orderId }, select: { id: true, vendorOffer: { select: { productId: true } } } });
      for (const item of items) {
        const already = await this.prisma.recommendationInteraction.findFirst({ where: { orderItemId: item.id } });
        if (already) continue;
        const exposure = await this.prisma.recommendationInteraction.findFirst({ where: { cartId: cart.id, productId: item.vendorOffer.productId, orderItemId: null, addedAt: { gte: new Date(Date.now() - 86400000) } }, orderBy: { addedAt: 'desc' } });
        if (exposure) await this.prisma.recommendationInteraction.updateMany({ where: { id: exposure.id, orderItemId: null }, data: { orderItemId: item.id } });
      }
    } catch { this.logger.warn('Recommendation order attribution failed; order is unchanged'); }
  }
  async moveCart(tx: Prisma.TransactionClient, from: string, to: string) {
    await tx.recommendationInteraction.updateMany({ where: { cartId: from }, data: { cartId: to } });
  }
  async prune() {
    if (this.pruning) return 0;
    this.pruning = true;
    try {
      const deleted = await this.prisma.recommendationInteraction.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 30 * 86400000) } } });
      return deleted.count;
    } finally { this.pruning = false; }
  }
  async metrics() {
    const since = new Date(Date.now() - 30 * 86400000);
    const groups = await this.prisma.recommendationInteraction.groupBy({ by: ['modelVersion'], where: { createdAt: { gte: since } }, _count: { _all: true, impressedAt: true, clickedAt: true, addedAt: true } });
    const purchases = await this.prisma.recommendationInteraction.findMany({
      where: { createdAt: { gte: since }, orderItem: { order: { status: { not: 'CANCELLED' } }, vendorOrder: { status: { not: 'CANCELLED' } }, returnRequest: { isNot: { status: 'REFUNDED' } } } },
      select: { modelVersion: true, orderItem: { select: { order: { select: { checkoutDetails: true } } } } },
    });
    return groups.map(group => {
      const impressions = group._count.impressedAt;
      // Clicks without a visible impression stay separate; they cannot inflate CTR.
      return { modelVersion: group.modelVersion, impressions, clicks: group._count.clickedAt, cartAdds: group._count.addedAt, attributedPurchases: purchases.filter(row => row.modelVersion === group.modelVersion && ['PAID', 'PAY_ON_FULFILLMENT'].includes(String((row.orderItem?.order.checkoutDetails as Record<string, unknown> | null)?.paymentStatus))).length };
    });
  }
}
