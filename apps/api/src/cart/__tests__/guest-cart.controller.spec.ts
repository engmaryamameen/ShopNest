import { CartController } from '../cart.controller';
import { CartService } from '../cart.service';
import { ConfigService } from '@nestjs/config';
import { FulfillmentOptionsService } from '../fulfillment-options.service';
import type { Request, Response } from 'express';

function setup() {
  const cart = { ensureGuestCart: jest.fn().mockResolvedValue(undefined), mergeGuestCart: jest.fn().mockResolvedValue(undefined), getCart: jest.fn().mockResolvedValue({ items: [] }) };
  const config = { get: () => 'production' };
  const res = { cookie: jest.fn(), clearCookie: jest.fn() };
  return { cart, res, controller: new CartController(cart as unknown as CartService, config as unknown as ConfigService, {} as FulfillmentOptionsService) };
}

it('creates an opaque, secure guest session and never stores the raw token', async () => {
  const { cart, res, controller } = setup();
  await controller.getCart({ cookies: {} } as Request, res as unknown as Response);
  const [name, token, options] = res.cookie.mock.calls[0];
  expect(name).toBe('shopnest_guest_cart');
  expect(token).toMatch(/^[a-f0-9]{64}$/);
  expect(options).toMatchObject({ httpOnly: true, secure: true, sameSite: 'lax' });
  expect(cart.ensureGuestCart).toHaveBeenCalledWith(expect.not.stringMatching(token));
  expect(cart.getCart).toHaveBeenCalledWith({ guestTokenHash: cart.ensureGuestCart.mock.calls[0][0] });
});

it('reuses only the session cookie and merges it into the signed-in cart once', async () => {
  const { cart, res, controller } = setup();
  const token = 'a'.repeat(64);
  await controller.getCart({ cookies: { shopnest_guest_cart: token }, user: { sub: 'user-1' } } as unknown as Request, res as unknown as Response);
  expect(cart.mergeGuestCart).toHaveBeenCalledWith('user-1', expect.not.stringMatching(token));
  expect(cart.getCart).toHaveBeenCalledWith('user-1');
  expect(res.clearCookie).not.toHaveBeenCalled();
});

it('does not reuse a malformed guest cookie', async () => {
  const { res, controller } = setup();
  await controller.getCart({ cookies: { shopnest_guest_cart: 'invalid' } } as unknown as Request, res as unknown as Response);
  expect(res.cookie).toHaveBeenCalledWith('shopnest_guest_cart', expect.stringMatching(/^[a-f0-9]{64}$/), expect.any(Object));
});
