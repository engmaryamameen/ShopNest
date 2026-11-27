import { categorySearchPaths } from '../admin-category-search-paths';
import { PrismaService } from '../../prisma/prisma.service';

it('returns the full path beyond three levels and shares ancestor lookups between results', async () => {
  const findMany = jest
    .fn()
    .mockResolvedValueOnce([{ id: 'gaming', name: 'Gaming laptops', parentId: 'laptops' }])
    .mockResolvedValueOnce([{ id: 'laptops', name: 'Laptops', parentId: 'computers' }])
    .mockResolvedValueOnce([{ id: 'computers', name: 'Computers', parentId: 'root' }])
    .mockResolvedValueOnce([{ id: 'root', name: 'Electronics', parentId: null }]);
  const paths = await categorySearchPaths({ category: { findMany } } as unknown as PrismaService, [
    { id: 'a', name: 'Compact', parentId: 'gaming' },
    { id: 'b', name: 'Desktop replacement', parentId: 'gaming' },
  ]);
  expect(paths.get('a')).toBe('Electronics / Computers / Laptops / Gaming laptops / Compact');
  expect(paths.get('b')).toBe(
    'Electronics / Computers / Laptops / Gaming laptops / Desktop replacement',
  );
  expect(findMany).toHaveBeenCalledTimes(4);
  expect(findMany.mock.calls[0][0].where.id.in).toEqual(['gaming']);
});
