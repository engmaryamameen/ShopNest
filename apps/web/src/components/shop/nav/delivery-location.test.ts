import {
  DELIVERY_LOCATION_STORAGE_KEY,
  addressToDeliveryLocation,
  deliveryLocationStorageKey,
  readDeliveryLocation,
  writeDeliveryLocation,
  type DeliveryLocation,
} from './delivery-location';
import type { AddressResponse } from '@/lib/api-types';

describe('delivery location persistence', () => {
  it('round-trips a valid location', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    const location: DeliveryLocation = {
      label: 'Lahore',
      details: 'Punjab, Pakistan',
      source: 'device',
    };

    writeDeliveryLocation(storage, location);

    expect(values.has(DELIVERY_LOCATION_STORAGE_KEY)).toBe(true);
    expect(readDeliveryLocation(storage)).toEqual(location);
  });

  it('ignores malformed or outdated values', () => {
    expect(readDeliveryLocation({ getItem: () => '{not-json' })).toBeNull();
    expect(readDeliveryLocation({ getItem: () => JSON.stringify({ label: 'Lahore' }) })).toBeNull();
  });

  it('keeps saved selections separate for each account', () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    };
    const location: DeliveryLocation = {
      label: 'Office',
      details: 'Lahore, Pakistan',
      source: 'saved',
      addressId: 'address-1',
    };
    writeDeliveryLocation(storage, location, deliveryLocationStorageKey('alice'));
    expect(readDeliveryLocation(storage, deliveryLocationStorageKey('alice'))).toEqual(location);
    expect(readDeliveryLocation(storage, deliveryLocationStorageKey('bob'))).toBeNull();
    expect(readDeliveryLocation(storage)).toBeNull();
    expect(
      readDeliveryLocation({ getItem: () => JSON.stringify({ ...location, addressId: '' }) }),
    ).toBeNull();
  });

  it('formats a saved address without exposing the recipient or phone in the header destination', () => {
    const address = {
      id: 'address-1',
      label: ' Office ',
      fullName: 'Test Recipient',
      phone: '+000000000',
      line1: '10 Example Road',
      line2: null,
      city: 'Lahore',
      state: 'Punjab',
      postalCode: '54000',
      country: 'PK',
    } as AddressResponse;
    expect(addressToDeliveryLocation(address)).toEqual({
      addressId: 'address-1',
      source: 'saved',
      label: 'Office',
      details: '10 Example Road, Lahore, Punjab, 54000, Pakistan',
    });
    expect(addressToDeliveryLocation({ ...address, label: null }).label).toBe('Lahore');
  });
});
