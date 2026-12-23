import { Controller, Get, Put, Post, Delete, Body, Param, Req, Res, Query, Header, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import type { Request, Response } from 'express';
import type { JwtPayload } from '../common/decorators/current-user.decorator';
import { CartService, type CartOwner } from './cart.service';
import { UpsertCartItemDto } from './dto/upsert-cart-item.dto';
import { ApplyPromotionDto } from '../promotions/dto/apply-promotion.dto';
import { GUEST_CART_COOKIE, guestCartTokenHash } from './guest-cart-token';
import { FulfillmentOptionsService } from './fulfillment-options.service';
import { FulfillmentQueryDto } from './dto/fulfillment-query.dto';

const GUEST_COOKIE = GUEST_CART_COOKIE;

@ApiTags('cart')
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService, private readonly config: ConfigService, private readonly fulfillment: FulfillmentOptionsService) {}

  private async owner(req: Request, res: Response): Promise<CartOwner> {
    const user = (req as Request & { user?: JwtPayload }).user;
    const raw = req.cookies?.[GUEST_COOKIE] as unknown;
    const hash = guestCartTokenHash(raw);
    const token = hash ? raw as string : undefined;
    if (user) {
      if (hash) {
        await this.cart.mergeGuestCart(user.sub, hash);
        // Keep the browser credential after merging: guest orders still need
        // this independent proof of ownership until the cookie expires.
      }
      return user.sub;
    }
    const guestToken = token ?? randomBytes(32).toString('hex');
    const guestTokenHash = hash ?? guestCartTokenHash(guestToken)!;
    await this.cart.ensureGuestCart(guestTokenHash);
    if (!token) res.cookie(GUEST_COOKIE, guestToken, { httpOnly: true, sameSite: 'lax', secure: this.config.get<string>('app.nodeEnv') === 'production', path: '/', maxAge: 30 * 24 * 60 * 60 * 1000 });
    return { guestTokenHash };
  }

  @Get()
  @ApiOperation({ summary: 'Get current account or guest cart' })
  async getCart(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.cart.getCart(await this.owner(req, res));
  }

  @Get('fulfillment')
  @Header('Cache-Control', 'private, no-store')
  async getFulfillment(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Query() query: FulfillmentQueryDto) {
    return this.fulfillment.forCart(await this.owner(req, res), query);
  }

  @Put('items')
  @ApiOperation({ summary: 'Set cart item quantity' })
  async upsertItem(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Body() dto: UpsertCartItemDto) {
    if (req.headers.dnt === '1' || req.headers['sec-gpc'] === '1') delete dto.recommendationToken;
    return this.cart.upsertItem(await this.owner(req, res), dto);
  }

  @Delete('items/:vendorOfferId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiParam({ name: 'vendorOfferId', description: 'UUID of the vendor offer to remove' })
  async removeItem(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Param('vendorOfferId') vendorOfferId: string) {
    return this.cart.removeItem(await this.owner(req, res), vendorOfferId);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  async clearCart(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.cart.clearCart(await this.owner(req, res));
  }

  @Post('promotion')
  async applyPromotion(@Req() req: Request, @Res({ passthrough: true }) res: Response, @Body() dto: ApplyPromotionDto) {
    return this.cart.applyPromotion(await this.owner(req, res), dto);
  }

  @Delete('promotion')
  async removePromotion(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.cart.removePromotion(await this.owner(req, res));
  }
}
