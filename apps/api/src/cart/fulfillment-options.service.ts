import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CartOwner, CartService } from './cart.service';
import { FulfillmentQueryDto } from './dto/fulfillment-query.dto';

function distanceKm(a: number, b: number, c: number, d: number) {
  const rad = (n: number) => n * Math.PI / 180;
  const x = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, x)));
}

@Injectable()
export class FulfillmentOptionsService {
  constructor(private readonly prisma: PrismaService, private readonly carts: CartService) {}

  async forCart(owner: CartOwner, query: FulfillmentQueryDto) {
    if ((query.latitude === undefined) !== (query.longitude === undefined))
      throw new BadRequestException('Both latitude and longitude are required to calculate distance');
    const cart = await this.carts.getCart(owner);
    const vendorIds = [...new Set(cart.items.map(item => item.vendor.id))];
    const postalCode = query.postalCode?.trim().toUpperCase().replace(/\s+/g, ' ');
    const [offers, areas, locations] = await Promise.all([
      this.prisma.vendorOffer.findMany({ where: { id: { in: cart.items.map(item => item.vendorOfferId) }, status: 'ACTIVE', product: { publishStatus: 'PUBLISHED' }, vendor: { status: 'APPROVED' } }, select: { id: true, stockQuantity: true } }),
      postalCode ? this.prisma.vendorDeliveryArea.findMany({ where: { vendorId: { in: vendorIds }, postalCode, active: true } }) : [],
      this.prisma.vendorPickupLocation.findMany({ where: { vendorId: { in: vendorIds }, active: true }, include: { stock: true } }),
    ]);
    const offerMap = new Map(offers.map(offer => [offer.id, offer]));
    return vendorIds.map(vendorId => {
      const items = cart.items.filter(item => item.vendor.id === vendorId);
      const unavailable = items.filter(item => (offerMap.get(item.vendorOfferId)?.stockQuantity ?? 0) < item.quantity).map(item => item.vendorOfferId);
      const area = areas.find(a => a.vendorId === vendorId);
      const pickupLocations = unavailable.length ? [] : locations.filter(location => location.vendorId === vendorId && items.every(item => (location.stock.find(stock => stock.vendorOfferId === item.vendorOfferId)?.quantity ?? 0) >= item.quantity)).map(location => ({
        id: location.id, name: location.name, address: location.address, openingHours: location.openingHours, latitude: location.latitude, longitude: location.longitude,
        distanceKm: query.latitude === undefined || query.longitude === undefined ? null : distanceKm(query.latitude, query.longitude, location.latitude, location.longitude),
      })).sort((a, b) => a.distanceKm === null || b.distanceKm === null ? a.name.localeCompare(b.name) : a.distanceKm - b.distanceKm);
      return { vendorId, vendorName: items[0].vendor.name, unavailableOfferIds: unavailable, delivery: area && !unavailable.length ? { feeCents: area.feeCents } : null, pickupLocations };
    });
  }
}
