import { Body, Controller, Get, Param, ParseUUIDPipe, Put, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser, JwtPayload } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { DeliveryAreaDto, PickupLocationDto, PickupStockDto } from './dto/fulfillment-settings.dto';
import { VendorFulfillmentService } from './vendor-fulfillment.service';

@Controller('vendor/fulfillment')
@UseGuards(JwtAuthGuard)
@Roles(Role.VENDOR)
export class VendorFulfillmentController {
  constructor(private readonly fulfillment: VendorFulfillmentService) {}
  @Get() list(@CurrentUser() user: JwtPayload) { return this.fulfillment.list(user.sub); }
  @Put('delivery-area') area(@CurrentUser() user: JwtPayload, @Body() dto: DeliveryAreaDto) { return this.fulfillment.saveArea(user.sub, dto); }
  @Post('pickup-locations') create(@CurrentUser() user: JwtPayload, @Body() dto: PickupLocationDto) { return this.fulfillment.createLocation(user.sub, dto); }
  @Put('pickup-locations/:id') update(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string, @Body() dto: PickupLocationDto) { return this.fulfillment.updateLocation(user.sub, id, dto); }
  @Put('pickup-locations/:id/stock') stock(@CurrentUser() user: JwtPayload, @Param('id', ParseUUIDPipe) id: string, @Body() dto: PickupStockDto) { return this.fulfillment.saveStock(user.sub, id, dto); }
}
