import { ConfigService } from '@nestjs/config';
import { RecommendationTicketService } from '../recommendation-ticket.service';

describe('recommendation exposure ticket', () => {
  const config = new ConfigService({ app: { jwtAccessSecret: 'test-only'.repeat(8) } });
  const service = new RecommendationTicketService(config);
  afterEach(() => jest.useRealTimers());
  it('binds model, placement, product and rank without account information', () => {
    const issued = service.issue('seed', 'test-model', [{ id: 'item', rank: 1, reason: 'same_category' }], 'cart_discovery')!;
    expect(service.verify(issued.token)).toMatchObject({ requestId: issued.requestId, seedProductId: 'seed', placement: 'cart_discovery', items: [{ id: 'item', rank: 1, reason: 'same_category' }] });
    expect(service.verify(`${issued.token}x`)).toBeNull();
    expect(service.verify('broken')).toBeNull();
    expect(service.verify('x'.repeat(9000))).toBeNull();
  });
  it('expires after thirty minutes and accepts no future-dated exposure', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-01-01'));
    const issued = service.issue('seed', 'model', [{ id: 'item', rank: 1, reason: 'same_category' }])!;
    jest.advanceTimersByTime(30 * 60_000 + 1);
    expect(service.verify(issued.token)).toBeNull();
    jest.setSystemTime(new Date('2025-12-31'));
    expect(service.verify(issued.token)).toBeNull();
  });
  it('disables measurement with the shared recommendation mode', () => {
    expect(new RecommendationTicketService(new ConfigService({ app: { recommendationMode: 'off' } })).issue('seed', 'model', [{ id: 'item', rank: 1, reason: 'same_category' }])).toBeNull();
  });
});
