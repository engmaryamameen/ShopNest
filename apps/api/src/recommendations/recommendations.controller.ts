import { Body, Controller, Get, Header, HttpCode, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import type { Request } from 'express';
import type { JwtPayload } from '../common/decorators/current-user.decorator';
import { GUEST_CART_COOKIE, guestCartTokenHash } from '../cart/guest-cart-token';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { RecommendationsService } from './recommendations.service';
import { RecommendationEventsService } from './recommendation-events.service';
import { CartRecommendationQueryDto, RecommendationEventDto, RecommendationQueryDto, ShoppingRecommendationDto, ShoppingCartRecommendationDto } from './recommendation-query.dto';

@ApiTags('recommendations')
@Controller()
export class RecommendationsController {
  constructor(private readonly recommendations: RecommendationsService, private readonly events: RecommendationEventsService) {}
  private context(dto: ShoppingRecommendationDto, request: Request) {
    if (dto.enabled === false || request.headers.dnt === '1' || request.headers['sec-gpc'] === '1') return { enabled: false };
    const user = (request as Request & { user?: JwtPayload }).user;
    const hash = guestCartTokenHash(request.cookies?.[GUEST_CART_COOKIE]);
    return { enabled: true, viewedProductIds: dto.viewedProductIds, clickedProductIds: dto.clickedProductIds, searchTerms: dto.searchTerms, owner: user?.sub ?? (hash ? { guestTokenHash: hash } : undefined) };
  }
  @Get('products/:slug/recommendations')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Similar canonical products ranked by catalog content with live eligible seller offers' })
  forProduct(@Param('slug') slug: string, @Query() query: RecommendationQueryDto) { return this.recommendations.forProduct(slug, query); }

  @Get('recommendations/cart')
  @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'The same recommendation engine, blended across current cart products' })
  forCart(@Query() query: CartRecommendationQueryDto) { return this.recommendations.forCart(query.productIds, query); }

  @Post('products/:slug/recommendations') @HttpCode(200) @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'Similar products with a bounded shopping-activity rerank; account identity is read only from the session' })
  contextualProduct(@Param('slug') slug: string, @Body() dto: ShoppingRecommendationDto, @Req() request: Request) { return this.recommendations.forProduct(slug, dto, this.context(dto, request)); }

  @Post('recommendations/cart') @HttpCode(200) @Header('Cache-Control', 'private, no-store')
  contextualCart(@Body() dto: ShoppingCartRecommendationDto, @Req() request: Request) { return this.recommendations.forCart(dto.productIds, dto, this.context(dto, request)); }

  @Post('recommendations/discover') @HttpCode(200) @Header('Cache-Control', 'private, no-store')
  @ApiOperation({ summary: 'For-you discovery from actual purchases, cart, recent product views, clicks and searches; eligible cold-start fallback' })
  discover(@Body() dto: ShoppingRecommendationDto, @Req() request: Request) { return this.recommendations.forYou(dto, this.context(dto, request)); }

  @Post('recommendations/events')
  @HttpCode(202)
  @ApiOperation({ summary: 'Record a visible impression or click from a signed recommendation response' })
  async record(@Body() dto: RecommendationEventDto, @Req() request: Request) {
    if (request.headers.dnt === '1' || request.headers['sec-gpc'] === '1') return { accepted: false };
    return { accepted: await this.events.record(dto.token, dto.productId, dto.type) };
  }

  @Get('admin/recommendations')
  @UseGuards(JwtAuthGuard) @Roles(Role.ADMIN) @ApiCookieAuth('access_token')
  @ApiOperation({ summary: '[Admin] Model coverage, request latency, fallback counts and real 30-day interaction measurements' })
  async diagnostics() {
    const [model, measurements] = await Promise.all([this.recommendations.diagnostics(), this.events.metrics()]);
    return { ...model, measurements, retentionDays: 30 };
  }
}
