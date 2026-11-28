import { rankRecentSubcategories } from '../recent-subcategories';

it('ranks active direct subcategories by the newest product in their active subtree', () => {
  const categories = [
    { id: 'root', parentId: null, name: 'Electronics', slug: 'electronics', isActive: true },
    { id: 'audio', parentId: 'root', name: 'Audio', slug: 'audio', isActive: true },
    { id: 'headphones', parentId: 'audio', name: 'Headphones', slug: 'headphones', isActive: true },
    { id: 'gaming', parentId: 'root', name: 'Gaming', slug: 'gaming', isActive: true },
    { id: 'inactive', parentId: 'root', name: 'Hidden', slug: 'hidden', isActive: false },
    { id: 'hidden-child', parentId: 'inactive', name: 'Hidden child', slug: 'hidden-child', isActive: true },
  ];
  const groups = [
    { categoryId: 'audio', _max: { createdAt: new Date('2026-01-01') } },
    { categoryId: 'headphones', _max: { createdAt: new Date('2026-03-01') } },
    { categoryId: 'gaming', _max: { createdAt: new Date('2026-02-01') } },
    { categoryId: 'hidden-child', _max: { createdAt: new Date('2026-04-01') } },
    { categoryId: 'root', _max: { createdAt: new Date('2026-05-01') } },
  ];
  expect(rankRecentSubcategories(categories, groups).map((category) => category.slug)).toEqual(['audio', 'gaming']);
});
