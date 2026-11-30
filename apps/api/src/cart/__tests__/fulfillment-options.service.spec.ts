import { FulfillmentOptionsService } from '../fulfillment-options.service';
import { PrismaService } from '../../prisma/prisma.service';
import { CartService } from '../cart.service';

describe('cart fulfillment options', () => {
  const prisma = { vendorOffer: { findMany: jest.fn() }, vendorDeliveryArea: { findMany: jest.fn() }, vendorPickupLocation: { findMany: jest.fn() } };
  const carts = { getCart: jest.fn() };
  const service = new FulfillmentOptionsService(prisma as unknown as PrismaService, carts as unknown as CartService);
  beforeEach(() => {
    jest.resetAllMocks();
    carts.getCart.mockResolvedValue({ items: [
      { vendorOfferId: 'a', quantity: 2, vendor: { id: 'v1', name: 'First' } },
      { vendorOfferId: 'b', quantity: 1, vendor: { id: 'v2', name: 'Second' } },
    ] });
    prisma.vendorOffer.findMany.mockResolvedValue([{ id: 'a', stockQuantity: 3 }, { id: 'b', stockQuantity: 1 }]);
    prisma.vendorDeliveryArea.findMany.mockResolvedValue([{ vendorId: 'v1', feeCents: 350 }]);
    prisma.vendorPickupLocation.findMany.mockResolvedValue([
      { id: 'near-ineligible', vendorId: 'v1', name: 'Near', address: 'A', openingHours: '9–5', latitude: 0, longitude: 0, stock: [{ vendorOfferId: 'a', quantity: 1 }] },
      { id: 'eligible', vendorId: 'v1', name: 'Eligible', address: 'B', openingHours: '9–5', latitude: 0, longitude: 1, stock: [{ vendorOfferId: 'a', quantity: 2 }] },
      { id: 'other', vendorId: 'v2', name: 'Other', address: 'C', openingHours: '10–6', latitude: 0, longitude: 2, stock: [{ vendorOfferId: 'b', quantity: 1 }] },
    ]);
  });
  it('groups vendors and excludes the closest point when it lacks sufficient stock', async () => {
    const groups = await service.forCart({ guestTokenHash: 'hash' }, { postalCode: ' ab  12 ', latitude: 0, longitude: 0 });
    expect(prisma.vendorDeliveryArea.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: expect.objectContaining({ postalCode: 'AB 12' }) }));
    expect(groups[0]).toMatchObject({ vendorId: 'v1', delivery: { feeCents: 350 }, pickupLocations: [{ id: 'eligible', distanceKm: expect.any(Number) }] });
    expect(groups[1]).toMatchObject({ vendorId: 'v2', delivery: { feeCents: 0 }, pickupLocations: [{ id: 'other' }] });
  });
  it('suppresses all fulfillment for a seller if a global offer is unavailable', async () => {
    prisma.vendorOffer.findMany.mockResolvedValue([{ id: 'a', stockQuantity: 1 }]);
    const groups = await service.forCart('user', {});
    expect(groups[0]).toMatchObject({ unavailableOfferIds: ['a'], delivery: null, pickupLocations: [] });
    expect(groups[1]).toMatchObject({ unavailableOfferIds: ['b'], pickupLocations: [] });
    expect(prisma.vendorDeliveryArea.findMany).not.toHaveBeenCalled();
  });
  it('requires both coordinates for distance calculations', async () => {
    await expect(service.forCart('user', { latitude: 0 })).rejects.toThrow('Both latitude and longitude');
    expect(carts.getCart).not.toHaveBeenCalled();
  });
});
