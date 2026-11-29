import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CatalogService } from '../catalog.service';
import { PrismaService } from '../../prisma/prisma.service';
import { PromotionsService } from '../../promotions/promotions.service';

const CATEGORY_ID = '00000000-0000-4000-a000-000000000001';
const PRODUCT_ID = '00000000-0000-4000-a000-000000000002';
const SYSTEM_VENDOR_ID = '00000000-0000-4000-a000-000000000099';

function prismaUniqueViolation(): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('duplicate', {
    code: 'P2002',
    clientVersion: '6.10.1',
  });
}

function makeTxMock() {
  return {
    category: { findUnique: jest.fn(), findMany: jest.fn(), delete: jest.fn(), count: jest.fn() },
    product: {
      findUnique: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    productMedia: { create: jest.fn() },
    vendor: { findUnique: jest.fn() },
    vendorOffer: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    inventoryAdjustment: { create: jest.fn() },
  };
}

function makePrismaMock(tx: ReturnType<typeof makeTxMock>) {
  return {
    category: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    brand: { findMany: jest.fn(), findUnique: jest.fn() },
    vendor: { findUnique: jest.fn().mockResolvedValue({ id: SYSTEM_VENDOR_ID }) },
    orderItem: { groupBy: jest.fn().mockResolvedValue([]) },
    vendorOffer: { fields: { priceCents: { modelName: 'VendorOffer', name: 'priceCents' } } },
    product: {
      create: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    $transaction: jest.fn(async (cb: (tx: unknown) => unknown) => cb(tx)),
    $queryRaw: jest.fn(),
  };
}

describe('CatalogService', () => {
  let service: CatalogService;
  let tx: ReturnType<typeof makeTxMock>;
  let prisma: ReturnType<typeof makePrismaMock>;

  beforeEach(async () => {
    tx = makeTxMock();
    tx.vendor.findUnique.mockResolvedValue({ id: SYSTEM_VENDOR_ID });
    prisma = makePrismaMock(tx);

    const module: TestingModule = await Test.createTestingModule({
      providers: [CatalogService, { provide: PrismaService, useValue: prisma }],
    }).compile();

    service = module.get<CatalogService>(CatalogService);
  });

  it('lists only brands with buyable storefront products and counts the same products', async () => {
    prisma.brand.findMany.mockResolvedValue([{ id: 'brand-1', name: 'AmazonBasics', slug: 'amazonbasics', logoUrl: null, _count: { products: 2 } }]);
    const brands = await service.listStorefrontBrands();
    expect(brands).toEqual([{ id: 'brand-1', name: 'AmazonBasics', slug: 'amazonbasics', logoUrl: null, productCount: 2 }]);
    expect(prisma.brand.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { products: { some: { publishStatus: 'PUBLISHED', offers: { some: { status: 'ACTIVE', stockQuantity: { gt: 0 }, vendor: { status: 'APPROVED' } } } } } },
      select: expect.objectContaining({ _count: { select: { products: { where: { publishStatus: 'PUBLISHED', offers: { some: { status: 'ACTIVE', stockQuantity: { gt: 0 }, vendor: { status: 'APPROVED' } } } } } } } }),
    }));
  });

  it('returns real assignment counts for admin categories using one grouped product query', async () => {
    prisma.category.findMany.mockResolvedValue([
      { id: 'root', name: 'Electronics', slug: 'electronics' },
      { id: 'child', name: 'Computers', slug: 'computers' },
    ]);
    prisma.product.groupBy.mockResolvedValue([{ categoryId: 'child', _count: { _all: 7 } }]);
    const categories = await service.listAdminCategories();
    expect(categories).toEqual(expect.arrayContaining([
      expect.objectContaining({ id: 'root', directProductCount: 0 }),
      expect.objectContaining({ id: 'child', directProductCount: 7 }),
    ]));
    expect(prisma.product.groupBy).toHaveBeenCalledWith({ by: ['categoryId'], _count: { _all: true } });
  });

  it('ranks subcategories using published products with active offers from approved vendors', async () => {
    prisma.category.findMany.mockResolvedValue([
      { id: 'root', parentId: null, name: 'Electronics', slug: 'electronics', isActive: true },
      { id: 'audio', parentId: 'root', name: 'Audio', slug: 'audio', isActive: true },
    ]);
    prisma.product.groupBy.mockResolvedValue([
      { categoryId: 'audio', _max: { createdAt: new Date('2026-11-01') } },
    ]);

    expect(await service.listRecentSubcategories()).toEqual([
      expect.objectContaining({ slug: 'audio', latestProductAt: new Date('2026-11-01') }),
    ]);
    expect(prisma.product.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      by: ['categoryId'],
      where: { publishStatus: 'PUBLISHED', offers: { some: { status: 'ACTIVE', vendor: { status: 'APPROVED' } } } },
    }));
  });

  describe('createCategory', () => {
    it('requires an image for an active main department', async () => {
      await expect(service.createCategory({ name: 'New department' })).rejects.toThrow(
        'Main categories need an image',
      );
      expect(prisma.category.create).not.toHaveBeenCalled();
    });
    it('slugifies the name when no slug is provided', async () => {
      prisma.category.findUnique.mockResolvedValue(null);
      prisma.category.create.mockResolvedValue({
        id: CATEGORY_ID,
        name: 'Home & Garden',
        slug: 'home-garden',
      });

      await service.createCategory({
        name: 'Home & Garden',
        imageUrl: 'http://localhost:3001/uploads/home.png',
      } as never);

      expect(prisma.category.create).toHaveBeenCalledWith({
        data: {
          name: 'Home & Garden',
          slug: 'home-garden',
          parentId: null,
          imageUrl: 'http://localhost:3001/uploads/home.png',
          position: 0,
          isActive: true,
        },
      });
    });

    it('appends a numeric suffix when the derived slug already exists', async () => {
      prisma.category.findUnique
        .mockResolvedValueOnce({ id: 'existing', slug: 'books' }) // "books" taken
        .mockResolvedValueOnce(null); // "books-2" free
      prisma.category.create.mockResolvedValue({ id: CATEGORY_ID, name: 'Books', slug: 'books-2' });

      await service.createCategory({
        name: 'Books',
        imageUrl: 'http://localhost:3001/uploads/books.png',
      } as never);

      expect(prisma.category.create).toHaveBeenCalledWith({
        data: {
          name: 'Books',
          slug: 'books-2',
          parentId: null,
          imageUrl: 'http://localhost:3001/uploads/books.png',
          position: 0,
          isActive: true,
        },
      });
    });

    it('translates a Prisma unique-constraint race into a 409 ConflictException', async () => {
      prisma.category.findUnique.mockResolvedValue(null);
      prisma.category.create.mockRejectedValue(prismaUniqueViolation());

      await expect(
        service.createCategory({
          name: 'Books',
          imageUrl: 'http://localhost:3001/uploads/books.png',
        } as never),
      ).rejects.toThrow(ConflictException);
    });

    it('rejects a category pointed at a parent that does not exist', async () => {
      prisma.category.findUnique.mockResolvedValue(null); // parent lookup fails

      await expect(
        service.createCategory({ name: 'Laptops', parentId: 'missing-parent' } as never),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.category.create).not.toHaveBeenCalled();
    });
  });

  describe('updateCategory', () => {
    it('removes an optional subcategory image and clears its attribution', async () => {
      prisma.category.findUnique.mockResolvedValue({
        id: CATEGORY_ID,
        parentId: 'parent',
        isActive: true,
        imageUrl: 'https://example.com/old.png',
      });
      await service.updateCategory(CATEGORY_ID, { imageUrl: null });
      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: CATEGORY_ID },
        data: expect.objectContaining({ imageUrl: null, imageAttribution: expect.anything() }),
      });
    });

    it('does not allow an active main category image to be removed', async () => {
      prisma.category.findUnique.mockResolvedValue({
        id: CATEGORY_ID,
        parentId: null,
        isActive: true,
        imageUrl: 'https://example.com/old.png',
      });
      await expect(service.updateCategory(CATEGORY_ID, { imageUrl: null })).rejects.toThrow(
        'Main categories need an image',
      );
      expect(prisma.category.update).not.toHaveBeenCalled();
    });

    it('can remove a main image when hiding the category in the same save', async () => {
      prisma.category.findUnique.mockResolvedValue({
        id: CATEGORY_ID,
        parentId: null,
        isActive: true,
        imageUrl: 'https://example.com/old.png',
      });
      await service.updateCategory(CATEGORY_ID, { imageUrl: null, isActive: false });
      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: CATEGORY_ID },
        data: expect.objectContaining({ imageUrl: null, isActive: false }),
      });
    });
    it('requires an image when promoting an active subcategory to a main department', async () => {
      prisma.category.findUnique.mockResolvedValue({
        id: CATEGORY_ID,
        parentId: 'parent',
        isActive: true,
        imageUrl: null,
      });
      await expect(service.updateCategory(CATEGORY_ID, { parentId: null })).rejects.toThrow(
        'Main categories need an image',
      );
      expect(prisma.category.update).not.toHaveBeenCalled();
    });
    it('rejects an update with no fields provided', async () => {
      await expect(service.updateCategory(CATEGORY_ID, {} as never)).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.category.findUnique).not.toHaveBeenCalled();
    });

    it('throws NotFoundException when the category does not exist', async () => {
      prisma.category.findUnique.mockResolvedValue(null);
      await expect(
        service.updateCategory(CATEGORY_ID, { name: 'New name' } as never),
      ).rejects.toThrow(NotFoundException);
    });

    it('does not silently auto-change the slug when only the name changes (stable URLs)', async () => {
      prisma.category.findUnique.mockResolvedValue({
        id: CATEGORY_ID,
        name: 'Old',
        slug: 'old-slug',
      });
      prisma.category.update.mockResolvedValue({ id: CATEGORY_ID, name: 'New', slug: 'old-slug' });

      await service.updateCategory(CATEGORY_ID, { name: 'New' } as never);

      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: CATEGORY_ID },
        data: { name: 'New' },
      });
    });

    it('rejects setting a category as its own parent', async () => {
      await expect(
        service.updateCategory(CATEGORY_ID, { parentId: CATEGORY_ID } as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects moving a category under one of its own descendants (cycle prevention)', async () => {
      const CHILD_ID = 'child-cat';
      prisma.category.findUnique.mockResolvedValueOnce({ id: CHILD_ID }); // ensureCategoryExists(parentId)
      // getDescendantCategoryIds(CATEGORY_ID) walks children — CHILD_ID is one of them
      prisma.category.findMany.mockResolvedValueOnce([{ id: CHILD_ID }]).mockResolvedValueOnce([]);

      await expect(
        service.updateCategory(CATEGORY_ID, { parentId: CHILD_ID } as never),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('deleteCategory', () => {
    it('throws NotFoundException when the category does not exist', async () => {
      tx.category.findUnique.mockResolvedValue(null);
      await expect(service.deleteCategory(CATEGORY_ID)).rejects.toThrow(NotFoundException);
      expect(tx.category.delete).not.toHaveBeenCalled();
    });

    it('refuses to delete a category that still has products (atomically, inside one transaction)', async () => {
      tx.category.findUnique.mockResolvedValue({ id: CATEGORY_ID });
      tx.product.count.mockResolvedValue(3);
      tx.category.count.mockResolvedValue(0);

      await expect(service.deleteCategory(CATEGORY_ID)).rejects.toThrow(ConflictException);
      expect(tx.category.delete).not.toHaveBeenCalled();
    });

    it('refuses to delete a category that still has subcategories', async () => {
      tx.category.findUnique.mockResolvedValue({ id: CATEGORY_ID });
      tx.product.count.mockResolvedValue(0);
      tx.category.count.mockResolvedValue(2);

      await expect(service.deleteCategory(CATEGORY_ID)).rejects.toThrow(ConflictException);
      expect(tx.category.delete).not.toHaveBeenCalled();
    });

    it('deletes the category once it has zero referencing products and zero children', async () => {
      tx.category.findUnique.mockResolvedValue({ id: CATEGORY_ID });
      tx.product.count.mockResolvedValue(0);
      tx.category.count.mockResolvedValue(0);
      tx.category.delete.mockResolvedValue(undefined);

      await service.deleteCategory(CATEGORY_ID);

      expect(tx.category.delete).toHaveBeenCalledWith({ where: { id: CATEGORY_ID } });
    });
  });

  describe('createProduct', () => {
    it('rejects a product pointed at a category that does not exist', async () => {
      prisma.category.findUnique.mockResolvedValue(null);

      await expect(
        service.createProduct({
          name: 'Widget',
          categoryId: 'missing-cat',
          priceCents: 100,
          stockQuantity: 1,
        } as never),
      ).rejects.toThrow(NotFoundException);
      expect(tx.product.create).not.toHaveBeenCalled();
    });

    it('creates the canonical Product and a system-vendor VendorOffer in the same transaction', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: CATEGORY_ID });
      tx.product.create.mockResolvedValue({ id: PRODUCT_ID, slug: 'widget' });
      tx.vendorOffer.create.mockResolvedValue({ id: 'offer-1' });
      tx.product.findUniqueOrThrow.mockResolvedValue({
        id: PRODUCT_ID,
        name: 'Widget',
        slug: 'widget',
        description: 'desc',
        categoryId: CATEGORY_ID,
        createdAt: new Date(),
        updatedAt: new Date(),
        category: { id: CATEGORY_ID, name: 'Cat', slug: 'cat' },
        brand: null,
        media: [],
        offers: [],
      });

      await service.createProduct({
        name: 'Widget',
        categoryId: CATEGORY_ID,
        description: 'desc',
        priceCents: 999,
        stockQuantity: 5,
      } as never);

      // Product itself never receives commercial fields — those go only to
      // the VendorOffer created alongside it (assertion below).
      expect(tx.product.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.not.objectContaining({ priceCents: expect.anything() }),
        }),
      );
      expect(tx.vendorOffer.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            vendorId: SYSTEM_VENDOR_ID,
            productId: PRODUCT_ID,
            priceCents: 999,
            stockQuantity: 5,
          }),
        }),
      );
      // Non-zero initial stock gets a matching InventoryAdjustment — the
      // "every stock mutation has an audit row" invariant.
      expect(tx.inventoryAdjustment.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ vendorOfferId: 'offer-1', delta: 5 }),
        }),
      );
    });
  });

  describe('updateProduct', () => {
    const detail = {
      id: PRODUCT_ID,
      name: 'Widget',
      slug: 'widget',
      description: '',
      categoryId: CATEGORY_ID,
      category: { id: CATEGORY_ID, name: 'Cat', slug: 'cat' },
      brand: null,
      media: [],
      offers: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    it('changes a regular price and fixed discount together to preserve the database constraint', async () => {
      tx.product.findUnique.mockResolvedValue(detail);
      tx.product.findUniqueOrThrow.mockResolvedValue(detail);
      tx.vendorOffer.findFirst.mockResolvedValue({
        id: 'offer-1',
        priceCents: 1000,
        stockQuantity: 2,
        compareAtPriceCents: null,
        discountEnabled: true,
        discountType: 'FIXED_AMOUNT',
        discountValue: 800,
      });

      await service.updateProduct(PRODUCT_ID, {
        offerId: 'offer-1',
        priceCents: 500,
        discountValue: 100,
      });

      expect(tx.vendorOffer.update).toHaveBeenCalledWith({
        where: { id: 'offer-1' },
        data: { priceCents: 500, stockQuantity: 2, discountValue: 100 },
      });
    });

    it('restores owned imported offers when publishing without a price edit', async () => {
      tx.product.findUnique.mockResolvedValue({ ...detail, publishStatus: 'ARCHIVED' });
      tx.product.findUniqueOrThrow.mockResolvedValue(detail);

      await service.updateProduct(PRODUCT_ID, { isActive: true });

      expect(tx.vendorOffer.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            productId: PRODUCT_ID,
            OR: expect.arrayContaining([{ importRunId: { not: null } }]),
          }),
          data: { status: 'ACTIVE' },
        }),
      );
      expect(tx.vendorOffer.create).not.toHaveBeenCalled();
    });
  });

  describe('categoryPromotion', () => {
    const product = (overrides: Record<string, unknown> = {}) => ({
      id: PRODUCT_ID,
      categoryId: CATEGORY_ID,
      offers: [{
        id: 'offer', productId: PRODUCT_ID, vendorId: SYSTEM_VENDOR_ID,
        priceCents: 1000, compareAtPriceCents: null, stockQuantity: 2,
        taxable: false, ...overrides,
      }],
    });

    beforeEach(() => {
      prisma.category.findUnique.mockResolvedValue({ id: CATEGORY_ID });
      prisma.category.findMany.mockResolvedValue([]);
    });

    it('returns no claim for an unknown or undiscounted category', async () => {
      prisma.category.findUnique.mockResolvedValueOnce(null);
      await expect(service.categoryPromotion('missing')).resolves.toEqual({ maxDiscountPercent: null });
      expect(prisma.product.findMany).not.toHaveBeenCalled();
      prisma.product.findMany.mockResolvedValue([product()]);
      await expect(service.categoryPromotion('fashion')).resolves.toEqual({ maxDiscountPercent: null });
    });

    it('uses current fixed and percentage discounts, excluding future and expired windows', async () => {
      const now = Date.now();
      prisma.product.findMany.mockResolvedValue([
        product({ discountEnabled: true, discountType: 'PERCENT', discountValue: 90, discountEndsAt: new Date(now - 60_000) }),
        product({ discountEnabled: true, discountType: 'PERCENT', discountValue: 80, discountStartsAt: new Date(now + 60_000) }),
        product({ discountEnabled: true, discountType: 'FIXED_AMOUNT', discountValue: 333 }),
        product({ discountEnabled: true, discountType: 'PERCENT', discountValue: 25 }),
      ]);
      await expect(service.categoryPromotion('fashion')).resolves.toEqual({ maxDiscountPercent: 33 });
      expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({
        where: {
          publishStatus: 'PUBLISHED', categoryId: { in: [CATEGORY_ID] },
          offers: { some: { status: 'ACTIVE', vendor: { status: 'APPROVED' }, stockQuantity: { gt: 0 } } },
        },
      }));
    });

    it('includes nested categories and scans beyond the first batch without rounding savings up', async () => {
      prisma.category.findMany.mockResolvedValueOnce([{ id: 'nested' }]).mockResolvedValueOnce([]);
      prisma.product.findMany
        .mockResolvedValueOnce(Array.from({ length: 200 }, () => product()))
        .mockResolvedValueOnce([product({ priceCents: 1000, compareAtPriceCents: 1500 })]);
      await expect(service.categoryPromotion('fashion')).resolves.toEqual({ maxDiscountPercent: 33 });
      expect(prisma.product.findMany.mock.calls[0][0].where.categoryId.in).toEqual([CATEGORY_ID, 'nested']);
      expect(prisma.product.findMany.mock.calls[1][0]).toMatchObject({ cursor: { id: PRODUCT_ID }, skip: 1 });
    });

    it('uses automatic promotions with their targeting and minimum-spend rules', async () => {
      const activeAutomatic = jest.fn().mockResolvedValue([
        { id: 'automatic', code: 'AUTO', automatic: true, scope: 'PLATFORM', vendorId: null, type: 'PERCENT', value: 20, categoryIds: [CATEGORY_ID] },
        { id: 'minimum', code: 'MIN', automatic: true, scope: 'PLATFORM', vendorId: null, type: 'PERCENT', value: 80, minSubtotalCents: 5000 },
        { id: 'other', code: 'OTHER', automatic: true, scope: 'PLATFORM', vendorId: null, type: 'PERCENT', value: 90, categoryIds: ['other-category'] },
      ]);
      const withPromotions = new CatalogService(
        prisma as unknown as PrismaService,
        { activeAutomatic } as unknown as PromotionsService,
      );
      prisma.product.findMany.mockResolvedValue([product()]);
      await expect(withPromotions.categoryPromotion('fashion')).resolves.toEqual({ maxDiscountPercent: 20 });
      expect(activeAutomatic).toHaveBeenCalledTimes(1);
    });
  });

  describe('listLimitedTimeDeals', () => {
    it('uses only the selected offer’s active timed discounts and sorts by the real deadline', async () => {
      const firstEnd = new Date(Date.now() + 60 * 60 * 1000);
      const secondEnd = new Date(Date.now() + 2 * 60 * 60 * 1000);
      const row = (id: string, offer: Record<string, unknown> = {}) => ({
        id, name: id, slug: id, description: '', categoryId: CATEGORY_ID, brandId: null, productType: null,
        category: { id: CATEGORY_ID, name: 'Category', slug: 'category' }, brand: null,
        publishStatus: 'PUBLISHED', media: [{ url: '/image.jpg' }],
        offers: [{ id: `offer-${id}`, vendorId: SYSTEM_VENDOR_ID, vendor: { name: 'Seller' },
          priceCents: 1000, compareAtPriceCents: null, stockQuantity: 2, taxable: false, ...offer }],
      });
      const activeAutomatic = jest.fn().mockResolvedValue([
        { id: 'promo', code: 'AUTO', automatic: true, scope: 'PLATFORM', vendorId: null,
          type: 'PERCENT', value: 10, productIds: ['automatic'], endsAt: secondEnd },
      ]);
      const serviceWithPromotions = new CatalogService(prisma as unknown as PrismaService, { activeAutomatic } as unknown as PromotionsService);
      prisma.product.findMany.mockResolvedValue([
        row('automatic'), row('untimed', { compareAtPriceCents: 1200 }),
        row('direct', { discountEnabled: true, discountType: 'PERCENT', discountValue: 20, discountEndsAt: firstEnd }),
      ]);
      const result = await serviceWithPromotions.listLimitedTimeDeals(1, 1);
      expect(result.total).toBe(2);
      expect(result.items).toEqual([expect.objectContaining({ id: 'direct', priceCents: 800, endsAt: firstEnd })]);
      const second = await serviceWithPromotions.listLimitedTimeDeals(2, 1);
      expect(second.items).toEqual([expect.objectContaining({ id: 'automatic', priceCents: 900, endsAt: secondEnd })]);
      expect(prisma.product.findMany.mock.calls[0][0].where).toMatchObject({ publishStatus: 'PUBLISHED', media: { some: {} }, offers: { some: { status: 'ACTIVE', stockQuantity: { gt: 0 }, vendor: { status: 'APPROVED' } } } });
    });
  });

  describe('listBestSellers', () => {
    const row = (id: string) => ({
      id, name: id, slug: id, description: '', categoryId: CATEGORY_ID,
      category: { id: CATEGORY_ID, name: 'Category', slug: 'category' }, brand: null,
      publishStatus: 'PUBLISHED', media: [{ url: '/image.jpg' }],
      offers: [{ id: `offer-${id}`, vendorId: SYSTEM_VENDOR_ID, vendor: { name: 'Seller' },
        priceCents: 1000, compareAtPriceCents: null, stockQuantity: 2, taxable: false }],
    });

    it('preserves the delivered-sales ranking when products are returned in a different order', async () => {
      prisma.$queryRaw.mockResolvedValue([{ total: 2, items: [{ id: 'most', units: 5 }, { id: 'next', units: 2 }] }]);
      prisma.product.findMany.mockResolvedValue([row('next'), row('most')]);
      const result = await service.listBestSellers(1, 6);
      expect(result.items.map((item) => item.id)).toEqual(['most', 'next']);
      expect(result).toMatchObject({ total: 2, page: 1, limit: 6 });
      const sql = prisma.$queryRaw.mock.calls[0][0].join(' ');
      expect(sql).toContain("vo.status = 'DELIVERED'");
      expect(sql).toContain("rr.status = 'REFUNDED'");
      expect(sql).toContain('available."stockQuantity" > 0');
    });

    it('returns the true empty state and preserves the total on an out-of-range page', async () => {
      prisma.$queryRaw.mockResolvedValue([{ total: 3, items: [] }]);
      await expect(service.listBestSellers(2, 6)).resolves.toEqual({ items: [], total: 3, page: 2, limit: 6 });
      expect(prisma.product.findMany).not.toHaveBeenCalled();
    });
  });

  describe('featuredOffers', () => {
    function row(id: string, category: string, offer: Record<string, unknown> = {}) {
      return {
        id, name: id, slug: id, description: '', categoryId: category,
        category: { id: category, name: category, slug: category }, brand: null,
        publishStatus: 'PUBLISHED', media: [{ url: '/image.jpg' }],
        offers: [{ id: 'offer-' + id, vendorId: SYSTEM_VENDOR_ID, vendor: { name: 'Seller' },
          priceCents: 1000, compareAtPriceCents: null, stockQuantity: 2, taxable: false, ...offer }],
      };
    }

    it('prices older batches and returns current discounts across categories', async () => {
      prisma.product.findMany
        .mockResolvedValueOnce(Array.from({ length: 200 }, (_, i) => row('full-' + i, 'gaming')))
        .mockResolvedValueOnce([
          row('direct', 'beauty', { discountEnabled: true, discountType: 'PERCENT', discountValue: 20 }),
          row('reduced', 'groceries', { compareAtPriceCents: 1200 }),
          row('expired', 'gaming', { discountEnabled: true, discountType: 'PERCENT', discountValue: 50,
            discountEndsAt: new Date('2000-01-01') }),
        ]);
      const result = await service.featuredOffers();
      expect(result.items).toEqual([
        expect.objectContaining({ id: 'direct', priceCents: 800, compareAtPriceCents: 1000 }),
        expect.objectContaining({ id: 'reduced', priceCents: 1000, compareAtPriceCents: 1200 }),
      ]);
      expect(prisma.product.findMany.mock.calls[1][0]).toMatchObject({ cursor: { id: 'full-199' }, skip: 1 });
      expect(prisma.product.findMany.mock.calls[0][0].where).toMatchObject({
        publishStatus: 'PUBLISHED', offers: { some: { status: 'ACTIVE', vendor: { status: 'APPROVED' }, stockQuantity: { gt: 0 } } },
      });
    });

    it('includes targeted automatic discounts without advertising undiscounted categories', async () => {
      const activeAutomatic = jest.fn().mockResolvedValue([
        { id: 'auto', code: 'AUTO', automatic: true, scope: 'PLATFORM', vendorId: null,
          type: 'PERCENT', value: 15, categoryIds: ['beauty'] },
      ]);
      const withPromotions = new CatalogService(
        prisma as unknown as PrismaService, { activeAutomatic } as unknown as PromotionsService,
      );
      prisma.product.findMany.mockResolvedValue([row('shampoo', 'beauty'), row('controller', 'gaming')]);
      const result = await withPromotions.featuredOffers();
      expect(result.items).toEqual([
        expect.objectContaining({ id: 'shampoo', priceCents: 850, compareAtPriceCents: 1000 }),
      ]);
      expect(activeAutomatic).toHaveBeenCalledTimes(1);
    });
  });

  describe('listSpecials', () => {
    it('keeps the actual discounted offer and its price available to product cards and cart actions', async () => {
      prisma.product.findMany.mockResolvedValue([{
        id: PRODUCT_ID, name: 'A product', slug: 'a-product', description: '',
        categoryId: CATEGORY_ID, publishStatus: 'PUBLISHED', category: null, brand: null,
        media: [], ratingAverage: 0, ratingCount: 0,
        offers: [{ id: 'sale-offer', vendorId: SYSTEM_VENDOR_ID, vendor: { name: 'Seller' },
          priceCents: 1000, compareAtPriceCents: 1500, stockQuantity: 2, taxable: false }],
      }]);
      prisma.product.count.mockResolvedValue(1);
      const result = await service.listSpecials();
      expect(result.items).toEqual([expect.objectContaining({
        id: PRODUCT_ID, offerId: 'sale-offer', priceCents: 1000, compareAtPriceCents: 1500, stockQuantity: 2,
      })]);
      expect(result.total).toBe(1);
    });

    it('selects only in-stock, genuinely reduced offers from approved sellers for both results and counts', async () => {
      prisma.product.findMany.mockResolvedValue([]);
      prisma.product.count.mockResolvedValue(0);
      await expect(service.listSpecials(2, 12)).resolves.toEqual({ items: [], total: 0, page: 2, limit: 12 });
      const query = prisma.product.findMany.mock.calls[0][0];
      const offers = { status: 'ACTIVE', vendor: { status: 'APPROVED' }, stockQuantity: { gt: 0 } };
      expect(query).toMatchObject({ take: 200, where: { publishStatus: 'PUBLISHED', offers: { some: offers } } });
      expect(prisma.product.count).not.toHaveBeenCalled();
    });
  });

  it('paginates Specials after live pricing and excludes expired or non-buy-box discounts', async () => {
    const offer = { id: 'offer', vendorId: SYSTEM_VENDOR_ID, vendor: { name: 'Seller' },
      priceCents: 1000, stockQuantity: 2, taxable: false };
    const row = { id: PRODUCT_ID, name: 'Product', slug: 'product', description: '',
      categoryId: CATEGORY_ID, publishStatus: 'PUBLISHED', category: null, brand: null, media: [] };
    prisma.product.findMany.mockResolvedValue([
      { ...row, id: 'regular', offers: [offer] },
      { ...row, id: 'first-sale', offers: [{ ...offer, discountEnabled: true, discountType: 'PERCENT', discountValue: 20 }] },
      { ...row, id: 'second-sale', offers: [{ ...offer, compareAtPriceCents: 1500 }] },
      { ...row, id: 'expired', offers: [{ ...offer, discountEnabled: true, discountType: 'PERCENT', discountValue: 50,
        discountEndsAt: new Date('2000-01-01') }] },
      { ...row, id: 'other-offer', offers: [offer, { ...offer, priceCents: 1200, compareAtPriceCents: 1500 }] },
    ]);
    const result = await service.listSpecials(2, 1);
    expect(result).toEqual({ items: [expect.objectContaining({ id: 'second-sale', priceCents: 1000 })],
      total: 2, page: 2, limit: 1 });
  });

  describe('listProducts', () => {
    it('keeps an old supplier category URL working through its canonical category and descendants', async () => {
      prisma.category.findUnique.mockResolvedValue({ id: CATEGORY_ID });
      prisma.category.findMany.mockResolvedValueOnce([{ id: 'child' }]).mockResolvedValueOnce([]);
      prisma.product.findMany.mockResolvedValue([]);
      prisma.product.count.mockResolvedValue(0);
      await service.listProducts({ category: 'aftershave-balms' } as never);
      expect(prisma.category.findUnique).toHaveBeenCalledWith({ where: { slug: 'aftershaves' } });
      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ categoryId: { in: [CATEGORY_ID, 'child'] } }),
        }),
      );
    });
    it.each(['does-not-exist', 'constructor', '__proto__'])(
      'returns an empty page for unknown category %s',
      async (category) => {
        prisma.category.findUnique.mockResolvedValue(null);

        const result = await service.listProducts({ category } as never);

        expect(result).toEqual({ items: [], total: 0, page: 1, limit: 20 });
        expect(prisma.product.findMany).not.toHaveBeenCalled();
      },
    );

    it('scopes the default listing to published products with at least one active offer', async () => {
      prisma.product.findMany.mockResolvedValue([]);
      prisma.product.count.mockResolvedValue(0);

      await service.listProducts({} as never);

      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            publishStatus: 'PUBLISHED',
            offers: { some: { status: 'ACTIVE', vendor: { status: 'APPROVED' } } },
          }),
        }),
      );
    });

    it('filters by every descendant of the requested category, not just an exact id match', async () => {
      const PARENT_ID = 'parent-cat';
      const CHILD_ID = 'child-cat';
      prisma.category.findUnique.mockResolvedValue({ id: PARENT_ID, slug: 'electronics' });
      prisma.category.findMany
        .mockResolvedValueOnce([{ id: CHILD_ID }]) // one child of parent
        .mockResolvedValueOnce([]); // no grandchildren
      prisma.product.findMany.mockResolvedValue([]);
      prisma.product.count.mockResolvedValue(0);

      await service.listProducts({ category: 'electronics' } as never);

      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ categoryId: { in: [PARENT_ID, CHILD_ID] } }),
        }),
      );
    });
  });

  it('projects approved seller metadata, gallery, variants and delivered sales in a batched card response', async () => {
    prisma.product.findMany.mockResolvedValue([{ id: PRODUCT_ID, name: 'Camera', slug: 'camera',
      categoryId: CATEGORY_ID, publishStatus: 'PUBLISHED', category: null, brand: null,
      media: [{ url: '/front.jpg', altText: 'Front' }, { url: '/back.jpg', altText: 'Back' }],
      _count: { variants: 2 }, attributeValues: [{ value: 'Black', attributeDefinition: { name: 'Color', slug: 'color' } }],
      offers: [{ id: 'offer', vendorId: SYSTEM_VENDOR_ID, priceCents: 1000, stockQuantity: 3,
        vendor: { id: SYSTEM_VENDOR_ID, name: 'Seller', slug: 'seller', status: 'APPROVED' } }],
    }]);
    prisma.product.count.mockResolvedValue(1);
    prisma.orderItem.groupBy.mockResolvedValue([{ vendorOfferId: 'offer', _sum: { quantity: 7 } }]);
    const result = await service.listProducts({});
    expect(result.items[0]).toMatchObject({ vendor: { name: 'Seller', verified: true }, hasVariants: true,
      soldCount: 7, images: [{ url: '/front.jpg', altText: 'Front' }, { url: '/back.jpg', altText: 'Back' }],
      attributes: [{ name: 'Color', value: 'Black' }],
    });
    expect(prisma.orderItem.groupBy).toHaveBeenCalledTimes(1);
    expect(prisma.orderItem.groupBy).toHaveBeenCalledWith(expect.objectContaining({ where: {
      vendorOfferId: { in: ['offer'] }, vendorOrder: { status: 'DELIVERED' },
      NOT: { returnRequest: { is: { status: 'REFUNDED' } } },
    } }));
    const [previousProduct] = await prisma.product.findMany.mock.results[0].value;
    prisma.product.findMany.mockResolvedValue([{ ...previousProduct,
      id: PRODUCT_ID, media: [], offers: [{ id: 'offer', vendorId: SYSTEM_VENDOR_ID, priceCents: 1000, stockQuantity: 3,
        vendor: { id: SYSTEM_VENDOR_ID, name: 'Pending Seller', slug: 'pending', status: 'PENDING' } }],
    }]);
    const admin = await service.listAllProducts();
    expect(admin[0].vendor?.verified).toBe(false);
  });

  describe('archiveProduct', () => {
    it('throws NotFoundException for a product that does not exist', async () => {
      tx.product.findUnique.mockResolvedValue(null);
      await expect(service.archiveProduct('missing')).rejects.toThrow(NotFoundException);
    });

    it('soft-archives the product and deactivates every one of its offers (never a physical delete)', async () => {
      tx.product.findUnique.mockResolvedValue({ id: 'p1' });
      tx.product.update.mockResolvedValue(undefined);
      tx.vendorOffer.updateMany.mockResolvedValue({ count: 1 });

      await service.archiveProduct('p1');

      expect(tx.product.update).toHaveBeenCalledWith({
        where: { id: 'p1' },
        data: { publishStatus: 'ARCHIVED' },
      });
      expect(tx.vendorOffer.updateMany).toHaveBeenCalledWith({
        where: { productId: 'p1' },
        data: { status: 'INACTIVE' },
      });
    });
  });

  describe('searchForListing (vendor offer-picker search)', () => {
    // "Offer-unfiltered" means unfiltered by *offer existence* — a vendor
    // can find a product nobody (or every other vendor) is already selling.
    // It must never mean unfiltered by publication/access rules: an
    // unpublished, archived, or otherwise-ineligible product must not be
    // listable by any vendor just because they searched for it.
    it('only queries PUBLISHED products — DRAFT and ARCHIVED are structurally excluded from the WHERE clause', async () => {
      prisma.product.findMany.mockResolvedValue([]);

      await service.searchForListing('lamp');

      expect(prisma.product.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ publishStatus: 'PUBLISHED' }),
        }),
      );
    });

    it('does not filter by offer existence at all — the whole point is finding products nobody (or another vendor) is already selling', async () => {
      prisma.product.findMany.mockResolvedValue([]);

      await service.searchForListing('lamp');

      const where = prisma.product.findMany.mock.calls[0][0].where;
      expect(where).not.toHaveProperty('offers');
      expect(where).not.toHaveProperty('vendorOffers');
    });

    it("caps the requested limit at 25 and floors it at 1, never trusting the caller's raw value", async () => {
      prisma.product.findMany.mockResolvedValue([]);

      await service.searchForListing('lamp', 1000);
      expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 25 }));

      await service.searchForListing('lamp', -5);
      expect(prisma.product.findMany).toHaveBeenCalledWith(expect.objectContaining({ take: 1 }));
    });

    it('never selects Product fields that would leak commercial data — canonical fields only', async () => {
      prisma.product.findMany.mockResolvedValue([]);

      await service.searchForListing('lamp');

      const select = prisma.product.findMany.mock.calls[0][0].select;
      expect(Object.keys(select).sort()).toEqual(
        ['category', 'id', 'name', 'slug', 'variants'].sort(),
      );
    });
  });
});
