import { BadRequestException, ConflictException, Controller, Headers, HttpCode, NotFoundException, Post, Query, RawBodyRequest, Req, Get } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import Stripe = require('stripe');
import { PrismaService } from '../prisma/prisma.service';
import { SkipOriginCheck } from '../common/decorators/skip-origin-check.decorator';

@Controller('payments/stripe')
export class StripeWebhookController {
  private readonly stripe: Stripe | null;

  constructor(private readonly config: ConfigService, private readonly prisma: PrismaService) {
    const key = config.get<string>('app.stripeSecretKey');
    this.stripe = key ? new Stripe(key, { maxNetworkRetries: 2 }) : null;
  }

  @Get('confirm')
  @SkipOriginCheck()
  async confirmReturn(@Query('session_id') sessionId?: string, @Query('order_id') orderId?: string) {
    if (!this.stripe) throw new ConflictException('Stripe is not configured');
    if (!sessionId?.startsWith('cs_') || !orderId) throw new BadRequestException('A Stripe session and order are required');

    const [session, order] = await Promise.all([
      this.stripe.checkout.sessions.retrieve(sessionId),
      this.prisma.order.findUnique({
        where: { id: orderId },
        select: { id: true, status: true, totalCents: true, currency: true, paymentRef: true, checkoutDetails: true },
      }),
    ]);
    const details = order?.checkoutDetails && typeof order.checkoutDetails === 'object' && !Array.isArray(order.checkoutDetails)
      ? order.checkoutDetails as { paymentStatus?: string; stripeSessionId?: string }
      : {};
    // The first successful confirmation replaces paymentRef with the PaymentIntent ID.
    // Keep accepting the original session on refresh by checking its persisted session ID.
    const matchesOrder = order && (order.paymentRef === session.id || details.stripeSessionId === session.id);
    if (!order || session.metadata?.shopnest_order_id !== order.id || !matchesOrder) {
      throw new NotFoundException('Stripe checkout session was not found for this order');
    }
    if (session.status !== 'complete' || session.payment_status !== 'paid') {
      return { status: 'PENDING' as const };
    }
    if (session.amount_total !== order.totalCents || session.currency?.toUpperCase() !== order.currency.toUpperCase()) {
      throw new ConflictException('Stripe payment does not match this order');
    }

    if (order.status === 'CANCELLED') return { status: 'CANCELLED' as const };
    const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
    if (!paymentIntent) throw new ConflictException('Stripe payment confirmation is incomplete');
    await this.prisma.order.update({
      where: { id: order.id },
      data: { paymentRef: paymentIntent, checkoutDetails: { ...details, paymentStatus: 'PAID', stripeSessionId: session.id } },
    });
    return { status: 'PAID' as const };
  }

  @Post('webhook')
  @SkipOriginCheck()
  @HttpCode(200)
  async webhook(@Req() request: RawBodyRequest<Request>, @Headers('stripe-signature') signature?: string) {
    const secret = this.config.get<string>('app.stripeWebhookSecret');
    if (!this.stripe || !secret || !signature || !request.rawBody) throw new Error('Stripe webhook is not configured');
    const event = this.stripe.webhooks.constructEvent(request.rawBody, signature, secret);
    if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.shopnest_order_id;
      const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
      if (orderId && paymentIntent && session.payment_status === 'paid') {
        const order = await this.prisma.order.findUnique({ where: { id: orderId }, select: { checkoutDetails: true } });
        if (order) {
          const current = await this.prisma.order.findUnique({ where: { id: orderId }, select: { status: true } });
          if (current?.status === 'CANCELLED') {
            await this.stripe.refunds.create({ payment_intent: paymentIntent }, { idempotencyKey: `cancelled-order:${orderId}` });
            return { received: true };
          }
          const details = order.checkoutDetails && typeof order.checkoutDetails === 'object' && !Array.isArray(order.checkoutDetails) ? order.checkoutDetails : {};
          await this.prisma.order.update({ where: { id: orderId }, data: { paymentRef: paymentIntent, checkoutDetails: { ...details, paymentStatus: 'PAID', stripeSessionId: session.id } } });
        }
      }
    }
    if (event.type === 'checkout.session.expired') {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.shopnest_order_id;
      if (orderId) await this.releaseExpiredOrder(orderId, session.id);
    }
    return { received: true };
  }

  private async releaseExpiredOrder(orderId: string, sessionId: string) {
    await this.prisma.$transaction(async tx => {
      const order = await tx.order.findUnique({ where: { id: orderId }, include: { vendorOrders: { include: { items: true } } } });
      const details = order?.checkoutDetails as { paymentMethod?: string; paymentStatus?: string } | null;
      if (!order || order.status !== 'PENDING' || order.paymentRef !== sessionId || details?.paymentStatus !== 'PENDING') return;
      for (const vendorOrder of order.vendorOrders) {
        await tx.vendorOrder.update({ where: { id: vendorOrder.id }, data: { status: 'CANCELLED' } });
        const fulfillment = vendorOrder.fulfillmentSnapshot as { method?: string; pickupLocationId?: string } | null;
        for (const item of vendorOrder.items) {
          if (!item.vendorOfferId) continue;
          await tx.vendorOffer.update({ where: { id: item.vendorOfferId }, data: { stockQuantity: { increment: item.quantity } } });
          if (fulfillment?.method === 'PICKUP' && fulfillment.pickupLocationId) {
            await tx.pickupStock.updateMany({
              where: { locationId: fulfillment.pickupLocationId, vendorOfferId: item.vendorOfferId },
              data: { quantity: { increment: item.quantity } },
            });
          }
          await tx.inventoryAdjustment.create({ data: { vendorOfferId: item.vendorOfferId, delta: item.quantity, reason: 'RETURN', reference: orderId } });
        }
      }
      await tx.order.update({ where: { id: orderId }, data: { status: 'CANCELLED', checkoutDetails: { ...(details ?? {}), paymentStatus: 'EXPIRED', stripeSessionId: sessionId } } });
    });
  }
}
