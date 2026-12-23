import { loadProductSignals } from '../product-signals';
import { PrismaService } from '../../prisma/prisma.service';

describe('product activity signals', () => {
  it('groups eligible purchases and active carts separately for a product page', async () => {
    const query = jest.fn()
      .mockResolvedValueOnce([{ productId: '00000000-0000-4000-a000-000000000001', soldCount: 51, recentSoldCount: 6, previousSoldCount: 2 }])
      .mockResolvedValueOnce([{ productId: '00000000-0000-4000-a000-000000000001', cartCount: 3 }]);
    const signals = await loadProductSignals({ $queryRaw: query } as unknown as PrismaService, [
      { id: '00000000-0000-4000-a000-000000000001', createdAt: new Date() },
    ]);
    expect(query).toHaveBeenCalledTimes(2);
    const salesSql = query.mock.calls[0][0].strings.join(' ');
    expect(salesSql).toContain("o.status <> 'CANCELLED'");
    expect(salesSql).toContain("vord.status <> 'CANCELLED'");
    expect(salesSql).toContain("'PAID', 'PAY_ON_FULFILLMENT'");
    expect(salesSql).toContain("rr.status = 'REFUNDED'");
    expect(signals.get('00000000-0000-4000-a000-000000000001')).toMatchObject({
      soldCount: 51, cartCount: 3, sellingFast: true, bestseller: true, trending: true, newArrival: true,
    });
  });
});
