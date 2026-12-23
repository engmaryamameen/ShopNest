import OrderDetailPage from '../../../(shop)/orders/[id]/page';

export default function InterceptedOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  return <OrderDetailPage params={params} modal />;
}
