import { createHash } from 'crypto';

export const GUEST_CART_COOKIE = 'shopnest_guest_cart';

/** The bearer token stays in an HttpOnly cookie; only its digest is stored. */
export function guestCartTokenHash(raw: unknown): string | undefined {
  return typeof raw === 'string' && /^[a-f0-9]{64}$/.test(raw)
    ? createHash('sha256').update(raw).digest('hex')
    : undefined;
}
