import { ConfigService } from '@nestjs/config';
import { selectPaymentProvider } from '../payment.module';
import { MockPaymentAdapter } from '../mock-payment.adapter';
import { UnavailablePaymentAdapter } from '../unavailable-payment.adapter';

test.each(['production', 'development', undefined])('never selects the simulated provider in %s', async (environment) => {
  const config = { get: () => environment } as unknown as ConfigService;
  const simulated = {} as MockPaymentAdapter;
  const unavailable = new UnavailablePaymentAdapter();
  expect(selectPaymentProvider(config, simulated, unavailable)).toBe(unavailable);
  await expect(unavailable.charge()).rejects.toMatchObject({ status: 503 });
  await expect(unavailable.refund()).rejects.toMatchObject({ status: 503 });
});

test('allows the simulated provider only in the isolated test environment', () => {
  const config = { get: () => 'test' } as unknown as ConfigService;
  const simulated = {} as MockPaymentAdapter;
  expect(selectPaymentProvider(config, simulated, new UnavailablePaymentAdapter())).toBe(simulated);
});
