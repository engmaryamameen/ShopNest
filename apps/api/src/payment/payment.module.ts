import { Module } from '@nestjs/common';
import { PAYMENT_PROVIDER } from './payment.types';
import { MockPaymentAdapter } from './mock-payment.adapter';
import { UnavailablePaymentAdapter } from './unavailable-payment.adapter';
import { ConfigService } from '@nestjs/config';

export function selectPaymentProvider(config: ConfigService, mock: MockPaymentAdapter, unavailable: UnavailablePaymentAdapter) {
  return config.get<string>('app.nodeEnv') === 'test' ? mock : unavailable;
}

@Module({
  providers: [
    MockPaymentAdapter,
    UnavailablePaymentAdapter,
    {
      provide: PAYMENT_PROVIDER,
      inject: [ConfigService, MockPaymentAdapter, UnavailablePaymentAdapter],
      useFactory: selectPaymentProvider,
    },
  ],
  exports: [PAYMENT_PROVIDER],
})
export class PaymentModule {}
