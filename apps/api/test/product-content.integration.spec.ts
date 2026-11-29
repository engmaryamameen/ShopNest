import { PrismaClient, CatalogSource } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { CatalogImportService } from '../src/catalog-import/catalog-import.service';
import { mapStructuredContent } from '../src/catalog-import/structured-content';
import { ProductContentService } from '../src/catalog/product-content.service';
import { CatalogService } from '../src/catalog/catalog.service';

const db = new PrismaClient();
beforeAll(() => {
  if (process.env.NODE_ENV !== 'test' || process.env.SHOPNEST_DISPOSABLE_DB !== 'true') throw new Error('Disposable test database required');
});
afterAll(async () => { await db.$disconnect(); });

it('persists imported details, protects administrator edits, and returns only visible product details', async () => {
  const suffix = randomUUID();
  const category = await db.category.create({ data: { name: `Shoes ${suffix}`, slug: `shoes-${suffix}` } });
  const run = await db.catalogImportRun.create({ data: { source: CatalogSource.AMAZON_BERKELEY } });
  const record = { material: [{ language_tag: 'en_US', value: 'Leather' }], item_dimensions: { length: { value: 25, unit: 'centimeters', normalized_value: { value: 9.84, unit: 'inches' } } } };
  const incoming = { externalId: suffix, name: 'Walking shoe', description: 'Shoe', categoryName: 'Shoes', targetCategoryId: category.id, imageCount: 0, specifications: { Material: 'Leather', 'Item dimensions — length': '25 centimeters' }, sourceRecord: record, contentAttributes: mapStructuredContent('abo', record) };
  const importer = new CatalogImportService(db as never, {} as never, {} as never);
  await db.$transaction(tx => (importer as any).createProduct(tx, CatalogSource.AMAZON_BERKELEY, incoming, run.id));
  const source = await db.productSource.findUniqueOrThrow({ where: { source_externalId: { source: CatalogSource.AMAZON_BERKELEY, externalId: suffix } }, include: { record: true, product: true } });
  expect(source.record?.payload).toEqual(record);
  await db.product.update({ where: { id: source.productId }, data: { publishStatus: 'PUBLISHED' } });
  const content = new ProductContentService(db as never);
  const catalog = new CatalogService(db as never);
  let detail = await catalog.getProductBySlug(source.product.slug);
  expect(detail.contentAttributes).toEqual(expect.arrayContaining([expect.objectContaining({ label: 'Item length', value: 25, unit: 'centimeters' })]));
  expect(detail.ratingCount).toBe(0);
  expect(detail.attributes).toHaveLength(0);
  expect(JSON.stringify(detail)).not.toContain('normalized_value');
  await catalog.updateProduct(source.productId, { specifications: { Material: 'Canvas', 'Item dimensions — length': '25 centimeters' } });
  const mapped = await content.remapSources(source.productId);
  expect(mapped.conflicts).toBe(1);
  detail = await catalog.getProductBySlug(source.product.slug);
  expect(detail.contentAttributes).toEqual(expect.arrayContaining([expect.objectContaining({ label: 'Material', value: 'Canvas' })]));
  const dimension = (await content.adminContent(source.productId)).attributes.find(item => item.sourceKey === 'item_dimensions.length')!;
  await content.remove(source.productId, dimension.id);
  await content.backfill(source.productId);
  await content.remapSources(source.productId);
  detail = await catalog.getProductBySlug(source.product.slug);
  expect(detail.contentAttributes.some(item => item.label === 'Item length')).toBe(false);
  expect(detail.attributes.some(item => item.name === 'Item dimensions — length')).toBe(false);
});

it('creates a vendor-owned draft with the same structured details and publishes them after review', async () => {
  const suffix = randomUUID();
  const category = await db.category.create({ data: { name: `Home ${suffix}`, slug: `home-${suffix}` } });
  const vendor = await db.vendor.create({ data: { name: `Seller ${suffix}`, slug: `seller-${suffix}`, contactEmail: 'seller@example.invalid', status: 'APPROVED' } });
  const user = await db.user.create({ data: { email: `owner-${suffix}@example.invalid`, passwordHash: 'unused', role: 'VENDOR' } });
  await db.vendor.upsert({ where: { slug: 'shopnest-direct' }, create: { name: 'ShopNest Direct', slug: 'shopnest-direct', contactEmail: 'shop@example.invalid', status: 'APPROVED' }, update: {} });
  const catalog = new CatalogService(db as never);
  const created = await catalog.createProduct({ name: `Lamp ${suffix}`, description: 'Adjustable table lamp', categoryId: category.id, priceCents: 2300, stockQuantity: 3, contentAttributes: [
    { groupName: 'Materials & care', label: 'Material', valueType: 'TEXT', value: 'Steel & glass', position: 0 },
    { groupName: 'Measurements', label: 'Height', valueType: 'NUMBER', value: 25, unit: 'cm', position: 1 },
  ] }, { vendorId: vendor.id, userId: user.id });
  const product = await db.product.findUniqueOrThrow({ where: { id: created.id }, include: { offers: true, contentAttributes: true } });
  expect(product.publishStatus).toBe('DRAFT');
  expect(product.offers).toEqual([expect.objectContaining({ vendorId: vendor.id, status: 'DRAFT', priceCents: 2300 })]);
  expect(product.contentAttributes).toEqual(expect.arrayContaining([expect.objectContaining({ label: 'Material', value: 'Steel & glass' }), expect.objectContaining({ label: 'Height', value: 25, unit: 'cm' })]));
  await expect(catalog.getProductBySlug(product.slug)).rejects.toThrow();
  await catalog.updateProduct(product.id, { isActive: true });
  const publicDetail = await catalog.getProductBySlug(product.slug);
  expect(publicDetail.contentAttributes).toEqual(expect.arrayContaining([expect.objectContaining({ label: 'Material', value: 'Steel & glass' }), expect.objectContaining({ label: 'Height', value: 25, unit: 'cm' })]));
  expect(publicDetail.offers[0].vendor.id).toBe(vendor.id);
});
