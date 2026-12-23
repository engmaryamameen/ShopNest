import { BadRequestException, Body, Controller, Get, Header, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { GUEST_CART_COOKIE, guestCartTokenHash } from '../cart/guest-cart-token';
import { OrdersService } from './orders.service';
import { CheckoutDto } from './dto/checkout.dto';

@ApiTags('orders')
@Controller('guest/orders')
export class GuestOrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Post('checkout')
  @Header('Cache-Control', 'private, no-store')
  async checkout(@Req() req: Request, @Body() dto: CheckoutDto) {
    const hash = guestCartTokenHash(req.cookies?.[GUEST_CART_COOKIE]);
    if (!hash) throw new BadRequestException('Your guest cart session is missing. Refresh your cart and try again.');
    if ((req as Request & { user?: unknown }).user) throw new BadRequestException('Use account checkout while signed in');
    if (!dto.contact || !dto.fulfillment || dto.expectedTotalCents == null)
      throw new BadRequestException('Contact, fulfillment and reviewed total are required');
    const order = await this.orders.checkout({ guestTokenHash: hash }, dto, { email: dto.contact.email, snapshot: JSON.parse(JSON.stringify(dto.contact)) }, req.headers.dnt !== '1' && req.headers['sec-gpc'] !== '1');
    return this.orders.getGuestOrder(order.id, hash);
  }

  @Get(':id')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Get an order owned by this guest browser' })
  getOrder(@Req() req: Request, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.getGuestOrder(id, guestCartTokenHash(req.cookies?.[GUEST_CART_COOKIE]));
  }
}
