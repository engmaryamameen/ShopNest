/**
 * Response shapes returned by the API.
 *
 * Request bodies are typed from `@shopnest/api-client`'s generated OpenAPI
 * schemas (`packages/api-client/src/types.ts`, committed + CI-verified
 * against the live Swagger spec). Response bodies are hand-typed here
 * instead, because the controllers this client talks to return raw Prisma
 * models with no `@ApiResponse({ type })` annotation — `openapi-typescript`
 * has nothing to generate a response schema from. These interfaces are kept
 * in sync by hand against the actual mapper shapes in `catalog.service.ts`
 * (`toProductCard`/`toProductDetail`) / `cart.service.ts`
 * (`toCartResponse`) / `orders.service.ts` (`ORDER_INCLUDE`) — real types,
 * not `unknown`, even though the source isn't (yet) the generated client.
 */

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'READY_FOR_PICKUP' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface CategoryResponse {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  position: number;
  isActive: boolean;
  imageUrl: string | null;
  imageAttribution?: { name: string; url: string; license: string } | null;
  aliases?: Array<{ slug: string }>;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCategoryResponse extends CategoryResponse {
  directProductCount: number;
}

export type AdminSearchResult = {
  id: string;
  kind: 'category' | 'product' | 'order' | 'vendor' | 'user' | 'review' | 'promotion' | 'return';
  title: string;
  description: string;
  href: string;
};

export interface BrandResponse {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
}

export interface StorefrontBrandResponse extends BrandResponse {
  productCount: number;
}

export interface CategoryPromotionResponse {
  maxDiscountPercent: number | null;
}

export interface ProductCategoryRef {
  id?: string;
  name: string;
  slug: string;
}

export interface ProductBrandRef {
  id: string;
  name: string;
  slug: string;
}

/** `GET /products`, `GET /admin/products`, `GET /products/:id` — the
 * "buy box" (lowest-priced active offer) flattened onto the product, plus
 * the id of that specific offer so the storefront can actually add it to
 * a cart. */
export interface ProductCardResponse {
  recommendation?: { rank: number; reason: 'similar_details' | 'same_category' | 'related_category' };
  signals?: import('@/components/product/product-status-badge').ProductSignalData;
  images?: Array<{ url: string; altText?: string | null }>;
  vendor?: { id: string; name: string; slug: string; verified: boolean } | null;
  soldCount?: number;
  cartCount?: number;
  hasVariants?: boolean;
  attributes?: Array<{ name: string; slug: string; value: string }>;
  productType?: string | null;
  pricingSettings?: PricingSettings;
  vendorId?: string;
  vendorName?: string;
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  category: ProductCategoryRef | null;
  brand: ProductBrandRef | null;
  publishStatus: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
  offerId: string | null;
  priceCents: number;
  compareAtPriceCents: number | null;
  stockQuantity: number;
  imageUrl: string | null;
  ratingAverage: number;
  ratingCount: number;
}

export interface RecommendationMetadata {
  modelVersion: string;
  strategy: string;
  fallback: boolean;
  placement: 'product_similar' | 'cart_discovery' | 'personal_discovery';
  personalized?: boolean;
  signals?: { purchases: number; cart: number; views: number; clicks: number; searches: number };
}
export interface RecommendationTracking { token: string; requestId: string }
export interface ProductRecommendationsResponse {
  related: ProductCardResponse[];
  sameVendor: ProductCardResponse[];
  tracking?: RecommendationTracking | null;
  meta?: RecommendationMetadata;
}
export interface CartRecommendationsResponse {
  items: ProductCardResponse[];
  tracking: RecommendationTracking | null;
  meta: RecommendationMetadata;
}
export interface RecommendationDiagnostics {
  mode: string;
  personalizationEnabled: boolean;
  state: string;
  activeVersion: string | null;
  builtAt: string | null;
  catalogVersion: string | null;
  documentCount: number;
  vocabularySize: number;
  candidateCoverage: number | null;
  runtime: { scope: string; requests: number; strategies: Record<string, number>; sampleCount: number; p50Ms: number | null; p95Ms: number | null };
  measurements: Array<{ modelVersion: string; impressions: number; clicks: number; cartAdds: number; attributedPurchases: number }>;
  retentionDays: number;
}

export interface ProductVendorOfferResponse {
  variantId?: string | null;
  variantLabel?: string | null;
  id: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  stockQuantity: number;
  condition: 'NEW' | 'USED' | 'REFURBISHED';
  vendor: { id: string; name: string; slug: string; verified?: boolean };
}

/** `GET /products/:slug` (and the admin create/update responses) — every
 * active offer, not just the buy-box winner, plus specs/images. */
export interface ProductDetailResponse {
  signals?: import('@/components/product/product-status-badge').ProductSignalData;
  variants?: Array<{
    id: string;
    sku: string | null;
    label: string;
    attributes?: Record<string, string>;
  }>;
  sourceAttributions?: Array<{ name: string; url: string; license: string }>;
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryId: string;
  category: ProductCategoryRef | null;
  brand: ProductBrandRef | null;
  createdAt: string;
  updatedAt: string;
  images: Array<{ url: string; altText: string | null }>;
  imageUrl: string | null;
  ratingAverage: number;
  ratingCount: number;
  attributes: Array<{ name: string; slug: string; value: string }>;
  contentAttributes?: Array<{ id: string; groupName: string; label: string; value: string | number | boolean | string[]; valueType: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'LIST'; unit: string | null; position: number }>;
  offerId: string | null;
  priceCents: number;
  compareAtPriceCents: number | null;
  stockQuantity: number;
  offers: ProductVendorOfferResponse[];
}

export type ProductContentValue = string | number | boolean | string[];
export interface ManagedProductContentAttribute {
  id: string; groupName: string; label: string; value: ProductContentValue;
  valueType: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'LIST'; unit: string | null; position: number;
  source: string | null; sourceKey: string | null; manuallyEdited: boolean; hidden: boolean;
}
export interface ManagedProductContent {
  attributes: ManagedProductContentAttribute[];
  sources: Array<{ source: string; externalId: string; record: { payload: unknown } | null }>;
}

export type LimitedTimeDealResponse = ProductCardResponse & { endsAt: string };
export interface LimitedTimeDealsResponse { items: LimitedTimeDealResponse[]; total: number; page: number; limit: number }

export interface ProductListResponse {
  items: ProductCardResponse[];
  total: number;
  page: number;
  limit: number;
}

export interface DiscoveryProductsResponse {
  items: ProductCardResponse[];
  total: number;
  nextCursor: string | null;
}

export interface ProductFilterOptionsResponse {
  vendors: Array<{ name: string; slug: string }>;
  maxPriceCents: number;
}

export interface CartItemVendorRef {
  id: string;
  name: string;
  slug: string;
  verified?: boolean;
}

export interface CartItemProductRef {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  brand?: ProductBrandRef | null;
  category?: ProductCategoryRef | null;
}

export interface CartItemResponse {
  variantLabel?: string | null;
  lineTotalCents?: number;
  id: string;
  vendorOfferId: string;
  quantity: number;
  addedAt: string;
  updatedAt: string;
  priceCents: number;
  stockQuantity: number;
  offerStatus: 'DRAFT' | 'ACTIVE' | 'INACTIVE';
  vendor: CartItemVendorRef;
  product: CartItemProductRef;
}

export interface CartAppliedPromotion {
  code: string;
  discountPreviewCents: number;
}

export interface CartResponse {
  maxQuantityPerProduct?: number;
  pricing?: PriceQuote;
  id: string;
  userId: string | null;
  updatedAt: string;
  items: CartItemResponse[];
  appliedPromotion: CartAppliedPromotion | null;
}

// Shorter aliases for the shapes `use-cart.ts` and its consumers work with
// day to day — same types, `Response` suffix dropped since these aren't
// raw-fetch call sites.
export type Cart = CartResponse;
export type CartItem = CartItemResponse;

export type ReturnStatus = 'REQUESTED' | 'REJECTED' | 'REFUNDED';
export type ReturnReason =
  | 'DEFECTIVE'
  | 'NOT_AS_DESCRIBED'
  | 'NO_LONGER_NEEDED'
  | 'WRONG_ITEM'
  | 'OTHER';

export interface ReturnRequestResponse {
  id: string;
  orderItemId: string;
  userId: string;
  reason: ReturnReason;
  note: string | null;
  status: ReturnStatus;
  decidedByUserId: string | null;
  decisionNote: string | null;
  decidedAt: string | null;
  createdAt: string;
  orderItem?: OrderItemResponse;
  user?: { id: string; email: string };
}

export interface OrderItemResponse {
  imageUrl?: string | null;
  totalCents?: number;
  taxCents?: number;
  discountCents?: number;
  pricingSnapshot?: unknown;
  id: string;
  orderId: string;
  vendorOrderId: string | null;
  vendorOfferId: string | null;
  quantity: number;
  unitPriceCents: number;
  productName: string;
  productSlug: string;
  vendorName: string | null;
  /** Only present on GET /orders/:id — a minimal projection, not the full ReturnRequestResponse. */
  returnRequest?: { id: string; status: ReturnStatus } | null;
}

export interface OrderStatusHistoryResponse {
  id: string;
  orderId: string;
  vendorOrderId: string | null;
  changedById: string;
  fromStatus: OrderStatus;
  toStatus: OrderStatus;
  createdAt: string;
}

export interface VendorOrderResponse {
  id: string;
  vendorId: string;
  status: OrderStatus;
  subtotalCents: number;
  discountCents: number;
  deliveryFeeCents?: number;
  fulfillmentSnapshot?: { method: 'DELIVERY' | 'PICKUP'; postalCode?: string; pickupLocationId?: string; pickupTime?: string; name?: string; address?: string; openingHours?: string; feeCents: number } | null;
  vendor: { id: string; name: string; slug: string; verified?: boolean };
}

export type UserRole = 'CUSTOMER' | 'VENDOR' | 'ADMIN' | 'SUPER_ADMIN';
export type AccountStatus = 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';

export interface UserSummary {
  id: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  emailVerifiedAt: string | null;
  createdAt: string;
}

export interface OrderResponse {
  checkoutUrl?: string;
  checkoutEmail?: string | null;
  checkoutDetails?: (Partial<CheckoutContact> & { paymentMethod?: CheckoutPaymentMethod; paymentStatus?: 'PENDING' | 'PAID' | 'PAY_ON_FULFILLMENT' | 'EXPIRED'; stripeSessionId?: string }) | null;
  subtotalCents?: number;
  taxCents?: number;
  shippingCents?: number;
  pricingSnapshot?: PriceQuote | null;
  id: string;
  userId: string;
  status: OrderStatus;
  totalCents: number;
  discountCents: number;
  paymentRef: string | null;
  currency: string;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItemResponse[];
  statusHistory: OrderStatusHistoryResponse[];
  vendorOrders: VendorOrderResponse[];
  user?: { id: string; email: string };
}

// ── Vendor ───────────────────────────────────────────────────────────────

export type VendorApplicationStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED';

export interface VendorResponse {
  id: string;
  name: string;
  slug: string;
  status: VendorApplicationStatus;
  description: string | null;
  logoUrl: string | null;
  contactEmail: string;
  commissionRateBps: number | null;
  createdAt: string;
  updatedAt: string;
  approvedAt: string | null;
  approvedByUserId: string | null;
  members?: Array<{ id: string; role: 'OWNER' | 'STAFF'; user: { id: string; email: string } }>;
}

export interface VendorOfferResponse extends PricingSettings {
  id: string;
  vendorId: string;
  productId: string;
  variantId: string | null;
  vendorSku: string;
  condition: 'NEW' | 'USED' | 'REFURBISHED';
  priceCents: number;
  compareAtPriceCents: number | null;
  stockQuantity: number;
  status: 'DRAFT' | 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
  product?: { id: string; name: string; slug: string; publishStatus?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' };
  variant?: { id: string; sku: string | null } | null;
}

export interface FulfillmentArea { id: string; postalCode: string; feeCents: number; active: boolean }
export interface PickupLocation { id: string; name: string; address: string; openingHours: string; latitude: number; longitude: number; active: boolean; stock: Array<{ vendorOfferId: string; quantity: number }> }
export interface VendorFulfillmentSettings { deliveryAreas: FulfillmentArea[]; pickupLocations: PickupLocation[] }
export type PickupLocationInput = Pick<PickupLocation, 'name' | 'address' | 'openingHours' | 'latitude' | 'longitude' | 'active'>;
export interface CartFulfillmentGroup { vendorId: string; vendorName: string; unavailableOfferIds: string[]; delivery: { feeCents: number } | null; pickupLocations: Array<{ id: string; name: string; address: string; openingHours: string; latitude: number; longitude: number; distanceKm: number | null }> }
export interface CheckoutFulfillment { postalCode?: string; selections: Array<{ vendorId: string; method: 'DELIVERY' | 'PICKUP'; pickupLocationId?: string; pickupTime?: string }> }
export interface CheckoutContact { name: string; email: string; phone: string; address?: string }
export type CheckoutPaymentMethod = 'CASH' | 'STRIPE';

export interface InventoryAdjustmentResponse {
  id: string;
  vendorOfferId: string;
  delta: number;
  reason: 'RESTOCK' | 'SALE' | 'RETURN' | 'CORRECTION' | 'IMPORT_INITIAL';
  reference: string | null;
  actorUserId: string | null;
  createdAt: string;
}

export interface VendorFulfilmentResponse {
  id: string;
  orderId: string;
  vendorId: string;
  status: OrderStatus;
  subtotalCents: number;
  fulfillmentSnapshot?: VendorOrderResponse['fulfillmentSnapshot'];
  createdAt: string;
  updatedAt: string;
  items: OrderItemResponse[];
  order: { id: string; createdAt: string; currency: string; checkoutEmail?: string | null; checkoutDetails?: CheckoutContact | null; user: { id: string; email: string } | null };
  statusHistory?: OrderStatusHistoryResponse[];
}

export interface VendorAnalyticsResponse {
  totalRevenueCents: number;
  totalOrders: number;
  ordersAwaitingFulfilment: number;
  ordersByStatus: Partial<Record<OrderStatus, number>>;
  offersByStatus: Record<string, number>;
}

export interface VendorMemberResponse {
  id: string;
  vendorId: string;
  role: 'OWNER' | 'STAFF';
  createdAt: string;
  user: { id: string; email: string };
}

export interface VendorStaffInviteResponse {
  id: string;
  email: string;
  role: 'OWNER' | 'STAFF';
  createdAt: string;
  expiresAt: string;
}

export interface VendorStaffListResponse {
  members: VendorMemberResponse[];
  pendingInvites: VendorStaffInviteResponse[];
}

// ── Admin ────────────────────────────────────────────────────────────────

export interface AdminDashboardResponse {
  users: { total: number; customers: number; vendorsRole: number; admins: number };
  vendors: { pending: number; approved: number; suspended: number; rejected: number };
  products: { draft: number; published: number; archived: number };
  orders: { byStatus: Partial<Record<OrderStatus, number>>; totalRevenueCents: number };
  comparison: {
    start: string;
    end: string;
    currentStart: string;
    currentEnd: string;
    salesCents: number;
    orders: number;
    pending: number;
    cancelled: number;
  } | null;
  periodOrderStatuses: Partial<Record<OrderStatus, number>>;
  periodNewCustomers: number;
  periodOrders: number;
  periodMerchandiseCents: number;
  performance: {
    current: PerformancePoint[];
    previous: PerformancePoint[] | null;
    timezone: string;
  };
  pendingVendorApplications: number;
  recentAuditLogs: AuditLogResponse[];
  weeklyTrend: Array<{ date: string; label: string; orderCount: number; revenueCents: number }>;
  revenueChangePercent: number | null;
  orderCountChangePercent: number | null;
  topProducts: Array<{
    productSlug: string;
    productName: string;
    unitsSold: number;
    averageUnitPriceCents: number;
  }>;
}

export interface AuditLogResponse {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  createdAt: string;
  actor: { id: string; email: string } | null;
}

export interface AuditLogListResponse {
  items: AuditLogResponse[];
  total: number;
  page: number;
  limit: number;
}

export interface AdminAccountResponse {
  id: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  emailVerifiedAt: string | null;
  createdAt: string;
}

export interface ImportPreviewResponse {
  unmappedCount?: number;
  unmappedCategories?: Array<{ id: string; name: string; count: number }>;
  exhausted?: boolean;
  scanLimitReached?: boolean;
  previewId: string;
  discoveredCount: number;
  scopedCount: number;
  skippedCount: number;
  wouldCreateCount: number;
  wouldUpdateCount: number;
  wouldBeUnchangedCount: number;
  wouldRejectImageCount: number;
  sample: Array<{
    externalId: string;
    name: string;
    categoryName: string;
    categoryId?: string;
    categoryPath?: string;
    sourceCategoryName?: string;
    brand?: string;
    imageUrl?: string;
    imageCount: number;
    action: 'create' | 'update' | 'unchanged';
    specifications?: Record<string, string>;
    proposedOffer?: PricingSettings & {
      vendorId: string;
      vendorName: string;
      priceCents: number;
      stockQuantity: number;
    };
    pricing?: PriceQuote;
    issues?: string[];
  }>;
}

export type CatalogSource =
  | 'AMAZON_BERKELEY'
  | 'DUMMY_JSON'
  | 'OPEN_FOOD_FACTS'
  | 'OPEN_BEAUTY_FACTS'
  | 'AMAZON'
  | 'DARAZ';

export interface CatalogImportRunResponse {
  id: string;
  source: CatalogSource;
  status: 'QUEUED' | 'RUNNING' | 'SUCCEEDED' | 'FAILED';
  discoveredCount: number;
  scopedCount: number;
  processedCount: number;
  skippedCount: number;
  createdCount: number;
  updatedCount: number;
  unchangedCount: number;
  imagesRejectedCount: number;
  errorMessage: string | null;
  categoryScope: string[];
  maxRecords: number | null;
  minImageCount: number | null;
  startedAt: string;
  completedAt: string | null;
}

export interface ImportScopeInput extends PricingSettings {
  maxImageCount?: number;
  promotionId?: string;
  promotionTarget?: 'IMPORT' | 'ALL' | 'BRANDS' | 'CATEGORIES' | 'PRODUCT_TYPES' | 'VENDORS';
  promotion?: PromotionInput;
  rescan?: boolean;
  targetCategoryId?: string;
  vendorIds?: string[];
  pricingStrategy?: 'FIXED' | 'RANGE' | 'CATEGORY';
  minPriceCents?: number;
  maxPriceCents?: number;
  categoryPrices?: Array<{ category: string; minCents: number; maxCents: number }>;
  minStock?: number;
  maxStock?: number;
  minImageDimension?: number;
  previewId?: string;
  selectedProductIds?: string[];
  demoPriceCents?: number;
  demoStockQuantity?: number;
  source: CatalogSource;
  categoryScope?: string[];
  maxRecords?: number;
  minImageCount?: number;
}

// ── Reviews ──────────────────────────────────────────────────────────────

export interface ReviewResponse {
  id: string;
  productId: string;
  userId: string;
  orderItemId: string;
  rating: number;
  title: string | null;
  body: string;
  status: 'PUBLISHED' | 'HIDDEN';
  createdAt: string;
  updatedAt: string;
  user?: { id: string; email: string };
  product?: { id: string; name: string; slug: string; publishStatus?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' };
}

export interface ReviewListResponse {
  items: ReviewResponse[];
  total: number;
  page: number;
  limit: number;
}

export interface PublicReviewResponse {
  id: string;
  rating: number;
  title: string | null;
  body: string;
  createdAt: string;
}

export interface PublicReviewListResponse {
  items: PublicReviewResponse[];
  total: number;
  page: number;
  limit: number;
}

export interface StorefrontReviewPageResponse {
  items: Array<PublicReviewResponse & { productName: string; productSlug: string; vendorName: string }>;
  total: number;
  averageRating: number;
  page: number;
  limit: number;
}

export interface ReviewEligibilityResponse {
  eligible: boolean;
  orderItemId: string | null;
  status: 'reviewed' | 'eligible' | 'awaiting_delivery' | 'not_purchased';
  orderId?: string;
  fulfillmentStatus?: 'PENDING' | 'CONFIRMED' | 'READY_FOR_PICKUP' | 'SHIPPED';
  reviewStatus?: 'PUBLISHED' | 'HIDDEN';
}

// ── Wishlist ─────────────────────────────────────────────────────────────

export type WishlistItemResponse = ProductCardResponse;

// ── Addresses ────────────────────────────────────────────────────────────

export interface AddressResponse {
  id: string;
  label: string | null;
  fullName: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  country: string;
  phone: string | null;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AddressInput {
  label?: string;
  fullName: string;
  line1: string;
  line2?: string;
  city: string;
  state?: string;
  postalCode: string;
  country: string;
  phone?: string;
}

// ── Promotions & returns ─────────────────────────────────────────────────

export type PromotionType = 'PERCENT' | 'FIXED_AMOUNT';
export type PromotionScope = 'PLATFORM' | 'VENDOR';

export interface PromotionResponse {
  automatic?: boolean;
  productIds?: string[];
  brandIds?: string[];
  categoryIds?: string[];
  vendorIds?: string[];
  productTypes?: string[];
  maxDiscountCents?: number | null;
  id: string;
  code: string;
  type: PromotionType;
  value: number;
  scope: PromotionScope;
  vendorId: string | null;
  startsAt: string;
  endsAt: string;
  maxRedemptions: number | null;
  maxRedemptionsPerUser: number | null;
  minSubtotalCents: number | null;
  isActive: boolean;
  createdByUserId: string;
  createdAt: string;
  updatedAt: string;
}

export interface PerformancePoint {
  start: string;
  end: string;
  sales: number;
  orders: number;
  customers: number;
  vendors: number;
}

export interface PricingSettings {
  taxable?: boolean;
  priceIncludesTax?: boolean;
  taxClassId?: string | null;
  discountEnabled?: boolean;
  discountType?: PromotionType;
  discountValue?: number;
  discountStartsAt?: string | null;
  discountEndsAt?: string | null;
}
export interface PriceQuoteContext {
  productId?: string;
  vendorId?: string;
  categoryId?: string;
  brandId?: string | null;
  productType?: string;
}
export interface PriceQuote {
  lines?: Array<{
    id: string;
    quantity: number;
    regularUnitPriceCents: number;
    directDiscountCents: number;
    automaticDiscountCents: number;
    couponDiscountCents: number;
    taxRateBps?: number;
    priceIncludesTax?: boolean;
  }>;
  includedTaxCents?: number;
  addedTaxCents?: number;
  regularSubtotalCents: number;
  subtotalCents: number;
  directDiscountCents: number;
  automaticDiscountCents: number;
  couponDiscountCents: number;
  taxCents: number;
  netCents: number;
  shippingCents: number;
  totalCents: number;
}
export interface TaxClass {
  id: string;
  name: string;
  rateBps: number;
  isActive: boolean;
}
export interface ImportOptions {
  promotions: PromotionResponse[];
  brands: Array<{ id: string; name: string }>;
  managementVendors: Array<{ id: string; name: string }>;
  runs: Array<{ id: string; source: CatalogSource; startedAt: string }>;
  sourceFilters: CatalogSource[];
  sources: Array<{ id: CatalogSource; name: string; available: boolean; reason: string }>;
  vendors: Array<{ id: string; name: string; slug: string }>;
  categories: CategoryResponse[];
  taxClasses: TaxClass[];
  currency: string;
}
export interface PromotionInput {
  code: string;
  type: PromotionType;
  value: number;
  startsAt: string;
  endsAt: string;
  automatic?: boolean;
  productIds?: string[];
  brandIds?: string[];
  categoryIds?: string[];
  vendorIds?: string[];
  productTypes?: string[];
  maxDiscountCents?: number;
  minSubtotalCents?: number;
  maxRedemptions?: number;
  maxRedemptionsPerUser?: number;
}
