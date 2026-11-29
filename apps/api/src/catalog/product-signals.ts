import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type ProductSignals = {
  cartCount: number;
  highDemand: boolean;
  limitedStockThreshold: number;
  recentSoldCount: number;
  previousSoldCount: number;
  soldCount: number;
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
  activeCartDays: positive('PRODUCT_ACTIVE_CART_DAYS', 30),
  highDemandCarts: positive('PRODUCT_HIGH_DEMAND_CARTS', 5),
});

type SalesRow = { productId: string; soldCount: number; recentSoldCount: number; previousSoldCount: number };
type CartRow = { productId: string; cartCount: number };

export async function loadActiveCartCounts(prisma: Prisma.TransactionClient | PrismaService, productIds: string[], excludeCartId?: string) {
  if (!productIds.length) return new Map<string, number>();
  const ids = Prisma.join([...new Set(productIds)].map(id => Prisma.sql`${id}::uuid`));
  const cartStart = new Date(Date.now() - productSignalSettings().activeCartDays * 86400000);
  const excludedCart = excludeCartId ? Prisma.sql`AND ci."cartId" <> ${excludeCartId}::uuid` : Prisma.empty;
  const rows = await prisma.$queryRaw<CartRow[]>(Prisma.sql`
    SELECT vo."productId" AS "productId", COUNT(DISTINCT ci."cartId")::int AS "cartCount"
    FROM "CartItem" ci
    JOIN "VendorOffer" vo ON vo.id = ci."vendorOfferId"
    JOIN "Cart" c ON c.id = ci."cartId"
    WHERE vo."productId" IN (${ids}) AND c."updatedAt" >= ${cartStart}
    ${excludedCart}
    GROUP BY vo."productId"`);
  return new Map((rows ?? []).map(row => [row.productId, row.cartCount]));
}

/** One grouped query per signal family for a page of products, including every seller and variant. */
export async function loadProductSignals(
  prisma: PrismaService,
  products: Array<{ id: string; createdAt: Date | string }>,
  excludeCartId?: string,
): Promise<Map<string, ProductSignals>> {
  const result = new Map<string, ProductSignals>();
  if (!products.length) return result;
  const settings = productSignalSettings();
  const ids = Prisma.join(products.map(product => Prisma.sql`${product.id}::uuid`));
  const now = new Date();
  const currentStart = new Date(now.getTime() - 7 * 86400000);
  const previousStart = new Date(now.getTime() - 14 * 86400000);
  const [sales, cartsById] = await Promise.all([
    prisma.$queryRaw<SalesRow[]>(Prisma.sql`
      SELECT vo."productId" AS "productId",
             COALESCE(SUM(oi.quantity), 0)::int AS "soldCount",
             COALESCE(SUM(oi.quantity) FILTER (WHERE o."createdAt" >= ${currentStart}), 0)::int AS "recentSoldCount",
             COALESCE(SUM(oi.quantity) FILTER (WHERE o."createdAt" >= ${previousStart} AND o."createdAt" < ${currentStart}), 0)::int AS "previousSoldCount"
      FROM "OrderItem" oi
      JOIN "VendorOffer" vo ON vo.id = oi."vendorOfferId"
      JOIN "VendorOrder" vord ON vord.id = oi."vendorOrderId"
      JOIN "Order" o ON o.id = oi."orderId"
      LEFT JOIN "ReturnRequest" rr ON rr."orderItemId" = oi.id AND rr.status = 'REFUNDED'
      WHERE vo."productId" IN (${ids}) AND vord.status = 'DELIVERED' AND rr.id IS NULL
      GROUP BY vo."productId"`),
    loadActiveCartCounts(prisma, products.map(product => product.id), excludeCartId),
  ]);
  const salesById = new Map((sales ?? []).map(row => [row.productId, row]));
  for (const product of products) {
    const sold = salesById.get(product.id);
    const recentSoldCount = sold?.recentSoldCount ?? 0;
    const previousSoldCount = sold?.previousSoldCount ?? 0;
    const soldCount = sold?.soldCount ?? 0;
    const cartCount = cartsById.get(product.id) ?? 0;
    result.set(product.id, {
      cartCount,
      highDemand: cartCount >= settings.highDemandCarts,
      limitedStockThreshold: settings.limitedStockThreshold,
      soldCount, recentSoldCount, previousSoldCount,
      newArrival: now.getTime() - new Date(product.createdAt).getTime() <= settings.newArrivalDays * 86400000,
      sellingFast: recentSoldCount >= settings.sellingFastUnits,
      bestseller: soldCount >= settings.bestsellerUnits,
      trending: recentSoldCount >= settings.trendingUnits && recentSoldCount >= 2 * Math.max(1, previousSoldCount),
    });
  }
  return result;
}
