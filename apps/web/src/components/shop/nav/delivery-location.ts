import type { AddressResponse } from '@/lib/api-types';

export const DELIVERY_LOCATION_STORAGE_KEY = 'shopnest.delivery-location.v1';

export type DeliveryLocation = {
  label: string;
  details: string;
  source: 'device' | 'manual' | 'saved';
  addressId?: string;
};

export function deliveryLocationStorageKey(userId?: string) {
  return userId ? `${DELIVERY_LOCATION_STORAGE_KEY}.${userId}` : DELIVERY_LOCATION_STORAGE_KEY;
}

export function addressToDeliveryLocation(address: AddressResponse): DeliveryLocation {
  return {
    label: address.label?.trim() || address.city,
    details: [
      address.line1,
      address.line2,
      address.city,
      address.state,
      address.postalCode,
      address.country === 'PK' ? 'Pakistan' : address.country,
    ]
      .filter(Boolean)
      .join(', '),
    source: 'saved',
    addressId: address.id,
  };
}

export function readDeliveryLocation(
  storage: Pick<Storage, 'getItem'>,
  key = DELIVERY_LOCATION_STORAGE_KEY,
): DeliveryLocation | null {
  const value = storage.getItem(key);
  if (!value) return null;

  try {
    const parsed = JSON.parse(value) as Partial<DeliveryLocation>;
    if (
      typeof parsed.label !== 'string' ||
      typeof parsed.details !== 'string' ||
      (parsed.source !== 'device' && parsed.source !== 'manual' && parsed.source !== 'saved') ||
      (parsed.source === 'saved' && (typeof parsed.addressId !== 'string' || !parsed.addressId))
    ) {
      return null;
    }
    return {
      label: parsed.label,
      details: parsed.details,
      source: parsed.source,
      ...(parsed.source === 'saved' ? { addressId: parsed.addressId } : {}),
    };
  } catch {
    return null;
  }
}

export function writeDeliveryLocation(
  storage: Pick<Storage, 'setItem'>,
  location: DeliveryLocation,
  key = DELIVERY_LOCATION_STORAGE_KEY,
) {
  storage.setItem(key, JSON.stringify(location));
}
