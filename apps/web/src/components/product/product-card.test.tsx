/* eslint-disable @next/next/no-img-element -- A DOM image replaces Next Image to test loading failures. */
import { fireEvent, render, screen, within } from '@testing-library/react';
import { ProductCard } from './product-card';
import { AdminProductCard } from '../admin/admin-product-card';
import { ProductGridSkeleton } from './product-grid-layout';
import { decodeProductText } from './product-text';
import type { ProductCardResponse } from '@/lib/api-types';

jest.mock('@/components/product/product-card.module.css', () => ({
  card: 'productCard',
  media: 'media',
  information: 'information',
  actions: 'actions',
  footer: 'footer',
}));
jest.mock('next/image', () => ({
  __esModule: true,
  default: ({ fill, priority, unoptimized, ...props }: any) => <img alt="" {...props} />,
}));
const product: ProductCardResponse = {
  id: 'product',
  name: 'Pearl &amp;quot;Necklace&amp;quot; &amp; Earrings',
  slug: 'necklace',
  description: '',
  categoryId: 'jewellery',
  category: { name: 'Jewellery', slug: 'jewellery' },
  brand: null,
  publishStatus: 'PUBLISHED',
  createdAt: '',
  updatedAt: '',
  offerId: 'offer',
  priceCents: 1599,
  compareAtPriceCents: 1999,
  stockQuantity: 3,
  imageUrl: 'https://example.com/necklace.jpg',
  ratingAverage: 4.6,
  ratingCount: 12,
};
function card(data = product) {
  return <ProductCard product={data} actions={<button>Add to cart</button>} />;
}
beforeAll(() => {
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  });
  global.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

it('decodes catalog titles as text and preserves the complete accessible title and product route', () => {
  render(card());
  const title = screen.getByRole('heading', { name: 'Pearl "Necklace" & Earrings' });
  expect(within(title).getByRole('link')).toHaveAttribute('href', '/products/necklace');
  expect(within(title).getByRole('link')).toHaveAttribute('title', 'Pearl "Necklace" & Earrings');
  expect(decodeProductText('&#x1F48D; &lt;b&gt;Pearl&lt;/b&gt; &#39;')).toBe("💍 <b>Pearl</b> '");
  expect(decodeProductText('&#999999999;')).toBe('�');
});
it('renders only genuine discounts and real ratings', () => {
  const view = render(card());
  expect(screen.getByText('$15.99')).toBeInTheDocument();
  expect(screen.getByText('20% off')).toBeInTheDocument();
  expect(screen.getByLabelText('4.6 out of 5 stars, 12 reviews')).toBeInTheDocument();
  view.rerender(card({ ...product, compareAtPriceCents: 999, ratingCount: 0 }));
  expect(screen.queryByText('20% off')).not.toBeInTheDocument();
  expect(screen.getByLabelText('0.0 out of 5 stars, 0 reviews')).toBeInTheDocument();
  expect(screen.queryByText(/No reviews/)).not.toBeInTheDocument();
});
it('uses the same placeholder for missing and failed media and retries a changed URL', () => {
  const view = render(card());
  fireEvent.error(screen.getByRole('img'));
  expect(screen.getByText('Image unavailable')).toBeInTheDocument();
  view.rerender(card({ ...product, imageUrl: 'https://example.com/new.jpg' }));
  expect(screen.getByRole('img')).toHaveAttribute('src', 'https://example.com/new.jpg');
  view.rerender(card({ ...product, imageUrl: null }));
  expect(screen.getByText('Image unavailable')).toBeInTheDocument();
});
it('keeps the primary image when a secondary image fails', () => {
  render(
    <ProductCard
      product={{
        ...product,
        images: [{ url: product.imageUrl! }, { url: 'https://example.com/back.jpg' }],
      }}
      actions={null}
    />,
  );
  const primaryImage = screen.getByRole('img', { name: 'Pearl \"Necklace\" & Earrings' });
  // An empty-alt secondary image is decorative rather than a second named image.
  fireEvent.error(document.querySelector('img[alt=""]')!);
  expect(primaryImage).not.toHaveClass('[@media(hover:hover)]:group-hover/product:opacity-0');
  expect(document.querySelectorAll('img')).toHaveLength(1);
});
it.each(['PUBLISHED', 'DRAFT', 'ARCHIVED'] as const)(
  'keeps admin selection, edit and menus independent for %s',
  (status) => {
    const select = jest.fn(),
      details = jest.fn(),
      edit = jest.fn(),
      archive = jest.fn();
    render(
      <AdminProductCard
        product={{ ...product, publishStatus: status }}
        pending={false}
        selected
        onSelect={select}
        onDetails={details}
        onEdit={edit}
        onArchive={archive}
      />,
    );
    expect(screen.getByTestId('product-card')).toHaveAttribute('data-selected', 'true');
    fireEvent.click(screen.getByRole('checkbox'));
    expect(select).toHaveBeenCalledWith(false);
    expect(details).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Pearl "Necklace" & Earrings' }));
    expect(edit).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Actions for/ }));
    if (status === 'PUBLISHED')
      expect(screen.getByRole('link', { name: 'View on storefront' })).toHaveAttribute(
        'href',
        '/products/necklace',
      );
    else expect(screen.queryByRole('link', { name: 'View on storefront' })).not.toBeInTheDocument();
    if (status === 'ARCHIVED')
      expect(screen.queryByRole('button', { name: 'Archive product' })).not.toBeInTheDocument();
    else {
      fireEvent.click(screen.getByRole('button', { name: 'Archive product' }));
      expect(archive).toHaveBeenCalledTimes(1);
    }
  },
);
it('does not display a zero-dollar price or stock for an admin product without an offer', () => {
  render(
    <AdminProductCard
      product={{ ...product, offerId: null, priceCents: 0 }}
      pending={false}
      onDetails={jest.fn()}
      onEdit={jest.fn()}
      onArchive={jest.fn()}
    />,
  );
  expect(screen.getByText('Not priced')).toBeInTheDocument();
  expect(screen.getByText('No active offer')).toBeInTheDocument();
  expect(screen.queryByText('$0.00')).not.toBeInTheDocument();
});
it('provides a shared accessible loading state', () => {
  render(<ProductGridSkeleton count={3} />);
  expect(screen.getByRole('status')).toHaveAccessibleName('Loading products');
  expect(screen.getByTestId('product-grid').children).toHaveLength(3);
});
