import type { ProductCardData } from '@/components/product/product.types';

export interface HeroCollectionProduct {
  id: string;
  title: string;
  href: string;
  imageUrl: string;
}

export interface HeroCollectionItem {
  id: string;
  label: string;
  products: HeroCollectionProduct[];
}

export interface HeroFeatures {
  footwear?: HeroCollectionProduct[];
  gaming: HeroCollectionItem[];
  discountedOffers?: HeroDiscountedProduct[];
}

export type HeroDiscountedProduct = ProductCardData & { compareAtPriceCents: number };
