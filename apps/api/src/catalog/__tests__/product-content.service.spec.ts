import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ProductContentService } from '../product-content.service';
import { PrismaService } from '../../prisma/prisma.service';

const prisma = {
  product: { findUnique: jest.fn() },
  productContentAttribute: { findFirst: jest.fn(), findUnique: jest.fn(), createMany: jest.fn(), create: jest.fn(), update: jest.fn(), updateMany: jest.fn(), upsert: jest.fn() },
  $transaction: jest.fn(),
};
const service = new ProductContentService(prisma as unknown as PrismaService);
const detail = { groupName: 'Materials & care', label: 'Outer material', value: '<b>Leather & cotton</b>', valueType: 'TEXT' as const, unit: null, position: 1 };
beforeEach(() => jest.resetAllMocks());

test('saves sanitized edits while retaining the existing source identity', async () => {
  prisma.productContentAttribute.findFirst.mockResolvedValue({ id: 'attribute' });
  await service.save('product', detail, 'attribute');
  expect(prisma.productContentAttribute.findFirst).toHaveBeenCalledWith({ where: { id: 'attribute', productId: 'product' }, select: { id: true } });
  expect(prisma.productContentAttribute.update).toHaveBeenCalledWith({ where: { id: 'attribute' }, data: expect.objectContaining({ groupName: 'Materials & care', value: 'Leather & cotton', manuallyEdited: true }) });
});

test('does not allow an attribute belonging to another product to be edited or removed', async () => {
  prisma.productContentAttribute.findFirst.mockResolvedValue(null);
  prisma.productContentAttribute.updateMany.mockResolvedValue({ count: 0 });
  await expect(service.save('product', detail, 'other')).rejects.toBeInstanceOf(NotFoundException);
  await expect(service.remove('product', 'other')).rejects.toBeInstanceOf(NotFoundException);
  expect(prisma.productContentAttribute.update).not.toHaveBeenCalled();
});

test('rejects values that do not match their declared type', async () => {
  await expect(service.save('product', { ...detail, valueType: 'NUMBER', value: '500' })).rejects.toBeInstanceOf(BadRequestException);
  expect(prisma.productContentAttribute.create).not.toHaveBeenCalled();
});

test('backfills existing text without guessing units or overwriting later edits', async () => {
  prisma.product.findUnique.mockResolvedValue({ id: 'product', contentAttributes: [], attributeValues: [{ id: 'old', value: '12 inches', attributeDefinition: { name: 'Length' } }] });
  prisma.$transaction.mockImplementation(async fn => fn(prisma));
  await expect(service.backfill('product')).resolves.toEqual({ processed: 1 });
  expect(prisma.productContentAttribute.upsert).toHaveBeenCalledWith(expect.objectContaining({
    where: { productId_source_sourceKey: { productId: 'product', source: 'LEGACY', sourceKey: 'legacy.old' } },
    create: expect.objectContaining({ value: '12 inches', valueType: 'TEXT', original: '12 inches' }),
    update: {},
  }));
});


test('remapping preserves edited and hidden details and reports differences', async () => {
  prisma.product.findUnique.mockResolvedValue({ id: 'product', sources: [{ source: 'AMAZON', record: { payload: { details: { Material: 'Cotton', Color: 'Blue' } } } }] });
  prisma.$transaction.mockImplementation(async fn => fn(prisma));
  prisma.productContentAttribute.createMany.mockResolvedValue({ count: 0 });
  prisma.productContentAttribute.findUnique
    .mockResolvedValueOnce({ id: 'one', label: 'Fabric', value: 'Linen', unit: null, manuallyEdited: true })
    .mockResolvedValueOnce({ id: 'two', label: 'Color', value: 'Blue', unit: null, hidden: true });
  await expect(service.remapSources('product')).resolves.toEqual({ added: 0, conflicts: 1, conflictDetails: [{ id: 'one', label: 'Fabric', source: 'AMAZON' }] });
  expect(prisma.productContentAttribute.update).not.toHaveBeenCalled();
  expect(prisma.productContentAttribute.createMany).toHaveBeenCalledWith(expect.objectContaining({ skipDuplicates: true }));
});

test('backfill recognizes legacy ABO dimension names after editing or hiding', async () => {
  prisma.product.findUnique.mockResolvedValue({ id: 'product', contentAttributes: [{ source: 'AMAZON_BERKELEY', sourceKey: 'item_dimensions.length', sourceLabel: 'Item length', label: 'Length' }], attributeValues: [{ id: 'old', value: '12 inches', attributeDefinition: { name: 'Item dimensions — length' } }] });
  prisma.$transaction.mockImplementation(async fn => fn(prisma));
  await service.backfill('product');
  expect(prisma.productContentAttribute.upsert).not.toHaveBeenCalled();
});
