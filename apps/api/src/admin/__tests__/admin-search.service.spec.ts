import { Role } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { AdminSearchService } from '../admin-search.service';
import { AdminSearchDto } from '../dto/admin-search.dto';
import { PrismaService } from '../../prisma/prisma.service';

function setup() {
  const prisma = {
    category: {
      findMany: jest
        .fn()
        .mockResolvedValueOnce([{ id: 'cat', name: 'Laptops', parentId: 'computers' }])
        .mockResolvedValueOnce([{ id: 'computers', name: 'Computers', parentId: 'electronics' }])
        .mockResolvedValueOnce([{ id: 'electronics', name: 'Electronics', parentId: null }])
        .mockResolvedValue([]),
    },
    product: {
      findMany: jest
        .fn()
        .mockResolvedValue([
          { id: 'product', name: 'Laptop', category: { name: 'Laptops' }, publishStatus: 'DRAFT' },
        ]),
    },
    vendor: { findMany: jest.fn().mockResolvedValue([]) },
    user: { findMany: jest.fn().mockResolvedValue([]) },
    review: { findMany: jest.fn().mockResolvedValue([]) },
    promotion: { findMany: jest.fn().mockResolvedValue([]) },
    returnRequest: { findMany: jest.fn().mockResolvedValue([]) },
    $queryRaw: jest.fn().mockResolvedValue([]),
  };
  return { prisma, service: new AdminSearchService(prisma as unknown as PrismaService) };
}
it('returns bounded catalog results with actionable deep links and category context', async () => {
  const { prisma, service } = setup();
  const results = await service.search('laptop', false);
  expect(results).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        kind: 'category',
        description: 'Electronics / Computers / Laptops',
        href: '/admin/categories?category=cat',
      }),
      expect.objectContaining({ kind: 'product', href: '/admin/products?focus=product' }),
    ]),
  );
  expect(prisma.category.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 4 }));
  expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 4 }));
});
it('excludes administrative accounts for ordinary admins and never returns credential fields', async () => {
  const { prisma, service } = setup();
  prisma.user.findMany.mockResolvedValue([
    {
      id: 'user',
      email: 'customer@example.com',
      fullName: 'Customer',
      role: Role.CUSTOMER,
      passwordHash: 'private',
    },
  ]);
  const result = await service.search('customer', false);
  expect(prisma.user.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: expect.objectContaining({ role: { notIn: [Role.ADMIN, Role.SUPER_ADMIN] } }),
      select: { id: true, email: true, fullName: true, role: true },
    }),
  );
  expect(JSON.stringify(result)).not.toContain('private');
});
it('passes search strings as values and treats SQL wildcard characters literally', async () => {
  const { prisma, service } = setup();
  await service.search("a%'--", true);
  const call = prisma.$queryRaw.mock.calls[0];
  expect(call[0].join('')).not.toContain("a%'--");
  expect(call[1]).toBe("%a\\%'--%");
});
it('validates the global query length and trims surrounding whitespace', async () => {
  const valid = plainToInstance(AdminSearchDto, { q: '  laptop  ' });
  expect(await validate(valid)).toEqual([]);
  expect(valid.q).toBe('laptop');
  expect((await validate(plainToInstance(AdminSearchDto, { q: 'x' }))).length).toBeGreaterThan(0);
  expect(
    (await validate(plainToInstance(AdminSearchDto, { q: 'x'.repeat(81) }))).length,
  ).toBeGreaterThan(0);
});
