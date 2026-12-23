import { ConfigService } from '@nestjs/config';
import type { PrismaService } from '../../prisma/prisma.service';
import { RecommendationEventsService } from '../recommendation-events.service';
import { RecommendationTicketService } from '../recommendation-ticket.service';
import { RecommendationsController } from '../recommendations.controller';
import type { RecommendationsService } from '../recommendations.service';
import type { Request } from 'express';

describe('trustworthy recommendation measurements', () => {
  const config = new ConfigService({ app: { jwtAccessSecret: 'test-only'.repeat(8) } });
  const tickets = new RecommendationTicketService(config);
  let prisma: { recommendationInteraction: { upsert: jest.Mock; updateMany: jest.Mock; findFirst: jest.Mock; deleteMany: jest.Mock }; vendorOffer: { findUnique: jest.Mock }; cart: { findUnique: jest.Mock }; orderItem: { findMany: jest.Mock } }, events: RecommendationEventsService;
  let token: string;
  beforeEach(() => {
    prisma = { recommendationInteraction: { upsert: jest.fn().mockResolvedValue({}), updateMany: jest.fn().mockResolvedValue({ count: 1 }), findFirst: jest.fn(), deleteMany: jest.fn().mockResolvedValue({ count: 3 }) }, vendorOffer: { findUnique: jest.fn().mockResolvedValue({ productId: 'item' }) }, cart: { findUnique: jest.fn().mockResolvedValue({ id: 'cart' }) }, orderItem: { findMany: jest.fn().mockResolvedValue([{ id: 'line', vendorOffer: { productId: 'item' } }]) } };
    events = new RecommendationEventsService(prisma as unknown as PrismaService, tickets, config);
    token = tickets.issue('seed', 'model', [{ id: 'item', rank: 2, reason: 'similar_details' }])!.token;
  });
  it('rejects unserved products and invalid tickets before database writes', async () => {
    expect(await events.record(token, 'another', 'impression')).toBe(false);
    expect(await events.record('invalid', 'item', 'click')).toBe(false);
    expect(prisma.recommendationInteraction.upsert).not.toHaveBeenCalled();
  });
  it('upserts idempotently and updates only a missing timestamp', async () => {
    expect(await events.record(token, 'item', 'impression')).toBe(true);
    expect(prisma.recommendationInteraction.upsert).toHaveBeenCalledWith(expect.objectContaining({ create: expect.objectContaining({ rank: 2, seedProductId: 'seed', modelVersion: 'model' }), update: {} }));
    expect(prisma.recommendationInteraction.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ impressedAt: null }) }));
  });
  it('cart attribution verifies the actual offer product and fails without breaking shopping', async () => {
    await events.addedToCart(token, 'cart', 'offer');
    expect(prisma.recommendationInteraction.updateMany).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ cartId: 'cart', addedAt: expect.any(Date) }) }));
    prisma.recommendationInteraction.upsert.mockRejectedValue(new Error('database unavailable'));
    await expect(events.addedToCart(token, 'cart', 'offer')).resolves.toBeUndefined();
  });
  it('attributes a genuine order line to the last successful add and respects prior attribution', async () => {
    prisma.recommendationInteraction.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: 'exposure' });
    await events.attributeOrder('user', 'order');
    expect(prisma.orderItem.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { orderId: 'order' } }));
    expect(prisma.recommendationInteraction.updateMany).toHaveBeenCalledWith({ where: { id: 'exposure', orderItemId: null }, data: { orderItemId: 'line' } });
    prisma.recommendationInteraction.updateMany.mockClear();
    prisma.recommendationInteraction.findFirst.mockResolvedValue({ id: 'already-attributed' });
    await events.attributeOrder('user', 'order');
    expect(prisma.recommendationInteraction.updateMany).not.toHaveBeenCalled();
  });
  it('uses a thirty-day retention cutoff and honors browser privacy signals', async () => {
    expect(await events.prune()).toBe(3);
    const cutoff = prisma.recommendationInteraction.deleteMany.mock.calls[0][0].where.createdAt.lt as Date;
    expect(Date.now() - cutoff.getTime()).toBeCloseTo(30 * 86400000, -2);
    const controller = new RecommendationsController({} as RecommendationsService, events);
    expect(await controller.record({ token, productId: 'item', type: 'click' }, { headers: { dnt: '1' } } as unknown as Request)).toEqual({ accepted: false });
    expect(await controller.record({ token, productId: 'item', type: 'click' }, { headers: { 'sec-gpc': '1' } } as unknown as Request)).toEqual({ accepted: false });
    expect(prisma.recommendationInteraction.upsert).not.toHaveBeenCalled();
  });
});
