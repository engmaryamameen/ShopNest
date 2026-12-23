import { createHash } from 'crypto';
import { GuestOrdersController } from '../guest-orders.controller';
import { OrdersService } from '../orders.service';
import type { Request } from 'express';

describe('guest order controller', () => {
  it('passes only the digest of a valid cookie to the scoped lookup', () => {
    const getGuestOrder = jest.fn();
    const controller = new GuestOrdersController({ getGuestOrder } as unknown as OrdersService);
    const token = 'ab'.repeat(32);
    controller.getOrder({ cookies: { shopnest_guest_cart: token } } as unknown as Request, 'order-id');
    expect(getGuestOrder).toHaveBeenCalledWith('order-id', createHash('sha256').update(token).digest('hex'));
  });

  it('does not accept malformed cookie values as credentials', () => {
    const getGuestOrder = jest.fn();
    const controller = new GuestOrdersController({ getGuestOrder } as unknown as OrdersService);
    controller.getOrder({ cookies: { shopnest_guest_cart: 'invalid' } } as unknown as Request, 'order-id');
    expect(getGuestOrder).toHaveBeenCalledWith('order-id', undefined);
  });

  it('creates and returns a guest-scoped order without exposing the stored token digest', async () => {
    const checkout = jest.fn().mockResolvedValue({ id: 'order-id', guestTokenHash: 'secret' });
    const getGuestOrder = jest.fn().mockResolvedValue({ id: 'order-id' });
    const controller = new GuestOrdersController({ checkout, getGuestOrder } as unknown as OrdersService);
    const token = 'ab'.repeat(32);
    const dto = { idempotencyKey: 'key', contact: { name: 'Guest', email: 'guest@example.test', phone: '+12025550123' }, fulfillment: { selections: [{ vendorId: 'vendor', method: 'PICKUP' as const, pickupLocationId: 'location' }] }, expectedTotalCents: 100 };
    expect(await controller.checkout({ cookies: { shopnest_guest_cart: token }, headers: {} } as unknown as Request, dto)).toEqual({ id: 'order-id' });
    const hash = createHash('sha256').update(token).digest('hex');
    expect(checkout).toHaveBeenCalledWith({ guestTokenHash: hash }, dto, { email: dto.contact.email, snapshot: dto.contact }, true);
    expect(getGuestOrder).toHaveBeenCalledWith('order-id', hash);
  });

  it('rejects guest checkout without required data or a valid browser credential', async () => {
    const checkout = jest.fn();
    const controller = new GuestOrdersController({ checkout } as unknown as OrdersService);
    await expect(controller.checkout({ cookies: {} } as unknown as Request, { idempotencyKey: 'key' })).rejects.toThrow('guest cart session is missing');
    await expect(controller.checkout({ cookies: { shopnest_guest_cart: 'ab'.repeat(32) } } as unknown as Request, { idempotencyKey: 'key' })).rejects.toThrow('Contact, fulfillment and reviewed total are required');
    expect(checkout).not.toHaveBeenCalled();
  });
});
