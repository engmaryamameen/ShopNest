import { BadRequestException } from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { DiscoverProductsDto } from './dto/discover-products.dto';

type Comparable = { id: string; name: string; priceCents: number; createdAt: Date | string; soldUnits?: number; brand?: { name: string } | null };
type Cursor = { version: 1; fingerprint: string; id: string; key: string | number };

/** A selected descendant takes precedence over its selected ancestor. */
export function narrowCategorySubtrees(subtrees: string[][]): string[] {
  const roots = subtrees.map((ids) => ids[0]).filter((id): id is string => !!id);
  return [...new Set(subtrees.filter((ids) =>
    !roots.some((root) => root !== ids[0] && ids.includes(root)),
  ).flat())];
}

function keyOf(product: Comparable, sort: NonNullable<DiscoverProductsDto['sort']>, query: DiscoverProductsDto): string | number {
  if (sort === 'relevance') {
    const term = query.q?.trim().toLocaleLowerCase('en-US') ?? '';
    const name = product.name.toLocaleLowerCase('en-US');
    const brand = product.brand?.name.toLocaleLowerCase('en-US') ?? '';
    if (!term) return 0;
    if (name.startsWith(term)) return 4;
    if (name.split(/[^\p{L}\p{N}]+/u).some((word) => word.startsWith(term))) return 3;
    if (name.includes(term)) return 2;
    return brand.includes(term) ? 1 : 0;
  }
  if (sort === 'price-asc' || sort === 'price-desc') return product.priceCents;
  if (sort === 'best') return product.soldUnits ?? 0;
  if (sort === 'name-asc') return product.name.toLocaleLowerCase('en-US');
  return new Date(product.createdAt).toISOString();
}
function compareKey(a: string | number, b: string | number, sort: NonNullable<DiscoverProductsDto['sort']>) {
  const comparison = a < b ? -1 : a > b ? 1 : 0;
  return sort === 'newest' || sort === 'price-desc' || sort === 'best' || sort === 'relevance' ? -comparison : comparison;
}
function fingerprint(query: DiscoverProductsDto) {
  const { cursor: _cursor, limit: _limit, ...filters } = query;
  return createHash('sha256').update(JSON.stringify(Object.entries(filters).filter(([, value]) => value !== undefined && value !== '').sort(([a], [b]) => a.localeCompare(b)))).digest('base64url');
}
export function paginateDiscovery<T extends Comparable>(products: T[], query: DiscoverProductsDto) {
  const sort = query.sort ?? 'newest';
  const signature = fingerprint(query);
  const ordered = [...products].sort((a, b) => compareKey(keyOf(a, sort, query), keyOf(b, sort, query), sort) || a.id.localeCompare(b.id));
  let cursor: Cursor | undefined;
  if (query.cursor) {
    try {
      const parsed = JSON.parse(Buffer.from(query.cursor, 'base64url').toString('utf8')) as Cursor;
      const expected = sort === 'price-asc' || sort === 'price-desc' || sort === 'best' || sort === 'relevance' ? 'number' : 'string';
      if (parsed.version !== 1 || parsed.fingerprint !== signature || typeof parsed.id !== 'string' || typeof parsed.key !== expected || (typeof parsed.key === 'number' && !Number.isFinite(parsed.key))) throw new Error();
      cursor = parsed;
    } catch { throw new BadRequestException('Invalid or outdated product cursor'); }
  }
  const remaining = cursor ? ordered.filter((item) => compareKey(keyOf(item, sort, query), cursor!.key, sort) > 0 || (compareKey(keyOf(item, sort, query), cursor!.key, sort) === 0 && item.id.localeCompare(cursor!.id) > 0)) : ordered;
  const limit = query.limit ?? 24;
  const items = remaining.slice(0, limit);
  const last = items.at(-1);
  const nextCursor = remaining.length > limit && last ? Buffer.from(JSON.stringify({ version: 1, fingerprint: signature, id: last.id, key: keyOf(last, sort, query) } satisfies Cursor)).toString('base64url') : null;
  return { items, total: ordered.length, nextCursor };
}
