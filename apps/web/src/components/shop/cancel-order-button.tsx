'use client';

import { useConfirmation } from '@/components/ui/confirmation-provider';

import { useToast } from '@/components/ui/toast';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const notify = useToast();
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const ask = useConfirmation();

  async function handleCancel() {
    if (
      !(await ask({
        title: 'Cancel this order?',
        description: 'The order will be cancelled. This action cannot be undone.',
        confirmLabel: 'Cancel order',
        cancelLabel: 'Keep order',
        tone: 'danger',
      }))
    )
      return;
    startTransition(async () => {
      try {
        await api.cancelOrder(orderId);
        router.refresh();
      } catch (err) {
        notify({ message: err instanceof ApiError ? err.message : 'Failed to cancel order' });
      }
    });
  }

  return (
    <button
      onClick={handleCancel}
      disabled={isPending}
      className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
    >
      {isPending ? 'Cancelling…' : 'Cancel Order'}
    </button>
  );
}
