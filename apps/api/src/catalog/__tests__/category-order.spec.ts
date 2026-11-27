import { ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { validate } from 'class-validator';
import { CatalogService } from '../catalog.service';
import { PrismaService } from '../../prisma/prisma.service';
import { ReorderCategoriesDto } from '../dto/reorder-categories.dto';

function setup() {
  const tx = {
    category: {
      findMany: jest
        .fn()
        .mockResolvedValueOnce([{ id: 'a' }, { id: 'b' }])
        .mockResolvedValueOnce([
          { id: 'b', position: 0 },
          { id: 'a', position: 1 },
        ]),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  const prisma = {
    $transaction: jest.fn(async (callback: (tx: unknown) => unknown) => callback(tx)),
  };
  return { tx, prisma, service: new CatalogService(prisma as unknown as PrismaService) };
}

it('saves every sibling position in one serializable transaction without changing hierarchy', async () => {
  const { tx, prisma, service } = setup();
  expect(await service.reorderCategories({ parentId: 'parent', categoryIds: ['b', 'a'] })).toEqual([
    { id: 'b', position: 0 },
    { id: 'a', position: 1 },
  ]);
  expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  });
  expect(tx.category.updateMany.mock.calls).toEqual([
    [{ where: { id: 'b', parentId: 'parent' }, data: { position: 0 } }],
    [{ where: { id: 'a', parentId: 'parent' }, data: { position: 1 } }],
  ]);
});

it.each([['a'], ['a', 'a'], ['a', 'other-parent']])(
  'rejects an incomplete or cross-parent ordering: %j',
  async (...ids) => {
    const { tx, service } = setup();
    await expect(service.reorderCategories({ parentId: null, categoryIds: ids })).rejects.toThrow(
      ConflictException,
    );
    expect(tx.category.updateMany).not.toHaveBeenCalled();
  },
);

it('stops the transaction if a category moved after the sibling list was read', async () => {
  const { tx, service } = setup();
  tx.category.updateMany.mockResolvedValueOnce({ count: 0 });
  await expect(
    service.reorderCategories({ parentId: null, categoryIds: ['a', 'b'] }),
  ).rejects.toThrow('A category moved');
  expect(tx.category.updateMany).toHaveBeenCalledTimes(1);
});

it('requires unique UUIDs in a nonempty order payload', async () => {
  const id = '00000000-0000-4000-a000-000000000001';
  expect(
    await validate(
      Object.assign(new ReorderCategoriesDto(), { parentId: null, categoryIds: [id] }),
    ),
  ).toEqual([]);
  expect(
    (await validate(Object.assign(new ReorderCategoriesDto(), { categoryIds: [id, id] }))).length,
  ).toBeGreaterThan(0);
  expect(
    (await validate(Object.assign(new ReorderCategoriesDto(), { categoryIds: [] }))).length,
  ).toBeGreaterThan(0);
});
