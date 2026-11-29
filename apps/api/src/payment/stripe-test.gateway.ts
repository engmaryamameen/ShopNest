import Stripe = require('stripe');

type ExpectedIntent = { intentId: string; attemptId: string; amountCents: number; currency: string };

/**
 * Stripe test-mode primitives for the future reservation/payment workflow.
 * This is deliberately not a PaymentProvider: an intent can be pending or
 * require customer action, whereas the legacy interface assumes immediate
 * success. Nothing in checkout constructs this gateway yet.
 */
export class StripeTestGateway {
  private readonly stripe: Stripe;

  constructor(secretKey: string, stripe?: Stripe) {
    if (!secretKey.startsWith('sk_test_')) throw new Error('Stripe test secret key is required');
    this.stripe = stripe ?? new Stripe(secretKey, { maxNetworkRetries: 2 });
  }

  async createIntent(input: { attemptId: string; amountCents: number; currency: string; idempotencyKey: string }) {
    if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0) throw new Error('Payment amount must be a positive integer');
    if (!input.attemptId || !input.idempotencyKey) throw new Error('Payment attempt and idempotency key are required');
    const intent = await this.stripe.paymentIntents.create({
      amount: input.amountCents,
      currency: input.currency.toLowerCase(),
      automatic_payment_methods: { enabled: true },
      metadata: { shopnest_attempt_id: input.attemptId },
    }, { idempotencyKey: input.idempotencyKey });
    this.assertTestMode(intent.livemode);
    return intent;
  }

  async retrieveIntent(intentId: string) {
    const intent = await this.stripe.paymentIntents.retrieve(intentId);
    this.assertTestMode(intent.livemode);
    return intent;
  }

  /** Retrieve Stripe's current state instead of relying on webhook delivery order. */
  async retrieveAttemptIntent(expected: ExpectedIntent) {
    const intent = await this.retrieveIntent(expected.intentId);
    this.assertAttempt(intent, expected);
    return intent;
  }

  /** Never infer that an in-flight payment has failed or release its stock. */
  async cancelAttemptIntent(expected: ExpectedIntent & { idempotencyKey: string }) {
    if (!expected.idempotencyKey) throw new Error('Cancellation idempotency key is required');
    const current = await this.retrieveAttemptIntent(expected);
    if (current.status === 'canceled') return current;
    if (!['requires_payment_method', 'requires_confirmation', 'requires_action', 'requires_capture'].includes(current.status)) {
      throw new Error('Payment cannot be safely cancelled; reconciliation is required');
    }
    const cancelled = await this.stripe.paymentIntents.cancel(expected.intentId, {}, { idempotencyKey: expected.idempotencyKey });
    this.assertTestMode(cancelled.livemode);
    this.assertAttempt(cancelled, expected);
    if (cancelled.status !== 'canceled') throw new Error('Payment cancellation requires reconciliation');
    return cancelled;
  }

  async refund(input: { intentId: string; amountCents: number; idempotencyKey: string }) {
    if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0 || !input.idempotencyKey) throw new Error('Refund amount and idempotency key are required');
    await this.retrieveIntent(input.intentId);
    return this.stripe.refunds.create({ payment_intent: input.intentId, amount: input.amountCents }, { idempotencyKey: input.idempotencyKey });
  }

  verifyEvent(rawBody: Buffer, signature: string, webhookSecret: string) {
    if (!Buffer.isBuffer(rawBody) || !signature || !webhookSecret.startsWith('whsec_')) throw new Error('Stripe webhook verification details are required');
    const event = this.stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
    this.assertTestMode(event.livemode);
    return event;
  }

  private assertTestMode(livemode: boolean) {
    if (livemode !== false) throw new Error('Live Stripe objects are not permitted');
  }

  private assertAttempt(intent: Stripe.PaymentIntent, expected: ExpectedIntent) {
    if (!expected.attemptId || !Number.isSafeInteger(expected.amountCents) || expected.amountCents <= 0 || !/^[a-z]{3}$/i.test(expected.currency)) {
      throw new Error('Valid payment attempt details are required');
    }
    if (intent.id !== expected.intentId || intent.metadata?.shopnest_attempt_id !== expected.attemptId || intent.amount !== expected.amountCents || intent.currency.toLowerCase() !== expected.currency.toLowerCase()) {
      throw new Error('Payment does not match the reserved checkout; reconciliation is required');
    }
    if (intent.status === 'succeeded' && intent.amount_received !== expected.amountCents) {
      throw new Error('Received payment amount does not match the reserved checkout');
    }
  }
}
