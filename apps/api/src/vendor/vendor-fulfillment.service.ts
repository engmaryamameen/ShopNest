import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VendorMembershipService } from './vendor-membership.service';
import { DeliveryAreaDto, PickupLocationDto, PickupStockDto } from './dto/fulfillment-settings.dto';

@Injectable()
export class VendorFulfillmentService {
  constructor(private readonly prisma: PrismaService, private readonly membership: VendorMembershipService) {}

  async list(userId: string) {
    const { vendorId } = await this.membership.requireMembership(userId);
    const [deliveryAreas, pickupLocations] = await Promise.all([
      this.prisma.vendorDeliveryArea.findMany({ where: { vendorId }, orderBy: { postalCode: 'asc' } }),
      this.prisma.vendorPickupLocation.findMany({ where: { vendorId }, include: { stock: true }, orderBy: { name: 'asc' } }),
    ]);
    return { deliveryAreas, pickupLocations };
  }

  async saveArea(userId: string, dto: DeliveryAreaDto) {
    const { vendorId } = await this.membership.requireOwner(userId);
    const postalCode = dto.postalCode.trim().toUpperCase().replace(/\s+/g, ' ');
    if (!postalCode) throw new BadRequestException('Postal code is required');
    return this.prisma.vendorDeliveryArea.upsert({ where: { vendorId_postalCode: { vendorId, postalCode } }, create: { vendorId, ...dto, postalCode }, update: { feeCents: dto.feeCents, active: dto.active } });
  }

  async createLocation(userId: string, dto: PickupLocationDto) {
    const { vendorId } = await this.membership.requireOwner(userId);
    return this.prisma.vendorPickupLocation.create({ data: { ...dto, vendorId } });
  }

  async updateLocation(userId: string, id: string, dto: PickupLocationDto) {
    const { vendorId } = await this.membership.requireOwner(userId);
    const result = await this.prisma.vendorPickupLocation.updateMany({ where: { id, vendorId }, data: dto });
    if (!result.count) throw new NotFoundException('Pickup location not found');
    return this.prisma.vendorPickupLocation.findFirstOrThrow({ where: { id, vendorId } });
  }

  async saveStock(userId: string, locationId: string, dto: PickupStockDto) {
    const { vendorId } = await this.membership.requireOwner(userId);
    const [location, offer] = await Promise.all([
      this.prisma.vendorPickupLocation.findFirst({ where: { id: locationId, vendorId }, select: { id: true } }),
      this.prisma.vendorOffer.findFirst({ where: { id: dto.vendorOfferId, vendorId }, select: { id: true } }),
    ]);
    if (!location || !offer) throw new NotFoundException('Pickup location or offer not found');
    return this.prisma.pickupStock.upsert({ where: { locationId_vendorOfferId: { locationId, vendorOfferId: dto.vendorOfferId } }, create: { vendorId, locationId, ...dto }, update: { quantity: dto.quantity } });
  }
}
