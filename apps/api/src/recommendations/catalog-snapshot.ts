import { Prisma } from '@prisma/client';
import type { PrismaClient } from '@prisma/client';
import type { CatalogDocument } from './content-model';

export const DOCUMENT_SELECT = {
  id: true, name: true, description: true, categoryId: true, productType: true, createdAt: true, updatedAt: true,
  brand: { select: { name: true } },
  attributeValues: { orderBy: { attributeDefinition: { name: 'asc' } }, take: 64, select: { value: true, attributeDefinition: { select: { name: true } } } },
  contentAttributes: { where: { hidden: false }, orderBy: [{ position: 'asc' }, { id: 'asc' }], take: 64, select: { label: true, value: true, unit: true } },
} satisfies Prisma.ProductSelect;
export type DocumentRow = Prisma.ProductGetPayload<{ select: typeof DOCUMENT_SELECT }>;
export type CategoryNode = { id: string; name: string; parentId: string | null; isActive: boolean };

export function categoryPaths(categories: CategoryNode[]) {
  const nodes = new Map(categories.map(category => [category.id, category]));
  const paths = new Map<string, Array<{ id: string; name: string }>>();
  for (const category of categories) {
    const path: Array<{ id: string; name: string }> = [], seen = new Set<string>();
    let current: CategoryNode | undefined = category;
    while (current && current.isActive && !seen.has(current.id)) {
      path.push({ id: current.id, name: current.name });
      seen.add(current.id);
      if (!current.parentId) { paths.set(category.id, path); break; }
      current = nodes.get(current.parentId);
    }
  }
  return paths;
}
function descriptiveValue(value: Prisma.JsonValue): string {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value).slice(0, 1500);
  if (Array.isArray(value)) return value.slice(0, 20).map(descriptiveValue).join(' ');
  // Raw source objects are intentionally excluded from training features.
  return '';
}
export function toDocument(row: DocumentRow, paths: ReturnType<typeof categoryPaths>, soldUnits = 0): CatalogDocument | null {
  const categoryPath = paths.get(row.categoryId);
  if (!categoryPath) return null;
  return {
    id: row.id, name: row.name, description: row.description, brand: row.brand?.name ?? '', productType: row.productType ?? '', categoryId: row.categoryId, categoryPath,
    attributes: [...row.attributeValues.map(attribute => `${attribute.attributeDefinition.name}: ${attribute.value}`), ...row.contentAttributes.map(attribute => `${attribute.label}: ${descriptiveValue(attribute.value)} ${attribute.unit ?? ''}`)],
    createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(), soldUnits,
  };
}
export async function loadCatalogSnapshot(prisma: PrismaClient): Promise<CatalogDocument[]> {
  // One repeatable snapshot; price, stock and seller state are never fitted as text.
  return prisma.$transaction(async tx => {
    const [categories, sales] = await Promise.all([
      tx.category.findMany({ select: { id: true, name: true, parentId: true, isActive: true } }),
      tx.$queryRaw<Array<{ productId: string; units: number }>>(Prisma.sql`
        SELECT vo."productId", SUM(oi.quantity)::int AS units FROM "OrderItem" oi
        JOIN "VendorOffer" vo ON vo.id = oi."vendorOfferId"
        JOIN "Order" o ON o.id = oi."orderId"
        JOIN "VendorOrder" vord ON vord.id = oi."vendorOrderId"
        LEFT JOIN "ReturnRequest" rr ON rr."orderItemId" = oi.id AND rr.status = 'REFUNDED'
        WHERE o.status <> 'CANCELLED' AND vord.status <> 'CANCELLED' AND o."checkoutDetails"->>'paymentStatus' IN ('PAID', 'PAY_ON_FULFILLMENT') AND rr.id IS NULL
        GROUP BY vo."productId"`),
    ]);
    const paths = categoryPaths(categories), popularity = new Map(sales.map(row => [row.productId, row.units]));
    const documents: CatalogDocument[] = [];
    let cursor: string | undefined;
    for (;;) {
      const batch = await tx.product.findMany({ where: { publishStatus: 'PUBLISHED' }, orderBy: { id: 'asc' }, take: 500, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}), select: DOCUMENT_SELECT });
      for (const row of batch) {
        const document = toDocument(row, paths, popularity.get(row.id));
        if (document) documents.push(document);
      }
      if (batch.length < 500) break;
      cursor = batch.at(-1)!.id;
    }
    return documents;
  }, { isolationLevel: 'RepeatableRead', timeout: 120_000 });
}
