import { ConflictException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'crypto';
import type { ChargeResult, PaymentProvider, RefundResult } from './payment.types';
import { PaymentDeclinedException } from './payment-declined.exception';
import { PrismaService } from '../prisma/prisma.service';

/** No real gateway credentials in this scope (see DECISIONS.md) — this is
 * the only PaymentProvider today, selected the same way SmtpMailAdapter
 * would be if it existed. Charges succeed synchronously; an amount that
 * exactly matches the configured decline amount throws instead, so the
 * decline path is directly testable without relying on randomness. */
@Injectable()
export class MockPaymentAdapter implements PaymentProvider {
  constructor(private readonly config: ConfigService, private readonly prisma: PrismaService) {}

  async charge(params: { operationKey: string; orderId: string; amountCents: number; currency: string; requestFingerprint: string }): Promise<ChargeResult> {
    const declineAt = this.config.get<number>('app.paymentMockDeclineCents', 66600);
    const declined = params.amountCents === declineAt;
    const operation = await this.prisma.testPaymentOperation.upsert({ where: { operationKey: params.operationKey }, create: { operationKey: params.operationKey, requestFingerprint: params.requestFingerprint, kind: 'CHARGE', amountCents: params.amountCents, currency: params.currency, status: declined ? 'DECLINED' : 'SUCCEEDED', providerRef: declined ? null : `mock_charge_${randomUUID()}` }, update: {} });
    if (operation.kind !== 'CHARGE' || operation.requestFingerprint !== params.requestFingerprint || operation.amountCents !== params.amountCents || operation.currency !== params.currency) throw new ConflictException('Payment request changed; reconciliation is required');
    if (operation.status === 'DECLINED') throw new PaymentDeclinedException();
    if (operation.status !== 'SUCCEEDED' || !operation.providerRef) throw new ConflictException('Payment outcome requires reconciliation');
    return { providerRef: operation.providerRef };
  }

  // No decline path on refunds in this scope — a mock gateway always
  // honors a refund request.
  async refund(params: { operationKey: string; orderId: string; amountCents: number; currency: string; chargeRef: string | null }): Promise<RefundResult> {
    const operation = await this.prisma.testPaymentOperation.upsert({ where: { operationKey: params.operationKey }, create: { operationKey: params.operationKey, kind: 'REFUND', amountCents: params.amountCents, currency: params.currency, chargeRef: params.chargeRef, status: 'SUCCEEDED', providerRef: `mock_refund_${randomUUID()}` }, update: {} });
    if (operation.kind !== 'REFUND' || operation.amountCents !== params.amountCents || operation.currency !== params.currency || operation.chargeRef !== params.chargeRef || operation.status !== 'SUCCEEDED' || !operation.providerRef) throw new ConflictException('Refund outcome requires reconciliation');
    return { providerRef: operation.providerRef };
  }
}
