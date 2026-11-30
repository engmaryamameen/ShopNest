import { Prisma } from '@prisma/client';
import { reserveFulfillment } from '../checkout-fulfillment';

describe('checkout fulfillment reservation', () => {
  const tx = { $queryRaw: jest.fn(), $executeRaw: jest.fn() };
  const vendors = new Map([
    ['vendor-a', { items: [{ vendorOfferId: 'offer-a', quantity: 2 }] }],
    ['vendor-b', { items: [{ vendorOfferId: 'offer-b', quantity: 1 }] }],
  ]);
  beforeEach(() => jest.resetAllMocks());
  it('uses the locked delivery fee and reserves the chosen pickup stock for each seller', async () => {
    tx.$queryRaw.mockResolvedValueOnce([{ feeCents: 450 }]).mockResolvedValueOnce([{ id: 'pickup', name: 'Store', address: 'Main St', openingHours: '9–5' }]);
    tx.$executeRaw.mockResolvedValue(1);
    const result = await reserveFulfillment(tx as unknown as Prisma.TransactionClient, { postalCode: ' ab 12 ', selections: [{ vendorId: 'vendor-a', method: 'DELIVERY' }, { vendorId: 'vendor-b', method: 'PICKUP', pickupLocationId: 'pickup', pickupTime: '10:30' }] }, vendors);
    expect(result.get('vendor-a')).toEqual({ method: 'DELIVERY', postalCode: 'AB 12', feeCents: 450 });
    expect(result.get('vendor-b')).toMatchObject({ method: 'PICKUP', pickupLocationId: 'pickup', pickupTime: '10:30', address: 'Main St', feeCents: 0 });
    expect(tx.$executeRaw).toHaveBeenCalledTimes(1);
  });
  it('rejects duplicate or missing seller choices before touching stock', async () => {
    await expect(reserveFulfillment(tx as unknown as Prisma.TransactionClient, { selections: [{ vendorId: 'vendor-a', method: 'DELIVERY' }, { vendorId: 'vendor-a', method: 'DELIVERY' }] }, vendors)).rejects.toThrow('one fulfillment option for each seller');
    expect(tx.$queryRaw).not.toHaveBeenCalled();
  });
  it('allows delivery to an address outside configured fee areas', async () => {
    const one = new Map([['vendor-a', vendors.get('vendor-a')!]]);
    tx.$queryRaw.mockResolvedValue([]);
    const result = await reserveFulfillment(tx as unknown as Prisma.TransactionClient, { postalCode: '565645', selections: [{ vendorId: 'vendor-a', method: 'DELIVERY' }] }, one);
    expect(result.get('vendor-a')).toEqual({ method: 'DELIVERY', postalCode: '565645', feeCents: 0 });
  });
  it('rejects a pickup whose available quantity changed', async () => {
    const one = new Map([['vendor-b', vendors.get('vendor-b')!]]);
    tx.$queryRaw.mockResolvedValue([{ id: 'pickup', name: 'Store', address: 'Main St', openingHours: '9–5' }]);
    tx.$executeRaw.mockResolvedValue(0);
    await expect(reserveFulfillment(tx as unknown as Prisma.TransactionClient, { selections: [{ vendorId: 'vendor-b', method: 'PICKUP', pickupLocationId: 'pickup' }] }, one)).rejects.toThrow('Pickup stock changed');
  });
});
