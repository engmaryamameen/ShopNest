import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ReviewsService } from '../reviews.service';
import { PrismaService } from '../../prisma/prisma.service';

const PRODUCT_ID = 'product-1';
const USER_ID = 'user-1';
const ORDER_ITEM_ID = 'order-item-1';

function prismaUniqueViolation() {
  return new Prisma.PrismaClientKnownRequestError('duplicate', { code: 'P2002', clientVersion: '6.10.1' });
}

function makeTxMock() {
  return {
    review: { create: jest.fn().mockResolvedValue({ id: 'review-1' }), aggregate: jest.fn(), update: jest.fn() },
    product: { update: jest.fn() },
  };
}

function makePrismaMock(tx: ReturnType<typeof makeTxMock>) {
  return {
    product: { findUnique: jest.fn().mockResolvedValue({ id: PRODUCT_ID }) },
    orderItem: { findUnique: jest.fn(), findFirst: jest.fn() },
    review: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn(), aggregate: jest.fn() },
    $transaction: jest.fn(async (cb: (tx: unknown) => unknown) => cb(tx)),
  };
}

describe('ReviewsService', () => {
  let service: ReviewsService;
  let tx: ReturnType<typeof makeTxMock>;
  let prisma: ReturnType<typeof makePrismaMock>;

  beforeEach(() => {
    tx = makeTxMock();
    prisma = makePrismaMock(tx);
    tx.review.aggregate.mockResolvedValue({ _avg: { rating: 4.5 }, _count: 2 });
    service = new ReviewsService(prisma as unknown as PrismaService);
  });

  describe('listPublished', () => {
    it('keeps the storefront feed public, excludes unavailable products, and paginates at the database', async () => {
      prisma.review.findMany.mockResolvedValue([
        {
          id: 'review-1',
          rating: 4,
          title: 'Useful',
          body: 'Works well',
          createdAt: new Date('2026-01-01'),
          product: { name: 'A product', slug: 'a-product', id: 'private-product-id' },
          orderItem: { vendorName: 'Example seller' },
          userId: USER_ID,
          user: { email: 'private@example.com' },
          orderItemId: ORDER_ITEM_ID,
        },
      ]);
      prisma.review.aggregate.mockResolvedValue({ _count: 13, _avg: { rating: 4 } });
      const result = await service.listPublished(2, 12);
      expect(result).toEqual({
        items: [
          {
            id: 'review-1',
            rating: 4,
            title: 'Useful',
            body: 'Works well',
            createdAt: new Date('2026-01-01'),
            productName: 'A product',
            productSlug: 'a-product',
            vendorName: 'Example seller',
          },
        ],
        total: 13,
        averageRating: 4,
        page: 2,
        limit: 12,
      });
      const query = prisma.review.findMany.mock.calls[0][0];
      expect(query).toMatchObject({
        skip: 12,
        take: 12,
        where: {
          status: 'PUBLISHED',
          product: {
            publishStatus: 'PUBLISHED',
            offers: { some: { status: 'ACTIVE', vendor: { status: 'APPROVED' } } },
          },
        },
      });
      expect(prisma.review.aggregate).toHaveBeenCalledWith(
        expect.objectContaining({ where: query.where }),
      );
      expect(JSON.stringify(result)).not.toContain('private');
      expect(query.select).not.toHaveProperty('user');
    });

    it('returns an honest empty summary when no public reviews exist', async () => {
      prisma.review.findMany.mockResolvedValue([]);
      prisma.review.aggregate.mockResolvedValue({ _count: 0, _avg: { rating: null } });
      await expect(service.listPublished()).resolves.toEqual({
        items: [],
        total: 0,
        averageRating: 0,
        page: 1,
        limit: 12,
      });
    });
  });

  describe('listForProduct', () => {
    it('lists published reviews for an anonymous caller', async () => {
      prisma.review.findMany.mockResolvedValue([
        { id: 'review-1', rating: 5, title: 'Great', body: 'Loved it', createdAt: new Date('2026-01-01') },
      ]);
      prisma.review.count.mockResolvedValue(1);

      const result = await service.listForProduct('slug');

      expect(result.items).toEqual([
        { id: 'review-1', rating: 5, title: 'Great', body: 'Loved it', createdAt: new Date('2026-01-01') },
      ]);
      expect(result.total).toBe(1);
    });

    it('scopes the query to PUBLISHED reviews only', async () => {
      prisma.review.findMany.mockResolvedValue([]);
      prisma.review.count.mockResolvedValue(0);

      await service.listForProduct('slug');

      expect(prisma.review.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ status: 'PUBLISHED' }) }),
      );
      expect(prisma.review.count).toHaveBeenCalledWith(
        expect.objectContaining({ where: expect.objectContaining({ status: 'PUBLISHED' }) }),
      );
    });

    it('never returns an email, even if the underlying row carries one', async () => {
      prisma.review.findMany.mockResolvedValue([
        {
          id: 'review-1',
          rating: 4,
          title: null,
          body: 'Fine',
          createdAt: new Date('2026-01-01'),
          userId: 'user-1',
          user: { id: 'user-1', email: 'reviewer@example.com' },
          passwordHash: 'should-never-appear',
        } as never,
      ]);
      prisma.review.count.mockResolvedValue(1);

      const result = await service.listForProduct('slug');

      expect(result.items[0]).toEqual({
        id: 'review-1',
        rating: 4,
        title: null,
        body: 'Fine',
        createdAt: new Date('2026-01-01'),
      });
      expect(JSON.stringify(result.items)).not.toContain('email');
      expect(JSON.stringify(result.items)).not.toContain('reviewer@example.com');
    });

    it('selects only public-safe fields, not the user/email relation', async () => {
      prisma.review.findMany.mockResolvedValue([]);
      prisma.review.count.mockResolvedValue(0);

      await service.listForProduct('slug');

      const call = prisma.review.findMany.mock.calls[0][0];
      expect(call.select).toEqual({ id: true, rating: true, title: true, body: true, createdAt: true });
      expect(call.include).toBeUndefined();
    });

    it('404s on a product that does not exist', async () => {
      prisma.product.findUnique.mockResolvedValue(null);
      await expect(service.listForProduct('missing')).rejects.toThrow(NotFoundException);
    });
  });

  describe('adminList', () => {
    it('keeps the reviewer email for admin moderation', async () => {
      prisma.review.findMany.mockResolvedValue([]);
      prisma.review.count.mockResolvedValue(0);

      await service.adminList();

      const call = prisma.review.findMany.mock.calls[0][0];
      expect(call.include.user.select).toEqual({ id: true, email: true });
    });
  });

  describe('create', () => {
    const validOrderItem = {
      id: ORDER_ITEM_ID,
      order: { userId: USER_ID },
      vendorOrder: { status: 'DELIVERED' },
      vendorOffer: { productId: PRODUCT_ID },
    };

    it('404s on a product that does not exist', async () => {
      prisma.product.findUnique.mockResolvedValue(null);
      await expect(
        service.create(USER_ID, 'missing', { orderItemId: ORDER_ITEM_ID, rating: 5, body: 'great' } as never),
      ).rejects.toThrow(NotFoundException);
    });

    it('404s on an order item that does not belong to the caller — not 403', async () => {
      prisma.orderItem.findUnique.mockResolvedValue({ ...validOrderItem, order: { userId: 'someone-else' } });
      await expect(
        service.create(USER_ID, 'slug', { orderItemId: ORDER_ITEM_ID, rating: 5, body: 'great' } as never),
      ).rejects.toThrow(NotFoundException);
    });

    it('rejects an order item for a different product', async () => {
      prisma.orderItem.findUnique.mockResolvedValue({ ...validOrderItem, vendorOffer: { productId: 'other-product' } });
      await expect(
        service.create(USER_ID, 'slug', { orderItemId: ORDER_ITEM_ID, rating: 5, body: 'great' } as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('rejects a non-delivered order item', async () => {
      prisma.orderItem.findUnique.mockResolvedValue({ ...validOrderItem, vendorOrder: { status: 'SHIPPED' } });
      await expect(
        service.create(USER_ID, 'slug', { orderItemId: ORDER_ITEM_ID, rating: 5, body: 'great' } as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('creates the review and recomputes the product rating in the same transaction', async () => {
      prisma.orderItem.findUnique.mockResolvedValue(validOrderItem);
      await service.create(USER_ID, 'slug', { orderItemId: ORDER_ITEM_ID, rating: 5, body: 'great product' } as never);

      expect(tx.review.create).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ productId: PRODUCT_ID, userId: USER_ID }) }),
      );
      expect(tx.product.update).toHaveBeenCalledWith({
        where: { id: PRODUCT_ID },
        data: { ratingAverage: 4.5, ratingCount: 2 },
      });
    });

    it('translates a duplicate review (already reviewed, or orderItemId reused) into 409', async () => {
      prisma.orderItem.findUnique.mockResolvedValue(validOrderItem);
      tx.review.create.mockRejectedValue(prismaUniqueViolation());
      await expect(
        service.create(USER_ID, 'slug', { orderItemId: ORDER_ITEM_ID, rating: 5, body: 'great' } as never),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('getMyEligibility', () => {
    it('is ineligible if the user already reviewed this product', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 'existing-review', status: 'PUBLISHED' });
      const result = await service.getMyEligibility(USER_ID, 'slug');
      expect(result).toEqual({ eligible: false, orderItemId: null, status: 'reviewed', reviewStatus: 'PUBLISHED' });
      expect(prisma.orderItem.findFirst).not.toHaveBeenCalled();
    });

    it('is eligible when a delivered, unreviewed order item exists', async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      prisma.orderItem.findFirst.mockResolvedValue({ id: ORDER_ITEM_ID });
      const result = await service.getMyEligibility(USER_ID, 'slug');
      expect(result).toEqual({ eligible: true, orderItemId: ORDER_ITEM_ID, status: 'eligible' });
    });

    it('is ineligible when there is no delivered order item to review against', async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      prisma.orderItem.findFirst.mockResolvedValue(null);
      const result = await service.getMyEligibility(USER_ID, 'slug');
      expect(result).toEqual({ eligible: false, orderItemId: null, status: 'not_purchased' });
    });

    it('recognizes a purchase awaiting delivery', async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      prisma.orderItem.findFirst.mockResolvedValueOnce(null).mockResolvedValueOnce({ id: ORDER_ITEM_ID, orderId: 'order-id', vendorOrder: { status: 'SHIPPED' } });
      expect(await service.getMyEligibility(USER_ID, 'slug')).toEqual({ eligible: false, orderItemId: null, status: 'awaiting_delivery', orderId: 'order-id', fulfillmentStatus: 'SHIPPED' });
      expect(prisma.orderItem.findFirst).toHaveBeenLastCalledWith(expect.objectContaining({
        where: expect.objectContaining({ vendorOrder: { status: { notIn: ['CANCELLED', 'DELIVERED'] } } }),
      }));
    });
  });

  describe('adminSetStatus', () => {
    it('404s on a review that does not exist', async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      await expect(service.adminSetStatus('missing', 'HIDDEN')).rejects.toThrow(NotFoundException);
    });

    it('hides a review and recomputes the rating (hidden reviews drop out of the average)', async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 'review-1', productId: PRODUCT_ID });
      await service.adminSetStatus('review-1', 'HIDDEN');
      expect(tx.review.update).toHaveBeenCalledWith({ where: { id: 'review-1' }, data: { status: 'HIDDEN' } });
      expect(tx.review.aggregate).toHaveBeenCalledWith(
        expect.objectContaining({ where: { productId: PRODUCT_ID, status: 'PUBLISHED' } }),
      );
    });
  });
});
