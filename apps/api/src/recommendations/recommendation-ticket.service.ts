import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

export type RecommendationTicket = {
  requestId: string;
  seedProductId: string;
  modelVersion: string;
  placement: 'product_similar' | 'cart_discovery' | 'personal_discovery';
  issuedAt: number;
  items: Array<{ id: string; rank: number; reason: string }>;
};
const TTL_MS = 30 * 60_000;

/** A signed exposure binds measurements to IDs/ranks actually served by ShopNest. */
@Injectable()
export class RecommendationTicketService {
  constructor(private readonly config: ConfigService) {}
  issue(seedProductId: string, modelVersion: string, items: RecommendationTicket['items'], placement: RecommendationTicket['placement'] = 'product_similar') {
    if (this.config.get<string>('app.recommendationMode') === 'off' || !items.length) return null;
    const ticket: RecommendationTicket = { requestId: randomUUID(), seedProductId, modelVersion, placement, issuedAt: Date.now(), items };
    const payload = Buffer.from(JSON.stringify(ticket)).toString('base64url');
    return { token: `${payload}.${this.sign(payload).toString('base64url')}`, requestId: ticket.requestId };
  }
  verify(token: string): RecommendationTicket | null {
    if (this.config.get<string>('app.recommendationMode') === 'off' || token.length > 8192) return null;
    try {
      const [payload, signature, extra] = token.split('.');
      if (!payload || !signature || extra) return null;
      const expected = this.sign(payload), actual = Buffer.from(signature, 'base64url');
      if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
      const ticket = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as RecommendationTicket;
      const elapsed = Date.now() - ticket.issuedAt;
      if (!['product_similar', 'cart_discovery', 'personal_discovery'].includes(ticket.placement) || !Array.isArray(ticket.items) || ticket.items.length > 24 || !Number.isFinite(elapsed) || elapsed < 0 || elapsed > TTL_MS) return null;
      return ticket;
    } catch { return null; }
  }
  private sign(payload: string) {
    const secret = this.config.get<string>('app.jwtAccessSecret', '');
    if (secret.length < 32) throw new Error('Recommendation signing requires the configured backend secret');
    return createHmac('sha256', secret).update(`shopnest-recommendations-v1:${payload}`).digest();
  }
}
