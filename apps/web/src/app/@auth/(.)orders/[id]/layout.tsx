import type { ReactNode } from 'react';
import { OrderDetailsModal } from '@/components/shop/account/order-details-modal';

export default function OrderModalLayout({ children }: { children: ReactNode }) {
  return <OrderDetailsModal>{children}</OrderDetailsModal>;
}
