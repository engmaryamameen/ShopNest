import Stripe = require('stripe');
import { StripeTestGateway } from '../stripe-test.gateway';

const testKey = 'sk_test_not_a_real_key';

test('refuses live and missing keys before making any request', () => {
  expect(() => new StripeTestGateway('sk_live_example')).toThrow('test secret key');
  expect(() => new StripeTestGateway('')).toThrow('test secret key');
});

test('creates an unconfirmed intent using a stable idempotency key and preserves pending status', async () => {
  const create = jest.fn().mockResolvedValue({ id: 'pi_test', livemode: false, status: 'requires_action', client_secret: 'secret' });
  const stripe = { paymentIntents: { create } } as unknown as Stripe;
  const gateway = new StripeTestGateway(testKey, stripe);
  const intent = await gateway.createIntent({ attemptId: 'attempt-1', amountCents: 1234, currency: 'USD', idempotencyKey: 'attempt-key' });
  expect(intent.status).toBe('requires_action');
  expect(create).toHaveBeenCalledWith({ amount: 1234, currency: 'usd', automatic_payment_methods: { enabled: true }, metadata: { shopnest_attempt_id: 'attempt-1' } }, { idempotencyKey: 'attempt-key' });
  await expect(gateway.createIntent({ attemptId: 'a', amountCents: 0, currency: 'usd', idempotencyKey: 'key' })).rejects.toThrow('positive integer');
});

test('preserves refund status and rejects live-mode objects', async () => {
  const create = jest.fn().mockResolvedValue({ id: 're_test', status: 'pending' });
  const retrieve = jest.fn().mockResolvedValueOnce({ id: 'pi_test', livemode: false }).mockResolvedValueOnce({ id: 'pi_live', livemode: true });
  const stripe = { refunds: { create }, paymentIntents: { retrieve } } as unknown as Stripe;
  const gateway = new StripeTestGateway(testKey, stripe);
  const input = { intentId: 'pi_test', amountCents: 500, idempotencyKey: 'refund-key' };
  expect((await gateway.refund(input)).status).toBe('pending');
  expect(create).toHaveBeenCalledWith({ payment_intent: 'pi_test', amount: 500 }, { idempotencyKey: 'refund-key' });
  await expect(gateway.refund(input)).rejects.toThrow('Live Stripe objects');
  expect(create).toHaveBeenCalledTimes(1);
});

test('validates signed raw webhook bytes and rejects tampering and live events', () => {
  const stripe = new Stripe(testKey);
  const gateway = new StripeTestGateway(testKey, stripe);
  const secret = 'whsec_test_secret';
  const payload = JSON.stringify({ id: 'evt_test', object: 'event', type: 'payment_intent.succeeded', livemode: false, data: { object: { id: 'pi_test' } } });
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret });
  expect(gateway.verifyEvent(Buffer.from(payload), signature, secret).id).toBe('evt_test');
  expect(() => gateway.verifyEvent(Buffer.from(`${payload} `), signature, secret)).toThrow();
  const livePayload = JSON.stringify({ id: 'evt_live', object: 'event', type: 'payment_intent.succeeded', livemode: true, data: { object: { id: 'pi_live' } } });
  const liveSignature = stripe.webhooks.generateTestHeaderString({ payload: livePayload, secret });
  expect(() => gateway.verifyEvent(Buffer.from(livePayload), liveSignature, secret)).toThrow('Live Stripe objects');
});

test('reconciles only an intent matching the reserved attempt and full received amount', async () => {
  const expected = { intentId: 'pi_test', attemptId: 'attempt-1', amountCents: 1234, currency: 'USD' };
  const matching = { id: 'pi_test', livemode: false, metadata: { shopnest_attempt_id: 'attempt-1' }, amount: 1234, amount_received: 1234, currency: 'usd', status: 'succeeded' };
  const retrieve = jest.fn().mockResolvedValue(matching);
  const gateway = new StripeTestGateway(testKey, { paymentIntents: { retrieve } } as unknown as Stripe);
  expect((await gateway.retrieveAttemptIntent(expected)).status).toBe('succeeded');
  for (const changed of [{ metadata: { shopnest_attempt_id: 'another' } }, { amount: 1235 }, { currency: 'eur' }, { amount_received: 1200 }, { id: 'pi_other' }]) {
    retrieve.mockResolvedValueOnce({ ...matching, ...changed });
    await expect(gateway.retrieveAttemptIntent(expected)).rejects.toThrow();
  }
});

test('only cancels verified cancellable intents and never assumes processing is safe to release', async () => {
  const expected = { intentId: 'pi_test', attemptId: 'attempt-1', amountCents: 1234, currency: 'USD', idempotencyKey: 'cancel-key' };
  const base = { id: 'pi_test', livemode: false, metadata: { shopnest_attempt_id: 'attempt-1' }, amount: 1234, currency: 'usd' };
  const retrieve = jest.fn().mockResolvedValueOnce({ ...base, status: 'processing' }).mockResolvedValueOnce({ ...base, status: 'requires_action' }).mockResolvedValueOnce({ ...base, status: 'canceled' });
  const cancel = jest.fn().mockResolvedValue({ ...base, status: 'canceled' });
  const gateway = new StripeTestGateway(testKey, { paymentIntents: { retrieve, cancel } } as unknown as Stripe);
  await expect(gateway.cancelAttemptIntent(expected)).rejects.toThrow('reconciliation');
  expect(cancel).not.toHaveBeenCalled();
  expect((await gateway.cancelAttemptIntent(expected)).status).toBe('canceled');
  expect(cancel).toHaveBeenCalledWith('pi_test', {}, { idempotencyKey: 'cancel-key' });
  expect((await gateway.cancelAttemptIntent(expected)).status).toBe('canceled');
  expect(cancel).toHaveBeenCalledTimes(1);
});
