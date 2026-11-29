import { NotFoundException } from '@nestjs/common';
import { VendorFulfillmentService } from '../vendor-fulfillment.service';
import { PrismaService } from '../../prisma/prisma.service';
import { VendorMembershipService } from '../vendor-membership.service';

describe('vendor fulfillment settings', () => {
  const prisma = {
    vendorDeliveryArea: { upsert: jest.fn() },
    vendorPickupLocation: { findFirst: jest.fn(), updateMany: jest.fn() },
    vendorOffer: { findFirst: jest.fn() },
    pickupStock: { upsert: jest.fn() },
  };
  const membership = { requireOwner: jest.fn().mockResolvedValue({ vendorId: 'vendor-a' }) };
  const service = new VendorFulfillmentService(prisma as unknown as PrismaService, membership as unknown as VendorMembershipService);
  beforeEach(() => jest.clearAllMocks());

  it('uses the owner vendor and normalizes the configured delivery area', async () => {
    await service.saveArea('owner', { postalCode: '  ab  12 ', feeCents: 350, active: true });
    expect(prisma.vendorDeliveryArea.upsert).toHaveBeenCalledWith(expect.objectContaining({ where: { vendorId_postalCode: { vendorId: 'vendor-a', postalCode: 'AB 12' } } }));
  });

  it('refuses stock for an offer or location outside the owner vendor', async () => {
    prisma.vendorPickupLocation.findFirst.mockResolvedValue({ id: 'location' });
    prisma.vendorOffer.findFirst.mockResolvedValue(null);
    await expect(service.saveStock('owner', 'location', { vendorOfferId: 'other-offer', quantity: 2 })).rejects.toThrow(NotFoundException);
    expect(prisma.vendorOffer.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'other-offer', vendorId: 'vendor-a' } }));
    expect(prisma.pickupStock.upsert).not.toHaveBeenCalled();
  });

  it('does not update another vendor location', async () => {
    prisma.vendorPickupLocation.updateMany.mockResolvedValue({ count: 0 });
    await expect(service.updateLocation('owner', 'other', { name: 'Store', address: 'Street', openingHours: '9–5', latitude: 1, longitude: 1, active: true })).rejects.toThrow(NotFoundException);
    expect(prisma.vendorPickupLocation.updateMany).toHaveBeenCalledWith(expect.objectContaining({ where: { id: 'other', vendorId: 'vendor-a' } }));
  });
});
