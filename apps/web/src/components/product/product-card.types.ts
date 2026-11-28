import type { ReactNode } from 'react';
import type { ProductCardData } from './product.types';

export interface ProductCardProps {
  product: ProductCardData;
  priority?: boolean;
  priceAvailable?: boolean;
  priceId?: string;
  selected?: boolean;
  /** Management adapters open their existing detail drawer. */
  onOpen?: () => void;
  mediaStart?: ReactNode;
  mediaEnd?: ReactNode;
  badge?: ReactNode;
  availability?: ReactNode;
  /** Optional content between the price and purchase controls. */
  beforeActions?: ReactNode;
  /** Context-specific controls remain outside the image and title links. */
  actions?: ReactNode;
  compactActions?: boolean;
}
