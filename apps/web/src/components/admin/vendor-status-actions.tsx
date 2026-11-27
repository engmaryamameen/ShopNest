'use client';

import { useToast } from '@/components/ui/toast';
import { useConfirmation, type ConfirmationOptions } from '@/components/ui/confirmation-provider';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { VendorApplicationStatus } from '@/lib/api-types';

export function VendorStatusActions({
  vendorId,
  status,
}: {
  vendorId: string;
  status: VendorApplicationStatus;
}) {
  const notify = useToast();
  const router = useRouter();
  const ask = useConfirmation();
  const [isPending, startTransition] = useTransition();

  async function run(action: () => Promise<unknown>, confirmation?: ConfirmationOptions) {
    if (confirmation && !(await ask(confirmation))) return;
    startTransition(async () => {
      try {
        await action();
        router.refresh();
      } catch (err) {
        notify({ message: err instanceof ApiError ? err.message : 'Action failed' });
      }
    });
  }

  if (status === 'PENDING') {
    return (
      <div className="flex justify-end gap-3">
        <button
          onClick={() => run(() => api.adminApproveVendor(vendorId))}
          disabled={isPending}
          className="text-emerald-700 hover:text-emerald-800 text-sm font-medium disabled:opacity-50"
        >
          Approve
        </button>
        <button
          onClick={() =>
            run(() => api.adminRejectVendor(vendorId), {
              title: 'Reject vendor application?',
              description: 'This application will be marked as rejected.',
              confirmLabel: 'Reject application',
              tone: 'danger',
            })
          }
          disabled={isPending}
          className="text-red-600 hover:text-red-700 text-sm font-medium disabled:opacity-50"
        >
          Reject
        </button>
      </div>
    );
  }

  if (status === 'APPROVED') {
    return (
      <div className="flex justify-end">
        <button
          onClick={() =>
            run(() => api.adminSuspendVendor(vendorId), {
              title: 'Suspend vendor?',
              description: 'Their offers will stop being sellable immediately.',
              confirmLabel: 'Suspend vendor',
              tone: 'danger',
            })
          }
          disabled={isPending}
          className="text-red-600 hover:text-red-700 text-sm font-medium disabled:opacity-50"
        >
          Suspend
        </button>
      </div>
    );
  }

  if (status === 'SUSPENDED') {
    return (
      <div className="flex justify-end">
        <button
          onClick={() =>
            run(() => api.adminApproveVendor(vendorId), {
              title: 'Reactivate vendor?',
              description: 'This vendor will be able to sell through the marketplace again.',
              confirmLabel: 'Reactivate vendor',
            })
          }
          disabled={isPending}
          className="text-emerald-700 hover:text-emerald-800 text-sm font-medium disabled:opacity-50"
        >
          Reactivate
        </button>
      </div>
    );
  }

  return <span className="text-sm text-gray-400">—</span>;
}
