'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  DELIVERY_LOCATION_STORAGE_KEY,
  deliveryLocationStorageKey,
  readDeliveryLocation,
  writeDeliveryLocation,
  type DeliveryLocation,
} from './delivery-location';

/** One destination for the utility bar, main header and location dialog. */
export function useDeliveryLocation(userId?: string) {
  const [open, setOpen] = useState(false);
  const storageKey = deliveryLocationStorageKey(userId);
  const [selection, setSelection] = useState<{
    key: string;
    location: DeliveryLocation | null;
  }>({ key: storageKey, location: null });
  // Never render another account's address while the storage effect catches up.
  const location = selection.key === storageKey ? selection.location : null;

  useEffect(() => {
    setOpen(false);
    try {
      const stored = readDeliveryLocation(window.localStorage, storageKey);
      const legacy = readDeliveryLocation(window.localStorage, DELIVERY_LOCATION_STORAGE_KEY);
      // Account addresses must never carry over to another signed-in user.
      setSelection({
        key: storageKey,
        location: stored ?? (legacy?.source !== 'saved' ? legacy : null),
      });
    } catch {
      setSelection({ key: storageKey, location: null });
    }
  }, [storageKey]);

  const saveLocation = useCallback(
    (next: DeliveryLocation) => {
      setSelection({ key: storageKey, location: next });
      try {
        writeDeliveryLocation(window.localStorage, next, storageKey);
      } catch {
        // The selection remains usable for this visit if browser storage is unavailable.
      }
    },
    [storageKey],
  );

  const openDialog = useCallback(() => setOpen(true), []);
  const closeDialog = useCallback(() => setOpen(false), []);
  return { open, location, openDialog, closeDialog, saveLocation };
}
