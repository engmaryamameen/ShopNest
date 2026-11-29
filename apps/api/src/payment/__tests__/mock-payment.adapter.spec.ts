import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { MockPaymentAdapter } from '../mock-payment.adapter';
import { PaymentDeclinedException } from '../payment-declined.exception';

function build(declineAt = 66600) {
  const config = { get: jest.fn().mockReturnValue(declineAt) } as unknown as ConfigService;
  const operations = new Map<string, Record<string, unknown>>();
  const prisma = { testPaymentOperation: { upsert: jest.fn(async ({ where, create }) => {
    if (!operations.has(where.operationKey)) operations.set(where.operationKey, { chargeRef: null, ...create });
    return operations.get(where.operationKey);
  }) } } as unknown as PrismaService;
  return new MockPaymentAdapter(config, prisma);
}
describe('MockPaymentAdapter', () => {
  it('reuses a charge reference and rejects changed amounts', async () => {
    const adapter = build();
    const params = { operationKey: 'checkout-key', orderId: 'order-1', amountCents: 5000, currency: 'USD', requestFingerprint: 'original-order' };
    const first = await adapter.charge(params);
    expect(first.providerRef).toMatch(/^mock_charge_/);
    expect(await adapter.charge({ ...params, orderId: 'new-order-after-rollback' })).toEqual(first);
    await expect(adapter.charge({ ...params, amountCents: 5001 })).rejects.toThrow('reconciliation');
    await expect(adapter.charge({ ...params, requestFingerprint: 'different-order' })).rejects.toThrow('reconciliation');
  });
  it('persists a decline for the same operation', async () => {
    const adapter = build();
    const params = { operationKey: 'decline-key', orderId: 'order-1', amountCents: 66600, currency: 'USD', requestFingerprint: 'original-order' };
    await expect(adapter.charge(params)).rejects.toThrow(PaymentDeclinedException);
    await expect(adapter.charge(params)).rejects.toThrow(PaymentDeclinedException);
  });
  it('reuses a refund result and rejects a changed request', async () => {
    const adapter = build();
    const params = { operationKey: 'return-key', orderId: 'order-1', amountCents: 5000, currency: 'USD', chargeRef: 'mock_charge_x' };
    const first = await adapter.refund(params);
    expect(first.providerRef).toMatch(/^mock_refund_/);
    expect(await adapter.refund(params)).toEqual(first);
    await expect(adapter.refund({ ...params, chargeRef: 'other' })).rejects.toThrow('reconciliation');
  });
});
