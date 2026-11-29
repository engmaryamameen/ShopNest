import { loadProductSignals } from '../product-signals';
import { PrismaService } from '../../prisma/prisma.service';

describe('product activity signals', () => {
  it('groups genuine delivered sales for a product page', async () => {
    const query = jest.fn()
      .mockResolvedValueOnce([{ productId: '00000000-0000-4000-a000-000000000001', soldCount: 51, recentSoldCount: 6, previousSoldCount: 2 }]);
    const signals = await loadProductSignals({ $queryRaw: query } as unknown as PrismaService, [
      { id: '00000000-0000-4000-a000-000000000001', createdAt: new Date() },
    ]);
    expect(query).toHaveBeenCalledTimes(1);
    expect(signals.get('00000000-0000-4000-a000-000000000001')).toMatchObject({
      soldCount: 51, sellingFast: true, bestseller: true, trending: true, newArrival: true,
    });
  });
});
