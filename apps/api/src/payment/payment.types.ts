export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');

export interface ChargeResult {
  providerRef: string;
  redirectUrl?: string;
}

export interface RefundResult {
  providerRef: string;
}

export interface PaymentProvider {
  /** Throws PaymentDeclinedException on decline — never returns a
   * "declined" result object, so a caller can't forget to check it. */
  charge(params: { operationKey: string; orderId: string; amountCents: number; currency: string; requestFingerprint: string }): Promise<ChargeResult>;
  refund(params: { operationKey: string; orderId: string; amountCents: number; currency: string; chargeRef: string | null }): Promise<RefundResult>;
}
