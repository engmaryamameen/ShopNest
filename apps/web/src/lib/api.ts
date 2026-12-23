import type { components } from '@shopnest/api-client';
import type { ShoppingContext } from './shopping-activity';

import type {
  AddressInput,
  AdminSearchResult,
  AddressResponse,
  AdminAccountResponse,
  AdminDashboardResponse,
  AuditLogListResponse,
  BrandResponse,
  CartResponse,
  CatalogImportRunResponse,
  CategoryResponse,
  CategoryPromotionResponse,
  AdminCategoryResponse,
  ImportPreviewResponse,
  CatalogSource,
  ImportScopeInput,
  InventoryAdjustmentResponse,
  OrderResponse,
  ProductCardResponse,
  ProductDetailResponse,
  ProductRecommendationsResponse,
  CartRecommendationsResponse,
  RecommendationDiagnostics,
  ManagedProductContent,
  ManagedProductContentAttribute,
  ProductListResponse,
  DiscoveryProductsResponse,
  ProductFilterOptionsResponse,
  LimitedTimeDealsResponse,
  PromotionResponse,
  PublicReviewListResponse,
  StorefrontReviewPageResponse,
  ReturnRequestResponse,
  ReviewEligibilityResponse,
  ReviewListResponse,
  ReviewResponse,
  UserSummary,
  VendorAnalyticsResponse,
  VendorFulfilmentResponse,
  VendorOfferResponse,
  VendorFulfillmentSettings,
  PickupLocationInput,
  CartFulfillmentGroup,
  CheckoutFulfillment,
  CheckoutContact,
  CheckoutPaymentMethod,
  VendorResponse,
  VendorStaffListResponse,
  WishlistItemResponse,
  ImportOptions,
  PricingSettings,
  PriceQuote,
  TaxClass,
  PromotionInput,
} from './api-types';

type Schemas = components['schemas'];

const SERVER_API_URL =
  process.env.INTERNAL_API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:3000';
const CLIENT_API_BASE = '/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly errorCode?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  cookies?: string;
  isServer?: boolean;
};

let refreshInFlight: Promise<boolean> | null = null;

function refreshBrowserSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${CLIENT_API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
      .then(async (response) => {
        if (response.ok) {
          const body = await response.json() as { data?: { user?: import('@/store/user.store').UserIdentity } };
          if (body.data?.user) {
            const { useUserStore } = await import('@/store/user.store');
            useUserStore.getState().setUser(body.data.user);
          }
        }
        return response.ok || response.status === 409;
      })
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, cookies, isServer = typeof window === 'undefined' } = opts;

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const headers: Record<string, string> = isFormData ? {} : { 'Content-Type': 'application/json' };

  if (cookies) {
    headers['Cookie'] = cookies;
  }

  if (isServer && method !== 'GET' && method !== 'HEAD') {
    headers['Origin'] = WEB_URL;
  }

  const base = isServer ? SERVER_API_URL : CLIENT_API_BASE;

  const send = () =>
    fetch(`${base}${path}`, {
      method,
      headers,
      credentials: 'include',
      body: body !== undefined ? (isFormData ? body : JSON.stringify(body)) : undefined,
      cache: 'no-store',
    });
  let response = await send();
  if (
    !isServer &&
    response.status === 401 &&
    !path.startsWith('/auth/') &&
    (await refreshBrowserSession())
  ) {
    response = await send();
  }

  if (!response.ok) {
    const errorBody = (await response.json().catch(() => ({}))) as {
      message?: string;
      errorCode?: string;
    };
    throw new ApiError(
      response.status,
      errorBody.message ?? response.statusText,
      errorBody.errorCode,
    );
  }

  if (response.status === 204) return undefined as unknown as T;

  const json = (await response.json()) as { data: T };
  return json.data;
}

export const api = {
  adminImportOptions: (cookies?: string) =>
    request<ImportOptions>('/admin/catalog-imports/options', { cookies }),
  adminAssignPromotion: (id: string, productIds: string[]) =>
    request<PromotionResponse>(`/admin/promotions/${id}/products`, {
      method: 'POST',
      body: { productIds },
    }),
  adminProductPage: (filters: Record<string, string | number | undefined>, cookies?: string) =>
    request<ProductListResponse>(
      `/admin/products/page?${new URLSearchParams(
        Object.entries(filters)
          .filter(
            (entry): entry is [string, string | number] =>
              entry[1] !== undefined && entry[1] !== '',
          )
          .map(([key, value]) => [key, String(value)]),
      )}`,
      { cookies },
    ),
  priceQuote: (
    body: PricingSettings & import('./api-types').PriceQuoteContext & { priceCents: number },
  ) => request<PriceQuote>('/admin/pricing/quote', { method: 'POST', body }),
  taxClasses: () => request<TaxClass[]>('/admin/pricing/tax-classes'),
  createTaxClass: (body: { name: string; rateBps: number }) =>
    request<TaxClass>('/admin/pricing/tax-classes', { method: 'POST', body }),
  updateTaxClass: (id: string, body: { name: string; rateBps: number }) =>
    request<TaxClass>(`/admin/pricing/tax-classes/${id}`, { method: 'PATCH', body }),
  retryImport: (id: string) =>
    request<CatalogImportRunResponse>(`/admin/catalog-imports/${id}/retry`, { method: 'POST' }),
  adminFavorites: () => request<string[]>('/admin/favorites'),
  addAdminFavorite: (path: string) =>
    request<void>('/admin/favorites', { method: 'PUT', body: { path } }),
  removeAdminFavorite: (path: string) =>
    request<void>('/admin/favorites', { method: 'DELETE', body: { path } }),
  confirmGoogleLink: () =>
    request<{ status: 'linked' | 'requires_signin'; returnTo?: string }>(
      '/auth/google/link-confirm',
      { method: 'POST' },
    ),
  linkGoogle: () => request<{ returnTo: string }>('/auth/google/link', { method: 'POST' }),
  addDemoCatalog: () =>
    request<{ result: 'created' | 'already_applied' }>('/admin/demo-catalog', { method: 'POST' }),

  //  Auth
  register: (body: Schemas['RegisterDto']) =>
    request<{ status: 'code_sent' }>('/auth/register', { method: 'POST', body }),

  verifySignup: (code: string) =>
    request<Schemas['AuthResponseDto']>('/auth/signup/verify', { method: 'POST', body: { code } }),
  resendSignup: () => request<void>('/auth/signup/resend', { method: 'POST' }),
  login: (body: Schemas['LoginDto']) =>
    request<Schemas['AuthResponseDto']>('/auth/login', { method: 'POST', body }),

  refresh: (cookies: string) =>
    request<Schemas['AuthResponseDto']>('/auth/refresh', {
      method: 'POST',
      cookies,
      isServer: true,
    }),

  logout: (cookies?: string) => request<void>('/auth/logout', { method: 'POST', cookies }),

  logoutAll: (cookies?: string) => request<void>('/auth/logout-all', { method: 'POST', cookies }),

  me: (cookies?: string) => request<Schemas['AuthResponseDto']>('/auth/me', { cookies }),

  updateProfile: (body: { fullName: string; phone?: string | null }, cookies?: string) =>
    request<{ id: string; fullName: string | null; phone: string | null; avatarUrl: string | null; email: string; emailVerifiedAt: string | null }>('/me/profile', { method: 'PATCH', body, cookies }),
  uploadProfilePhoto: (body: FormData) =>
    request<{ id: string; avatarUrl: string | null }>('/me/profile/avatar', { method: 'POST', body }),

  verifyEmail: (body: Schemas['VerifyEmailDto']) =>
    request<{ status: 'verified' | 'already-verified' }>('/auth/verify-email', {
      method: 'POST',
      body,
    }),

  resendVerification: (body: Schemas['ResendVerificationDto']) =>
    request<void>('/auth/resend-verification', { method: 'POST', body }),

  forgotPassword: (body: Schemas['ForgotPasswordDto']) =>
    request<void>('/auth/forgot-password', { method: 'POST', body }),

  resetPassword: (body: Schemas['ResetPasswordDto']) =>
    request<void>('/auth/reset-password', { method: 'POST', body }),

  listSessions: (cookies?: string) =>
    request<Schemas['SessionDto'][]>('/auth/sessions', { cookies }),

  revokeSession: (id: string, cookies?: string) =>
    request<void>(`/auth/sessions/${id}`, { method: 'DELETE', cookies }),

  //  Catalog

  listCategories: (cookies?: string) => request<CategoryResponse[]>('/categories', { cookies }),
  recentSubcategories: () =>
    request<Array<{ id: string; name: string; slug: string; latestProductAt: string }>>('/categories/recent-subcategories'),
  categoryPromotion: (slug: string) =>
    request<CategoryPromotionResponse>(`/categories/${encodeURIComponent(slug)}/promotion`),
  adminListCategories: (cookies?: string) =>
    request<AdminCategoryResponse[]>('/admin/categories', { cookies }),

  listBrands: (cookies?: string) => request<BrandResponse[]>('/brands', { cookies }),

  listStorefrontBrands: () => request<import('./api-types').StorefrontBrandResponse[]>('/brands/storefront'),

  listLimitedTimeDeals: (page = 1, limit = 12) =>
    request<LimitedTimeDealsResponse>(`/products/limited-time-deals?page=${page}&limit=${limit}`),

  listBestSellers: (page = 1, limit = 12) =>
    request<ProductListResponse>(`/products/best-sellers?page=${page}&limit=${limit}`),

  confirmStripePayment: (sessionId: string, orderId: string) =>
    request<{ status: 'PAID' | 'PENDING' | 'CANCELLED' }>(
      `/payments/stripe/confirm?${new URLSearchParams({ session_id: sessionId, order_id: orderId })}`,
    ),

  listSpecials: (page = 1, limit = 12) =>
    request<ProductListResponse>(`/products/specials?page=${page}&limit=${limit}`),

  featuredOffers: () =>
    request<Pick<ProductListResponse, 'items'>>('/products/featured-offers'),

  storefrontReviews: (page = 1, limit = 12) =>
    request<StorefrontReviewPageResponse>(`/reviews?page=${page}&limit=${limit}`),

  listProducts: (params: Record<string, string | number>, cookies?: string) => {
    const qs = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)]),
    ).toString();
    return request<ProductListResponse>(`/products?${qs}`, { cookies });
  },

  discoverProducts: (params: Record<string, string | number>) => {
    const qs = new URLSearchParams(Object.entries(params).map(([key, value]) => [key, String(value)])).toString();
    return request<DiscoveryProductsResponse>(`/products/discover?${qs}`);
  },

  productFilterOptions: () => request<ProductFilterOptionsResponse>('/products/filter-options'),

  getProduct: (slug: string, cookies?: string) =>
    request<ProductDetailResponse>(`/products/${slug}`, { cookies }),

  getProductRecommendations: (slug: string, options: Record<string, string | number> = {}, context?: ShoppingContext) => context
    ? request<ProductRecommendationsResponse>(`/products/${encodeURIComponent(slug)}/recommendations`, { method: 'POST', body: { ...options, ...context } })
    : request<ProductRecommendationsResponse>(`/products/${encodeURIComponent(slug)}/recommendations?${new URLSearchParams(Object.entries(options).map(([key, value]) => [key, String(value)]))}`),

  getCartRecommendations: (productIds: string[], context?: ShoppingContext, postalCode?: string) => context
    ? request<CartRecommendationsResponse>('/recommendations/cart', { method: 'POST', body: { productIds: productIds.slice(0, 10), limit: 6, ...context, ...(postalCode ? { postalCode } : {}) } })
    : request<CartRecommendationsResponse>(`/recommendations/cart?${new URLSearchParams({ productIds: productIds.slice(0, 10).join(','), limit: '6' })}`),

  getPersonalRecommendations: (context: ShoppingContext, postalCode?: string) => request<CartRecommendationsResponse>('/recommendations/discover', { method: 'POST', body: { ...context, limit: 6, ...(postalCode ? { postalCode } : {}) } }),

  recordRecommendationEvent: (body: { token: string; productId: string; type: 'impression' | 'click' }) =>
    request<{ accepted: boolean }>('/recommendations/events', { method: 'POST', body }),

  recommendationDiagnostics: (cookies?: string) => request<RecommendationDiagnostics>('/admin/recommendations', { cookies }),

  reverseGeocode: (latitude: number, longitude: number) => {
    const params = new URLSearchParams({
      latitude: String(latitude),
      longitude: String(longitude),
    });
    return request<{ label: string; details: string }>(`/location/reverse?${params}`);
  },

  searchLocations: (query: string) =>
    request<Array<{ id: string; label: string; details: string; line1?: string; city?: string; state?: string; postalCode?: string; country?: string }>>(
      `/location/suggestions?${new URLSearchParams({ query })}`,
    ),

  //  Cart
  getCart: (cookies?: string) => request<CartResponse>('/cart', { cookies }),
  getCartFulfillment: (params: { postalCode?: string; latitude?: number; longitude?: number }) => {
    const search = new URLSearchParams();
    if (params.postalCode) search.set('postalCode', params.postalCode);
    if (params.latitude !== undefined && params.longitude !== undefined) { search.set('latitude', String(params.latitude)); search.set('longitude', String(params.longitude)); }
    return request<CartFulfillmentGroup[]>(`/cart/fulfillment?${search.toString()}`);
  },

  upsertCartItem: (body: Schemas['UpsertCartItemDto'], cookies?: string) =>
    request<CartItemFromUpsert>('/cart/items', { method: 'PUT', body, cookies }),

  removeCartItem: (vendorOfferId: string, cookies?: string) =>
    request<void>(`/cart/items/${vendorOfferId}`, { method: 'DELETE', cookies }),

  clearCart: (cookies?: string) => request<void>('/cart', { method: 'DELETE', cookies }),

  applyPromotion: (code: string, cookies?: string) =>
    request<CartResponse>('/cart/promotion', { method: 'POST', body: { code }, cookies }),

  removePromotion: (cookies?: string) =>
    request<CartResponse>('/cart/promotion', { method: 'DELETE', cookies }),

  // Orders

  checkout: (body: Schemas['CheckoutDto'] & { fulfillment?: CheckoutFulfillment; contact?: CheckoutContact; expectedTotalCents?: number; paymentMethod?: CheckoutPaymentMethod }, cookies?: string) =>
    request<OrderResponse>('/orders/checkout', { method: 'POST', body, cookies }),
  guestCheckout: (body: Schemas['CheckoutDto'] & { fulfillment: CheckoutFulfillment; contact: CheckoutContact; expectedTotalCents: number; paymentMethod?: CheckoutPaymentMethod }) =>
    request<OrderResponse>('/guest/orders/checkout', { method: 'POST', body }),
  getGuestOrder: (id: string, cookies?: string) => request<OrderResponse>(`/guest/orders/${id}`, { cookies }),

  listOrders: (cookies?: string) => request<OrderResponse[]>('/orders', { cookies }),

  getOrder: (id: string, cookies?: string) => request<OrderResponse>(`/orders/${id}`, { cookies }),

  cancelOrder: (id: string, cookies?: string) =>
    request<OrderResponse>(`/orders/${id}/cancel`, { method: 'PATCH', cookies }),

  requestReturn: (orderItemId: string, body: Schemas['CreateReturnRequestDto'], cookies?: string) =>
    request<ReturnRequestResponse>(`/orders/items/${orderItemId}/returns`, {
      method: 'POST',
      body,
      cookies,
    }),

  // Admin – Orders

  adminListOrders: (status?: string, cookies?: string) => {
    const qs = status ? `?status=${status}` : '';
    return request<OrderResponse[]>(`/admin/orders${qs}`, { cookies });
  },

  adminGetOrder: (id: string, cookies?: string) =>
    request<OrderResponse>(`/admin/orders/${id}`, { cookies }),

  adminUpdateOrderStatus: (id: string, body: Schemas['UpdateOrderStatusDto'], cookies?: string) =>
    request<OrderResponse>(`/admin/orders/${id}/status`, { method: 'PATCH', body, cookies }),

  // Admin – Products

  adminListProducts: (cookies?: string) =>
    request<ProductCardResponse[]>('/admin/products', { cookies }),
  adminProductImages: (id: string) => request<string[]>(`/admin/products/${id}/images`),
  adminProductDetails: (id: string) =>
    request<ProductDetailResponse>(`/admin/products/${id}/details`),
  adminProductContent: (id: string) => request<ManagedProductContent>(`/admin/products/${id}/content`),
  backfillProductContent: (id: string) => request<{ processed: number }>(`/admin/products/${id}/content/backfill`, { method: 'POST' }),
  remapProductContent: (id: string) => request<{ added: number; conflicts: number; conflictDetails: Array<{ id: string; label: string; source: string }> }>(`/admin/products/${id}/content/remap`, { method: 'POST' }),
  saveProductContent: (id: string, attributeId: string | null, body: Pick<ManagedProductContentAttribute, 'groupName' | 'label' | 'value' | 'valueType' | 'unit' | 'position'>) =>
    request<ManagedProductContentAttribute>(`/admin/products/${id}/content${attributeId ? `/${attributeId}` : ''}`, { method: attributeId ? 'PATCH' : 'POST', body }),
  removeProductContent: (id: string, attributeId: string) => request<{ removed: boolean }>(`/admin/products/${id}/content/${attributeId}`, { method: 'DELETE' }),
  restoreProductContent: (id: string, attributeId: string) => request<{ restored: boolean }>(`/admin/products/${id}/content/${attributeId}/restore`, { method: 'POST' }),
  saveProductVariant: (
    productId: string,
    variantId: string | null,
    body: PricingSettings & {
      sku?: string;
      attributes: Record<string, string>;
      priceCents: number;
      stockQuantity: number;
      vendorId?: string;
    },
  ) =>
    request<{ id: string }>(
      `/admin/products/${productId}/variants${variantId ? `/${variantId}` : ''}`,
      { method: variantId ? 'PATCH' : 'POST', body },
    ),
  adminImportedProductSources: (cookies?: string) =>
    request<
      Array<{ productId: string; source: string; importRunId: string | null; createdAt: string }>
    >('/admin/catalog-imports/products', { cookies }),

  adminCreateProduct: (
    body: Omit<Schemas['CreateProductDto'], 'brandId' | 'contentAttributes'> &
      PricingSettings & {
        brandId?: string | null;
        productType?: string;
        specifications?: Record<string, string>;
        contentAttributes?: Array<Pick<ManagedProductContentAttribute, 'groupName' | 'label' | 'value' | 'valueType' | 'unit' | 'position'>>;
      },
    cookies?: string,
  ) => request<ProductDetailResponse>('/products', { method: 'POST', body, cookies }),

  adminUpdateProduct: (
    id: string,
    body: Omit<Schemas['UpdateProductDto'], 'brandId'> &
      PricingSettings & {
        brandId?: string | null;
        offerId?: string;
        productType?: string;
        specifications?: Record<string, string>;
      },
    cookies?: string,
  ) => request<ProductDetailResponse>(`/products/${id}`, { method: 'PATCH', body, cookies }),

  adminArchiveProduct: (id: string, cookies?: string) =>
    request<void>(`/products/${id}`, { method: 'DELETE', cookies }),

  // Admin – Categories

  adminCreateCategory: (body: Schemas['CreateCategoryDto'], cookies?: string) =>
    request<CategoryResponse>('/categories', { method: 'POST', body, cookies }),

  adminUpdateCategory: (
    id: string,
    body: {
      name?: string;
      slug?: string;
      parentId?: string | null;
      position?: number;
      isActive?: boolean;
      imageUrl?: string | null;
    },
    cookies?: string,
  ) => request<CategoryResponse>(`/categories/${id}`, { method: 'PATCH', body, cookies }),

  adminDeleteCategory: (id: string, cookies?: string) =>
    request<void>(`/categories/${id}`, { method: 'DELETE', cookies }),

  adminReorderCategories: (body: { parentId: string | null; categoryIds: string[] }) =>
    request<CategoryResponse[]>('/categories/reorder', { method: 'POST', body }),

  adminSearch: (query: string) => request<AdminSearchResult[]>(`/admin/search?q=${encodeURIComponent(query)}`),

  // Admin – Users

  adminListUsers: (page = 1, limit = 20, cookies?: string, id?: string) =>
    request<{ items: UserSummary[]; total: number; page: number; limit: number }>(
      `/admin/users?page=${page}&limit=${limit}${id ? `&id=${encodeURIComponent(id)}` : ''}`,
      { cookies },
    ),

  adminUpdateUserStatus: (id: string, body: Schemas['UpdateUserStatusDto'], cookies?: string) =>
    request<{ id: string; email: string; status: string }>(`/admin/users/${id}/status`, {
      method: 'PATCH',
      body,
      cookies,
    }),

  // Vendor

  vendorApply: (
    body: { name: string; description?: string; logoUrl?: string; contactEmail: string },
    cookies?: string,
  ) => request<VendorResponse>('/vendor/apply', { method: 'POST', body, cookies }),

  vendorMe: (cookies?: string) => request<VendorResponse>('/vendor/me', { cookies }),

  vendorUpdateProfile: (
    body: { name?: string; description?: string; logoUrl?: string; contactEmail?: string },
    cookies?: string,
  ) => request<VendorResponse>('/vendor/me', { method: 'PATCH', body, cookies }),

  vendorAnalytics: (cookies?: string) =>
    request<VendorAnalyticsResponse>('/vendor/analytics', { cookies }),

  vendorSearchProducts: (q: string, cookies?: string) =>
    request<
      Array<{
        id: string;
        name: string;
        slug: string;
        category: { name: string; slug: string } | null;
        variants?: Array<{ id: string; sku: string | null; label: string }>;
      }>
    >(`/vendor/offers/search-products?q=${encodeURIComponent(q)}`, { cookies }),

  vendorListOffers: (cookies?: string) =>
    request<VendorOfferResponse[]>('/vendor/offers', { cookies }),

  vendorFulfillment: (cookies?: string) => request<VendorFulfillmentSettings>('/vendor/fulfillment', { cookies }),
  vendorSaveArea: (body: { postalCode: string; feeCents: number; active: boolean }) => request<unknown>('/vendor/fulfillment/delivery-area', { method: 'PUT', body }),
  vendorSavePickup: (body: PickupLocationInput, id?: string) => request<unknown>(id ? `/vendor/fulfillment/pickup-locations/${id}` : '/vendor/fulfillment/pickup-locations', { method: id ? 'PUT' : 'POST', body }),
  vendorSavePickupStock: (id: string, body: { vendorOfferId: string; quantity: number }) => request<unknown>(`/vendor/fulfillment/pickup-locations/${id}/stock`, { method: 'PUT', body }),

  adminFulfillment: (cookies?: string) => request<{ settings: VendorFulfillmentSettings; offers: VendorOfferResponse[] }>('/admin/fulfillment', { cookies }),
  adminSaveArea: (body: { postalCode: string; feeCents: number; active: boolean }) => request<unknown>('/admin/fulfillment/delivery-area', { method: 'PUT', body }),
  adminSavePickup: (body: PickupLocationInput, id?: string) => request<unknown>(id ? `/admin/fulfillment/pickup-locations/${id}` : '/admin/fulfillment/pickup-locations', { method: id ? 'PUT' : 'POST', body }),
  adminSavePickupStock: (id: string, body: { vendorOfferId: string; quantity: number }) => request<unknown>(`/admin/fulfillment/pickup-locations/${id}/stock`, { method: 'PUT', body }),

  vendorCreateProduct: (body: Omit<Schemas['CreateProductDto'], 'brandId' | 'contentAttributes'> & { contentAttributes?: Array<Pick<ManagedProductContentAttribute, 'groupName' | 'label' | 'value' | 'valueType' | 'unit' | 'position'>> }) => request<ProductDetailResponse>('/vendor/offers/products', { method: 'POST', body }),

  vendorCreateOffer: (
    body: PricingSettings & {
      productId: string;
      variantId?: string;
      vendorSku: string;
      condition?: string;
      priceCents: number;
      compareAtPriceCents?: number;
      stockQuantity: number;
    },
    cookies?: string,
  ) => request<VendorOfferResponse>('/vendor/offers', { method: 'POST', body, cookies }),

  vendorUpdateOffer: (
    id: string,
    body: PricingSettings & {
      vendorSku?: string;
      condition?: string;
      priceCents?: number;
      compareAtPriceCents?: number;
      status?: string;
    },
    cookies?: string,
  ) => request<VendorOfferResponse>(`/vendor/offers/${id}`, { method: 'PATCH', body, cookies }),

  vendorAdjustInventory: (
    id: string,
    body: { delta: number; reason: 'RESTOCK' | 'CORRECTION'; reference?: string },
    cookies?: string,
  ) =>
    request<VendorOfferResponse>(`/vendor/offers/${id}/inventory`, {
      method: 'PATCH',
      body,
      cookies,
    }),

  vendorInventoryHistory: (id: string, cookies?: string) =>
    request<InventoryAdjustmentResponse[]>(`/vendor/offers/${id}/inventory`, { cookies }),

  vendorListOrders: (status?: string, cookies?: string) => {
    const qs = status ? `?status=${status}` : '';
    return request<VendorFulfilmentResponse[]>(`/vendor/orders${qs}`, { cookies });
  },

  vendorGetOrder: (id: string, cookies?: string) =>
    request<VendorFulfilmentResponse>(`/vendor/orders/${id}`, { cookies }),

  vendorUpdateOrderStatus: (id: string, status: 'CONFIRMED' | 'SHIPPED' | 'READY_FOR_PICKUP', cookies?: string) =>
    request<VendorFulfilmentResponse>(`/vendor/orders/${id}/status`, {
      method: 'PATCH',
      body: { status },
      cookies,
    }),

  vendorListStaff: (cookies?: string) =>
    request<VendorStaffListResponse>('/vendor/staff', { cookies }),

  vendorInviteStaff: (email: string, cookies?: string) =>
    request<{ status: string }>('/vendor/staff/invite', {
      method: 'POST',
      body: { email },
      cookies,
    }),

  vendorAcceptStaffInvite: (token: string, cookies?: string) =>
    request<{ id: string }>('/vendor/staff/accept', { method: 'POST', body: { token }, cookies }),

  vendorUpdateStaffRole: (memberId: string, role: 'OWNER' | 'STAFF', cookies?: string) =>
    request<{ id: string }>(`/vendor/staff/${memberId}/role`, {
      method: 'PATCH',
      body: { role },
      cookies,
    }),

  vendorRevokeStaff: (memberId: string, cookies?: string) =>
    request<void>(`/vendor/staff/${memberId}`, { method: 'DELETE', cookies }),

  vendorRevokeInvite: (inviteId: string, cookies?: string) =>
    request<void>(`/vendor/staff/invites/${inviteId}`, { method: 'DELETE', cookies }),

  vendorListPromotions: (cookies?: string) =>
    request<PromotionResponse[]>('/vendor/promotions', { cookies }),

  vendorCreatePromotion: (body: PromotionInput, cookies?: string) =>
    request<PromotionResponse>('/vendor/promotions', { method: 'POST', body, cookies }),

  vendorUpdatePromotion: (id: string, body: Schemas['UpdatePromotionDto'], cookies?: string) =>
    request<PromotionResponse>(`/vendor/promotions/${id}`, { method: 'PATCH', body, cookies }),

  vendorListReturns: (status?: string, cookies?: string) => {
    const qs = status ? `?status=${status}` : '';
    return request<ReturnRequestResponse[]>(`/vendor/returns${qs}`, { cookies });
  },

  vendorApproveReturn: (id: string, body: Schemas['DecideReturnRequestDto'], cookies?: string) =>
    request<ReturnRequestResponse>(`/vendor/returns/${id}/approve`, {
      method: 'PATCH',
      body,
      cookies,
    }),

  vendorRejectReturn: (id: string, body: Schemas['DecideReturnRequestDto'], cookies?: string) =>
    request<ReturnRequestResponse>(`/vendor/returns/${id}/reject`, {
      method: 'PATCH',
      body,
      cookies,
    }),

  // Admin – Vendors

  adminListVendors: (status?: string, cookies?: string) => {
    const qs = status ? `?status=${status}` : '';
    return request<VendorResponse[]>(`/admin/vendors${qs}`, { cookies });
  },

  adminGetVendor: (id: string, cookies?: string) =>
    request<VendorResponse>(`/admin/vendors/${id}`, { cookies }),

  adminApproveVendor: (id: string, cookies?: string) =>
    request<VendorResponse>(`/admin/vendors/${id}/approve`, { method: 'PATCH', cookies }),

  adminRejectVendor: (id: string, cookies?: string) =>
    request<VendorResponse>(`/admin/vendors/${id}/reject`, { method: 'PATCH', cookies }),

  adminSuspendVendor: (id: string, cookies?: string) =>
    request<VendorResponse>(`/admin/vendors/${id}/suspend`, { method: 'PATCH', cookies }),

  // Admin – Dashboard / audit log / admin accounts

  adminDashboard: (cookies?: string, range?: string, timezone?: string) =>
    request<AdminDashboardResponse>(
      `/admin/dashboard?${new URLSearchParams({ ...(range ? { range } : {}), ...(timezone ? { timezone } : {}) })}`,
      { cookies },
    ),

  adminAuditLogs: (
    params: { page?: number; limit?: number; action?: string; targetType?: string } = {},
    cookies?: string,
  ) => {
    const qs = new URLSearchParams();
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    if (params.action) qs.set('action', params.action);
    if (params.targetType) qs.set('targetType', params.targetType);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<AuditLogListResponse>(`/admin/audit-logs${suffix}`, { cookies });
  },

  adminListAdmins: (cookies?: string) =>
    request<AdminAccountResponse[]>('/admin/admins', { cookies }),

  adminCreateAdmin: (email: string, cookies?: string) =>
    request<{ id: string; email: string; role: string }>('/admin/admins', {
      method: 'POST',
      body: { email },
      cookies,
    }),

  // Admin – Catalog imports

  adminPreviewArchiveImports: (filter: {
    runId?: string;
    source?: CatalogSource;
    categoryId?: string;
    productIds?: string[];
  }) =>
    request<{ eligible: number; excluded: number; archived: number }>(
      '/admin/catalog-imports/archive-preview',
      { method: 'POST', body: filter },
    ),
  adminArchiveImports: (filter: {
    runId?: string;
    source?: CatalogSource;
    categoryId?: string;
    productIds?: string[];
  }) =>
    request<{ eligible: number; excluded: number; archived: number }>(
      '/admin/catalog-imports/archive',
      { method: 'POST', body: filter },
    ),
  adminImportCategories: (source: CatalogSource, query: string) =>
    request<
      Array<{
        id: string;
        name: string;
        parents: string[];
        mappedCategory?: { id: string; name: string; path: string } | null;
      }>
    >(`/admin/catalog-imports/categories?${new URLSearchParams({ source, q: query })}`),

  adminPreviewImport: (scope: ImportScopeInput, cookies?: string) =>
    request<{ previewId: string; status: string }>('/admin/catalog-imports/preview', {
      method: 'POST',
      body: scope,
      cookies,
    }),

  adminImportPreviewStatus: (id: string) =>
    request<
      ImportPreviewResponse & {
        status: string;
        errorMessage?: string;
        partialSample?: ImportPreviewResponse['sample'];
        progress?: {
          scanned: number;
          eligible: number;
          requested: number;
          productName?: string;
          imagesChecked?: number;
          imageTotal?: number;
          phase?: string;
        };
      }
    >(`/admin/catalog-imports/previews/${id}`),

  adminTriggerImport: (scope: ImportScopeInput, cookies?: string) =>
    request<CatalogImportRunResponse>('/admin/catalog-imports/run', {
      method: 'POST',
      body: scope,
      cookies,
    }),

  adminListImportRuns: (limit = 20, cookies?: string) =>
    request<CatalogImportRunResponse[]>(`/admin/catalog-imports?limit=${limit}`, { cookies }),

  // Reviews

  listReviews: (slug: string, page = 1, limit = 10, cookies?: string) =>
    request<PublicReviewListResponse>(`/products/${slug}/reviews?page=${page}&limit=${limit}`, {
      cookies,
    }),

  reviewEligibility: (slug: string, cookies?: string) =>
    request<ReviewEligibilityResponse>(`/products/${slug}/reviews/my-eligibility`, { cookies }),

  createReview: (
    slug: string,
    body: { orderItemId: string; rating: number; title?: string; body: string },
    cookies?: string,
  ) => request<ReviewResponse>(`/products/${slug}/reviews`, { method: 'POST', body, cookies }),

  adminListReviews: (page = 1, limit = 25, status?: 'PUBLISHED' | 'HIDDEN', cookies?: string, id?: string) => {
    const qs = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status) qs.set('status', status);
    if (id) qs.set('id', id);
    return request<ReviewListResponse>(`/admin/reviews?${qs.toString()}`, { cookies });
  },

  adminHideReview: (id: string, cookies?: string) =>
    request<ReviewResponse>(`/admin/reviews/${id}/hide`, { method: 'PATCH', cookies }),

  adminPublishReview: (id: string, cookies?: string) =>
    request<ReviewResponse>(`/admin/reviews/${id}/publish`, { method: 'PATCH', cookies }),

  // Wishlist

  listWishlist: (cookies?: string) => request<WishlistItemResponse[]>('/me/wishlist', { cookies }),

  addToWishlist: (productId: string, cookies?: string) =>
    request<{ status: string }>('/me/wishlist', { method: 'POST', body: { productId }, cookies }),

  removeFromWishlist: (productId: string, cookies?: string) =>
    request<void>(`/me/wishlist/${productId}`, { method: 'DELETE', cookies }),

  // Addresses

  listAddresses: (cookies?: string) => request<AddressResponse[]>('/me/addresses', { cookies }),

  createAddress: (body: AddressInput, cookies?: string) =>
    request<AddressResponse>('/me/addresses', { method: 'POST', body, cookies }),

  updateAddress: (id: string, body: Partial<AddressInput>, cookies?: string) =>
    request<AddressResponse>(`/me/addresses/${id}`, { method: 'PATCH', body, cookies }),

  removeAddress: (id: string, cookies?: string) =>
    request<void>(`/me/addresses/${id}`, { method: 'DELETE', cookies }),

  setDefaultAddress: (id: string, cookies?: string) =>
    request<AddressResponse>(`/me/addresses/${id}/default`, { method: 'PATCH', cookies }),

  // Admin – Promotions

  adminListPromotions: (cookies?: string) =>
    request<PromotionResponse[]>('/admin/promotions', { cookies }),

  adminCreatePromotion: (body: PromotionInput, cookies?: string) =>
    request<PromotionResponse>('/admin/promotions', { method: 'POST', body, cookies }),

  adminUpdatePromotion: (id: string, body: Schemas['UpdatePromotionDto'], cookies?: string) =>
    request<PromotionResponse>(`/admin/promotions/${id}`, { method: 'PATCH', body, cookies }),

  // Admin – Returns

  adminListReturns: (status?: string, cookies?: string) => {
    const qs = status ? `?status=${status}` : '';
    return request<ReturnRequestResponse[]>(`/admin/returns${qs}`, { cookies });
  },

  adminApproveReturn: (id: string, body: Schemas['DecideReturnRequestDto'], cookies?: string) =>
    request<ReturnRequestResponse>(`/admin/returns/${id}/approve`, {
      method: 'PATCH',
      body,
      cookies,
    }),

  adminRejectReturn: (id: string, body: Schemas['DecideReturnRequestDto'], cookies?: string) =>
    request<ReturnRequestResponse>(`/admin/returns/${id}/reject`, {
      method: 'PATCH',
      body,
      cookies,
    }),

  // Media
  uploadMedia: async (file: File): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await fetch(`${CLIENT_API_BASE}/admin/media/upload`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    if (!response.ok) {
      const errorBody = (await response.json().catch(() => ({}))) as { message?: string };
      throw new ApiError(response.status, errorBody.message ?? response.statusText);
    }
    const json = (await response.json()) as { data: { url: string } };
    return json.data;
  },
};

interface CartItemFromUpsert {
  id: string;
  cartId: string;
  vendorOfferId: string;
  quantity: number;
  addedAt: string;
  updatedAt: string;
}
