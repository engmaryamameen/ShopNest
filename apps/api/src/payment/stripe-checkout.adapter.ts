import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe = require('stripe');
import type { PaymentProvider } from './payment.types';

@Injectable()
export class StripeCheckoutAdapter implements PaymentProvider {
  private readonly stripe: Stripe | null;
  private readonly webUrl: string;

  constructor(config: ConfigService) {
    const secretKey = config.get<string>('app.stripeSecretKey');
    this.stripe = secretKey ? new Stripe(secretKey, { maxNetworkRetries: 2 }) : null;
    this.webUrl = config.get<string>('app.webUrl', 'http://localhost:3000');
  }

  async charge(input: { operationKey: string; orderId: string; amountCents: number; currency: string; requestFingerprint: string }) {
    if (!this.stripe) throw new Error('Stripe is not configured');
    const session = await this.stripe.checkout.sessions.create({
      mode: 'payment',
      client_reference_id: input.orderId,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: input.currency.toLowerCase(),
          unit_amount: input.amountCents,
          product_data: { name: 'ShopNest order' },
        },
      }],
      metadata: { shopnest_order_id: input.orderId, shopnest_fingerprint: input.requestFingerprint },
      payment_intent_data: { metadata: { shopnest_order_id: input.orderId } },
      success_url: `${this.webUrl}/checkout/stripe/success?session_id={CHECKOUT_SESSION_ID}&order_id=${encodeURIComponent(input.orderId)}`,
      cancel_url: `${this.webUrl}/checkout?payment=cancelled&order_id=${encodeURIComponent(input.orderId)}`,
    }, { idempotencyKey: input.operationKey });
    if (!session.url) throw new Error('Stripe did not return a checkout URL');
    return { providerRef: session.id, redirectUrl: session.url };
  }

  async refund(input: { operationKey: string; amountCents: number; chargeRef: string | null }) {
    if (!this.stripe) throw new Error('Stripe is not configured');
    if (!input.chargeRef) throw new Error('Stripe payment reference is missing');
    const session = input.chargeRef.startsWith('cs_') ? await this.stripe.checkout.sessions.retrieve(input.chargeRef) : null;
    if (session && session.payment_status !== 'paid') {
      if (session.status === 'open') await this.stripe.checkout.sessions.expire(session.id);
      return { providerRef: session.id };
    }
    const paymentIntent = session ? session.payment_intent : input.chargeRef;
    const paymentIntentId = typeof paymentIntent === 'string' ? paymentIntent : paymentIntent?.id;
    if (!paymentIntentId) throw new Error('Stripe payment is not complete and cannot be refunded');
    const refund = await this.stripe.refunds.create({ payment_intent: paymentIntentId, amount: input.amountCents }, { idempotencyKey: input.operationKey });
    return { providerRef: refund.id };
  }
}
