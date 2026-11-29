import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { PaymentProvider } from './payment.types';

/** Fail closed until a real payment workflow is configured. */
@Injectable()
export class UnavailablePaymentAdapter implements PaymentProvider {
  async charge(): Promise<never> {
    throw new ServiceUnavailableException('Payment is temporarily unavailable. Please try again later.');
  }

  async refund(): Promise<never> {
    throw new ServiceUnavailableException('Refund processing is temporarily unavailable. Please try again later.');
  }
}
