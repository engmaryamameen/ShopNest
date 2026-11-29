import { BadRequestException, ConflictException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { CheckoutFulfillmentDto } from './dto/checkout.dto';

type VendorItems = Map<string, { items: Array<{ vendorOfferId: string | null; quantity: number }> }>;
type Snapshot = { method: 'DELIVERY' | 'PICKUP'; postalCode?: string; pickupLocationId?: string; pickupTime?: string; name?: string; address?: string; openingHours?: string; feeCents: number };

/** Invoked inside the checkout transaction after locking global offers. */
export async function reserveFulfillment(tx: Prisma.TransactionClient, choices: CheckoutFulfillmentDto, vendors: VendorItems) {
  const selections = new Map(choices.selections.map(choice => [choice.vendorId, choice]));
  if (selections.size !== choices.selections.length || selections.size !== vendors.size || [...vendors.keys()].some(id => !selections.has(id)))
    throw new BadRequestException('Choose one fulfillment option for each seller');
  const snapshots = new Map<string, Snapshot>();
  for (const vendorId of [...vendors.keys()].sort()) {
    const choice = selections.get(vendorId)!;
    if (choice.method === 'DELIVERY') {
      const postalCode = choices.postalCode?.trim().toUpperCase().replace(/\s+/g, ' ');
      if (!postalCode) throw new BadRequestException('Postal code is required for delivery');
      const areas = await tx.$queryRaw<Array<{ feeCents: number }>>`SELECT "feeCents" FROM "VendorDeliveryArea" WHERE "vendorId" = ${vendorId}::uuid AND "postalCode" = ${postalCode} AND active = true FOR UPDATE`;
      if (!areas.length) throw new ConflictException('Delivery is no longer available for this seller and postal code');
      snapshots.set(vendorId, { method: 'DELIVERY', postalCode, feeCents: areas[0].feeCents });
    } else {
      if (!choice.pickupLocationId) throw new BadRequestException('Choose a pickup location');
      const locations = await tx.$queryRaw<Array<{ id: string; name: string; address: string; openingHours: string }>>`SELECT id, name, address, "openingHours" FROM "VendorPickupLocation" WHERE id = ${choice.pickupLocationId}::uuid AND "vendorId" = ${vendorId}::uuid AND active = true FOR UPDATE`;
      if (!locations.length) throw new ConflictException('Pickup location is no longer available');
      const location = locations[0];
      for (const item of [...vendors.get(vendorId)!.items].sort((a, b) => (a.vendorOfferId ?? '').localeCompare(b.vendorOfferId ?? ''))) {
        const updated = await tx.$executeRaw`UPDATE "PickupStock" SET quantity = quantity - ${item.quantity} WHERE "locationId" = ${location.id}::uuid AND "vendorId" = ${vendorId}::uuid AND "vendorOfferId" = ${item.vendorOfferId}::uuid AND quantity >= ${item.quantity}`;
        if (!updated) throw new ConflictException('Pickup stock changed. Choose another location or update your cart');
      }
      snapshots.set(vendorId, { method: 'PICKUP', pickupLocationId: location.id, pickupTime: choice.pickupTime, name: location.name, address: location.address, openingHours: location.openingHours, feeCents: 0 });
    }
  }
  return snapshots;
}
