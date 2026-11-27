import { Injectable } from '@nestjs/common';
import { PromotionScope, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { categorySearchPaths } from './admin-category-search-paths';

export type AdminSearchKind =
  | 'category'
  | 'product'
  | 'order'
  | 'vendor'
  | 'user'
  | 'review'
  | 'promotion'
  | 'return';
export type AdminSearchResult = {
  id: string;
  kind: AdminSearchKind;
  title: string;
  description: string;
  href: string;
};
const LIMIT = 4;

@Injectable()
export class AdminSearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(query: string, superAdmin: boolean): Promise<AdminSearchResult[]> {
    const term = query.trim().replace(/[\\%_]/g, '\\$&');
    const contains = { contains: term, mode: 'insensitive' as const };
    const pattern = `%${term.replace(/^#/, '')}%`;
    const [categories, products, orders, vendors, users, reviews, promotions, returns] =
      await Promise.all([
        this.prisma.category.findMany({
          where: { OR: [{ name: contains }, { slug: contains }] },
          take: LIMIT,
          orderBy: { name: 'asc' },
          select: {
            id: true,
            name: true,
            parentId: true,
          },
        }),
        this.prisma.product.findMany({
          where: {
            OR: [
              { name: contains },
              { slug: contains },
              { gtin: contains },
              { offers: { some: { vendorSku: contains } } },
            ],
          },
          take: LIMIT,
          orderBy: { name: 'asc' },
          select: {
            id: true,
            name: true,
            category: { select: { name: true } },
            publishStatus: true,
          },
        }),
        this.prisma.$queryRaw<
          Array<{ id: string; status: string; email: string }>
        >`SELECT o.id, o.status::text, u.email FROM "Order" o JOIN "User" u ON u.id = o."userId" WHERE o.id::text ILIKE ${pattern} OR u.email ILIKE ${pattern} ORDER BY o."createdAt" DESC LIMIT ${LIMIT}`,
        this.prisma.vendor.findMany({
          where: { OR: [{ name: contains }, { slug: contains }, { contactEmail: contains }] },
          take: LIMIT,
          orderBy: { name: 'asc' },
          select: { id: true, name: true, contactEmail: true },
        }),
        this.prisma.user.findMany({
          where: {
            ...(!superAdmin ? { role: { notIn: [Role.ADMIN, Role.SUPER_ADMIN] } } : {}),
            OR: [{ email: contains }, { fullName: contains }],
          },
          take: LIMIT,
          orderBy: { email: 'asc' },
          select: { id: true, email: true, fullName: true, role: true },
        }),
        this.prisma.review.findMany({
          where: { OR: [{ title: contains }, { body: contains }, { product: { name: contains } }] },
          take: LIMIT,
          orderBy: { createdAt: 'desc' },
          select: { id: true, title: true, rating: true, product: { select: { name: true } } },
        }),
        this.prisma.promotion.findMany({
          where: { scope: PromotionScope.PLATFORM, code: contains },
          take: LIMIT,
          orderBy: { code: 'asc' },
          select: { id: true, code: true, automatic: true },
        }),
        this.prisma.returnRequest.findMany({
          where: { OR: [{ user: { email: contains } }, { orderItem: { productName: contains } }] },
          take: LIMIT,
          orderBy: { createdAt: 'desc' },
          select: { id: true, status: true, orderItem: { select: { productName: true } } },
        }),
      ]);
    const paths = await categorySearchPaths(this.prisma, categories);
    return [
      ...categories.map(
        (item): AdminSearchResult => ({
          id: item.id,
          kind: 'category',
          title: item.name,
          description: paths.get(item.id) ?? item.name,
          href: `/admin/categories?category=${item.id}`,
        }),
      ),
      ...products.map(
        (item): AdminSearchResult => ({
          id: item.id,
          kind: 'product',
          title: item.name,
          description: item.category.name,
          href: `/admin/products?focus=${item.id}`,
        }),
      ),
      ...orders.map(
        (item): AdminSearchResult => ({
          id: item.id,
          kind: 'order',
          title: `Order #${item.id.slice(0, 8).toUpperCase()}`,
          description: item.email,
          href: `/admin/orders/${item.id}`,
        }),
      ),
      ...vendors.map(
        (item): AdminSearchResult => ({
          id: item.id,
          kind: 'vendor',
          title: item.name,
          description: item.contactEmail,
          href: `/admin/vendors?focus=${item.id}`,
        }),
      ),
      ...users.map(
        (item): AdminSearchResult => ({
          id: item.id,
          kind: 'user',
          title: item.fullName || item.email,
          description: item.fullName ? item.email : 'User account',
          href: `/admin/${item.role === Role.ADMIN || item.role === Role.SUPER_ADMIN ? 'admins' : 'users'}?focus=${item.id}`,
        }),
      ),
      ...reviews.map(
        (item): AdminSearchResult => ({
          id: item.id,
          kind: 'review',
          title: item.title || item.product.name,
          description: `${item.rating}/5 · ${item.product.name}`,
          href: `/admin/reviews?focus=${item.id}`,
        }),
      ),
      ...promotions.map(
        (item): AdminSearchResult => ({
          id: item.id,
          kind: 'promotion',
          title: item.code,
          description: item.automatic ? 'Automatic promotion' : 'Coupon code',
          href: `/admin/promotions?focus=${item.id}`,
        }),
      ),
      ...returns.map(
        (item): AdminSearchResult => ({
          id: item.id,
          kind: 'return',
          title: item.orderItem.productName,
          description: `Return #${item.id.slice(0, 8).toUpperCase()}`,
          href: `/admin/returns?focus=${item.id}`,
        }),
      ),
    ];
  }
}
