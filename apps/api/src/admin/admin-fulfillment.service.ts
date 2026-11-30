import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SYSTEM_VENDOR_SLUG } from '../catalog/system-vendor.constants';
import { DeliveryAreaDto, PickupLocationDto, PickupStockDto } from '../vendor/dto/fulfillment-settings.dto';

@Injectable()
export class AdminFulfillmentService {
  constructor(private readonly prisma: PrismaService) {}

  private async platformVendor() {
    const vendor = await this.prisma.vendor.findUnique({ where: { slug: SYSTEM_VENDOR_SLUG }, select: { id: true } });
    if (!vendor) throw new NotFoundException('ShopNest Direct is not configured');
    return vendor;
  }

  async list() {
    const { id: vendorId } = await this.platformVendor();
    const [deliveryAreas, pickupLocations, offers] = await Promise.all([
      this.prisma.vendorDeliveryArea.findMany({ where: { vendorId }, orderBy: { postalCode: 'asc' } }),
      this.prisma.vendorPickupLocation.findMany({ where: { vendorId }, include: { stock: true }, orderBy: { name: 'asc' } }),
      this.prisma.vendorOffer.findMany({ where: { vendorId }, include: { product: { select: { name: true } } }, orderBy: { updatedAt: 'desc' } }),
    ]);
    return { settings: { deliveryAreas, pickupLocations }, offers };
  }

  async saveArea(dto: DeliveryAreaDto) {
    const { id: vendorId } = await this.platformVendor();
    const postalCode = dto.postalCode.trim().toUpperCase().replace(/\s+/g, ' ');
    return this.prisma.vendorDeliveryArea.upsert({
      where: { vendorId_postalCode: { vendorId, postalCode } },
      create: { vendorId, ...dto, postalCode },
      update: { feeCents: dto.feeCents, active: dto.active },
    });
  }

  async createLocation(dto: PickupLocationDto) {
    const { id: vendorId } = await this.platformVendor();
    return this.prisma.$transaction(async tx => {
      const location = await tx.vendorPickupLocation.create({ data: { ...dto, vendorId } });
      const offers = await tx.vendorOffer.findMany({ where: { vendorId, status: 'ACTIVE', stockQuantity: { gt: 0 } }, select: { id: true, stockQuantity: true } });
      if (offers.length) {
        await tx.pickupStock.createMany({
          data: offers.map(offer => ({ vendorId, locationId: location.id, vendorOfferId: offer.id, quantity: offer.stockQuantity })),
          skipDuplicates: true,
        });
      }
      return location;
    });
  }

  async updateLocation(id: string, dto: PickupLocationDto) {
    const { id: vendorId } = await this.platformVendor();
    const result = await this.prisma.vendorPickupLocation.updateMany({ where: { id, vendorId }, data: dto });
    if (!result.count) throw new NotFoundException('ShopNest pickup location not found');
    return this.prisma.vendorPickupLocation.findFirstOrThrow({ where: { id, vendorId } });
  }

  async saveStock(locationId: string, dto: PickupStockDto) {
    const { id: vendorId } = await this.platformVendor();
    const [location, offer] = await Promise.all([
      this.prisma.vendorPickupLocation.findFirst({ where: { id: locationId, vendorId }, select: { id: true } }),
      this.prisma.vendorOffer.findFirst({ where: { id: dto.vendorOfferId, vendorId }, select: { id: true } }),
    ]);
    if (!location || !offer) throw new NotFoundException('Pickup location or ShopNest Direct offer not found');
    return this.prisma.pickupStock.upsert({
      where: { locationId_vendorOfferId: { locationId, vendorOfferId: dto.vendorOfferId } },
      create: { vendorId, locationId, ...dto },
      update: { quantity: dto.quantity },
    });
  }
}
