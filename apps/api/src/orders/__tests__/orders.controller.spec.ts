import { BadRequestException } from '@nestjs/common';
import { OrdersController } from '../orders.controller';
import { OrdersService } from '../orders.service';
import type { JwtPayload } from '../../common/decorators/current-user.decorator';

describe('account checkout requirements', () => {
  const checkout = jest.fn();
  const controller = new OrdersController({ checkout } as unknown as OrdersService);
  const user = { sub: 'account' } as JwtPayload;
  const complete = { idempotencyKey: 'key', contact: { name: 'Shopper', email: 'shopper@example.test', phone: '+12025550123' }, fulfillment: { selections: [{ vendorId: 'vendor', method: 'PICKUP' as const, pickupLocationId: 'location' }] }, expectedTotalCents: 0 };
  beforeEach(() => checkout.mockReset());
  it.each(['contact', 'fulfillment', 'expectedTotalCents'] as const)('rejects missing %s before checkout', (missing) => {
    const request = { ...complete, [missing]: undefined };
    expect(() => controller.checkout(user, request)).toThrow(BadRequestException);
    expect(checkout).not.toHaveBeenCalled();
  });
  it('accepts a reviewed zero total and forwards all details to the order service', () => {
    controller.checkout(user, complete);
    expect(checkout).toHaveBeenCalledWith('account', complete, undefined, true);
  });
});
