import { Module } from '@nestjs/common';
import { PromotionsModule } from '../promotions/promotions.module';
import { CartService } from './cart.service';
import { CartController } from './cart.controller';
import { FulfillmentOptionsService } from './fulfillment-options.service';
import { RecommendationTelemetryModule } from '../recommendations/recommendation-telemetry.module';

@Module({
  imports: [PromotionsModule, RecommendationTelemetryModule],
  providers: [CartService, FulfillmentOptionsService],
  controllers: [CartController],
  exports: [CartService],
})
export class CartModule {}
