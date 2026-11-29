/** @jest-environment node */
import { config } from './middleware';

it('protects account order history while allowing the cart and guest order detail routes', () => {
  expect(config.matcher).toContain('/checkout');
  expect(config.matcher).toContain('/orders');
  expect(config.matcher).toContain('/account/:path*');
  expect(config.matcher).toContain('/admin/:path*');
  expect(config.matcher).not.toContain('/cart/:path*');
  expect(config.matcher).not.toContain('/orders/:path*');
});
