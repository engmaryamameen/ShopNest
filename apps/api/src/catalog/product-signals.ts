import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type ProductSignals = {
  limitedStockThreshold: number;
  recentSoldCount: number;
  previousSoldCount: number;
  soldCount: number;
  cartCount: number;
  newArrival: boolean;
  sellingFast: boolean;
  bestseller: boolean;
  trending: boolean;
};

const positive = (name: string, fallback: number) => {
  const value = Number(process.env[name]);
  return Number.isInteger(value) && value > 0 ? value : fallback;
};

export const productSignalSettings = () => ({
  newArrivalDays: positive('PRODUCT_NEW_ARRIVAL_DAYS', 14),
  limitedStockThreshold: positive('PRODUCT_LIMITED_STOCK_THRESHOLD', 5),
  sellingFastUnits: positive('PRODUCT_SELLING_FAST_UNITS', 5),
  bestsellerUnits: positive('PRODUCT_BESTSELLER_UNITS', 50),
  trendingUnits: positive('PRODUCT_TRENDING_UNITS', 5),
});

type SalesRow = { productId: string; soldCount: number; recentSoldCount: number; previousSoldCount: number };
type CartRow = { productId: string; cartCount: number };

/** One grouped query for paid or pay-on-fulfilment purchases across every seller and variant. */
export async function loadProductSignals(
  prisma: PrismaService,
  products: Array<{ id: string; createdAt: Date | string }>,
): Promise<Map<string, ProductSignals>> {
  const result = new Map<string, ProductSignals>();
  if (!products.length) return result;
  const settings = productSignalSettings();
  const ids = Prisma.join(products.map(product => Prisma.sql`${product.id}::uuid`));
  const now = new Date();
  const currentStart = new Date(now.getTime() - 7 * 86400000);
  const previousStart = new Date(now.getTime() - 14 * 86400000);
  const activeCartSince = new Date(now.getTime() - 30 * 86400000);
  const [sales, carts] = await Promise.all([
    prisma.$queryRaw<SalesRow[]>(Prisma.sql`
      SELECT vo."productId" AS "productId",
             COALESCE(SUM(oi.quantity), 0)::int AS "soldCount",
             COALESCE(SUM(oi.quantity) FILTER (WHERE o."createdAt" >= ${currentStart}), 0)::int AS "recentSoldCount",
             COALESCE(SUM(oi.quantity) FILTER (WHERE o."createdAt" >= ${previousStart} AND o."createdAt" < ${currentStart}), 0)::int AS "previousSoldCount"
      FROM "OrderItem" oi
      JOIN "VendorOffer" vo ON vo.id = oi."vendorOfferId"
      JOIN "Order" o ON o.id = oi."orderId"
      JOIN "VendorOrder" vord ON vord.id = oi."vendorOrderId"
      LEFT JOIN "ReturnRequest" rr ON rr."orderItemId" = oi.id AND rr.status = 'REFUNDED'
      WHERE vo."productId" IN (${ids})
        AND o.status <> 'CANCELLED'
        AND vord.status <> 'CANCELLED'
        AND o."checkoutDetails"->>'paymentStatus' IN ('PAID', 'PAY_ON_FULFILLMENT')
        AND rr.id IS NULL
      GROUP BY vo."productId"`),
    prisma.$queryRaw<CartRow[]>(Prisma.sql`
      SELECT vo."productId" AS "productId", COUNT(DISTINCT c.id)::int AS "cartCount"
      FROM "CartItem" ci
      JOIN "Cart" c ON c.id = ci."cartId"
      JOIN "VendorOffer" vo ON vo.id = ci."vendorOfferId"
      JOIN "Product" p ON p.id = vo."productId"
      JOIN "Vendor" v ON v.id = vo."vendorId"
      WHERE vo."productId" IN (${ids})
        AND c."updatedAt" >= ${activeCartSince}
        AND p."publishStatus" = 'PUBLISHED'
        AND vo.status = 'ACTIVE'
        AND v.status = 'APPROVED'
      GROUP BY vo."productId"`),
  ]);
  const salesById = new Map((sales ?? []).map(row => [row.productId, row]));
  const cartsById = new Map((carts ?? []).map(row => [row.productId, row.cartCount]));
  for (const product of products) {
    const sold = salesById.get(product.id);
    const recentSoldCount = sold?.recentSoldCount ?? 0;
    const previousSoldCount = sold?.previousSoldCount ?? 0;
    const soldCount = sold?.soldCount ?? 0;
    result.set(product.id, {
      limitedStockThreshold: settings.limitedStockThreshold,
      soldCount, cartCount: cartsById.get(product.id) ?? 0, recentSoldCount, previousSoldCount,
      newArrival: now.getTime() - new Date(product.createdAt).getTime() <= settings.newArrivalDays * 86400000,
      sellingFast: recentSoldCount >= settings.sellingFastUnits,
      bestseller: soldCount >= settings.bestsellerUnits,
      trending: recentSoldCount >= settings.trendingUnits && recentSoldCount >= 2 * Math.max(1, previousSoldCount),
    });
  }
  return result;
}
