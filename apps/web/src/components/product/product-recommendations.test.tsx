import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { api } from '@/lib/api';
import { ProductRecommendations } from './product-recommendations';
import type { ProductCardResponse } from '@/lib/api-types';

jest.mock('@/lib/api', () => ({ api: { getProductRecommendations: jest.fn(), recordRecommendationEvent: jest.fn() } }));
jest.mock('./storefront-product-card', () => ({ StorefrontProductCard: ({ product, beforeActions }: { product: ProductCardResponse; beforeActions: React.ReactNode }) => <article><span>{product.name}</span>{beforeActions}</article> }));
const show = () => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ProductRecommendations slug="desk-fan" /></QueryClientProvider>);
describe('shared product recommendations UI', () => {
  beforeEach(() => { jest.mocked(api.getProductRecommendations).mockReset(); });
  it('loads independently of the product page and explains real catalog relevance', async () => {
    jest.mocked(api.getProductRecommendations).mockResolvedValue({ related: [{ id: 'similar', name: 'Table fan', slug: 'table-fan', recommendation: { rank: 1, reason: 'similar_details' } } as ProductCardResponse], sameVendor: [{ id: 'seller-product', name: 'Another product', vendor: { name: 'Seller one' } } as ProductCardResponse], tracking: { token: 'ticket', requestId: 'request' } });
    show();
    expect(screen.getByRole('status', { name: 'Finding similar products' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Similar products' })).toBeInTheDocument();
    expect(screen.getByText('Similar features and details')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'More from Seller one' })).toBeInTheDocument();
    expect(api.getProductRecommendations).toHaveBeenCalledWith('desk-fan', { limit: 4 }, expect.objectContaining({ enabled: true, viewedProductIds: [], searchTerms: [] }));
  });
  it('omits empty shelves and allows shopping to continue on recommendation failure', async () => {
    jest.mocked(api.getProductRecommendations).mockRejectedValue(new Error('unavailable'));
    const view = show();
    await waitFor(() => expect(screen.queryByRole('status')).not.toBeInTheDocument());
    expect(view.container).toBeEmptyDOMElement();
  });
});
