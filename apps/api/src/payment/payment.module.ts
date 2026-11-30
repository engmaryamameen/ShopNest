import { Module } from '@nestjs/common';
import { PAYMENT_PROVIDER } from './payment.types';
import { MockPaymentAdapter } from './mock-payment.adapter';
import { UnavailablePaymentAdapter } from './unavailable-payment.adapter';
import { ConfigService } from '@nestjs/config';
import { StripeCheckoutAdapter } from './stripe-checkout.adapter';
import { StripeWebhookController } from './stripe-webhook.controller';

export function selectPaymentProvider(config: ConfigService, mock: MockPaymentAdapter, unavailable: UnavailablePaymentAdapter, stripe?: StripeCheckoutAdapter) {
  if (config.get<string>('app.nodeEnv') === 'test') return mock;
  return config.get<string>('app.stripeSecretKey') && stripe ? stripe : unavailable;
}

@Module({
  providers: [
    MockPaymentAdapter,
    UnavailablePaymentAdapter,
    StripeCheckoutAdapter,
    {
      provide: PAYMENT_PROVIDER,
      inject: [ConfigService, MockPaymentAdapter, UnavailablePaymentAdapter, StripeCheckoutAdapter],
      useFactory: selectPaymentProvider,
    },
  ],
  controllers: [StripeWebhookController],
  exports: [PAYMENT_PROVIDER],
})
export class PaymentModule {}
