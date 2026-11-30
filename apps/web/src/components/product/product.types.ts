export interface ProductCategory {
  name: string;
  slug: string;
}

export interface ProductCardData {
  createdAt?: string;
  signals?: import('./product-status-badge').ProductSignalData;
  vendor?: { id: string; name: string; slug: string; verified: boolean } | null;
  soldCount?: number;
  cartCount?: number;
  hasVariants?: boolean;
  attributes?: Array<{ name: string; slug: string; value: string }>;
  id: string;
  name: string;
  slug: string;
  description?: string;
  /** The buy-box VendorOffer's id — what "Add to cart" actually targets,
   * not the canonical product id. Null only for admin-facing views of a
   * product with no active offer yet. */
  offerId?: string | null;
  priceCents: number;
  imageUrl?: string | null;
  stockQuantity: number;
  category?: ProductCategory | null;
  compareAtPriceCents?: number | null;
  ratingAverage?: number | null;
  ratingCount?: number | null;
  brand?: { name: string } | null;
  /** Available on detail-shaped data only; listing APIs remain unchanged. */
  images?: Array<{ url: string; altText?: string | null }>;
}
